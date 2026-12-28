---
paths:
  - "src/panels/**"
  - "src/views/**"
  - "src/strategies/**"
---

# Panels, Views and Strategies Rules

The config panel (`src/panels/`), the layout view (`src/views/`) and the dashboard and section strategies (`src/strategies/`).

- All three register from `src/lcards-main.js`, so whatever they import statically lands in the main chunk. Keep heavy code behind `import()`: the main chunk ceiling is the "size budget" test in `tests/browser/bundle.spec.js`.

## Config panel

- The integration registers the panel as `lcards-config-panel` (`async_register_built_in_panel` in `custom_components/lcards/__init__.py`).
- `src/panels/lcards-config-panel-shell.js` is that element, in the main chunk. On connect it imports `./lcards-config-panel.js` and forwards `hass`, `narrow`, `panel`, `route` to `lcards-config-panel-impl`.
- Never import `lcards-config-panel.js` or a tab from main-chunk code; the tabs, editors and CodeMirror stay in the panel chunk.
- Tabs live in `src/panels/components/`, self-register with the `customElements.get` guard and are imported by `lcards-config-panel.js`.
- A tab's position is its `ha-tab-group-tab` `value`; `PANEL_TAB_DOCS` in `src/utils/docs-url.js` maps that index to its docs page. Adding or reordering a tab updates both, and the page under `doc/configuration/`.
- `tests/editor/editor-guards.test.js` scans `src/panels/`: no native dialogs, raw `<select>` or code `<textarea>`; no raw `<button>` or hand-built label divs in tabs; the panel host sets `var(--ha-font-family-body)`.

## Dialogs

- An imperatively created dialog or picker mounts with `mountDialogNearHomeAssistant(dialogEl, startEl)` (`src/utils/lcards-shared-helpers.js`), never `document.body`: HA's pickers read Lit contexts provided inside `<home-assistant>`.
- Imperative `closed` listeners go through `onDialogClosed()` from the same file (guard test in `editor-guards.test.js`).
- `src/views/layout-edit-dialogs.js` holds the shared `showConfirmDeleteDialog`, `showInfoDialog` and `showPromptDialog`; editors across `src/editor/` use them too, so keep their signatures stable.

## Layout view

- `lcards-layout-view` is defined in `src/lcards-main.js` from `src/views/index.js`; `src/patches/hui-view-editor-patch.js` adds it to HA's View-type dropdown.
- The grid edit overlay (`lcards-grid-edit-overlay.js`) is lazy: `lcards-layout-view.js` imports it on entering edit mode and it defines itself. Never import it statically.
- `layout-grid-utils.js` holds the track and area helpers (`tests/layout/layout-grid-utils.test.js`); the Layout Studio dialog (`src/editor/dialogs/lcards-layout-studio-dialog.js`) shares it, `layout-render.js` and `layout-edit-chrome.js`.
- The view's schema is `layoutViewSchema` in `src/cards/schemas/layout-card-schema.js`, registered in `scripts/lib/card-schemas.js`.
- Tests: `tests/layout/*.test.js` (node), `tests/browser/layout-edit.spec.js`, `layout-view-cards.spec.js`, `layout-view-scroll.spec.js`, `layout-collapse.spec.js`; Layer C `tests/ha/layout-height.spec.js`, `collapse.spec.js`.
- Docs: `doc/architecture/layout-view.md`.

## Layout starters

