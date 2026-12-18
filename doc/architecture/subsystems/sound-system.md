# Sound System Architecture

> **UI audio coordination for LCARdS: `window.lcards.core.soundManager`**

The Sound System provides event-driven audio feedback for all LCARdS interactions and Home Assistant UI events. It is a single-instance `BaseService` that lives at `window.lcards.core.soundManager`.

---

## System Overview

### Architecture Components

```
SoundManager (BaseService singleton)
    │
    ├─ Tier 1 - Card interactions
    │   ├─ LCARdSActionHandler.setupActions() → its playSound() closure
    │   │   (tap / hold / double tap / toggle_on / toggle_off; card sound_override)
    │   └─ LCARdSCard._playSound(eventType)  (sliders, button hover, astrometrics; card `sounds`)
    │       both call soundManager.play(eventType, { cardOverride? })
    │
    ├─ Tier 2 - Global HA UI listeners (document-level)
    │   ├─ hass-toggle-menu         → menu_expand
    │   ├─ location-changed         → nav_page
    │   ├─ hass-action              → card_tap / card_hold / card_double_tap
    │   ├─ show-dialog              → dialog_open
    │   ├─ hass-more-info           → more_info_open
    │   ├─ dialog-closed            → dialog_close
    │   └─ history.replaceState patch → dashboard_edit_start / dashboard_edit_save
    │
    ├─ Tier 3 - Home Assistant state
    │   ├─ HelperManager 'alert_mode' subscription → alert_red / ... / alert_clear
    │   ├─ playAlertSound(mode)  (window.lcards.setAlertMode() with no helper, or a targeted alert)
    │   └─ persistent_notification/subscribe (WebSocket) → notification
    │
    ├─ Scheme Registry (Map<name, eventMap>)
    │   └─ Registered via PackManager.registerPack() → registerSchemes()
    │
    ├─ BufferPlayer (Web Audio: card and ui sounds, decoded once, one AudioContext)
    │   └─ unlocked by the first pointerdown/keydown; until then the element plays
    │
    ├─ Audio Cache (Map<assetKey, HTMLAudioElement>)
    │   └─ URL resolved from AssetManager registry (no async preload needed)
    │
    └─ Override Store
        └─ ScopedSettingsService key 'sound_overrides' at global / user / device scope
           (JSON eventType → assetKey | media-source id | URL | null)
```

### Key Files

| File | Purpose |
|------|---------|
| `src/core/sound/SoundManager.js` | Core singleton: all playback, listeners, scheme management |
| `src/core/sound/BufferPlayer.js` | Web Audio player for the short card and interface sounds |
| `src/core/packs/lcards-default-sound-scheme.js` | `lcards_default` scheme + asset definitions |
| `src/core/helpers/lcards-helper-registry.js` | Helper definitions for 6 sound config helpers |
| `src/editor/components/sound/lcards-sound-source-selector.js` | Shared per-event source picker (scheme default / mute / bundled asset / Home Assistant media) used by all override tables |
| `src/editor/components/sound/lcards-card-sound-tab.js` | Per-card sound override tab |
| `src/panels/components/lcards-sound-config-tab.js` | Global Config Panel Sound tab: schemes, overrides, custom scheme save |

---

## Event Types & Categories

Event types are grouped into three categories, each controlled by an independent `input_boolean` helper.

### `cards`: `input_boolean.lcards_sound_cards`

| Event | Trigger |
|-------|---------|
| `card_tap` | Any tap on a LCARdS card or standard Home Assistant card |
| `card_hold` | Hold action |
| `card_double_tap` | Double-tap action |
| `card_hover` | Hover (desktop pointer) |
| `card_denied` | An action that could not run: a toggle on an unavailable entity (instead of the tap sound), or a refused call (`_executeAction()` resolves `false`). The default scheme plays `key_ok_6`, from the `lcards_beeps` pack |
| `toggle_on` / `toggle_off` | Toggle state change |
| `slider_drag_start` / `slider_drag_end` | Slider grab / release |
| `slider_change` | Per-tick slider value change (silenced in default scheme) |
| `more_info_open` | More-info panel opened |

### `ui`: `input_boolean.lcards_sound_ui`

