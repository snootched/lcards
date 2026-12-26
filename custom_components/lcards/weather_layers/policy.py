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

import re
from calendar import timegm
from time import gmtime, strftime

CONTRACT = 1
ROUTE_WORDS = ("frames", "latest", "catalogue", "legend")
# A legend picture is asked for again this long after it was fetched
LEGEND_MAX_AGE = 30 * 86400.0
SIZES = (256, 512, 1024, 2048)
FETCH_TYPES = ("image", "wms")  # "xyz" arrives with user layers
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
    if fetch.get("projection", "equirectangular") != "equirectangular":
        return "only equirectangular sources are built"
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
    out = {"contract": CONTRACT, "sources": {}, "layers": {}, "aliases": {}}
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
            kept.append({k: feed[k] for k in ("source", "opt_in", "fetch", "time", "refresh", "history", "history_step", "size", "coverage", "extent") if k in feed})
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
    """The feed in use for a layer: the chosen source, else the first that is not opt-in."""
    layer = catalogue["layers"].get(lid)
    if layer is None:
        return None
    chosen = (settings.get("layers", {}).get(lid) or {}).get("source")
    for feed in layer["sources"]:
        if chosen and feed["source"] == chosen:
            return feed
    for feed in layer["sources"]:
        if not feed.get("opt_in"):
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
    return {"enabled": bool(entry.get("enabled")), "available": available, "source": feed["source"] if feed else None}


def public_catalogue(catalogue: dict, settings: dict) -> dict:
    """What a browser gets: the catalogue with ``enabled``, ``available`` and ``source`` on each layer."""
    layers = {}
    for lid, layer in catalogue["layers"].items():
        layers[lid] = {**layer, **layer_state(catalogue, settings, lid)}
    return {"contract": CONTRACT, "sources": catalogue["sources"], "layers": layers}


# ── Settings ─────────────────────────────────────────────────────────────────

def empty_settings() -> dict:
    return {"layers": {}, "keys": {}, "cache_max_mb": DEFAULT_CACHE_MB}


def read_settings(raw, catalogue: dict) -> dict:
    """The stored record, tidied: ids normalised, unknown layers and odd values dropped."""
    out = empty_settings()
    if not isinstance(raw, dict):
        return out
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
    return out


def merge_settings(settings: dict, changes, catalogue: dict) -> tuple[dict | None, str | None]:
    """Settings with ``changes`` merged in, or an error naming the field.

    ``layers.<id>`` merges key by key (null removes a key); ``keys.<source>``
    sets a key and null removes it; ``cache_max_mb`` replaces.
    """
    if not isinstance(changes, dict):
        return None, "changes must be an object"
    for name in changes:
        if name not in ("layers", "keys", "cache_max_mb"):
            return None, f"{name}: unknown setting"
    out = {"layers": {k: dict(v) for k, v in settings["layers"].items()}, "keys": dict(settings["keys"]), "cache_max_mb": settings["cache_max_mb"]}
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
    return {
        "layers": {k: dict(v) for k, v in settings["layers"].items()},
        "keys": {sid: {"has_key": True} for sid in settings["keys"]},
        "cache_max_mb": settings["cache_max_mb"],
    }


def redact(text, keys) -> str:
    """Error text with every stored key taken out, before it is stored or logged."""
    out = str(text)
    for key in keys or ():
        if key:
            out = out.replace(key, "***")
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


def next_fetch(wanted: list, frames: list, skip=()) -> float | None:
    """The first wanted time the cache lacks: the newest first, then one older frame a cycle."""
    have = {f["time"] for f in frames}
    for t in wanted:
        if t not in have and t not in skip:
            return t
    return None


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
        # The two versions name the reference system differently and order the box differently.
        west, south, east, north = (f"{n:g}" for n in (extent_of(feed) or [-180.0, -90.0, 180.0, 90.0]))
        if fetch["version"] == "1.3.0":
            params["CRS"] = "EPSG:4326"
            params["BBOX"] = f"{south},{west},{north},{east}"
        else:
            params["SRS"] = "EPSG:4326"
            params["BBOX"] = f"{west},{south},{east},{north}"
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
