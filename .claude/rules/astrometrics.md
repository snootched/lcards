---
paths:
  - "src/core/astrometrics/**"
  - "src/cards/lcards-astrometrics-card.js"
  - "src/cards/astrometrics-*.js"
  - "src/cards/schemas/astrometrics-schema.js"
  - "src/editor/cards/lcards-astrometrics-editor.js"
  - "src/editor/dialogs/lcards-astrometrics-studio-dialog.js"
  - "src/editor/dialogs/astro-studio/**"
  - "tests/**/astro*"
---

# LCARdS Astrometrics Rules

The full design (module map, lifecycle, frame loop, builder contract, live keys, recolor, frames) is `doc/architecture/astrometrics.md`. Read the matching section before changing a subsystem; this file lists what changes how code is written.

---

## Architecture and chunks

- Card element `src/cards/lcards-astrometrics-card.js` (main chunk) owns config, hass, rules, bindings and actions; the scene runtime is `createAstroScene()` in `src/core/astrometrics/scene-runtime.js`, reached only through `src/core/astrometrics/index.js`.
- `loadRuntime()` in the card is the one dynamic import of the runtime; `index.js` re-exports only what the card needs. Add a re-export there rather than importing a runtime module statically from the card.
- The schema is a lazy chunk too: `ensureAstrometricsSchema()` imports it and registers it with the config manager. Never import `astrometrics-schema.js` statically from main-chunk code.
- Effects (`src/core/astrometrics/effects/`) and models (`src/core/astrometrics/model/`) are separate lazy chunks, loaded by `missingChunks()` in `scene-runtime.js` when `usesEffects(cfg)` / `usesModels(cfg)` (`names.js`) say so. A new type built in either chunk must be added to those predicates.
- Overlays (`src/core/astrometrics/overlays/`: `geo_locations`, `areas`) are a lazy chunk, loaded when `usesOverlays(cfg)`.
- Sphere layers (`src/core/astrometrics/layers/`) are a lazy chunk too, loaded when `usesLayers(cfg)`: the layer material, the pictures and the page's texture budget. `sphere.js` reaches it only through `ctx.layers`; nothing in the runtime chunk imports it. The pure part (`layer-list.js`: slots, loop timing, budget) is tested in node; anything a layer's `opacity` or `visible` does changes a weight in place (`live()`), never a rebuild or a new program.
- `edit-tools.js` loads on the first `setEditMode(hooks)`; `tribute.js` on its trigger. The editor, Studio and `starters/` live only in the lazy editor chunk.
- There is no `manualChunks` in `vite.config.js`: every chunk boundary is a dynamic `import()`. A static import across one silently merges chunks.
- `tests/browser/bundle.spec.js` fails if the runtime or schema reaches the main chunk, if the runtime chunk passes 210 KB raw / 68 KB brotli, or if `edit-tools` stops being its own chunk.
- `names.js` must stay free of three.js: the schema, the config checker and `scripts/lib/registries.js` import it.

## Names and config vocabulary