| Event | Trigger |
|-------|---------|
| `menu_expand` | Hamburger / sidebar toggle (`hass-toggle-menu`) |
| `nav_page` | `location-changed` event (view/page navigation) |
| `dialog_open` | Any Home Assistant dialog opens (except more-info) |
| `dialog_close` | Any Home Assistant dialog dismissed (save or cancel) |
| `dashboard_edit_start` | Dashboard edit mode entered |
| `dashboard_edit_save` | Dashboard edit mode exited |

### `alerts`: `input_boolean.lcards_sound_alerts`

| Event | Trigger |
|-------|---------|
| `alert_red` | Alert mode set to `red_alert` |
| `alert_yellow` | Alert mode set to `yellow_alert` |
| `alert_blue` | Alert mode set to `blue_alert` |
| `alert_gray` | Alert mode set to `gray_alert` |
| `alert_black` | Alert mode set to `black_alert` |
| `alert_clear` | Alert mode cleared (back to normal) |
| `system_ready` | LCARdS initialization complete (once per page load, see [Startup Sound Sequencing](#startup-sound-sequencing)) |
| `error` | Core initialization failed (`LCARdSCore._performInitialization()` catch) |
| `notification` | A Home Assistant persistent notification is added (`_subscribeToNotifications()`, not on the initial snapshot) |
| `borg_assimilate` | `BorgAssimilationManager.assimilate()` starts (no built-in sound) |
| `borg_deassimilate` | `BorgAssimilationManager.deassimilate()` starts (no built-in sound) |

---

## Home Assistant Helper Integration

Six input helpers store the **global** (shared) sound configuration. They are created via the Sound Config Panel or manually via YAML. They are shared Home Assistant entities, so the Config Panel's Sound tab only lets Home Assistant admins change them (see [Scopes and permissions](#scopes-and-permissions)).

| Helper key | Entity ID | Type | Purpose |
|---|---|---|---|
| `sound_enabled` | `input_boolean.lcards_sound_enabled` | boolean | Master on/off |
| `sound_cards_enabled` | `input_boolean.lcards_sound_cards` | boolean | Card interaction category |
| `sound_ui_enabled` | `input_boolean.lcards_sound_ui` | boolean | UI navigation category |
| `sound_alerts_enabled` | `input_boolean.lcards_sound_alerts` | boolean | Alerts category |
| `sound_volume` | `input_number.lcards_sound_volume` | number 0–1 | Master volume |
| `sound_scheme` | `input_select.lcards_sound_scheme` | select | Active scheme name |

**Enable model**: the master toggle (`sound_enabled`) is **opt-in**: if the helper doesn't exist, `_isEnabled()` returns `false` and everything is silent until the user creates the helper and sets it `on`. Category toggles are **opt-out from master**: a missing category helper defaults to on (as long as master is on); only an explicit `'off'` disables that category. So a fresh install is silent by default, and users get full category control once they opt in.

**`'none'` is a genuine empty scheme**, not a "not configured yet" sentinel. `_getActiveSchemeName()` resolves it from the cached scoped value → live Home Assistant helper → the helper's `default_value` (`'none'`). `_getActiveScheme()` looks it up in `_soundSchemes` as-is, and since `'none'` is never a real key there it always resolves to `{}`: every event silent, per the "omitted events → silence" rule below. Per-event overrides still apply on top of `'none'`, so it doubles as "silent except for events I explicitly configure", unlike the master `sound_enabled` toggle, which silences everything unconditionally, overrides included.

**Scheme options sync**: the first sync each session is deferred until both pack-provided schemes (registered synchronously during core init) and persisted custom schemes (loaded asynchronously, see [Custom Sound Schemes](#custom-sound-schemes)) have had a chance to register (`_doLoadCustomSchemes()`) because `input_select.set_options` resets the entity's *value* to its first option on every call, and the entity is shared across every open tab, so syncing against an incomplete list would visibly reset users' selections. Later `registerSchemes()` calls (e.g. saving a scheme live) sync immediately. Non-fatal if the helper doesn't exist yet.

---

## Per-User / Per-Device Overrides

> **Requires**: the LCARdS integration with the `scoped_storage` capability (`integrationService.capabilities.has('scoped_storage')`); without it the Config Panel shows a note instead of this section.

Four settings support **user and device scopes** via the `ScopedSettingsService` waterfall:

| Setting | Device and user tiers | Global tier |
|---------|--------|----------------|
| `sound_enabled` | scoped key `sound_enabled` | `input_boolean.lcards_sound_enabled` (helper) |
| `sound_volume` | scoped key `sound_volume` | `input_number.lcards_sound_volume` (helper) |
| `sound_scheme` | scoped key `sound_scheme` | `input_select.lcards_sound_scheme` (helper) |
| `sound_overrides` | scoped key `sound_overrides` | scoped key `sound_overrides` at global scope |

For the first three, SoundManager reads only the device and user tiers from storage (`sss.read(key, ['device', 'user'])`); the global tier is the live helper value. Per-category toggles (`sound_cards_enabled`, etc.) are helpers only; they cannot be scoped per user or device.

### Scopes and permissions

Global writes need a Home Assistant admin; user and device writes are open to everyone (decision of 2026-11-09, `src/core/services/storage-permissions.js`):

- **Backend.** `lcards/storage/set`, `delete`, `reset` and `dump` are admin-only (`custom_components/lcards/websocket_api.py`, `_require_admin`); the user and device commands (`lcards/storage/user/*`, `device/*`) are not. So the global `sound_overrides` tier and the `custom_sound_schemes` key (written with `IntegrationService.writeStorage()`) are admin-only.
- **Client.** `ScopedSettingsService.write()` / `clear()` refuse `scope: 'global'` before sending when `canWriteGlobalStorage(hass)` (`hass.user.is_admin === true`) is false, and return `false`.
- **Sound tab.** For non-admins the "Global Settings" group is titled **Shared Defaults** and is read-only: the master switch, volume, scheme selector, category toggles, the global per-event overrides and the custom-scheme actions are disabled or hidden, with a note pointing to **Per-User / Per-Device Overrides** (`src/panels/components/lcards-sound-config-tab.js`, `_canEditGlobal()`). The helpers themselves are ordinary Home Assistant entities; the read-only state is the tab's choice, since changing them changes every user's sound.
- **Results.** Every SoundManager save returns a boolean (`setOverride()`, `clearAllOverrides()`, `saveGlobalOverrides()`), and the custom-scheme calls return `{ ok, error? }`; the Sound tab shows an error when one is `false` (`GLOBAL_WRITE_REFUSED_MSG` for a non-admin).

### How it works

`SoundManager._ensureOverridesLoaded()` (started from `updateHass()`, it waits for `integrationService.onReady()`) loads all scoped settings once into six in-memory caches:

| Cache | What it holds |
|-------|---------------|
| `_cachedEnabled` / `_cachedVolume` / `_cachedScheme` | Scoped `sound_enabled` / `sound_volume` / `sound_scheme` (device → user; unset means "use the helper") |
| `_globalOverridesCache` / `_overridesCache` / `_deviceOverridesCache` | Per-event overrides (`sound_overrides`) at the global / user / device tier |

The synchronous read methods (`_isEnabled()`, `_getVolume()`, `_getActiveScheme()`) return cached values when available, falling back to the live Home Assistant helper before the first load completes. `_getOverrides()` (used inside `play()`) merges `{ ...global, ...user, ...device }`, so device wins per event. `refreshScopedCache()` (public) clears the three setting caches, then re-reads them and the three override tiers from the backend; the Config Panel calls this after every write so `play()` picks up changes without a page reload.

### Config Panel

Users configure scoped overrides in **LCARdS Config Panel → Sounds → Per-User / Per-Device Overrides**. Admins manage all users and devices from **LCARdS Config Panel → Users & Devices**. See [Scoped Settings Service](scoped-settings.md) and [Device Identity Manager](device-identity.md) for the underlying storage model.

---

## Sound Resolution Order

`play(eventType, context)` resolves the asset key in strict priority order:

```
1. context.cardOverride
   │  null  → explicitly silenced (return immediately)
   │  string → use this asset key directly
   │
2. Merged per-event override (device-scope wins, then user, then global)
   │  _getOverrides() = { ...globalOverridesCache, ...userOverridesCache, ...deviceOverridesCache }
   │  the global tier is OMITTED entirely when the active scheme is custom - 
   │  see "Overrides vs. the Active Scheme selector" under Custom Sound
   │  Schemes below. User/device tiers always apply regardless.
   │  eventType in overrides:
   │    null   → explicitly muted (return immediately)
   │    string → use this asset key
   │
3. Active scheme mapping (scheme resolved from device/user/global waterfall)
   │  scheme[eventType] === null  → scheme-silenced (return)
   │  scheme[eventType] === string → use this asset key
   │
4. No mapping found → silence (return)
```

---

## Global Listener Architecture

`mountGlobalUIListener()` attaches all Tier 2 listeners. It's idempotent (exits early if already mounted) and is called by `LCARdSCore` after initialization.

- **Browser autoplay policy**: SoundManager relies on the browser's native autoplay policy rather than implementing its own interaction guard. Tap/hold/navigation sounds work immediately after any first touch or click; the `system_ready` startup sound additionally requires the dashboard URL to be on the browser's "allowed to autoplay" list (see [Sound Effects → Browser Audio Policy](../../configuration/sounds#browser-audio-policy)).
- **Sidebar menu toggle**: listens for `hass-toggle-menu` on `window` (dispatched by Home Assistant's `ha-menu-button`). Some Home Assistant versions dispatch it twice per click, so the handler dedupes within a 200 ms window and only the first firing plays `menu_expand`.
- **`hass-action`**: catches tap/hold/double_tap on non-LCARdS Home Assistant cards (Mushroom, built-in Home Assistant cards, etc.). Skips events whose `composedPath()` passes through any `LCARDS-*` element, since LCARdS cards handle their own sounds via `LCARdSActionHandler`.
- **`show-dialog`**: fires on any Home Assistant dialog open except `ha-more-info-dialog`, which gets its own `more_info_open` event type.
- **`dialog-closed`**: fires on any Home Assistant dialog dismiss (save, cancel, ESC, close button); skips `lcards-*` dialogs to avoid double-sounds from LCARdS-owned panels.
- **Dashboard edit mode**: Home Assistant toggles `?edit=1` in the URL via `history.replaceState` (not a DOM event), so SoundManager patches `window.history.replaceState`, compares the `edit=1` param before/after, and fires `dashboard_edit_start`/`dashboard_edit_save` on change. The original function is restored in `destroy()`.

---

## Audio Asset Resolution

`_playAsset(key)` takes three kinds of value. A `media-source://…` id is resolved through the media library (`_playMediaSourceAsset`). A URL (starting with `/` or `http(s)://`, such as `/local/sounds/borg.mp3`) plays as is. Anything else is an asset key, resolved synchronously from `AssetManager`'s internal registry:

```javascript
const registry = this._core?.assetManager?.getRegistry('audio');
const url = registry?.assets?.get(assetKey)?.url;
```

So a scheme value, an override, `lcards.play_sound`'s `asset_key` and the Borg `sound` option all accept any of the three. `playSource(source, eventType)` plays one of them directly under an event's category switch (used by the Borg `sound` option).

### Short sounds through Web Audio

An `<audio>` element goes through the browser's media pipeline, which on Android adds a long output buffer. Measured on the Galaxy Tab A9+ (Chrome over adb, a real touch to the sound reaching the tablet's own microphone, 2026-12-12): through the real LCARdS a tap's sound took 502 ms on an element and 259 ms through Web Audio (medians of 10, microphone delay included in both).

So `_playAsset(key, eventType)` sends a sound to `BufferPlayer` (`src/core/sound/BufferPlayer.js`) when `_shortSoundUrl()` allows it:

- The event's category is `cards` or `ui`. Alerts and Borg (`alerts`) stay on elements: long files.
- The sound is a file on this server: a bundled `/lcards/...` file or a `/local/...` URL. `media-source://` ids (signed URLs that expire) and other servers stay on elements.

`BufferPlayer` keeps one `AudioContext` (created on first use, `latencyHint: 'interactive'`), a gain node for the volume (which also works on iPad, where `audio.volume` is ignored) and the decoded `AudioBuffer` of each sound. `play(url, volume)` returns false when the sound is not decoded yet or the context is not running; the element then plays it, and `load(url)` decodes it for next time. A browser starts the context suspended until a user gesture: the first `pointerdown` or `keydown` on the page resumes it (a capture listener `_shortPlayer()` adds). One voice per sound: playing a sound again stops its previous play, as rewinding the element did, so a slider's fast ticks don't pile up; different sounds overlap.

The switch: `localStorage['lcards-sound-engine'] = 'element'` (or `?lcards_sound=element` in the URL) keeps every sound on elements in that browser, for a device whose WebView handles Web Audio badly. `getDebugInfo().webAudio` shows the player's state (`running`, the decoded count) or `off`.

### Audio elements

`Audio` elements are created once per asset key and cached in `_audioCache`. On each play:
1. `audio.volume` is set from `_getVolume()`
2. `audio.currentTime = 0` (allows rapid re-trigger)
3. `audio.play()`: `.catch(() => {})` suppresses `AbortError` from fast replays

Once a sound has played, `_warmInteractionSounds()` downloads the other interaction sounds (`WARM_EVENTS`: tap, hold, double tap, toggles, slider) while the page is idle, at most every 30 s: decoded into `BufferPlayer` where they play through Web Audio, else as `preload = 'auto'` elements. Anything else is fetched on its first play. The connection overlay plays its sounds when Home Assistant may be unreachable, so its [warm-up](connection-overlay.md#warm-up) calls `preloadEvent(eventType)`: `_resolveEventAsset()` (the lookup `play()` uses, so both pick the same sound and a silent event loads nothing), then `preloadSource(source)`, which puts a `preload = 'auto'` element in `_audioCache` and waits for `canplaythrough` (a failed one is dropped).

### Home Assistant Media Library Sounds

Any `assetKey` value may instead be a `media-source://…` content ID picked via the Home Assistant media library; the per-card and Config Panel sound-override pickers offer a **Browse Home Assistant Media** mode alongside bundled assets (see [Asset Manager: Media Source Resolution Flow](asset-manager#media-source-resolution-flow)). `_playAsset()` detects the `media-source://` prefix and routes to `_playMediaSourceAsset()` instead of the synchronous registry lookup. Unlike bundled assets, the cached `Audio` element is rebuilt whenever the resolved URL differs from what's cached, since `AssetManager.resolveMediaSourceUrl()` may return a different signed URL after its own 15-minute cache window expires. When the id can't be resolved (Home Assistant unreachable), the cached element plays if there is one.

---

## Pack Integration

Sound packs declare `sound_schemes` and `audio_assets` in their pack definition:

```javascript
export const MY_SOUND_PACK = {
  id: 'my_sound_pack',
  version: '1.0.0',
  name: 'My Sound Pack',

  // Registered with AssetManager
  audio_assets: {
    my_tap: {
      url: '/hacsfiles/my-sound-pack/tap.mp3',
      description: 'Tap beep',
    },
  },

  // Registered with SoundManager
  sound_schemes: {
    my_scheme: {
      card_tap:    'my_tap',
      menu_expand: 'my_tap',
      card_hover:  null,    // Silence this event in this scheme
      // Omitted events → silence
    },
  },
};
```

`PackManager.registerPack()` routes `audio_assets` to `AssetManager` and `sound_schemes` to `SoundManager.registerSchemes()`. The `sound_scheme` input_select options are updated automatically after registration.

---

## Custom Sound Schemes

Beyond pack-provided schemes, users can save, edit, and delete named schemes from the Config Panel. This is **global scope only**: user/device scopes don't manage schemes themselves, they select a scheme (built-in or custom) from the global list and layer their own per-event overrides on top via the device/user tiers (see [Overrides vs. the Active Scheme selector](#overrides-vs-the-active-scheme-selector) below).

```javascript
// Create - snapshots whatever's currently shown in the Per-Event Overrides table
const created = await sm.saveCustomScheme('Bridge Ops', overridesMap);
// → { ok: true, name: 'custom:bridge-ops' }  (slugified, 'custom:'-prefixed)
// → { ok: false, error: '...' }               (empty name, name collision, or backend unavailable)

// Update - overwrite an existing custom scheme's event map directly
const updated = await sm.updateCustomScheme('custom:bridge-ops', overridesMap);
// → { ok: true } | { ok: false, error: '...' }  (not a custom scheme / not found / backend unavailable)

// Delete
const deleted = await sm.deleteCustomScheme('custom:bridge-ops');
// → { ok: true } | { ok: false, error: '...' }

// Read a scheme's raw event map (e.g. to display/edit it directly)
const mapping = sm.getSchemeMapping('custom:bridge-ops');  // { card_tap: 'my_asset', ... }
```

- **Naming**: the display name is slugified (lowercased, non-alphanumerics collapsed to `-`) and prefixed `custom:` (e.g. `"Bridge Ops"` → `custom:bridge-ops`). `isCustomScheme(name)` checks for this prefix; the Config Panel uses it to badge custom schemes (`🛠️ bridge-ops (custom)`) and to gate which schemes can be edited/deleted (pack-provided schemes cannot be).
- **Persistence**: create/update/delete read-modify-write the flat, global (non-scoped) backend key `custom_sound_schemes` (`STORAGE_KEY_CUSTOM_SOUND_SCHEMES`), a `{ [fullSchemeName]: eventMap }` object, via `IntegrationService.readStorage()`/`writeStorage()` directly, not the per-user/device `ScopedSettingsService` waterfall, since a saved scheme is a shared named preset rather than a personal setting. `lcards/storage/set` is admin-only, so for a non-admin the write fails and the call returns `{ ok: false, error }`; the Sound tab hides the scheme actions for non-admins anyway.
- **Availability**: a successful write immediately re-registers the scheme in `_soundSchemes`, so the Sound Scheme dropdown reflects the change without a reload.
- **Startup load**: `_ensureCustomSchemesLoaded()` reads `custom_sound_schemes` once the integration probe resolves and registers every entry found, a one-shot pattern mirroring `_ensureOverridesLoaded()`.
- **Deleting the active scheme**: the Config Panel resets the `sound_scheme` helper to `'none'` immediately after a successful delete, since the deleted name is no longer selectable.

Custom schemes fully support `media-source://…` event mappings (see [Home Assistant Media Library Sounds](#home-assistant-media-library-sounds) above); saving/updating a scheme snapshots whatever asset keys or media-source IDs are currently set as overrides.

### Overrides vs. the Active Scheme selector

The Per-Event Overrides table is **scheme-sourced**: what it shows, and where edits are saved, depends on the active scheme:

| Active Scheme | Table displays/edits | Edits persist via |
|---|---|---|
| Built-in (pack-provided), incl. `none` | The global override layer (`sound_overrides`, global tier) | `sm.saveGlobalOverrides(overridesMap)` (single whole-map write) |
| Custom (`custom:…`) | That scheme's own event map (`sm.getSchemeMapping(name)`) | `sm.updateCustomScheme(name, overridesMap)` |

Both contexts are **staged, not auto-saved**: editing a row only updates local `_overrides` in the Config Panel component; nothing hits the backend until the explicit **Save** button (`_saveOverrideChanges()`, which branches to whichever call above applies). Switching the Active Scheme selector (including externally, via its `sound_scheme` helper subscription) re-derives `_overrides` from the correct source and discards any unsaved edits, the same as clicking **Discard**.

**"Reset to scheme defaults"** exists only for built-in schemes: it clears the global override layer (`_resetOverrides()`, an immediate write gated by its own confirmation banner), falling back to whatever the active built-in scheme itself defines. A custom scheme has no such fallback; it's only editable (Save/Discard) or duplicatable via **Save as new scheme**, which promotes the currently staged `_overrides` into a new scheme without requiring an explicit Save first.

`SoundManager._getOverrides()` skips the global override tier during `play()` resolution whenever the active scheme is custom (`isCustomScheme(this._getActiveSchemeName())`), so a previous built-in scheme's global overrides never leak into a custom scheme. User/device tiers are never skipped; they keep applying on top of whichever scheme is active. Global overrides themselves are never cleared or migrated by scheme switching or by **Save as new scheme**; they simply stop being displayed while a custom scheme is active and reappear when switching back to a built-in scheme.

### Scheme-options sync coordination

Registering (`saveCustomScheme()`) or removing (`deleteCustomScheme()`) a scheme updates the shared Home Assistant `input_select.lcards_sound_scheme` entity's options list, a network round trip (`input_select.set_options`, which resets the entity's *value* to its first option, followed by a restore call). Any flow that explicitly switches the active scheme right after one of these calls must `await sm.waitForSchemeSync()` first, so the restore step can't land after (and silently revert) the explicit switch. Both `_confirmSaveScheme()` and `_deleteScheme()` in the Config Panel do this.

---

## Override Storage

Per-event overrides are stored as a flat `{ eventType: assetKey }` JSON object under the key `sound_overrides` (`STORAGE_KEY_SOUND_OVERRIDES`) in scoped storage. Three independent tiers exist:

| Tier | Storage path | Who sees it |
|------|-------------|-------------|
| `global` | integration-level flat key | all users, all devices |
| `user` | per-user scoped storage | that user only, all their devices |
| `device` | per-device scoped storage | that device only, regardless of user |

Tiers merge per event, device over user over global (`_getOverrides()`), so one event can be overridden for a device while the others fall through.

What a value means in the map, and how to write it:

| Value in the map | Effect in `play()` | Written by |
|---|---|---|
| asset key, `media-source://` id or URL | play that sound | `setOverride(event, value, scope)` or a whole map |
| `null` | silence the event (stop resolving) | a whole map only: `saveGlobalOverrides(map)` or `sss.write('sound_overrides', map, scope)` (the Config Panel's per-user/per-device rows do this for "mute") |
| key absent | fall through to the next tier, then the scheme | `setOverride(event, null, scope)` **deletes** the key; `clearAllOverrides(scope)` writes `{}` |

So `setOverride()` cannot store a silence: `null` there removes the override (`SoundManager.js:936-945`). A read that fails or finds nothing leaves the tier as `{}`.

**Saving.** `_saveOverrides(map, scope)` is behind all three save methods. It sets the in-memory cache of that tier first (so `play()` uses the new map at once), then writes through `ScopedSettingsService` (or, without scoped storage, the flat global key through `IntegrationService.writeStorage()`, global scope only), and returns the write result. A refused or failed write (or no integration at all) puts the previous map back, so a refused save never changes playback; when a later save has already replaced the cache in the meantime, that newer map is kept.

**The whole map is written.** Every save writes the tier's complete map, and `ScopedSettingsService.write()` replaces the stored `sound_overrides` with it (the `replace: true` flag on the user and device set commands, see [Scoped Settings](scoped-settings.md#websocket-commands)). So a smaller map really removes the missing events, at every tier: `setOverride(event, null, 'user')` and `clearAllOverrides('device')` stay removed after a reload. The Config Panel's per-user/per-device rows (your own or, for an admin, another user or device) write their map the same way, through `sss.write()` and `sss.clear()`.

---

## Adding a New Event Type

1. Add the key to `EVENT_CATEGORY` in `SoundManager.js` with the appropriate category (`'cards'`, `'ui'`, or `'alerts'`).
2. Add a human-readable label to `SOUND_EVENT_LABELS`.
3. Add a mapping to `LCARDS_DEFAULT_SCHEME` in `lcards-default-sound-scheme.js` (use `null` to silence by default).
4. Fire it via `soundManager.play('my_new_event')` at the appropriate call site.

---

## Startup Sound Sequencing

`system_ready` and `error` are fired by `LCARdSCore._performInitialization()` at the end of core init. Because overrides and scoped settings load asynchronously (they depend on the integration probe completing after HASS is distributed), `play()` must not run until that finishes; otherwise per-event overrides and scoped scheme selections aren't in memory yet. The fix is a non-blocking fire-and-forget:

```javascript
// In LCARdSCore._performInitialization():
this.soundManager.ensureReady().then(() => {
    if (!window._lcardsSystemReadyPlayed) {
        window._lcardsSystemReadyPlayed = true;
        this.soundManager.play('system_ready');
    }
});
```

`ensureReady()` returns the (possibly already in-flight) promise from `_ensureOverridesLoaded()`, so there's no duplicate load; the `.then()` chain doesn't block core init. `window._lcardsSystemReadyPlayed` is a page-load flag (reset on any true page load, but preserved across SPA navigation and module re-init) so the sound plays exactly once per load, including when LCARdS re-inits mid-session (e.g. navigating to the Config Panel).

---

## Public API

```javascript
const sm = window.lcards.core.soundManager;

// Playback
sm.play('card_tap');
sm.play('card_tap', { cardOverride: 'my_asset' }); // card-level override
sm.play('card_tap', { cardOverride: null });        // silence this event

sm.preview('my_asset');                            // bypass enable checks
sm.previewScheme('lcars_classic', 'card_tap');     // preview a scheme

sm.playAsset('my_asset');                          // respects master sound_enabled,
                                                    // skips per-category gate - used by
                                                    // the lcards.play_sound HA action

sm.playSource('/local/sounds/borg.mp3', 'borg_assimilate');  // one sound under an event's category
                                                          // switch, no scheme/overrides (Borg `sound`)
sm.previewEvent('card_tap');                       // the effective sound for an event, no enable checks
sm.playAlertSound('red_alert');                    // alert_red, gated by the alerts category

// Global overrides (shared across all users and devices; writes need a Home Assistant admin)
// Every save resolves to true, or false when refused or the backend is unavailable
const overrides = sm.getOverrides('global');       // { eventType: assetKey }
await sm.setOverride('card_tap', 'my_asset', 'global');  // set one global override
await sm.setOverride('card_tap', null, 'global');        // REMOVE that override (back to the scheme)
await sm.clearAllOverrides('global');                    // clear all global overrides
await sm.saveGlobalOverrides({ card_tap: 'my_asset', card_hover: null });  // replace the whole
                                                          // map in one write (null = silence);
                                                          // used by the Config Panel's Save button

// Wait for any in-flight/queued scheme-options sync to settle before an
// explicit scheme switch (see "Scheme-options sync coordination" above)
await sm.waitForSchemeSync();

// User and device overrides (open to every user; setOverride/clearAllOverrides default to 'user')
const deviceOverrides = sm.getOverrides('device');   // { eventType: assetKey }
await sm.setOverride('card_tap', 'my_asset', 'device');  // this device only
await sm.setOverride('card_tap', 'my_asset');            // the signed-in user
await sm.clearAllOverrides('device');                    // clear all device overrides

// Cache invalidation - call after any external storage write
await sm.refreshScopedCache();                     // re-reads the setting and override caches

// Startup sequencing - await before playing sounds that must respect overrides
await sm.ensureReady();                            // resolves when overrides/scoped settings are loaded

// Scheme introspection
const names = sm.getSchemeNames();                 // ['none', 'lcards_default', ..., 'custom:bridge-ops']
const events = sm.getEventTypes();                 // [{ key, label, category }, ...]
sm.isCustomScheme('custom:bridge-ops');            // true - user-created vs. pack-provided

// Custom schemes (global scope only - event -> assetKey | media-source id | null)
const result = await sm.saveCustomScheme('Bridge Ops', sm.getOverrides('global'));   // create
// → { ok: true, name: 'custom:bridge-ops' } or { ok: false, error: '...' }
sm.getSchemeMapping('custom:bridge-ops');                                            // read raw event map
sm.getActiveSchemeMapping();                                                         // the active scheme's map
await sm.updateCustomScheme('custom:bridge-ops', updatedMap);                        // overwrite
await sm.deleteCustomScheme('custom:bridge-ops');                                    // remove

// Lifecycle
sm.mountGlobalUIListener();                        // called by LCARdSCore
sm.subscribeToAlertMode();                         // called by LCARdSCore
sm.destroy();                                      // cleanup

// Diagnostics - dumps enable/category state, helper cache contents, computed results
sm.diagnose()
```

---

## Console Access

::: code-group
```javascript [Snapshot]
window.lcards.debug.singleton('soundManager')
// → {
//   type: 'SoundManager',
//   schemesCount: 3,
//   schemeNames: ['none', 'lcards_default', 'custom:bridge-ops'],
//   audioCacheSize: 12,
//   webAudio: { state: 'running', decoded: 8, baseLatency: 0.004 },
//   schemesOptionsSynced: true,
//   syncInProgress: false,
//   syncScheduled: false
// }
```
```javascript [Live object]
const sm = window.lcards.core.soundManager

sm.play('card_tap')                                      // fire an event
sm.preview('my_asset')                                   // play a specific asset directly
sm.previewEvent('system_ready')                          // preview event (bypasses enable checks)
sm.getSchemeNames()                                      // ['none', 'lcards_default', ...]
sm.getEventTypes()                                       // [{ key, label, category }, ...]
sm.getOverrides('global')                                // global per-event overrides
sm.getOverrides('user')                                  // user-scoped per-event overrides
await sm.setOverride('card_tap', 'my', 'global')         // set global override (admin), true/false
await sm.setOverride('card_tap', 'my', 'user')           // set user-scoped override
await sm.clearAllOverrides('global')                     // wipe all global overrides
await sm.refreshScopedCache()                            // force cache reload after admin writes
await sm.ensureReady()                                   // wait for overrides to be fully loaded
```
:::

`window.lcards.sound` (`src/lcards-main.js:912-918`) is a small console shim: `play(eventType, ctx)`, `playAsset(key)`, `preview(key)`, `getSchemes()`, `getEvents()`, each delegating to the singleton. `sm.diagnose()` logs the whole enable/category decision chain.
