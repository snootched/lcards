---
paths:
  - "src/msd/**"
  - "src/cards/lcards-msd.js"
  - "src/cards/schemas/msd-schema.js"
  - "src/editor/dialogs/lcards-msd-studio-dialog.js"
  - "src/editor/dialogs/msd-studio/**"
  - "src/editor/components/lcards-msd-live-preview.js"
---

# LCARdS MSD (Master Systems Display) Rules

How the pipeline, overlays, rules and Studio work: `doc/architecture/msd/index.md`. Routing internals and known limitations: `doc/architecture/msd/routing.md`.

## Card and pipeline

- `LCARdSMSDCard` extends `LCARdSCard` and adds the MSD pipeline; every card lifecycle rule still applies. Never add a base class between them.
- Use `LCARdSCard` for single-purpose cards; MSD is for a full-canvas SVG with overlays and routed lines.
- The pipeline is built in `_loadAndInitializeMsd()` (first mount and reconnect). Re-renders go through `coordinator._reRenderCallback()` (PipelineCore's `reRender()`). `_onConfigUpdated()` only re-extracts config and reconciles the view box.
- Stages: `ConfigProcessor` (pack/preset merge via `core.configManager.processConfig()`) -> `initMsdPipeline()` (`PipelineCore.js`) -> `buildCardModel()` -> `ModelBuilder.computeResolvedModel()` -> `AdvancedRenderer` -> `AnimationManager`. Details: `doc/architecture/msd/index.md#pipeline-stages`.
- `MsdCardCoordinator` owns the per-card `RouterCore`, `AdvancedRenderer` and `MsdControlsRenderer`; it only references the shared core singletons (themes, presets, data sources). Never create per-card copies of them.
- Never mutate pipeline output or overlay config objects (they are shared). Build a new config and re-run the pipeline.
- Packs are loaded by the core `PackManager` before any card processes its config; MSD has no pack merge step of its own. Assume presets and theme tokens exist at render time.

## Schema

- `src/cards/schemas/msd-schema.js` is validated like every card schema: strict doc examples (unknown keys fail), a `description` on every property, listed in `scripts/lib/card-schemas.js`. Every runtime key must be declared there.
- `msd` has no `required` and no top-level `anyOf` (it would make CoreValidationService skip property checks). "base_svg.source or view_box" is enforced in `scripts/lib/config-validator.js`.
- Schemas carry no custom `validators` functions.

## Overlays

- Exactly three types: `line`, `control`, `shape`. Buttons, charts and labels are cards inside a `control`'s `card:`. A fourth type needs a genuinely new geometry or rendering primitive.
- Controls and `rect`/`circle` shapes use `position`/`size` (controls also `attachment`, `position_side`); lines use `anchor`/`attach_to`/`*_side`/`*_gap`; `polyline` shapes use `points`/`closed`.
- Overlays are SVG `<g>` groups in view box coordinates; controls embed their card in a `<foreignObject>`. Never position overlay elements with CSS.
- The root `<svg>` has no `viewBox` attribute: its view box is in `data-msd-view-box` and the card scales the element with one CSS transform (`_fitMsdSvg()`, `fitMsdRootSvg()` in `lcards-anchor-helpers.js`). WebKit ignores every SVG transform (the viewBox, a `<g transform>`, a transform or opacity on the `<foreignObject>`) for the HTML inside a control and honours only a CSS transform on the root `<svg>` (#435). So: read the rendered view box with `readRenderedViewBox(svg)`, never `svg.viewBox`; never put a transformed `<g>` above a control; `msd-control-paint.spec.js` (`@webkit`) checks the pixels.
- `locked` (control and shape only) is Studio-only: it disables canvas drag/resize; no runtime effect.
- Z-order: `z_index` on all three types; defaults `DEFAULT_Z_BY_TYPE` in `OverlayUtils.js` (control 200, line 100, shape 50). Backgrounds are not on this scale (separate DOM subtree, CSS `z-index: -1`).
- Line and shape `style.color` (and shape `style.fill`) accept a state-color object resolved against the overlay's own `entity`/`state_attribute`/`ranges_attribute`. Markers (`style.marker_start|mid|end`) accept `"match_line"` for `fill`/`stroke`.
- A live-refreshed style property (stroke, fill) must be handled in both `AdvancedRenderer.updateLineEntityColors()` and the card's rule DOM patch (`_applyStylePatchesToDOM()`); updating one path only leaves it stale.
- Do not reintroduce removed dead surface: `style.glow`/`glow_color`/`glow_size`, `pulse_speed`, `flow_speed`, a style-level `smoothing` enum, `segment_colors`, `status_indicator`, or a card-level `msd.debug` option. Use the `glow`/`pulse`/`march` animation presets; debug views live in Studio.

### Shapes (`src/msd/overlays/ShapeOverlay.js`)

- `ShapeOverlay` is a sibling of `LineOverlay`, not a subclass; its `_resolveShapeStyles()` duplicates part of `_resolveLineStyles()` on purpose (read the file header before extracting a shared base).
- `polyline` renders through `RouterCore.buildRouteRequest()`/`computePath()` forced to `route: 'manual'`; corner and smoothing fields are the line ones.
- `rect`/`circle` render as `<rect>`/`<ellipse>` (never `<circle>`); `position` is the top-left corner.
- Shape attachment points register inline in `AdvancedRenderer`'s render loop, before any line routes. Keep the kebab-case corner aliases (`top-left` etc.): `LineOverlay._resolveAttachTo()` lowercases `attach_side`, so without them corner attachment silently falls back. Polyline vertices are `<id>.vertex<N>`.

## Animations

- All three overlay types take `animations:`; `base_svg.animations` targets elements inside `#__msd-base-content`. Engine rules: the animation rule and the `animejs` skill.
- Controls animate only because `MsdControlsRenderer` sets `data-overlay-id` on their `<foreignObject>`; never drop it.
- Never call `AnimationManager.onOverlayRendered()` yourself; `PipelineCore` calls it after rendering each animated (or rule-targeted) overlay.
- A rule's `apply.animations` reaches an overlay with no animations of its own only via direct `overlay:` targeting (an empty scope is registered at init); `tag:`/`type:`/`pattern:` do not.
- For something travelling along a line, use the `motionpath` preset's `params.shape` tracer rather than moving an existing element.

## Background

- `base_svg.render_visual: false` hides the base SVG but still parses it for anchors.
- `background_animation` is the shared canvas background system (`BackgroundAnimationRenderer`, `BACKGROUND_PRESETS`), in its own DOM subtree behind the SVG. Don't conflate the two.

## Routing

- Never hand-position routed lines. Per-line choices (`route`, `route_hint`, `route_hint_last`, `waypoints`, `route_channels`) go on the line; global tunables in `msd.routing`; channels in `msd.channels` (not `msd.routing.channels`).
- `route: auto` always pathfinds (resolves to `smart` or `routing.default_mode`). `manhattan`/`grid` are the explicit cheap modes.
- Never call `RouterCore.computePath()` with endpoints other than the line's real resolved anchors: routing registers into the shared trunk/crossing registries. Use `RouterCore.inspect(id)` to read the cache.
- Hint precedence: explicit `route_hint`/`route_hint_last` > `anchor_side`/`attach_side` > geometry. Hints also steer `smart`/`grid`.
- Before changing RouterCore read `doc/architecture/msd/routing.md` (Convergence Discipline, Pitfalls, Known Limitations) and run `npm run test:routing`.

## Rule patches

- `LCARdSMSDCard._applyRulePatches()` keeps only patches for its own overlay ids, keyed `{ overlayId: patch }` in `_lastRulePatches`.
- Style-only patches (`_isStyleOnlyPatch()`) are written to the DOM (`_applyStylePatchesToDOM()`); anything else rebuilds from the unpatched overlays (`_rebuildOverlaysWithRulePatches()`) and fully re-renders. Never merge patches into current overlays (a cleared patch would stick).
- Never call `_getMergedStyleWithRules()` in MSD overlay renderers; it reads a single-overlay patch.

## MSD Studio

- Shared chrome: `studio-dialog-styles.js` (main frame), `studio-subform-dialog-styles.js` (subforms, `.subform-*` classes so they don't collide with `.preview-panel`/`.config-panel` lookups).
- The live preview card (`lcards-msd-live-preview.js`) is recreated on every config change. Never cache it; re-fetch with `_getLivePreviewCardElement()`.
- When a scoped preview DOM query comes up empty, dispatch `refresh-targets` and call `this.requestUpdate()`, with a bounded retry. Never add a fixed-delay `setTimeout`. Why: `doc/architecture/msd/index.md#msd-studio`.
- Editing a control/line: find it by the stable `_editingControlId`/`_editingLineId`, never the editable id field.
- Saving: `{ ...existingOverlay, ...explicitFields }` so unmanaged fields survive. Animations are saved explicitly from each type's Animations subtab.
- Debug canvas overlays: add an `overlayToggles` entry, a `_<prop>` reactive property (default `false`), a `_render<X>Overlay()` using `_getPreviewSvgAndViewBox()`, and a call in the overlay render list. Reach the router via `preview.msdCard._msdPipeline?.coordinator?.router`.

## Debugging

- Production: `window.lcards.cards.msd.getAll()`, `.getById(id)`; card fields `_msdPipeline`, `_msdConfig`, `_fullConfig`.
- Debug: `window.lcards.debug.msd.*` (`src/api/MsdDebugAPI.js`): `overlays.tree|list|getBBox`, `pipeline.rerun|getInstance`, `routing.inspect|inspectAll|stats|trunks`. See `doc/development/debug-api.md`.
