"""Weather layers: the layer endpoint (contract: doc/development/weather-contract.md).

Six views, all behind a login, registered once at start (a view cannot be
registered twice, and ``async_setup_entry`` runs again on every options
change). Each looks the manager up per request, so they answer 503 while the
integration is not set up.

``GET /api/lcards/weather/catalogue``         the catalogue with enabled and available
``GET /api/lcards/weather/areas/{feed}``      an alert feed's outlines (areas.py), thinned, in one language (``?peek=1``: a look only)
``GET /api/lcards/weather/{layer}/frames``    what the source offers and what the cache holds
``GET /api/lcards/weather/{layer}/latest``    the newest cached frame
``GET /api/lcards/weather/{layer}/legend``    a field layer's legend picture
``GET /api/lcards/weather/{layer}/{time}``    the frame at a time, or the nearest earlier one within max_gap

A wrong frame is never served silently: the headers name the frame's own time,
basis, run and source, and the box its picture covers when that is not the globe.
"""
from __future__ import annotations

from http import HTTPStatus

from aiohttp import web
from homeassistant.components.http import HomeAssistantView
from homeassistant.core import HomeAssistant

from . import policy
from .manager import manager_of

BASE = "/api/lcards/weather"


def _unavailable() -> web.Response:
    return web.json_response({"message": "LCARdS weather layers are not running."}, status=HTTPStatus.SERVICE_UNAVAILABLE, headers={"Retry-After": "30"})


def _message(text: str, status: int, headers: dict | None = None) -> web.Response:
    return web.json_response({"contract": policy.CONTRACT, "message": text}, status=status, headers=headers)


class WeatherCatalogueView(HomeAssistantView):
    url = f"{BASE}/catalogue"
    name = "api:lcards:weather:catalogue"
    requires_auth = True

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass

    async def get(self, request: web.Request) -> web.Response:
        manager = manager_of(self.hass)
        if manager is None:
            return _unavailable()
        return web.json_response(policy.public_catalogue(manager.catalogue, manager.settings))


class WeatherFramesView(HomeAssistantView):
    url = f"{BASE}/{{layer}}/frames"
    name = "api:lcards:weather:frames"
    requires_auth = True

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass

    async def get(self, request: web.Request, layer: str) -> web.Response:
        manager = manager_of(self.hass)
        if manager is None:
            return _unavailable()
        lid = manager.layer_id(layer)
        frames = manager.frames(lid) if lid else None
        if frames is None:
            return _message("Unknown layer.", HTTPStatus.NOT_FOUND)
        return web.json_response(frames)


async def _serve(hass: HomeAssistant, request: web.Request, layer: str, when: float | None) -> web.Response:
    manager = manager_of(hass)
    if manager is None:
        return _unavailable()
    lid = manager.layer_id(layer)
    if lid is None:
        return _message("Unknown layer.", HTTPStatus.NOT_FOUND)
    width = None
    if "size" in request.query:
        try:
            width = int(request.query["size"])
        except ValueError:
            return _message("size is a width in pixels: 256, 512, 1024 or the native width.", HTTPStatus.BAD_REQUEST)
    # (?peek=1: only what the cache holds, for a page that lists layers; it never marks the layer as used)
    peek = request.query.get("peek") == "1"
    result = await manager.async_frame(lid, None if peek else when, width, peek)
    if result[0] == "disabled":
        return _message("The layer is not enabled, or its source needs a key.", HTTPStatus.CONFLICT)
    if result[0] == "fetching":
        return _message("The frame is being fetched.", HTTPStatus.SERVICE_UNAVAILABLE, {"Retry-After": str(result[1])})
    if result[0] == "none":
        nearest = result[1]
        return _message("No frame for that time.", HTTPStatus.NOT_FOUND, {"X-LCARdS-Nearest": policy.iso(nearest["time"])} if nearest else None)
    _kind, frame, data, source = result
    feed = manager.feed(lid)
    etag = '"' + policy.stamp(frame["time"]) + ("-r" + policy.stamp(frame["run"]) if frame.get("run") is not None else "") + f"-{int(frame.get('fetched') or 0)}-{len(data)}" + '"'
    headers = {
        "X-LCARdS-Data-Time": policy.iso(frame["time"]),
        "X-LCARdS-Time-Basis": str(frame.get("basis") or "observed"),
        "X-LCARdS-Source": source,
        "X-LCARdS-Fetched": policy.iso(frame.get("fetched")) or "",
        "ETag": etag,
        "Cache-Control": f"private, max-age={int(feed['refresh']) if feed else 60}",
    }
    if frame.get("extent"):
        headers["X-LCARdS-Extent"] = policy.extent_text(frame["extent"])
    if frame.get("run") is not None:
        headers["X-LCARdS-Run"] = policy.iso(frame["run"])
    if request.headers.get("If-None-Match") == etag:
        return web.Response(status=HTTPStatus.NOT_MODIFIED, headers=headers)
    return web.Response(body=data, content_type=policy.CONTENT_TYPES[frame["ext"]], headers=headers)


