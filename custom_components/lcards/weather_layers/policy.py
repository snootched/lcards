"""Weather layers: the decisions, with no Home Assistant imports.

Everything here is a pure function of its arguments (times are seconds since
the epoch, passed in), so node tests run it in ``python3``
(tests/support/weather-policy.test.js), as console_rules.py and
device_access.py are. The modules that touch the network, the disk and Home
Assistant (fetcher.py, cache.py, manager.py) ask this one what to do.

Words used throughout:

- a *layer* is a catalogue entry (``clouds``); a *feed* is one of its sources
  with its own ``fetch`` and ``time`` (the layer's ``sources`` list, or the
  layer itself when it has one source);
- a *frame* is one picture of a feed: its time and, for a forecast, its run.
"""
from __future__ import annotations

import ipaddress
import math
import re
from calendar import timegm
from time import gmtime, strftime
from urllib.parse import parse_qsl, quote, quote_plus, urljoin, urlsplit

from . import areas

CONTRACT = 1
ROUTE_WORDS = ("frames", "latest", "catalogue", "legend", "areas")
# A legend picture is asked for again this long after it was fetched
LEGEND_MAX_AGE = 30 * 86400.0
SIZES = (256, 512, 1024, 2048)
FETCH_TYPES = ("image", "wms", "xyz")
DEFAULT_CACHE_MB = 500
MIN_CACHE_MB = 10
MAX_CACHE_MB = 10000

# A layer stays in use this long after its last subscription closed, so a page
# reload does not stop and restart it.
RELEASE_GRACE = 600.0
# ... and this long (or three of its steps, if longer) after the last request
# through the endpoint.
USE_WINDOW = 86400.0

BUDGET_PER_MINUTE = 30
BUDGET_PER_DAY = 2000
# Alert checks do not wait for the budget above, but have a ceiling of their own to a host: two
# feeds of one host checked every 5 minutes all day (576), and no more.
ALERTS_PER_DAY = 600
MAX_CONCURRENT = 2
# On-demand fetches of one layer that may wait at once (a playing timeline asks for a run of
# frames; the host's request budget paces them, and what does not fit is asked for again)
ON_DEMAND_PENDING = 24
RETRY_FIRST = 60.0
RETRY_MAX = 3600.0
MAX_BYTES = 20 * 1024 * 1024
MAX_TIMES = 5000

_ID = re.compile(r"^[a-z0-9]+(?:_[a-z0-9]+)*$")
_DURATION = re.compile(
    r"^P(?:(\d+(?:\.\d+)?)W)?(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$"
)
_TIME = re.compile(r"^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):?(\d{2})(?::?(\d{2})(?:\.\d+)?)?)?(?:Z|\+00:?00)?$")
_STAMP = re.compile(r"^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?Z$")


# ── Times ────────────────────────────────────────────────────────────────────

def duration(text) -> float | None:
    """Seconds in an ISO 8601 duration (weeks, days, hours, minutes, seconds), or None."""
    if not isinstance(text, str) or text in ("P", "PT"):
        return None
    m = _DURATION.match(text)
    if not m:
        return None
    w, d, h, mi, s = (float(x) if x else 0.0 for x in m.groups())
    return w * 604800 + d * 86400 + h * 3600 + mi * 60 + s


def parse_time(text) -> float | None:
    """Seconds since the epoch of a UTC timestamp (``2026-12-23T12:00Z``, a day alone, or a file stamp), or None."""
    if not isinstance(text, str):
        return None
    m = _TIME.match(text.strip()) or _STAMP.match(text.strip())
    if not m:
        return None
    y, mo, d, h, mi, s = (int(x) if x else 0 for x in m.groups())
    if not (1 <= mo <= 12 and 1 <= d <= 31 and h < 24 and mi < 60 and s < 60):
        return None
    try:
        return float(timegm((y, mo, d, h, mi, s, 0, 0, 0)))
    except (ValueError, OverflowError):
        return None


def iso(t) -> str | None:
    """``2026-12-23T12:00:00Z``."""
    return None if t is None else strftime("%Y-%m-%dT%H:%M:%SZ", gmtime(int(t)))


def day(t) -> str:
    return strftime("%Y-%m-%d", gmtime(int(t)))


def stamp(t) -> str:
    """The form used in file names: ``20261223T1200Z`` (seconds only when there are any)."""
    g = gmtime(int(t))
    return strftime("%Y%m%dT%H%M%SZ" if g.tm_sec else "%Y%m%dT%H%MZ", g)


