"""Weather layers: area feeds, outlines on a map (alert areas and any other shapes).

A feed is a GeoJSON address the integration fetches like a layer: off until an
administrator switches it on, asked for only while a display shows it. What it
returns is read into one common shape, so a card never sees a provider's own
field names, and thinned so a tablet gets tens of kilobytes, not hundreds.

An area: ``{"id", "kind", "severity", "level", "title", "short", "text", "area",
"from", "until", "shape"}``. ``severity`` is 0 to 3, the colour it is drawn in; ``level`` is
the source's own word for it ("Orange", "Severe"). Only ``id`` and ``shape`` are certain: an area
need not be an alert. ``shape`` is a list of polygons, each a list of rings
(the first the outline, the rest holes), each ring a list of ``[lon, lat]``.
Text fields are a string, or ``{"en": ..., "fr": ...}`` where the source has
both; ``public`` picks one.

Two kinds of alert come without an outline. One that names zones (``zones``, the
United States) gets their shapes from ``settle`` once the integration has fetched
them, each once. One read from an entity (``entity_areas``) has no shape at all:
``at`` is the place it speaks for, ``[lon, lat]``.

Pure: no Home Assistant imports, tested from node (tests/support/weather-areas.test.js).
"""
from __future__ import annotations

import hashlib
import json
import math
import re
from datetime import datetime, timezone

USER_PREFIX = "user_"
READERS = ("eccc_alerts", "geojson", "dwd", "metno", "nws")
KINDS = ("warning", "watch", "advisory", "statement")
LANGUAGES = ("auto", "en", "fr", "no")
# How often a feed is checked, seconds: the choices an administrator has, and what holds until one is made
REFRESH_CHOICES = (300, 600, 900, 1800)
DEFAULT_REFRESH = 600
MAX_BYTES = 2_000_000
# The most a built-in feed may allow itself (its ``max_mb``)
MOST_MB = 12
MAX_AREAS = 500
MAX_POINTS = 30_000
MAX_USER_FEEDS = 8
# Alerts from an entity of Home Assistant's own (an integration that gives words and no outline)
ENTITY_PREFIX = "entity_"
MAX_ENTITY_FEEDS = 8
_ENTITY = re.compile(r"^(sensor|binary_sensor)\.[a-z0-9_]+$")
_PLACE = re.compile(r"^(zone|person|device_tracker)\.[a-z0-9_]+$")
# A zone's shape is asked for again after this long, and one the source did not have after this long (seconds)
ZONE_KEEP = 120 * 86400.0
ZONE_MISSING_KEEP = 7 * 86400.0
# A zone's outline is thinned until it has no more points than this, and keeps its largest parts
ZONE_POINTS = 160
ZONE_PARTS = 8
MAX_ZONES = 60
# An answer's Expires holds the next check back for at most this long (seconds)
EXPIRES_MOST = 3600.0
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
_COLOUR_WORDS = {"green": 0, "vert": 0, "yellow": 1, "jaune": 1, "orange": 2, "red": 3, "rouge": 3}
# Germany's four levels, in the colours its own maps give them: yellow, orange, red and violet
_DWD_SEVERITY = {"minor": 1, "moderate": 2, "severe": 3, "extreme": 3}


def _time(text) -> float | None:
    if isinstance(text, datetime):
        return (text if text.tzinfo is not None else text.replace(tzinfo=timezone.utc)).timestamp()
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
    for key, least, most in (("max_mb", 1, MOST_MB), ("min_refresh", 60, 3600)):
        value = feed.get(key, least)
        if not isinstance(value, int) or isinstance(value, bool) or not least <= value <= most:
            return f"{key}: a whole number from {least} to {most}"
    if "language_param" in feed and not (isinstance(feed["language_param"], str) and feed["language_param"] and feed.get("languages")):
        return "language_param: a name, with languages"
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
        kept = {k: feed[k] for k in ("name", "source", "url", "params", "reader", "refresh", "languages", "language_param", "max_mb", "min_refresh") if k in feed}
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