class WeatherLatestView(HomeAssistantView):
    url = f"{BASE}/{{layer}}/latest"
    name = "api:lcards:weather:latest"
    requires_auth = True

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass

    async def get(self, request: web.Request, layer: str) -> web.Response:
        return await _serve(self.hass, request, layer, None)


class WeatherLegendView(HomeAssistantView):
    """A field layer's legend picture, fetched once from its source and served from the cache."""

    url = f"{BASE}/{{layer}}/legend"
    name = "api:lcards:weather:legend"
    requires_auth = True

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass

    async def get(self, request: web.Request, layer: str) -> web.Response:
        manager = manager_of(self.hass)
        if manager is None:
            return _unavailable()
        lid = manager.layer_id(layer)
        if lid is None:
            return _message("Unknown layer.", HTTPStatus.NOT_FOUND)
        legend = await manager.async_legend(lid)
        if legend is None:
            return _message("The layer has no legend picture, or is not enabled.", HTTPStatus.NOT_FOUND)
        data, ext = legend
        return web.Response(body=data, content_type=policy.CONTENT_TYPES[ext], headers={"Cache-Control": "private, max-age=86400"})


class WeatherFrameView(HomeAssistantView):
    url = f"{BASE}/{{layer}}/{{time}}"
    name = "api:lcards:weather:frame"
    requires_auth = True

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass

    async def get(self, request: web.Request, layer: str, time: str) -> web.Response:
        when = policy.parse_time(time)
        if when is None:
            return _message("The time must be ISO 8601 in UTC, such as 2026-12-23T12:00Z.", HTTPStatus.BAD_REQUEST)
        return await _serve(self.hass, request, layer, when)


class WeatherAreasView(HomeAssistantView):
    """``GET /api/lcards/weather/areas/{feed}?lang=en``: a feed's areas, thinned, in one language."""

    url = f"{BASE}/areas/{{feed}}"
    name = "api:lcards:weather:areas"
    requires_auth = True

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass

    async def get(self, request: web.Request, feed: str) -> web.Response:
        manager = manager_of(self.hass)
        if manager is None:
            return _unavailable()
        user = request.get("hass_user")
        # (?peek=1: only the areas held, for a page that lists feeds; it never marks the feed as used)
        state, payload, tag = manager.area_answer(feed, request.query.get("lang"), bool(user and user.is_admin), request.query.get("peek") == "1")
        if state == "unknown":
            return _message("Unknown alert feed.", HTTPStatus.NOT_FOUND, {"X-LCARdS-Reason": "unknown"})
        if state == "disabled":
            return _message("This alert feed is switched off.", HTTPStatus.NOT_FOUND, {"X-LCARdS-Reason": "disabled"})
        headers = {"ETag": tag, "Cache-Control": "private, no-cache"}
        if payload["fetched"]:
            # (the tag leaves the fetch time out, so an unchanged set answers 304: the time travels here)
            headers["X-LCARdS-Fetched"] = payload["fetched"]
        if request.headers.get("If-None-Match") == tag:
            return web.Response(status=HTTPStatus.NOT_MODIFIED, headers=headers)
        return web.json_response(payload, headers=headers)


def async_register_weather_views(hass: HomeAssistant) -> None:
    """The fixed routes go first, so ``frames`` and ``latest`` are never read as a time."""
    hass.http.register_view(WeatherCatalogueView(hass))
    hass.http.register_view(WeatherAreasView(hass))
    hass.http.register_view(WeatherFramesView(hass))
    hass.http.register_view(WeatherLatestView(hass))
    hass.http.register_view(WeatherLegendView(hass))
    hass.http.register_view(WeatherFrameView(hass))
