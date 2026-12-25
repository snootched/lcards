---
paths:
  - "src/editor/**"
---

# LCARdS Editor Development Rules

These rules apply to all files under `src/editor/` and supersede conflicting generic guidance. The explanations behind them are in `doc/development/building-an-editor.md`.

When an `ha-frontend-*` skill from the HA frontend checkout loads (dialogs, `ha-button`, styling, UI strings), also load the `lcards-ha-frontend` project skill: it maps HA-internal patterns (`DialogMixin`, `fireEvent`, `consume`, localization) to their LCARdS equivalents.

---

## Base Class

Card editors extend `LCARdSBaseEditor` (`src/editor/base/LCARdSBaseEditor.js`), never `LitElement`. Studios in `src/editor/dialogs/` and shared components are plain LitElements.

```javascript
export class MyCardEditor extends LCARdSBaseEditor {
  constructor() { super(); this.cardType = 'my-card'; } // the name the card passes to registerCardSchema
  _getTabDefinitions() {
    return [
      { label: 'Config', content: () => this._renderConfig() },
      ...this._getUtilityTabs(), // Main Engineering + YAML, always last
    ];
  }
}
```

- Prefer `_buildConfigTab({ modeSections })` for a config tab (the button and slider editors' `_getConfigTabConfig()`); don't hand-roll field lists.
- Walk-through (path setters, merge rules, sub-editors, lazy loading, studios, tests): `doc/development/building-an-editor.md`.

---

## Field Rendering: `FormField.renderField()`

- Render every config field with `LCARdSFormFieldHelper.renderField(editor, path, options?)` (`src/editor/components/shared/lcards-form-field.js`). No raw `<input>`, `<select>`, `<textarea>` or bare `ha-selector` for config fields.
- There is no `type` option. The selector comes from the schema via `editor._getSchemaForPath(path)` plus `x-ui-hints.selector` on that schema node.
- `options` keys: `label`, `helper`, `value`, `selectorOverride`, `disabled`, `required`; nothing else.
- To make a field a slider, dropdown or picker by default, declare `x-ui-hints.selector` in the card schema (`src/cards/schemas/`), not at the call site. Use `selectorOverride` only for run-time options.

```javascript
FormField.renderField(this, 'entity', { label: 'Primary entity', helper: 'Select the entity to control', required: true })
```

## Fields That Apply Only Sometimes

- A field the runtime ignores under another setting is hidden by `x-ui-hints.when` (`src/editor/utils/applies-when.js`; in a schema `scoped(when, schema)` from `src/cards/schemas/scoped.js`). Never a hand-written ternary for it, never a JavaScript string.
- Conditions: `{ key, equals }`, `{ key, in: [...] }`, `{ key, not_in: [...] }`, `{ key, set: true|false }`, a list (all), `{ any: [...] }`. Keys are read next to the field, `../key` from the parent object, `/key` from the config root; unset reads the key's schema default.
- Hidden even when the field has a value (the YAML keeps it).
- FormField, the base editor's tab items, the background effect fields (`fieldApplies()`), screen effect params (`visibleParamSpecs()`) and the Astrometrics form honour it; a card editor uses `this._pathApplies(path)` for colour sections and whole sections; a hand-written field calls `whenHolds()`. Guard: `tests/editor/schema-when-guard.test.js`. Details: `doc/development/building-an-editor.md#fields-that-apply-only-sometimes`.

## Fields That Follow an Entity

- Settings that never follow (structure, timing, formatting) are listed once, in `src/core/bindings/dynamic-skip.js`, for the runtime and the schemas.
- A number setting the card schema widens with `withDynamicValues()` gets a link button from `FormField.renderField()` and, while its value is `{ map_range }`, a panel instead of the field (`src/editor/components/shared/follow-entity-field.js`). Nothing to do per field.
- The panel edits the keys of the `map_range` it finds and keeps the rest (`entity_id`, unknown keys): never rewrite a binding into another shape.
- Colour sections (`lcards-color-section-v2`) have the link button on each state. A state that follows stays a row of the list like the others (unlink where the link button was, then Delete, then the chevron; the subtitle names the entity) and shows the follow fields when opened (`renderFollowPanel(..., bare)`); a whole colour that follows shows the panel.
- The border editor (width, radius) and the padding editor have the button and the panel too. A sub-editor that shows either calls `watchEditorConfig(this)` (and `unwatchEditorConfig` on disconnect): the card editor does not re-render a child whose properties stayed the same.
- An editor that keeps its own config (the background and animation editors) uses `renderFollowFor(id, label, value, target, field)` with a `write`/`unlink` target; one that renders through FormField gives the target from `_followFor(path)`. An animation's `map_range` needs an entity (`entityRequired`).
- A number setting written as a JavaScript template (`[[[ ]]]`, lifted by the card like `map_range`) shows `renderTemplatePanel`: its code and a button back to a number.
- A number or on/off setting that takes a template (`takesTemplate()`, the runtime's own test) has the Entity or Template choice at the top of both panels. The panel holds the mode and the other mode's last value while the editor is open (`modes` in `follow-entity-field.js`): an empty code box writes the plain value, a half-typed one keeps the last complete template, and both keep the panel. So a caller asks `showsTemplate(editor, path, value)`, never `isJsTemplate(value)`, to decide on the template panel. Colours have no choice (colour templates are not dynamic values).
- Home Assistant's code editor closes brackets as you type, so a typed template is complete nearly all the time; a spec that fires `value-changed` with half a template tests a state a user reaches only by deleting.
- An on/off setting the schema widens (`followsWhen()` in `src/core/bindings/dynamic-skip.js`: the switches that change what a card shows) gets the same button; linked, it shows `renderWhenPanel` (entity, attribute, a comparison and its value), and a template on it shows `renderTemplatePanel`.
- A hand-written field (not through FormField) of a setting that can follow is wrapped in `renderFollowable(editor, path, label, field, shown)`: the button, and the panel while it follows. A field whose caller passes the value shown while unset (`value:`) still gets the button from FormField.
- Unlink puts back the value the setting had before it was linked in this editor (kept while the editor is open); a setting that came linked is taken out. A colour state goes back to the first colour of its range, so it does not vanish from the list.
- The Segments tab (`lcards-unified-segment-editor`): a part's colours are colour sections; its stroke width and opacity are hand-written fields wrapped in `renderFollowable` (the button shows where the schema lets the setting follow: groups, and a custom SVG's segments). A row draws its fields only once it was opened by a click, so a test opens rows with the mouse.
- The Elbow Design tab's fields are hand-written mode pickers (Static, Theme Binding, CSS; curve keywords): each picker and its value are wrapped in `this._follow(path, label, html..., shown)`, and the tab works out its helper texts and previews from `this._plain(group)` (the group without the settings that follow), never from the raw config.
- The Zones tab's list editor (`lcards-zone-list-editor`) keeps its own copy of the zones: each bound uses `renderFollowFor` with a write/unlink target, and the base editor gives it `hass`, `cardEntity` and `canFollow`. A zone needs every bound, so unlink always writes a number.
- Home Assistant's card dialog hands every config an editor reports back through `setConfig`, after an await. Never write in two commits ("remove, then set"): use `_setConfigExact(path, value)` (or `setExact()` from `follow-entity-field.js`) to put a value over what is there. The base editor also ignores a hand-back of what it last reported while a newer change waits.
- A panel's typed fields (`typedField`: `ha-input`) write on change, not on each keystroke.
- Test an editor change where the user meets it: a Layer C spec (`tests/ha/card-dialog.mjs`), or a local sweep script, opens Home Assistant's real card dialog on the dev instance and drives every link button with a mouse and keyboard, checking what the dialog would save. A standalone editor has no hand-back; `tests/browser/follow-entity-editor.spec.js` imitates it in `mountEditor`. Report: `reports/follow-entity-sweep/report.md`.
- A colour section's Delete clears the map and writes what is left: the path setters merge, and a merge cannot take a key out. Tests: `tests/browser/follow-entity-editor.spec.js`.
- **A console key as the source.** The follow panel and the on/off panel offer Entity, Console key and (where the setting takes one) Template in one pill bar (`renderModeChoice`). Console key shows the Key and Console fields (`renderKeyFields`) in place of the entity and attribute; the rest of the panel is the same. Card settings and Astrometrics offer it (`keys: true`, with `cardConsole`); the animation, background and zone editors do not (they pass no `keys`: a key there is not built). The choice alone writes nothing: the key is written when it is typed, tidied by `cleanConsoleKey()` (`src/editor/utils/console-key.js`). In a `when` on a key, `true` and `false` are written as booleans, and the panel has the `default` switch.
- **Actions** are picked with `lcards-action-picker` (`src/editor/components/editors/lcards-action-picker.js`), never a bare `ui_action` selector: it wraps Home Assistant's picker and adds Console key (`action: set-state`: key, console, and set, toggle, step or remove). It takes and gives the selector's value and `value-changed`; pass `.cardConsole`. A set-state action is written only once it has a key. One that sets several keys (`values`) is shown as a note and edited in YAML. (The keypad's `submit_action` stays a plain selector: it takes one action type.)
- Test hook: every `FormField` selector carries `data-field="<path>"`. `tests/ha/card-dialog.mjs` opens Home Assistant's real card dialog for a spec (`tests/ha/console-editor.spec.js`).

---

## Approved Shared Components

Import from `src/editor/components/shared/`; never recreate these:

| Component | Import | Use |
|-----------|--------|-----|
| `lcards-form-section` | `lcards-form-section.js` | Section card (`header`, `icon`, `description`, `outlined`, `nested`, `variant="guide"`) |
| `lcards-collapsible-section` | `lcards-collapsible-section.js` | Collapsible wrapper |
| `lcards-color-picker` / `lcards-color-list` | `lcards-color-picker.js` / `lcards-color-list.js` | Colour inputs |
| `renderInfoGuide` | `info-guide.js` | Explanations, references, tips, examples |
| `renderFilterChips` | `filter-chips.js` | Single-choice row of pills |
| `renderLauncher` | `launcher.js` | Launcher card for a Main Engineering tool |
| `lcards-message` | `lcards-message.js` | Short alert/info/warning message |
| `lcards-zone-list-editor` | `../lcards-zone-list-editor.js` (not under `shared/`) | Zone config editor |

Reuse a sub-editor from `src/editor/components/editors/` before writing one (list in the doc's Basic Card Editor section).

## Dialogs, surfaces and messages

The studios and the config panel are the reference look; new or reworked UI follows them. Details: `doc/development/building-an-editor.md` (Anatomy of a Studio, Dialogs and Portals, Editor UI Conventions).

**Plain dialogs and studios.**
- Mount every dialog, studio or portal with `mountDialogNearHomeAssistant(dialog, this)` (`src/utils/lcards-shared-helpers.js`), never on `document.body`.
- A dialog with a preview is a studio: `ha-dialog` with `header-title` and `flexcontent`, `studioDialogStyles`, `.dialog-content` > `.studio-layout` > `.config-panel` + `.preview-panel`; YAML (`lcards-studio-yaml-tab`, `mdi:code-braces`) is the last tab.
- Footer: `<ha-dialog-footer slot="footer">`, Cancel `appearance="plain"` in `secondaryAction`, then the main action `variant="brand"` in `primaryAction`. Imperative dialogs use `createDialogFooter({ secondary, primary })`. Guard: `tests/editor/dialog-footer-guards.test.js`.
- Stop `closed` (`e.stopPropagation()`) and act only when `e.target === e.currentTarget`; imperative listeners use `onDialogClosed(dialog, handler)`.
- Focus: `autofocus` on the first field; a destructive confirm focuses Cancel, any other its main button.
- Never `confirm()`, `alert()` or `prompt()`: use `showConfirmDeleteDialog`, `showInfoDialog`, `showPromptDialog` (`src/views/layout-edit-dialogs.js`). Deletes and resets confirm with `showConfirmDeleteDialog`, not an inline banner.

**Surfaces.**
- Group fields in `lcards-form-section`; every section has an `mdi:` `icon`, nested ones included. No tinted containers, accent borders or own card styles.
- Panel tabs use `surfaceStyles` (`src/editor/base/surface-styles.js`); never copy its CSS. Studio dialogs import `messageStyles` instead.

**Messages and explainers** (one way for each kind; guarded by `tests/editor/editor-guards.test.js`):
- Explanation, reference, tips, examples: `renderInfoGuide({ header, icon, body })`.
- One line about a section: its `description`; about a field: its `helper` (or `.hint`).
- Something to notice now: `lcards-message` warning or error, one or two sentences.
- Short note: `lcards-message` info, at most 200 characters; longer is an info guide.
- Status bar at the top of a panel tab: `.banner` (`messageStyles`).
- No headings, bullets, emoji or inline styles inside messages. `ha-alert` directly only in the `lcards-message` wrapper, developer errors in shared components and the theme lab's alert previews.

**Code.** Code or config text goes in `lcards-yaml-editor` / `lcards-studio-yaml-tab` (LCARdS YAML) or `ha-code-editor` (other text); never `ha-textarea` or `<textarea>`.

**Typography and controls.**
- Panel hosts set `font-family: var(--ha-font-family-body)`.
- Text sizes use `--ha-font-size-*` (or `em`), never fixed `px` or `rem`.
- Label a control with the selector's own `label` / `helper`, never a separate label div.
- No raw `<button>` (use `ha-button`) or `<select>` (use an `ha-selector` `select` selector).
- No emoji in labels, headings, options or messages (use an `ha-icon`); the only exception is the 🖖 on Main Engineering.

---

## Approved HA Elements

Use HA-native elements; don't fabricate alternatives:

- `ha-expansion-panel`, `ha-tab-group` / `ha-tab-group-tab` (tab bodies are plain `div.tab-panel`; there is no `ha-tab-panel`).
- `ha-selector`, `ha-entity-picker`, `ha-icon-button`, `ha-input`, `ha-textarea`, `ha-switch`, `ha-checkbox`, `ha-spinner`, `ha-button`, `ha-alert` (only inside `lcards-message`).
- Dead (`npm run build` fails via `scripts/validate-ha-compat.js`): `ha-textfield`, `ha-formfield`, `ha-circular-progress`, `mwc-icon-button`, `ha-md-list*`, `md-*`.
- Dead since 2026.12: `ha-list`, `ha-list-item`, `ha-check-list-item`, `ha-radio-list-item` (use `ha-list-base` / `ha-list-selectable` with `ha-list-item-*`, or `ha-row-item`).
- Hint text: `hint` on `ha-input` / `ha-textarea`, `helper` on `ha-selector`; `helper-text` is silently ignored, so replace any you find.
- `ha-switch` / `ha-checkbox`: label text goes inside the control (`<ha-switch .checked=${on} @change=${...}>Invert fill</ha-switch>`).
- `ha-icon-button`: `.path` or an `<ha-icon>` child (no `icon` property), always `.label`; size `--ha-icon-button-size`, colour `color:`.
- Chips read only `--ha-*` vars (`--md-*` are dead); `ha-filter-chip` in a radio group needs `e.preventDefault()` on a click when already active.
- `ha-spinner size="tiny|small|medium|large"`; style with `--hac-spinner-*` vars.
- Text inputs: `ha-input`, `ha-textarea resize="auto"`, or `ha-selector` `{ text: {} }` / `{ number: { mode: 'box' } }` (`@value-changed`, `e.detail.value`).
- Details for each element: `doc/development/building-an-editor.md#home-assistant-elements`.

---

## Reorderable Lists

- A drag-to-reorder list uses Home Assistant's `ha-sortable` with `handle-selector=".drag-handle"` (a grip, `touch-action: none`) and rows rendered with keyed `repeat()`; commit on `item-moved` (`{ oldIndex, newIndex }`). Never new HTML5 drag (`draggable="true"`): it ignores touch.
- Templates: `lcards-select-menu-editor.js` (a list with expandable rows), `lcards-svg-parts-editor.js` (a board between lists). Older HTML5-drag lists are converted when their editor is changed anyway, not in a sweep.
- The harness has no `ha-sortable`: call the move handler in a harness spec; real drags (mouse and touch) go in Layer C (`tests/ha/select-menu-sort.spec.js`). Details: `doc/development/building-an-editor.md#reorderable-lists`.

---

## CSS & Theming Conventions

- Use HA CSS variables (HA 2026.11+) for shadows, radius, border width, spacing, durations and fonts, as listed in CLAUDE.md; names and values live only in `doc/development/ha-css-vars.md`. Read it before picking a value; don't copy its tables.
- `ha-button` colour is `variant` (`brand` confirm, `danger` destructive, `warning` cautionary, `neutral`, `success`); `appearance` is only `accent`, `filled`, `outlined`, `plain`. Never `--mdc-theme-primary` overrides.

---

## Required Styles

- Card editors inherit `editorStyles` and `messageStyles`; extend with `` [...super.styles, css`...`] ``, never replace.
- Standalone components and studios import `editorStyles` (`src/editor/base/editor-styles.js`) themselves.
- Use its classes (`.editor-container`, `.form-row`, `.form-row.two-controls`, `.form-control`, `.helper-text`, `.error-message`, `.warning-message`, `.section`, `.section-header`); don't redefine them.

---

## Committing Config Changes

- Always commit through `this._updateConfig(partial)`: it deep-merges, validates, syncs the YAML tab and fires `config-changed` with debounce.
- Never assign `this.config` directly or dispatch `config-changed` yourself (see Firing HA Events for the one exception).

```javascript
this._updateConfig({ style: { color: ev.detail.value } });
```

---

## Firing HA Events

Events Home Assistant listens for (`hass-more-info`, `config-changed` from a card editor, ...) go through `fireEvent` from `custom-card-helpers`, which bubbles and crosses shadow roots:

```javascript
import { fireEvent } from 'custom-card-helpers';
fireEvent(this, 'hass-more-info', { entityId: this.config.entity });
```

- **Card editors never fire `config-changed` themselves.** Commit through the base editor: `_updateConfig(updates)` (merge), `_setConfigValue(path, value)`, `_removeConfigPath(path)`, or `_replaceConfig(newConfig)` for a whole new config with keys removed. They validate, sync the YAML tab and notify Home Assistant. `tests/editor/editor-guards.test.js` fails on `new CustomEvent('config-changed'` in `src/editor/cards/`.
- **Exception: a studio dialog talking to its own opener.** Studios dispatch `config-changed` (or their own event) as a `CustomEvent` on themselves, and the card editor that opened them listens (`dialog.addEventListener('config-changed', ...)`) and commits through the methods above. That event never goes to Home Assistant directly.
- Strategy editors (`src/strategies/`) dispatch `new CustomEvent('config-changed', { detail, bubbles: true, composed: true })` themselves, which is what `fireEvent` does: the shell strategy editor is in the main chunk, where `custom-card-helpers` must not land (it stays in the lazy editor chunks).


---

## Anti-Patterns

- ❌ Bare `<input>`, `<select>` or `<textarea>` for config fields: use `FormField.renderField()`.
- ❌ Replacing `editorStyles` instead of extending it.
- ❌ `fireEvent(this, 'config-changed', ...)` in a card editor: use `_updateConfig()`.
- ❌ Hand-rolled field lists duplicating `_buildConfigTab()` / `FormField.renderField()`.
- ❌ A card editor extending `LitElement`.
