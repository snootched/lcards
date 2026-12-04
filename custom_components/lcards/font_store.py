"""The fonts record in LCARdS storage and the user's fonts folder, for the websocket
commands (websocket_api.py) and the upload and stylesheet views (font_views.py).

The rules (file names, the record, the stylesheet) are in fonts.py, which has no
Home Assistant imports so node tests can run it.
"""
from __future__ import annotations

import json
import logging
import os
from typing import Any

from homeassistant.core import HomeAssistant

from .const import DOMAIN, DOMAIN_VERSION, MY_FONTS_DIR, MY_FONTS_URL
from .fonts import empty_record, files_used, list_folder, read_record

_LOGGER = logging.getLogger(__name__)

STORAGE_KEY = "fonts"
EVENT_ACTION = "fonts_changed"
ANTONIO_FILE = "antonio-variablefont_wght-webfont.woff2"
_MANIFEST = "fonts_manifest"
_SCAN_CACHE = "fonts_scan_cache"


def fonts_dir(hass: HomeAssistant) -> str:
    return hass.config.path(MY_FONTS_DIR)


def antonio_url() -> str:
    return f"/{DOMAIN}/fonts/{ANTONIO_FILE}?v={DOMAIN_VERSION}"


def user_url() -> str:
    return MY_FONTS_URL


def scan_cache(hass: HomeAssistant) -> dict:
    """describe_file()'s cache, kept for the life of Home Assistant."""
    return hass.data.setdefault(f"{DOMAIN}_{_SCAN_CACHE}", {})


async def async_manifest(hass: HomeAssistant) -> dict[str, Any]:
    """Every built-in font key (fonts/fonts.json beside the bundle), read once."""
    key = f"{DOMAIN}_{_MANIFEST}"
    if key not in hass.data:
        path = hass.config.path(f"custom_components/{DOMAIN}/fonts/fonts.json")

        def _read() -> dict[str, Any]:
            try:
                with open(path, encoding="utf-8") as fh:
                    return json.load(fh).get("fonts", {})
            except (OSError, ValueError) as err:
                _LOGGER.warning("LCARdS: could not read %s (%s); bring-your-own fonts can't be assigned", path, err)
                return {}

        manifest = await hass.async_add_executor_job(_read)
        if not manifest:
            return {}  # read again next time (a build in progress, a missing file)
        hass.data[key] = manifest
    return hass.data[key]


def _storage(hass: HomeAssistant):
    return hass.data.get(DOMAIN, {}).get("storage")


async def async_read(hass: HomeAssistant) -> dict[str, Any]:
    """The saved record, cleaned (empty when there is none or no storage yet)."""
    storage = _storage(hass)
    if storage is None:
        return empty_record()
    return read_record(await storage.async_get(STORAGE_KEY), await async_manifest(hass))


async def async_write(hass: HomeAssistant, record: dict[str, Any]) -> dict[str, Any]:
    """Save the record with the next revision, tell every dashboard, return it."""
    storage = _storage(hass)
    if storage is None:
        raise RuntimeError("LCARdS storage is not initialised")
    old = await async_read(hass)
    record = {**record, "revision": int(old.get("revision", 0)) + 1}
    await storage.async_set({STORAGE_KEY: record})
    announce(hass, record["revision"])
    return record


async def async_touch(hass: HomeAssistant) -> int:
    """A file changed (upload, delete): bump the revision so dashboards reload the stylesheet."""
    if _storage(hass) is None:
        return 0
    return (await async_write(hass, await async_read(hass)))["revision"]


def announce(hass: HomeAssistant, revision: int) -> None:
    """``lcards_event {action: fonts_changed, revision}`` to every open dashboard."""
    hass.bus.async_fire("lcards_event", {"action": EVENT_ACTION, "revision": revision})


async def async_folder(hass: HomeAssistant) -> dict[str, dict[str, Any]]:
    return await hass.async_add_executor_job(list_folder, fonts_dir(hass))


async def async_summary(hass: HomeAssistant) -> dict[str, Any]:
    """For diagnostics: the record and the folder (names, sizes; no font data)."""
    record = await async_read(hass)
    files = await async_folder(hass)
    used = files_used(record)
    return {
        "record": record,
        "files": {name: {**info, "used_by": used.get(name, [])} for name, info in sorted(files.items())},
        "missing": sorted(f for f in used if f not in files),
    }


def remove_file(path: str) -> None:
    os.remove(path)
