# Following an Entity

How a setting that follows an entity is written, resolved and applied, on every card and in the editors. The user page is [Follow an Entity](/core/follow-an-entity); this page is for code that reads, writes or adds such a setting.

---

## The Shape

One shape for every card, the astrometrics card included (settled 2026-12-21):

```yaml
setting:
  map_range:
    entity: sensor.power        # required on the astrometrics card; else the card's own entity
    attribute: brightness_pct   # optional: read an attribute; brightness_pct is 0 to 100, 0 while off
    input: [0, 100]             # optional: the entity's min and max attributes, else [0, 100]
    output: [2, 10]             # optional: two numbers map, two colours blend; left out, the number as it is
    clamp: true                 # false lets a value outside input run past the ends of output
    smooth: 300                 # glide time in ms (600 on the astrometrics card)
    default: 4                  # the value while nothing else gives one
    unavailable: 0              # any other key is a value per state
```

An on/off setting takes `{ when: { entity, attribute, state, not_state, above, at_least, below, at_most } }`, and a whole value can be a `[[[ ]]]` template. A colour state map can hold a `map_range` as the value of a state; a `map_range` can hold states. Both nestings work.

### Order

`resolveFollow()` (`src/core/bindings/follow-value.js`) works a value out in this order:

1. **A matching state key**, matched as state colours are (`stateKeyFor()` in `src/utils/state-color-resolver.js`): the state or the attribute's value, `zero`, `above:N` / `below:N` / `between:A:B`, `non_zero`, then `active` / `inactive` / `unavailable`.
2. **The range**: the entity's number mapped from `input` to `output`. An entity that is on or off (no number) stands at the low end while inactive and the high end while active, only when the value has no state keys.
3. **`default`**.
4. Nothing: `undefined`, and the setting keeps its own default.

Without `output`, a number is the entity's number as it is; a colour is the entity's own colour (`rgb_color`), for following another entity's light (a card's own light colour is `match-light`).

### Keys and States

`FOLLOW_WORDS` lists the keys that are not states (`entity`, `entity_id`, `attribute`, `input`, `output`, `clamp`, `smooth`, `default`); `followStates()` returns the rest. So a misspelt key reads as a state: the config checker warns on one that looks like a mistake (`mapRangeTypos()`, warning code `map-range-word`, `scripts/lib/config-validator.js`).

---

## Modules

| Module | What it does | Main exports |
|---|---|---|
| `src/core/bindings/follow-value.js` | The one resolver, used by every card and the astrometrics card (pure, no DOM beyond colour resolution) | `resolveFollow`, `followStates`, `followInput`, `blendColours`, `colourOf`, `FOLLOW_WORDS` |
| `src/core/bindings/dynamic-values.js` | Cards: find the followed values in a config, resolve them, make the patch, glide | `collectDynamicValues`, `dynamicValues`, `patchOf`, `glide`, `resolveMapRange`, `colourMix`, `resolveWhen`, `templateBoolean`, `isMapRangeValue`, `isWhenValue`, `DEFAULT_SMOOTH` |
| `src/core/bindings/dynamic-skip.js` | Settings that never follow (structure, timing, actions, lists) and the on/off settings that take `when` | `skipsDynamicValues`, `followsWhen` |
| `src/cards/schemas/dynamic-values-schema.js` | The schema of `map_range` and `when`, and which schema paths take them | `mapRangeValueSchema`, `whenValueSchema`, `whenSettingSchema`, `isFollowedNumber`, `isFollowedBoolean` |
| `src/core/astrometrics/bindings.js` | The astrometrics card: collect its settings and resolve them through `resolveFollow()` | `collectBindings`, `mapEntity`, `entityColor`, `whenValue` |
| `src/core/astrometrics/follow-walk.js` | Where an astrometrics config holds settings, and the upgrade of its flat form (pure: the config checker imports it) | `followSpec`, `isBinding`, `walkSettings`, `upgradeFollowValues` |
| `src/core/astrometrics/warp-follow.js` | `warp` and `camera.warp`: `{ when }` or the older `{ entity, attribute }` | `warpFollow`, `warpFollowOn` |
| `src/editor/components/shared/follow-entity-field.js` | The link button and panel of every card editor and both studios: Range or By state, Default, a template, `when` | `renderFollowPanelWith`, `renderWhenPanel`, `renderTemplatePanel`, `startMapRange`, `rememberPlain`, `backToPlain` |

Other readers: `resolveAnimParams()` (`src/core/animation/resolveAnimParams.js`, animation parameters), `BackgroundAnimationRenderer` (effect settings) and the button's shape texture (`lcards-button.js`). They call `resolveFollow()` with `concrete: true`, because their colours go to Canvas2D, anime.js or WebGL.

---

## Cards

