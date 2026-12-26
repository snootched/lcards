"""Weather layers: the ``lcards/weather/*`` websocket commands.

Any signed-in user: ``catalogue``, ``frames``, ``status``, ``subscribe``, ``areas`` (the
contract). Administrators only: ``settings/get``, ``settings/set``, ``clear``,
``refresh``, ``user_layer/test``, ``stats``, ``stats/subscribe``, ``cache/delete_left_over``. A provider key never leaves the server: ``settings/get`` reports
only that one is stored. Nor does the address of a layer or feed of the user's own reach anyone
but an administrator: the catalogue leaves it out, and an error that could name its host is
replaced for everyone else (``tests/support/weather-policy.test.js``, ``tests/ha/weather_smoke.py``).

Registered once from ``async_setup_ws``; each looks the manager up per request.
"""
from __future__ import annotations

import probatio as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant

from ..const import DOMAIN
from . import policy
from .manager import manager_of

_NOT_RUNNING = "not_running"
_UNAUTHORIZED = "unauthorized"
_INVALID = "invalid_format"
_NOT_FOUND = "not_found"

_LAYER = vol.All(str, vol.Length(min=1, max=64))


def _manager(hass, connection, msg, admin: bool = False):
    if admin and not connection.user.is_admin:
        connection.send_error(msg["id"], _UNAUTHORIZED, "Admin access required")
        return None
    manager = manager_of(hass)
    if manager is None:
        connection.send_error(msg["id"], _NOT_RUNNING, "LCARdS weather layers are not running")
    return manager


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/weather/catalogue"})
@websocket_api.async_response
async def ws_weather_catalogue(hass: HomeAssistant, connection, msg: dict) -> None:
    """lcards/weather/catalogue: the catalogue with enabled, available and the source in use."""
    manager = _manager(hass, connection, msg)
    if manager is not None:
        connection.send_result(msg["id"], policy.public_catalogue(manager.catalogue, manager.settings))


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/weather/frames", vol.Required("layer"): _LAYER})
@websocket_api.async_response
async def ws_weather_frames(hass: HomeAssistant, connection, msg: dict) -> None:
    """lcards/weather/frames: what one layer's source offers and what the cache holds."""
    manager = _manager(hass, connection, msg)
    if manager is None:
        return
    lid = manager.layer_id(msg["layer"])
    frames = manager.frames(lid) if lid else None
    if frames is None:
        connection.send_error(msg["id"], _NOT_FOUND, "Unknown layer")
        return
    connection.send_result(msg["id"], frames)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/weather/request", vol.Required("layer"): _LAYER, vol.Optional("time"): vol.Any(None, vol.All(str, vol.Length(max=40)))})
@websocket_api.async_response
async def ws_weather_request(hass: HomeAssistant, connection, msg: dict) -> None:
    """lcards/weather/request: ask for a frame the cache may lack, without loading it; a stored frame is announced."""
    manager = _manager(hass, connection, msg)
    if manager is None:
        return
    lid = manager.layer_id(msg["layer"])
    if lid is None:
        connection.send_error(msg["id"], _NOT_FOUND, "Unknown layer")
        return
    when = None
    if msg.get("time") is not None:
        when = policy.parse_time(msg["time"])
        if when is None:
            connection.send_error(msg["id"], _INVALID, "time must be ISO 8601 in UTC")
            return
    connection.send_result(msg["id"], await manager.async_request(lid, when))


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/weather/status"})
@websocket_api.async_response
async def ws_weather_status(hass: HomeAssistant, connection, msg: dict) -> None:
    """lcards/weather/status: per layer, last and next fetch, bytes cached, last error."""
    manager = _manager(hass, connection, msg)
    if manager is not None:
        connection.send_result(msg["id"], manager.status(connection.user.is_admin))


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/weather/subscribe", vol.Required("layers"): vol.All([_LAYER], vol.Length(max=64))})
@websocket_api.async_response
async def ws_weather_subscribe(hass: HomeAssistant, connection, msg: dict) -> None:
    """lcards/weather/subscribe: keep the named layers in use while the subscription is open."""
    manager = _manager(hass, connection, msg)
    if manager is None:
        return
    connection.subscriptions[msg["id"]] = manager.hold(msg["layers"])
    connection.send_result(msg["id"])


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/weather/settings/get"})
@websocket_api.async_response
async def ws_weather_settings_get(hass: HomeAssistant, connection, msg: dict) -> None:
    """lcards/weather/settings/get (administrator): the record, keys masked."""
    manager = _manager(hass, connection, msg, admin=True)
    if manager is not None:
        connection.send_result(msg["id"], policy.masked_settings(manager.settings))


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/weather/settings/set", vol.Required("changes"): dict})
@websocket_api.async_response
async def ws_weather_settings_set(hass: HomeAssistant, connection, msg: dict) -> None:
    """lcards/weather/settings/set (administrator): merge changes; the schedule looks again."""
    manager = _manager(hass, connection, msg, admin=True)
    if manager is None:
        return
    error = await manager.async_set(msg["changes"])
    if error:
        connection.send_error(msg["id"], _INVALID, error)
        return
    connection.send_result(msg["id"], policy.masked_settings(manager.settings))