def _level(value) -> str | None:
    """The source's own word for how severe an alert is, as it writes it; a number or "unknown" is no word."""
    text = _text(value, 40) if isinstance(value, str) else None
    return text if text and re.search(r"[^\W\d_]", text) and text.lower() not in ("unknown", "none") else None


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
    if geometry.get("type") == "GeometryCollection":
        parts = geometry.get("geometries")
        return [polygon for part in (parts if isinstance(parts, list) else []) if isinstance(part, dict) and part.get("type") != "GeometryCollection" for polygon in _shape(part)]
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
        "kind": kind, "severity": _severity(props.get("risk_colour_en")), "level": _pair(props, "risk_colour", 40),
        # (the provider's own short name is "Snow squall" for a watch and a warning alike: the name on a map says which)
        "title": _pair(props, "alert_name", 200), "short": _pair(props, "alert_name", 80) or _pair(props, "alert_short_name", 80),
        "text": _pair(props, "alert_text"), "area": _pair(props, "feature_name", 200),
        "from": _time(props.get("validity_datetime")) or _time(props.get("publication_datetime")), "until": until, "shape": shape,
    }


def _fields(feature: dict) -> dict:
    """A feature's properties by lower-case name: sources write the same names as SEVERITY, Severity and severity."""
    out: dict = {}
    for key, value in (feature.get("properties") if isinstance(feature.get("properties"), dict) else {}).items():
        out.setdefault(str(key).lower(), value)
    return out


def _interval(feature: dict) -> tuple:
    """The times some sources write beside the properties (``when.interval``): (from, until)."""
    when = feature.get("when") if isinstance(feature.get("when"), dict) else {}
    pair = when.get("interval")
    return (_time(pair[0]), _time(pair[1])) if isinstance(pair, list) and len(pair) == 2 else (None, None)


def _words(props: dict, names: tuple):
    """Several texts of an alert as one, a paragraph each."""
    parts = [str(props[n]).strip() for n in names if props.get(n) not in (None, "") and str(props[n]).strip()]
    return _text("\n\n".join(parts)) if parts else None


def _real(props: dict) -> bool:
    """Not a test, an exercise or a message that takes an alert back (the CAP words, where a source has them)."""
    kind = str(_first(props, ("messagetype", "msgtype")) or "").lower()
    return str(props.get("status") or "").lower() not in ("test", "exercise", "system", "draft") and kind != "cancel"


def _generic(feature: dict, shape: list, index: int) -> dict | None:
    props = _fields(feature)
    if not _real(props):
        return None
    title = _text(_first(props, ("headline", "title", "event", "name", "short_title")), 200)
    start, end = _interval(feature)
    start = _time(_first(props, ("onset", "effective", "start", "from", "issue_time"))) or start
    end = _time(_first(props, ("ends", "eventendingtime", "expires", "end", "until", "expiry_time"))) or end
    if start is not None and end is not None and end <= start:
        # (a message can expire before what it warns of begins: then its end is not known)
        end = None
    text = _text(_first(props, ("description", "text", "summary")))
    if text and props.get("instruction"):
        text = _text(f"{text}\n\n{str(props['instruction']).strip()}")
    return {
        "id": str(_first(props, ("id", "identifier")) or feature.get("id") or f"area_{index}")[:120],
        "kind": _kind(_first(props, ("kind", "messagetype")), props.get("event"), title),
        "severity": _severity(_first(props, ("severity", "risk", "level"))),
        "level": _level(_first(props, ("severity", "risk", "level"))),
        "title": title, "short": _text(_first(props, ("event", "short", "name")), 80),
        "text": text, "area": _text(_first(props, ("areadesc", "area", "areasaffected", "region")), 200),
        "from": start, "until": end,
        "shape": shape,
    }