def floor_to(t: float, step: float) -> float:
    return t if not step or step <= 0 else float(int(t // step) * step)


def frame_file(time: float, run, ext: str, width=None) -> str:
    """``20261225T1200Z_r20261224T0000Z@1024.png``."""
    name = stamp(time)
    if run is not None:
        name += "_r" + stamp(run)
    if width:
        name += f"@{int(width)}"
    return f"{name}.{ext}"


def parse_frame_file(name: str):
    """(time, run, width, ext) of a frame file name, or None."""
    m = re.match(r"^(\d{8}T\d{4,6}Z)(?:_r(\d{8}T\d{4,6}Z))?(?:@(\d+))?\.(png|jpg|webp)$", name or "")
    if not m:
        return None
    time = parse_time(m.group(1))
    run = parse_time(m.group(2)) if m.group(2) else None
    if time is None or (m.group(2) and run is None):
        return None
    return time, run, int(m.group(3)) if m.group(3) else None, m.group(4)


# ── Catalogue ────────────────────────────────────────────────────────────────

def clean_id(text) -> str | None:
    """A layer id as written anywhere: hyphens become underscores."""
    if not isinstance(text, str):
        return None
    out = text.strip().lower().replace("-", "_")
    return out if _ID.match(out) and len(out) <= 64 else None


def _feed_problem(feed, sources) -> str | None:
    if not isinstance(feed, dict):
        return "a source entry is not an object"
    if feed.get("source") not in sources:
        return f"unknown source {feed.get('source')!r}"
    fetch, time = feed.get("fetch"), feed.get("time")
    if not isinstance(fetch, dict) or not isinstance(time, dict):
        return "fetch and time are required"
    if fetch.get("type") not in FETCH_TYPES:
        return f"fetch type {fetch.get('type')!r} is not built"
    projection = fetch.get("projection", "equirectangular")
    if projection not in ("equirectangular", "web_mercator"):
        return "fetch.projection must be equirectangular or web_mercator"
    if fetch["type"] == "xyz":
        if projection != "web_mercator":
            return "a tile source is web_mercator"
        if not all(token in str(fetch.get("url")) for token in ("{z}", "{x}", "{y}")):
            return "a tile source needs {z}, {x} and {y} in its address"
        if fetch.get("tile_size", 256) not in (256, 512):
            return "fetch.tile_size must be 256 or 512"
        zoom = fetch.get("zoom")
        if zoom is not None and (isinstance(zoom, bool) or not isinstance(zoom, int) or not 0 <= zoom <= MAX_ZOOM):
            return f"fetch.zoom must be a whole number from 0 to {MAX_ZOOM}"
    url = fetch.get("url")
    if not isinstance(url, str) or not url.startswith(("https://", "http://")):
        return "fetch.url must be an http(s) address"
    if fetch["type"] == "wms" and fetch.get("version") not in ("1.1.1", "1.3.0"):
        return "a wms source needs version 1.1.1 or 1.3.0"
    if time.get("mode") not in ("latest", "dated", "forecast"):
        return "time.mode must be latest, dated or forecast"
    if duration(time.get("step")) in (None, 0):
        return "time.step is required"
    if time["mode"] == "forecast" and "{run}" not in str(fetch.get("params", {})) + url:
        return "a forecast source must name its run"
    if time["mode"] != "latest" and not time.get("discover") and duration(time.get("lag")) is None:
        return "a dated source needs time.discover or time.lag"
    if not isinstance(feed.get("refresh"), (int, float)) or feed["refresh"] < 60:
        return "refresh must be at least 60 seconds"
    size = feed.get("size")
    if not (isinstance(size, list) and len(size) == 2 and all(isinstance(n, int) and 16 <= n <= 4096 for n in size)):
        return "size must be [width, height]"
    if feed.get("extent", "global") not in ("global", "coverage"):
        return "extent must be global or coverage"
    if feed.get("extent") == "coverage" and extent_of(feed) is None:
        return "extent: coverage needs a coverage box [west, south, east, north]"
    if fetch["type"] == "xyz" and tile_plan(feed) is None:
        return f"the tiles for this area at that zoom are more than {MAX_TILES}, or wider than {MAX_SIDE} pixels"
    return None


def extent_of(feed: dict) -> list | None:
    """The box a feed's picture covers, ``[west, south, east, north]``, or None when it covers the globe.

    A feed with ``extent: coverage`` is asked for its coverage box alone, so its
    pixels are spent where it has data (radar of one continent). The box must
    not cross 180 degrees.
    """
    if feed.get("extent") != "coverage":
        return None
    box = feed.get("coverage")
    if not (isinstance(box, list) and len(box) == 4 and all(isinstance(n, (int, float)) and not isinstance(n, bool) for n in box)):
        return None
    west, south, east, north = (float(n) for n in box)
    if not (-180.0 <= west < east <= 180.0 and -90.0 <= south < north <= 90.0):
        return None
    return [west, south, east, north]


def read_catalogue(doc) -> tuple[dict, list]:
    """The catalogue in one shape (every layer has a ``sources`` list), and the entries left out.

    A bad entry is skipped, never fatal: the rest of the catalogue still loads.
    """
    out = {"contract": CONTRACT, "sources": {}, "layers": {}, "aliases": {}, "areas": {}}
    problems: list = []
    if not isinstance(doc, dict):
        return out, ["the catalogue is not an object"]
    for sid, source in (doc.get("sources") or {}).items():
        if isinstance(source, dict) and isinstance(source.get("name"), str) and isinstance(source.get("credit_short"), str):
            out["sources"][sid] = dict(source)
        else:
            problems.append(f"source {sid}: name and credit_short are required")
    for lid, layer in (doc.get("layers") or {}).items():
        if clean_id(lid) != lid or lid in ROUTE_WORDS:
            problems.append(f"layer {lid}: not a layer id")
            continue
        if not isinstance(layer, dict) or not isinstance(layer.get("name"), str) or layer.get("kind") not in ("field", "overlay"):
            problems.append(f"layer {lid}: name and kind are required")
            continue
        feeds = layer.get("sources") if isinstance(layer.get("sources"), list) else [layer]
        kept = []
        for feed in feeds:
            problem = _feed_problem(feed, out["sources"])
            if problem:
                problems.append(f"layer {lid}: {problem}")
                continue
            kept.append({k: feed[k] for k in ("source", "opt_in", "credit", "credit_short", "fetch", "time", "refresh", "history", "history_step", "size", "coverage", "extent", "user", "replaces") if k in feed})
        if not kept:
            continue
        entry = {k: layer[k] for k in ("name", "kind", "unit", "legend", "default_opacity") if k in layer}
        entry["aliases"] = [a for a in (clean_id(x) for x in layer.get("aliases") or []) if a]
        entry["sources"] = kept
        out["layers"][lid] = entry
    for lid, layer in out["layers"].items():
        for alias in layer["aliases"]:
            if alias not in out["layers"] and alias not in ROUTE_WORDS:
                out["aliases"].setdefault(alias, lid)
    # area feeds (outlines on a map): their own section, read by areas.py
    out["areas"], area_problems = areas.read_catalogue(doc, out["sources"])
    problems.extend(area_problems)
    return out, problems


def layer_id(catalogue: dict, text) -> str | None:
    """The catalogue id a written id means (hyphen form or alias), or None."""
    lid = clean_id(text)
    if lid is None:
        return None
    if lid in catalogue["layers"]:
        return lid
    return catalogue["aliases"].get(lid)


def feed_of(catalogue: dict, settings: dict, lid: str) -> dict | None:
    """The feed in use for a layer: the chosen source, else the first built-in one that is not opt-in.

    A source of the user's own that feeds a built-in layer is used only when it is chosen
    (adding it never switches a display's pictures by itself), and steps aside while it is paused.
    """
    layer = catalogue["layers"].get(lid)
    if layer is None:
        return None
    chosen = (settings.get("layers", {}).get(lid) or {}).get("source")
    paused = settings.get("paused") or {}
    for feed in layer["sources"]:
        if chosen and feed["source"] == chosen and not (feed.get("replaces") and chosen in paused):
            return feed
    for feed in layer["sources"]:
        if not feed.get("opt_in") and not feed.get("replaces"):
            return feed
    return None


def layer_state(catalogue: dict, settings: dict, lid: str) -> dict:
    """``enabled``, ``available`` and the source in use."""
    feed = feed_of(catalogue, settings, lid)
    entry = settings.get("layers", {}).get(lid) or {}
    available = feed is not None
    if feed is not None:
        source = catalogue["sources"].get(feed["source"], {})
        if source.get("requires_key") and not settings.get("keys", {}).get(feed["source"]):
            available = False
    paused = lid in (settings.get("paused") or {}) or bool(feed and feed["source"] in (settings.get("paused") or {}))
    out = {"enabled": bool(entry.get("enabled")), "available": available and not paused, "source": feed["source"] if feed else None}
    if paused:
        out["paused"] = True
    return out


def public_catalogue(catalogue: dict, settings: dict) -> dict:
    """What a browser gets: the catalogue with ``enabled``, ``available`` and ``source`` on each layer."""
    layers = {}
    for lid, layer in catalogue["layers"].items():
        entry = {**layer, **layer_state(catalogue, settings, lid)}
        entry["sources"] = [_public_feed(feed) for feed in layer["sources"]]
        if layer.get("user") and isinstance(layer.get("legend"), dict) and layer["legend"].get("image"):
            # (a card only needs to know there is one: it asks the legend endpoint for the picture)
            entry["legend"] = {**layer["legend"], "image": True}
        layers[lid] = entry
    # Where a key goes is nobody's business but the fetcher's.
    sources = {sid: {k: v for k, v in source.items() if k != "auth"} for sid, source in catalogue["sources"].items()}
    return {"contract": CONTRACT, "sources": sources, "layers": layers}


def _public_feed(feed: dict) -> dict:
    """A feed as any signed-in user may read it.

    A user layer's addresses are an administrator's (they may be private, and
    people do type keys into them): its ``fetch`` and its time file are left
    out. The administrator's page reads them from the settings instead.
    """
    if not feed.get("user"):
        return feed
    out = {k: v for k, v in feed.items() if k != "fetch"}
    if isinstance(out.get("time"), dict):
        out["time"] = {k: v for k, v in out["time"].items() if k != "sidecar"}
    return out


# ── Settings ─────────────────────────────────────────────────────────────────

def empty_settings() -> dict:
    return {
        "layers": {}, "keys": {}, "cache_max_mb": DEFAULT_CACHE_MB,
        "allow_user_layers": False, "allow_local_sources": False,
        "user": {"sources": {}, "layers": {}}, "paused": {},
        # area feeds (areas.py): which are on, their language, and the user's own
        "areas": areas.empty_settings(),
    }


def read_settings(raw, base: dict) -> dict:
    """The stored record, tidied: ids normalised, unknown layers and odd values dropped.

    ``base`` is the built-in catalogue; the user's own layers are read first,
    so a layer entry may name one of them.
    """
    out = empty_settings()
    if not isinstance(raw, dict):
        return out
    out["allow_user_layers"] = raw.get("allow_user_layers") is True
    out["allow_local_sources"] = raw.get("allow_local_sources") is True
    user = raw.get("user") if isinstance(raw.get("user"), dict) else {}
    for lid, layer in (user.get("layers") or {}).items():
        source = (user.get("sources") or {}).get(lid)
        kept, problem = read_user_layer(lid, layer, source, base, out["allow_local_sources"])
        if problem is None and len(out["user"]["layers"]) < MAX_USER_LAYERS:
            out["user"]["layers"][lid], out["user"]["sources"][lid] = kept
    # What is kept is judged with the user's layers counted in, allowed or not: switching
    # them off only stops their use, and on again everything is as it was.
    catalogue = effective_catalogue(base, {**out, "allow_user_layers": True})
    for lid, since in (raw.get("paused") or {}).items():
        if lid in out["user"]["layers"] and isinstance(since, (int, float)):
            out["paused"][lid] = float(since)
    for written, entry in (raw.get("layers") or {}).items():
        lid = layer_id(catalogue, written)
        if lid is None or not isinstance(entry, dict):
            continue
        kept: dict = {"enabled": bool(entry.get("enabled"))}
        if duration(entry.get("history")) is not None:
            kept["history"] = entry["history"]
        if duration(entry.get("history_step")):
            kept["history_step"] = entry["history_step"]
        if isinstance(entry.get("source"), str) and any(f["source"] == entry["source"] for f in catalogue["layers"][lid]["sources"]):
            kept["source"] = entry["source"]
        out["layers"][lid] = kept
    for sid, key in (raw.get("keys") or {}).items():
        if sid in catalogue["sources"] and isinstance(key, str) and 0 < len(key) <= 512:
            out["keys"][sid] = key
    cap = raw.get("cache_max_mb")
    if isinstance(cap, (int, float)) and not isinstance(cap, bool):
        out["cache_max_mb"] = int(min(MAX_CACHE_MB, max(MIN_CACHE_MB, cap)))
    out["areas"] = areas.read_settings(raw.get("areas"), base.get("areas") or {}, written_problem, out["allow_user_layers"], out["allow_local_sources"])
    return out


def merge_settings(settings: dict, changes, base: dict) -> tuple[dict | None, str | None]:
    """Settings with ``changes`` merged in, or an error naming the field.

    ``layers.<id>`` merges key by key (null removes a key); ``keys.<source>``
    sets a key and null removes it; ``cache_max_mb`` replaces. ``base`` is the
    built-in catalogue.

    User layers: ``allow_user_layers`` and ``allow_local_sources`` are true or
    false. ``user_layers.<id>`` is ``{"layer", "source", "confirm_rights": true}``
    to add or change a layer of the user's own (a new one is enabled), or null
    to remove it with its key. ``resume`` is a list of paused layers to try again.
    """
    if not isinstance(changes, dict):
        return None, "changes must be an object"
    for name in changes:
        if name not in ("layers", "keys", "cache_max_mb", "allow_user_layers", "allow_local_sources", "user_layers", "resume", "areas", "user_areas", "entity_areas"):
            return None, f"{name}: unknown setting"
    out = {
        "layers": {k: dict(v) for k, v in settings["layers"].items()}, "keys": dict(settings["keys"]), "cache_max_mb": settings["cache_max_mb"],
        "allow_user_layers": bool(settings.get("allow_user_layers")), "allow_local_sources": bool(settings.get("allow_local_sources")),
        "user": {"sources": dict((settings.get("user") or {}).get("sources") or {}), "layers": dict((settings.get("user") or {}).get("layers") or {})},
        "paused": dict(settings.get("paused") or {}),
    }
    for name in ("allow_user_layers", "allow_local_sources"):
        if name in changes:
            if not isinstance(changes[name], bool):
                return None, f"{name}: true or false"
            out[name] = changes[name]
    out["areas"], problem = areas.merge_settings(settings.get("areas") or areas.empty_settings(), changes, base.get("areas") or {}, written_problem, out["allow_user_layers"], out["allow_local_sources"])
    if problem:
        return None, problem
    if "user_layers" in changes:
        if not isinstance(changes["user_layers"], dict):
            return None, "user_layers: must be an object"
        for written, entry in changes["user_layers"].items():
            lid = clean_id(written)
            if lid is None or not lid.startswith(USER_PREFIX) or lid == USER_PREFIX:
                return None, f"user_layers.{written}: an id of your own starts with {USER_PREFIX}"
            if entry is None:
                out["user"]["layers"].pop(lid, None)
                out["user"]["sources"].pop(lid, None)
                out["layers"].pop(lid, None)
                out["keys"].pop(lid, None)
                out["paused"].pop(lid, None)
                continue
            if not out["allow_user_layers"]:
                return None, "user_layers: turn on Allow user layers first"
            if not isinstance(entry, dict) or entry.get("confirm_rights") is not True:
                return None, f"user_layers.{written}.confirm_rights: confirm that you have the right to use this source"
            if lid not in out["user"]["layers"] and len(out["user"]["layers"]) >= MAX_USER_LAYERS:
                return None, f"user_layers: at most {MAX_USER_LAYERS} layers of your own"
            kept, problem = read_user_layer(lid, entry.get("layer"), entry.get("source"), base, out["allow_local_sources"])
            if problem:
                return None, f"user_layers.{written}: {problem}"
            new = lid not in out["user"]["layers"]
            out["user"]["layers"][lid], out["user"]["sources"][lid] = kept
            out["paused"].pop(lid, None)
            target = kept[0].get("replaces") or lid
            if new and target == lid:
                out["layers"].setdefault(lid, {})["enabled"] = True
    if "resume" in changes:
        if not isinstance(changes["resume"], list):
            return None, "resume: a list of layer ids"
        for written in changes["resume"]:
            out["paused"].pop(clean_id(written) or "", None)
    # A layer the user removed, or one that no longer passes (local sources switched off), leaves nothing behind.
    for lid in list(out["user"]["layers"]):
        _kept, problem = read_user_layer(lid, out["user"]["layers"][lid], out["user"]["sources"].get(lid), base, out["allow_local_sources"])
        if problem:
            return None, f"user_layers.{lid}: {problem}"
    # What is kept is judged with the user's layers counted in, allowed or not (their state and
    # keys wait for the switch to come back on); what is changed, against the catalogue in use.
    known = effective_catalogue(base, {**out, "allow_user_layers": True})
    for lid in list(out["layers"]):
        if lid not in known["layers"]:
            del out["layers"][lid]
        elif out["layers"][lid].get("source") and not any(f["source"] == out["layers"][lid]["source"] for f in known["layers"][lid]["sources"]):
            del out["layers"][lid]["source"]
    catalogue = effective_catalogue(base, out)
    for written, entry in (changes.get("layers") or {}).items():
        lid = layer_id(catalogue, written)
        if lid is None:
            return None, f"layers.{written}: unknown layer"
        if not isinstance(entry, dict):
            return None, f"layers.{written}: must be an object"
        current = out["layers"].setdefault(lid, {"enabled": False})
        for key, value in entry.items():
            if key == "enabled":
                if not isinstance(value, bool):
                    return None, f"layers.{written}.enabled: true or false"
                current["enabled"] = value
            elif key in ("history", "history_step"):
                if value is None:
                    current.pop(key, None)
                elif duration(value) is None or (key == "history_step" and not duration(value)):
                    return None, f"layers.{written}.{key}: an ISO 8601 duration such as P1D"
                else:
                    current[key] = value
            elif key == "source":
                if value is None:
                    current.pop("source", None)
                elif not any(f["source"] == value for f in catalogue["layers"][lid]["sources"]):
                    return None, f"layers.{written}.source: not a source of this layer"
                else:
                    current["source"] = value
            else:
                return None, f"layers.{written}.{key}: unknown setting"
    for sid, key in (changes.get("keys") or {}).items():
        if sid not in catalogue["sources"]:
            return None, f"keys.{sid}: unknown source"
        if key is None or key == "":
            out["keys"].pop(sid, None)
        elif not isinstance(key, str) or len(key) > 512:
            return None, f"keys.{sid}: a string of at most 512 characters"
        else:
            out["keys"][sid] = key
    if "cache_max_mb" in changes:
        cap = changes["cache_max_mb"]
        if isinstance(cap, bool) or not isinstance(cap, (int, float)) or not MIN_CACHE_MB <= cap <= MAX_CACHE_MB:
            return None, f"cache_max_mb: a number from {MIN_CACHE_MB} to {MAX_CACHE_MB}"
        out["cache_max_mb"] = int(cap)
    return out, None


def masked_settings(settings: dict) -> dict:
    """The record as a browser may see it: a key is only ever reported as present."""
    user = settings.get("user") or {}
    return {
        "layers": {k: dict(v) for k, v in settings["layers"].items()},
        "keys": {sid: {"has_key": True} for sid in settings["keys"]},
        "cache_max_mb": settings["cache_max_mb"],
        "allow_user_layers": bool(settings.get("allow_user_layers")),
        "allow_local_sources": bool(settings.get("allow_local_sources")),
        "user": {"sources": {k: dict(v) for k, v in (user.get("sources") or {}).items()}, "layers": {k: dict(v) for k, v in (user.get("layers") or {}).items()}},
        "paused": {lid: iso(since) for lid, since in (settings.get("paused") or {}).items()},
        "areas": settings.get("areas") or areas.empty_settings(),
    }


def redact(text, keys) -> str:
    """Error text with every stored key taken out, before it is stored or logged."""
    out = str(text)
    for key in keys or ():
        if key:
            # (as written, and as an address carries it)
            for form in {str(key), quote(str(key), safe=""), quote_plus(str(key))}:
                out = out.replace(form, "***")
    return out[:500]


def history_of(feed: dict, entry: dict | None) -> tuple[float, float]:
    """(how far back frames are kept, the spacing kept once a frame is not recent), in seconds."""
    entry = entry or {}
    step = duration(feed["time"].get("step")) or 0.0
    history = duration(entry.get("history"))
    if history is None:
        history = duration(feed.get("history")) or 0.0
    keep = duration(entry.get("history_step")) or duration(feed.get("history_step")) or step
    return history, max(keep, step)


# ── What a source offers ─────────────────────────────────────────────────────

def read_dimension(text) -> list:
    """The times in a WMS time dimension: a comma list, ``start/end/step`` ranges, or both."""
    out: list = []
    for part in str(text or "").split(","):
        part = part.strip()
        if not part:
            continue
        if "/" in part:
            pieces = part.split("/")
            if len(pieces) != 3:
                continue
            start, end, step = parse_time(pieces[0]), parse_time(pieces[1]), duration(pieces[2])
            if start is None or end is None or not step or end < start:
                continue
            count = int((end - start) // step) + 1
            if count > MAX_TIMES:  # keep the newest of an over-long range
                start += (count - MAX_TIMES) * step
                count = MAX_TIMES
            out.extend(start + i * step for i in range(count))
        else:
            t = parse_time(part)
            if t is not None:
                out.append(t)
        if len(out) > MAX_TIMES:
            break
    return sorted(set(out))[-MAX_TIMES:]


def read_capabilities(xml) -> dict:
    """``{"times", "runs", "run"}`` from a per-layer WMS capabilities document.

    ``times`` are the newest run's valid times (or the observed times); ``runs``
    the model runs kept and ``run`` the newest. Read with a pattern, not an XML
    parser: only two elements are wanted, and no parser is fed a stranger's XML.
    """
    out = {"times": [], "runs": [], "run": None}
    if isinstance(xml, bytes):
        xml = xml.decode("utf-8", "replace")
    for m in re.finditer(r"<Dimension\b([^>]*)>([^<]*)</Dimension>", str(xml or "")[:2_000_000]):
        attrs, body = m.group(1), m.group(2)
        name = re.search(r'\bname="([^"]*)"', attrs)
        if not name:
            continue
        if name.group(1) == "time" and not out["times"]:
            out["times"] = read_dimension(body)
        elif name.group(1) == "reference_time" and not out["runs"]:
            out["runs"] = read_dimension(body)
            default = re.search(r'\bdefault="([^"]*)"', attrs)
            out["run"] = parse_time(default.group(1)) if default else None
    if out["runs"] and out["run"] is None:
        out["run"] = out["runs"][-1]
    return out


def _offsets(caps: dict) -> list:
    """A run's valid times as offsets from the run, taken from the newest run's list."""
    if not caps or caps.get("run") is None:
        return []
    return [t - caps["run"] for t in caps.get("times", [])]


def run_for(caps: dict, time: float):
    """The newest listed run that covers a valid time, or None."""
    offsets = set(_offsets(caps))
    for run in sorted(caps.get("runs", []), reverse=True):
        if (time - run) in offsets:
            return run
    return None


def newer_run(feed: dict, caps: dict | None, frame: dict, now: float):
    """The run that should replace a cached forecast frame ahead of now, or None when the frame is good.

    The schedule keeps the valid time now on the newest run; a frame ahead is
    only fetched when a display asks for it, so it is looked at when one does.
    A frame in the past keeps the run it was shown with.
    """
    if feed["time"]["mode"] != "forecast" or not caps or frame["time"] <= now:
        return None
    run = run_for(caps, frame["time"])
    return run if run is not None and (frame.get("run") is None or run > frame["run"]) else None


def offered_times(feed: dict, caps: dict | None, now: float) -> list | None:
    """The times a source lists, where it lists them (None when only a range is known)."""
    mode = feed["time"]["mode"]
    if mode == "latest" or not caps or not caps.get("times"):
        return None
    if mode == "forecast":
        offsets = _offsets(caps)
        out: set = set()
        for run in caps.get("runs", []):
            out.update(run + o for o in offsets)
        return sorted(out)
    return list(caps["times"])


def offered(feed: dict, caps: dict | None, now: float) -> dict:
    """``{"from", "to", "step"}``: what the source has, as timestamps (None where unknown)."""
    time = feed["time"]
    step = time.get("step")
    if time["mode"] == "latest":
        return {"from": None, "to": None, "step": step}
    times = offered_times(feed, caps, now)
    if times:
        return {"from": iso(times[0]), "to": iso(times[-1]), "step": step}
    if time["mode"] == "forecast":
        return {"from": None, "to": None, "step": step}
    newest = floor_to(now - (duration(time.get("lag")) or 0.0), duration(step) or 0.0)
    past = duration(time.get("past")) or 0.0
    return {"from": iso(newest - past), "to": iso(newest), "step": step}


def snap(feed: dict, caps: dict | None, time: float, now: float):
    """The time the source offers at or before ``time`` and within ``max_gap`` of it, or None."""
    spec = feed["time"]
    if spec["mode"] == "latest":
        return None
    gap = duration(spec.get("max_gap"))
    if gap is None:
        gap = duration(spec.get("step")) or 0.0
    times = offered_times(feed, caps, now)
    if times is not None:
        best = None
        for t in times:
            if t <= time:
                best = t
            else:
                break
        return best if best is not None and time - best <= gap else None
    if spec["mode"] == "forecast":
        return None
    step = duration(spec.get("step")) or 0.0
    newest = floor_to(now - (duration(spec.get("lag")) or 0.0), step)
    oldest = newest - (duration(spec.get("past")) or 0.0)
    t = floor_to(min(time, newest), step)
    return t if oldest <= t and time - t <= gap else None


def newest_time(feed: dict, caps: dict | None, now: float):
    """The newest frame worth asking for now (None for a newest-only source, which has no times)."""
    spec = feed["time"]
    if spec["mode"] == "latest":
        return None
    times = offered_times(feed, caps, now)
    if times is not None:
        if spec["mode"] == "forecast":  # the valid time now, not the end of the run
            past = [t for t in times if t <= now]
            return past[-1] if past else times[0]
        return times[-1]
    if spec["mode"] == "forecast":
        return None
    return floor_to(now - (duration(spec.get("lag")) or 0.0), duration(spec.get("step")) or 0.0)


def wanted_times(feed: dict, entry: dict | None, caps: dict | None, now: float) -> list:
    """The times the schedule keeps for a feed, newest first: the newest, then back to ``history``.

    A forecast keeps only the valid time now (its past is what the cache kept),
    and a newest-only source has nothing to go back to.
    """
    newest = newest_time(feed, caps, now)
    if newest is None:
        return []
    if feed["time"]["mode"] == "forecast":
        return [newest]
    history, keep = history_of(feed, entry)
    step = duration(feed["time"].get("step")) or 0.0
    times = offered_times(feed, caps, now)
    oldest_offered = times[0] if times else newest - (duration(feed["time"].get("past")) or history)
    out = [newest]
    if not keep:
        return out
    t = floor_to(newest - step, keep) if keep > step else newest - step
    floor = max(newest - history, oldest_offered)
    while t >= floor and len(out) < MAX_TIMES:
        if times is None or t in times:
            out.append(t)
        t -= keep
    return out


def frames_needed(feed: dict, entry: dict | None, ahead: int | None = None) -> int:
    """How many pictures a feed holds once its history (and a forecast's time ahead) is full.

    For the Weather page's estimate. ``ahead`` is how many times ahead
    of now the source lists, when that is known (a model is often hourly for a
    few days and coarser after); without it a forecast counts its ``future``
    by its step. A forecast's pictures ahead are only fetched as displays ask
    for them, so this is the most it holds, when a timeline is played through.
    """
    mode = feed["time"]["mode"]
    step = duration(feed["time"].get("step")) or 0.0
    history, keep = history_of(feed, entry)
    if mode == "dated":
        past = duration(feed["time"].get("past"))
        if past is not None:
            history = min(history, past)
    count = 1 + (int(history // keep) if keep else 0)
    if mode == "forecast":
        count += ahead if ahead is not None else (int((duration(feed["time"].get("future")) or 0.0) // step) if step else 0)
    return min(MAX_TIMES, count)


def dev_limits(raw) -> dict:
    """The daily limits a development catalogue names, those that are whole numbers from 1 to 20000."""
    raw = raw if isinstance(raw, dict) else {}
    return {k: raw[k] for k in ("requests_per_day", "alert_checks_per_day") if type(raw.get(k)) is int and 1 <= raw[k] <= 20000}


def limits(settings: dict, dev: dict | None = None) -> dict:
    """The limits the integration holds itself to, for the page to show beside what was used."""
    return {
        "requests_per_day": BUDGET_PER_DAY, "requests_per_minute": BUDGET_PER_MINUTE, "alert_checks_per_day": ALERTS_PER_DAY,
        "at_once": MAX_CONCURRENT, "user_frames_per_hour": USER_FRAMES_PER_HOUR, "user_requests_per_hour": USER_REQUESTS_PER_HOUR,
        "user_min_refresh": USER_MIN_REFRESH, "tiles_per_frame": MAX_TILES, "picture_bytes": MAX_BYTES,
        "cache_max_mb": settings.get("cache_max_mb", DEFAULT_CACHE_MB),
        **(dev or {}),
    }


def renew_rule(feed: dict, now: float) -> dict | None:
    """What ``next_fetch`` needs to renew a dated feed's unfinished frames (``time.renew``), or None.

    A frame is unfinished while it was fetched before its period ended plus
    ``renew``: a day's picture taken during the day, which the source is
    still adding to.
    """
    spec = feed["time"]
    after = duration(spec.get("renew"))
    if spec.get("mode") != "dated" or after is None:
        return None
    return {"now": now, "refresh": float(feed["refresh"]), "until": (duration(spec.get("step")) or 0.0) + after}


def next_fetch(wanted: list, frames: list, skip=(), renew: dict | None = None) -> float | None:
    """The first wanted time the cache lacks: the newest first, then one older frame a cycle.

    With ``renew`` (``renew_rule``) an unfinished frame is fetched again: once a
    refresh has passed when nothing is missing, and once two have when an older
    frame is missing, so renewing a day's picture and filling the history take
    turns. A missing frame newer than the unfinished one always goes first.
    """
    have = {f["time"]: f for f in frames}
    missing = next((t for t in wanted if t not in have and t not in skip), None)
    if renew:
        for t in wanted:
            frame = have.get(t)
            if frame is None or t in skip or frame.get("fetched") is None:
                continue
            if missing is not None and missing > t:
                break
            if frame["fetched"] >= t + renew["until"]:
                continue
            if renew["now"] - frame["fetched"] >= renew["refresh"] * (0.9 if missing is None else 1.8):
                return t
    return missing


# ── In use, schedule, budget ─────────────────────────────────────────────────

def in_use(subscribed: bool, released_at, last_used, now: float, step: float) -> bool:
    """A layer is fetched on schedule only while a display shows it, or did lately."""
    if subscribed:
        return True
    if released_at is not None and now - released_at < RELEASE_GRACE:
        return True
    return last_used is not None and now - last_used < max(USE_WINDOW, 3 * (step or 0.0))


def next_check(now: float, refresh: float, rand: float) -> float:
    """When a layer is looked at next: ``refresh`` seconds on, up to 10% later so layers do not fire together."""
    return now + refresh * (1.0 + 0.1 * min(1.0, max(0.0, rand)))


def retry_delay(failures: int) -> float:
    """Back-off after the nth failure in a row: 1, 2, 4 minutes and so on, to an hour."""
    return min(RETRY_MAX, RETRY_FIRST * (2 ** max(0, min(failures, 12) - 1)))


def budget_allows(sent: list, now: float, per_minute: int = BUDGET_PER_MINUTE, per_day: int = BUDGET_PER_DAY) -> tuple[bool, list]:
    """Whether one more request to a host fits its budget, and the times kept (this one added if so)."""
    kept = [t for t in sent if now - t < 86400.0]
    last_minute = sum(1 for t in kept if now - t < 60.0)
    if last_minute >= per_minute or len(kept) >= per_day:
        return False, kept
    kept.append(now)
    return True, kept


def alert_allows(checks: list, sent: list, now: float, per_day: int = ALERTS_PER_DAY) -> tuple[bool, list, list]:
    """Whether one more check of an area feed may go to a host: (allowed, alert checks kept, all requests kept).

    Alerts go first: a host's spent budget does not hold a check back, only the ceiling on the
    checks themselves does. A check still counts in the host's requests, so it is the pictures
    that make room for it.
    """
    checks = [t for t in checks if now - t < 86400.0]
    sent = [t for t in sent if now - t < 86400.0]
    if len(checks) >= per_day:
        return False, checks, sent
    return True, checks + [now], sent + [now]


def host_of(url: str) -> str:
    m = re.match(r"^[a-z]+://([^/?#]+)", str(url or ""), re.I)
    return m.group(1).lower() if m else ""


# ── Requests and replies ─────────────────────────────────────────────────────

def user_agent(version: str) -> str:
    return f"LCARdS/{version} (+https://lcards.unimatrix01.ca)"


def _fill(value, time, run) -> str:
    out = str(value)
    if time is not None:
        out = out.replace("{time}", iso(time)).replace("{date}", day(time))
    if run is not None:
        out = out.replace("{run}", iso(run))
    return out


def _headers(version: str, etag=None, modified=None) -> dict:
    # No Cache-Control or Pragma here, ever: a provider's cache is never bypassed.
    headers = {"User-Agent": user_agent(version)}
    if etag:
        headers["If-None-Match"] = etag
    if modified:
        headers["If-Modified-Since"] = modified
    return headers


def _with_key(request: dict, auth, key) -> dict:
    """Place a key where the source's ``auth`` says, when the request is built."""
    if key and isinstance(auth, dict) and auth.get("name"):
        if auth.get("in") == "header":
            request["headers"][auth["name"]] = key
        else:
            request["params"][auth["name"]] = key
    return request


def frame_request(feed: dict, version: str, time=None, run=None, etag=None, modified=None, auth=None, key=None) -> dict:
    """``{"url", "params", "headers"}`` for one frame of a feed."""
    fetch = feed["fetch"]
    params: dict = {}
    if fetch["type"] == "wms":
        width, height = feed["size"]
        params = {"SERVICE": "WMS", "VERSION": fetch["version"], "REQUEST": "GetMap", "STYLES": "", "FORMAT": "image/png", "TRANSPARENT": "TRUE", "WIDTH": str(width), "HEIGHT": str(height)}
        # The two versions name the reference system differently.
        system = "CRS" if fetch["version"] == "1.3.0" else "SRS"
        if fetch.get("projection") == "web_mercator":
            # Web Mercator is easting then northing in both versions; the picture is re-projected once it arrives.
            plan = picture_plan(feed)
            half = 20037508.342789244
            params[system] = "EPSG:3857"
            params["BBOX"] = ",".join(f"{v:.2f}" for v in (
                plan["west"] / 180.0 * half, (1.0 - 2.0 * plan["bottom"]) * half, plan["east"] / 180.0 * half, (1.0 - 2.0 * plan["top"]) * half))
            params["WIDTH"], params["HEIGHT"] = str(plan["width"]), str(plan["height"])
        else:
            west, south, east, north = (f"{n:g}" for n in (extent_of(feed) or [-180.0, -90.0, 180.0, 90.0]))
            params[system] = "EPSG:4326"
            # The two versions order the box differently.
            params["BBOX"] = f"{south},{west},{north},{east}" if fetch["version"] == "1.3.0" else f"{west},{south},{east},{north}"
    for name, value in (fetch.get("params") or {}).items():
        params[name] = _fill(value, time, run)
    request = {"url": _fill(fetch["url"], time, run), "params": params, "headers": _headers(version, etag, modified)}
    return _with_key(request, auth, key)


def capabilities_request(feed: dict, version: str, auth=None, key=None) -> dict | None:
    """The per-layer capabilities request of a WMS feed that lists its times, or None."""
    fetch = feed["fetch"]
    if fetch["type"] != "wms" or feed["time"].get("discover") != "capabilities":
        return None
    layers = (fetch.get("params") or {}).get("LAYERS")
    if not layers:
        return None
    params = {"service": "WMS", "version": fetch["version"], "request": "GetCapabilities", "layer": layers}
    return _with_key({"url": fetch["url"], "params": params, "headers": _headers(version)}, auth, key)


def legend_request(layer: dict, version: str) -> dict | None:
    """The request for a layer's legend picture (``legend.image``), or None when it has none."""
    legend = layer.get("legend")
    url = legend.get("image") if isinstance(legend, dict) else None
    if not isinstance(url, str) or not url.startswith(("https://", "http://")):
        return None
    return {"url": url, "params": {}, "headers": _headers(version)}


def sidecar_request(feed: dict, version: str) -> dict | None:
    """The request for a newest-only feed's time file, or None."""
    spec = feed["time"]
    side = spec.get("sidecar")
    if spec.get("from") != "sidecar" or not isinstance(side, dict) or not side.get("url"):
        return None
    return {"url": side["url"], "params": {}, "headers": _headers(version)}


def picture_type(head: bytes) -> str | None:
    """``png``, ``jpg`` or ``webp`` from a file's first bytes, or None."""
    if head[:8] == b"\x89PNG\r\n\x1a\n":
        return "png"
    if head[:3] == b"\xff\xd8\xff":
        return "jpg"
    if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        return "webp"
    return None


CONTENT_TYPES = {"png": "image/png", "jpg": "image/jpeg", "webp": "image/webp"}


def classify_reply(status: int, content_type, head: bytes) -> tuple[str, str]:
    """What a reply is: ``("frame", ext)``, ``("unchanged", "")``, ``("nomatch", text)`` or ``("error", text)``.

    A WMS can answer status 200 with an XML error in place of a picture, so a
    reply is a frame only if it starts as a picture.
    """
    if status == 304:
        return "unchanged", ""
    if status != 200:
        return "error", f"status {status}"
    ext = picture_type(head or b"")
    if ext:
        return "frame", ext
    text = (head or b"")[:600].decode("utf-8", "replace")
    if "NoMatch" in text:
        return "nomatch", "the source has no data for that time or run"
    found = re.search(r"<ServiceException[^>]*>\s*([^<]{1,200})", text)
    if found:
        return "error", found.group(1).strip()
    return "error", f"not a picture ({str(content_type or 'no content type')[:60]})"


def max_age(cache_control) -> float | None:
    m = re.search(r"max-age\s*=\s*(\d+)", str(cache_control or ""), re.I)
    return float(m.group(1)) if m else None


def frame_time(feed: dict, now: float, modified=None, sidecar=None) -> tuple[float, str]:
    """(time, basis) of a newest-only feed's picture, read as ``time.from`` says."""
    spec = feed["time"]
    source = spec.get("from", "fetched")
    basis = spec.get("basis", "fetched")
    if source == "sidecar" and isinstance(sidecar, dict):
        t = parse_time(sidecar.get((spec.get("sidecar") or {}).get("field", "time")))
        if t is not None:
            return t, basis
    if source == "last_modified" and modified is not None:
        return float(modified), basis
    return floor_to(now, 60.0), "fetched"


# ── Frames in the cache ──────────────────────────────────────────────────────

def frame_record(time: float, run, basis: str, fetched: float, size: int, ext: str, empty: bool = False, etag=None, extent=None) -> dict:
    """``extent`` is the box the picture covers (None: the globe), kept with the frame: a frame stored before its feed changed keeps its own."""
    record = {"time": time, "run": run, "basis": basis, "fetched": fetched, "bytes": size, "empty": bool(empty), "ext": ext, "etag": etag}
    if extent:
        record["extent"] = list(extent)
    return record


def extent_text(extent) -> str | None:
    """A box as the ``X-LCARdS-Extent`` header carries it: west,south,east,north."""
    return ",".join(f"{float(n):g}" for n in extent) if extent else None


def public_frame(frame: dict) -> dict:
    """A frame as the contract lists it."""
    out = {"time": iso(frame["time"]), "run": iso(frame.get("run")), "basis": frame.get("basis"), "fetched": iso(frame.get("fetched")), "bytes": frame.get("bytes", 0), "empty": bool(frame.get("empty"))}
    if frame.get("extent"):
        out["extent"] = frame["extent"]
    return out


def choose_frame(frames: list, time: float | None, max_gap: float | None):
    """The frame to serve for a time: that one, or the nearest earlier one within ``max_gap``.

    ``time`` None means the newest. Empty frames are never chosen.
    """
    usable = sorted((f for f in frames if not f.get("empty")), key=lambda f: f["time"])
    if not usable:
        return None
    if time is None:
        return usable[-1]
    best = None
    for f in usable:
        if f["time"] <= time:
            best = f
        else:
            break
    if best is None:
        return None
    if max_gap is not None and time - best["time"] > max_gap:
        return None
    return best


def nearer_hour(feed: dict, caps: dict | None, frames: list, frame: dict, time: float | None, now: float):
    """The forecast time between a cached frame and ``time`` that the source offers and the cache lacks, or None.

    ``choose_frame`` takes a frame up to ``max_gap`` old, so a display has something at once. For a
    forecast that is not the best there is: the source has every step. A frame that came back empty
    is in the cache too, and is not asked for again.
    """
    if time is None or feed["time"]["mode"] != "forecast":
        return None
    target = snap(feed, caps, time, now)
    if target is None or target <= frame["time"] or any(f["time"] == target for f in frames):
        return None
    return target


def nearest_frame(frames: list, time: float):
    usable = [f for f in frames if not f.get("empty")]
    return min(usable, key=lambda f: abs(f["time"] - time)) if usable else None


def max_gap_of(feed: dict) -> float | None:
    """How far before the time asked for a frame may lie. A newest-only source has no limit."""
    spec = feed["time"]
    gap = duration(spec.get("max_gap"))
    if gap is None and spec["mode"] != "latest":
        gap = duration(spec.get("step"))
    return gap


def evict(feeds: list, cap_bytes: int, now: float) -> list:
    """The frames to delete after a store, as ``(key, time, run)``.

    ``feeds`` is a list of ``{"key", "in_use", "history", "keep", "step",
    "frames"}``. First the frames older than a feed's history, and those off
    its kept spacing once they are more than one kept step in the past (a
    forecast's frames ahead of now are never thinned: a display asked for
    them); then, while the total is over the cap, the frame furthest from now
    across all feeds, which for the past is the oldest. The newest frame of a
    feed in use is never dropped, even over the cap, and neither is the frame
    for now.
    """
    drop: list = []
    left: list = []
    for feed in feeds:
        frames = sorted(feed["frames"], key=lambda f: f["time"])
        if not frames:
            continue
        newest = frames[-1]
        history, keep, step = feed.get("history") or 0.0, feed.get("keep") or 0.0, feed.get("step") or 0.0
        for f in frames:
            if f is newest:
                left.append((feed, f, True))
                continue
            recent = min(now, newest["time"])
            too_old = f["time"] < recent - history
            # Off the kept spacing, and more than one kept step in the past.
            thinned = keep > step and f["time"] % keep != 0 and f["time"] < recent - keep
            if too_old or thinned:
                drop.append((feed["key"], f["time"], f.get("run")))
            else:
                left.append((feed, f, False))
    total = sum(f.get("bytes", 0) for _, f, _ in left)
    # the frame a display shows now: the newest at or before now, per feed
    current = {}
    for feed, f, _ in left:
        if f["time"] <= now and f["time"] >= current.get(feed["key"], float("-inf")):
            current[feed["key"]] = f["time"]
    for feed, f, newest in sorted(left, key=lambda item: -abs(item[1]["time"] - now)):
        if total <= cap_bytes:
            break
        if feed.get("in_use") and (newest or current.get(feed["key"]) == f["time"]):
            continue
        drop.append((feed["key"], f["time"], f.get("run")))
        total -= f.get("bytes", 0)
    return drop


def stale_after(feed: dict) -> float:
    """Seconds after its time at which a frame reads as stale: twice the step plus the delay."""
    spec = feed["time"]
    return 2 * (duration(spec.get("step")) or 0.0) + (duration(spec.get("lag")) or 0.0)


# ── User layers ──────────────────────────────────────────────────────────────
#
# A layer of the user's own is a catalogue entry kept in the weather settings.
# The integration fetches its address on a schedule from the server, so it is
# held to more than a built-in layer: where it may point, how often, and what
# happens when it keeps failing. Nothing here is asked of a built-in layer.

USER_PREFIX = "user_"
MAX_USER_LAYERS = 24
# A user layer is checked no more often than this (seconds)
USER_MIN_REFRESH = 300
# To one host, across all user layers: frames fetched in an hour, and requests in all (a frame of tiles is many)
USER_FRAMES_PER_HOUR = 60
USER_REQUESTS_PER_HOUR = 1000
# A user layer that failed for this long is paused until an administrator resumes it
PAUSE_AFTER = 86400.0
MAX_REDIRECTS = 5
MAX_TILES = 64
MAX_ZOOM = 12
MAX_SIDE = 4096
TILE_BYTES = 2 * 1024 * 1024
# Web Mercator ends here: beyond it a re-projected picture is transparent
MERCATOR_LAT = 85.0511287798066

# Names that mean this machine or its neighbours, whatever they resolve to
_LOCAL_SUFFIXES = (".local", ".localhost", ".internal", ".lan", ".home", ".home.arpa", ".local.hass.io", ".intranet", ".corp")


def address_is_local(text) -> bool:
    """Whether an address is anything but a public one: private, loopback, link-local, reserved, or not an address."""
    try:
        ip = ipaddress.ip_address(str(text).split("%")[0].strip("[]"))
    except ValueError:
        return True
    if ip.version == 6:
        inner = ip.ipv4_mapped or ip.sixtofour or (ip.teredo[1] if ip.teredo else None)
        if inner is None and ip in ipaddress.ip_network("64:ff9b::/96"):
            inner = ipaddress.ip_address(int(ip) & 0xFFFFFFFF)
        if inner is not None:
            ip = inner
    return not ip.is_global


def url_problem(url, allow_local: bool = False) -> str | None:
    """Why the integration will not fetch an address, or None.

    HTTPS only, no sign-in in the address, and no host on the local network
    (by name here; by the address it resolves to when the connection is made).
    With ``allow_local`` (an administrator's switch, for someone running their
    own tile server) plain HTTP and local hosts pass.
    """
    try:
        parts = urlsplit(str(url))
        host = (parts.hostname or "").rstrip(".").lower()
        parts.port  # (a port that is not a number raises here)
    except ValueError:
        return "the address is not valid"
    if parts.scheme not in (("https", "http") if allow_local else ("https",)):
        return "the address must start with https:// or http://" if allow_local else "the address must start with https://"
    if not host:
        return "the address has no host"
    if parts.username is not None or parts.password is not None:
        return "the address must not hold a user name or password"
    if allow_local:
        return None
    try:
        ipaddress.ip_address(host)
        literal = True
    except ValueError:
        literal = False
    if literal:
        return "the address is on the local network" if address_is_local(host) else None
    if "." not in host or host.endswith(_LOCAL_SUFFIXES):
        return "the address is on the local network"
    if _NUMBER.match(host.rsplit(".", 1)[-1]):
        # 127.1, 0177.0.0.1, 0x7f.1: forms of a numeric address that some resolvers read
        # and this check cannot judge. No real name ends in a number.
        return "the address is not a host name: write a numeric address as four plain numbers"
    return None


_NUMBER = re.compile(r"^(?:\d+|0x[0-9a-f]*)$")
# Query names that mean a key, with case and punctuation taken out; and the last word of a
# name written in several (api_key, access-token, client_secret).
_KEY_NAMES = frozenset((
    "key", "apikey", "appkey", "appid", "accesskey", "licensekey", "licencekey", "subscriptionkey", "xapikey",
    "token", "accesstoken", "authtoken", "apitoken", "auth", "authorization", "secret", "clientsecret", "apisecret",
    "password", "passwd", "pwd", "sig", "signature"))
_KEY_WORDS = ("key", "token", "secret", "password")


def key_problem(url, params=None) -> str | None:
    """Why an address as written is refused for holding a key, or None.

    A key belongs in the key field: stored apart, masked, sent only to its
    source and taken out of every error text. One typed into the address is
    none of that. (Only what a user writes is judged this way: a redirect to a
    signed address is the provider's doing.)
    """
    try:
        names = [name for name, _value in parse_qsl(urlsplit(str(url or "")).query, keep_blank_values=True)]
    except ValueError:
        names = []
    for name in [*names, *(params or {})]:
        words = [w for w in re.split(r"[^a-z0-9]+", str(name).lower()) if w]
        if "".join(words) in _KEY_NAMES or (words and words[-1] in _KEY_WORDS):
            return f'the address holds a key ("{name}"): leave it out and enter the key in the key field'
    return None


def written_problem(url, allow_local: bool = False) -> str | None:
    """``url_problem`` for an address a user wrote, which may not hold a key either."""
    return url_problem(url, allow_local) or key_problem(url)


def trial_key(settings: dict, lid: str, layer: dict, typed=None) -> str | None:
    """The key a test of a user layer sends.

    The one typed for the test; else the stored one, and only while the layer
    as written still asks the host the key was stored for (an edited address
    never carries the old key somewhere else).
    """
    if isinstance(typed, str) and typed:
        return typed
    stored = (settings.get("keys") or {}).get(lid)
    saved = ((settings.get("user") or {}).get("layers") or {}).get(lid)
    if not stored or not isinstance(saved, dict):
        return None
    was, now = (saved.get("fetch") or {}).get("url"), (layer.get("fetch") or {}).get("url")
    return stored if isinstance(was, str) and isinstance(now, str) and same_host(was, now) else None


def next_hop(url: str, location, hops: int, allow_local: bool = False) -> tuple[str | None, str | None]:
    """Where a redirect leads, checked like the first address: (address, None) or (None, why not)."""
    if hops >= MAX_REDIRECTS:
        return None, "too many redirects"
    if not location:
        return None, "a redirect with no address"
    target = urljoin(url, str(location))
    problem = url_problem(target, allow_local)
    return (None, f"redirected to an address that is refused ({problem})") if problem else (target, None)


def same_host(a: str, b: str) -> bool:
    """Whether two addresses are the same scheme, host and port: a key travels no further."""
    try:
        x, y = urlsplit(a), urlsplit(b)
        return (x.scheme, x.hostname, x.port) == (y.scheme, y.hostname, y.port)
    except ValueError:
        return False


def user_budget_allows(frames: list, requests: list, now: float, cost: int = 1) -> tuple[bool, list, list]:
    """Whether one more frame of ``cost`` requests to a host fits the user layers' hourly budget.

    Returns (allowed, frame times kept, request times kept), this frame added when allowed.
    """
    frames = [t for t in frames if now - t < 3600.0]
    requests = [t for t in requests if now - t < 3600.0]
    if len(frames) >= USER_FRAMES_PER_HOUR or len(requests) + cost > USER_REQUESTS_PER_HOUR:
        return False, frames, requests
    return True, frames + [now], requests + [now] * cost


def should_pause(failing_since, now: float) -> bool:
    """A user layer that has failed for a day stops being asked for."""
    return failing_since is not None and now - failing_since >= PAUSE_AFTER


def _text(value, most: int) -> str | None:
    return value.strip() if isinstance(value, str) and 0 < len(value.strip()) <= most else None


def default_size(coverage, extent) -> list:
    """The cached picture's size where a user layer names none: 2048 wide, in the shape of what it covers."""
    box = extent_of({"coverage": coverage, "extent": extent})
    if box is None:
        return [2048, 1024]
    west, south, east, north = box
    ratio = (north - south) / (east - west)
    width = 2048 if ratio <= 1.0 else max(16, int(round(2048 / ratio)))
    return [width, max(16, min(MAX_SIDE, int(round(width * ratio))))]


def read_user_layer(lid, layer, source, base: dict, allow_local: bool = False) -> tuple[tuple | None, str | None]:
    """A layer of the user's own, checked: ((layer, source), None) or (None, the problem).

    The same format as a catalogue entry with one source, whose id is the
    layer's. Every address in it must pass ``url_problem``.
    """
    if clean_id(lid) != lid or not str(lid).startswith(USER_PREFIX) or lid == USER_PREFIX or len(lid) > 48:
        return None, f"the id must start with {USER_PREFIX}"
    if not isinstance(layer, dict) or not isinstance(source, dict):
        return None, "layer and source are required"
    name = _text(layer.get("name"), 80)
    if name is None:
        return None, "name: required, at most 80 characters"
    if layer.get("kind") not in ("field", "overlay"):
        return None, "kind: field or overlay"
    credit = _text(source.get("credit"), 500)
    link = source.get("url")
    if credit is None:
        return None, "credit: the credit text is required (the source tag shows it)"
    if url_problem(link) is not None:
        return None, "credit link: an https:// address is required"
    kept_source: dict = {
        "name": _text(source.get("name"), 80) or name, "url": link, "credit": credit,
        "credit_short": _text(source.get("credit_short"), 120) or credit[:120], "requires_key": source.get("requires_key") is True,
    }
    auth = source.get("auth")
    if auth is not None:
        if not isinstance(auth, dict) or auth.get("in") not in ("query", "header") or not re.match(r"^[A-Za-z0-9_-]{1,64}$", str(auth.get("name") or "")):
            return None, "auth: where the key goes (query or header) and its name"
        kept_source["auth"] = {"in": auth["in"], "name": auth["name"]}
    if kept_source["requires_key"] and "auth" not in kept_source:
        return None, "auth: a source that needs a key says where the key goes"
    feed = {k: layer[k] for k in ("fetch", "time", "refresh", "history", "history_step", "size", "coverage", "extent") if k in layer}
    feed["source"] = lid
    feed.setdefault("coverage", "global")
    if "size" not in feed:
        feed["size"] = default_size(feed.get("coverage"), feed.get("extent"))
    fetch = feed.get("fetch") if isinstance(feed.get("fetch"), dict) else {}
    extra = [k for k in fetch if k not in ("type", "version", "url", "params", "projection", "zoom", "tile_size")]
    if extra:
        return None, f"fetch.{extra[0]}: not a setting of a user layer"
    params = fetch.get("params")
    if params is not None and (not isinstance(params, dict) or len(params) > 24 or not all(isinstance(k, str) and isinstance(v, str) and len(k) <= 64 and len(v) <= 400 for k, v in params.items())):
        return None, "fetch.params: names and text values"
    if key_problem("", params):
        return None, f"fetch.params: {key_problem('', params)}"
    problem = _feed_problem(feed, {lid: kept_source})
    if problem:
        return None, problem
    if feed["refresh"] < USER_MIN_REFRESH:
        return None, f"refresh: at least {USER_MIN_REFRESH} seconds"
    if feed["size"][0] * feed["size"][1] > MAX_SIDE * MAX_SIDE // 2:
        return None, "size: at most 8.4 million pixels"
    if duration(feed.get("history", "PT0S")) is None:
        return None, "history: an ISO 8601 duration such as P1D"
    addresses = [("fetch.url", fetch.get("url"))]
    side = feed["time"].get("sidecar")
    if isinstance(side, dict):
        addresses.append(("time.sidecar.url", side.get("url")))
    legend = layer.get("legend")
    if legend is not None:
        if not isinstance(legend, dict) or not isinstance(legend.get("image"), str):
            return None, "legend: a legend picture's address"
        addresses.append(("legend.image", legend["image"]))
    for label, address in addresses:
        # (the tokens are filled with plain values first: an address is judged as it will be sent)
        why = url_problem(_fill(str(address).replace("{z}", "0").replace("{x}", "0").replace("{y}", "0"), 0.0, 0.0), allow_local) or key_problem(address)
        if why:
            return None, f"{label}: {why}"
    if kept_source.get("auth") and "{" in str(fetch.get("url")).split("?")[0].split("/")[2]:
        return None, "fetch.url: the host of a source with a key is written out"
    kept_layer = {"name": name, "kind": layer["kind"], **feed}
    for key in ("unit", "legend"):
        if key in layer:
            kept_layer[key] = layer[key]
    opacity = layer.get("default_opacity")
    if isinstance(opacity, (int, float)) and not isinstance(opacity, bool):
        kept_layer["default_opacity"] = min(1.0, max(0.0, float(opacity)))
    replaces = layer.get("replaces")
    if replaces is not None:
        if replaces not in base["layers"]:
            return None, "replaces: not a built-in layer"
        kept_layer["replaces"] = replaces
    return (kept_layer, kept_source), None


def effective_catalogue(base: dict, settings: dict) -> dict:
    """The catalogue in use: the built-in one, and the user's own layers while they are allowed.

    A user layer is a layer of its own, or with ``replaces`` one more source of
    a built-in layer. Its feed is marked ``user`` so the fetcher guards it.
    """
    user = settings.get("user") or {}
    area_settings = settings.get("areas") or {}
    own_areas = (area_settings.get("user") or {}).get("feeds") or {}
    allowed = bool(settings.get("allow_user_layers"))
    from_entities = areas.entity_feeds(area_settings)
    if not from_entities and (not allowed or not (user.get("layers") or own_areas)):
        return base
    out = {"contract": base["contract"], "sources": dict(base["sources"]), "layers": {k: dict(v) for k, v in base["layers"].items()}, "aliases": dict(base["aliases"]),
           "areas": areas.effective(base.get("areas") or {}, area_settings, allowed)}
    for fid, (_feed, source) in from_entities.items():
        out["sources"][fid] = source
    if not allowed:
        return out
    for fid in own_areas:
        source = (area_settings["user"].get("sources") or {}).get(fid)
        if fid not in base["sources"] and fid not in base["layers"] and isinstance(source, dict):
            out["sources"][fid] = source
    for lid, layer in (user.get("layers") or {}).items():
        source = (user.get("sources") or {}).get(lid)
        if lid in base["layers"] or lid in base["sources"] or not isinstance(source, dict):
            continue
        out["sources"][lid] = {**source, "user": True}
        feed = {k: layer[k] for k in ("source", "fetch", "time", "refresh", "history", "history_step", "size", "coverage", "extent") if k in layer}
        feed["user"] = True
        target = layer.get("replaces")
        if target in out["layers"]:
            entry = out["layers"][target]
            out["layers"][target] = {**entry, "sources": [*entry["sources"], {**feed, "replaces": True}]}
            continue
        entry = {k: layer[k] for k in ("name", "kind", "unit", "legend", "default_opacity") if k in layer}
        entry["aliases"] = []
        entry["user"] = True
        entry["sources"] = [feed]
        out["layers"][lid] = entry
    return out


# ── Web Mercator ─────────────────────────────────────────────────────────────
#
# Mercator and equirectangular share the same linear longitude, so converting
# between them only moves rows: no per-pixel warp. y runs 0 at the top of the
# Mercator square (85.05 north) to 1 at its bottom.

def merc_y(lat: float) -> float:
    lat = max(-MERCATOR_LAT, min(MERCATOR_LAT, float(lat)))
    return (1.0 - math.log(math.tan(math.pi / 4.0 + math.radians(lat) / 2.0)) / math.pi) / 2.0


def merc_lat(y: float) -> float:
    return math.degrees(2.0 * math.atan(math.exp(math.pi * (1.0 - 2.0 * y))) - math.pi / 2.0)


def _mercator_box(feed: dict) -> list:
    west, south, east, north = extent_of(feed) or [-180.0, -90.0, 180.0, 90.0]
    return [west, max(south, -MERCATOR_LAT), east, min(north, MERCATOR_LAT)]


def tile_plan(feed: dict) -> dict | None:
    """The tiles one frame of a tile source is made of, or None when no zoom fits.

    The zoom is ``fetch.zoom``, or the deepest whose tiles over the picture's
    box are at most MAX_TILES and at most MAX_SIDE pixels a side. ``west``,
    ``east`` (degrees) and ``top``, ``bottom`` (Mercator y) say what the
    stitched picture covers, which is the tiles' own edges, not the box's.
    """
    fetch = feed["fetch"]
    west, south, east, north = _mercator_box(feed)
    if not (east > west and north > south):
        return None
    tile = fetch.get("tile_size", 256)
    found = None
    for z in ([fetch["zoom"]] if fetch.get("zoom") is not None else range(MAX_ZOOM + 1)):
        n = 2 ** z
        x0 = min(n - 1, max(0, int(math.floor((west + 180.0) / 360.0 * n))))
        x1 = min(n - 1, max(x0, int(math.ceil((east + 180.0) / 360.0 * n)) - 1))
        y0 = min(n - 1, max(0, int(math.floor(merc_y(north) * n))))
        y1 = min(n - 1, max(y0, int(math.ceil(merc_y(south) * n)) - 1))
        across, down = x1 - x0 + 1, y1 - y0 + 1
        if across * down > MAX_TILES or across * tile > MAX_SIDE or down * tile > MAX_SIDE:
            break
        found = {
            "z": z, "x0": x0, "x1": x1, "y0": y0, "y1": y1, "tile": tile, "count": across * down,
            "width": across * tile, "height": down * tile,
            "west": x0 / n * 360.0 - 180.0, "east": (x1 + 1) / n * 360.0 - 180.0, "top": y0 / n, "bottom": (y1 + 1) / n,
        }
    return found


def tiles_problem(asked: int, got: int, errors: list) -> str | None:
    """Why the tiles fetched for one frame do not make a picture, or None.

    A tile that is not there (204, 404) is no error: over open sea a source
    often has none, and that part of the picture is clear. A tile that failed
    for real (a status of the 500s, a timeout, something that is no picture)
    would leave a hole that looks the same, in a picture stored as good and
    not fetched again: so one such failure fails the frame, and it is tried
    again with the usual waits.
    """
    if errors:
        return f"{len(errors)} of {asked} tiles failed: {errors[0]}"
    return None if got else "the source has no tiles for that time"


def picture_plan(feed: dict) -> dict:
    """What one Web Mercator picture (an ``image`` or ``wms`` source) covers, and for a WMS the size to ask for."""
    west, south, east, north = _mercator_box(feed)
    top, bottom = merc_y(north), merc_y(south)
    width = int(feed["size"][0])
    height = max(1, min(MAX_SIDE, int(round(width * (bottom - top) / ((east - west) / 360.0)))))
    return {"west": west, "east": east, "top": top, "bottom": bottom, "width": width, "height": height}


def tile_requests(feed: dict, version: str, plan: dict, time=None, run=None, auth=None, key=None) -> list:
    """One request per tile of a frame, row by row: ``{"x", "y", "url", "params", "headers"}``."""
    fetch = feed["fetch"]
    out = []
    for y in range(plan["y0"], plan["y1"] + 1):
        for x in range(plan["x0"], plan["x1"] + 1):
            place = lambda value: _fill(value, time, run).replace("{z}", str(plan["z"])).replace("{x}", str(x)).replace("{y}", str(y))  # noqa: E731
            request = {"url": place(fetch["url"]), "params": {name: place(value) for name, value in (fetch.get("params") or {}).items()}, "headers": _headers(version)}
            out.append({"x": x, "y": y, **_with_key(request, auth, key)})
    return out


def row_edges(height: int, south: float, north: float, top: float, bottom: float, source_height: int) -> list:
    """For each of the ``height + 1`` row edges of an equirectangular picture from ``north`` down to ``south``:

    the row of the Mercator source picture (which covers Mercator y ``top`` to
    ``bottom`` in ``source_height`` rows) that lies there, as a fraction of a
    row; None beyond where Mercator, or the source, has data.
    """
    out = []
    for r in range(height + 1):
        lat = north - r * (north - south) / height
        if abs(lat) > MERCATOR_LAT + 1e-9:
            out.append(None)
            continue
        y = (merc_y(lat) - top) / (bottom - top) * source_height
        out.append(y if -1e-6 <= y <= source_height + 1e-6 else None)
    return out


def column_span(west: float, east: float, source_west: float, source_east: float, source_width: int) -> tuple[float, float]:
    """The columns of the source picture that the box's west and east edges fall on (longitude is linear in both)."""
    scale = source_width / (source_east - source_west)
    return (west - source_west) * scale, (east - source_west) * scale


def needs_reprojection(feed: dict) -> bool:
    return feed["fetch"].get("projection") == "web_mercator"
