# Adding a Card Option

A card option (a YAML key) lives in up to eight places: the schema, the runtime that reads it, the editor, the docs example and table, the published schema, the config checker's registries, and the tests. They drift when one changes alone. A key the schema doesn't declare fails the strict doc example check and never reaches the published schema; a schema stricter than the runtime rejects configs that work, both in the card (runtime validation in `CoreValidationService`) and in `npm run validate:config`; an editor field without a schema node renders wrong. Change them together, in the order below. The same steps apply to changing what values a key accepts, and to renaming or removing one.

::: tip Claude Code
This page owns the procedure. The `lcards-card-option` project skill (`.claude/skills/lcards-card-option/SKILL.md`) is a short checklist over the same numbered steps that Claude Code loads for this kind of change; change the steps here, not there.
:::

Read `.claude/rules/cards.md` before touching the card and `.claude/rules/editor.md` before touching the editor.

## 0. Find every place the key lives

- **Runtime reads**: `grep -rn "<key>" src/` (the card, its base classes, `src/core/`).
- **Schema**: the card's `src/cards/schemas/<card>-schema.js`. Keys every card shares are in `common-schemas.js` (`cardLevelProperties` for rules, sounds, variables and zones; `cardWidthSchema`, `animationSchema`, `actionSchema`, ...). MSD is `msd-schema.js`, the layout card and view `layout-card-schema.js`, the shell strategy `shell-strategy-schema.js`. `scripts/lib/card-schemas.js` lists them all.
- **Editor**: `src/editor/cards/lcards-<card>-editor.js`, and any Studio dialog that edits the key (`src/editor/dialogs/`).
- **Option lists**: values the runtime passes into a schema factory (text positions, built-in presets, components) come from `src/cards/schemas/schema-options.js` and `BUILTIN_OPTIONS` in `scripts/lib/card-schemas.js` at build time; keep both sides on the same list. `tests/docs/schema-registry.test.js` fails when the published lists drift from what the preset and component managers give the cards at runtime.
- **Keys no card schema lists**: `CARD_PLUMBING_KEYS` in `src/cards/schemas/card-plumbing.js` (`type`, `grid_options`, `view_layout`, `visibility`, `layout_options`, `card_mod`, `uix`) belong to Home Assistant, the view or a styling mod. The runtime validator and the config checker skip them at a card's root, and the published schemas add them, so never declare one in a card schema or read it as a card option.
- **Astrometrics settings** that follow an entity also live in `src/core/astrometrics/names.js`: `LIVE_TYPE_KEYS` (per object type, the joined paths that change in place without a rebuild, like `coma.size`) and `WHOLE_NUMBER_KEYS` (counts, rounded when bound; matched on the last path segment). Adding, renaming or nesting such a key updates these lists too.

## 1. Check the name on every card

**A new key, or a new shape for an existing idea, uses the words the other cards already use for the same thing.** A binding once shipped as `{ entity, range, to }` beside the `{ entity, input, output }` that `map_range` uses everywhere else; `tests/docs/schema-vocabulary.test.js` now catches that one.

- Search every schema for the idea, not only this card's: `grep -rn "<word>" src/cards/schemas/` with likely synonyms (range / input, to / output, entity / entity_id, colour / color). For a broad idea (a binding, an action, a size, a colour list) read the published schema, `doc/public/lcards-schema.json` (`npm run generate:llm-schema`).
- Reuse the name, the shape, the nesting and the default where the meaning is the same. Additions are fine; a different word for the same thing is not.
- If two cards already disagree, or the right name differs from what exists, settle it with the maintainer before writing code. For an unreleased key the agreed name replaces the old one outright; for a released one the old key stays as an alias (step 4).
- Nesting a key moves its binding path and, on astrometrics, its entry in `LIVE_TYPE_KEYS` (step 0).

### The vocabulary

This table is the one list of settled words; extend it here when a new shared word is agreed.