def _dwd(feature: dict, shape: list, index: int) -> dict | None:
    """Germany (Deutscher Wetterdienst): the usual names in capitals, four levels, every message a warning or its early notice."""
    area = _generic(feature, shape, index)
    if area is None:
        return None
    area["severity"] = _DWD_SEVERITY.get(str(_fields(feature).get("severity") or "").strip().lower(), 1)
    # (it names no area, only draws one)
    area["area"] = area["area"] or "Deutschland"
    area["kind"] = "watch" if "vorabinformation" in str(area["title"] or "").lower() else "warning"
    return area


def _metno(feature: dict, shape: list, index: int) -> dict | None:
    """Norway (MET Norway): its title spells out the hours and the area, so the event's own name is the title."""
    area, props = _generic(feature, shape, index), _fields(feature)
    if area is None:
        return None
    name = _text(_first(props, ("eventawarenessname", "event")), 80)
    # (its warnings are known by their colour)
    area["level"] = _level(props.get("riskmatrixcolor")) or area["level"]
    area.update(kind="warning", title=name or area["title"], short=name or area["short"], text=_words(props, ("description", "consequences", "instruction")))
    return area


def zone_key(address) -> str | None:
    """A zone as a short name, from its address: ``.../zones/forecast/OHZ012`` is ``forecast/OHZ012``."""
    m = re.match(r"^https://api\.weather\.gov/zones/([a-z]{3,12})/([A-Z0-9]{3,12})$", str(address or ""))
    return f"{m.group(1)}/{m.group(2)}" if m else None


def zone_url(key: str) -> str:
    return f"https://api.weather.gov/zones/{key}"


def _nws(feature: dict, shape: list, index: int) -> dict | None:
    """The United States (National Weather Service): a storm warning has its outline, any other alert names its zones."""
    area = _generic(feature, shape, index)
    if area is not None and area["area"]:
        # (two zones of one name, a county on both sides of a state line, are named once)
        area["area"] = "; ".join(dict.fromkeys(area["area"].split("; ")))
    if area is not None and not shape:
        named = _fields(feature).get("affectedzones")
        area["zones"] = [k for k in (zone_key(z) for z in (named if isinstance(named, list) else [])[:MAX_ZONES]) if k]
    return area


_READ = {"geojson": _generic, "dwd": _dwd, "metno": _metno, "nws": _nws}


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


def read_zone(body: bytes) -> dict | None:
    """A zone's answer as what is kept of it: ``{"shape", "at"}`` (its thinned outline, and its middle), or None."""
    try:
        doc = json.loads(body)
    except ValueError:
        return None
    shape = _shape(doc.get("geometry")) if isinstance(doc, dict) else []
    if not shape:
        return None

    def span(polygon) -> float:
        xs, ys = [p[0] for p in polygon[0]], [p[1] for p in polygon[0]]
        return (max(xs) - min(xs)) * (max(ys) - min(ys))

    # (a coast can have hundreds of islands: the largest parts, and no holes, which a zone has none of)
    parts = [[polygon[0]] for polygon in sorted(shape, key=span, reverse=True)[:ZONE_PARTS]]
    tolerance = TOLERANCE
    thin = [[simplify(ring, tolerance) for ring in polygon] for polygon in parts]
    while sum(len(ring) for polygon in thin for ring in polygon) > ZONE_POINTS and tolerance < 0.2:
        tolerance *= 2
        thin = [[simplify(ring, tolerance) for ring in polygon] for polygon in parts]
    ring = thin[0][0]
    xs, ys = [p[0] for p in ring], [p[1] for p in ring]
    return {"shape": thin, "at": [round((min(xs) + max(xs)) / 2, 2), round((min(ys) + max(ys)) / 2, 2)]}


