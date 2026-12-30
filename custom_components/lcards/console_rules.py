"""Console state rules: what a console is, who it belongs to, what a write changes.

A console is a named set of key and value pairs that controls write and
displays follow (doc/development/weather-contract.md, "Console State").
console.py holds the store and the websocket commands; everything it decides
is decided here, in pure functions with no Home Assistant imports, so the
rules are unit-tested from node (tests/support/console-rules.test.js runs
this file in python3).

The store:

    {
      "declarations": { "<console>": { "scope": "device", "keys": { "<key>": { "type", "default", "saved" } } } },
      "values": {
        "shared": { "<console>": { "<key>": value } },
        "device": { "<device id>": { "<console>": { ... } } },
        "user":   { "<user id>":   { "<console>": { ... } } }
      }
    }

A console reads and writes in one scope only: the scope of its declaration,
or ``device`` when nobody declared it. The scope never comes from the caller.
"""
from __future__ import annotations

import math
import re
from typing import Any

SCOPES = ("device", "user", "shared")
TYPES = ("string", "number", "boolean")

MAX_KEYS = 200
MAX_DECLARED = 16
MAX_UNDECLARED = 16
MAX_STRING = 256
RATE_LIMIT = 20
RATE_WINDOW = 10.0

_CONSOLE = re.compile(r"^[a-z0-9_-]{1,32}$")
_KEY = re.compile(r"^[a-z0-9_.-]{1,64}$")
_RECORD = re.compile(r"^[A-Za-z0-9_-]{1,64}$")


def empty_store() -> dict:
    return {"declarations": {}, "values": {"shared": {}, "device": {}, "user": {}}}


def read_store(data: Any) -> dict:
    """The saved store, with anything malformed dropped (a hand-edited or older file)."""
    store = empty_store()
    if not isinstance(data, dict):
        return store
    for console, decl in (data.get("declarations") or {}).items() if isinstance(data.get("declarations"), dict) else ():
        if not valid_console(console) or not isinstance(decl, dict):
            continue
        clean, error = clean_declaration(decl.get("scope"), decl.get("keys"))
        if error is None:
            store["declarations"][console] = clean
    values = data.get("values")
    if not isinstance(values, dict):
        return store
    shared = values.get("shared")
    if isinstance(shared, dict):
        store["values"]["shared"] = _clean_consoles(shared)
    for scope in ("device", "user"):
        records = values.get(scope)
        if not isinstance(records, dict):
            continue
        for record_id, consoles in records.items():
            if isinstance(record_id, str) and _RECORD.match(record_id) and isinstance(consoles, dict):
                clean = _clean_consoles(consoles)
                if clean:
                    store["values"][scope][record_id] = clean
    return store


def _clean_consoles(consoles: dict) -> dict:
    out = {}
    for console, values in consoles.items():
        if not valid_console(console) or not isinstance(values, dict):
            continue
        kept = {}
        for key, value in values.items():
            ok, clean = clean_value(value)
            if valid_key(key) and ok and clean is not None and len(kept) < MAX_KEYS:
                kept[key] = clean
        if kept:
            out[console] = kept
    return out


def valid_console(console: Any) -> bool:
    return isinstance(console, str) and bool(_CONSOLE.match(console))


def valid_key(key: Any) -> bool:
    return isinstance(key, str) and bool(_KEY.match(key))


def valid_record_id(record_id: Any) -> bool:
    return isinstance(record_id, str) and bool(_RECORD.match(record_id))


def clean_value(value: Any) -> tuple[bool, Any]:
    """``(ok, value)``: a number, a boolean, a string of at most 256 characters, or None."""
    if value is None or isinstance(value, bool):
        return True, value
    if isinstance(value, (int, float)):
        return (math.isfinite(value), value)
    if isinstance(value, str):
        return (len(value) <= MAX_STRING, value)
    return False, None


def type_of(value: Any) -> str | None:
    if isinstance(value, bool):
        return "boolean"
    if isinstance(value, (int, float)):
        return "number"
    if isinstance(value, str):
        return "string"
    return None


