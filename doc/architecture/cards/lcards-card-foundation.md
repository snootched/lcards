# Card Foundation

> **The base classes every LCARdS card is built on**: `LCARdSNativeCard` (the Home Assistant card contract) and `LCARdSCard` (core singletons, config processing, templates, entities, actions, rules and cleanup).
> **Source**: `src/base/LCARdSNativeCard.js`, `src/base/LCARdSCard.js`, `src/base/LCARdSActionHandler.js`
> **Rules for card code**: `.claude/rules/cards.md`

---

## Overview

A Home Assistant custom card is a custom element with `setConfig(config)`, a `hass` property and `getCardSize()`. LCARdS splits the base into two layers:

- **`LCARdSNativeCard`** (`src/base/LCARdSNativeCard.js`) extends `LitElement` and implements that contract: a deep-cloned `config`, a `hass` setter that decides whether a re-render is needed, the host size keys (`height`, `width`, `min_*`, `max_*`, `overflow*`, `z_index`), a per-instance GUID, preview-mode detection, font loading, an error state, and a set of protected hooks (`_onConfigSet`, `_onHassChanged`, `_onConnected`, `_onDisconnected`, `_onFirstUpdated`, `_onUpdated`, `_renderCard`, `_getCardSize`, `_getGridOptions`, `_validateConfig`).
- **`LCARdSCard`** (`src/base/LCARdSCard.js`) extends it with the LCARdS feature set: access to the core singletons (`this._singletons`), config processing through `CoreConfigManager`, entity subscriptions, HASS forwarding to the core, templates, theme and colour helpers, actions (a per-card `LCARdSActionHandler`), the rules integration, data source dependencies, auto-sizing, zones, segments, provenance and the cleanup on disconnect. It overrides the native hooks and exposes a second, card-facing set (`_handleFirstUpdate`, `_handleHassUpdate`, `_onConfigUpdated`, `_onRulePatchesChanged`, `_processCustomTemplates`, `_onAlertModeChanged`).

The cards on top of them:

```mermaid
flowchart TD
    Lit["LitElement"] --> Native["LCARdSNativeCard<br/>src/base/LCARdSNativeCard.js"]
    Native --> Card["LCARdSCard<br/>src/base/LCARdSCard.js"]
    Card --> Button["LCARdSButton (lcards-button)"]
    Button --> Elbow["LCARdSElbow (lcards-elbow)"]
    Button --> Slider["LCARdSSlider (lcards-slider)"]
    Card --> Chart["LCARdSChart (lcards-chart)"]
    Card --> Grid["LCARdSDataGrid (lcards-data-grid)"]
    Card --> Menu["LCARdSSelectMenu (lcards-select-menu)"]
    Card --> Astro["LCARdSAstrometricsCard (lcards-astrometrics-card)"]
    Card --> MSD["LCARdSMSDCard (lcards-msd-card)"]
    Lit --> Layout["LCARdSLayoutCard (lcards-layout-card)"]
    Lit --> Alert["LCARdSAlertOverlay (lcards-alert-overlay)"]
```

`lcards-layout-card` and `lcards-alert-overlay` extend `LitElement` directly and use none of the foundation below (see [Layout View and Layout Card](../layout-view.md)). The layout view (`lcards-layout-view`) and the shell strategy are not cards (see [Shell Strategy](../shell-strategy.md)). The MSD card adds its own pipeline on top of `LCARdSCard` (see [MSD Pipeline](../msd/)), and the chart and astrometrics cards have pages of their own ([Charts](../charts.md), [Astrometrics](../astrometrics.md)).

---

## Required static members

```javascript
export class LCARdSMyCard extends LCARdSCard {
    /** CoreConfigManager schema and preset lookup key */
    static CARD_TYPE = 'my-card';

    /** Minimal config for the Home Assistant card picker */
    static getStubConfig() {
        return { type: 'custom:lcards-my-card', entity: 'light.example' };
    }

    /** Editors are lazy chunks: import on demand, keep them out of the main bundle */
    static async getConfigElement() {
        await import('../editor/cards/lcards-my-card-editor.js');
        return document.createElement('lcards-my-card-editor');
    }
}
```