def _one_layer(manager, connection, msg):
    """(ok, layer id or None for all)."""
    if "layer" not in msg or msg["layer"] is None:
        return True, None
    lid = manager.layer_id(msg["layer"])
    if lid is None:
        connection.send_error(msg["id"], _NOT_FOUND, "Unknown layer")
        return False, None
    return True, lid


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/weather/clear", vol.Optional("layer"): vol.Any(None, _LAYER), vol.Optional("source"): vol.Any(None, _LAYER)})
@websocket_api.async_response
async def ws_weather_clear(hass: HomeAssistant, connection, msg: dict) -> None:
    """lcards/weather/clear (administrator): delete the cached frames of one layer (of one of its sources, with ``source``), or of all."""
    manager = _manager(hass, connection, msg, admin=True)
    if manager is None:
        return
    ok, lid = _one_layer(manager, connection, msg)
    if ok:
        await manager.async_clear(lid, msg.get("source") if lid else None)
        connection.send_result(msg["id"], {"layer": lid})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/weather/stats"})
@websocket_api.async_response
async def ws_weather_stats(hass: HomeAssistant, connection, msg: dict) -> None:
    """lcards/weather/stats (administrator): what was fetched by feed and by host, each feed's cache and what it
    needs when full, the limits, and cache folders that belong to no feed any more."""
    manager = _manager(hass, connection, msg, admin=True)
    if manager is not None:
        connection.send_result(msg["id"], await manager.async_stats())


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/weather/stats/subscribe"})
@websocket_api.async_response
async def ws_weather_stats_subscribe(hass: HomeAssistant, connection, msg: dict) -> None:
    """lcards/weather/stats/subscribe (administrator): the answer of ``stats`` now, and again shortly after
    anything in it changes (and once a minute while it does not), for as long as the subscription is open."""
    manager = _manager(hass, connection, msg, admin=True)
    if manager is None:
        return
    connection.subscriptions[msg["id"]] = manager.watch_stats(lambda payload: connection.send_message(websocket_api.event_message(msg["id"], payload)))
    connection.send_result(msg["id"])


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/weather/cache/delete_left_over", vol.Required("layer"): _LAYER, vol.Required("source"): _LAYER})
@websocket_api.async_response
async def ws_weather_delete_left_over(hass: HomeAssistant, connection, msg: dict) -> None:
    """lcards/weather/cache/delete_left_over (administrator): delete a cache folder that belongs to no feed any more."""
    manager = _manager(hass, connection, msg, admin=True)
    if manager is None:
        return
    if not await manager.async_delete_left_over(msg["layer"], msg["source"]):
        connection.send_error(msg["id"], _NOT_FOUND, "Not a left-over folder")
        return
    connection.send_result(msg["id"], {"layer": msg["layer"], "source": msg["source"]})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/weather/refresh", vol.Optional("layer"): vol.Any(None, _LAYER)})
@websocket_api.async_response
async def ws_weather_refresh(hass: HomeAssistant, connection, msg: dict) -> None:
    """lcards/weather/refresh (administrator): fetch one layer, or every layer in use, now."""
    manager = _manager(hass, connection, msg, admin=True)
    if manager is None:
        return
    ok, lid = _one_layer(manager, connection, msg)
    if ok:
        connection.send_result(msg["id"], {"layers": manager.refresh(lid)})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/weather/areas"})
@websocket_api.async_response
async def ws_weather_areas(hass: HomeAssistant, connection, msg: dict) -> None:
    """lcards/weather/areas: the area feeds, each with enabled, its credit and how its last fetch went."""
    manager = _manager(hass, connection, msg)
    if manager is not None:
        connection.send_result(msg["id"], {"contract": policy.CONTRACT, "feeds": manager.area_list(connection.user.is_admin)})


@websocket_api.websocket_command({
    vol.Required("type"): f"{DOMAIN}/weather/user_layer/test", vol.Required("layer"): _LAYER, vol.Required("entry"): dict,
    vol.Optional("key"): vol.Any(None, vol.All(str, vol.Length(max=512))),
})
@websocket_api.async_response
async def ws_weather_user_layer_test(hass: HomeAssistant, connection, msg: dict) -> None:
    """lcards/weather/user_layer/test (administrator): fetch one picture of a user layer as written, and store nothing.

    ``key`` is a key to test with: sent to the source, and kept nowhere.
    """
    manager = _manager(hass, connection, msg, admin=True)
    if manager is not None:
        connection.send_result(msg["id"], await manager.async_try(msg["layer"], msg["entry"], msg.get("key")))


COMMANDS = (
    ws_weather_catalogue, ws_weather_frames, ws_weather_request, ws_weather_status, ws_weather_subscribe,
    ws_weather_settings_get, ws_weather_settings_set, ws_weather_clear, ws_weather_refresh, ws_weather_user_layer_test, ws_weather_areas,
    ws_weather_stats, ws_weather_stats_subscribe, ws_weather_delete_left_over,
)