| Idea | Words |
|---|---|
| Map an entity's number onto a setting | `entity`, `attribute`, `input: [low, high]`, `output: [low, high]`, `clamp` (`map_range` in animations and background animations, the rules' `map_range_cond`, astrometrics settings) |
| A setting that follows an entity (the shape, settled 2026-12-21) | `{ map_range: { entity, attribute, input, output, clamp, smooth, default, <state>: value } }` on every card, astrometrics, animations, background animations and shape textures (`src/core/bindings/follow-value.js`); `{ when: { ... } }` for an on/off setting, or `{ when: [ { ... }, { ... } ] }` (a list: on while every condition holds, each on its own entity or key; settled 2026-12-27; the astrometrics card's `warp` takes one condition only); a whole-value `"[[[ ]]]"` template. Astrometrics' flat form (no wrapper, 2026.11) is read and rewritten by the Studio on save, never written. The rules' `map_range_cond` is a condition, not a setting, and stays flat |
| A value of the dashboard's own (console state) | `console` on the card; `key` (with `console`, `default`) in `map_range`, `when` and `set-state`; `control.key` for a slider's own value; `entity_key` beside `entity` for a card whose entity id comes from a key (settled 2026-12-25: `entity` itself stays an entity id, never an object); a name a card writes its own keys under is `<what>_key` (an areas object's `select_key`, the source tags' `state_key`) |
| The weather at a place of LCARdS Config (settled 2026-12-29) | `place` (the place's id) and `place_key` (a console key that holds one) beside `entity`, as `entity_key` is, on the button, elbow and slider and on a chart source; `place` on an astrometrics point (it stands there and reads the weather as its entity); the time stays in `forecast.offset` (negative: what was recorded). `state_key` on such a card writes what the place has to the console. The astrometrics areas object's own `place: { point, point_key }` is a point of its scene, not one of these |
| Which reading a chart source plots, from a console key (2026-12-29) | `attribute_key` beside `attribute`, as `entity_key` is beside `entity` |
| How far a camera stands, where it is not in scene units | `camera_distance`, 1 the usual distance and 2 twice as far (3D charts, background animations) |
| A whole thing that shows or hides | `visible: true \| false \| { when: { ... } }` (astrometrics points, objects and layers; a layout area, settled 2026-12-26). A part inside a card keeps `show` (a text field, `show_icon`); Home Assistant's own `visibility` on a card is its list of conditions |
| A point named by its id or by a console key (astrometrics, settled 2026-12-27) | `{ point, point_key, console }`: `point` an id, `point_key` a console key that holds one, `point` beside it for when the key has no value (a map's `latlon`, an areas object's `place`, a point's `latlon` to stand where that point stands) |
| A return to the default after a quiet time | `reset_after`, seconds (a slider's `control.reset_after` for its key; a layout's `reset_after` for the keys its areas follow) |
| A list of values to choose from | `options`, each a value or `{ value, label }` (the select menu's `options`, a slider's `control.options`) |
| One colour, or a list picked per item | `color`, `colors` (`colors` wins) |
| Templates | `[[[ JavaScript ]]]`, `{{ Jinja2 }}`, `{entity.state}` tokens |
| Actions | `tap_action`, `hold_action`, `double_tap_action`, each with `action:` |
| A seeded random layout | `seed` (an integer, never bound to an entity) |
| A named bundle of defaults the user's keys override | `preset` (button, slider, elbow, select menu, keypad, `fill.effect`, nebula), never `style`. It is the card's own kind of preset: a keypad's is a keypad preset, and its keys' button preset goes in `button_template.preset` |
| Settings for every part of one kind | `roles: { <role>: { ... } }` (the keypad's keys by what they do: `clear`, `enter`, `arm_home`, `readout`) |
| Style properties | `style: { ... }` (an object), never a string name |
| What is drawn (a structural variant) | `shape`, `type`, `render`, `mode` (the astrometrics cube's `shape: borg \| box`) |
| A sub-part's settings | Nested under the part: `coma: { size, color }`, `edges: true \| false \| { width, color }`; not `<part>_<setting>`. The body's own settings stay flat (`radius`, `count`, `opacity`) |
| A Home Assistant label | `ha_label` (rule selector `ha_label:<id>`, animation target `ha_label: <id>`); never a bare `label`, which means a text field across LCARdS |
| A set of entities picked the Home Assistant way | `target: { entity_id, device_id, area_id, floor_id, label_id }`, Home Assistant's own target object (conditions, data grid rows, chart sources, section strategies; resolved by `src/utils/ha-targets.js`) |
| Leave some of a target's entities out | `exclude` inside the target, in the target's own shape (`target: { area_id: kitchen, exclude: { entity_id: light.lamp } }`), Home Assistant's own (2026.11); `resolveTarget` subtracts it |
| Keep only some of a target's entities | `filter: { domain, device_class, unit_of_measurement, integration }` beside `target` (Home Assistant's selector filter words plus the entity's unit; chart sources, data grid rows; `filterTargetIds` in `src/utils/ha-targets.js`). Entities named in `entity_id` always stay |
| A time given as hours from now | `offset` under the part it moves, a number that can follow a console key: a card's `forecast.offset`, a chart's `cursor.offset` (0 is now, negative is the past). A chart's `span.offset` is a shift of the window as a duration (`-1d`), a different thing |
| Several weather sources of a place side by side | `compare: true \| { when, count_key }` on the chart's source |
| A shaded band of a chart | `state_bands` (stretches of time) and `value_bands` (ranges of values, `min` to `max`); a band of a weather place has `place` or `place_key`, as a source does |
| A part's colour | `color` / `colors` under the part, never `<part>_color` or `color_<x>` (params of released background presets keep their old names: `fill_color`, `color_a`, `color_major`) |

`tests/docs/schema-vocabulary.test.js` guards the entity mapping words on every card, and on astrometrics the nesting and colour rules (no `<part>_color`, no string `style`). When a new shared word is settled, add a check for it there.

## 2. Schema

**The schema is the contract: it models exactly what the runtime accepts, no stricter and no looser.**

```javascript
// src/cards/schemas/<card>-schema.js, inside properties
gap: {
    type: 'number',
    minimum: 0,
    default: 4,
    description: 'Space between the option buttons, in px. Default: 4.',
    'x-ui-hints': {
        label: 'Gap',
        helper: 'Space between the buttons, in pixels.',
        selector: { number: { min: 0, max: 40, mode: 'box', unit_of_measurement: 'px' } }
    }
},
```

- **Read the consumer first.** Is a number turned into px? Does a string go straight into CSS? What happens when the key is missing? If the runtime has a default, the key is not `required`.
- **Every property has a `description`**: units, the default and what each value does. `npm run validate:schema-descriptions` (inside `npm run build`) fails on a new property without one; the descriptions are published. No em dashes; "Home Assistant" in full.
- **Editor widget**: `x-ui-hints` carries `label`, `helper` and a `selector` (any Home Assistant selector: `entity`, `number`, `select`, `boolean`, `icon`, ...); `FormField` builds the field from it. For an `enum`, add `enumDescriptions` when the value names aren't obvious.
- **Applies only sometimes?** If the runtime ignores the key under another setting (a border width without a border style, the ribbon keys of a helix lens), wrap it in `scoped({ key, equals | in | not_in | set }, {...})` (`src/cards/schemas/scoped.js`, which adds `x-ui-hints.when`); every editor then hides it while it does nothing. Read the runtime to find the condition. [Fields That Apply Only Sometimes](building-an-editor.md#fields-that-apply-only-sometimes).
- **Templates bypass `pattern`.** Strings with `{{ }}` or `[[[ ]]]` skip `pattern` both in ajv and in `CoreValidationService`; don't add a pattern that would reject them.
- **No top-level `anyOf` / `oneOf` on an object.** `CoreValidationService` then validates only the branches and skips `properties`. Express "one of these keys is required" in `scripts/lib/config-validator.js` instead (MSD's `base_svg` or `view_box` is the example).
- **Shared keys** go in `common-schemas.js` and are spread into each card schema, so every card gets the same node.

## 3. Runtime and editor

- **Runtime.** Read the value the way the card reads its other options, with the card's helpers: `_configPx()` for sizes, `_resolveEntityStateColor()` / `_resolveColorValue()` for colours (never a local colour parser), `subscribeToEntity()` for an entity (it also makes the entity's changes reach the core), `theme:` tokens for defaults. See [Building a Custom Card](custom-card.md).
- **Editor.** Add the field next to similar options with `FormField.renderField(this, 'path.to.key')`; it reads the schema node, so label, helper and selector come from `x-ui-hints`. Pass overrides only when the field needs something the schema can't say (`selectorOverride`). Values commit through `_setConfigValue()` / `_updateConfig()`, never by assigning `this.config`. A Studio dialog that edits the same key needs the same field. See [Building a Studio Editor](building-an-editor.md).

## 4. Renames, removals and new values

**Whether the key has been released decides how a rename works.**

- **Not released yet** (only on `dev`, in no published release): rename it outright across schema, runtime, editor, docs, demo views and tests. No alias, no deprecation.
- **Released** (in a published release, see the tags and `doc/releases/`): keep the old key in the schema with `deprecated: true` and `'x-replacement': 'new.key'`. It still validates, the checker warns, and it drops out of the published schema. If old configs need rewriting, add a migration like `src/charts/chart-config-migration.js` and flag the old format in `scripts/lib/config-validator.js` (code `legacy-format`).
- **A new accepted value** (a preset, position, type): extend the enum or the option list the schema factory receives, and the registry if it is a name (next step).

## 5. Names that must exist

**A value that names something from a registry is checked by name, beyond the schema.** Presets, animation and background presets, filters, sound assets and events, MSD backgrounds, theme tokens, `--lcars-*` / `--lcards-*` variables, components and astrometrics names all are: `registryIssues()` in `scripts/lib/config-validator.js` checks them against `buildRegistries()` in `scripts/lib/registries.js`, which reads the same modules the runtime registers from. They are published as `schema/registries.json`.

- A new value of an existing kind is picked up automatically when it lives in the module the registry reads (a button preset in `style-presets/buttons/index.js`).
- A new kind of name gets a list in `buildRegistries()` and a check in `registryIssues()`. Unknown names are warnings, not errors, because packs can add names at runtime.
- Add a case to `tests/docs/config-validator.test.js` for the new check.

## 6. Docs

- **The option table** on the card's reference page (`doc/cards/<card>/...`): a Key / Type / Default / Description row whose type and default match the schema and the code exactly.
- **A YAML example** that uses the key, in block style. `npm run build` validates every example strictly (schema, unknown keys, registry names), so the example proves the schema accepts the key. Use ` ```yaml live ` when the result is visible (the button, elbow, slider, select menu and MSD examples render real cards) and the sample entities the other examples use. Never mark a block `no-validate` to get past the validator: fix the schema.
- User pages follow the house format (`.claude/skills/lcards-docs-writer/SKILL.md`); `tests/docs/docs-format.test.js` guards the pages already in it.
- `tests/docs/schema-docs-coverage.test.js` fails when a key in any card, view or strategy schema is named nowhere in the user docs.
- **Chart options** also need a row in `OPTION_CHART_TYPES` or `SOURCE_OPTION_CHART_TYPES` (`src/charts/chart-type-options.js`, the chart types the option works on), a link in `DETAILED.chart` (`src/editor/utils/yaml-docs-links.js`) when it isn't on the page its parent key links to, and `npm run docs:chart-options` to regenerate [Options by Chart Type](/cards/chart/options-by-type). `tests/docs/chart-options-doc.test.js` checks all three.
- A demo view in `demo/views/` when the option is worth showing.
- Release notes are written once per release, from the commits; there is nothing to add for them now.

## 7. Tests

- **Behaviour**: a node test under `tests/` for pure logic, or a browser fixture `tests/browser/fixtures/<card>-<case>.yaml` with an assertion in `tests/browser/*.spec.js` for rendering (run `npm run build` first).
- **Schema against runtime**: if the change fixed a mismatch, add the config that used to fail to `tests/docs/config-validator.test.js` (the "schema fixes found by checking real configs" test) or to `tests/core/validation-*.test.js` (`CoreValidationService`).
- **Editor fields** are checked by hand in Home Assistant; `FormField` rendering has no automated test.

See [Testing](testing.md) for the layers.

## 8. Check

1. `npm run build`: strict doc examples (with registry names), schema descriptions, CSS variables, the Home Assistant compatibility lint, typecheck and the bundle.
2. `npm test`, and `npm run test:browser` if rendering changed.
3. `npm run validate:config -- <a YAML file using the key>`: no errors.
4. `npm run docs:build` when docs changed (dead links and `#anchors`), and `npm run test:docs` for `yaml live` examples.
5. If you filled description gaps from the backlog, tighten it: `npm run validate:schema-descriptions:update`.

To run one test file on its own (the setup imports give it the browser shims and Vite-style imports the suites expect):

```bash
node --no-maglev --import ./tests/setup/browser-shims.js --import ./tests/setup/vite-imports.js --test tests/docs/schema-vocabulary.test.js
```

Run these one at a time: the test suites, the doc validator and the build are memory-heavy. The full list of commands is in `COOKBOOK.md` ("npm scripts" and "Tests") in the repository root.

## Related

- [Building a Custom Card](custom-card.md)
- [Config Manager](../architecture/subsystems/config-manager.md): how presets, theme and user config merge
- [Validation Service](../architecture/subsystems/validation-service.md): runtime schema validation
- [Type Checking](typescript.md)