def zones_wanted(areas: list, zones: dict, now: float) -> dict:
    """The zones to ask for: ``{key: the most severe alert that names it}``. One that is held is left alone for months."""
    out: dict = {}
    for area in areas:
        if area.get("until") is not None and area["until"] <= now:
            continue
        for key in area.get("zones") or ():
            held = zones.get(key)
            if held is not None and now - held.get("fetched", 0.0) < (ZONE_KEEP if held.get("shape") else ZONE_MISSING_KEEP):
                continue
            out[key] = max(out.get(key, 0), area["severity"])
    return out


def zone_order(wanted: dict, zones: dict, home) -> list:
    """In which order zones are asked for: what is near home first.

    Where a zone lies is not known before it is fetched, but its name starts with its state's
    letters: one zone of each state first, then the states by how near home the nearest zone
    known of them is, and in a state the most severe alerts first. ``home`` is (lat, lon) or
    None, and stays here: no request holds it.
    """
    def state(key: str) -> str:
        return key.split("/")[-1][:2]

    near: dict = {}
    if home is not None:
        for key, held in zones.items():
            if held.get("at"):
                lon, lat = held["at"]
                far = math.hypot((lon - home[1]) * math.cos(math.radians(home[0])), lat - home[0])
                near[state(key)] = min(near.get(state(key), math.inf), far)
    ranked = sorted(wanted, key=lambda k: (near.get(state(k), math.inf), -wanted[k], k))
    first, rest, seen = [], [], set()
    for key in ranked:
        if home is not None and state(key) not in near and state(key) not in seen:
            seen.add(state(key))
            first.append(key)
        else:
            rest.append(key)
    return first + rest


def read_answer(body: bytes, reader: str, now: float, most: int = MAX_BYTES) -> tuple[list | None, int, int, str | None]:
    """A provider's answer as areas: (all of them, how many it says it did not send, how many have no outline, None) or (None, 0, 0, the problem).

    Ended and expired areas are left out, and shapes are thinned. An area without a shape is
    kept only when it names the zones that have one; the others are counted, so that a feed
    of points can say why it shows nothing.
    """
    if len(body) > most:
        return None, 0, 0, f"the answer is larger than {most // 1_000_000} MB"
    try:
        doc = json.loads(body)
    except ValueError:
        return None, 0, 0, "the answer is not JSON"
    features = doc.get("features") if isinstance(doc, dict) else None
    if not isinstance(features, list):
        return None, 0, 0, "the answer is not a GeoJSON feature collection"
    out, seen, bare = [], {}, 0
    for index, feature in enumerate(features):
        if not isinstance(feature, dict):
            continue
        shape = [[simplify(ring) for ring in polygon] for polygon in _shape(feature.get("geometry"))]
        if not shape and reader != "nws":
            bare += 1
            continue
        area = _eccc(feature, shape) if reader == "eccc_alerts" else _READ[reader](feature, shape, index)
        if area is None or not area["id"] or not (shape or area.get("zones")):
            continue
        if area["until"] is not None and area["until"] <= now:
            continue
        # (one alert in several features, as Germany sends a warning for places that do not touch: one area of all the parts)
        held = seen.get(area["id"])
        if held is not None:
            if all(held[k] == area[k] for k in ("title", "severity", "from", "until")):
                held["shape"] += [polygon for polygon in shape if polygon not in held["shape"]]
            continue
        seen[area["id"]] = area
        out.append(area)
    # (a source that says it has more than it sent, as one asked with a limit does)
    matched = doc.get("numberMatched")
    unsent = matched - len(features) if isinstance(matched, int) and not isinstance(matched, bool) and matched > len(features) else 0
    return out, unsent, bare, None


