"""HTTP views of the LCARdS font manager.

- ``GET /api/lcards/fonts.css``: the user fonts stylesheet every page links (no login:
  font files are served without one too; ``Cache-Control: no-cache`` with an ETag, so
  a browser checks for a newer one on each load and gets a 304 when nothing changed).
- ``POST /api/lcards/fonts/upload``: an admin adds a font file to the fonts folder
  (multipart field ``file``; ``?overwrite=1`` replaces a file of the same name).
"""
from __future__ import annotations

import hashlib
import logging
import os
import tempfile
from http import HTTPStatus

from aiohttp import web
from homeassistant.components.http import HomeAssistantView
from homeassistant.core import HomeAssistant

from . import font_store
from .fonts import MAX_FONT_BYTES, byof_keys, describe_file, font_kind, fonts_css, inside, safe_file_name

_LOGGER = logging.getLogger(__name__)

CSS_URL = "/api/lcards/fonts.css"
UPLOAD_URL = "/api/lcards/fonts/upload"


class FontsCssView(HomeAssistantView):
    """The user fonts stylesheet."""

    url = CSS_URL
    name = "api:lcards:fonts_css"
    requires_auth = False

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass

    async def get(self, request: web.Request) -> web.Response:
        hass = self.hass
        record = await font_store.async_read(hass)
        files = await font_store.async_folder(hass)
        byof = byof_keys(await font_store.async_manifest(hass))
        css = fonts_css(record, files, font_store.user_url(), font_store.antonio_url(), byof)
        etag = '"' + hashlib.sha256(css.encode()).hexdigest()[:32] + '"'
        headers = {"Cache-Control": "no-cache", "ETag": etag}
        if request.headers.get("If-None-Match") == etag:
            return web.Response(status=HTTPStatus.NOT_MODIFIED, headers=headers)
        return web.Response(text=css, content_type="text/css", charset="utf-8", headers=headers)


class FontUploadView(HomeAssistantView):
    """Add a font file to /config/www/lcards/fonts/ (admins only)."""

    url = UPLOAD_URL
    name = "api:lcards:fonts_upload"
    requires_auth = True

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass

    async def post(self, request: web.Request) -> web.Response:
        hass = self.hass
        user = request.get("hass_user")
        if user is None or not user.is_admin:
            return self.json_message("Only an administrator can add fonts.", HTTPStatus.FORBIDDEN, "not_admin")
        overwrite = request.query.get("overwrite") in ("1", "true")
        try:
            reader = await request.multipart()
        except (ValueError, AssertionError):
            return self.json_message("Send the font as multipart form data.", HTTPStatus.BAD_REQUEST, "bad_request")
        part = await reader.next()
        while part is not None and getattr(part, "name", None) != "file":
            part = await reader.next()
        if part is None or not hasattr(part, "read_chunk"):
            return self.json_message("No file in the upload.", HTTPStatus.BAD_REQUEST, "bad_request")
        name = safe_file_name(part.filename)
        if name is None:
            return self.json_message("Font files must be .ttf, .otf, .woff or .woff2.", HTTPStatus.BAD_REQUEST, "invalid_file")
        data = bytearray()
        while chunk := await part.read_chunk(256 * 1024):
            data.extend(chunk)
            if len(data) > MAX_FONT_BYTES:
                return self.json_message(f"The file is larger than {MAX_FONT_BYTES // (1024 * 1024)} MB.", HTTPStatus.REQUEST_ENTITY_TOO_LARGE, "too_large")
        if bytes(data[:4]) == b"ttcf":
            return self.json_message("Font collections (.ttc) aren't supported: add the single font files.", HTTPStatus.BAD_REQUEST, "collection")
        if font_kind(data) is None:
            return self.json_message("That isn't a font file.", HTTPStatus.BAD_REQUEST, "not_a_font")

        folder = font_store.fonts_dir(hass)
        result = await hass.async_add_executor_job(_store, folder, name, bytes(data), overwrite, font_store.scan_cache(hass))
        if result == "exists":
            return self.json_message(f"{name} is already in the fonts folder.", HTTPStatus.CONFLICT, "exists")
        if result is None:
            return self.json_message("The file could not be saved.", HTTPStatus.INTERNAL_SERVER_ERROR, "write_failed")
        await font_store.async_touch(hass)
        return self.json(result)


def _store(folder: str, name: str, data: bytes, overwrite: bool, cache: dict):
    """Write the file atomically (a temporary file in the folder, then a rename)."""
    path = inside(folder, name)
    if path is None:
        return None
    if os.path.exists(path) and not overwrite:
        return "exists"
    try:
        os.makedirs(folder, exist_ok=True)
        fd, tmp = tempfile.mkstemp(prefix=".upload-", dir=folder)
        try:
            with os.fdopen(fd, "wb") as fh:
                fh.write(data)
            os.chmod(tmp, 0o644)
            os.replace(tmp, path)
        except BaseException:
            if os.path.exists(tmp):
                os.remove(tmp)
            raise
    except OSError as err:
        _LOGGER.warning("LCARdS: could not save font %s (%s)", name, err)
        return None
    return describe_file(path, cache)


def async_register_font_views(hass: HomeAssistant) -> None:
    hass.http.register_view(FontsCssView(hass))
    hass.http.register_view(FontUploadView(hass))

