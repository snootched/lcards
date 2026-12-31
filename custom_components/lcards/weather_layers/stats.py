"""Weather layers: counters of what is fetched (pure, no Home Assistant imports).

What each feed asked of its provider and got back, by the hour for two days
and then as one total a day for thirty, and what each provider host was asked
in all. A diagnostic: it reads nothing of the schedule and decides nothing,
with one exception that only keeps a limit. The requests of the last day are
kept across a restart, so the daily budget to a host does not start again at
zero each time Home Assistant does (``host_times``).

The record, as kept in ``stats.json`` beside the cache::

    {"version": 1,
     "feeds": {"<layer>|<source>" or "areas|<feed>": {"hours": {"<hour>": [5 numbers]}, "days": {"YYYY-MM-DD": [5 numbers]}}},
     "hosts": {"<host>": {"hours": {"<hour>": [2 numbers]}, "days": {...}}}}

``<hour>`` is the hour's start, seconds since 1970 (UTC), as text. A feed's
numbers are FEED_FIELDS, a host's HOST_FIELDS. Tested from node in python3
(tests/support/weather-stats.test.js).
"""
from __future__ import annotations

import time as _time

VERSION = 1
# requests sent, bytes received, pictures (or area sets) stored as new, answers with nothing new, fetches that failed
FEED_FIELDS = ("requests", "bytes", "stored", "unchanged", "failed")
# requests sent, and how many of them were checks of an area feed
HOST_FIELDS = ("requests", "alerts")
HOUR = 3600.0
DAY = 86400.0
# Kept by the hour for this long, then as daily totals for this long
HOURS_KEPT = 48
DAYS_KEPT = 30
MAX_FEEDS = 200
MAX_HOSTS = 100
AREAS = "areas"


def empty() -> dict:
    return {"version": VERSION, "feeds": {}, "hosts": {}}


def feed_key(layer: str, source: str) -> str:
    """The counter of a layer's source; an area feed's is ``feed_key(AREAS, id)``."""
    return f"{layer}|{source}"