def clean_declaration(scope: Any, keys: Any) -> tuple[dict | None, str | None]:
    """``(declaration, None)``, or ``(None, error)`` naming the field that is wrong."""
    if scope not in SCOPES:
        return None, "scope: one of device, user, shared"
    if keys is None:
        keys = {}
    if not isinstance(keys, dict):
        return None, "keys: an object of key declarations"
    if len(keys) > MAX_KEYS:
        return None, f"keys: at most {MAX_KEYS}"
    out: dict[str, dict] = {}
    for key, spec in keys.items():
        if not valid_key(key):
            return None, f"keys.{key}: not a valid key name"
        if not isinstance(spec, dict) or spec.get("type") not in TYPES:
            return None, f"keys.{key}.type: one of string, number, boolean"
        default = spec.get("default")
        ok, default = clean_value(default)
        if not ok or (default is not None and type_of(default) != spec["type"]):
            return None, f"keys.{key}.default: not a {spec['type']}"
        saved = spec.get("saved", True)
        if not isinstance(saved, bool):
            return None, f"keys.{key}.saved: true or false"
        out[key] = {"type": spec["type"], "default": default, "saved": saved}
    return {"scope": scope, "keys": out}, None


def scope_of(store: dict, console: str) -> str:
    """The console's scope: its declaration's, or device when nobody declared it."""
    decl = store["declarations"].get(console)
    return decl["scope"] if decl else "device"


def record_ref(store: dict, console: str, device_id: Any, user_id: Any) -> tuple[tuple[str, str] | None, str | None]:
    """Where this caller's values of the console live: ``(("device", id), None)`` and so on.

    The scope is the console's own; the caller only supplies who they are.
    """
    scope = scope_of(store, console)
    if scope == "shared":
        return ("shared", ""), None
    if scope == "user":
        if not valid_record_id(user_id):
            return None, "user: this console is kept per user"
        return ("user", user_id), None
    if not valid_record_id(device_id):
        return None, "device_id: this console is kept per device"
    return ("device", device_id), None


def _consoles_of(store: dict, ref: tuple[str, str]) -> dict:
    scope, record_id = ref
    if scope == "shared":
        return store["values"]["shared"]
    return store["values"][scope].get(record_id, {})


def stored_values(store: dict, console: str, ref: tuple[str, str]) -> dict:
    return dict(_consoles_of(store, ref).get(console, {}))


def snapshot(store: dict, console: str, ref: tuple[str, str]) -> dict:
    """What a subscriber gets first: the declaration (or None), the scope and the stored values."""
    decl = store["declarations"].get(console)
    return {
        "console": console,
        "scope": scope_of(store, console),
        "declaration": {"scope": decl["scope"], "keys": decl["keys"]} if decl else None,
        "values": stored_values(store, console, ref),
    }


def check_values(store: dict, console: str, values: Any) -> tuple[dict | None, str | None]:
    """The values of a write, checked against the declaration. ``(values, None)`` or ``(None, error)``."""
    if not isinstance(values, dict) or not values:
        return None, "values: an object with at least one key"
    if len(values) > MAX_KEYS:
        return None, f"values: at most {MAX_KEYS} keys"
    decl = store["declarations"].get(console)
    out = {}
    for key, value in values.items():
        if not valid_key(key):
            return None, f"values.{key}: not a valid key name"
        ok, clean = clean_value(value)
        if not ok:
            return None, f"values.{key}: a number, a boolean, a string of at most {MAX_STRING} characters, or null"
        spec = decl["keys"].get(key) if decl else None
        if spec and clean is not None and type_of(clean) != spec["type"]:
            return None, f"values.{key}: declared as a {spec['type']}"
        out[key] = clean
    return out, None


def apply_set(store: dict, console: str, ref: tuple[str, str], values: dict) -> tuple[dict | None, bool, str | None]:
    """Merge checked *values* into the store. ``(delivered, stored_changed, error)``.

    *delivered* is what subscribers are told: every key written, a removed key
    as None. Keys declared ``saved: false`` are delivered and never stored.
    A None removes the key. The store is changed in place only on success.
    """
    decl = store["declarations"].get(console)
    unsaved = {k for k, spec in decl["keys"].items() if not spec["saved"]} if decl else set()
    current = stored_values(store, console, ref)
    after = dict(current)
    for key, value in values.items():
        if key in unsaved:
            continue
        if value is None:
            after.pop(key, None)
        else:
            after[key] = value
    if len(after) > MAX_KEYS:
        return None, False, f"values: a console holds at most {MAX_KEYS} keys"
    scope, record_id = ref
    if not decl and after and not current and scope != "shared":
        mine = _consoles_of(store, ref)
        undeclared = [c for c in mine if c not in store["declarations"]]
        if len(undeclared) >= MAX_UNDECLARED:
            return None, False, f"console: at most {MAX_UNDECLARED} undeclared consoles per {scope}"
    changed = after != current
    if changed:
        if scope == "shared":
            consoles = store["values"]["shared"]
        else:
            consoles = store["values"][scope].setdefault(record_id, {})
        if after:
            consoles[console] = after
        else:
            consoles.pop(console, None)
            if scope != "shared" and not consoles:
                store["values"][scope].pop(record_id, None)
    return dict(values), changed, None