def settle(areas: list, zones: dict | None = None) -> tuple[list, int, int]:
    """The areas a page can get: (those kept, how many were left out, how many wait for a zone's outline).

    An area that names zones gets their shapes when all of them are here: a part of an outline
    would be a wrong one. The most severe are kept when there are more than the limits allow.
    """
    zones = zones or {}
    whole, lost, waiting = [], 0, 0
    for area in areas:
        if area["shape"] or not area.get("zones"):
            whole.append(area)
            continue
        held = [zones.get(key) for key in area["zones"]]
        if any(z is None for z in held):
            waiting += 1
            continue
        shape = [polygon for z in held for polygon in z.get("shape") or []]
        if shape:
            whole.append({**{k: v for k, v in area.items() if k != "zones"}, "shape": shape})
        else:
            lost += 1
    # the most severe first, then the newest: what is cut for the limits is the least of them
    whole.sort(key=lambda a: (-a["severity"], -(a["from"] or 0.0), a["id"]))
    kept, points = [], 0
    for area in whole:
        count = points_of(area)
        if len(kept) >= MAX_AREAS or points + count > MAX_POINTS:
            continue
        kept.append(area)
        points += count
    return kept, len(whole) - len(kept) + lost, waiting


def digest(body: bytes, reader: str, now: float, most: int = MAX_BYTES) -> tuple[list | None, int, str | None]:
    """A provider's answer as the areas a page can get: (the areas, how many were left out, None) or (None, 0, the problem)."""
    read, unsent, _bare, problem = read_answer(body, reader, now, most)
    if read is None:
        return None, 0, problem
    kept, dropped, _waiting = settle(read)
    return kept, dropped + unsent, None


# ── Alerts from an entity ────────────────────────────────────────────────────

_NUMBERED = re.compile(r"^(warning|alert)_(\d{1,2})(?:_([a-z_]+))?$")
_NUMBERED_AFTER = re.compile(r"^(warning|alert)_([a-z]+)_(\d{1,2})$")
_NOTHING = ("off", "0", "0.0", "none", "unknown", "unavailable", "")


def _colour_of(*texts) -> int:
    """The severity a colour named in a title gives (\"Yellow warning - wind\")."""
    for text in texts:
        for word in re.findall(r"[a-z]+", str(text or "").lower()):
            if _COLOUR_WORDS.get(word):
                return _COLOUR_WORDS[word]
    return 0


def entity_areas(entity_id: str, state, attributes, at, place: str | None, now: float) -> list:
    """The alerts an entity of another integration holds, each at the place it speaks for (``at``: [lon, lat]).

    Read by form, not by integration: a list of alerts (NWS Alerts, Weather Alerts, Bureau of
    Meteorology), numbered attributes (Deutscher Wetterdienst, Environment Canada), a colour for
    each hazard (Météo-France), or one alert in the attributes (MeteoAlarm, GeoSphere Austria). An
    entity that says only that there is one gives an alert with the entity's own name.
    """
    props = {str(k).lower(): v for k, v in (attributes or {}).items()}
    entries: list = []
    for key in ("alerts", "warnings"):
        if isinstance(props.get(key), list):
            entries = [e for e in props[key] if isinstance(e, dict)]
            break
    if not entries:
        numbered: dict = {}
        for key, value in props.items():
            m = _NUMBERED.match(key)
            after = None if m else _NUMBERED_AFTER.match(key)
            if m and m.group(3):
                numbered.setdefault(int(m.group(2)), {})[m.group(3)] = value
            elif m and isinstance(value, str):
                numbered.setdefault(int(m.group(2)), {})["headline"] = value
            elif after:
                numbered.setdefault(int(after.group(3)), {})["from" if after.group(2) == "time" else after.group(2)] = value
        entries = [numbered[n] for n in sorted(numbered) if _first(numbered[n], ("headline", "title", "name", "event"))]
    if not entries and str(state).lower() in _COLOUR_WORDS:
        entries = [{"event": str(k).replace("_", " "), "severity": v} for k, v in (attributes or {}).items() if isinstance(v, str) and _COLOUR_WORDS.get(v.strip().lower()) and str(k).lower() not in ("level", "severity", "color", "colour")]
    if not entries and str(state if state is not None else "").strip().lower() not in _NOTHING and str(state).lower() not in ("green", "vert"):
        name = _first(props, ("headline", "event", "title"))
        kind = props.get("type")
        single = {k: props[k] for k in ("headline", "event", "title", "severity", "level", "description", "instruction", "onset", "effective", "start", "ends", "expires", "end") if k in props}
        entries = [single if name else {**single, "event": str(kind).replace("_", " ") if kind else props.get("friendly_name") or entity_id}]
    out, seen = [], set()
    for index, entry in enumerate(entries):
        area = _generic({"properties": entry}, [], index)
        if area is None or (area["until"] is not None and area["until"] <= now):
            continue
        fields = {str(k).lower(): v for k, v in entry.items()}
        severity = _first(fields, ("severity", "level"))
        area["severity"] = area["severity"] or _severity(severity) or _colour_of(severity, area["title"], area["short"])
        area["id"] = f"{entity_id}.{_first(fields, ('id', 'identifier', 'warning_id')) or index + 1}"[:120]
        if area["id"] in seen:
            continue
        seen.add(area["id"])
        area.update(at=at, area=area["area"] or place)
        out.append(area)
    out.sort(key=lambda a: (-a["severity"], -(a["from"] or 0.0), a["id"]))
    return out[:MAX_AREAS]


