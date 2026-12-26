"""Weather layers: area feeds, outlines on a map (alert areas and any other shapes).

A feed is a GeoJSON address the integration fetches like a layer: off until an
administrator switches it on, asked for only while a display shows it. What it
returns is read into one common shape, so a card never sees a provider's own
field names, and thinned so a tablet gets tens of kilobytes, not hundreds.

An area: ``{"id", "kind", "severity", "title", "short", "text", "area",
"from", "until", "shape"}``. Only ``id`` and ``shape`` are certain: an area
need not be an alert. ``shape`` is a list of polygons, each a list of rings
(the first the outline, the rest holes), each ring a list of ``[lon, lat]``.
Text fields are a string, or ``{"en": ..., "fr": ...}`` where the source has
both; ``public`` picks one.

Pure: no Home Assistant imports, tested from node (tests/support/weather-areas.test.js).
"""
from __future__ import annotations

import hashlib
import json
import re
from datetime import datetime, timezone

USER_PREFIX = "user_"
READERS = ("eccc_alerts", "geojson")
KINDS = ("warning", "watch", "advisory", "statement")
LANGUAGES = ("auto", "en", "fr")
# How often a feed is checked, seconds: the choices an administrator has, and what holds until one is made
REFRESH_CHOICES = (300, 600, 900, 1800)
DEFAULT_REFRESH = 600
MAX_BYTES = 2_000_000
MAX_AREAS = 500
MAX_POINTS = 30_000
MAX_USER_FEEDS = 8
# A point is dropped when leaving it out moves the line by less than this, degrees (about 500 m)
TOLERANCE = 0.005
MAX_TEXT = 4000
# What ends a text that was longer than MAX_TEXT
CUT_MARK = " [...]"
ROUTE_WORDS = ("frames", "latest", "catalogue", "legend", "areas")
_ID = re.compile(r"^[a-z0-9]+(_[a-z0-9]+)*$")
_SEVERITY_WORDS = {
    "yellow": 1, "orange": 2, "red": 3, "jaune": 1, "rouge": 3,
    "minor": 0, "moderate": 1, "severe": 2, "extreme": 3, "unknown": 0,
}


def _time(text) -> float | None:
    if not isinstance(text, str) or not text:
        return None
    try:
        when = datetime.fromisoformat(text.replace("Z", "+00:00"))
    except ValueError:
        return None
    if when.tzinfo is None:
        when = when.replace(tzinfo=timezone.utc)
    return when.timestamp()