`LCARdSCard` applies followed values as the lowest rule patch:

1. **Collect.** `_takeDynamicValues()` runs on every new config. `collectDynamicValues()` lifts each `map_range`, `when` and whole-value template out of `this.config` (so no renderer reads a descriptor) into specs with their paths. The card's schema (`isFollowedNumber()`, `isFollowedBoolean()`) says which paths take them.
2. **Resolve.** `_refreshDynamicValues()` runs on a state change of a followed entity. `dynamicValues()` resolves each spec through `resolveFollow()` (colours as a blend `{ a, b, t }`), with the card's own `_classifyEntityState()` for on and off.
3. **Glide.** A changed number, or a colour's blend position, glides from what the card shows to its new value over `smooth` (`_applyDynamicFrame()`, one animation frame at a time). Not on a first value, under reduced motion, or on a card with `static DYNAMIC_VALUES_SMOOTH = false`.
4. **Apply.** `patchOf()` makes a patch, which `_applyRulePatches()` puts below the rules' patches (`ruleId: 'dynamic-values'`), so a rule on the same setting wins.

Static switches on a card class:

| Static | Effect | Used by |
|---|---|---|
| `DYNAMIC_VALUES = false` | The card does not take part (it follows entities its own way) | `lcards-msd.js`, `lcards-astrometrics-card.js` |
| `DYNAMIC_VALUES_INTERVAL` | At most one apply per interval in ms: the first change at once, the last at the end | `lcards-chart.js` (250) |
| `DYNAMIC_VALUES_SMOOTH = false` | Values change at once, no glide | `lcards-chart.js` |

A button's drawing parts are worked out from the config once, so a patch on them runs `_processSvgConfig()` again (`.claude/rules/cards.md`).

---

## The Astrometrics Card

The astrometrics card has `DYNAMIC_VALUES = false` and follows through its own pipeline, because its values go to a three.js scene rather than a rendered config:

- **Collect:** `collectBindings()` (`bindings.js`) walks points, objects and the card's `time_scale`, `warp_factor`, `clock.rate` and `clock.date`. Each binding has a kind: `number`, `color`, `date` or `bool` (`visible` with `when`).
- **Resolve:** `_refreshSettings()` in the card: `mapEntity()` and `entityColor()` call `resolveFollow()`; `whenValue()` calls `resolveWhen()`.
- **Apply:** live keys ease in place (`setLive`, `setClock`); the rest patch their point or object (a rebuild or a crossfade).
- **The flat form**, released in 2026.11, has the same keys without the `map_range` wrapper. `followSpec()` unwraps both shapes, so the card reads either. The Astrometrics Studio runs `upgradeFollowValues()` on its working copy when it opens (`lcards-astrometrics-studio-dialog.js`), so the rewrite reaches the config only when the user saves. `warp` and `camera.warp` upgrade to `{ when }`.
- **`warp` and `warp_factor`** are not scene keys: `_cardWarpKey()` in `_syncConfig()` reads them again when only they change.

The Studio uses the shared panel through an editor adapter (`_followEditor()` in `lcards-astro-schema-form.js`). A setting whose schema has no `map_range` branch keeps its own panel: a starter's settings (the wormhole's power), a guided tour (`camera.view`) and `look` (a word chosen by state, kept flat).

---

## Adding a Setting That Can Follow

- **On a card:** declare the key with the shared helpers in its schema so `isFollowedNumber()` or `isFollowedBoolean()` accepts the path; the editor's link button and the runtime then need no code. If the key must never follow, add it to `dynamic-skip.js`.
- **On the astrometrics card:** build the key with `setting()`, `wholeSetting()`, `objectColor()` or `part()` in `astrometrics-schema.js`, which add the flat and the `map_range` branches. A key that changes in place without a rebuild goes in `LIVE_TYPE_KEYS` or `LIVE_OBJECT_KEYS`.
- **Names:** use the words above. The vocabulary table in [Adding a Card Option](../../development/adding-a-card-option.md) and `tests/docs/schema-vocabulary.test.js` hold them.

## Tests

| Test | Covers |
|---|---|
| `tests/core/follow-value.test.js` | The order, optional `input` and `output`, on/off entities, colours, both astrometrics shapes, the upgrade, warp |
| `tests/core/dynamic-values*.test.js`, `tests/core/astro-bindings.test.js` | Collecting, patches and glides; astrometrics bindings |
| `tests/docs/follow-an-entity-doc.test.js` | The user page against the schema and the code |
| `tests/browser/dynamic-values.spec.js`, `follow-entity-editor.spec.js`, `astro-studio.spec.js` | Cards follow in a browser; the editor panel; the Studio panel |
| `tests/browser/studio-roundtrip.spec.js` | The Astrometrics Studio saves the upgraded config and loses nothing else |
