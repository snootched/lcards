"""Device palettes: the colours a dashboard drew with, for native apps on the same kiosk.

Pure functions with no Home Assistant imports, so the rules are unit-tested
from node (tests/support/palette.test.js runs this file in python3).

A dashboard running in Kiosk Satellite resolves its LCARdS colours (theme,
token overrides and the alert mode it shows) and writes them into its own
device record under ``palette`` with ``storage/device/set``. A native app on
the same kiosk, such as the LCARdS voice skin plugin, knows the LCARdS device
name rather than the device id, so it reads the palette with
``lcards/palette/get {device_name}`` and refetches when an ``lcards_event``
``palette_changed`` names that device.

Only the palette leaves the record: ``palette_for_name`` returns the matching
device's palette cleaned to known roles and ``#rrggbb`` values, never its
owner, settings or user agent. Colours are not sensitive, so any signed-in
user may read them.
"""
from __future__ import annotations

import re
from typing import Any

PALETTE_KEY = "palette"
NAME_KEY = "display_name"
LAST_SEEN_KEY = "last_seen"

# The colour roles a palette carries (the voice skin's roles, see
# src/core/services/KioskSatelliteBridge.js for where each comes from).
ROLES = ("structure", "structure2", "dark", "emphasis", "data", "data2", "text", "alert")
_HEX = re.compile(r"^#[0-9a-fA-F]{6}$")
_TEXT_KEYS = ("alert_mode", "theme", "updated")


def _name_key(name: Any) -> str:
    return name.strip().casefold() if isinstance(name, str) else ""


def clean_palette(value: Any) -> dict | None:
    """The palette with only known roles and fields, or None when it has no colours."""
    if not isinstance(value, dict) or not isinstance(value.get("colors"), dict):
        return None
    colors = {
        role: str(value["colors"][role]).lower()
        for role in ROLES
        if isinstance(value["colors"].get(role), str) and _HEX.match(value["colors"][role])
    }
    if not colors:
        return None
    out: dict = {"colors": colors}
    for key in _TEXT_KEYS:
        if isinstance(value.get(key), str):
            out[key] = value[key][:64]
    return out


def palette_for_name(records: dict, device_name: str) -> dict:
    """Find the palette of the device named *device_name* (case and surrounding spaces ignored).

    *records* maps device id to its record. When several devices share the
    name, the one seen most recently wins. Returns ``{device_name, palette,
    last_seen}``; ``palette`` is None when no device of that name has one.
    """
    want = _name_key(device_name)
    best: dict | None = None
    best_seen = ""
    for record in records.values() if isinstance(records, dict) else ():
        if not isinstance(record, dict) or not want or _name_key(record.get(NAME_KEY)) != want:
            continue
        palette = clean_palette(record.get(PALETTE_KEY))
        if palette is None:
            continue
        seen = record.get(LAST_SEEN_KEY) if isinstance(record.get(LAST_SEEN_KEY), str) else ""
        if best is None or seen > best_seen:
            best, best_seen = {"palette": palette, "name": record.get(NAME_KEY)}, seen
    return {
        "device_name": best["name"] if best else device_name,
        "palette": best["palette"] if best else None,
        "last_seen": best_seen or None,
    }


def palette_change(old: Any, new: Any) -> str | None:
    """The device name to announce in ``palette_changed`` after a write, or None.

    A write changes what a reader gets when the cleaned palette differs, or
    when the name it is found by changes while it has a palette.
    """
    old = old if isinstance(old, dict) else {}
    new = new if isinstance(new, dict) else {}
    new_palette = clean_palette(new.get(PALETTE_KEY))
    name = new.get(NAME_KEY)
    if not isinstance(name, str) or not name.strip():
        return None
    if new_palette != clean_palette(old.get(PALETTE_KEY)):
        return name
    if new_palette is not None and _name_key(old.get(NAME_KEY)) != _name_key(name):
        return name
    return None