- **`CARD_TYPE`**: `_processConfigAsync()` passes it to `configManager.processConfig(rawConfig, cardType, { hass })`; without it the card falls back to `rawConfig.type` and gets no schema validation or preset merge for its type.
- **`registerSchema()`** (optional static): `src/lcards-main.js` calls it for each card after the core has initialised, to register the card's JSON Schema with `configManager.registerCardSchema()`.
- **Registration**: the card element is defined in `src/lcards-main.js` only, behind a `customElements.get()` guard; the card picker metadata is the `LCARdSCardClasses` array in the same file, pushed once into `window.customCards`. Editors register themselves in their own file. See [Adding new cards](#adding-a-new-card).

---

## Lifecycle

Home Assistant creates a card, configures it, hands it `hass` and then attaches it. `hui-card` normally calls `setConfig()` and sets `hass` before the element is connected, so the first `_onHassChanged()` usually runs before `_onConnected()`, when `this._singletons` is still `null`. The base handles that order (rules and data sources are deferred to `_onConnected()`); card code in `_handleHassUpdate()` must not assume the singletons are there on the first call.

```mermaid
sequenceDiagram
    participant HA as Home Assistant (hui-card)
    participant N as LCARdSNativeCard
    participant C as LCARdSCard
    participant Sub as Card subclass
    HA->>N: constructor (GUID, config {}, _trackedEntities [])
    HA->>C: setConfig(config)
    C->>C: _rawConfig = config
    C->>N: super.setConfig: deep clone, _detectPreviewMode(), _validateConfig()
    C->>C: _rebaseRulePatches()
    N->>C: _onConfigSet(config): host sizes, rules (or flag), templates
    C-->>C: _processConfigAsync(config) (not awaited)
    HA->>N: hass = hass
    N->>C: _onHassChanged(new, old) (async)
    C->>Sub: _handleHassUpdate(new, old)
    HA->>N: connectedCallback()
    N->>C: _onConnected(): theme subscriptions, _initializeSingletons(), rules, data sources
    Note over N: render(): "Loading LCARdS..." until _mountResolved, then _renderCard()
    N->>C: firstUpdated: _onFirstUpdated()
    C->>C: _initialized = true
    C->>Sub: _handleFirstUpdate(changedProps)
    HA->>N: disconnectedCallback()
    N->>N: _cleanup() (font watch)
    N->>C: _onDisconnected(): subscriptions, rules, observers, core unregister
```

### Opening a view: how often a card renders

A view of a hundred cards is a hundred of these lifecycles at once, so each avoidable render is paid a hundred times (2026-12-10, measured on the gallery's Bridge dashboard). There are two paths, and `tests/browser/open-cost.spec.js` counts both:

- **Created** (first visit, or coming from another dashboard): three updates per card. The placeholder; then one full render that `scheduleUpdate()` holds (`_holdFirstRender()`, at most 250 ms) until the merged config is on the card and, for cards without Jinja2, the first template pass has run; then the measured size. Before, a card updated seven times: with the raw config, with the merged one, three more times from font and mount timers, and for the size.
- **Connected again** (Home Assistant keeps a view's cards while you stay in one dashboard and reconnects them on a tab switch): one update, which changes nothing in the drawn SVG. The card keeps its measured size (`_sizeMeasured`) and draws again only if the fresh measurement differs. Before, it forgot the size, drew at the fallback size and then at the size it already had.

What keeps it that way:

- **Config.** `setConfig()` sets `_configMergePending`, resolved as soon as the merged config is on the card (before data sources are created). A render asked for meanwhile waits for it. The MSD opts out (`_rendersWaitForConfig()`): its processing loads packs and it draws its own loading state.
- **Fonts.** One `loadingdone` listener for the page (`src/utils/font-watch.js`, `watchFonts()`): when fonts finish loading the text measurement cache is cleared once and the connected cards render once. `ensureFont()` asks for Antonio once per page. Never read `document.fonts.ready` per card: the read brings the document's style up to date each time.
- **Size.** First measurements run in one shared pass per frame (`scheduleFirstMeasure()` in `LCARdSCard.js`): every waiting card reads its margins, then all write, then all read their size, then all commit. A card that measured in its own animation-frame callback rendered right after it, and the next card's measurement laid the page out again.
- **Hover colours.** `_setupBaseInteractivity()` runs after every render but paints only when the pointer is over the card, when an element still holds a hover or pressed colour from the handlers it replaces (`INTERACTION_PAINTED`), or when the generated `fill` / `stroke` is not a concrete colour (`var()`, `color-mix()`), which it materializes. Otherwise the render already wrote the state colour.

### Hooks on `LCARdSNativeCard`

| Hook | Called from | Base behaviour |
|---|---|---|
| `_onConfigSet(config)` | `setConfig()`, after the clone and validation | Applies `height`, `width`, `min_height`, `min_width`, `max_height`, `max_width`, `overflow`, `overflow_x`, `overflow_y` and `z_index` to the host style (a bare number is px); keeps the layout-card margin correction (`_parentMarginV`) when no height is set |
| `_validateConfig(config)` | `setConfig()` | Throws when `type` is missing. A throw from `setConfig()`'s body is caught and shown as the red "LCARdS Error" box (`_errorState`) instead of breaking the dashboard |
| `_onHassChanged(newHass, oldHass)` | The `hass` setter, when a new HASS object brings the card something (see [HASS flow](#hass-flow)) | No-op |
| `_followedChanged(oldHass, newHass)` | The `hass` setter, for every new HASS object | True when the state object of `config.entity` or of a `_trackedEntities` entry differs. `LCARdSCard` adds subscribed entities and the entities of the places it reads; the button adds its segments' entities. Override with `super` first when a card reads another named entity in `_onHassChanged()` or `_handleHassUpdate()` |
| `_followedIds()` | `_followEntities()` | The same entities as a list, for the SDK subscription. Keep it in step with `_followedChanged()` |
| `_needsEveryHass()` | The `hass` setter | `false`. Return `true` for a card that reads states it cannot name on every HASS, or hands each HASS to cards of its own |
| `_onConnected()` / `_onDisconnected()` | `connectedCallback()` / `disconnectedCallback()` (after `_cleanup()`) | No-op |
| `_onFirstUpdated(changedProps)` | `firstUpdated()`, after `_mountResolved = true` | No-op |
| `_onUpdated(changedProps)` | `updated()`, when `config` or `hass` changed | No-op |
| `_renderCard()` | `render()`, inside `<div class="lcards-card">`, once the mount is resolved and there is no error state | Placeholder text |
| `_getCardSize()` | `getCardSize()` | `1` |
| `_getGridOptions()` | `getGridOptions()` | `{}` |

`render()` also adds an empty `.lcards-size-ref` div after the card: `_setupAutoSizing()` observes it rather than the host, so the SVG's own pixel size never feeds back into the measured size.

Other members: `getCardGuid()`, `isPreviewMode()`, `isMountResolved()`, `getMountElement()` (the shadow root), `_configPx(value)` (a px number from `400`, `"400"` or `"400px"`, `null` for relative units), `_checkForAncestor(tags)` (walks up through shadow roots).

### Hooks on `LCARdSCard`

`LCARdSCard` implements every native hook and gives subclasses these instead. Override them, call `super` where the table says so.

| Hook | When | Notes |
|---|---|---|
| `_handleFirstUpdate(changedProps)` | Once, from `_onFirstUpdated()` after `_initialized = true` | Register for rules, set up actions, `_setupAutoSizing()`. Runs **once per element**: a reconnect does not call it again |
| `_handleHassUpdate(newHass, oldHass)` | At the end of `_onHassChanged()` | Not called for a HASS that brings the card nothing (see [HASS flow](#hass-flow)). It is still called for changes of any followed entity and of anything beside the states, so check the entities you care about |
| `_onConfigUpdated()` | After `_processConfigAsync()` has replaced `this.config` with the merged config | Re-resolve styles and caches from the merged config |
| `_onRulePatchesChanged()` | After `_applyRulePatches()` changed or cleared this card's patches. **No arguments** | `this.config` already carries the patches (or is restored) |
| `_processCustomTemplates()` | From `_processTemplates()`, after the icon is processed | Evaluate the card's own template fields. May return `true` / `false` (whether any result changed; button, elbow, slider) so a hass-driven pass can skip a redundant render; anything else always re-renders |
| `_onAlertModeChanged(mode)` | When an alert mode rewrites the palette | Default: `_reprocessForThemeChange()` and `_refreshBackgroundAnimationColors()`; override for a cheaper repaint |
| `_getAnimationSetup()` | `setupActions()`, rules registration, disconnect | Returns `{ overlayId, elementSelector }`; the default scope id is `lcards-card-{guid}` |
| `_applyRuleResults(results)` | After every rules callback | No-op; the MSD card applies its `base_svg` filters here |
| `_onConnected()` / `_onDisconnected()` | As above | When overriding: call `super._onConnected()` **first**, `super._onDisconnected()` **last** |
| `_renderCard()` | Every render | Shows "Initializing..." until `_initialized`; subclasses must override |

`_onConnected()` is `async` (it awaits `setupHassMonitoring()`), but everything up to and including `_initializeSingletons()` and the rules load runs synchronously, so a subclass that calls `super._onConnected()` without awaiting it can use `this._singletons` on the next line.

---

## Config processing

`setConfig()` must be synchronous for Home Assistant, so `LCARdSCard.setConfig()` does the quick work and starts the rest in the background:

1. `_rawConfig = config` (the untouched, frozen config Home Assistant passed).
2. `super.setConfig(config)`: `this.config` becomes a deep clone, preview mode is detected, `_onConfigSet()` runs with the **raw** config.
3. `_rebaseRulePatches()`: when a rule patch is active, the new config becomes the unpatched base and the patch is applied to it again (see [Applying patches](#applying-patches)).
4. `_configProcessingPromise = _processConfigAsync(config)`, not awaited.

`_onConfigSet()` (LCARdSCard override) stores `_entity` when `hass` is present, sets the card's rules (or flags them for `_onConnected()`, see [Rules](#rules-integration)), registers template data source dependencies when the singletons are ready, and processes templates (`_processTemplates()` before the first update, `_scheduleTemplateUpdate()` after).

`_processConfigAsync(rawConfig)` returns at once when `core.configManager` is not initialised, and `this.config` stays the plain clone. In practice it is ready: `src/lcards-main.js` defines the card elements only after `lcardsCore.initialize()` has resolved. Otherwise it awaits `configManager.processConfig(rawConfig, CARD_TYPE, { hass })`, which merges card defaults, theme defaults, the preset, the component and the user config with provenance (see [Config Manager](../subsystems/config-manager.md)), and then:

- logs validation errors and warnings (it applies the merged config even when validation failed);
- drops the result when a newer run started meanwhile (`_configRunId`; theme override events start new runs);
- sets `this.config = result.mergedConfig`, re-scans `_trackedEntities`, records provenance, calls `_onConfigUpdated()` and `requestUpdate()`;
- creates the card's `data_sources:` (`_processDataSourcesConfig()`, which needs `dataSourceManager`; `_onConnected()` retries when the singletons were not ready).

Subclasses that need the merged config before they continue await `this._configProcessingPromise` (the chart does).

**Theme changes.** `processConfig()` bakes resolved `theme:` values into `this.config`, so a plain re-render would keep stale colours. `_subscribeThemeChanges()` (from `_onFirstUpdated()` and every `_onConnected()`) listens for `lcards:theme-overrides-changed` on `window` and subscribes to `themeManager.subscribeToAlertMode()`; both lead to `_reprocessForThemeChange()`, which re-runs `_processConfigAsync(_rawConfig)`.

---

## HASS flow

```mermaid
flowchart TD
    HA["Home Assistant sets card.hass"] --> Early{"brings the card something?<br/>_needsEveryHass(), anything beside the states,<br/>_followedChanged()"}
    Early -- no --> Keep["keep the object<br/>helperManager.ingestHass(hass)"]
    Early -- yes --> Setter["LCARdSNativeCard hass setter"]
    SDK["frontend SDK: a followed entity changed"] --> Ahead["_onFollowedStates():<br/>no hass with it a moment later:<br/>take the root hass"]
    Ahead --> Early
    Setter --> HM["helperManager.ingestHass(hass)<br/>(not for a synthetic hass)"]
    Setter --> Should["_shouldUpdateOnHassChange()<br/>first hass, config.entity or a _trackedEntities state changed?"]
    Setter --> OnHass["LCARdSCard._onHassChanged()"]
    OnHass --> Ent["_entity = states[config.entity]<br/>light colour CSS variable"]
    OnHass --> Mon["first hass and rulesEngine ready:<br/>await rulesEngine.setupHassMonitoring(hass)"]
    OnHass --> Gate{"synthetic hass?"}
    Gate -- no --> Gate2{"first hass, card entity, tracked<br/>or subscribed entity changed?"}
    Gate2 -- yes --> Ingest["window.lcards.core.ingestHass(hass)<br/>(one _updateHass per microtask)"]
    OnHass --> Tpl["tracked entity changed:<br/>_scheduleTemplateUpdate()"]
    OnHass --> Sub["_handleHassUpdate(new, old)"]
    Should -- yes --> RU["requestUpdate()"]
```

- **A HASS that brings the card nothing is only kept (2026-12-31).** Home Assistant hands every card a HASS for each batch of state changes anywhere in the house. The setter compares the new object with the one it has: when nothing beside `states` differs (`hassDiffersBesideStates()`, `src/utils/hass-snapshot.js`), no followed entity's state object differs (`_followedChanged()`) and the card does not ask for every HASS (`_needsEveryHass()`), it keeps the object, tells the helper manager and returns. Nothing below runs. On a console of 644 cards the cards worked through 18 of 5,796 hand-overs in 30 seconds; before, each one ran `_onHassChanged()` and `_handleHassUpdate()`. A card that takes every HASS today: the slider with a template in a range or marker, the elbow with theme sizes or a card inside it, a button with a reactive background effect, the select menu and keypad, the astrometrics card. The MSD card has its own setter.
- **Entities are also followed through Home Assistant's frontend SDK.** `_followEntities()` keeps one `EntityStatesSubscription` (`@home-assistant/frontend-sdk`) on `_followedIds()`, connected while the card is. Home Assistant calls it when one of those entities changes, before the HASS with the change is handed over (2027.1). Where a HASS with it has arrived a moment later, nothing more happens. Where none has (a card in the alert overlay's portal has no `hui-card`; a later Home Assistant may stop handing one per batch), `_onFollowedStates()` takes the root HASS (`hassWithFixedStates()`), which then goes through the setter like any other. Outside Home Assistant (the docs, the test harness) nothing answers the subscription and the callback never brings states. The SDK version is pinned exactly in `package.json`: before 1.0 a minor version may break its API.
- **Off the page, a card waits.** `_setupAutoSizing()` knows when a card has no box (`_hasNoBox`: in a closed area of a layout, a hidden tab). Such a card keeps the size it had (0 by 0 is never taken) and takes its size in the frame that shows it. For half a second after that (`ON_PAGE_FOLLOW_MS`) it takes each new size at once, not gathered for 150 ms: its cell may still be opening (a track that glides open with a card the glide does not hold, one that spans several tracks), and gathered it stood at the first frame's size, stretched to the growing cell. And when the console key that names its entity changes (`entity_key`), it takes the new entity when it shows (`_entityKeyStale`), not at once. A card with `state_key` never waits: others read what it writes.
- **A container hands its HASS down with `handHassDown()`** (`src/utils/hass-snapshot.js`; the layout card, the astrometrics card's point cards): since Home Assistant 2027.1 each `hui-card` takes a batch of state changes from Home Assistant itself, so a `hui-card` is not handed a HASS that differs from the one it has only in its states. Before, every nested card took each batch once per level of nesting.
- **Re-render gate.** For a HASS that does bring something the setter calls `_onHassChanged()`, and calls `requestUpdate()` only when `_shouldUpdateOnHassChange()` says so: on the first HASS, or when the state object of `config.entity` or of any `_trackedEntities` entry changed (Home Assistant replaces a state object when it changes, so `!==` is enough). An unrelated entity change costs no render.
- **Forwarding to the core** is gated the same way, and an entity the card holds a `subscribeToEntity()` subscription to counts as well (`_subscribedEntityCounts`), so its callback fires even when nothing else tracks it. One forwarded HASS updates every service, and `CoreSystemsManager.updateHass()` diffs every watched entity (read or subscribed; it never enumerates `hass.states`), so changes to entities no card forwarded for are still delivered. The distribution order, the microtask deduplication and the global HASS feed for pages without cards are documented in [HASS distribution](../subsystems/index.md#hass-distribution) and [Systems Manager: HASS Update Flow](../subsystems/systems-manager.md#hass-update-flow).
- **Light colour variable.** `_updateLightColorVariable()` runs on every HASS the card sees (any entity), but writes `--lcards-light-color-<guid>` / `--lcards-light-alpha-<guid>` (on the card's own host element, not the document root) and calls `_onLightColorChanged()` only when the light's colour and brightness differ from what the card holds (`_lightVarsKey`, `'off'` or `'colour|alpha'`; `src/base/LCARdSCard.js:3991-4077`). The button's hook re-resolves its style; colours keyed by `state_attribute` / `ranges_attribute` follow attribute-only changes of the card's own entity through `_handleHassUpdate()` instead, once per update, unless `_styleFollowsAttributes()` returns `false` (the slider, which resolves its own style; `src/cards/lcards-button.js:343`, `src/cards/lcards-slider.js:592`).
- **Synthetic HASS.** A parent card may hand a child a rewritten HASS copy for that child only. `isSyntheticHass()` (`src/utils/synthetic-hass.js`) marks it; such a copy never reaches the core or the helper manager. Nothing marks one today (`markSyntheticHass()` has no caller).
- **Ordering.** `_onHassChanged()` is `async`: on the first HASS it awaits `setupHassMonitoring()` before it forwards and calls `_handleHassUpdate()`.

### `_trackedEntities`

`_updateTrackedEntities()` runs after every merged config and collects:

- `config.entity`;
- `entity` of `on_entity_change` animations;
- `when.entity` of rules, including the direct children of a top-level `all` / `any` (deeper nesting is not scanned; the Rules Engine has its own subscription, so this only affects forwarding and re-render);
- every Jinja2 entity reference found in any config string (`TemplateParser.extractJinja2Entities()`);
- every `map_range.entity` anywhere in the config (how followed settings are resolved and applied: [Following an Entity](../internals/follow-an-entity.md));
- `triggers_update` entries, the escape hatch for JavaScript templates (`[[[...]]]` is never scanned).

Subclasses extend it (`super._updateTrackedEntities()` first): the slider, data grid and astrometrics card add their own. An entity the card only subscribes to (the elbow's segment entities) needs no entry here: `subscribeToEntity()` already makes its changes reach the core, and the callback re-renders.

---

## Entity access

```javascript
// Event-driven: unsubscribed automatically on disconnect
this.subscribeToEntity(entityId, (id, newState, oldState) => {
    this._value = newState?.state;
    this.requestUpdate();
});

// Snapshot (cache first, then hass.states)
const state = this.getEntityState('sensor.temperature');
const own = this.getEntityState(); // config.entity
```

- **`subscribeToEntity(entityId, callback)`** calls `systemsManager.subscribeToEntity(entityId, callback, this._cardGuid)`, counts the entity in `_subscribedEntityCounts` (so a change to it is forwarded to the core, see [HASS flow](#hass-flow)) and keeps a release function in `_entitySubscriptions`. It returns that release: it unsubscribes, removes it from the set and drops the count (the entity still gates forwarding while another subscription or the tracked set holds it); a second call does nothing. Without the singletons (before `_onConnected()`) it warns and returns a no-op. The callback is **not** called on subscribe: it fires when `CoreSystemsManager.updateHass()` sees the entity change (with `oldState` `null` the first time the entity enters the cache, `newState` `null` when the entity is removed). Read the current value with `getEntityState()`.
- **Reconnects.** `_onDisconnected()` drops every subscription, and `_handleFirstUpdate()` never runs again, so a card that subscribes there loses its subscriptions after the first disconnect (Home Assistant disconnects cards on edit mode, view changes and moves). Subscribe from a method you also call in `_onConnected()` when `_initialized` is true, as the elbow does for its segment entities (`_subscribeSegmentEntities()`, `src/cards/lcards-elbow.js`).
- **`this._entity`** is the state object of `config.entity`, refreshed on every HASS (and from `hass` in `_onConfigSet()`). Most cards render from it plus `_trackedEntities`, which already re-render the card.
- **Display helpers**: `_getStateDisplay(entity)`, `_getEntityName(entity)`, `_getAttributeDisplay(key, entity)` and `_getAttributeName(key, entity)` wrap `src/utils/ha-entity-display.js` (see [Home Assistant Entity Display](../internals/ha-entity-display.md)). Never call `hass.format*()` directly.
- **Exception: history.** The chart needs history for a time window, so `src/charts/chart-series-fetcher.js` subscribes to Home Assistant's `history/stream` (and `recorder/statistics_during_period`) on `hass.connection` itself and stops in `_onDisconnected()`. See [Charts](../charts.md).

The systems manager's cache, change detection and subscription semantics are in [Systems Manager](../subsystems/systems-manager.md).

---

## Templates

- **`processTemplate(template, options)`** evaluates one string with all four template types (JavaScript `[[[...]]]`, tokens `{entity.state}`, data sources `{ds:name}`, Jinja2 `{{ ... }}`) through `UnifiedTemplateEvaluator.evaluateAsync()`. Options: `displayFormat` (`friendly`, `raw`, `parts`, `unit`), `field` (provenance path), `entity` (evaluate against another entity, `null` for none) and `extra` (more names for the template).
- **`_processTemplates()`** runs `_processIcon()`, clears the style template cache (`_evaluatedStyleCache`) and calls `_processCustomTemplates()`. **`_scheduleTemplateUpdate(reason)`** batches it into the next animation frame and re-renders afterwards; tracked entity changes, data source updates and config changes call it.
- **Skipped re-render (2026-11-17).** With `reason` `'hass'` (a change of an entity the card uses, other than the first hass, which the hass setter has already rendered), the re-render is skipped when the pass returned `false` (no template result changed) or `true` after the card asked for a render itself once its results were written (the button family's `_onTemplatesChanged()` ends in `requestUpdate()`; counted in `_templateRenderRequests`). Every other reason, a pass that returns nothing, and two passes overlapping (`_templatePassId`) render as before. Buttons and sliders went from three renders per state change to two, an elbow without templates from two to one; the DOM after each change was compared with the old bundle's for every button, elbow and slider fixture. Tests: `tests/browser/render-count.spec.js`.
- **One render per change (2026-12-09).** When a `hass` change schedules a `'hass'` template pass and the config holds no Jinja2 (`_configHasJinja2()`: no `{{` or `{%`), `_onHassChanged()` sets `_renderWaitsForTemplatePass` and Lit's `scheduleUpdate()` (overridden in `LCARdSCard`) waits for the pass (`_templatePassDone`) before rendering. Every `requestUpdate()` in between (the hass setter, the style resolve, the light hook) joins that one update, so the state and its new text render together; the pass then asks for no render of its own while the update is still pending (`isUpdatePending`). The pass runs in the next animation frame, before that frame paints, so nothing shows later than before. A pass still running after 250 ms is not waited for, and the pass renders as usual. Cards with Jinja2 render the state at once, as before (their pass can wait on Home Assistant). Buttons and sliders with token or JavaScript templates went from two renders per change to one. Tests: `tests/browser/render-count.spec.js` (counts, and no render shows a stale value), `tests/browser/update-cost.spec.js`.
- **`_preEvaluateStyleTemplates(obj)`** / **`_resolveTemplateValue(value)`**: evaluate Jinja2 and JavaScript templates in style values ahead of time, so the synchronous SVG builders can read the results.
- **Data sources in templates.** `_registerTemplateDatasourceDependencies()` finds `{ds:...}` references in the config, waits up to 5 s for each source, registers the card as a dependent (`createDataSource()` with the source's own config) and subscribes, so a new value schedules a template update.

Syntax and evaluator internals: [Template System](../subsystems/template-system.md).

---

## Theme, colours and presets

| Member | Purpose |
|---|---|
| `getThemeToken(path, fallback, usedByField)` | `themeManager.getToken(path, fallback)`, recorded in provenance |
| `getStylePreset(type, name)` | `stylePresetManager.getPreset(type, name, themeManager)` |
| `_resolveColorValue(value, fallback)` | A concrete colour (for SVG attributes, Canvas2D, anime.js): `resolveColor(value, { concrete: true, element })` |
| `_resolveEntityStateColor(colorConfig, fallback)` | A state-keyed colour map resolved for the card's entity, kept as CSS (`var()` stays live, so alert modes recolour without a re-render) |
| `_classifyEntityState(entity)` / `_resolveStateValue(options)` | The state key (`active`, `inactive`, `unavailable`, ...) a state-keyed map is read with |

Colour syntax lives only in `src/core/themes/color-syntax.js`; see `.claude/rules/state-color.md` and [Theme System](../subsystems/theme-system.md). Theme tokens are always read through `window.lcards.core.themeManager`, never a module import.

---

## Actions, sounds and services

```javascript
async _handleFirstUpdate() {
    super._handleFirstUpdate();
    // The first render was the loading placeholder: wait for the card's own DOM
    await this.updateComplete;
    const el = this.shadowRoot.querySelector('.interactive');
    if (!el) return;
    this._actionCleanup?.();
    this._actionCleanup = this.setupActions(el, {
        tap_action: this.config.tap_action,
        hold_action: this.config.hold_action,
        double_tap_action: this.config.double_tap_action
    });
}
```

- **Wait for the DOM.** `_handleFirstUpdate()` runs from `firstUpdated()`, whose render was still the "Loading LCARdS..." placeholder: `_mountResolved` turns `true` there and the card's own template renders in the next update. Query `shadowRoot` after `await this.updateComplete` (the button does, in `lcards-button.js`), or the element is `null`.

- **One handler per card.** The constructor creates `this._actionHandler = new LCARdSActionHandler()`; there is no shared core action handler. `setupActions(element, actions, options)` adds the card's `animations`, `getAnimationSetup`, `shadowRoot`, the entity (`options.entity` first, then `config.entity`), `getHass` and the card-level sound overrides (`_cardSoundOverride()`, from `config.sounds`), and calls `this._actionHandler.setupActions(element, actions, this.hass, options)`. It also registers the card's animation scope with the [Animation Manager](../subsystems/animation-manager.md), so rules can animate the card even when it has no `animations:`.
- **Cleanup.** `setupActions()` returns a function that removes the listeners. The base class does not keep or call it: the listeners live on the card's own shadow DOM elements. A card that rebuilds the element or rebinds (the button does on config changes) calls the previous cleanup first.
- **`_playSound(eventType)`** plays a sound for direct call sites (slider drags, toggles), honouring `config.sounds`.
- **`callService(domain, service, data)`** wraps `hass.callService()` with logging and error handling. Use it instead of `this.hass.callService()`.

Gestures, dispatch and the supported actions: [Action Handler](../subsystems/action-handler.md).

---

## Rules integration

Rules are page-wide: every card's `rules:` go into the one shared [Rules Engine](../subsystems/rules-engine.md), and any rule can patch any registered card. A card takes part in two separate ways: it **owns** the rules in its config, and it **registers** itself as a target.

### Owning rules

- `_onConfigSet()` calls `_loadRulesFromConfig(config.rules)` on every config change when the singletons are ready, and with `[]` when a card that had rules has none left. Before `_onConnected()` it sets `_hasRulesToLoad` instead, and `_onConnected()` loads them.
- `_loadRulesFromConfig()` calls `rulesEngine.setCardRules(this._cardGuid, rules, { sourceCardId, sourceCardType })`: the card **instance** owns its rules, so a config change replaces them and an empty list removes them. `_ownsRules` records whether it holds any.
- On disconnect, `_scheduleRulesRelease()` removes them with `removeCardRules(this._cardGuid)` after `RULES_RELEASE_MS` (3000 ms, exported from `LCARdSCard.js`) if the card is still disconnected. `_onConnected()` and a later `_loadRulesFromConfig()` cancel the timer (`_cancelRulesRelease()`), so a card that Home Assistant moves or re-attaches keeps its rules; a released card sets them again on its next connect.
- The card also calls `rulesEngine.setupHassMonitoring(hass)` on its first HASS, and again in `_onConnected()` right after loading rules when HASS is already there, so the engine's `state_changed` subscription is made once rule entities are known.

### Being a target

```javascript
_handleFirstUpdate() {
    super._handleFirstUpdate();
    this._registerOverlayForRules(this.config.id || `my-card-${this._cardGuid}`, 'my-card', this.config.tags || []);
}

_onRulePatchesChanged() {
    this._resolveStyle(); // this.config now carries the patches; must end in requestUpdate()
}
```

`_registerOverlayForRules(overlayId, type, tags = [])` takes **positional** arguments. It:

1. remembers them in `_rulesRegistration`, so `_onConnected()` registers again after a reconnect (the disconnect unregistered the card, and `_handleFirstUpdate()` will not run again);
2. returns when the singletons are missing or the card is already registered (`_overlayRegistered`): one registration per card;
3. registers the overlay with `systemsManager.registerOverlay(overlayId, { id, type, tags, sourceCardId, animationScope })`, where `animationScope` is `_getAnimationSetup().overlayId`, so a rule animation aimed at the card's `id` reaches the card's animation scope;
4. registers one callback with `rulesEngine.setReEvaluationCallback()`. The callback awaits `evaluateDirty({ entity, getEntity })`, then calls `_applyRulePatches(results.overlayPatches)` and `_applyRuleResults(results)`;
5. with HASS present, calls `markAllDirty()` and runs the callback once, so a rule that already matches applies on load.

Rule YAML targets the id, a tag, the type or a pattern under `apply.overlays`:

```yaml
type: custom:lcards-button
id: bedroom_light
preset: lozenge
entity: light.bedroom
tags:
  - bedroom
rules:
  - id: bedroom_light_on
    when:
      entity: light.bedroom
      state: "on"
    apply:
      overlays:
        tag:bedroom:
          style:
            card:
              color:
                background: var(--lcars-green)
```

### Applying patches

`_applyRulePatches(overlayPatches)` (base behaviour; the MSD card overrides it for all its overlays):

```mermaid
flowchart TD
    A["_applyRulePatches(overlayPatches)"] --> B{"_overlayId set?"}
    B -- no --> Z["return"]
    B -- yes --> C["keep patches with id === _overlayId"]
    C --> D{"any?"}
    D -- "no, and patches were applied before" --> E["_lastRulePatches = null<br/>this.config = copy of _baseConfig<br/>_baseConfig = null"]
    E --> H["_onRulePatchesChanged()<br/>requestUpdate()"]
    D -- "no, none before" --> Z
    D -- yes --> F["deep-merge from the end<br/>(highest priority applied last)"]
    F --> G{"same JSON as _lastRulePatches?"}
    G -- yes --> Z
    G -- no --> I["first patch: _baseConfig = copy of this.config<br/>_lastRulePatches = merged<br/>provenance: trackRulePatch() per field"]
    I --> J["this.config = deepMerge(copy of _baseConfig, merged)"]
    J --> H
```

- A patch can change any config key (`style`, `text`, `icon`, ...), not only `style`, because it is merged onto the whole config. Every cycle starts from the `_baseConfig` snapshot, so patches never accumulate.
- When no rule patches the card any more, `this.config` is restored from the snapshot.
- **A new config keeps the patch.** Whenever `this.config` is replaced while a patch is active (`setConfig()`, and `_processConfigAsync()` committing its merged config: a theme override change, an alert mode re-process), `_rebaseRulePatches()` takes the new config as `_baseConfig`, merges the active patch onto a copy and calls `_onRulePatchesChanged()`. Without it the next rules callback would see the same patch, return early, and the rule styling would be gone until the patch changed.
- `_getMergedStyleWithRules(style)` deep-merges the patch's **`style`** (`_lastRulePatches.style`) onto `style` and returns it (unchanged when there is no patch). The button, slider, chart and data grid call it as the last step of style resolution, so a rule also wins over defaults the card added after reading `this.config.style` (theme tokens, state opacity). Other patched keys (`text`, `icon`, ...) are read from `this.config`. The select menu merges `this._lastRulePatches?.style` itself.
- `_unregisterOverlayFromRules()` (from `_onDisconnected()`) removes the callback and unregisters the overlay; when a patch is applied it restores `this.config` from `_baseConfig` first and calls `_onRulePatchesChanged()`. A reconnect registers again and snapshots that unpatched config, so a patch never sticks after the rule stops matching.
- **Removed rules.** Removing a card's rules from the shared engine (`setCardRules()`, also on a config edit that takes a rule out) runs the rules callbacks even when no rule is left dirty, so cards the rule patched restore their config.

**Rendering rules for patched styles**: write patched values as inline styles or attributes, not into a static `<style>` block, and never use `!important` in static CSS for properties a rule may patch.

---

## UIX theme styles

UIX (the card-mod successor every HA-LCARS installation runs) puts a `<uix-node>` with a `<style>` into each card's shadow root and fills it with the theme's card styles: `card-mod-card-yaml` in HA-LCARS, about 36 KB of CSS per card once its templates are rendered, written for stock `ha-card` cards. LCARdS cards draw themselves and use none of it; they read the theme's CSS variables from the page. A view of 106 cards carried 3.8 MB of it.

- **The opt-out.** UIX picks the theme whose styles apply from a CSS variable it reads on the card's own element: `--uix-theme`, else `--card-mod-theme` (the one HA-LCARS sets). Leaf cards (button, elbow, slider, chart, data grid, select menu, astrometrics) and the layout card set `--uix-theme` on their host to a name that is no theme (`uixThemeOptOut` in `src/utils/uix-theme.js`), so UIX applies no theme styles to them. Nothing in UIX or the theme changes.
- **A card's own `uix:` block still applies** (a `card_mod:` block too): only the theme's styles go.
- **Cards that hold other people's cards.** Custom properties inherit. The layout view and the MSD do not opt out. The elbow and the layout card do, so they give the cards they hold the outer value back before attaching them (`restoreUixTheme()`, on the symbiont's container and on the layout grid): an embedded stock card keeps its HA-LCARS styling. A new card that can hold another card must do the same.
- **A theme that styles LCARdS cards through its card YAML** sets `lcards-uix-theme` to its UIX theme name; the cards follow it again (`--uix-theme: var(--lcards-uix-theme, ...)`).
- **Guard.** `tests/ha/ha.spec.js` ("UIX theme styles") checks on the real Home Assistant that LCARdS cards (the layout card too) carry no theme CSS, that stock cards on the view, in an elbow and in a layout card carry the same amount, and that a card's own `uix:` style applies. It leans on UIX reading the variable from the card's element (`uix-theme` is the documented theme variable; an unknown name yielding no styles is not documented), so a UIX change shows there.

## Sizing

- **Card size.** Override `_getCardSize()` when the card is taller than one row, e.g. `return Math.ceil((this._configPx(this.config?.height) || 200) / 50);` (the chart and MSD do this).
- **Host size keys.** `height`, `width`, `min_*`, `max_*`, `overflow*` and `z_index` are applied to the host by `LCARdSNativeCard._onConfigSet()`; an explicit `height` / `width` sets the matching `min-*` to `0px`.
- **`_setupAutoSizing(onResize)`** (call from `_handleFirstUpdate()`): a `ResizeObserver` on `.lcards-size-ref` stores `this._containerSize = { width, height }` and calls `onResize(width, height)` (default: `requestUpdate()`). The first measurement waits two animation frames (parents such as the layout card inject margins in their own first update) and runs in a pass shared by every waiting card; later ones are debounced (150 ms) with a 2 px hysteresis. A size measured before a disconnect is kept and replaced only when the fresh measurement differs. It also detects a parent `card_margin` and sets `calc(100% - Npx)` on the host (`_parentMarginV`). Inside an MSD `foreignObject` it locks `_containerSize` to the design size instead. `_onConnected()` re-creates the observer after a reconnect.
- Sizing inside nested grids (`hui-card`, layout card and view tracks) follows the rules in `.claude/rules/cards.md` ("Sizing in Nested Grids").

---

## Preview mode

`this._isPreviewMode` is set by `_detectPreviewMode()`: `true` when `hui-card` set `.preview` or `.editMode` on the card, the dashboard is in edit mode, the card is inside `hui-card-picker` or `hui-dialog-edit-card`, or the URL contains `edit=1`. It runs in `setConfig()` and again in `LCARdSNativeCard.connectedCallback()` on every connect; when the result changed, the card re-renders.

`hui-card` calls `setConfig()` (inside `tryCreateCardElement()`) before it sets `preview` on the card and before it attaches it (`src/panels/lovelace/cards/hui-card.ts` in the Home Assistant frontend), so on a card's **first** config the detection in `setConfig()` finds no parent and no `preview` property and returns `false`; the check on connect sees both. Subclasses that override `_detectPreviewMode()` (the MSD's tiers) get the same second check. Because `hui-view` sets `preview` on every card while the dashboard is in edit mode, `true` also means "dashboard edit mode": the select menu shows its picker placeholder only for `_checkForAncestor(['hui-card-picker'])` (`_isInCardPicker`), not for every preview.

Use it for work that is decided again later (the background renderer skips its off-screen `IntersectionObserver` in previews). Do not skip one-time setup in `_handleFirstUpdate()` on it: that hook runs once per element, and a dashboard card leaves edit mode without being created again. To skip setup only in the card picker, which a card never leaves:

```javascript
_handleFirstUpdate() {
    super._handleFirstUpdate();
    if (this._checkForAncestor(['hui-card-picker'])) return;
    this._startExpensiveSetup();
}
```

The MSD card overrides `_detectPreviewMode()` and returns `'picker'` / `'editor'` instead of `true`; only `lcards-msd.js` relies on that form.

---

## Render path: `morphMarkup()`

**The button family (button, elbow, select menu options, buttons inside an MSD) and the slider render their generated SVG string through `morphMarkup()` (`src/utils/morph-markup.js`), which keeps the SVG's nodes across renders.** The slider's value tween writes absolute values on the live nodes every frame, the same ones its render writes, so a render mid-glide and the next frame agree.

- Each render parses the new string into an inert template and compares it with the previous string's tree, not with the live DOM. Only attributes and texts whose generated value changed are written, so values other code set at run time (anime.js, the hover handler, a texture canvas in its host) stay until the generated value itself changes, as with a Lit binding.
- Where the structure differs (another element, another number of children, another `id` or `data-overlay-id`, `data-field-id`, `data-segment-id`), that subtree is replaced and `onReplace` tells the card to attach its handlers again (`_markupNodesReplaced` in `LCARdSButton.updated()`).
- `resetAttributes: ['fill', 'stroke']` puts the hover and pressed handler's colours back to their generated values on each changed render, as replacing the nodes did; `_setupBaseInteractivity()` writes them again after the render.
- The input follows the `unsafeHTML()` contract: generated markup only, user text escaped, user SVG sanitized (`.claude/rules/security.md`).
- Off switch for comparing both paths on a device: [Debug API: Render path](../../development/debug-api.md#render-path-off-switch).

---

## Zones and segments

- **Zones** are named rectangles text fields are placed in (`zone: <name>`). Cards override `_calculateZones(width, height)` and call `_rebuildZones(width, height)` at the top of each render, which recalculates and merges user zones (`_mergeUserZones()`). `_generateZoneTextMarkup()`, `_generateZoneDebugMarkup()` and `_injectTextFieldsToElement()` are defined on `LCARdSButton` (so the button, elbow and slider have them), not on `LCARdSCard`.
- **Segments**: `_extractSegmentIds()`, `_processSegmentConfig()`, `_setupSegmentInteractivity()` and `_attachSegmentActions()` give each SVG element with an id its own style and actions (button component mode).

See `.claude/rules/cards.md` ("Zone System") for the rules.

---

## Cleanup on disconnect

`LCARdSNativeCard.disconnectedCallback()` calls `_cleanup()` (stops the card's font watch), then `_onDisconnected()`. `LCARdSCard._onDisconnected()` then:

- removes the card from `LCARdSCard.findByConfig()`'s set of connected cards;
- unsubscribes data source subscriptions and removes the card from each data source it registered with (`removeCardFromSource()`);
- unsubscribes every `subscribeToEntity()` subscription;
- unregisters from rules (`_unregisterOverlayFromRules()`) and schedules the release of its own rules (`_scheduleRulesRelease()`);
- removes the light colour CSS variable and clears `_lightVarsKey`, so a reconnect writes it again;
- disconnects the `ResizeObserver` and the window resize fallback;
- drops the theme override listener and the alert-mode subscription;
- calls `core.unregisterCard(this._cardGuid)` (which also unregisters it from the systems manager);
- destroys the default animation scope (`animationManager.destroyOverlayScope(_getAnimationSetup().overlayId)`); cards with more scopes (button, slider, MSD) destroy their own.

Cards override `_onDisconnected()` only for their own resources (timers, `AbortController`s, third-party instances, the chart's series fetcher) and call `super._onDisconnected()` last. They must not repeat the calls above.

Everything set up in `_handleFirstUpdate()` that the list removes must be set up again in `_onConnected()` when `_initialized` is true. The base already does this for rules registration, auto-sizing, theme subscriptions, data sources and singletons; card-level entity subscriptions are the card's job (see [Entity access](#entity-access)).

---

## Adding a new card

1. Create `src/cards/lcards-mycard.js` extending `LCARdSCard`, with `static CARD_TYPE`, `static getStubConfig()` and a lazy `static getConfigElement()`.
2. Create the editor at `src/editor/cards/lcards-mycard-editor.js` extending `LCARdSBaseEditor`; it registers its own element behind a `customElements.get()` guard.
3. Register the card element in `src/lcards-main.js` with the guard, add `{ type, name, description, ... }` to `LCARdSCardClasses` there, and call your `registerSchema()` with the others.
4. Add the schema to `scripts/lib/card-schemas.js` (doc validation, description check, published schema); every property needs a `description`.
5. Override `_getCardSize()` when the card has a pixel height.
6. Run `npm run build` and test in Home Assistant.

---

## Debugging

```javascript
window.lcards.setGlobalLogLevel('debug');      // every [LCARdSCard] / [RulesEngine] log line
window.lcards.core.systemsManager.getEntityState('light.bedroom');
window.lcards.core.rulesManager.rules;         // every loaded rule, with _sourceCardId
```

- A card's merged config and where each value came from: `card.getProvenance()`, `card.debugProvenance()`, `card.printConfigTree()` (see [Config Manager](../subsystems/config-manager.md)).
- The rules a card currently receives: `card._lastRulePatches`; its registration: `card._overlayId`, `card._rulesRegistration`.
- Rule evaluation traces and the console API are in [Rules Engine: Console access](../subsystems/rules-engine.md#console-access).

---

## API reference

### `LCARdSCard` state

| Property | Type | Description |
|---|---|---|
| `config` | Object | The working config: the deep clone from `setConfig()`, replaced by the merged config, then patched by rules |
| `_rawConfig` | Object | The config Home Assistant passed (frozen) |
| `_entity` | Object \| null | State object of `config.entity` |
| `_singletons` | Object \| null | `{ systemsManager, themeManager, rulesEngine, animationManager, dataSourceManager, validationService, stylePresetManager }`, set in `_onConnected()` (`_initializeSingletons()`). `rulesEngine` is `core.rulesManager` |
| `_initialized` | boolean | `true` from the first update on |
| `_trackedEntities` | `string[]` | Entities that re-render the card and forward HASS to the core |
| `_entitySubscriptions` | `Set<Function>` | Unsubscribe functions of `subscribeToEntity()` |
| `_actionHandler` | `LCARdSActionHandler` | This card's action handler |
| `_overlayId`, `_overlayTags` | string, `string[]` | The rules registration of this card |
| `_overlayRegistered` | boolean | Registered as a rules target |
| `_rulesRegistration` | Object \| null | The last `_registerOverlayForRules()` arguments, for reconnects |
| `_ownsRules`, `_hasRulesToLoad` | boolean | This card's rules are in the engine / are waiting for `_onConnected()` |
| `_lastRulePatches` | Object \| null | The merged rule patch currently applied |
| `_baseConfig` | Object \| null | `config` without the active patch (taken on the first patch, renewed when the config is replaced), restored when patches clear or the card disconnects |
| `_containerSize` | `{ width, height }` | Last measured size (with `_setupAutoSizing()`) |
| `_configProcessingPromise` | Promise | The running `_processConfigAsync()` |

### `LCARdSCard` methods

| Method | Returns | Description |
|---|---|---|
| `getEntityState(entityId?)` | Object \| null | Cached state (systems manager), else `hass.states`; defaults to `config.entity` |
| `subscribeToEntity(entityId, callback)` | Function | Subscribe; auto-unsubscribed on disconnect |
| `callService(domain, service, data?)` | Promise | Service call with logging |
| `setupActions(element, actions, options?)` | Function | Tap, hold, double-tap, hover; returns the cleanup |
| `processTemplate(template, options?)` | `Promise<string>` | Evaluate all four template types |
| `getThemeToken(path, fallback?, usedByField?)` | any | Theme token, recorded in provenance |
| `getStylePreset(type, name)` | Object \| null | A style preset |
| `_registerOverlayForRules(overlayId, type, tags?)` | void | Register as a rules target (once per card) |
| `_getMergedStyleWithRules(style)` | Object | `style` deep-merged with the current rule patch's `style` (see [Applying patches](#applying-patches)) |
| `_rebaseRulePatches()` | void | After `this.config` was replaced: new base snapshot, active patch applied again |
| `_applyRulePatches(overlayPatches)` | void | Apply this card's patches to `config` (see above) |
| `_setupAutoSizing(onResize?)` | void | Container size tracking |
| `_rebuildZones(width, height)` | void | Recalculate zones before rendering |
| `getProvenance(path?)`, `debugProvenance()`, `printConfigTree()` | various | Provenance inspection |
| `static findByConfig(config)` | LCARdSCard \| null | The connected card rendered from this config (the editor preview when there are two) |

---

## See also

- [Core Subsystems](../subsystems/) (initialization order, HASS distribution)
- [Systems Manager](../subsystems/systems-manager.md)
- [Rules Engine](../subsystems/rules-engine.md)
- [Action Handler](../subsystems/action-handler.md)
- [Animation Manager](../subsystems/animation-manager.md)
- [Config Manager](../subsystems/config-manager.md)
- [Template System](../subsystems/template-system.md)
- [Theme System](../subsystems/theme-system.md)
