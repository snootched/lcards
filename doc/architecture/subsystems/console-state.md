# Console State Service

> **Subsystem**: `window.lcards.core.consoleStateService`
> **Class**: `ConsoleStateService` (`src/core/services/ConsoleStateService.js`, extends `BaseService`)
> **Uses**: the LCARdS integration's `console_state` capability; without it a console lives in the page's memory

---

## Overview

A console is a named set of key and value pairs that controls write and displays follow. `ConsoleStateService` holds the values in memory, saves them through the integration and tells subscribers when one changes. The user page is [Console State](/core/console-state); the wire format and its limits are in the [Weather Layer Contract](../../development/weather-contract#console-state); the commands are in the [Backend API](../../development/backend-api#console-state).

```
set-state action, slider control.key, any caller
      ↓  set(console, values)
memory  →  subscribers told at once (cards work their followed values out again)
      ↓  after 500 ms of quiet
lcards/console/set  →  the integration stores it and tells the subscriptions in its scope
      ↓
lcards/console/subscribe  →  snapshot (declaration, scope, values), then each change
```

- A card never names a scope. `console: weather` names the console; the scope (device, user, shared) and the defaults come from the console's declaration, which arrives with the first message of the subscription. A console nobody declared is kept per device.
- One subscription per console, opened on first use, with `resubscribe: false`. After a reconnect the service subscribes again itself: `IntegrationService` calls `restarted()` once `lcards/info` answers, and a refused try is repeated on `RETRY_DELAYS`. (The websocket library's own resubscribe is one try, sent the moment the socket is back, which after a Home Assistant restart is before the integration has registered its commands; a refused try drops the subscription for good, #426.) The integration answers with a fresh snapshot. An answer to an older subscription is ignored (`rec.run`).
- A save that fails is sent again on `RETRY_DELAYS` (not a refusal another try would not change, such as a value of the wrong type); a key written since keeps its newer value. What still waits after the last try is sent by `restarted()`.
- `pagehide`, and a page that becomes hidden, call `flush()`: a write made just before leaving is not lost with its timer.
- `get()` is synchronous: the value this page holds, else the declared default, else `undefined`.

---

## API

`play(console, key, options, mode)` steps a number key on a timer (`set-state` with `play`): each tick writes `playStep()` of the key's value (`src/core/bindings/console-action.js`) through `set()`, so every follower moves as for any write. It stops at the end of the range, on `stop()`, or when anything else writes the key (`set()` checks for a player on each key it is given and is told apart from the player's own writes by `_playing`). `<key>.playing` is true meanwhile and is never put in `pending`, so it is never saved.

| Method | Behaviour |
|---|---|
| `get(console, key)` | The value now, from memory |
| `set(console, values)` | Updates memory and notifies at once, then saves after `SAVE_DELAY` (500 ms) of quiet. `null` removes a key. Returns `false` for a bad console id or key |
| `subscribe(console, keys, callback)` | Calls back with the keys that changed (`keys: null` for all). Returns an unsubscribe function. Opens the console |
| `onSame(console, keys, callback)` | Calls back when a control writes one of the keys the value it has already, which `subscribe` says nothing about: a tap on the button that is lit. The Astrometrics card brings its camera back to the view that button stands for |
| `atDefault(console, key)` | Whether a key has the value it returns to: its declared default, or none where nothing is declared |
| `scopeOf(console)` | `device`, `user` or `shared` |
| `isLoaded(console)` | True once the first message arrived, or there is no integration to ask |
| `flush()` | Saves every waiting write now |
| `snapshot(console)` | What the service holds, for debugging |

---

## Changes From Elsewhere

Each write carries this page's `origin` (a random id made at start) and a `seq` it counts up.

- A change with this page's own origin is ignored: memory already has it.
- A change for a key this page has written and not yet saved is ignored: the page's own value is newer and on its way. This is what keeps a slider from jumping back to an older value during a drag. (`seq` numbers are per page, so they cannot order writes from two pages; the pending write is the test.)
- A key declared `saved: false` is never sent. It is shared between the cards of one page and starts from its default on a reload.
- A new snapshot keeps this page's unsaved writes and its unsaved keys.
- **A local key** (`set(console, values, { local: true })`: the details of a tapped alert area) belongs to the page. It is never put in `pending`, no change or snapshot from elsewhere touches it, and any later write to it, from any control, stays on the page too.

---

## Who Reads It

| Reader | How |
|---|---|
| Every card's followed values | `key` (and `console`) inside `map_range` and `when`: `dynamic-values.js` `dynamicKeys()` lists them, `LCARdSCard._followConsoleKeys()` subscribes, and `dynamicValues()` reads the value in an entity state's shape (`follow-value.js` `consoleEntity()`) |
| The astrometrics card | A binding reads one id, the entity or `console!<console>!<key>` (`follow-walk.js` `followSource()`), so its refresh path is the entities' own |
| The `set-state` action | `LCARdSActionHandler`, with the value worked out in `core/bindings/console-action.js`. With `values` it sets several keys in one write (`consoleActionValues()`): the weather console's reticles select a place this way |
| The slider | `control.key`: reads, writes while dragged, and `control.reset_after` |
| A card's text | `{console:key}` tokens: `core/templates/console-tokens.js`, resolved in `LCARdSCardTemplateEvaluator._resolveToken()` from the config's `console`; `LCARdSCard._updateTrackedEntities()` collects the keys the config's strings read and `_followConsoleTokens()` subscribes, a change scheduling a template pass |
| A card's entity | `entity_key` (button, elbow, slider, select menu, keypad: `static ENTITY_KEY`). `LCARdSCard.setConfig()` keeps the config as written and works from a copy whose `entity` is the id the key holds (`core/bindings/entity-key.js`); `_followEntityKey()` subscribes while the card is connected, and a key that names another id calls `setConfig()` again with the written config, so everything that reads `config.entity` follows by the path a config change takes. The first render waits for the console's saved values (`_holdFirstRender()`). An MSD forwards every `hass` to an embedded card that has the key (`MsdControlsRenderer`) |

---

## Tests

| Test | Covers |
|---|---|
| `tests/core/entity-key.test.js`, `tests/browser/entity-key.spec.js` | `entity_key`: resolving, following, falling back, reconnect, the nodes kept across a change |
| `tests/core/console-state.test.js` | The service on a scripted connection: snapshot, save after quiet, unsaved keys, echoes and pending writes, no capability |
| `tests/core/console-reconnect.test.js` | On the real websocket library with a scripted socket: a Home Assistant restart whose integration loads late, one subscription after a reconnect, a failed save sent again, a save on page exit |
| `tests/core/console-action.test.js` | `set-state`, keys in followed values, the astrometrics bindings |
| `tests/support/console-rules.test.js` | The integration's rules (`console_rules.py`), run in python3 |
| `tests/browser/console-state.spec.js`, `slider-console.spec.js`, `astro-console.spec.js` | Cards in a browser with the console in memory |
| `tests/ha/console-state.spec.js`, `console-view.spec.js` | The commands, and two devices on the demo view, in the dev Home Assistant |