def read_entity_feed(fid, entry) -> tuple[tuple | None, str | None]:
    """A feed made of an entity's alerts, checked: ((feed, source), None) or (None, the problem)."""
    if not isinstance(fid, str) or not _ID.match(fid) or not fid.startswith(ENTITY_PREFIX) or len(fid) > 48:
        return None, f"the id must start with {ENTITY_PREFIX}"
    if not isinstance(entry, dict):
        return None, "name, entity and place are required"
    name = entry.get("name")
    if not isinstance(name, str) or not name.strip() or len(name) > 80:
        return None, "name: required, at most 80 characters"
    if not isinstance(entry.get("entity"), str) or not _ENTITY.match(entry["entity"]):
        return None, "entity: a sensor or a binary sensor"
    if not isinstance(entry.get("place"), str) or not _PLACE.match(entry["place"]):
        return None, "place: a zone, a person or a device tracker"
    name = name.strip()
    feed = {"name": name, "source": fid, "entity": entry["entity"], "place": entry["place"], "reader": "entity", "refresh": DEFAULT_REFRESH}
    return (feed, {"name": name, "credit": name, "credit_short": name, "requires_key": False, "entity": True}), None


def next_after(now: float, planned: float, expires) -> float:
    """When a feed is looked at next: as planned, and not before its answer expires (at most an hour is waited for that)."""
    if not isinstance(expires, (int, float)):
        return planned
    return max(planned, min(float(expires) + 1.0, now + EXPIRES_MOST))


def language(setting, asked, offered=("en", "fr")) -> str:
    """The language to answer in: the feed's setting unless it is auto, then what the page asked for."""
    asked = str(asked or "")[:2].lower()
    for choice in (setting if setting != "auto" else None, "no" if asked in ("nb", "nn") else asked):
        if choice in offered:
            return choice
    return offered[0]


def _one(value, lang: str):
    return (value.get(lang) or value.get("en")) if isinstance(value, dict) else value


def public(fid: str, areas: list, lang: str, fetched=None, dropped: int = 0, waiting: int = 0) -> dict:
    """What a page gets: every text in one language, times as ISO 8601; an area's ``text`` is its place in ``texts``."""
    out, texts = [], []
    for area in areas:
        item = {"id": area["id"], "severity": area["severity"], "shape": area["shape"]}
        if area.get("at"):
            item["at"] = area["at"]
        if area.get("kind"):
            item["kind"] = area["kind"]
        for key in ("title", "short", "area", "level"):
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
    return {"feed": fid, "language": lang, "fetched": _iso(fetched), "dropped": dropped, "waiting": waiting, "texts": texts, "areas": out}