- Every config name lives in `src/core/astrometrics/names.js`: `OBJECT_TYPES`, `TYPE_GUIDE`, `UNITS`, `PLACEMENT_FORMS`, `SATELLITE_NAMES`, `SATELLITE_GROUPS`. Add new enums there, not in the schema or runtime.
- Keys a type changes in place without a rebuild go in `LIVE_TYPE_KEYS` (joined paths such as `radius.0`); generic live keys are `LIVE_OBJECT_KEYS` in `bindings.js`.
- A catalogue layer (`layer: clouds`) gets its pictures from `ctx.weather` (the weather layer service; tests and the docs pin `tests/helpers/sample-weather.js` over it). Frame choice and tag text are pure (`layers/frames.js`); the card only draws `scene.layerTags()`. Nothing in `src/` contacts a weather provider, and no test or docs page may: the integration fetches (`.claude/rules/integration.md`).
- A sphere layer's live keys are named by layer id (`layers.<id>.opacity`, the binding's `liveKey`), not by list position; a rule targets a layer as `<object id>.<layer id>`.
- `geo_locations` and `areas` live in the overlays chunk (`src/core/astrometrics/overlays/`, loaded when `usesOverlays(cfg)`; a new type there goes in `OVERLAY_TYPES`). An `areas` object gets its shapes from `ctx.weather.watchAreas()` (the integration fetches the feed; tests and the docs use `sampleAreas()` in `tests/helpers/sample-weather.js`); on a map the map places and clips them (`shapeOnPlane`).
- A `geo_locations` object gets its entities from `ctx.geo` (`overlays/geo-feed.js`: one template subscription per set; tests and the docs answer it from `tests/helpers/sample-geo.js`). Never enumerate `hass.states` for a changing set of entities (`tests/browser/states-enumeration.spec.js`, `astro-geo.spec.js`); its dots are filled in place, never a rebuild.
- Whole-number keys that can follow entities go in `WHOLE_NUMBER_KEYS`, so a binding is rounded and an entity moving within one step does not rebuild.
- Objects without an `id` are named `type#n` by `objectIds()`; find and patch them with `objectById()` / `withObjectPatches()`. The Studio's `scopedObjectIds()` (`astro-studio/systems.js`) must agree.
- Systems are flattened with `flattenSystems()` before anything reads points or objects; ids are card-wide.
- Entity bindings use the shared words `entity`, `attribute`, `input`, `output`, `clamp` (plus `smooth`). Schema keys that may bind are built with `setting()`, `wholeSetting()`, `objectColor()` and `part()` in `astrometrics-schema.js`.
- New or renamed keys follow the `lcards-card-option` project skill; every schema property needs a `description`.

## Builders and scene

- A builder is `build<Type>(cfg, ctx)` in `src/core/astrometrics/objects/` returning `built(cfg, node, extra)` from `objects/common.js`; register it in `FIRST` in `scene-builder.js`, or in the second pass when it reads points.
- Every colour goes through `ctx.color(value, fallback)` (concrete `resolveColor` on the scene wrapper); `recordingColors()` records them for crossfades. Labels keep CSS colours so `var()` stays live.
- Builds must be deterministic for a config (seeded randomness), or `recolor.js` cannot line the fresh build up with the live one and falls back to a rebuild.
- Real sizes come from `ctx.kmPerUnit?.(cfg._system)`; `UNITS`, `kmPerUnit()`, `systemScale()` and `realScale()` are in `names.js`. A scene without `units` keeps plain numbers.
- Motion goes in `tick(dt, t)` or `spin`, never a private timer: the runtime holds both under reduced motion. Free anything beyond geometry and materials in `dispose()`.
- Give each type a diagram form: realistic body in `bodyGroup()`, wireframe with `addDiagram()` (`objects/diagram.js`).
- Nothing draws unless something calls `requestFrame()`; an idle scene must stop drawing (checked in `tests/browser/astrometrics.spec.js`).

## Rendering, WebGL and reduced motion

- All cards share one offscreen renderer through `acquire()` / `release()` in `src/core/packs/backgrounds/webgl/three-runtime.js`; never create a `WebGLRenderer` per card.
- A context loss calls the user's `onContextLost`, which fails the scene; the card waits for `lcards:webgl-restored` (`_awaitWebGLRestore()`, retry in `webgl-support.js`) and rebuilds. `dispose()` must release the context.
- In the card picker (`hui-card-picker` ancestor) the card renders a static SVG preview and never creates a scene.
- Reduced motion comes from `prefersReducedMotion()` / `onReducedMotionChange()` in `src/utils/reduced-motion.js`: fly-tos jump, fades land at once, warp does nothing.
- Entities are read with `getEntityState()` and followed with `subscribeToEntity()` (`_subscribeEntities()`), never `hass.states`.