- `src/core/layout-starters/` holds layout starters: pure builders (`build(params, { catalogue })` returning `{ view, card, console, declaration }`) that emit a layout of ordinary cards. Nothing in a result refers back to its starter; every card id is prefixed with the console id. Two kinds (`LAYOUT_STARTER_KINDS`): `view` (a frame: bars and elbows placed, content areas empty) and `console` (a whole working screen).
- A console starter's controls and displays meet on console keys, and the same defaults go into its declaration and into every binding (`tests/docs/layout-starters.test.js` checks both, and that each arrangement is clean in the config checker).
- Users meet starters only in the Layout Studio's Starters tab (`src/editor/dialogs/layout-studio/starters-tab.js`), as in the Astrometrics Studio: a gallery of tiles with pictures by kind, an open starter with its questions (`params`, as Home Assistant selectors; `defaults({ hass, catalogue })` fills answers from the installation), its YAML, Try in the preview, Keep or Discard, and Use. Never a separate popup. The gallery's look is `starter-gallery-styles.js`, shared by both Studios. A blank layout opens on Starters.
- A layout view's edit bar has the Studio button (`renderStudioButton()` in `layout-edit-chrome.js`; "Start from a starter" while the view has no cards): `_openStudio()` imports the Studio chunk and opens it with `target: 'view'` on the view's config; the view saves only a `config-changed` with `saved: true` (Cancel sends the initial config without it). The Studio's own overlay does not set `showStudio`.
- The Studio's `target` is `card` or `view`; `applyLayoutStarter()` puts the starter's grid and cards in place of the current ones and keeps everything else. A console's declaration is sent (`lcards/console/declare`, administrators) when the Studio is saved, never on Use or Keep.
- The frame starters (`frames.js`) are generated: `node scripts/make-layout-frames.mjs` writes `frames-data.js` from the dashboard gallery screens (`doc/gallery/dashboards/`), keeping bars, elbows and block columns and turning each content card into a named area (`FRAMES` in the script names them). Never edit `frames-data.js`; after a gallery screen changes run the script and `npm run layout:pictures` (the node test runs `--check`).
- Every starter has a picture: `npm run layout:pictures` renders `src/assets/images/layout-studio/starter-<id>.webp` (the node test fails on a missing or stray one). Layer C: `tests/ha/layout-starter.spec.js` (Home Assistant's real card dialog).
- `demo/views/weather-console.yaml` is generated by `scripts/make-weather-console-demo.mjs`: run it after changing the weather console starter (`--check` for staleness). It also writes `demo/consoles/weather_console.yaml`, the console's declaration, which `npm run demo:push` sends (`lcards/console/declare`): the demo is not saved through the Studio, and without a declaration a fresh display has no defaults.

## Strategies

- Home Assistant waits at most 5 s for a strategy element, so every strategy element is defined at module top level in `src/lcards-main.js` (`ll-strategy-dashboard-<type>`, `ll-strategy-section-<type>`), never inside async init.
- `lcars-shell`: `LCARdSShellDashboardStrategy` and its editor `lcards-shell-strategy-editor` in `lcards-shell-strategy.js` (main chunk). Only it is pushed to `window.customStrategies` for the New Dashboard picker.
- `lcars-shell-picard`: a small class in `strategy-registration.js` whose `generate()` imports `lcards-shell-picard-strategy.js`. It is left out of the picker on purpose (the user's decision, 2026-11-20).
- Section strategies: `registerLcarsSections()` defines one element per key of `LCARS_SECTION_CATALOG` (`strategy-catalog.js`: `lcars-readings`, `lcars-gauges`, `lcars-controls`) and lists each in `window.customStrategies`.
- Their `getConfigElement()`, `getStubConfig()` and `generate()` import `lcards-section-strategies.js` on first use; its `defineSectionEditor()` defines `lcards-section-strategy-editor`. Keep the main-chunk classes this thin.
- A new section kind goes in `LCARS_SECTION_CATALOG` and in `LCARS_SECTION_KINDS` (`src/cards/schemas/section-strategy-schema.js`, which `scripts/lib/card-schemas.js` reads).
- Targets resolve with `resolveTarget(hass, target)` from `src/utils/ha-targets.js` (`tests/core/ha-targets.test.js`); section strategies declare `registryDependencies` for entities, devices, areas, floors, labels.
- Strategy editors dispatch `new CustomEvent('config-changed', { detail: { config }, bubbles: true, composed: true })` themselves; no `custom-card-helpers` here (see `.claude/rules/editor.md`, "Firing HA Events").
- Generated config must pass the config checker: `tests/docs/shell-strategy-output.test.js`, `shell-picard-output.test.js`, `section-strategies.test.js`. Layer C: `tests/ha/shell.spec.js`, `shell-rooms.spec.js`, `sections.spec.js`.
- Docs: `doc/getting-started/dashboard-strategies.md`, `doc/getting-started/section-strategies.md`, `doc/architecture/shell-strategy.md`; the UI links them via `DOCS.dashboardStrategies` / `DOCS.sectionStrategies` in `src/utils/docs-url.js`.