def hour_of(now: float) -> str:
    return str(int(now // HOUR * HOUR))


def day_of(when: float) -> str:
    return _time.strftime("%Y-%m-%d", _time.gmtime(when))


def _numbers(value, size: int) -> list | None:
    if not isinstance(value, list) or len(value) != size:
        return None
    if not all(isinstance(n, (int, float)) and not isinstance(n, bool) and n >= 0 for n in value):
        return None
    return [int(n) for n in value]


def _read_group(raw, size: int, most: int) -> dict:
    out: dict = {}
    for name, entry in (raw.items() if isinstance(raw, dict) else ()):
        if not isinstance(name, str) or not name or len(name) > 160 or not isinstance(entry, dict) or len(out) >= most:
            continue
        kept = {"hours": {}, "days": {}}
        for hour, value in (entry.get("hours") or {}).items() if isinstance(entry.get("hours"), dict) else ():
            numbers = _numbers(value, size)
            if numbers is not None and str(hour).isdigit():
                kept["hours"][str(hour)] = numbers
        for day, value in (entry.get("days") or {}).items() if isinstance(entry.get("days"), dict) else ():
            numbers = _numbers(value, size)
            if numbers is not None and isinstance(day, str) and len(day) == 10:
                kept["days"][day] = numbers
        out[name] = kept
    return out


def read(raw) -> dict:
    """The stored record, tidied: anything that is not counters is dropped."""
    out = empty()
    if isinstance(raw, dict) and raw.get("version") == VERSION:
        out["feeds"] = _read_group(raw.get("feeds"), len(FEED_FIELDS), MAX_FEEDS)
        out["hosts"] = _read_group(raw.get("hosts"), len(HOST_FIELDS), MAX_HOSTS)
    return out


def _add(group: dict, name: str, fields: tuple, now: float, most: int, **amounts) -> None:
    entry = group.get(name)
    if entry is None:
        if len(group) >= most:
            return
        entry = group[name] = {"hours": {}, "days": {}}
    numbers = entry["hours"].setdefault(hour_of(now), [0] * len(fields))
    for field, amount in amounts.items():
        numbers[fields.index(field)] += int(amount)


def wire_bytes(headers: dict, body: bytes) -> int:
    """What a reply took on the line: the length the source declares for a packed body, else the body's.

    The body arrives unpacked. A text feed is packed about thirteen to one (the United States
    alert list: 3.78 MB of 296 KB, 2026-12-31), so counting the body said 665 MB a day where
    52 MB were received. *headers* has lower-case names. A packed reply sent in pieces
    declares no length: the body's is counted, which is then too much.
    """
    if headers.get("content-encoding"):
        try:
            declared = int(headers.get("content-length") or 0)
        except (TypeError, ValueError):
            declared = 0
        if 0 < declared <= len(body):
            return declared
    return len(body)


def add_feed(stats: dict, key: str, now: float, **amounts) -> None:
    """Add to a feed's numbers of the hour: ``add_feed(stats, key, now, requests=1, bytes=5120)``."""
    _add(stats["feeds"], key, FEED_FIELDS, now, MAX_FEEDS, **amounts)


def add_host(stats: dict, host: str, now: float, **amounts) -> None:
    if host:
        _add(stats["hosts"], host, HOST_FIELDS, now, MAX_HOSTS, **amounts)


def roll(stats: dict, now: float) -> dict:
    """Fold hours older than two days into their day, and drop days older than thirty. In place; returns it."""
    oldest_hour = now // HOUR * HOUR - HOURS_KEPT * HOUR
    oldest_day = day_of(now - DAYS_KEPT * DAY)
    for group in (stats["feeds"], stats["hosts"]):
        for name in list(group):
            entry = group[name]
            for hour in [h for h in entry["hours"] if float(h) < oldest_hour]:
                numbers = entry["hours"].pop(hour)
                day = entry["days"].setdefault(day_of(float(hour)), [0] * len(numbers))
                for i, n in enumerate(numbers):
                    day[i] += n
            for day in [d for d in entry["days"] if d < oldest_day]:
                del entry["days"][day]
            if not entry["hours"] and not entry["days"]:
                del group[name]
    return stats


def _sum(rows: list, size: int) -> list:
    out = [0] * size
    for row in rows:
        for i, n in enumerate(row):
            out[i] += n
    return out


def last_day(entry: dict, now: float, size: int) -> list:
    """An entry's numbers over the 24 hours up to now (the window the daily budget looks at)."""
    since = now - DAY
    return _sum([numbers for hour, numbers in entry["hours"].items() if float(hour) + HOUR > since], size)


def host_times(stats: dict, host: str, now: float) -> tuple[list, list]:
    """A host's requests of the last 24 hours as times, for the budget after a restart.

    Returns (every request, the alert checks among them). Each hour's count
    stands at that hour's end, so the daily budget lets go of them no sooner
    than it would have. The running hour's stands a minute back: the budget
    also counts the last minute, and a restart must not look like a burst.
    """
    entry = stats["hosts"].get(host)
    sent: list = []
    alerts: list = []
    for hour, (requests, checks) in sorted((entry or {"hours": {}})["hours"].items()):
        at = min(now - 61.0, float(hour) + HOUR - 1.0)
        if now - at >= DAY:
            continue
        sent.extend([at] * requests)
        alerts.extend([at] * min(checks, requests))
    return sent, alerts


def public(stats: dict, now: float) -> dict:
    """What the page gets: per feed and per host, the last 24 hours, each hour of the last two days, and each day."""
    def view(group: dict, fields: tuple) -> dict:
        out = {}
        for name, entry in group.items():
            days = dict(entry["days"])
            # (the hours not yet folded belong to their days too: a day's total is whole wherever its hours are kept)
            for hour, numbers in entry["hours"].items():
                day = days.setdefault(day_of(float(hour)), [0] * len(fields))
                days[day_of(float(hour))] = [a + b for a, b in zip(day, numbers)]
            out[name] = {
                "last_day": last_day(entry, now, len(fields)),
                "hours": [[int(hour), *numbers] for hour, numbers in sorted(entry["hours"].items(), key=lambda item: float(item[0]))],
                "days": [[day, *numbers] for day, numbers in sorted(days.items())],
            }
        return out
    return {"feed_fields": list(FEED_FIELDS), "host_fields": list(HOST_FIELDS), "feeds": view(stats["feeds"], FEED_FIELDS), "hosts": view(stats["hosts"], HOST_FIELDS)}