def etag(payload: dict) -> str:
    """A tag for one answer: the same areas in the same language give the same tag."""
    held = {k: v for k, v in payload.items() if k != "fetched"}
    return '"' + hashlib.sha256(json.dumps(held, sort_keys=True, separators=(",", ":")).encode("utf-8")).hexdigest()[:24] + '"'


# ── Settings ─────────────────────────────────────────────────────────────────

def empty_settings() -> dict:
    return {"feeds": {}, "user": {"feeds": {}, "sources": {}}, "entities": {}}


def _is_choice(value) -> bool:
    return isinstance(value, int) and not isinstance(value, bool) and value in REFRESH_CHOICES


def refresh_of(fid: str, feed: dict, settings: dict) -> int:
    """Seconds between checks of a feed: the administrator's choice, else the feed's own; never more often than its source allows."""
    chosen = ((settings.get("feeds") or {}).get(fid) or {}).get("refresh")
    return max(chosen if _is_choice(chosen) else feed["refresh"], feed.get("min_refresh", 0))


def entity_feeds(settings: dict) -> dict:
    """The feeds made of an entity's alerts: ``{id: (feed, source)}``."""
    out = {}
    for fid, entry in (settings.get("entities") or {}).items():
        kept, _problem = read_entity_feed(fid, entry)
        if kept is not None:
            out[fid] = kept
    return out


def effective(base: dict, settings: dict, allowed: bool) -> dict:
    """The feeds in use: the built-in ones, those of an entity, and the user's own while user layers are allowed."""
    out = {**base, **{fid: feed for fid, (feed, _source) in entity_feeds(settings).items()}}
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
    for fid, entry in (raw.get("entities") if isinstance(raw.get("entities"), dict) else {}).items():
        kept, problem = read_entity_feed(fid, entry)
        if problem is None and len(out["entities"]) < MAX_ENTITY_FEEDS:
            out["entities"][fid] = {k: kept[0][k] for k in ("name", "entity", "place")}
    feeds = {**effective(base, out, allowed), **out["user"]["feeds"]}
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
    ``entity_areas`` holds the feeds made of an entity's alerts: ``{id: {"name", "entity", "place"}}``
    or null; nothing is fetched for one, so the user layer switch does not hold it back.
    """
    out = {
        "feeds": {k: dict(v) for k, v in (settings.get("feeds") or {}).items()},
        "user": {"feeds": dict((settings.get("user") or {}).get("feeds") or {}), "sources": dict((settings.get("user") or {}).get("sources") or {})},
        "entities": {k: dict(v) for k, v in (settings.get("entities") or {}).items()},
    }
    if "entity_areas" in changes:
        if not isinstance(changes["entity_areas"], dict):
            return None, "entity_areas: must be an object"
        for fid, entry in changes["entity_areas"].items():
            if entry is None:
                out["entities"].pop(fid, None)
                out["feeds"].pop(fid, None)
                continue
            if fid not in out["entities"] and len(out["entities"]) >= MAX_ENTITY_FEEDS:
                return None, f"entity_areas: at most {MAX_ENTITY_FEEDS} feeds from an entity"
            kept, problem = read_entity_feed(fid, entry)
            if problem:
                return None, f"entity_areas.{fid}: {problem}"
            if fid not in out["entities"]:
                out["feeds"].setdefault(fid, {})["enabled"] = True
            out["entities"][fid] = {k: kept[0][k] for k in ("name", "entity", "place")}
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
    feeds = {**effective(base, out, False), **out["user"]["feeds"]}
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
            # (alerts whose zones are still being fetched; the least time its source allows between checks)
            # (and what the last answer held with no outline: a feed of points has nothing else)
            "no_outline": int(st.get("bare") or 0),
            "waiting": int(st.get("waiting") or 0), "min_refresh": feed.get("min_refresh"),
            **({"entity": feed["entity"], "place": feed["place"]} if feed.get("entity") else {}),
        }
    return out
