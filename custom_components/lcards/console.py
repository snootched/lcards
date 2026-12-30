"""Console state: the ``lcards/console/*`` websocket commands and their store.

A console is a named set of key and value pairs that controls write and
displays follow (doc/development/weather-contract.md, "Console State"). The
rules (names, scopes, what a write stores and who hears of it) are in
console_rules.py, which has no Home Assistant imports so node tests can run
it. This module only wires them to Home Assistant:

- a store of its own (``.storage/lcards_console``), saved after a short delay
  so a burst of writes is one file write. The settings store is not used: it
  rewrites its whole file on every write and its merge keeps a null;
- four commands, registered once from ``async_setup_ws`` and looked up in
  ``hass.data`` at request time;
- delivery on the subscription itself, never on ``lcards_event``: that event
  reaches every signed-in browser, which is no place for one user's values.

The user id always comes from the connection and the scope from the console's
declaration. A device id lives only in its browser, so whoever sends it is on
that device (the rule device records already follow, device_access.py). A
console write never touches a device record.
"""
from __future__ import annotations

import asyncio
import logging
import time
from typing import Any

import probatio as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store

from .const import DOMAIN
from . import console_rules as rules

_LOGGER = logging.getLogger(__name__)

STORAGE_KEY = "lcards_console"
STORAGE_VERSION = 1
SAVE_DELAY = 2.0
CAPABILITY = "console_state"
_DATA = f"{DOMAIN}_console"

_INVALID = "invalid_format"
_RATE = "rate_limited"
_UNAUTHORIZED = "unauthorized"


class ConsoleManager:
    """The loaded store and the open subscriptions."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._file: Store = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self.store: dict = rules.empty_store()
        self._load: asyncio.Task | None = None
        # subscription id -> (console, device_id, user_id, send)
        self._subs: dict[int, tuple[str, Any, str, Any]] = {}
        self._next = 0
        # id(connection) -> recent write times; a connection object takes no weak reference
        self._rates: dict[int, list] = {}

    async def async_loaded(self) -> None:
        """Return once the store has been read, whoever asked for it first.

        One read serves every caller, in a task of its own: a caller that goes away (its
        connection closed) does not stop it for the others.
        """
        if self._load is None:
            self._load = self.hass.async_create_task(self._async_load(), "lcards console store")
        if not self._load.done():
            await asyncio.shield(self._load)

    async def _async_load(self) -> None:
        try:
            self.store = rules.read_store(await self._file.async_load())
        except Exception as err:  # noqa: BLE001 - a broken file must not take the commands down
            _LOGGER.warning("LCARdS: could not read the console store (%s); starting empty", err)

    def save(self) -> None:
        self._file.async_delay_save(lambda: self.store, SAVE_DELAY)

    def ref(self, console: str, device_id: Any, user_id: str):
        return rules.record_ref(self.store, console, device_id, user_id)

    @callback
    def subscribe(self, console: str, device_id: Any, user_id: str, send) -> Any:
        self._next += 1
        sub_id = self._next
        self._subs[sub_id] = (console, device_id, user_id, send)

        @callback
        def _unsubscribe() -> None:
            self._subs.pop(sub_id, None)

        return _unsubscribe

    @callback
    def deliver(self, console: str, change_ref: tuple, values: dict, origin: Any = None, seq: Any = None) -> None:
        """Tell every subscription in the change's scope."""
        message = {"type": "change", "console": console, "values": values, "origin": origin, "seq": seq}
        for sub_console, device_id, user_id, send in list(self._subs.values()):
            if sub_console != console:
                continue
            sub_ref, _ = self.ref(console, device_id, user_id)
            if rules.delivers_to(change_ref, sub_ref):
                send(message)

    @callback
    def resend_snapshots(self, console: str) -> None:
        """After a declaration changed: every subscriber of the console starts over from it."""
        for sub_console, device_id, user_id, send in list(self._subs.values()):
            if sub_console != console:
                continue
            sub_ref, error = self.ref(console, device_id, user_id)
            if sub_ref is None:
                send({"type": "snapshot", **rules.snapshot(self.store, console, ("shared", "")), "values": {}, "error": error})
            else:
                send({"type": "snapshot", **rules.snapshot(self.store, console, sub_ref)})

    def rate_allowed(self, connection) -> bool:
        now = time.monotonic()
        # forget connections that have been quiet for a whole window (closed ones among them)
        for key in [k for k, times in self._rates.items() if not times or now - times[-1] >= rules.RATE_WINDOW]:
            del self._rates[key]
        allowed, times = rules.rate_allowed(self._rates.get(id(connection), []), now)
        self._rates[id(connection)] = times
        return allowed

    @callback
    def write(self, console: str, refs: list, values: Any, origin: Any = None, seq: Any = None) -> str | None:
        """Check and apply one write to each ref; returns an error text, or None."""
        checked, error = rules.check_values(self.store, console, values)
        if error:
            return error
        changed_any = False
        for ref in refs:
            delivered, changed, error = rules.apply_set(self.store, console, ref, checked)
            if error:
                return error
            changed_any = changed_any or changed
            self.deliver(console, ref, delivered, origin, seq)
        if changed_any:
            self.save()
        return None


async def async_manager(hass: HomeAssistant) -> ConsoleManager:
    """The one manager, with its store read (on first use)."""
    manager = hass.data.get(_DATA)
    if manager is None:
        manager = ConsoleManager(hass)
        hass.data[_DATA] = manager
    await manager.async_loaded()
    return manager