def apply_declare(store: dict, console: str, scope: Any, keys: Any) -> tuple[bool, str | None]:
    """Create or replace a declaration; a None scope removes it and the console's values everywhere.

    ``(changed, error)``. Replacing a declaration with another scope drops the
    values kept under the old one, since a console lives in one scope only.
    """
    old = store["declarations"].get(console)
    if scope is None:
        if old is None and not _has_values(store, console):
            return False, None
        store["declarations"].pop(console, None)
        _drop_values(store, console)
        return True, None
    decl, error = clean_declaration(scope, keys)
    if error:
        return False, error
    if old is None and len(store["declarations"]) >= MAX_DECLARED:
        return False, f"console: at most {MAX_DECLARED} declared consoles"
    if old == decl:
        return False, None
    old_scope = scope_of(store, console)
    store["declarations"][console] = decl
    if old_scope != decl["scope"]:
        _drop_values(store, console, keep=decl["scope"])
    # a key that is no longer saved, or whose type changed, loses its stored value
    for consoles in _all_consoles(store):
        values = consoles.get(console)
        if not values:
            continue
        for key in list(values):
            spec = decl["keys"].get(key)
            if spec and (not spec["saved"] or type_of(values[key]) != spec["type"]):
                del values[key]
        if not values:
            del consoles[console]
    return True, None


def overview(store: dict) -> dict:
    """Every console the store knows, by id: its scope, how many keys it declares (None: not declared) and how many places hold values of it."""
    held: dict[str, int] = {}
    for consoles in _all_consoles(store):
        for console, values in consoles.items():
            if values:
                held[console] = held.get(console, 0) + 1
    return {
        "limit": MAX_DECLARED,
        "consoles": [
            {
                "console": console,
                "scope": scope_of(store, console),
                "keys": len(store["declarations"][console]["keys"]) if console in store["declarations"] else None,
                "held": held.get(console, 0),
            }
            for console in sorted({*store["declarations"], *held})
        ],
    }


def _all_consoles(store: dict):
    yield store["values"]["shared"]
    for scope in ("device", "user"):
        yield from store["values"][scope].values()


def _has_values(store: dict, console: str) -> bool:
    return any(console in consoles for consoles in _all_consoles(store))


def _drop_values(store: dict, console: str, keep: str | None = None) -> None:
    if keep != "shared":
        store["values"]["shared"].pop(console, None)
    for scope in ("device", "user"):
        if scope == keep:
            continue
        for record_id in list(store["values"][scope]):
            consoles = store["values"][scope][record_id]
            consoles.pop(console, None)
            if not consoles:
                del store["values"][scope][record_id]


def delivers_to(change_ref: tuple[str, str], subscriber_ref: tuple[str, str] | None) -> bool:
    """True when a change written at *change_ref* belongs to a subscriber at *subscriber_ref*.

    A shared console reaches every subscriber of it; a device or user console
    only that device or that user.
    """
    return subscriber_ref is not None and tuple(change_ref) == tuple(subscriber_ref)


def rate_allowed(times: list, now: float) -> tuple[bool, list]:
    """``(allowed, times)``: at most 20 writes in 10 seconds for one connection."""
    recent = [t for t in times if now - t < RATE_WINDOW]
    if len(recent) >= RATE_LIMIT:
        return False, recent
    recent.append(now)
    return True, recent


def action_refs(store: dict, console: str, device_ids: Any, user_ids: Any) -> tuple[list | None, str | None]:
    """The records an automation's write reaches. ``(refs, None)`` or ``(None, error)``.

    A device console needs device targets and a user console user targets:
    with none the write is refused, since "everyone" is what a shared console
    is for. A shared console takes no target.
    """
    scope = scope_of(store, console)
    if scope == "shared":
        return [("shared", "")], None
    ids = device_ids if scope == "device" else user_ids
    refs = [(scope, i) for i in (ids or []) if valid_record_id(i)]
    if not refs:
        return None, f"console '{console}' is kept per {scope}: name at least one target {scope}"
    return refs, None