## Models

- Model and texture URLs resolve in `fileUrl()` in `scene-runtime.js`: `builtin:<key>` via the asset manager, `media-source://` via `resolveMediaSourceUrl()`, anything else as is.
- Built-in models are registered in `model_assets` in `src/core/packs/lcards-images-pack.js`; `scripts/lib/registries.js` publishes them (with parts) as `builtin_models` for the config checker. Part names are API once released.
- User models live in the My models media source (`custom_components/lcards/media_source.py`, `MY_MODELS_DIR` in `const.py`); Studio file fields use `lcards-asset-source-picker` via the schema annotation `assetSource`.
- Building or revising a built-in ship or station (`scripts/make-ships.mjs`, `scripts/make-starbases.mjs`, `scripts/lib/model-kit.mjs`, `scripts/render-model.mjs`) follows the `lcards-models` project skill.

## Studio

- The card editor is a launcher; the Studio (`lcards-astrometrics-studio-dialog.js`) mounts with `mountDialogNearHomeAssistant()` and previews a real `lcards-astrometrics-card`.
- Object forms are generated from the schema (`lcards-astro-schema-form.js`, `fieldKind()` in `astro-studio/schema-fields.js`); a new key needs no Studio form code.
- A new type needs a `TYPE_GROUPS` slot (`astro-studio/starter-gallery.js`) and a `TYPE_SAMPLES` entry (`SHAPE_SAMPLES` for shapes) in `object-samples.js`.
- Commits go through `_commit` and `studio-history.js`. Preview tools (`astro-studio/preview-tools.js`) change only the preview config.

## Starters and pictures

- Starters are `STARTERS` in `src/core/astrometrics/starters/index.js` (`scene-*.js`, `part-*.js`); `applyStarter()` prefixes a part's ids.
- After a starter change run `npm run docs:astro-starters` (`--check` for staleness); `tests/docs/astro-starters-doc.test.js` fails when `doc/cards/astrometrics/starters.md` is stale.
- `npm run astro:pictures [names]` renders starter, type and shape pictures into `src/assets/images/astro-studio/`; `tests/editor/astro-starter-pictures.test.js` and `tests/docs/astro-starter-tiles.test.js` check they exist.
- `scripts/make-astro-showcase.mjs` regenerates `demo/views/astro-showcase.yaml` from the starters.

## Tests

- Node: `tests/core/astro-*.test.js` (headless `buildScene` under jsdom), `tests/core/validation-astrometrics.test.js`, `tests/editor/astro-*.test.js`, `tests/docs/astrometrics-config.test.js`.
- `tests/core/astro-recolor.test.js` crossfades every `TYPE_SAMPLES` / `SHAPE_SAMPLES` entry; add a new type to the list in `astro-diagram-forms.test.js`.
- `tests/core/astro-model.test.js` holds built-in model sizes and parts; `tests/core/astro-ephemeris.test.js` checks ephemeris against JPL Horizons.
- Browser: `tests/browser/astrometrics.spec.js` and `tests/browser/astro-*.spec.js` on fixtures `tests/browser/fixtures/astro-*.yaml`; read state with `_scene.debug()` (`sceneState()`). Headless runs on SwiftShader, so waits are generous.
- Visual baselines: the `astro-*` list in `tests/browser/visual.spec.js`. Docs-site astrometrics tests are tagged `@gpu` (`gpuTag()`) and skipped on CI.
- Demo views are `demo/views/astro-*.yaml`.

## Docs to keep current

- `doc/architecture/astrometrics.md` (module map, chunks, tests table, "Extending: adding an object type" checklist).
- User pages under `doc/cards/astrometrics/` (`objects/*.md`; the objects page's type table must match `TYPE_GUIDE`), written with the `lcards-docs-writer` skill.
- Colours, theme tokens and logging follow CLAUDE.md and `.claude/rules/state-color.md`.