def _bad(connection, msg: dict, text: str | None, code: str = _INVALID) -> None:
    connection.send_error(msg["id"], code, text or "invalid")


_CONSOLE_FIELD = vol.All(str, vol.Length(min=1, max=32))
_DEVICE_FIELD = vol.Any(None, vol.All(str, vol.Length(max=64)))


def _console_ok(connection, msg: dict) -> bool:
    if not rules.valid_console(msg["console"]):
        _bad(connection, msg, "console: lowercase letters, digits, hyphen and underscore, at most 32")
        return False
    return True


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/console/subscribe",
        vol.Required("console"): _CONSOLE_FIELD,
        vol.Optional("device_id"): _DEVICE_FIELD,
    }
)
@websocket_api.async_response
async def ws_console_subscribe(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    """lcards/console/subscribe: the declaration and values now, then each later change in this caller's scope."""
    if not _console_ok(connection, msg):
        return
    manager = await async_manager(hass)
    console, device_id, user_id = msg["console"], msg.get("device_id"), connection.user.id
    ref, error = manager.ref(console, device_id, user_id)
    if ref is None:
        _bad(connection, msg, error)
        return

    @callback
    def _send(payload: dict) -> None:
        connection.send_message(websocket_api.event_message(msg["id"], payload))

    connection.subscriptions[msg["id"]] = manager.subscribe(console, device_id, user_id, _send)
    connection.send_result(msg["id"])
    _send({"type": "snapshot", **rules.snapshot(manager.store, console, ref)})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/console/get",
        vol.Required("console"): _CONSOLE_FIELD,
        vol.Optional("device_id"): _DEVICE_FIELD,
    }
)
@websocket_api.async_response
async def ws_console_get(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    """lcards/console/get: the declaration and values once."""
    if not _console_ok(connection, msg):
        return
    manager = await async_manager(hass)
    ref, error = manager.ref(msg["console"], msg.get("device_id"), connection.user.id)
    if ref is None:
        _bad(connection, msg, error)
        return
    connection.send_result(msg["id"], rules.snapshot(manager.store, msg["console"], ref))


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/console/set",
        vol.Required("console"): _CONSOLE_FIELD,
        vol.Optional("device_id"): _DEVICE_FIELD,
        vol.Required("values"): dict,
        vol.Optional("origin"): vol.Any(None, vol.All(str, vol.Length(max=64))),
        vol.Optional("seq"): vol.Any(None, int),
    }
)
@websocket_api.async_response
async def ws_console_set(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    """lcards/console/set: validate, merge and save, then tell the subscribers in scope."""
    if not _console_ok(connection, msg):
        return
    manager = await async_manager(hass)
    if not manager.rate_allowed(connection):
        _bad(connection, msg, f"at most {rules.RATE_LIMIT} console writes in {int(rules.RATE_WINDOW)} seconds", _RATE)
        return
    console = msg["console"]
    ref, error = manager.ref(console, msg.get("device_id"), connection.user.id)
    if ref is None:
        _bad(connection, msg, error)
        return
    error = manager.write(console, [ref], msg["values"], msg.get("origin"), msg.get("seq"))
    if error:
        _bad(connection, msg, error)
        return
    connection.send_result(msg["id"], {"console": console, "scope": ref[0]})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/console/declare",
        vol.Required("console"): _CONSOLE_FIELD,
        vol.Required("scope"): vol.Any(None, str),
        vol.Optional("keys"): vol.Any(None, dict),
    }
)
@websocket_api.async_response
async def ws_console_declare(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    """lcards/console/declare (administrator): create or replace a declaration; a null scope removes it and its values."""
    if not connection.user.is_admin:
        connection.send_error(msg["id"], _UNAUTHORIZED, "Admin access required")
        return
    if not _console_ok(connection, msg):
        return
    manager = await async_manager(hass)
    console = msg["console"]
    changed, error = rules.apply_declare(manager.store, console, msg["scope"], msg.get("keys"))
    if error:
        _bad(connection, msg, error)
        return
    if changed:
        manager.save()
        manager.resend_snapshots(console)
    connection.send_result(msg["id"], {"console": console, "changed": changed, "declaration": manager.store["declarations"].get(console)})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/console/list"})
@websocket_api.async_response
async def ws_console_list(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    """lcards/console/list (administrator): every console with its scope, its number of keys and how many places hold values."""
    if not connection.user.is_admin:
        connection.send_error(msg["id"], _UNAUTHORIZED, "Admin access required")
        return
    manager = await async_manager(hass)
    connection.send_result(msg["id"], rules.overview(manager.store))


COMMANDS = (ws_console_subscribe, ws_console_get, ws_console_set, ws_console_declare, ws_console_list)


async def async_action_set(hass: HomeAssistant, console: str, values: dict, device_ids: list, user_ids: list) -> str | None:
    """The ``lcards.set_console_state`` action: a write from an automation. Returns an error text, or None."""
    if not rules.valid_console(console):
        return "console: lowercase letters, digits, hyphen and underscore, at most 32"
    manager = await async_manager(hass)
    refs, error = rules.action_refs(manager.store, console, device_ids, user_ids)
    if refs is None:
        return error
    return manager.write(console, refs, values)