def _iso(when) -> str | None:
    if not isinstance(when, (int, float)):
        return None
    return datetime.fromtimestamp(when, timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _box(value) -> list | None:
    if not (isinstance(value, list) and len(value) == 4 and all(isinstance(n, (int, float)) and not isinstance(n, bool) for n in value)):
        return None
    west, south, east, north = (float(n) for n in value)
    if not (-180.0 <= west < east <= 180.0 and -90.0 <= south < north <= 90.0):
        return None
    return [west, south, east, north]


def valid_id(fid) -> bool:
    return isinstance(fid, str) and bool(_ID.match(fid)) and fid not in ROUTE_WORDS and len(fid) <= 48


def feed_problem(fid, feed, sources: dict) -> str | None:
    """Why a feed entry cannot be used, or None."""
    if not isinstance(fid, str) or not _ID.match(fid) or fid in ROUTE_WORDS or len(fid) > 48:
        return "not a feed id"
    if not isinstance(feed, dict) or not isinstance(feed.get("name"), str) or not feed["name"].strip():
        return "name: required"
    if feed.get("source") not in sources:
        return "source: not a source of the catalogue"
    if not isinstance(feed.get("url"), str) or not feed["url"].startswith(("https://", "http://")):
        return "url: an address is required"
    if feed.get("reader") not in READERS:
        return f"reader: one of {', '.join(READERS)}"
    refresh = feed.get("refresh")
    if not isinstance(refresh, int) or isinstance(refresh, bool) or refresh < 60:
        return "refresh: seconds, at least 60"
    params = feed.get("params")
    if params is not None and not (isinstance(params, dict) and all(isinstance(k, str) and isinstance(v, str) for k, v in params.items())):
        return "params: names and text values"
    if "coverage" in feed and _box(feed["coverage"]) is None:
        return "coverage: [west, south, east, north]"
    return None


def read_catalogue(doc, sources: dict) -> tuple[dict, list]:
    """The catalogue's ``areas`` section: ``{id: feed}`` and the entries left out."""
    out: dict = {}
    problems: list = []
    section = doc.get("areas") if isinstance(doc, dict) else None
    for fid, feed in (section or {}).items():
        problem = feed_problem(fid, feed, sources)
        if problem:
            problems.append(f"areas {fid}: {problem}")
            continue
        kept = {k: feed[k] for k in ("name", "source", "url", "params", "reader", "refresh", "languages") if k in feed}
        if "coverage" in feed:
            kept["coverage"] = _box(feed["coverage"])
        out[fid] = kept
    return out, problems


def read_user_feed(fid, entry, url_problem, allow_local: bool = False) -> tuple[tuple | None, str | None]:
    """An area feed of the user's own, checked: ((feed, source), None) or (None, the problem).

    ``url_problem(url, allow_local)`` is policy.url_problem: the same address
    rules as a user layer. The source's id is the feed's.
    """
    if not isinstance(fid, str) or not _ID.match(fid) or not fid.startswith(USER_PREFIX) or fid == USER_PREFIX or len(fid) > 48:
        return None, f"the id must start with {USER_PREFIX}"
    if not isinstance(entry, dict):
        return None, "name, url and credit are required"
    name = entry.get("name")
    if not isinstance(name, str) or not name.strip() or len(name) > 80:
        return None, "name: required, at most 80 characters"
    credit = entry.get("credit")
    if not isinstance(credit, str) or not credit.strip() or len(credit) > 500:
        return None, "credit: the credit text is required (the source tag shows it)"
    link = entry.get("credit_url")
    if url_problem(link) is not None:
        return None, "credit link: an https:// address is required"
    why = url_problem(entry.get("url"), allow_local)
    if why:
        return None, f"url: {why}"
    feed = {"name": name.strip(), "source": fid, "url": entry["url"], "reader": "geojson", "refresh": DEFAULT_REFRESH, "user": True}
    source = {"name": name.strip(), "url": link, "credit": credit.strip(), "credit_short": credit.strip()[:120], "requires_key": False, "user": True}
    return (feed, source), None


# ── Reading a provider's answer ──────────────────────────────────────────────

def _first(props: dict, names: tuple):
    for name in names:
        value = props.get(name)
        if value not in (None, ""):
            return value
    return None


def _text(value, limit: int = MAX_TEXT):
    if value is None:
        return None
    text = str(value).strip()
    if len(text) > limit:
        # (a text that is cut says so: the words of an alert are never passed on as if they were whole)
        return text[:limit - len(CUT_MARK)].rstrip() + CUT_MARK
    return text or None


def _pair(props: dict, stem: str, limit: int = MAX_TEXT):
    """A field the source has in English and French, as ``{"en", "fr"}`` (None when it has neither)."""
    en, fr = _text(props.get(f"{stem}_en"), limit), _text(props.get(f"{stem}_fr"), limit)
    if en is None and fr is None:
        return None
    return {"en": en or fr, "fr": fr or en}


def _severity(value) -> int:
    if isinstance(value, bool):
        return 0
    if isinstance(value, (int, float)):
        return max(0, min(3, int(value)))
    return _SEVERITY_WORDS.get(str(value or "").strip().lower(), 0)


def _kind(*texts) -> str | None:
    for text in texts:
        words = str(text or "").lower()
        for kind in KINDS:
            if kind in words:
                return kind
    return None


def _ring(coords) -> list | None:
    if not isinstance(coords, list) or len(coords) < 4:
        return None
    out = []
    for point in coords:
        if not (isinstance(point, (list, tuple)) and len(point) >= 2 and all(isinstance(n, (int, float)) and not isinstance(n, bool) for n in point[:2])):
            return None
        lon, lat = float(point[0]), float(point[1])
        if not (-180.0 <= lon <= 180.0 and -90.0 <= lat <= 90.0):
            return None
        out.append([lon, lat])
    return out


def _shape(geometry) -> list:
    """A GeoJSON Polygon or MultiPolygon as a list of polygons; anything else is no shape."""
    if not isinstance(geometry, dict):
        return []
    kind, coords = geometry.get("type"), geometry.get("coordinates")
    polygons = [coords] if kind == "Polygon" else coords if kind == "MultiPolygon" else []
    out = []
    for polygon in polygons if isinstance(polygons, list) else []:
        rings = [r for r in (_ring(c) for c in (polygon if isinstance(polygon, list) else [])) if r]
        if rings:
            out.append(rings)
    return out


def _eccc(feature: dict, shape: list) -> dict | None:
    props = feature.get("properties") or {}
    if str(props.get("status_en") or "").lower() == "ended":
        return None
    kind = props.get("alert_type") if props.get("alert_type") in KINDS else _kind(props.get("alert_name_en"))
    until = _time(props.get("event_end_datetime")) or _time(props.get("expiration_datetime"))
    return {
        "id": f"{props.get('feature_id') or feature.get('id') or ''}.{props.get('alert_code') or ''}".strip("."),
        "kind": kind, "severity": _severity(props.get("risk_colour_en")),
        # (the provider's own short name is "Snow squall" for a watch and a warning alike: the name on a map says which)
        "title": _pair(props, "alert_name", 200), "short": _pair(props, "alert_name", 80) or _pair(props, "alert_short_name", 80),
        "text": _pair(props, "alert_text"), "area": _pair(props, "feature_name", 200),
        "from": _time(props.get("validity_datetime")) or _time(props.get("publication_datetime")), "until": until, "shape": shape,
    }


def _generic(feature: dict, shape: list, index: int) -> dict:
    props = feature.get("properties") if isinstance(feature.get("properties"), dict) else {}
    title = _text(_first(props, ("headline", "title", "event", "name")), 200)
    return {
        "id": str(_first(props, ("id", "identifier")) or feature.get("id") or f"area_{index}")[:120],
        "kind": _kind(_first(props, ("kind", "messageType")), props.get("event"), title),
        "severity": _severity(_first(props, ("severity", "risk", "level"))),
        "title": title, "short": _text(_first(props, ("event", "short", "name")), 80),
        "text": _text(_first(props, ("description", "text", "summary"))), "area": _text(_first(props, ("areaDesc", "area", "region")), 200),
        "from": _time(_first(props, ("onset", "effective", "start", "from"))), "until": _time(_first(props, ("ends", "expires", "end", "until"))),
        "shape": shape,
    }


def simplify(ring: list, tolerance: float = TOLERANCE) -> list:
    """A ring with the points left out that move its line by less than ``tolerance`` (Douglas-Peucker).

    The first and last point stay, and a ring never goes below a triangle.
    """
    if len(ring) <= 4:
        return ring
    keep = [False] * len(ring)
    keep[0] = keep[-1] = True
    # (the ring closes on itself: split at its farthest point so the first chord has a length)
    far = max(range(1, len(ring) - 1), key=lambda i: (ring[i][0] - ring[0][0]) ** 2 + (ring[i][1] - ring[0][1]) ** 2)
    keep[far] = True
    stack = [(0, far), (far, len(ring) - 1)]
    limit = tolerance * tolerance
    while stack:
        first, last = stack.pop()
        if last - first < 2:
            continue
        ax, ay = ring[first]
        bx, by = ring[last]
        dx, dy = bx - ax, by - ay
        span = dx * dx + dy * dy
        worst, at = 0.0, -1
        for i in range(first + 1, last):
            px, py = ring[i][0] - ax, ring[i][1] - ay
            if span:
                t = max(0.0, min(1.0, (px * dx + py * dy) / span))
                px, py = px - t * dx, py - t * dy
            distance = px * px + py * py
            if distance > worst:
                worst, at = distance, i
        if worst > limit:
            keep[at] = True
            stack.append((first, at))
            stack.append((at, last))
    out = [[round(p[0], 3), round(p[1], 3)] for p, kept in zip(ring, keep) if kept]
    return out if len(out) >= 4 else [[round(p[0], 3), round(p[1], 3)] for p in ring[:3]] + [[round(ring[0][0], 3), round(ring[0][1], 3)]]


def points_of(area: dict) -> int:
    return sum(len(ring) for polygon in area["shape"] for ring in polygon)


def digest(body: bytes, reader: str, now: float) -> tuple[list | None, int, str | None]:
    """A provider's answer as areas: (the areas, how many were left out for the limits, None) or (None, 0, the problem).

    Ended and expired areas are left out; shapes are thinned; the most severe
    are kept when there are more than the limits allow.
    """
    if len(body) > MAX_BYTES:
        return None, 0, "the answer is larger than 2 MB"
    try:
        doc = json.loads(body)
    except ValueError:
        return None, 0, "the answer is not JSON"
    features = doc.get("features") if isinstance(doc, dict) else None
    if not isinstance(features, list):
        return None, 0, "the answer is not a GeoJSON feature collection"
    out, seen = [], set()
    for index, feature in enumerate(features):
        if not isinstance(feature, dict):
            continue
        shape = [[simplify(ring) for ring in polygon] for polygon in _shape(feature.get("geometry"))]
        if not shape:
            continue
        area = _eccc(feature, shape) if reader == "eccc_alerts" else _generic(feature, shape, index)
        if area is None or not area["id"] or area["id"] in seen:
            continue
        if area["until"] is not None and area["until"] <= now:
            continue
        seen.add(area["id"])
        out.append(area)
    # the most severe first, then the newest: what is cut for the limits is the least of them
    out.sort(key=lambda a: (-a["severity"], -(a["from"] or 0.0), a["id"]))
    kept, points = [], 0
    for area in out:
        count = points_of(area)
        if len(kept) >= MAX_AREAS or points + count > MAX_POINTS:
            continue
        kept.append(area)
        points += count
    # (a source that says it has more than it sent, as one asked with a limit does: those count as left out)
    matched = doc.get("numberMatched")
    unsent = matched - len(features) if isinstance(matched, int) and not isinstance(matched, bool) and matched > len(features) else 0
    return kept, len(out) - len(kept) + unsent, None


def language(setting, asked, offered=("en", "fr")) -> str:
    """The language to answer in: the feed's setting unless it is auto, then what the page asked for."""
    for choice in (setting if setting != "auto" else None, str(asked or "")[:2].lower()):
        if choice in offered:
            return choice
    return offered[0]


def _one(value, lang: str):
    return (value.get(lang) or value.get("en")) if isinstance(value, dict) else value


def public(fid: str, areas: list, lang: str, fetched=None, dropped: int = 0) -> dict:
    """What a page gets: every text in one language, times as ISO 8601; an area's ``text`` is its place in ``texts``."""
    out, texts = [], []
    for area in areas:
        item = {"id": area["id"], "severity": area["severity"], "shape": area["shape"]}
        if area.get("kind"):
            item["kind"] = area["kind"]
        for key in ("title", "short", "area"):
            value = _one(area.get(key), lang)
            if value:
                item[key] = value
        # (one alert covers many areas with the same words: the text is sent once, an area holds its place in `texts`)
        text = _one(area.get("text"), lang)
        if text:
            if text not in texts:
                texts.append(text)
            item["text"] = texts.index(text)
        for key in ("from", "until"):
            if area.get(key) is not None:
                item[key] = _iso(area[key])
        out.append(item)
    return {"feed": fid, "language": lang, "fetched": _iso(fetched), "dropped": dropped, "texts": texts, "areas": out}


def etag(payload: dict) -> str:
    """A tag for one answer: the same areas in the same language give the same tag."""
    held = {k: v for k, v in payload.items() if k != "fetched"}
    return '"' + hashlib.sha256(json.dumps(held, sort_keys=True, separators=(",", ":")).encode("utf-8")).hexdigest()[:24] + '"'


# ── Settings ─────────────────────────────────────────────────────────────────

def empty_settings() -> dict:
    return {"feeds": {}, "user": {"feeds": {}, "sources": {}}}


def _is_choice(value) -> bool:
    return isinstance(value, int) and not isinstance(value, bool) and value in REFRESH_CHOICES


def refresh_of(fid: str, feed: dict, settings: dict) -> int:
    """Seconds between checks of a feed: the administrator's choice, else the feed's own."""
    chosen = ((settings.get("feeds") or {}).get(fid) or {}).get("refresh")
    return chosen if _is_choice(chosen) else feed["refresh"]


def effective(base: dict, settings: dict, allowed: bool) -> dict:
    """The feeds in use: the built-in ones, and the user's own while user layers are allowed."""
    out = dict(base)
    if allowed:
        for fid, feed in ((settings.get("user") or {}).get("feeds") or {}).items():
            if fid not in base:
                out[fid] = feed
    return out


def read_settings(raw, base: dict, url_problem, allowed: bool, allow_local: bool) -> dict:
    """The stored area settings, tidied: unknown feeds and odd values dropped."""
    out = empty_settings()
    if not isinstance(raw, dict):
        return out
    user = raw.get("user") if isinstance(raw.get("user"), dict) else {}
    for fid, feed in (user.get("feeds") or {}).items():
        source = (user.get("sources") or {}).get(fid) or {}
        entry = {**(feed if isinstance(feed, dict) else {}), "credit": source.get("credit"), "credit_url": source.get("url")}
        kept, problem = read_user_feed(fid, entry, url_problem, allow_local)
        if problem is None and len(out["user"]["feeds"]) < MAX_USER_FEEDS:
            out["user"]["feeds"][fid], out["user"]["sources"][fid] = kept
    feeds = effective(base, out, allowed) if allowed else {**base, **out["user"]["feeds"]}
    for fid, entry in (raw.get("feeds") or {}).items():
        if fid in feeds and isinstance(entry, dict):
            kept = {"enabled": entry.get("enabled") is True}
            if entry.get("language") in LANGUAGES:
                kept["language"] = entry["language"]
            if _is_choice(entry.get("refresh")):
                kept["refresh"] = entry["refresh"]
            out["feeds"][fid] = kept
    return out


def merge_settings(settings: dict, changes, base: dict, url_problem, allowed: bool, allow_local: bool) -> tuple[dict | None, str | None]:
    """Area settings with ``changes`` merged in, or an error naming the field.

    ``changes`` may hold ``areas``: ``{id: {"enabled": bool, "language": auto|en|fr,
    "refresh": one of REFRESH_CHOICES}}`` and
    ``user_areas``: ``{id: {"name", "url", "credit", "credit_url", "confirm_rights": true}}``
    to add or change a feed of the user's own (a new one is enabled), or null to remove it.
    """
    out = {
        "feeds": {k: dict(v) for k, v in (settings.get("feeds") or {}).items()},
        "user": {"feeds": dict((settings.get("user") or {}).get("feeds") or {}), "sources": dict((settings.get("user") or {}).get("sources") or {})},
    }
    if "user_areas" in changes:
        if not isinstance(changes["user_areas"], dict):
            return None, "user_areas: must be an object"
        for fid, entry in changes["user_areas"].items():
            if entry is None:
                out["user"]["feeds"].pop(fid, None)
                out["user"]["sources"].pop(fid, None)
                out["feeds"].pop(fid, None)
                continue
            if not allowed:
                return None, "user_areas: turn on Allow user layers first"
            if not isinstance(entry, dict) or entry.get("confirm_rights") is not True:
                return None, f"user_areas.{fid}.confirm_rights: confirm that you have the right to use this source"
            if fid in base:
                return None, f"user_areas.{fid}: a built-in feed has this id"
            if fid not in out["user"]["feeds"] and len(out["user"]["feeds"]) >= MAX_USER_FEEDS:
                return None, f"user_areas: at most {MAX_USER_FEEDS} feeds of your own"
            kept, problem = read_user_feed(fid, entry, url_problem, allow_local)
            if problem:
                return None, f"user_areas.{fid}: {problem}"
            new = fid not in out["user"]["feeds"]
            out["user"]["feeds"][fid], out["user"]["sources"][fid] = kept
            if new:
                out["feeds"].setdefault(fid, {})["enabled"] = True
    feeds = {**base, **out["user"]["feeds"]}
    if "areas" in changes:
        if not isinstance(changes["areas"], dict):
            return None, "areas: must be an object"
        for fid, entry in changes["areas"].items():
            if fid not in feeds:
                return None, f"areas.{fid}: unknown feed"
            if not isinstance(entry, dict):
                return None, f"areas.{fid}: must be an object"
            kept = out["feeds"].setdefault(fid, {"enabled": False})
            for key, value in entry.items():
                if key == "enabled" and isinstance(value, bool):
                    kept["enabled"] = value
                elif key == "language" and value in LANGUAGES:
                    kept["language"] = value
                elif key == "refresh" and _is_choice(value):
                    kept["refresh"] = value
                else:
                    return None, f"areas.{fid}.{key}: not a setting, or not a value it takes"
    # a feed that no longer passes (local sources switched off) says so, and stops the change
    for fid, feed in out["user"]["feeds"].items():
        source = out["user"]["sources"].get(fid) or {}
        _kept, problem = read_user_feed(fid, {**feed, "credit": source.get("credit"), "credit_url": source.get("url")}, url_problem, allow_local)
        if problem:
            return None, f"user_areas.{fid}: {problem}"
    out["feeds"] = {fid: entry for fid, entry in out["feeds"].items() if fid in feeds}
    return out, None


def public_feeds(feeds: dict, settings: dict, sources: dict, state: dict) -> dict:
    """The feed list a page gets: each with ``enabled``, its source's credit and how its last fetch went."""
    out = {}
    for fid, feed in feeds.items():
        entry = (settings.get("feeds") or {}).get(fid) or {}
        st = state.get(fid) or {}
        out[fid] = {
            "name": feed["name"], "source": feed["source"], "credit": sources.get(feed["source"]),
            "enabled": bool(entry.get("enabled")), "language": entry.get("language", "auto"), "languages": feed.get("languages") or [],
            "refresh": refresh_of(fid, feed, settings), "coverage": feed.get("coverage"), "user": bool(feed.get("user")),
            "count": len(st.get("areas") or []), "dropped": int(st.get("dropped") or 0), "fetched": _iso(st.get("fetched")), "error": st.get("error"),
        }
    return out
