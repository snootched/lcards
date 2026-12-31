/**
 * The astrometrics scene runtime (lazy chunk, with three.js): a 3D scene of
 * grids, volumes, globes, orbits and routes with DOM labels, an orbiting
 * camera and named views, rendered **on demand** through the page's shared
 * WebGL context (`three-runtime.js`) into the host's own 2D canvas.
 *
 * Nothing draws unless something changed: a camera key (drag, wheel, a
 * fly-to), a spinning object or auto-rotate, data (the sky timer, Home
 * Assistant state), a resize or a theme change. An idle scene costs nothing;
 * off screen and in a hidden tab nothing draws. Reduced motion holds spin and
 * auto-rotate and makes fly-to jump.
 *
 * Free of card concerns: the card (E2b) passes config, `hass`, a colour
 * resolver and an `onTap` hook, and calls the returned API.
 *
 *   const s = createAstroScene(host, config, { hass, resolveColor, onTap });
 *   s.setConfig(config); s.setHass(hass); await s.flyTo('map'); s.requestFrame(); s.recolor(); s.dispose();
 *
 * @module core/astrometrics/scene-runtime
 */
import { Texture, TextureLoader, Raycaster, Vector2, Vector3 } from 'three';
import { acquire, release, render as sharedRender, present as sharedPresent, directSupported } from '../packs/backgrounds/webgl/three-runtime.js';
import { webglAvailable } from '../packs/backgrounds/webgl/webgl-support.js';
import { parseColorToRgba } from '../packs/textures/effects/noise-helpers.js';
import { resolveColor as defaultResolveColor } from '../themes/resolve-color.js';
import { prefersReducedMotion, onReducedMotionChange } from '../../utils/reduced-motion.js';
import { createLoadingRing, LOADING_RING_CSS } from './loading-ring.js';
import { createOutlineEditor, OUTLINE_EDITOR_CSS } from './outline-editor.js';
import { lcardsLog } from '../../utils/lcards-logging.js';
import { resolveAssetFileUrl } from '../../utils/asset-file-url.js';
import { CameraRig, viewToKeys, parseLimits, clampKeys, screenRay, rayPlane, cameraPose, viewHeight, DEFAULT_KEYS } from './camera-rig.js';
import { ROOT } from './frames.js';
import { LabelLayer } from './label-layer.js';
import { CardLayer, pointCard } from './card-layer.js';
import { markerSvg } from './markers.js';
import { DepthOcclusion } from './depth-occlusion.js';
import { buildScene, makeLabelItem, disposeBuilt, BACKDROP_STARS, BACKDROP_DUST } from './scene-builder.js';
import { colorSlots, ColorFades } from './recolor.js';
import { isColorValue } from '../themes/color-syntax.js';
import { ObjectFader, ObjectBounds } from './distance-fade.js';
import { depthSlices, drawPasses, starsBehind } from './depth-passes.js';
import { BINDABLE_FORMS } from './placements.js';
import { FatLine } from './lines.js';
import { skyState } from './sky.js';
import { SceneClock } from './clock.js';
import { easeStep } from './bindings.js';
import { greatCircleKm } from './point-data.js';
import { warpTails, cruiseTails } from './star-field.js';
import { STAR_SHELL } from './objects/stars.js';
import { num, stepObjects } from './objects/common.js';
import { usesEffects, usesModels, usesLayers, usesMap, usesOverlays, catalogueLayers, flattenSystems, withObjectPatches } from './names.js';
import { parseLook, lookTargets, stepLook, lookAlpha, partWeights, switchesParts, PART_KINDS } from './looks.js';

const DEG = Math.PI / 180;
/** Point keys that place it: a rule patch on one moves the point */
const PLACE_KEYS = ['xyz', 'polar', 'latlon', 'altaz', 'sky', 'body', 'center', 'at', 'cell', 'object', 'part', 'alt', 'offset'];
/** Point keys that shape its label: a rule patch on one rebuilds that label */
const LABEL_KEYS = ['label', 'text', 'style', 'color', 'marker', 'selected', 'leader', 'pointer', 'priority', 'overlap', 'fade', 'min_distance', 'max_distance', 'tap_action', 'card'];
/** The sun crosses its own width in about 2 minutes: recompute the sky this often */
const SKY_INTERVAL_MS = 60_000;
/** A slow scene clock (live, a minute a second) redraws this often, and a fast one under reduced motion */
const CLOCK_INTERVAL_MS = 1000;
/** The least and the most a still scene sleeps before it is woken for its next change (a timer holds at most 24 days) */
const WAKE_LEAST = 250;
const WAKE_MOST = 6 * 3600e3;
/** Sky changes reach label templates (onSky) at most this often while the clock runs fast */
const SKY_NOTIFY_MS = 250;
/** A press this long is a hold (Home Assistant's hold time); a tap must be shorter */
const HOLD_MS = 500;
/** Movement (CSS px) that turns a press into a drag */
const TAP_SLOP = 6;
/** Two taps in blank space this close in time (ms) and place (CSS px) are a double-tap */
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_SLOP = 24;
/** Framing an object or system: the camera this many times its radius out (the start view frames the bounds so) */
const FRAME_FIT = 2.8;
/** A double-tap zoom flies this long (ms) */
const DOUBLE_TAP_FLY_MS = 450;
/** A button or key held this long (ms) after its first step moves continuously */
const PRESS_REPEAT_MS = 300;

/**
 * Camera commands (on-card buttons, keys): one step on press, then a rate
 * while held. Pan in view heights (x right, y up: the view moves), zoom in
 * zoom steps, orbit in degrees (as a drag the same way would), travel in
 * camera distances (camera and target together along the view).
 * @type {Record<string, { step: import('./camera-rig.js').CameraMotion, rate: import('./camera-rig.js').CameraMotion }>}
 */
export const CAMERA_COMMANDS = {
  'pan-left': { step: { pan: [-0.15, 0] }, rate: { pan: [-0.8, 0] } },
  'pan-right': { step: { pan: [0.15, 0] }, rate: { pan: [0.8, 0] } },
  'pan-up': { step: { pan: [0, 0.15] }, rate: { pan: [0, 0.8] } },
  'pan-down': { step: { pan: [0, -0.15] }, rate: { pan: [0, -0.8] } },
  'zoom-in': { step: { zoom: 1 }, rate: { zoom: 1.5 } },
  'zoom-out': { step: { zoom: -1 }, rate: { zoom: -1.5 } },
  'orbit-left': { step: { orbit: [15, 0] }, rate: { orbit: [60, 0] } },
  'orbit-right': { step: { orbit: [-15, 0] }, rate: { orbit: [-60, 0] } },
  'orbit-up': { step: { orbit: [0, -10] }, rate: { orbit: [0, -40] } },
  'orbit-down': { step: { orbit: [0, 10] }, rate: { orbit: [0, 40] } },
  'fly-forward': { step: { travel: 0.5 }, rate: { travel: 1.5 } },
  'fly-back': { step: { travel: -0.5 }, rate: { travel: -1.5 } }
};

/** `model_scale: visible`: a real-size model is drawn at least this large on screen (its largest extent), CSS px */
export const MODEL_MIN_PX = 40;

/** @type {Record<string, string>} key (shift + key with an `S` prefix) to command */
const KEY_COMMANDS = {
  ArrowLeft: 'pan-left', ArrowRight: 'pan-right', ArrowUp: 'pan-up', ArrowDown: 'pan-down',
  SArrowLeft: 'orbit-left', SArrowRight: 'orbit-right', SArrowUp: 'orbit-up', SArrowDown: 'orbit-down',
  '+': 'zoom-in', '=': 'zoom-in', '-': 'zoom-out', _: 'zoom-out',
  w: 'fly-forward', W: 'fly-forward', PageUp: 'fly-forward', s: 'fly-back', S: 'fly-back', PageDown: 'fly-back'
};

/**
 * @typedef {Object} AstroClockState
 * @property {number} date - the scene date, ms
 * @property {number} rate - days per second (1/86400 is real time, 0 holds)
 * @property {boolean} running
 * @property {number} offset - hours added to the date (already in `date`)
 */

/**
 * @typedef {Object} AstroTapHit
 * @property {'point' | 'object'} kind
 * @property {string} id
 * @property {any} config - the point or object config
 * @property {Vector3} position - world
 */

/**
 * @typedef {Object} AstroSceneOptions
 * @property {any} [hass]
 * @property {(value: any, opts?: any) => any} [resolveColor] - resolveColor() (`concrete` for WebGL, CSS for labels)
 * @property {(tap: { object: string, config: any, area: any | null, index?: number | null, everyFeed?: boolean }) => void} [onArea] - the areas objects of one select_key were tapped: the area under the tap, or null for none (once per key, however many objects share it)
 * @property {(report: { config: any, past?: boolean, waiting?: number, count: number | null, list: { id: string, title: string, area: string, until: string | null, severity: number, over: boolean }[], place: { count: number, title: string, severity: number, id: string, from: string | null, until: string | null } | null }) => void} [onAreas] - an areas object with select_key counted its areas in force again (and the ones over its `place`)
 * @property {(report: { config: any, count: number }) => void} [onGeo] - a geo_locations object with count_key counted its events again
 * @property {(config: any) => string | null} [areaConsole] - the console an areas object's select_key belongs to (its own, else the card's)
 * @property {(hit: AstroTapHit) => boolean | void} [onTap] - return true when handled (else a point flies to itself)
 * @property {(hit: AstroTapHit) => void} [onHold] - a press held HOLD_MS within the tap distance, on a point or an object with a `hold_action`
 * @property {(reason: string) => void} [onFail] - no WebGL, or the context was lost
 * @property {(sky: import('./sky.js').SkyState) => void} [onSky] - the sky changed (a recompute that moved the sun or moon, at most once a minute); for label templates that read it
 * @property {(mode: 'real' | 'visible', hasRealModels: boolean) => void} [onModelScale] - the model scale changed (the V key, an
 *   action), or whether any model is at its real size did: the button's state, and whether it shows
 * @property {(clock: AstroClockState) => void} [onClock] - the scene date moved or its rate changed (every frame while it runs): the time slider's readout
 * @property {any} [weather] - the weather layer service, for spheres that show catalogue layers
 * @property {(key: string, console?: string) => any} [consoleValue] - a console key's value now (the card's console when none is named): a map whose centre follows a point named by a key
 * @property {import('./overlays/geo-feed.js').GeoFeed} [geo] - the geo_location entities for a geo_locations object (default: Home Assistant's, by a template subscription)
 * @property {any} [mapTiles] - Home Assistant's map tiles for a map object (tests and the docs give their own; default: made with the map chunk)
 * @property {() => void} [onLayers] - a catalogue layer's source tag changed: read `layerTags()` again
 * @property {(card: Record<string, any>) => HTMLElement | null} [mountCard] - build the element for a point's Lovelace card (`card.card`); without it points show no cards
 * @property {(el: HTMLElement, hass: any) => void} [setCardHass] - give a mounted card hass
 */

/**
 * @typedef {Object} AstroOutlineEditOptions
 * @property {number} [snap] - corners snap to this step (scene units; Shift drags freely); default a twentieth of the outline's span, rounded
 * @property {boolean} [draw] - draw a new outline: tap corners in order, tap the first one to close
 * @property {[number, number][]} [outline] - the outline as the Studio has it now (else the built prism's)
 * @property {(outline: [number, number][], done: boolean) => void} [onChange] - live while dragging (done false), then done
 * @property {() => void} [onExit] - Escape
 * @property {(index: number) => void} [onSelectCorner]
 */

/**
 * Edit mode (the Astrometrics Studio): taps select instead of acting.
 * @typedef {Object} AstroEditHooks
 * @property {(hit: AstroTapHit | null) => void} [onSelect] - a tap: what is under it (any point or object), null in blank space
 * @property {(id: string, form: string, value: number[] | string, done: boolean, via?: string) => void} [onDrag] - set to let points be dragged:
 *   the point's new value in its own placement form (`dragForm`), per move and once more with `done` on release (shown live, no rebuild);
 *   `via` names the selected object when it was grabbed instead (it stands at the point, `objectDragPoint`)
 * @property {() => void} [onView] - the camera's distance, lens or frame, or the card's width, changed (the Studio's scale bar reads `viewIn`)
 */

/**
 * Run-time label values the card resolves (templates, state colours), CSS values.
 * @typedef {Object} AstroLabelValues
 * @property {string} [color] - the point's colour (marker)
 * @property {string} [selectedColor]
 * @property {Record<string, { text?: string, color?: string, selectedColor?: string, background?: string }>} [fields]
 */

/**
 * @typedef {Object} AstroSceneApi
 * @property {(config: any) => void} setConfig
 * @property {(hass: any) => void} setHass
 * @property {() => (import('./layers/frames.js').LayerTag & { line: string })[]} layerTags - a source tag for every visible catalogue layer
 * @property {(boxes: number[][]) => void} setKeepOut - boxes of the frame the pointers at its edge stay clear of (the card's legend)
 * @property {(view: string | Record<string, any>, opts?: { duration?: number, warp?: boolean }) => Promise<void>} flyTo
 * @property {(scale: number) => void} setTimeScale - how fast the scene's motion runs (1 as configured, 0 holds it)
 * @property {(id: string, mode?: 'open' | 'close' | 'toggle') => boolean} pointCard - open, close or toggle a point's tap card (and select the point); false when the point has no tap card
 * @property {() => number} timeScale
 * @property {(id: string | null, opts?: AstroOutlineEditOptions) => void} editOutline - a prism volume's outline as handles on
 *   its base (the Studio's Edit on preview), or drawn anew (`draw`); null ends it
 * @property {() => boolean} finishOutline - drawing: close the outline (Close outline), false with under 3 corners
 * @property {(mode: 'real' | 'visible') => void} setModelScale - models at their real size, or at least MODEL_MIN_PX on screen
 *   (models with their own `size` keep it); not saved, a config change of `model_scale` sets it again
 * @property {() => 'real' | 'visible'} modelScale
 * @property {() => boolean} hasRealModels - whether any model is drawn at its real size (the toggle does something)
 * @property {(opts: { date?: any, rate?: any, offset?: any, glide?: number }) => boolean} setClock - set the scene date (now, ISO, ms), its rate (live, days per second) and or its offset (hours; `glide`: ms it takes to get there); false when a value was not understood
 * @property {() => AstroClockState} clock - the scene date and rate now
 * @property {(on: boolean | null) => void} setFlightWarp - camera.warp from an entity: fly-tos streak (true) or not; null as configured
 * @property {(level: number, factor: number) => void} setCruise - at warp (warp-drive.js): the backdrop stars and dust stream along the view, `level` 0 to 1 of the way to the warp factor
 * @property {(look: any) => boolean} setLook - diagram, realistic or mixed (looks.js): crossfade to it; false when it names none
 * @property {(list: { id: string, key: string, value: number | null, smooth?: number }[]) => void} setLive - settings that follow
 *   entities and change in place (opacity, radius, size, spin of an object; '' time_scale): ease to the value over smooth ms; null lets go
 * @property {() => void} requestFrame
 * @property {() => void} recolor - re-resolve theme colours (theme or alert change)
 * @property {(command: string) => void} press - start a camera command (CAMERA_COMMANDS name, or `reset`): one step, then held motion
 * @property {() => void} release - end the pressed command
 * @property {(opts?: { duration?: number }) => Promise<void>} home - fly back to the start view
 * @property {(x: number, y: number, opts?: { out?: boolean }) => Promise<void>} zoomTo - the double-tap zoom at CSS px (x, y)
 * @property {(hooks: AstroEditHooks | null) => void} setEditMode - while set, taps select (any point or object) and run no actions; no double-tap zoom
 * @property {(id: string | null, kind?: 'point' | 'object') => void} highlight - mark a point (the default) or an object as selected
 *   (an object gets a box round it); null clears
 * @property {() => { target: number[], yaw: number, tilt: number, distance: number, fov: number, projection: 'perspective' | 'orthographic' }} cameraKeys -
 *   the camera now, as a view's keys
 * @property {() => { target: string | number[], yaw: number, tilt: number, distance: number, fov: number, projection: 'perspective' | 'orthographic' }} viewNow -
 *   the camera now as a view: the target is the point it looks at when there is one, the distance in that point's units
 * @property {() => Record<string, number[]>} pointPositions - every point's world position now, by id (unplaceable ones left out)
 * @property {(system?: string) => { target: number[], distance: number, width: number, px: number }} viewIn - where the camera looks,
 *   how far out it is and how wide the view is across that spot, in a system's units (the scene's without one), and the
 *   view's width in CSS px: what a new object there is sized and placed by, and the Studio's scale bar
 * @property {(id: string) => Promise<void>} frameObject - fly to see an object, or a system and what it holds, whole
 * @property {(x: number, y: number, system?: string) => ({ at: number[], point?: string } | null)} measureAt - where (x, y) CSS px is
 *   for the Studio's measure: a point's marker, else an object's surface, else the ground, in the scope's units (`system`'s, else the scene's)
 * @property {(a: number[] | null, b?: number[] | null, system?: string) => void} showMeasure - a line from a to b in the scope's units, over
 *   everything (kept across rebuilds); null clears it
 * @property {(on: boolean) => void} setHold - the Studio's hold: every motion and the scene clock stop until it lets go (not in the config)
 * @property {() => boolean} held
 * @property {() => Promise<void>} frameSelected - fly to what is selected (the boxed object, else the selected point; F in edit mode)
 * @property {(handler: ((x: number, y: number) => void) | null) => void} setPickHandler - while set, a tap goes to it (no actions, no double-tap)
 * @property {(x: number, y: number, form: string, object?: string, system?: string) => (number[] | string | null)} placeAt - a placement
 *   form's value for the spot at CSS px (x, y), or null; on the ground of `system` (its units) when it names one
 * @property {(x: number, y: number, system?: string) => ({ form: string, value: number[] | string, object?: string } | null)} placementAt - a new
 *   point's placement for the spot at CSS px (x, y): on the object under it in its natural form (`latlon` on a sphere,
 *   `altaz` on a dome, `cell` on a lettered grid, else `xyz` local to it), else `xyz` on the ground; null when neither is hit
 * @property {(id: string) => (string[] | null)} partNames - a model object's named parts, null until it has loaded (or not a model)
 * @property {(id: string) => ({ src: string, extent: number[], size: number, real: boolean } | null)} modelInfo - a model object's file
 *   extent (the file's own units), its largest extent as drawn (scene units) and whether that is its real size; null until it has loaded
 * @property {(id: string) => ({ src: string, state: string } | null)} modelState - a model object's file and whether it is
 *   'loading', 'ready' or 'failed' (the build in the scene now: after a src change, the file before until the rebuild)
 * @property {(values: Record<string, AstroLabelValues>) => void} setLabelValues - label text and colours by point id (no rebuild)
 * @property {(values: Record<string, Record<string, number[] | null>>) => void} updatePoints - positions from entities by point id (no rebuild)
 * @property {(radii: Record<string, number | null>) => void} setZoneRadii - a zone point's radius on the ground, metres, by point id (`zone_radius`)
 * @property {() => void} refreshCentres - a console key that names a map's centre point changed
 * @property {(group: string, n: number) => ({ object: string, config: any, area: any | null, index: number | null } | null)} selectAreaAt - select the nth area in force of the areas objects that write `<console>|<select_key>` (1: the most severe; past either end goes round)
 * @property {(group: string) => void} clearArea - no area of the group is selected any more
 * @property {(patches: { points?: Record<string, any>, objects?: Record<string, any> }) => void} patch - rule effects on points and objects (no world rebuild)
 * @property {() => import('./sky.js').SkyState | null} sky - the sky now (null when nothing follows the sky)
 * @property {() => void} dispose
 * @property {() => any} debug - state for tests and the console
 */

const CSS = `
.astro-scene { position: relative; width: 100%; height: 100%; overflow: hidden; touch-action: none; user-select: none; outline: none; }
.astro-scene:focus-visible { box-shadow: inset 0 0 0 var(--ha-border-width-md) var(--primary-color); }
.astro-scene > canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.astro-scene .astro-message { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  font-family: var(--lcars-font, 'Antonio'), 'Antonio', sans-serif; color: var(--lcards-moonlight); opacity: 0.7; }
${LOADING_RING_CSS}${OUTLINE_EDITOR_CSS}`;

/**
 * @param {HTMLElement | ShadowRoot} host - where the scene goes (sized by the card)
 * @param {any} config
 * @param {AstroSceneOptions} [options]
 * @returns {AstroSceneApi}
 */
export function createAstroScene(host, config, options = {}) {
  const resolve = options.resolveColor ?? defaultResolveColor;
  let hass = options.hass ?? null;
  // systems' points and objects in the card's own lists (ids are card-wide)
  let cfg = flattenSystems(config ?? {});

  const wrap = document.createElement('div');
  wrap.className = 'astro-scene';
  wrap.setAttribute('role', 'application');
  wrap.setAttribute('aria-label', 'Astrometrics scene: arrows pan, shift and arrows orbit, plus and minus zoom, Home resets');
  const style = document.createElement('style');
  style.textContent = CSS;
  const canvas = document.createElement('canvas');
  wrap.append(style, canvas);
  host.append(wrap);
  // the frame reaches the canvas without a 2D copy where the runtime can (K4,
  // tablet lab bug 4: 2D copies slow to 20 fps on a kiosk after an overlay page)
  const direct = directSupported() ? canvas.getContext('bitmaprenderer') : null;
  const ctx2d = direct ? null : canvas.getContext('2d');
  const labels = new LabelLayer(wrap, { snap: cfg.labels?.snap === true });
  const cards = new CardLayer(wrap, { mount: options.mountCard, setHass: options.setCardHass, onResize: () => requestFrame() });
  cards.setHass(hass);
  /** The points' cards, from the label items (the last definition of an id wins) */
  const syncCards = () => cards.setCards(/** @type {import('./card-layer.js').PointCard[]} */ ((world?.labels ?? []).map((l) => pointCard(l.def)).filter(Boolean)));

  const user = { onContextLost: () => fail('context lost') };
  let failed = false;
  let renderer = /** @type {import('three').WebGLRenderer | null} */ (null);
  if (webglAvailable()) renderer = acquire(user);
  else queueMicrotask(() => fail('no webgl'));

  let raf = 0;
  let pending = false;
  let onScreen = true;
  let ready = false;
  let disposed = false;
  let last = 0;
  let frames = 0;
  /** The scene clock (ms): object motion (drift, scan, flow) reads it; it holds under reduced motion */
  let clock = 0;
  /** How fast the scene clock runs (`time_scale`, the time slider): 0 holds every motion, 2 is double speed */
  let timeScale = 1;
  /** The config's `time_scale` last built: a rebuild for another reason keeps the slider's speed */
  let timeScaleCfg = 1;
  /** The scene date (`clock`): body points, spheres and orbits, and the sky once a clock is set */
  const sceneClock = new SceneClock();
  /** The scene date this frame (ms): every reader in a frame sees the same one */
  let dateNow = sceneClock.date(performance.now());
  /** The config's `clock` last built (JSON): a rebuild for another reason keeps the slider's or action's date and rate */
  let clockCfg = '';
  /** `model_scale` as last read from the config (a rebuild for another reason keeps what the button set) */
  let modelScaleCfg = '';
  /** @type {'real' | 'visible'} */
  let modelScale = 'real';
  /** Whether any model is drawn at its real size, as last told to the card */
  let realModels = false;
  const scratchV = new Vector3();
  const scratchS = new Vector3();
  /** Something follows the scene date (body points, body or orbit objects, a clock with a sky) */
  let usesClock = false;
  let skyNotified = 0;
  /**
   * Settings that follow entities and change in place (bindings.js LIVE_OBJECT_KEYS, names.js LIVE_TYPE_KEYS, the card's
   * time_scale), by `id\0key` ('' for the card): easing from `from` to `to`
   * @type {Map<string, { id: string, key: string, from: number, to: number, value: number, start: number, ms: number }>}
   */
  const live = new Map();
  /** Something shows by the scene date without moving with it (alert areas): a glide of the date is drawn, a running clock is not */
  let usesDates = false;
  /** @type {any} the one timer a scene that stands still is woken by (wakeLater) */
  let wakeTimer;
  /** @type {Map<string, number>} an object's opacity from an entity (the fader multiplies it in) */
  const liveAlpha = new Map();
  /** @type {[any, any] | null} a fly-to asked for before the world was ready (flyTo) */
  let pendingFly = null;
  /** @type {Vector3 | null} the camera position last frame (warp streaks) */
  let lastCamera = null;
  let cssW = 1;
  let cssH = 1;
  let dpr = 1;
  let dragging = false;
  let reduced = prefersReducedMotion();
  /** Colour changes crossfading in place (recolor.js) */
  const fades = new ColorFades();
  /** @type {string | null} */
  let selected = null;
  /** @type {string | null} the object with the selection box (edit mode) */
  let boxed = null;
  /** @type {FatLine | null} */
  let boxLine = null;
  /** @type {{ a: number[], b: number[], system?: string } | null} the Studio's measure line, in its scope's units */
  let measure = null;
  /** @type {FatLine | null} */
  let measureLine = null;
  /** @type {{ timeScale: number, rate: number } | null} the Studio's hold: what to run at again when it lets go */
  let held = null;
  /** @type {typeof import('./edit-tools.js') | null} edit-mode maths, loaded with the first edit mode (dashboards never need it) */
  let tools = null;
  /** @type {Map<string, AstroLabelValues>} */
  const labelValues = new Map();
  /** @type {Map<string, Record<string, number[] | null>>} positions from entities, by point id */
  const boundValues = new Map();
  /** @type {Map<string, number>} label opacity from rules (visible: false is 0), by point id */
  const pointAlpha = new Map();
  /** @type {Map<string, string>} a point an object added after the build (setObjectPoints), to the object's id */
  const pointMaker = new Map();
  let builds = 0;
  let objectBuilds = 0;
  /** @type {import('./sky.js').SkyState | null} */
  let sky = null;
  let usesSky = false;
  /** @type {Set<import('three').Texture>} */
  const textures = new Set();
  const loader = new TextureLoader();
  loader.setCrossOrigin('anonymous');
  /** @type {Map<string, Promise<import('three/examples/jsm/loaders/GLTFLoader.js').GLTF>>} model files by src, parsed once for every build */
  const modelFiles = new Map();
  /** A ring over the scene while model files load */
  const loadingRing = createLoadingRing(wrap);
  /** @type {{ id: string, editor: ReturnType<typeof createOutlineEditor>, opts: AstroOutlineEditOptions } | null} the Studio's prism outline editor */
  let outlineEdit = null;

  /**
   * A file's URL from a config value (`builtin:`, `media-source://`, a path).
   * @param {string} src
   * @param {'model' | 'image'} kind
   */
  const fileUrl = (src, kind) => resolveAssetFileUrl(src, kind);

  /**
   * Draw a label's marker: a built-in shape at its size, or a file of the user's (`marker.src`), whose
   * address arrives a moment later (a built-in picture, a media item, a path).
   * @param {import('./label-layer.js').LabelItem} it
   */
  const drawMarker = (it) => {
    if (it.marker !== 'image') { labels.style(it.id, { svg: markerSvg(it.marker, sky?.moon, it.markerSize) }); return; }
    const src = it.markerSrc;
    if (!src) return;
    fileUrl(src, 'image').then((url) => {
      // (the point may have gone, or have another marker by now)
      const now = labels.items.find((l) => l.id === it.id);
      if (disposed || !now || now.marker !== 'image' || now.markerSrc !== src) return;
      labels.style(it.id, { image: { url, size: now.markerSize ?? 32, tint: now.markerTint !== false } });
      requestFrame();
    }, (err) => lcardsLog.warn(`[Astrometrics] ${err.message}`));
  };

  const rig = new CameraRig({ onChange: () => requestFrame() });
  /** Objects' bounding spheres, for distance fades and depth slices */
  const bounds = new ObjectBounds();
  const fader = new ObjectFader(bounds);
  /** Labels hidden behind meshes (models): a small depth pass, read back a frame late */
  const depth = new DepthOcclusion({ onSnapshot: () => { depthFresh = true; requestFrame(); } });
  /** A new depth image is in: lay the labels out again once, without a new capture */
  let depthFresh = false;
  /** @type {[number, number][]} the last render's depth slices (debug) */
  let lastSlices = [];
  /** @type {import('./scene-builder.js').AstroScene | null} */
  let world = null;
  /** @type {Record<string, any>} */
  let views = {};
  let cameraKey = '';
  /**
   * The start view, for reset: its keys in `frame`'s units, and the point it targets (re-read on the way home)
   * @type {{ keys: import('./camera-rig.js').CameraKeys, projection: 'perspective' | 'orthographic', frame: string, ref: any } | null}
   */
  let home = null;
  /** @type {import('./camera-rig.js').CameraLimits} the limits in scene (root frame) units */
  let baseLimits = parseLimits(null);
  /** @type {any} the view's own `limits` that are in baseLimits (applyLimits) */
  let limitsOf = null;
  /**
   * What the running fly-to lands on: a point (`ref`, re-read exactly after a
   * frame change) or a position in `frame`'s units; `fly` is the rig's flight it
   * belongs to (another fly-to, a nudge, replaces it)
   * @type {{ fly: any, ref?: any, pos?: number[], frame: string } | null}
   */
  let flyRef = null;
  /**
   * The followed point (camera.follow): after a fly-to lands on a point the
   * target moves with it each frame; `last` is where it was last frame
   * (current frame units), `moving` once it has moved, `landing` the flight
   * that flies to it (its start is elsewhere, so only its landing target moves)
   * @type {{ id: string, last: number[] | null, moving: boolean, landing: any } | null}
   */
  let follow = null;
  /** The card's look (looks.js): what it is now, and how much of each object look shows (eased toward lookTo) */
  let look = /** @type {'diagram' | 'realistic' | 'mixed'} */ ('mixed');
  let lookTo = lookTargets(look);
  const lookW = { ...lookTo };
  /** @type {boolean | null} camera.warp from an entity (the card's), null: as configured */
  let flightWarp = null;
  /** At warp (the card's `warp`): how far up to speed, and the warp factor (the backdrop streams along the view) */
  let cruise = { level: 0, factor: 6 };
  /** Whether a look has been set (the first one shows at once, without a fade) */
  let lookShown = false;
  let frameChanges = 0;
  /** Tests: keep the current frame (no frame change follows the camera) */
  let frameHold = false;

  /** @type {import('./objects/common.js').BuildContext} */
  const ctx = {
    color: (value, fallback) => {
      const fb = resolve(fallback, { concrete: true, element: wrap, fallback: '#ffffff' });
      const c = resolve(value ?? fallback, { concrete: true, element: wrap, fallback: fb });
      if (c === 'transparent') return [0, 0, 0, 0];
      const p = parseColorToRgba(typeof c === 'string' ? c : String(fb), '#ffffff');
      return [p.r / 255, p.g / 255, p.b / 255, p.a ?? 1];
    },
    places: null,
    sky: () => sky,
    date: () => dateNow,
    requestFrame: () => requestFrame(),
    loadTexture: (src) => {
      // returned at once (callers set its options); the picture arrives once
      // the URL is known (builtin:earth_blue_marble, media-source://..., a path)
      const t = new Texture();
      fileUrl(src, 'image').then((url) => {
        loader.load(url, (img) => {
          t.image = img.image;
          t.needsUpdate = true;
          img.dispose();
          requestFrame();
        }, undefined, () => lcardsLog.warn(`[Astrometrics] could not load image ${url}`));
      }, (err) => lcardsLog.warn(`[Astrometrics] ${err.message}`));
      textures.add(t);
      return t;
    },
    fileUrl: (src) => fileUrl(src, 'image'),
    // catalogue layers on a sphere: the weather layer service, and a word to the card when their source tags change
    weather: options.weather ?? null,
    // a geo_locations object: the entities of its sources, from Home Assistant (tests and the docs give a list of their own)
    geo: options.geo ?? null,
    layersChanged: () => options.onLayers?.(),
    // a map object: Home Assistant's map tiles (made with the map chunk), and its place names,
    // which arrive after the build
    mapTiles: options.mapTiles ?? null,
    objectPoints: (objectId, defs) => setObjectPoints(objectId, defs),
    // a map centred on a point (`latlon: { point }` or `{ point_key }`), and the zone rings of the points on it
    latlonOf: (spec) => latlonOf(spec),
    // an areas object's count of areas in force, and the ones over the place it watches: the card writes them to its console
    areasReport: (config, report) => options.onAreas?.({ config, ...report }),
    consoleValue: (key, consoleId) => options.consoleValue?.(key, consoleId),
    // the console an areas object writes to: those that write the same keys are one list
    areaConsole: (config) => options.areaConsole?.(config) ?? null,
    // what the camera shows of the map on show: an areas object lists what is on it (`list: in_view`)
    mapView: () => mapView(),
    // a geo_locations object's count of events (count_key): the card writes it to its console
    geoReport: (config, report) => options.onGeo?.({ config, ...report }),
    // how much an object shows now (its `opacity`, live or as written): a street map starts only once it does
    objectAlpha: (objectId) => liveAlpha.get(objectId) ?? Math.min(1, Math.max(0, num(world?.objects.get(objectId)?.config?.opacity, 1))),
    zoneRings: (objectId) => zoneRings(objectId),
    // (a context that is gone uploads nothing: the scene is rebuilt when it returns)
    uploadTexture: (t) => { try { renderer?.initTexture(t); } catch { /* at its first draw */ } },
    loadModel: (src) => {
      const models = ctx.models;
      if (!models) return null;
      // builtin:constitution_class_refit (the LCARdS model library), media-source://... (My models), a path
      const cacheKey = src;
      let p = modelFiles.get(cacheKey);
      if (!p) {
        // the ring from the start (a slow server answers late)
        loadingRing.progress(cacheKey, 0, 0);
        p = fileUrl(src, 'model').then((url) => models.loadModelFile(url, {
          onProgress: (loaded, total) => { if (!disposed) loadingRing.progress(cacheKey, loaded, total); }
        }));
        modelFiles.set(cacheKey, p);
        p.then(() => loadingRing.done(cacheKey), () => loadingRing.done(cacheKey));
        // a failed load is tried again on the next build
        p.catch(() => modelFiles.delete(cacheKey));
      }
      return p;
    }
  };
  /** @param {any} value @param {string} fallback */
  const cssColor = (value, fallback) => String(resolve(value ?? fallback, { fallback: resolve(fallback) }) ?? fallback);

  /** @param {string} reason */
  function fail(reason) {
    if (failed || disposed) return;
    failed = true;
    lcardsLog.warn(`[Astrometrics] scene unavailable (${reason})`);
    if (renderer) release(user);
    renderer = null;
    if (options.onFail) options.onFail(reason);
    else {
      const msg = document.createElement('div');
      msg.className = 'astro-message';
      msg.textContent = reason === 'no webgl' ? '3D view needs WebGL' : '3D view stopped (graphics context lost)';
      wrap.append(msg);
    }
  }

  function refreshSky() {
    if (!usesSky) return false;
    // With a clock the sky shows the scene date (computed: sun.sun is for now)
    const next = cfg.clock ? skyState(hass, dateNow, { entity: false }) : skyState(hass);
    const changed = !sky || Math.abs(next.sun.azimuth - sky.sun.azimuth) > 1e-3 || Math.abs(next.sun.altitude - sky.sun.altitude) > 1e-3
      || Math.abs(next.moon.azimuth - sky.moon.azimuth) > 1e-3 || new Date(next.time).toDateString() !== new Date(sky.time).toDateString();
    sky = next;
    if (changed) {
      for (const it of labels.items) if (it.marker === 'moon_phase') labels.style(it.id, { svg: markerSvg('moon_phase', sky.moon, it.markerSize) });
      const t = performance.now();
      if (!sceneClock.fast || t - skyNotified >= SKY_NOTIFY_MS) {
        skyNotified = t;
        options.onSky?.(sky);
      }
    }
    return changed;
  }
  const skyTimer = setInterval(() => { if (refreshSky()) requestFrame(); }, SKY_INTERVAL_MS);
  // a slow clock moves things too little for every frame; a fast one under reduced motion steps once a second
  const clockTimer = setInterval(() => {
    if (usesClock && sceneClock.running && (!sceneClock.fast || reduced)) requestFrame();
  }, CLOCK_INTERVAL_MS);

  /**
   * The config's `clock` when it changed since the last build (a rebuild for
   * another reason keeps what the slider or an action set).
   */
  function applyModelScale() {
    const key = cfg.model_scale === 'visible' ? 'visible' : 'real';
    if (key === modelScaleCfg) return;
    modelScaleCfg = key;
    setModelScale(key);
  }

  /** @param {'real' | 'visible'} mode */
  function setModelScale(mode) {
    const next = mode === 'visible' ? 'visible' : 'real';
    if (next === modelScale) return;
    modelScale = next;
    options.onModelScale?.(modelScale, realModels);
    requestFrame();
  }

  /**
   * `visible`: each real-size model at least MODEL_MIN_PX on screen (its
   * largest extent), scaled about its centre; real again once that large.
   * @param {import('three').Camera} camera
   */
  function magnifyModels(camera) {
    if (!world) return;
    const any = world.list.some((b) => !!b.magnify);
    if (any !== realModels) {
      realModels = any;
      options.onModelScale?.(modelScale, realModels);
    }
    const cam = /** @type {any} */ (camera);
    // CSS px per world unit at distance d (perspective), or anywhere (orthographic)
    const perUnit = cam.isOrthographicCamera
      ? () => cssH / ((cam.top - cam.bottom) / (cam.zoom || 1))
      : (/** @type {number} */ d) => cssH / (2 * Math.max(d, 1e-12) * Math.tan((cam.fov * Math.PI) / 360));
    for (const b of world.list) {
      if (!b.magnify) continue;
      if (modelScale !== 'visible') {
        b.magnify(1);
        continue;
      }
      b.node.getWorldPosition(scratchV);
      const across = (b.realExtent ?? 0) * b.node.getWorldScale(scratchS).x * perUnit(scratchV.distanceTo(camera.position));
      b.magnify(across > 0 && across < MODEL_MIN_PX ? MODEL_MIN_PX / across : 1);
    }
  }

  /**
   * The Studio's outline editor on a prism volume (see AstroSceneApi.editOutline).
   * @param {string | null} id
   * @param {AstroOutlineEditOptions} [opts]
   */
  function editOutline(id, opts = {}) {
    if (id === null) {
      outlineEdit?.editor.dispose();
      outlineEdit = null;
      requestFrame();
      return;
    }
    const base = () => {
      const b = world?.objects.get(id);
      if (!b) return null;
      const h = b.config?.height;
      const y0 = Array.isArray(h) && Number.isFinite(Number(h[0])) ? Number(h[0]) : 0;
      return { b, y0 };
    };
    if (outlineEdit && outlineEdit.id !== id) editOutline(null);
    if (!outlineEdit) {
      const editor = createOutlineEditor({
        wrap,
        project: (p) => {
          const s = base();
          if (!s) return null;
          s.b.node.updateWorldMatrix(true, false);
          const v = s.b.node.localToWorld(new Vector3(p[0], s.y0, p[1])).project(rig.camera);
          if (v.z > 1 || v.z < -1) return null;
          return { x: ((v.x + 1) / 2) * cssW, y: ((1 - v.y) / 2) * cssH };
        },
        ground: (x, y) => {
          const s = base();
          if (!s) return null;
          const node = s.b.node;
          node.updateWorldMatrix(true, false);
          const origin = node.localToWorld(new Vector3(0, s.y0, 0));
          const up = node.localToWorld(new Vector3(0, s.y0 + 1, 0)).sub(origin).normalize();
          const g = rayPlane(screenRay(rig.keys, rig.projection, x, y, cssW, cssH), origin.toArray(), up.toArray(), 0.02);
          if (!g) return null;
          const local = node.worldToLocal(new Vector3(g[0], g[1], g[2]));
          return [Number(local.x.toPrecision(6)), Number(local.z.toPrecision(6))];
        },
        onChange: (outline, done) => {
          const s = base();
          // the prism follows at once (one object rebuilt); the Studio commits when done
          if (s) patch({ objects: { [id]: { ...s.b.config, outline } } });
          outlineEdit?.opts.onChange?.(outline, done);
        },
        onExit: () => outlineEdit?.opts.onExit?.(),
        onSelectCorner: (i) => outlineEdit?.opts.onSelectCorner?.(i)
      });
      outlineEdit = { id, editor, opts };
      const s = base();
      editor.set(opts.outline ?? (Array.isArray(s?.b.config?.outline) ? s.b.config.outline : []), { snap: opts.snap, draw: opts.draw });
    } else {
      // the same prism: new options (draw again, another snap) start over; else the form's outline
      const s = base();
      const next = opts.outline ?? (Array.isArray(s?.b.config?.outline) ? s.b.config.outline : []);
      if (opts.draw !== outlineEdit.opts.draw || opts.snap !== outlineEdit.opts.snap) outlineEdit.editor.set(next, { snap: opts.snap, draw: opts.draw });
      else outlineEdit.editor.sync(next);
      outlineEdit.opts = opts;
    }
    requestFrame();
  }

  function applyClock() {
    const key = JSON.stringify(cfg.clock ?? null);
    if (key === clockCfg) return;
    clockCfg = key;
    const c = cfg.clock && typeof cfg.clock === 'object' ? cfg.clock : {};
    // (an offset that follows a key or an entity arrives through setClock; in the config it is then null)
    if (!sceneClock.set({ date: c.date ?? 'now', rate: c.rate ?? 'live', offset: typeof c.offset === 'number' ? c.offset : 0 }, performance.now())) {
      lcardsLog.warn(`[Astrometrics] clock: could not read ${JSON.stringify(c)} (date: now or an ISO date; rate: live or days per second)`);
    }
    dateNow = sceneClock.date(performance.now());
    options.onClock?.(clockState());
  }

  /** The clock now, for the time slider and the card */
  function clockState() {
    return { date: dateNow, rate: sceneClock.rate, running: sceneClock.running, offset: sceneClock.offset };
  }

  /** The start view: by name, else the first; null with no views */
  function startView() {
    const cam = cfg.camera ?? {};
    const name = cam.view !== undefined && views[cam.view] ? cam.view : Object.keys(views)[0];
    return name ? views[name] : null;
  }

  /** @type {string | null} the named view the camera was last sent to (the start view, then every fly-to by name) */
  let viewNow = null;

  /** Initial camera from the config (the start view, else framing the bounds) */
  function initialView() {
    const view = startView();
    viewNow = Object.keys(views).find((name) => views[name] === view) ?? null;
    applyViewOptions();
    // set in the start view's own frame, where its target is exact
    if (world && view) setFrame(refFrame(view.target), false);
    const b = world?.bounds;
    const c = b ? toCurrent([b.center.x, b.center.y, b.center.z], ROOT) : [0, 0, 0];
    // A named view that leaves out yaw faces north; with no view, frame the bounds at an angle
    const base = { ...DEFAULT_KEYS, tx: c[0], ty: c[1], tz: c[2], distance: (b?.radius ?? 100) * 2.8 * unitOf(ROOT), ...(view ? { yaw: 0 } : {}) };
    rig.set({ ...base, ...viewKeys(view) }, view?.projection === 'orthographic' ? 'orthographic' : 'perspective');
    home = { keys: { ...rig.keys }, projection: rig.projection, frame: world?.frames.current ?? ROOT, ref: typeof view?.target === 'string' ? view.target : null };
  }

  // Frames (systems at true scale, frames.js) ------------------------------

  /** @param {string | undefined | null} frame - world units per unit of it, now */
  function unitOf(frame) {
    return world ? world.frames.unit(frame ?? ROOT) : 1;
  }

  /**
   * A position in `frame`'s units, in the current frame's.
   * @param {number[]} p
   * @param {string} frame
   */
  function toCurrent(p, frame) {
    return world ? world.frames.convert(p, frame, world.frames.current) : [p[0], p[1], p[2]];
  }

  /**
   * The frame a target is in: a point's system, else the scene's (a literal is in scene units).
   * @param {any} ref
   */
  function refFrame(ref) {
    return typeof ref === 'string' ? (world?.places.defs.get(ref)?._system ?? ROOT) : ROOT;
  }

  /**
   * A target (a point id, or [x, y, z] in scene units) where it is now.
   * @param {any} ref
   * @returns {Vector3 | null}
   */
  function resolveRef(ref) {
    if (!world) return null;
    if (Array.isArray(ref)) {
      if (!(ref.length >= 3 && ref.every(Number.isFinite))) return null;
      const [x, y, z] = toCurrent(ref, ROOT);
      return new Vector3(x, y, z);
    }
    return world.places.resolve(ref);
  }

  /**
   * A view's keys now: its target, and its distance in the target's units.
   * @param {any} view
   */
  function viewKeys(view) {
    const k = viewToKeys(view, resolveRef);
    if (k.distance !== undefined) k.distance *= unitOf(refFrame(view?.target));
    Object.assign(k, overKeys(view, k));
    return k;
  }

  /**
   * A view's `over`: the yaw and the tilt that put the camera on the line from the target
   * through that point, so a place on a globe faces the camera. Nothing while the point has no place.
   * @param {any} view @param {Partial<import('./camera-rig.js').CameraKeys>} [k] - the view's keys so far (its target)
   * @returns {{ yaw?: number, tilt?: number }}
   */
  function overKeys(view, k = {}) {
    if (view?.over === undefined || view.over === null) return {};
    const p = resolveRef(view.over);
    if (!p) return {};
    const dx = p.x - (k.tx ?? rig.keys.tx), dy = p.y - (k.ty ?? rig.keys.ty), dz = p.z - (k.tz ?? rig.keys.tz);
    const length = Math.hypot(dx, dy, dz);
    if (!(length > 1e-9)) return {};
    return { yaw: (Math.atan2(dx, dz) * 180) / Math.PI, tilt: (Math.asin(Math.max(-1, Math.min(1, dy / length))) * 180) / Math.PI };
  }

  /**
   * The limits (scene units in the config) in the current frame's units.
   * @param {import('./camera-rig.js').CameraLimits} l
   * @returns {import('./camera-rig.js').CameraLimits}
   */
  /** An endless map is on the scene and the config sets no target limit: the map's world is the limit */
  let roam = false;
  /** @type {string | null} the map and box the target is held in now */
  let roamKey = null;
  /**
   * The part of the world the camera shows of the map on show, in degrees. null when no map shows (a globe
   * does); undefined while that is changing: the camera flies, or one map fades into another.
   * @returns {{ w: number, s: number, e: number, n: number } | null | undefined}
   */
  function mapView() {
    if (rig.flying) return undefined;
    /** @type {any} */
    let best = null;
    let most = 0.02;
    for (const b of world?.list ?? []) {
      if (b.type !== 'map' || !(/** @type {any} */ (b).viewBounds) || b.config?.visible === false) continue;
      for (const e of live.values()) if (e.id === b.id && e.key === 'opacity' && e.value !== e.to) return undefined;
      const alpha = Math.min(ctx.objectAlpha?.(b.id) ?? 1, fader.alphas.get(b.id) ?? 1);
      if (alpha > most) { best = b; most = alpha; }
    }
    // (a map that shows and has not looked at its view yet says so: the list waits for it)
    return best ? best.viewBounds() ?? undefined : null;
  }

  /** Hold the camera's target inside the world of the endless map that shows (its own `targetBox`). */
  function roamLimit() {
    /** @type {any} */
    let best = null;
    let most = 0.5;
    for (const b of world?.list ?? []) {
      if (b.type !== 'map' || b.config?.endless !== true || !(/** @type {any} */ (b).targetBox)) continue;
      const alpha = Math.min(ctx.objectAlpha?.(b.id) ?? 1, fader.alphas.get(b.id) ?? 1);
      if (alpha > most) { best = b; most = alpha; }
    }
    const box = best?.targetBox() ?? null;
    const key = box ? `${best.id}|${box.x.map(Math.round)}|${box.z.map(Math.round)}` : '';
    if (key === roamKey) return;
    roamKey = key;
    rig.limits = { ...rig.limits, target: box };
  }

  function limitsNow(l) {
    if (!world || world.frames.current === ROOT) return l;
    const k = unitOf(ROOT);
    const t = l.target;
    /** @type {import('./camera-rig.js').TargetLimit | null} */
    let target = t;
    if (t && 'radius' in t) target = { center: /** @type {[number, number, number]} */ (toCurrent(t.center, ROOT)), radius: t.radius * k };
    else if (t) {
      /** @type {{ x?: [number, number], y?: [number, number], z?: [number, number] }} */
      const box = {};
      /** @type {const} */ (['x', 'y', 'z']).forEach((a, i) => {
        const r = t[a];
        if (!r) return;
        const ends = r.map((v) => toCurrent(i === 0 ? [v, 0, 0] : i === 1 ? [0, v, 0] : [0, 0, v], ROOT)[i]);
        box[a] = [Math.min(ends[0], ends[1]), Math.max(ends[0], ends[1])];
      });
      target = box;
    }
    return { ...l, distance: [l.distance[0] * k, l.distance[1] * k], target };
  }

  /**
   * Make `next` the current frame: the scene re-based once (frames.js), the
   * camera's keys and a running fly-to converted with it (`convert`), so the
   * picture does not move.
   * @param {string} next
   * @param {boolean} [convert]
   */
  function setFrame(next, convert = true) {
    if (!world || !world.frames.nested || !world.frames.frames.has(next) || next === world.frames.current) return;
    const f = world.frames;
    const from = f.current;
    f.current = next;
    f.place();
    world.scene.updateMatrixWorld(true);
    world.rebased();
    frameChanges++;
    if (!convert) {
      rig.limits = limitsNow(baseLimits);
      roamKey = null;
      return;
    }
    /** @param {number[]} p */
    const point = (p) => f.convert(p, from, next);
    // a fly-to landing on a point lands on it exactly as the new frame sees it
    let target = null;
    if (flyRef && flyRef.fly === rig.fly) {
      const p = flyRef.ref !== undefined ? resolveRef(flyRef.ref) : null;
      const q = p ? [p.x, p.y, p.z] : flyRef.pos ? f.convert(flyRef.pos, flyRef.frame, next) : null;
      if (q) target = { tx: q[0], ty: q[1], tz: q[2] };
    }
    rig.rebase(point, f.ratio(from, next), target);
    // the followed point as the new frame sees it: exactly on it after landing
    if (follow) {
      const p = resolveRef(follow.id);
      follow.last = p ? p.toArray() : null;
      if (p && !rig.fly) Object.assign(rig.keys, { tx: p.x, ty: p.y, tz: p.z });
    }
    rig.limits = limitsNow(baseLimits);
    roamKey = null;
    if (lastCamera) lastCamera.fromArray(point(lastCamera.toArray()));
  }

  /** The camera's frame for where it is now (each frame, before it is placed) */
  function followFrame() {
    if (!world || !world.frames.nested || frameHold) return;
    const next = world.frames.pick(cameraPose(rig.keys).position);
    if (next !== world.frames.current) setFrame(next);
  }

  /**
   * Fly the rig, remembering what the flight lands on (see flyRef). A target
   * in a system the camera is not in yet: the camera moves into that frame
   * first and reads the target there, exactly (seen from a galaxy in light
   * years, a station a few km away would be some km off).
   * @param {() => Partial<import('./camera-rig.js').CameraKeys>} keys - the landing keys, current frame (read after that move)
   * @param {{ ref?: any, pos?: number[], frame?: string }} target - a point id, or a position in `frame`'s units (default the current frame's)
   * @param {Parameters<CameraRig['flyTo']>[1]} opts
   */
  function fly(keys, target, opts) {
    const f = world?.frames;
    const at = target.frame ?? f?.current ?? ROOT;
    if (f) {
      const into = target.ref !== undefined ? refFrame(target.ref) : at;
      if (into !== f.current && f.chain(into).some((x) => x.id === f.current)) setFrame(into);
    }
    const done = rig.flyTo(keys(), opts);
    flyRef = rig.fly ? { fly: rig.fly, frame: at, ...(target.ref !== undefined ? { ref: target.ref } : {}), ...(target.pos ? { pos: target.pos } : {}) } : null;
    // A flight to a point follows it (read now, as keys() just did); any other lets go
    if (typeof target.ref === 'string') startFollow(target.ref);
    else letGo();
    return done;
  }

  /** @param {string} id */
  function startFollow(id) {
    const p = cfg.camera?.follow === false ? null : resolveRef(id);
    if (!p) { letGo(); return; }
    follow = { id, last: p.toArray(), moving: false, landing: rig.fly };
    rig.zoomAbout = false;
  }

  function letGo() {
    // the followed point's highlight goes with it
    if (follow && selected === follow.id) select(null);
    follow = null;
    rig.zoomAbout = false;
  }

  /**
   * Keep the target on the followed point (after the layout placed it this
   * frame): move the target, or a running fly-to's landing target, by how
   * far the point moved since last frame. True when the target moved.
   */
  function stepFollow() {
    if (!follow || !world) return false;
    const p = world.places.get(follow.id);
    if (!p) { letGo(); return false; }
    const q = [p.x, p.y, p.z];
    const prev = follow.last;
    follow.last = q;
    if (!prev) return false;
    const d = [q[0] - prev[0], q[1] - prev[1], q[2] - prev[2]];
    if (d[0] === 0 && d[1] === 0 && d[2] === 0) return false;
    if (!follow.moving) {
      follow.moving = true;
      // wheel and pinch zoom about the point from now on (toward the cursor would leave it)
      rig.zoomAbout = true;
    }
    rig.moveTarget(d, { from: !rig.fly || rig.fly !== follow.landing });
    return true;
  }

  /**
   * The scene's extent for the default target limit: the objects' bounds,
   * grown to take in every labelled point and every view target; and its
   * smallest object (the default nearest distance).
   * @returns {{ center: [number, number, number], radius: number, smallest?: number } | undefined}
   */
  function sceneSphere() {
    if (!world) return undefined;
    const c = world.bounds.center;
    let r = world.bounds.radius;
    /** @param {Vector3 | null | undefined} p */
    const take = (p) => { if (p) r = Math.max(r, p.distanceTo(c)); };
    for (const it of world.labels) take(world.places.get(it.id));
    const vs = cfg.camera?.views && typeof cfg.camera.views === 'object' ? Object.values(cfg.camera.views) : [];
    for (const v of vs) if (v && typeof v === 'object' && v.target !== undefined) take(world.places.resolve(v.target));
    let smallest = Infinity;
    for (const b of world.list) {
      const rb = bounds.world(b).radius;
      if (rb > 0) smallest = Math.min(smallest, rb);
    }
    return { center: [c.x, c.y, c.z], radius: r, ...(Number.isFinite(smallest) ? { smallest } : {}) };
  }

  /** Object types travel slows down near (solid things you could fly into) */
  const SOLID = new Set(['sphere', 'model', 'cube']);

  /**
   * Distance from `position` to the nearest solid object's bounds that the
   * camera is outside of (the rig's travelReach): fly forward slows as it
   * nears a planet or a station, as a step of half that distance.
   * @param {number[]} position - current frame
   */
  function nearestSolid(position) {
    if (!world) return Infinity;
    const at = new Vector3(position[0], position[1], position[2]);
    let best = Infinity;
    for (const b of world.list) {
      if (!SOLID.has(b.config.type) || world.outer.get(b)?.visible === false) continue;
      const { center, radius } = bounds.world(b);
      const d = at.distanceTo(center) - radius;
      if (d > 0) best = Math.min(best, d);
    }
    return best;
  }
  rig.travelReach = nearestSolid;

  /** What the current view sets for itself: its `drag` and its `limits`, else the camera's */
  function applyViewOptions() {
    applyDragMode();
    if (world && viewLimits() !== limitsOf) applyLimits();
  }

  /** The current view's own `limits` */
  const viewLimits = () => { const own = viewNow ? views[viewNow]?.limits : undefined; return own && typeof own === 'object' ? own : null; };

  /** The camera's limits, with the parts the current view has of its own */
  function applyLimits() {
    limitsOf = viewLimits();
    const own = { ...cfg.camera?.limits, ...limitsOf };
    // measured in the scene's own frame (a new world is built in it), used in the current one
    // a map with no edge is there wherever the camera goes: the target is not held near the scene but inside
    // the map's world (roamLimit, each frame: the map that shows decides), unless the config says where
    roam = own.target === undefined && (world?.list ?? []).some((b) => b.type === 'map' && b.config?.endless === true);
    roamKey = null;
    baseLimits = parseLimits(roam ? { ...own, target: false } : own, sceneSphere());
    rig.limits = limitsNow(baseLimits);
  }

  /** What a one-finger drag does: the current view's own `drag`, else the camera's */
  function applyDragMode() {
    const own = viewNow ? views[viewNow]?.drag : undefined;
    rig.dragMode = (own === 'pan' || own === 'orbit' ? own : cfg.camera?.drag) === 'pan' ? 'pan' : 'orbit';
  }

  /** Camera options that need no new view: pan and drag modes, zoom, limits */
  function applyCameraOptions() {
    const cam = cfg.camera ?? {};
    rig.panMode = cam.pan === 'ground' ? 'ground' : 'screen';
    applyDragMode();
    rig.zoomTo = cam.zoom_to === 'target' ? 'target' : 'cursor';
    rig.zoomStep = num(cam.zoom_step, 2) > 1 ? num(cam.zoom_step, 2) : 2;
    rig.wheelMode = cam.wheel === 'zoom' || cam.wheel === 'pan' ? cam.wheel : 'auto';
    const ts = Math.max(0, num(cfg.time_scale, 1));
    if (ts !== timeScaleCfg) timeScale = timeScaleCfg = ts;
    if (cam.follow === false) letGo();
    applyLimits();
  }

  /** @type {{ effects?: Promise<void>, models?: Promise<void>, layers?: Promise<void>, maps?: Promise<void>, overlays?: Promise<void> }} the lazy chunks loading */
  const chunkLoads = {};
  /** Bumped per waiting build, so only the last one builds when the chunks arrive */
  let chunkWait = 0;

  /**
   * The lazy chunks this config needs that are not in yet (a failed load
   * leaves null: the scene builds without them).
   * @returns {Promise<void>[]}
   */
  /** @type {Map<string, string[]>} the points an object added after the build (a map's place names), by object id */
  const objectPointIds = new Map();

  /** A point's config as the scene has it now @param {string} id */
  const pointConfig = (id) => world?.places.configs.get(id) ?? (Array.isArray(cfg.points) ? cfg.points.find((/** @type {any} */ p) => p && String(p.id) === id) : null) ?? null;

  /**
   * A point that stands where another point stands: `latlon: { point }`, or `{ point_key }` for the
   * point a console key names (the selected place). The scene reads its place from that point.
   * @param {any} def - a point config
   */
  const isStandIn = (def) => !!def?.latlon && typeof def.latlon === 'object' && !Array.isArray(def.latlon)
    && ((typeof def.latlon.point === 'string' && def.latlon.point !== '') || (typeof def.latlon.point_key === 'string' && def.latlon.point_key !== ''));

  /**
   * A point's latitude and longitude: typed, its entity's (the card sends those), or the
   * point's it stands in for (a few steps at the most: a ring of stand-ins has no place).
   * @param {string} id @param {number} [depth] @returns {number[] | null}
   */
  const pointLatLon = (id, depth = 0) => {
    const def = pointConfig(id);
    if (isStandIn(def)) return depth < 8 ? latlonOf(def.latlon, depth + 1) : null;
    const at = Array.isArray(def?.latlon) ? def.latlon : boundValues.get(id)?.latlon;
    return Array.isArray(at) && Number.isFinite(+at[0]) && Number.isFinite(+at[1]) ? [+at[0], +at[1]] : null;
  };

  /**
   * A map's centre: [lat, lon] as written, or the place of a point (`{ point }`, or
   * `{ point_key }` for a console key that holds the point's id, with `point` for when
   * the key has no value). null: not known (yet).
   * @param {any} spec @param {number} [depth]
   * @returns {number[] | null}
   */
  function latlonOf(spec, depth = 0) {
    if (Array.isArray(spec)) return spec;
    if (!spec || typeof spec !== 'object') return null;
    // the point the key names; `point` when the key has no value (or there is no key)
    const named = typeof spec.point_key === 'string' && spec.point_key ? options.consoleValue?.(spec.point_key, typeof spec.console === 'string' ? spec.console : undefined) : null;
    const beside = typeof spec.point === 'string' && spec.point ? spec.point : null;
    // (a key that names a point with no place yet, such as an alert's before its areas are in, leaves the point beside it)
    const at = typeof named === 'string' && named ? pointLatLon(named, depth) : null;
    return at ?? (beside ? pointLatLon(beside, depth) : null);
  }

  /**
   * What each pointer says of how far its point is: on a map, from the middle of the view to the
   * point over the ground, in kilometres (a great circle, whatever the map's scale there).
   */
  function pointerDistances() {
    if (!world) return;
    const middle = new Vector3();
    /** @type {Map<string, number[] | null>} the middle of the view on each map, [lon, lat] */
    const seen = new Map();
    for (const it of world.labels) {
      if (!it.pointer) continue;
      /** @type {string | undefined} */
      let text;
      const host = /** @type {any} */ (it.pointer.distance && it.host ? world.objects.get(it.host) : null);
      if (host?.lonLatAt) {
        if (!seen.has(host.id)) {
          const on = host.placeNode ?? host.node;
          on.updateWorldMatrix(true, false);
          on.worldToLocal(middle.set(rig.keys.tx, rig.keys.ty, rig.keys.tz));
          seen.set(host.id, host.lonLatAt(middle.x, middle.z));
        }
        const from = seen.get(host.id), to = pointLatLon(it.id);
        if (from && to) text = `${Math.round(greatCircleKm(from[1], from[0], to[0], to[1])).toLocaleString('en')} KM`;
      }
      /** @type {any} */ (it).away = text;
    }
  }

  /** @type {Map<string, string>} where each stand-in point was last put (its latlon as text) */
  const standInAt = new Map();

  /**
   * Put every stand-in point where the point it names stands now. When the one the camera's
   * view targets moved (another place was selected), the camera flies to it: a pan across the
   * map, wherever the camera was left. The first placing of a build is no move.
   * @param {boolean} [first] - a new world: place them, fly nowhere
   */
  function refreshStandIns(first = false) {
    if (!world) return;
    if (first) standInAt.clear();
    /** @type {string | null} */
    let fly = null;
    let turn = false;
    for (const [id, def] of world.places.configs) {
      if (!isStandIn(def)) continue;
      const at = pointLatLon(id);
      const key = JSON.stringify(at);
      const was = standInAt.get(id);
      if (was === key) continue;
      standInAt.set(id, key);
      world.places.setPosition(id, 'latlon', at);
      if (first || was === undefined || was === 'null' || !at || !viewNow) continue;
      if (views[viewNow]?.target === id) fly = id;
      else if (views[viewNow]?.over === id) turn = true;
    }
    if (fly) flyTarget(fly);
    else if (turn && ready) {
      // (the globe turns to the new place: the angle changes, the target and the distance stay)
      const v = views[/** @type {string} */ (viewNow)];
      const over = () => overKeys(v, v.target !== undefined ? viewToKeys({ target: v.target }, resolveRef) : {});
      const keys = () => ({ ...landing(), ...over() });
      if (Object.keys(over()).length) flyKeys(keys, { ref: v.target }, { duration: num(cfg.camera?.fly_duration, 1600), ease: cfg.camera?.ease });
    }
  }

  /**
   * What a running flight lands on (nothing with none): the flight that takes over from it
   * keeps that angle and distance, not the ones the camera passes at this moment.
   * @returns {Partial<import('./camera-rig.js').CameraKeys>}
   */
  const landing = () => (rig.fly ? { ...rig.fly.to } : {});

  /**
   * Fly the camera's target to a point and follow it there, keeping the angle and the distance
   * the camera has (or was flying to): what a view does when the point it targets is moved to
   * another place.
   * @param {string} id
   */
  function flyTarget(id) {
    if (!ready || !resolveRef(id)) return;
    flyKeys(() => { const p = resolveRef(id); return p ? { ...landing(), tx: p.x, ty: p.y, tz: p.z } : {}; }, { ref: id }, { duration: num(cfg.camera?.fly_duration, 1600), ease: cfg.camera?.ease });
  }

  /** fly(), by a name that the loops above can use beside their own `fly` @type {typeof fly} */
  const flyKeys = (keys, target, opts) => fly(keys, target, opts);

  /** @type {Map<string, number>} a zone point's radius on the ground, metres (the card reads the entity) */
  const zoneRadii = new Map();

  /**
   * The zone rings on a map: every point standing on it with `zone_radius` whose place and
   * radius are known.
   * @param {string} objectId
   * @returns {{ id: string, lat: number, lon: number, metres: number }[]}
   */
  function zoneRings(objectId) {
    const out = [];
    for (const [id, metres] of zoneRadii) {
      const def = pointConfig(id);
      if (!def || def.zone_radius !== true || String(def.object ?? '') !== objectId) continue;
      // (whether the point shows now: a `visible` that follows a key is not written into its config)
      if ((pointAlpha.get(id) ?? 1) <= 0) continue;
      const at = pointLatLon(id);
      if (at && metres > 0) out.push({ id, lat: at[0], lon: at[1], metres });
    }
    return out;
  }

  /** @param {Record<string, number | null>} radii - by point id; null: none */
  function setZoneRadii(radii) {
    for (const [id, m] of Object.entries(radii ?? {})) {
      if (typeof m === 'number' && m > 0) zoneRadii.set(id, m); else zoneRadii.delete(id);
    }
    requestFrame();
  }

  /** Whether a map's centre follows a point that is no longer where the map was built @param {any} b */
  const centreMoved = (b) => b.centreSeen !== undefined && !Array.isArray(b.config?.latlon) && JSON.stringify(latlonOf(b.config.latlon)) !== b.centreSeen;

  /** A look at the maps' centres is coming */
  let centresDue = false;
  /** A map whose centre moved was left as it is, because it did not show */
  let centresWait = false;
  /**
   * An object gave its points again (an alert was selected: its middle is a point from the next frame
   * on, after the key that names it): the maps centred on one of them are built again. Not at once:
   * this runs inside a frame, which goes through the objects a rebuild would replace.
   */
  function centresLater() {
    if (centresDue || !world?.list.some(centreMoved)) return;
    centresDue = true;
    queueMicrotask(() => { centresDue = false; refreshCentres(); });
  }

  /** A map whose centre follows a point: built again when that place changed (the selected place, a zone that moved) */
  function refreshCentres() {
    if (!world) return;
    const w = world;
    // (first the points that stand in for another: a map may be centred on one)
    refreshStandIns();
    centresWait = false;
    for (const b of [...w.list]) {
      if (!centreMoved(b)) continue;
      // A map that does not show (of a level the console is not at) loads and draws nothing: it is built
      // again when it shows (the frame looks, centresWait). Selecting a place built two such maps again
      // at once, for nobody to see, in the frame the selection had to answer in (2026-12-31).
      if (!onShow(b)) { centresWait = true; continue; }
      if (w.rebuildObject(b.id, b.config)) {
        objectBuilds++;
        const nb = w.objects.get(b.id);
        if (nb) sizeObject(nb);
        for (const e of live.values()) if (e.id === b.id) applyLive(e);
      }
    }
    requestFrame();
  }

  /**
   * Points an object adds after the world is built (a map's place names, once its
   * tiles are in): they replace the ones it added before, without a rebuild.
   * @param {string} objectId
   * @param {any[]} defs - point configs, as a builder's `points`
   */
  function setObjectPoints(objectId, defs) {
    if (!world) return;
    const w = world;
    // a point that stays (a name still in view) keeps its label: only its place is replaced
    const staying = new Set(defs.map((d) => String(d.id)));
    for (const id of objectPointIds.get(objectId) ?? []) {
      if (staying.has(id)) continue;
      w.places.defs.delete(id);
      w.places.configs.delete(id);
      labels.removeItem(id);
      const i = w.labels.findIndex((l) => l.id === id);
      if (i >= 0) w.labels.splice(i, 1);
    }
    const ids = [];
    for (const given of defs) {
      const def = { ...given, id: String(given.id) };
      w.places.replaceDef(def.id, def);
      // (a point with nothing to show is the object's too: it goes when the object no longer gives it)
      ids.push(def.id);
      const item = makeLabelItem(def, cfg.labels, cssColor);
      if (!item) continue;
      labels.upsertItem(item);
      if (item.marker !== 'none') drawMarker(item);
      // (the label layer may hold the world's own list: only add what is not there)
      if (!w.labels.some((l) => l.id === def.id)) w.labels.push(item);
    }
    for (const [id, maker] of pointMaker) if (maker === objectId) pointMaker.delete(id);
    for (const id of ids) pointMaker.set(id, objectId);
    objectPointIds.set(objectId, ids);
    w.places.invalidate();
    // (a point that stands in for one of these, an alert's centre, moves with it)
    refreshStandIns();
    // (and so does a map centred on it)
    centresLater();
    requestFrame();
  }

  function missingChunks() {
    const want = [];
    if (usesEffects(cfg) && ctx.effects === undefined) {
      want.push(chunkLoads.effects ??= import('./effects/index.js').then((m) => { ctx.effects = m; }, (error) => {
        lcardsLog.warn('[Astrometrics] could not load the scene effects:', error);
        ctx.effects = null;
      }));
    }
    if (usesModels(cfg) && ctx.models === undefined) {
      want.push(chunkLoads.models ??= import('./model/index.js').then((m) => { ctx.models = m; }, (error) => {
        lcardsLog.warn('[Astrometrics] could not load the model loader:', error);
        ctx.models = null;
      }));
    }
    if (usesMap(cfg) && ctx.maps === undefined) {
      want.push(chunkLoads.maps ??= import('./map/index.js').then((m) => {
        ctx.maps = m;
        // the one adapter for this scene (a test or the docs give their own)
        ctx.mapTiles ??= m.createMapTiles({ hass: () => hass });
      }, (error) => {
        lcardsLog.warn('[Astrometrics] could not load the map:', error);
        ctx.maps = null;
      }));
    }
    if (usesOverlays(cfg) && /** @type {any} */ (ctx).overlays === undefined) {
      want.push(chunkLoads.overlays ??= import('./overlays/index.js').then((m) => {
        /** @type {any} */ (ctx).overlays = m;
        // the one entity feed for this scene (a test or the docs give their own)
        ctx.geo ??= m.createGeoFeed(() => hass);
      }, (error) => {
        lcardsLog.warn('[Astrometrics] could not load the overlays:', error);
        /** @type {any} */ (ctx).overlays = null;
      }));
    }
    if (usesLayers(cfg) && ctx.layers === undefined) {
      want.push(chunkLoads.layers ??= import('./layers/index.js').then((m) => { ctx.layers = m; }, (error) => {
        lcardsLog.warn('[Astrometrics] could not load the sphere layers:', error);
        ctx.layers = null;
      }));
    }
    return want;
  }

  function build() {
    // the camera's keys are in this frame's units: a rebuild keeps it (or converts them to the scene's)
    const before = world?.frames;
    const keepFrame = before?.current ?? ROOT;
    world?.dispose();
    world = null;
    ready = false;
    ctx.places = null;
    // A nebula (or another noise effect) needs the effects chunk, a model the model chunk: build once they are in
    const want = missingChunks();
    if (want.length) {
      const gen = ++chunkWait;
      Promise.all(want).then(() => { if (!disposed && gen === chunkWait) build(); });
      return;
    }
    // The sky clock runs for sky points and paths, and for label templates that read sky.*
    usesSky = (Array.isArray(cfg.points) && cfg.points.some((p) => p?.sky || /\bsky\./.test(JSON.stringify(p?.text ?? p?.label ?? ''))))
      || (Array.isArray(cfg.objects) && cfg.objects.some((o) => o?.sky));
    usesClock = (Array.isArray(cfg.points) && cfg.points.some((p) => p?.body !== undefined || p?.satellite !== undefined))
      || (Array.isArray(cfg.objects) && cfg.objects.some((o) => o?.body !== undefined || o?.orbit !== undefined || o?.type === 'satellites'))
      || (usesSky && !!cfg.clock)
      // a catalogue layer shows the frame for the scene date
      || catalogueLayers(cfg).length > 0;
    usesDates = Array.isArray(cfg.objects) && cfg.objects.some((o) => o?.type === 'areas');
    applyClock();
    applyModelScale();
    if (usesSky) refreshSky();
    // a look in the config (the card sends one that follows an entity)
    const named = parseLook(cfg.look);
    if (named) showLook(named);
    objectPointIds.clear();
    world = buildScene(cfg, ctx, { cssColor });
    builds++;
    builtLater.clear();
    // How much each point shows, from the config this build read: a patch that came while a chunk
    // was still loading only wrote the config, so its hidden points would all show (2026-12-28)
    pointAlpha.clear();
    for (const p of Array.isArray(cfg.points) ? cfg.points : []) if (p && p.id !== undefined) setPointAlpha(String(p.id), p);
    // a followed point is read afresh in the new world (no jump from the old one)
    if (follow) follow.last = null;
    labels.snap = cfg.labels?.snap === true;
    labels.setSelectedLook(cfg.labels?.selected);
    labels.setPointerLook({ ...cfg.labels?.pointer, color: cfg.labels?.pointer?.color ? cssColor(cfg.labels.pointer.color, 'var(--lcards-moonlight)') : null });
    labels.setItems(world.labels);
    syncCards();
    for (const it of world.labels) if (it.marker !== 'none') drawMarker(it);
    labels.select(selected);
    showBox();
    showMeasure();
    // What the card resolved before this build (templates, state colours, entity positions) stays
    for (const [id, v] of labelValues) labels.style(id, v);
    for (const [id, forms] of boundValues) for (const [form, value] of Object.entries(forms)) world.places.setPosition(id, /** @type {any} */ (form), value);
    refreshStandIns(true);
    for (const b of world.list) for (const f of b.gridFaces) {
      const u = f.userData.uniforms;
      f.userData.baseWidths ??= [u.uWidthMinor.value, u.uWidthMajor.value];
    }
    applyCameraOptions();
    if (keepFrame !== ROOT) {
      if (world.frames.frames.has(keepFrame)) setFrame(keepFrame, false);
      else if (before) rig.rebase((p) => before.convert(p, keepFrame, ROOT), before.ratio(keepFrame, ROOT));
    }
    views = cfg.camera?.views && typeof cfg.camera.views === 'object' ? cfg.camera.views : {};
    // Only a new start view moves the camera: adding or editing other views
    // (the Studio capturing one) leaves it where it is
    const key = JSON.stringify(startView());
    if (key !== cameraKey) {
      cameraKey = key;
      initialView();
    }
    resize();
    // a new world starts at its config's sizes: put the live values back
    for (const e of live.values()) applyLive(e);
    // Compile and upload off the frame (the first draw would stall otherwise)
    const r = renderer;
    const w = world;
    if (!r) return;
    rig.apply();
    r.compileAsync(w.scene, rig.camera).catch(() => {}).then(() => {
      if (disposed || world !== w) return;
      ready = true;
      if (pendingFly) {
        const [view, opts] = pendingFly;
        pendingFly = null;
        flyTo(view, opts);
      }
      requestFrame();
    });
  }

  /**
   * An object's px-sized parts at the canvas size: line widths, its own star
   * field (a galaxy's stars), grid line widths. On a resize and on a rebuilt
   * object (left at their 1 px defaults, a galaxy's stars would each cover
   * the view).
   * @param {import('./objects/common.js').BuiltObject} b
   */
  function sizeObject(b) {
    for (const l of b.lines) l.setResolution(cssW, cssH);
    b.field?.setResolution(cssW, cssH, dpr);
    for (const f of b.gridFaces) {
      const u = f.userData.uniforms;
      f.userData.baseWidths ??= [u.uWidthMinor.value, u.uWidthMajor.value];
      const [minor, major] = f.userData.baseWidths;
      u.uWidthMinor.value = minor * dpr;
      u.uWidthMajor.value = major * dpr;
    }
  }

  function resize() {
    // the layout size, not the bounding box: a CSS transform (a dialog opening from 0.8 scale, as the
    // Studio's does) shrinks the box, and no resize follows when it ends, so the canvas stayed small
    // and stretched while the labels sat at its small size
    const rect = wrap.getBoundingClientRect();
    cssW = Math.max(1, wrap.clientWidth || rect.width || 1);
    cssH = Math.max(1, wrap.clientHeight || rect.height || 1);
    dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    rig.aspect = cssW / cssH;
    if (world) {
      for (const b of world.list) sizeObject(b);
      for (const f of [world.stars?.field, world.dust?.field]) f?.setResolution(cssW, cssH, dpr);
      boxLine?.setResolution(cssW, cssH);
      measureLine?.setResolution(cssW, cssH);
    }
    labels.invalidateSizes();
    requestFrame();
  }

  function requestFrame() {
    if (disposed || failed) return;
    if (!onScreen || document.hidden) { pending = true; return; }
    if (!raf) raf = requestAnimationFrame(frame);
  }

  /** @param {number} now */
  function frame(now) {
    raf = 0;
    if (disposed || failed || !world || !ready || !renderer) return;
    if (!onScreen || document.hidden) { pending = true; return; }
    pending = false;
    const dt = last ? Math.min(100, now - last) : 0;
    last = now;
    let moving = false;
    // the scene date: real bodies turn and move whatever time_scale is (performance.now(), the clock's
    // own timeline: a frame's timestamp can be older than a rate change just made)
    dateNow = sceneClock.date(performance.now());
    if (usesClock) {
      for (const b of world.list) b.onDate?.(dateNow);
      if (sceneClock.fast && !reduced) moving = true;
      // a timeline on its way to a new offset draws every frame until it is there
      const gliding = sceneClock.gliding(performance.now());
      if (gliding) moving = true;
      if ((sceneClock.running || gliding) && cfg.clock) refreshSky();
      if (sceneClock.running || gliding) options.onClock?.(clockState());
    }
    else if (usesDates && sceneClock.gliding(performance.now())) moving = true;
    if (live.size && stepLive(performance.now())) moving = true;
    // (a map whose config or centre changed while it did not show, and that shows now)
    if (builtLater.size) buildLater();
    if (centresWait && world.list.some((b) => centreMoved(b) && onShow(b))) refreshCentres();
    // colour changes crossfading in place (recolor.js); under reduced motion they land at once
    if (fades.active) {
      if (reduced) fades.finish();
      else if (fades.step(performance.now())) moving = true;
    }
    if (stepLook(lookW, lookTo, dt, reduced ? 0 : undefined)) moving = true;
    if (!reduced) {
      const sdt = dt * timeScale;
      clock += sdt;
      // held (time_scale 0): nothing steps; the first frame after a restart has dt 0 and still counts
      if (timeScale > 0 && stepObjects(world.list, sdt, clock)) moving = true;
      const auto = num(cfg.camera?.auto_rotate, 0);
      if (auto && !dragging && !rig.flying) {
        rig.keys.yaw += auto * (dt / 1000);
        moving = true;
      }
    }
    const settle = depthFresh;
    depthFresh = false;
    const flying = rig.step(now);
    followFrame();
    // placed before the camera, so a followed point is read where it is this frame
    world.layout();
    stepFollow();
    rig.apply();
    if (editHooks?.onView) {
      const seen = `${rig.keys.distance} ${rig.keys.fov} ${world.frames.current} ${cssW} ${cssH}`;
      if (seen !== viewSeen) {
        viewSeen = seen;
        editHooks.onView();
      }
    }
    const camera = rig.camera;
    magnifyModels(camera);
    streaks(camera.position, dt, flying);
    // Stars sit at infinity: they move with the camera
    world.stars?.node.position.copy(camera.position);
    for (const b of world.list) for (const l of b.lines) l.updateDashes(camera, cssW, cssH);

    const W = canvas.width;
    const H = canvas.height;
    let out = null;
    // Level of detail for this view (belt rocks far away become dots)
    for (const b of world.list) b.lod?.({ camera, height: cssH, dpr });
    if (roam) roamLimit();
    // Objects out of their distance range hide, partly faded ones blend, for this render; every show and
    // hide eases over time (FADE_MS), so a fly-to that crosses a range in one frame still fades
    const current = world.frames.current;
    const fadeDt = reduced ? Infinity : dt;
    fader.begin(world.list, world.outer, camera.position, (b) => unitOf(b.config._system),
      // an opacity from an entity; galaxy-scale objects step aside inside a star system; the look's share
      (b) => (hiddenHere(b.config, current) ? 0 : (liveAlpha.get(b.id) ?? 1) * lookAlpha(b.config, lookW)), fadeDt);
    // objects with a diagram part and a realistic part (a mapped planet) switch them with the look
    const parts = partWeights(lookW);
    for (const b of world.list) {
      if (!b.lookParts || !switchesParts(b.config)) continue;
      for (const k of PART_KINDS) if (b.lookParts[k]?.length) fader.scaleNodes(/** @type {any[]} */ (b.lookParts[k]), parts[k]);
    }
    try {
      const plan = depthPlan(camera);
      const scene = world.scene;
      out = sharedRender(scene, camera, W, H, (r) => {
        // what an object needs drawn first (a volume nebula: where the solids are)
        for (const b of world?.list ?? []) if (b.prerender && (world?.outer.get(b)?.visible ?? true)) b.prerender(r, scene, camera, W, H, frames);
        drawPasses(r, scene, camera, plan);
      });
    } catch (error) {
      lcardsLog.warn('[Astrometrics] render failed:', error);
      fail('render failed');
      return;
    } finally {
      fader.end();
    }
    if (out && direct) {
      sharedPresent(direct, out, W, H);
    } else if (out && ctx2d) {
      ctx2d.clearRect(0, 0, W, H);
      ctx2d.drawImage(out.source, 0, out.sy, W, H, 0, 0, W, H);
      out.done?.();
    }
    if (!settle) captureDepth(camera);
    updateLabels(camera, fadeDt);
    // after the render, as the labels: the camera's matrices are this frame's
    outlineEdit?.editor.update();
    frames++;
    if (moving || flying || fader.settling || labels.stats.fading > 0) requestFrame();
    else wakeLater();
  }

  /**
   * The scene stands still: wake it for one frame when an object next changes by itself (an
   * alert starts or ends, a dot is too old, a feed is out of date), and not before.
   */
  function wakeLater() {
    clearTimeout(wakeTimer);
    const now = Date.now();
    // date ms per wall ms; a clock that runs back leaves a span at its start
    const rate = sceneClock.rate * 86400;
    let wait = Infinity;
    for (const b of world?.list ?? []) {
      const next = b.nextChange?.();
      if (!next || !shows(b)) continue;
      if (next.at !== undefined) wait = Math.min(wait, next.at - now);
      if (next.dates && rate) wait = Math.min(wait, (next.dates[rate > 0 ? 1 : 0] - dateNow) / rate);
    }
    if (wait < Infinity) wakeTimer = setTimeout(requestFrame, Math.min(WAKE_MOST, Math.max(WAKE_LEAST, wait)));
  }

  /**
   * Warp streaks: while a warp fly-to moves the camera, stars and dust
   * stretch along the motion (`backdrop.stars.streak`, default 1); round
   * again when it lands. Off under reduced motion (the fly jumps).
   * @param {Vector3} position - the camera's, this frame
   * @param {number} dt - ms
   * @param {boolean} flying
   */
  function streaks(position, dt, flying) {
    if (!world) return;
    const fields = [world.stars?.field, world.dust?.field].filter((f) => !!f);
    const warping = flying && rig.warp && !reduced;
    const streak = num(cfg.backdrop?.stars?.streak, 1);
    // a warp fly-to streaks with the camera's motion; at warp (the card's `warp`) they stream along the view
    const flight = warping && lastCamera
      ? warpTails(position.clone().sub(lastCamera), dt, { scale: rig.keys.distance, shell: STAR_SHELL, streak })
      : null;
    const f = cameraPose(rig.keys).forward;
    const tails = flight ?? (cruise.level > 0 && !reduced
      ? cruiseTails({ x: f[0], y: f[1], z: f[2] }, { ...cruise, scale: rig.keys.distance, shell: STAR_SHELL, streak })
      : null);
    lastCamera = position.clone();
    if (!fields.length) return;
    world.stars?.field?.setTail(tails?.stars ?? null);
    world.dust?.field?.setTail(tails?.dust ?? null);
  }

  /**
   * This frame's depth passes: each shown object's distance range from the
   * camera; a scene inside the camera's own planes keeps one pass.
   * @param {import('three').PerspectiveCamera | import('three').OrthographicCamera} camera
   */
  function depthPlan(camera) {
    /** @type {import('./depth-passes.js').PassItem[]} */
    const items = [];
    if (world) {
      for (const b of world.list) {
        const g = world.outer.get(b);
        if (!g || !g.visible) continue;
        const { center, radius } = bounds.world(b);
        const dist = camera.position.distanceTo(center);
        items.push({ node: g, near: Math.max(0, dist - radius), far: dist + radius });
      }
    }
    const slices = depthSlices(items, { near: camera.near, far: camera.far }, rig.keys.distance / 1000);
    lastSlices = slices;
    const stars = world?.stars?.node ?? null;
    return { slices, stars, layered: !!stars && starsBehind(items), items };
  }

  /** Objects whose meshes hide labels by depth (loaded models), this frame */
  function depthOccluders() {
    return world ? world.list.filter((b) => b.occludes && b.occluder === 'depth' && (b.isReady?.() ?? true) && (world?.outer.get(b)?.visible ?? true)) : [];
  }

  /**
   * Render the depth occluders for the label pass, when the camera or one
   * of them changed since the last capture (a moving one: every frame).
   * @param {import('three').PerspectiveCamera | import('three').OrthographicCamera} camera
   */
  function captureDepth(camera) {
    const list = depthOccluders();
    if (!renderer || !world || !list.length) {
      depth.clear();
      return;
    }
    const moving = list.some((b) => b.spin || b.moving || b.config.at !== undefined);
    const key = moving ? String(frames) : `${camera.matrixWorld.elements.join(',')}|${camera.projectionMatrix.elements.join(',')}|${cssW}x${cssH}|${builds}|${objectBuilds}|${list.map((b) => b.id).join(',')}`;
    // Planes round the occluders alone: the depth image encodes against its far
    // plane, and at true scale the camera's reaches a planet behind the station
    let near = Infinity;
    let far = 0;
    for (const b of list) {
      const { center, radius } = bounds.world(b);
      const dist = camera.position.distanceTo(center);
      near = Math.min(near, dist - radius);
      far = Math.max(far, dist + radius);
    }
    const planes = [camera.near, camera.far];
    camera.near = Math.max(planes[0], near * 0.99);
    camera.far = Math.max(camera.near * 2, Math.min(planes[1], far * 1.01));
    camera.updateProjectionMatrix();
    try {
      depth.capture(renderer, world.scene, camera, cssW, cssH, key);
    } finally {
      camera.near = planes[0];
      camera.far = planes[1];
      camera.updateProjectionMatrix();
    }
  }

  /**
   * @param {import('three').Camera} camera
   * @param {number} [dt] - ms since the last frame (labels fade over time)
   */
  function updateLabels(camera, dt = Infinity) {
    if (!world) return;
    for (const it of labels.items) {
      const def = /** @type {any} */ (it).def;
      it.world = world.places.get(it.id);
      it.unit = unitOf(def._system);
      it.alphaScale = pointAlpha.get(it.id) ?? 1;
      // a label an object made itself (a map's place names) shows as much as the object does
      const maker = pointMaker.get(it.id);
      if (maker !== undefined) {
        const b = world.objects.get(maker);
        it.alphaScale *= b?.config?.visible === false ? 0 : liveAlpha.get(maker) ?? Math.min(1, Math.max(0, num(b?.config?.opacity, 1)));
      }
      // galaxy-scale labels step aside while the camera works inside a star system
      if (hiddenHere(def, world.frames.current)) it.alphaScale = 0;
      it.alphaScale *= lookAlpha(def, lookW);
      const alt = def.sky ? sky?.[/** @type {'sun' | 'moon'} */ (def.sky)]?.altitude : Array.isArray(def.altaz) ? Number(def.altaz[1]) : undefined;
      if (alt !== undefined && alt < 0) {
        const mode = def.below_horizon ?? (def.sky ? 'dim' : 'show');
        it.alphaScale *= mode === 'hide' ? 0 : mode === 'dim' ? 0.35 : 1;
      }
    }
    /** @type {import('./label-layer.js').Occluder[]} */
    const occluders = [];
    // The solid object sitting at a point (`at:`): its label stands off it, and it never hides that label
    /** @type {Map<string, number>} */
    const sitting = new Map();
    for (const b of world.list) {
      if (!b.occludes || !b.radius || typeof b.config.at !== 'string' || w0(b)) continue;
      const r = b.radius * new Vector3().setFromMatrixScale(b.node.matrixWorld).x;
      sitting.set(b.config.at, Math.max(r, sitting.get(b.config.at) ?? 0));
    }
    for (const it of labels.items) it.clear = sitting.get(it.id) ?? 0;
    // An object that does not show hides nothing: a globe faded out for a map that took its
    // place is still in the scene, and its sphere would hide the map's labels behind it
    const unseen = (/** @type {import('./objects/common.js').BuiltObject} */ b) => world?.outer.get(b)?.visible === false
      || (liveAlpha.get(b.id) ?? Math.min(1, Math.max(0, num(b.config?.opacity, 1)))) <= 0.02 || (fader.alphas.get(b.id) ?? 1) <= 0.02;
    for (const b of world.list) {
      if (!b.occludes || !b.radius || unseen(b)) continue;
      const center = new Vector3().setFromMatrixPosition(b.node.matrixWorld);
      const scale = new Vector3().setFromMatrixScale(b.node.matrixWorld).x;
      if (b.occluder === 'depth') continue;
      occluders.push({ center, radius: b.radius * scale, id: b.id });
    }
    const snapshot = depth.snapshot;
    if (snapshot && depthOccluders().length) {
      // A point on a model may sit a little inside it (a part's origin, seen along the part): 5 % of the model's size
      /** @type {Map<string, number>} */
      const biases = new Map();
      for (const b of depthOccluders()) {
        const scale = new Vector3().setFromMatrixScale(b.node.matrixWorld).x;
        biases.set(b.id, (b.radius ?? 1) * 2 * scale * 0.05);
      }
      const near = (world.bounds.radius || 100) * 0.002 * unitOf(ROOT);
      // (at most 1 % of the label's own distance: at true scale the scene's size is no measure)
      // A point a model sits at is inside it (and the image is a frame old while it moves): the model's whole size
      occluders.push({ kind: 'depth', snapshot, id: '', bias: (host, dist, id) => sitting.get(id) ?? ((host !== null && biases.get(host)) || Math.min(near, dist * 0.01)) });
    }
    pointerDistances();
    // (a pointer at the frame's edge stays clear of the cards that show: where they stood last frame)
    const shown = cards.boxes();
    labels.cardBoxes = shown;
    labels.update(camera, cssW, cssH, occluders, dt);
    cards.update((id) => labels.item(id), cssW, cssH);
    // a card came, went or moved: the pointers are placed again
    const now = cards.boxes();
    if (now.length !== shown.length || now.some((b, i) => b.some((v, k) => v !== shown[i][k]))) requestFrame();
  }

  // Picking ----------------------------------------------------------------
  const ray = new Raycaster();
  const ndc = new Vector2();
  /** @type {{ x: number, y: number, t: number, moved: boolean, held: boolean } | null} */
  let down = null;
  let holdTimer = /** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined);
  /** @type {{ id: string, form: string, def: any, value: number[] | string | null, via?: string } | null} a point being dragged (edit mode; via: the selected object grabbed, which stands at it) */
  let pointDrag = null;
  /**
   * The draggable point under (x, y) CSS px in edit mode, or null.
   * @param {number} x
   * @param {number} y
   */
  const draggableAt = (x, y) => {
    if (!world || !tools || !editHooks?.onDrag || pickHandler) return null;
    const hit = labels.pick(x, y);
    const def = hit ? world.places.configs.get(hit.id) : undefined;
    const form = tools.dragForm(def);
    // (a press on a body at a point picks the point: the body, when selected, is what was grabbed)
    if (hit) return form ? { id: hit.id, form, def, ...(boxed && world.objects.get(boxed)?.config.at === hit.id ? { via: boxed } : {}) } : null;
    // the selected object, when it stands at a point, drags by that point (everything at it follows)
    const b = boxed ? world.objects.get(boxed) : undefined;
    if (!b || !boxed) return null;
    const places = world.places;
    const grab = tools.objectDragPoint(boxed, b.config, (/** @type {string} */ p) => places.configs.get(p));
    if (!grab) return null;
    // under the pointer: its meshes hit (whatever lies in front, as one lying on a floor), else its lines near
    let on = false;
    if (b.pickMeshes.length) {
      ndc.set((x / cssW) * 2 - 1, -(y / cssH) * 2 + 1);
      ray.setFromCamera(ndc, rig.camera);
      on = ray.intersectObjects(b.pickMeshes, false).length > 0;
    } else {
      on = tools.screenDistance(b, rig.camera, cssW, cssH, x, y) <= tools.SELECT_RADIUS;
    }
    return on ? { ...grab, via: boxed } : null;
  };
  /** @param {PointerEvent} e */
  const onDown = (e) => {
    if (e.button > 0) return;
    const d = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false, held: false };
    down = d;
    dragging = true;
    const r0 = canvas.getBoundingClientRect();
    const grab = draggableAt(e.clientX - r0.left, e.clientY - r0.top);
    pointDrag = grab ? { ...grab, value: null } : null;
    if (pointDrag) {
      // the camera holds still under a drag
      letGo();
      canvas.setPointerCapture?.(e.pointerId);
      canvas.style.cursor = 'grabbing';
    }
    clearTimeout(holdTimer);
    if (options.onHold) {
      holdTimer = setTimeout(() => {
        if (down !== d || d.moved) return;
        d.held = true;
        const r = canvas.getBoundingClientRect();
        hold(d.x - r.left, d.y - r.top);
      }, HOLD_MS);
    }
  };
  /** @param {PointerEvent} e */
  const onMove = (e) => {
    if (down && !down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > TAP_SLOP) down.moved = true;
    const r = canvas.getBoundingClientRect();
    if (pointDrag && down?.moved) {
      dragPoint(pointDrag, e.clientX - r.left, e.clientY - r.top);
    } else if (!down && editHooks?.onDrag && !pickHandler) {
      canvas.style.cursor = draggableAt(e.clientX - r.left, e.clientY - r.top) ? 'grab' : '';
    }
  };
  /** @param {PointerEvent} e */
  const onUp = (e) => {
    dragging = false;
    clearTimeout(holdTimer);
    const d = down;
    down = null;
    const drag = pointDrag;
    pointDrag = null;
    if (drag) {
      canvas.style.cursor = 'grab';
      if (d?.moved) {
        if (drag.value !== null) editHooks?.onDrag?.(drag.id, drag.form, drag.value, true, drag.via);
        return;
      }
    }
    if (!d || !world || d.held || d.moved || Math.hypot(e.clientX - d.x, e.clientY - d.y) > TAP_SLOP || performance.now() - d.t >= HOLD_MS) return;
    const r = canvas.getBoundingClientRect();
    tap(e.clientX - r.left, e.clientY - r.top, e.shiftKey);
  };
  const onCancel = () => {
    dragging = false;
    down = null;
    clearTimeout(holdTimer);
    // A cancelled drag puts the point back
    if (pointDrag && world) world.places.replaceDef(pointDrag.id, pointDrag.def);
    pointDrag = null;
    canvas.style.cursor = '';
    requestFrame();
  };

  /**
   * Move a dragged point to (x, y) CSS px, live (no rebuild), and tell the
   * hooks. `xyz` and `polar` slide on the point's own horizontal plane; the
   * surface forms follow the object under the pointer.
   * @param {{ id: string, form: string, def: any, value: number[] | string | null, via?: string }} drag
   * @param {number} x
   * @param {number} y
   */
  function dragPoint(drag, x, y) {
    if (!world || !tools) return;
    const host = drag.def.object ? world.objects.get(String(drag.def.object)) : undefined;
    // a point in a system slides on its system's plane, its offset in the system's units
    const frame = world.frames.get(drag.def._system).node;
    const value = drag.form === 'xyz' || drag.form === 'polar'
      ? tools.planeDragValue(screenRay(rig.keys, rig.projection, x, y, cssW, cssH), drag.def, drag.form, host ? (host.placeNode ?? host.node) : frame, frame.matrixWorld.getMaxScaleOnAxis())
      : placeAt(x, y, drag.form, host ? String(drag.def.object) : undefined, drag.def._system);
    if (value === null || value === undefined) return;
    drag.value = value;
    world.places.replaceDef(drag.id, { ...drag.def, [drag.form]: value });
    requestFrame();
    editHooks?.onDrag?.(drag.id, drag.form, value, false, drag.via);
  }
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onCancel);

  /**
   * What is under (x, y) CSS px: the nearest point marker, else an object
   * whose config has `key` (`tap_action`, `hold_action`) under it (any
   * object when `key` is null).
   * @param {number} x
   * @param {number} y
   * @param {string | null} key
   * @returns {AstroTapHit | null}
   */
  function pickAt(x, y, key) {
    if (!world) return null;
    const hit = labels.pick(x, y);
    if (hit && hit.world) return { kind: 'point', id: hit.id, config: /** @type {any} */ (hit).def, position: hit.world.clone() };
    /** @param {import('./objects/common.js').BuiltObject} obj @returns {AstroTapHit} */
    const objectHit = (obj) => {
      const c = obj.centre ?? [0, 0, 0];
      return { kind: 'object', id: obj.id, config: obj.config, position: new Vector3(c[0], c[1], c[2]).applyMatrix4(obj.node.matrixWorld) };
    };
    // Edit mode: what is drawn only with lines (rings, paths, beams, glows) is picked by its distance on screen
    if (key === null && tools) {
      let near = null;
      let best = tools.SELECT_RADIUS;
      for (const b of world.list) {
        if (b.pickMeshes.length || w0(b)) continue;
        const dist = tools.screenDistance(b, rig.camera, cssW, cssH, x, y);
        if (dist <= best) { best = dist; near = b; }
      }
      if (near) return objectHit(near);
    }
    ndc.set((x / cssW) * 2 - 1, -(y / cssH) * 2 + 1);
    ray.setFromCamera(ndc, rig.camera);
    const candidates = world.list.filter((b) => (key === null || b.config[key] !== undefined) && b.pickMeshes.length);
    const hits = ray.intersectObjects(candidates.flatMap((b) => b.pickMeshes), false);
    const obj = hits.length ? candidates.find((b) => b.pickMeshes.includes(hits[0].object)) : undefined;
    return obj ? objectHit(obj) : null;
  }

  /**
   * Whether an object is hidden (its `visible`, a rule): not picked.
   * @param {import('./objects/common.js').BuiltObject} b
   */
  function w0(b) {
    return world?.outer.get(b)?.visible === false;
  }

  /**
   * The selection box round the `boxed` object, in a theme colour, drawn
   * through everything; rebuilt with the world.
   */
  function showBox() {
    if (boxLine) {
      boxLine.object.removeFromParent();
      boxLine.dispose();
      boxLine = null;
    }
    const b = boxed && world ? world.objects.get(boxed) : undefined;
    if (!b || !tools) return;
    const box = tools.localBox(b.node);
    if (box.isEmpty()) return;
    // A little larger than the object, so the box does not sit on its edges (relative: a ship in km is 0.3 across)
    box.expandByScalar(box.getSize(new Vector3()).length() * 0.03);
    boxLine = new FatLine(tools.boxRuns(box), { color: ctx.color('var(--lcards-moonlight)', '#ffffff'), width: 2, opacity: 0.9, renderOrder: 20 });
    boxLine.material.depthTest = false;
    boxLine.material.transparent = true;
    boxLine.setResolution(cssW, cssH);
    b.node.add(boxLine.object);
    requestFrame();
  }

  /**
   * The Studio's measure line between two places in a scope's units (the
   * scene's, or a system's), drawn over everything; kept across rebuilds.
   */
  function showMeasure() {
    if (measureLine) {
      measureLine.object.removeFromParent();
      measureLine.dispose();
      measureLine = null;
    }
    if (!measure || !world) return;
    const node = world.frames.get(measure.system).node;
    measureLine = new FatLine([[...measure.a, ...measure.b]], { color: ctx.color('var(--lcards-moonlight)', '#ffffff'), width: 2, opacity: 0.9, renderOrder: 20 });
    measureLine.material.depthTest = false;
    measureLine.material.transparent = true;
    measureLine.setResolution(cssW, cssH);
    node.add(measureLine.object);
    requestFrame();
  }

  /**
   * Where (x, y) CSS px is for measuring, in a scope's units: a point's
   * marker, else the nearest object surface under it, else the scope's
   * ground; null when none is under it.
   * @param {number} x
   * @param {number} y
   * @param {string} [system]
   * @returns {{ at: number[], point?: string } | null}
   */
  function measureAt(x, y, system) {
    if (!world) return null;
    const node = world.frames.get(system).node;
    const r1 = (/** @type {Vector3} */ v) => v.toArray().map((n) => Number(n.toPrecision(6)));
    const hit = labels.pick(x, y);
    const p = hit ? world.places.get(hit.id) : null;
    if (hit && p) return { at: r1(node.worldToLocal(p.clone())), point: hit.id };
    ndc.set((x / cssW) * 2 - 1, -(y / cssH) * 2 + 1);
    ray.setFromCamera(ndc, rig.camera);
    const meshes = world.list.filter((o) => o.pickMeshes.length && !w0(o)).flatMap((o) => o.pickMeshes);
    const on = ray.intersectObjects(meshes, false)[0];
    if (on) return { at: r1(node.worldToLocal(on.point.clone())) };
    const g = rayPlane(screenRay(rig.keys, rig.projection, x, y, cssW, cssH), node.position.toArray(), [0, 1, 0], 0.02);
    return g ? { at: r1(node.worldToLocal(new Vector3(g[0], g[1], g[2]))) } : null;
  }

  /**
   * The Studio's hold: every motion and the scene clock stop (time_scale 0,
   * clock rate 0) until it lets go, when both run as they did.
   * @param {boolean} on
   */
  function setHold(on) {
    const wall = performance.now();
    if (on && !held) {
      held = { timeScale, rate: sceneClock.rate };
      timeScale = 0;
      sceneClock.set({ rate: 0 }, wall);
    } else if (!on && held) {
      timeScale = held.timeScale;
      sceneClock.set({ rate: held.rate }, wall);
      held = null;
      last = 0;
    } else return;
    dateNow = sceneClock.date(wall);
    options.onClock?.(clockState());
    requestFrame();
  }

  /**
   * A hold at (x, y) CSS px: only what has a `hold_action` (a point's
   * marker is picked even without one, the card ignores it then).
   * @param {number} x
   * @param {number} y
   */
  function hold(x, y) {
    if (editHooks) return;
    const hit = pickAt(x, y, 'hold_action');
    if (hit && hit.config?.hold_action !== undefined) options.onHold?.(hit);
  }

  /** @type {{ x: number, y: number, t: number } | null} the last tap in blank space */
  let blankTap = null;
  /** @type {{ id: string, t: number } | null} the last tap on a point (two in a row fly in close to it) */
  let pointTap = null;
  /** @type {((x: number, y: number) => void) | null} picking a position (the editor) */
  let pickHandler = null;
  /** @type {AstroEditHooks | null} edit mode (the Studio) */
  let editHooks = null;
  /** The camera as onView last saw it (distance, lens, frame, size) */
  let viewSeen = '';

  /**
   * A placement form's value for what is under (x, y) CSS px: on the
   * object's surface (local to it) when `object` names one, else on the
   * ground plane (y = 0, in `system`'s units when it names one). Rounded to
   * what a person would type.
   * @param {number} x
   * @param {number} y
   * @param {string} form - xyz, polar, latlon, altaz or cell
   * @param {string} [object]
   * @param {string} [system]
   * @returns {number[] | string | null}
   */
  function placeAt(x, y, form, object, system) {
    if (!world) return null;
    const host = object ? world.objects.get(object) : undefined;
    if (object && !host) return null;
    ndc.set((x / cssW) * 2 - 1, -(y / cssH) * 2 + 1);
    ray.setFromCamera(ndc, rig.camera);
    /** @type {Vector3 | null} */
    let local = null;
    if (host) {
      const hit = ray.intersectObjects(host.pickMeshes, false)[0];
      // a model's points are in its file's coordinates; a deformed grid's on its undeformed surface
      if (hit) local = host.unwarpHit?.(hit) ?? (host.placeNode ?? host.node).worldToLocal(hit.point.clone());
    } else {
      // the ground of the scene or of a system: its group's plane (the current frame's is the world)
      const node = world.frames.get(system).node;
      const r = screenRay(rig.keys, rig.projection, x, y, cssW, cssH);
      const g = rayPlane(r, node.position.toArray(), [0, 1, 0], 0.02);
      if (g) local = node.worldToLocal(new Vector3(g[0], g[1], g[2]));
    }
    if (!local) return null;
    const r1 = (/** @type {number} */ v) => Math.round(v * 10) / 10;
    const bearing = (((Math.atan2(local.x, -local.z) / DEG) % 360) + 360) % 360;
    const R = local.length() || 1;
    switch (form) {
      case 'xyz': return [r1(local.x), r1(local.y), r1(local.z)];
      case 'polar': return [r1(Math.hypot(local.x, local.z)), r1(bearing)];
      case 'latlon': return [r1(Math.asin(local.y / R) / DEG), r1(Math.atan2(local.x, local.z) / DEG)];
      case 'altaz': return [r1(bearing), r1(Math.asin(local.y / R) / DEG)];
      case 'cell': return host?.cellAt?.(local) ?? null;
      default: return null;
    }
  }

  /**
   * A new point's placement for (x, y) CSS px: on the object (with a pick
   * mesh and an id) under it in the form that suits its surface, else on
   * the ground (of `system` when it names one).
   * @param {number} x
   * @param {number} y
   * @param {string} [system]
   * @returns {{ form: string, value: number[] | string, object?: string } | null}
   */
  function placementAt(x, y, system) {
    if (!world) return null;
    ndc.set((x / cssW) * 2 - 1, -(y / cssH) * 2 + 1);
    ray.setFromCamera(ndc, rig.camera);
    // A point names its object by id: objects without one are not stood on
    const candidates = world.list.filter((o) => o.pickMeshes.length && !w0(o) && o.config.id !== undefined);
    const hits = ray.intersectObjects(candidates.flatMap((o) => o.pickMeshes), false);
    const b = hits.length ? candidates.find((o) => o.pickMeshes.includes(hits[0].object)) : undefined;
    if (b) {
      const shape = b.type === 'grid' ? String(b.config.shape ?? 'plane') : '';
      const forms = b.type === 'sphere' || shape === 'sphere' ? ['latlon', 'xyz'] : shape === 'dome' ? ['altaz', 'xyz'] : b.cellAt ? ['cell', 'xyz'] : ['xyz'];
      for (const form of forms) {
        const value = placeAt(x, y, form, b.id);
        if (value !== null) return { form, value, object: b.id };
      }
    }
    const value = placeAt(x, y, 'xyz', undefined, system);
    return value === null ? null : { form: 'xyz', value };
  }

  /**
   * A tap at (x, y) CSS px: the nearest point marker, else an object with a
   * `tap_action` under it. Two taps in blank space are a double-tap: zoom
   * toward the spot (out with shift), unless `camera.double_tap: none`.
   * @param {number} x
   * @param {number} y
   * @param {boolean} [shift]
   */
  /** Whether an object shows: not switched off, and not faded out by its opacity @param {import('./objects/common.js').BuiltObject} b */
  const shows = (b) => world?.outer.get(b)?.visible !== false
    && (liveAlpha.get(b.id) ?? Math.min(1, Math.max(0, num(b.config?.opacity, 1)))) > 0.02;

  /** The areas under each group's last tap, and which of them it took @type {Map<string, { spot: string, turn: number }>} */
  const areaTap = new Map();

  /**
   * The area under a tap, for the areas objects that select (`select_key`) and show. Objects that
   * write the same key of the same console (the same feed on a globe and on a map) are one: the
   * first with an area there decides, all of them mark it, and the card is told once (it writes
   * the area's details to the console), or told once of none.
   * @param {number} x @param {number} y - CSS px in the scene
   * @returns {boolean} true when an area was under the tap
   */
  /** The areas objects that select, by the console and key they write: the same feed on a globe and on a map is one, and so are several feeds @returns {Map<string, any[]>} */
  function areaGroups() {
    /** @type {Map<string, any[]>} */
    const groups = new Map();
    for (const b of world?.list ?? []) {
      if (!(/** @type {any} */ (b).areasUnder) || typeof b.config?.select_key !== 'string') continue;
      const key = `${options.areaConsole?.(b.config) ?? b.config.console ?? ''}|${b.config.select_key}`;
      groups.set(key, [...groups.get(key) ?? [], b]);
    }
    return groups;
  }

  /**
   * Select an area by its place in the list (`<select_key>.index` was written: a NEXT button): 1 is
   * the most severe; 0 and anything past the end go round; `place`: the most severe one over the place
   * the objects watch, none when there is none. Every object of the group marks it.
   * @param {string} group - `<console>|<select_key>`
   * @param {number | 'place'} n
   * @returns {{ object: string, config: any, area: any | null, index: number | null } | null} what the card writes to the console; null without such objects
   */
  function selectAreaAt(group, n) {
    const objects = areaGroups().get(group);
    if (!objects?.length) return null;
    const watching = objects.find((b) => b.config?.place !== undefined) ?? objects[0];
    const list = watching.areasList();
    const at = n === 'place' ? watching.placeIndex() - 1 : list.length ? (((Math.round(n) - 1) % list.length) + list.length) % list.length : -1;
    const area = at < 0 ? null : list[at];
    for (const b of objects) b.selectArea(area);
    const from = objects.find((b) => b.showsArea(area)) ?? objects[0];
    return { object: from.id, config: from.config, area, index: area ? at + 1 : null };
  }

  /**
   * No area is selected any more (`<select_key>.index` was removed: a LIST button, a closed drawer).
   * @param {string} group - `<console>|<select_key>`
   */
  function clearArea(group) {
    for (const b of areaGroups().get(group) ?? []) b.selectArea(null);
    // (a tap on the same spot starts with the most severe there again)
    areaTap.delete(group);
  }

  function tapArea(x, y) {
    const groups = areaGroups();
    let found = false;
    for (const [key, group] of groups) {
      // (out of its distance range is not showing either)
      const seen = group.filter((b) => shows(b) && (fader.alphas.get(b.id) ?? 1) > 0.02);
      if (!seen.length) continue;
      // every area under the tap, of every feed, the most severe first (each once: a feed can be on two hosts);
      // a second tap on the same spot takes the next one there
      /** @type {{ area: any, from: any }[]} */
      const under = [];
      for (const b of seen) for (const area of b.areasUnder(rig.camera, (x / cssW) * 2 - 1, -((y / cssH) * 2 - 1))) if (!under.some((u) => u.area.id === area.id && u.area.feed === area.feed)) under.push({ area, from: b });
      under.sort((a, b) => (b.area.severity ?? 0) - (a.area.severity ?? 0));
      const spot = under.map((u) => `${u.area.feed}|${u.area.id}`).join(' ');
      const turn = spot && areaTap.get(key)?.spot === spot ? ((areaTap.get(key)?.turn ?? 0) + 1) % under.length : 0;
      areaTap.set(key, { spot, turn });
      const { area, from } = under[turn] ?? { area: null, from: seen[0] };
      for (const b of group) b.selectArea(area);
      // (its place in the list, so a step goes on from it)
      const lead = group.find((b) => b.config?.place !== undefined) ?? from;
      const placeIn = (/** @type {boolean} */ everyFeed) => (area ? lead.areasList(everyFeed).findIndex((/** @type {any} */ a) => a.id === area.id && a.feed === area.feed) : -1);
      // (not in a list that is kept to one feed: the list lets go of that feed)
      const own = placeIn(false), at = own < 0 ? placeIn(true) : own;
      options.onArea?.({ object: from.id, config: from.config, area, index: at < 0 ? null : at + 1, everyFeed: own < 0 && at >= 0 });
      if (area) found = true;
    }
    return found;
  }

  function tap(x, y, shift = false) {
    if (pickHandler) {
      pickHandler(x, y);
      return;
    }
    if (editHooks) {
      editHooks.onSelect?.(pickAt(x, y, null));
      return;
    }
    const hit = pickAt(x, y, 'tap_action');
    // An areas object with select_key: the area under the tap is selected (a label or marker on top of it wins)
    // (a label whose tap does nothing, such as an area's own name, does not stand in the way)
    if (!(hit?.kind === 'point' && hit.config?.tap_action?.action !== 'none') && tapArea(x, y)) return;
    // A tap anywhere but on the open card's point closes it
    if (cards.openId && cards.openId !== hit?.id) {
      if (selected === cards.openId) select(null);
      cards.close();
      requestFrame();
    }
    if (!hit) {
      letGo();
      // a blank tap in between: the next tap on a point is not a double-click
      pointTap = null;
      const now = performance.now();
      const b = blankTap;
      if (b && now - b.t < DOUBLE_TAP_MS && Math.hypot(x - b.x, y - b.y) <= DOUBLE_TAP_SLOP && cfg.camera?.double_tap !== 'none' && cfg.camera?.controls !== false) {
        blankTap = null;
        zoomTo(x, y, { out: shift });
      } else {
        blankTap = { x, y, t: now };
      }
      return;
    }
    blankTap = null;
    // (the tap was taken: the point's mark and text flash once)
    if (hit.kind === 'point') labels.flash(hit.id);
    // a second tap on the same point (a double-click): fly in close to what stands there
    // (not a point whose tap runs another action: that runs each time)
    const now = performance.now();
    const own = hit.config?.tap_action?.action;
    const closeable = hit.kind === 'point' && (!own || own === 'fly-to') && cfg.camera?.double_tap !== 'none';
    const again = closeable && pointTap?.id === hit.id && now - pointTap.t < DOUBLE_TAP_MS;
    pointTap = closeable && !again ? { id: hit.id, t: now } : null;
    if (again) {
      select(hit.id);
      flyClose(hit.id);
      return;
    }
    const action = hit.config?.tap_action;
    // A point with a tap card: the tap opens (or closes) it and selects the
    // point; an explicit fly-to tap_action flies too, other actions do not run
    if (hit.kind === 'point' && cards.showsOnTap(hit.id)) {
      const opened = cards.toggle(hit.id);
      select(opened ? hit.id : null);
      if (action?.action === 'fly-to' && options.onTap?.(hit) !== true) flyToHit(hit);
      return;
    }
    if (options.onTap?.(hit) === true) return;
    if (hit.kind === 'point') {
      if (action && action.action !== 'fly-to') return;
      select(hit.id);
      flyToHit(hit);
    } else if (action?.action === 'fly-to') {
      flyToHit(hit);
    }
  }

  /**
   * Fly in close to a point: to a few times the size of the largest object
   * standing at it (a station, a ship, a planet), else much closer than now.
   * @param {string} id
   */
  function flyClose(id) {
    const keys = () => {
      const q = resolveRef(id);
      let r = 0;
      for (const b of world?.list ?? []) {
        const own = b.radius ?? 0;
        if (b.config.at === id && own > 0) r = Math.max(r, own * unitOf(b.config._system));
      }
      const distance = r > 0 ? r * 4 : rig.keys.distance / 8;
      return q ? { tx: q.x, ty: q.y, tz: q.z, distance } : { distance };
    };
    return fly(keys, { ref: id }, { duration: num(cfg.camera?.fly_duration, 1600), ease: cfg.camera?.ease });
  }

  /** @param {string | null} id */
  function select(id) {
    selected = id;
    labels.select(id);
    requestFrame();
  }

  /**
   * Rule effects, without rebuilding the world: new configs for some points
   * and objects (the base config with the patch merged, or the base config
   * again when a patch ends). A point's label is rebuilt only when a label
   * key changed; visible / opacity act per frame; a position form moves it.
   * An object's visible toggles it; any other change rebuilds that object.
   * @param {{ points?: Record<string, any>, objects?: Record<string, any> }} patches
   */
  /**
   * How much a point shows (its `visible` and `opacity`), kept for the frames.
   * @param {string} id @param {any} def
   */
  function setPointAlpha(id, def) {
    const alpha = def.visible === false ? 0 : def.opacity !== undefined ? Math.min(1, Math.max(0, num(def.opacity, 1))) : 1;
    if (alpha === 1) pointAlpha.delete(id);
    else pointAlpha.set(id, alpha);
  }

  function patch({ points = {}, objects = {} } = {}) {
    // Keep the config in step, so a rebuild (alert mode) keeps the rule effects. Before the
    // first build (waiting for the effects or model chunk) this is all there is to do: the
    // build reads cfg. Returning before it lost the first values of bound settings (2026-11-08).
    cfg = {
      ...cfg,
      points: Array.isArray(cfg.points) ? cfg.points.map((p) => (p && points[String(p.id)] !== undefined ? points[String(p.id)] : p)) : cfg.points,
      // by scene id: an object without an id of its own is its `type#n`
      objects: Array.isArray(cfg.objects) ? withObjectPatches(cfg.objects, objects) : cfg.objects
    };
    if (!world) return;
    const w = world;
    for (const [id, def] of Object.entries(points)) {
      const old = w.places.configs.get(id);
      if (!old || !def) continue;
      if (PLACE_KEYS.some((k) => JSON.stringify(old[k]) !== JSON.stringify(def[k]))) {
        w.places.replaceDef(id, def);
        for (const [form, value] of Object.entries(boundValues.get(id) ?? {})) w.places.setPosition(id, /** @type {any} */ (form), value);
        // (a stand-in is placed again from the point it names; a first placing flies nowhere)
        if (isStandIn(def)) { standInAt.delete(id); refreshStandIns(); }
      }
      if (LABEL_KEYS.some((k) => JSON.stringify(old[k]) !== JSON.stringify(def[k]))) {
        if (!PLACE_KEYS.some((k) => JSON.stringify(old[k]) !== JSON.stringify(def[k]))) w.places.configs.set(id, { ...def, id });
        const item = makeLabelItem({ ...def, id }, cfg.labels, cssColor);
        labelValues.delete(id);
        if (item) {
          labels.upsertItem(item);
          if (item.marker !== 'none') drawMarker(item);
        } else labels.removeItem(id);
        const i = w.labels.findIndex((l) => l.id === id);
        if (i >= 0 && item) w.labels[i] = item;
        else if (i >= 0) w.labels.splice(i, 1);
        else if (item) w.labels.push(item);
      }
      setPointAlpha(id, def);
    }
    if (Object.keys(points).length) syncCards();
    for (const [id, given] of Object.entries(objects)) {
      const b = w.objects.get(id);
      if (!b || !given) continue;
      // an object without an id of its own was built as its `type#n`: compare it like that
      const next = given.id === undefined || given.id === null || given.id === '' ? { ...given, id } : given;
      // visible and the distance range act per frame: no rebuild
      const { visible: _a, fade: _f0, min_distance: _n0, max_distance: _x0, ...restOld } = b.config;
      const { visible: _b, fade: _f1, min_distance: _n1, max_distance: _x1, ...restNew } = next;
      if (JSON.stringify(restOld) === JSON.stringify(restNew)) {
        const g = w.outer.get(b);
        if (g) g.visible = next.visible !== false;
        b.config = { ...next, id };
        builtLater.delete(id);
      } else if (colorOnly(restOld, restNew) && recolorObject(id, next)) {
        // only colours changed (a colour bound to an entity, a rule): it crossfades in place
        b.config = { ...next, id };
        const g = w.outer.get(b);
        if (g) g.visible = next.visible !== false;
        builtLater.delete(id);
      } else if (b.config.type === 'map' && !onShow(b)) {
        // A map that does not show (of a level the console is not at) loads and draws nothing: it is
        // built again when it shows
        // (buildLater(), before a frame is drawn). Selecting a place built two such maps again
        // at once, for nobody to see, in the frame the selection had to answer in.
        builtLater.set(id, next);
      } else {
        buildAgain(id, next);
      }
    }
    requestFrame();
  }

  /** Whether an object is on show: switched on, not faded out by its opacity, nor by its distance range (a level's map) @param {import('./objects/common.js').BuiltObject} b */
  const onShow = (b) => shows(b) && (fader.alphas.get(b.id) ?? 1) > 0.02;

  /** Objects whose config changed while they did not show, each with the config to build from @type {Map<string, any>} */
  const builtLater = new Map();

  /** @param {string} id @param {any} next */
  function buildAgain(id, next) {
    const w = world;
    if (!w || !w.rebuildObject(id, next)) return;
    objectBuilds++;
    const nb = w.objects.get(id);
    if (nb) sizeObject(nb);
    // a rebuilt object starts at its config's size: put its live values back
    for (const e of live.values()) if (e.id === id) applyLive(e);
    if (id === boxed) showBox();
    renderer?.compileAsync(w.scene, rig.camera).catch(() => {}).then(() => requestFrame());
  }

  /** Build what waited and shows now (called before a frame is drawn) */
  function buildLater() {
    for (const [id, next] of [...builtLater]) {
      const b = world?.objects.get(id);
      if (b && !onShow(b)) continue;
      builtLater.delete(id);
      if (b) buildAgain(id, next);
    }
  }

  /** @param {number[]} a @param {number[]} b */
  const sameRgba = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-6);

  /**
   * Whether two object configs differ only in colour values (each differing
   * leaf a colour, or left out, on both sides): such a change can crossfade
   * in place.
   * @param {any} a @param {any} b
   * @returns {boolean}
   */
  function colorOnly(a, b) {
    if (a === b) return true;
    // a colour left out is the key's default colour
    const colorish = (/** @type {any} */ v) => v === undefined || isColorValue(v);
    if (typeof a === 'string' || typeof b === 'string') return colorish(a) && colorish(b);
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const k of keys) if (!colorOnly(a[k], b[k])) return false;
    return true;
  }

  /**
   * Crossfade one object (or BACKDROP_STARS / BACKDROP_DUST) to the colours
   * of `next` (its own config when left out: the theme changed): built
   * once apart, and the values a colour drives (where the fresh build
   * differs from the live one as it was built) fade on the live object
   * (recolor.js). False when it cannot (the builds do not line up): build
   * it again instead.
   * @param {string} id @param {any} [next]
   * @returns {boolean}
   */
  function recolorObject(id, next) {
    const w = world;
    if (!w) return false;
    const liveObj = id === BACKDROP_STARS ? w.stars : id === BACKDROP_DUST ? w.dust : w.objects.get(id);
    if (!liveObj) return false;
    // a theme change that resolves every colour it asked for the same: nothing to do
    if (next === undefined && liveObj.colorInputs && liveObj.colorInputs.every(([v, f, c]) => sameRgba(ctx.color(v, f), c))) return true;
    // a model loads its file after the build: nothing to compare yet
    if (liveObj.type === 'model') return false;
    const fresh = w.buildApart(id, next);
    const slots = fresh ? colorSlots(liveObj, fresh) : null;
    // what it asked for and looks like now, for the next change to compare with
    if (slots && fresh) {
      liveObj.colorInputs = fresh.colorInputs;
      liveObj.colorBase = fresh.colorBase;
    }
    disposeBuilt(fresh);
    if (!slots) {
      lcardsLog.debug(`[Astrometrics] '${id}' cannot change its colours in place (${fresh ? 'a fresh build does not line up' : 'it did not build apart'}): built again`);
      return false;
    }
    fades.start(slots, { now: reduced });
    requestFrame();
    return true;
  }

  /**
   * A theme or alert mode change: every object crossfades to its new
   * colours in place; one that cannot is built again on its own. False
   * when the backdrop cannot (build the whole scene).
   * @returns {boolean}
   */
  function recolorInPlace() {
    const w = world;
    if (!w || !ready) return false;
    for (const id of [BACKDROP_STARS, BACKDROP_DUST]) {
      const has = id === BACKDROP_STARS ? w.stars : w.dust;
      if (has && !recolorObject(id)) return false;
    }
    for (const b of [...w.list]) {
      if (recolorObject(b.id)) continue;
      if (!w.rebuildObject(b.id, b.config)) return false;
      objectBuilds++;
      const nb = w.objects.get(b.id);
      if (nb) sizeObject(nb);
      for (const e of live.values()) if (e.id === b.id) applyLive(e);
    }
    showBox();
    showMeasure();
    requestFrame();
    return true;
  }

  /**
   * Settings that follow entities and change in place: each eases from where
   * it is to its new value over `smooth` ms (the first value lands at once).
   * `id` '' with `time_scale` is the card's. A null value lets go (the
   * config's value again).
   * @param {{ id: string, key: string, value: number | null, smooth?: number }[]} list
   */
  function setLive(list) {
    const t = performance.now();
    for (const { id, key, value, smooth = 0 } of list ?? []) {
      const k = `${id}\u0000${key}`;
      const cur = live.get(k);
      if (value === null || !Number.isFinite(value)) {
        live.delete(k);
        resetLive(id, key);
        continue;
      }
      const from = cur ? cur.value : value;
      const e = { id, key, from, to: value, value: from, start: t, ms: cur && !reduced ? smooth : 0 };
      live.set(k, e);
      applyLive(e);
    }
    requestFrame();
  }

  /**
   * One frame of the live values; true while any still eases.
   * @param {number} now
   */
  function stepLive(now) {
    let easing = false;
    for (const e of live.values()) {
      if (e.value === e.to) continue;
      const s = easeStep(e.from, e.to, e.start, e.ms, now);
      e.value = s.value;
      applyLive(e);
      if (!s.done) easing = true;
    }
    return easing;
  }

  /**
   * Whether `hide_in_systems` hides a point or object in the camera's frame:
   * `true` in every star system, a list in those systems.
   * @param {any} def
   * @param {string} frame - the current frame
   */
  function hiddenHere(def, frame) {
    const h = def?.hide_in_systems;
    if (frame === ROOT || !h) return false;
    return h === true || (Array.isArray(h) && h.includes(frame));
  }

  /**
   * Crossfade to a look (the first one shows at once).
   * @param {'diagram' | 'realistic' | 'mixed'} next
   */
  function showLook(next) {
    look = next;
    lookTo = lookTargets(next);
    if (!lookShown) Object.assign(lookW, lookTo);
    lookShown = true;
    requestFrame();
  }

  /**
   * Put one live value on the scene.
   * @param {{ id: string, key: string, value: number }} e
   */
  function applyLive({ id, key, value }) {
    if (id === '' && key === 'time_scale') {
      timeScale = Math.max(0, value);
      return;
    }
    const b = world?.objects.get(id);
    if (!b) return;
    // the object's own in-place settings first (a belt takes its radius itself)
    if (b.live?.(key, value)) return;
    if (key === 'opacity') {
      const was = liveAlpha.get(id) ?? 1;
      const now = Math.min(1, Math.max(0, value));
      liveAlpha.set(id, now);
      // an object with layers came into view or left it: its source tags come and go with it
      if ((b.layers || b.sourceTags) && (was > 0.02) !== (now > 0.02)) options.onLayers?.();
    }
    else if (key === 'spin') b.spin = value;
    else if (key === 'radius' || key === 'size') {
      // against the size it was built at (the card builds it at the value it had then; a model at its real size, as drawn)
      const built = Number(b.config[key] ?? (key === 'size' ? b.drawnSize : undefined));
      if (Number.isFinite(built) && built > 0 && value >= 0) b.node.scale.setScalar(value / built);
    }
  }

  /**
   * A live value let go: the config's own value again.
   * @param {string} id @param {string} key
   */
  function resetLive(id, key) {
    if (id === '' && key === 'time_scale') {
      timeScale = timeScaleCfg;
      return;
    }
    const b = world?.objects.get(id);
    if (key === 'opacity') liveAlpha.delete(id);
    if (!b) return;
    if (b.live?.(key, null)) return;
    if (key === 'spin') b.spin = num(b.config.spin, 0);
    else if (key === 'radius' || key === 'size') b.node.scale.setScalar(1);
  }

  /**
   * Positions from entities, by point id: `{ shuttle: { latlon: [lat, lon] } }`
   * (null: no position until the next value). No rebuild: one frame.
   * @param {Record<string, Record<string, number[] | null>>} values
   */
  function updatePoints(values) {
    for (const [id, forms] of Object.entries(values ?? {})) {
      const keep = { ...(boundValues.get(id) ?? {}) };
      for (const [form, value] of Object.entries(forms ?? {})) {
        // `fix`: a satellite point's live fix [lat, lon, ms] (point-data.js satelliteFix)
        if (form !== 'fix' && !BINDABLE_FORMS.includes(/** @type {any} */ (form))) continue;
        keep[form] = value;
        world?.places.setPosition(id, /** @type {any} */ (form), value);
      }
      boundValues.set(id, keep);
    }
    refreshCentres();
    requestFrame();
  }

  /**
   * Label values from the card (evaluated templates, state colours), by
   * point id; merged into what was set before and kept across rebuilds.
   * @param {Record<string, import('./scene-runtime.js').AstroLabelValues>} values
   */
  function setLabelValues(values) {
    for (const [id, v] of Object.entries(values ?? {})) {
      const prev = labelValues.get(id) ?? {};
      const fields = { ...(prev.fields ?? {}) };
      for (const [name, f] of Object.entries(v.fields ?? {})) fields[name] = { ...(fields[name] ?? {}), ...f };
      const next = { ...prev, ...v, fields };
      labelValues.set(id, next);
      labels.style(id, v);
    }
    requestFrame();
  }

  /**
   * Fly to what was tapped; a fly-to tap_action's own `warp` and `duration` win
   * @param {AstroTapHit} hit
   */
  function flyToHit(hit) {
    const act = hit.config?.tap_action?.action === 'fly-to' ? hit.config.tap_action : null;
    const view = typeof act?.warp === 'boolean' ? { ...hit.config.view, warp: act.warp } : hit.config.view;
    const duration = act?.duration;
    const on = hit.kind === 'object' ? movingAt(hit.config) : null;
    if (hit.kind === 'point' || on) {
      const id = on ?? hit.id;
      return flyToPosition(on ? (resolveRef(on) ?? hit.position) : hit.position, view, { ref: id }, refFrame(id), duration);
    }
    return flyToPosition(hit.position, view, { pos: hit.position.toArray() }, hit.config?._system ?? ROOT, duration);
  }

  /**
   * The point an object stands on when that point moves (on a spinning ring,
   * from an entity, in the sky): a flight to the object flies to the point
   * and follows it. Null for an object that stays put.
   * @param {any} config - the object's
   * @returns {string | null}
   */
  function movingAt(config) {
    const at = config?.at;
    return typeof at === 'string' && at !== '' && world?.places.isDynamic(at) ? at : null;
  }

  /**
   * @param {Vector3} p - current frame
   * @param {any} [view] - keys to land on (`distance`, `tilt`, `yaw`; the distance in `frame`'s units)
   * @param {{ ref?: any, pos?: number[] }} [target] - what it lands on (a point id)
   * @param {string} [frame] - the frame the point is in
   * @param {number} [duration] - ms; default `camera.fly_duration`
   */
  function flyToPosition(p, view, target = { pos: p.toArray() }, frame = ROOT, duration) {
    const keys = () => {
      // a point is read again (fly() may have moved into its frame)
      const q = (target.ref !== undefined ? resolveRef(target.ref) : null) ?? p;
      const base = views[cfg.camera?.view] ?? views[Object.keys(views)[0]];
      const startDist = base?.distance !== undefined ? num(base.distance, 1) * unitOf(refFrame(base.target)) : (world?.bounds.radius ?? 100) * 2.8 * unitOf(ROOT);
      const own = viewToKeys(view, () => null);
      if (own.distance !== undefined) own.distance *= unitOf(frame);
      return { tx: q.x, ty: q.y, tz: q.z, distance: Math.min(rig.keys.distance, startDist * 0.35), ...own };
    };
    return fly(keys, target, { duration: Number.isFinite(duration) ? /** @type {number} */ (duration) : num(cfg.camera?.fly_duration, 1600), ease: cfg.camera?.ease, warp: warpFor(view) });
  }

  /**
   * @param {string | Record<string, any>} view - a view name, a point id (`{ point: id }`), or keys
   * @param {{ duration?: number, warp?: boolean }} [opts] - warp: stars streak on the way (default the view's `warp`, else `camera.warp`)
   */
  function flyTo(view, opts = {}) {
    // before the world is built (a tour's first stop): fly once it is ready
    if (!world || !ready) {
      pendingFly = [view, opts];
      return Promise.resolve();
    }
    const duration = opts.duration ?? num(cfg.camera?.fly_duration, 1600);
    if (typeof view === 'string') {
      if (views[view]) {
        const v = views[view];
        viewNow = view;
        applyViewOptions();
        return fly(() => viewKeys(v), { ref: v.target }, { duration, ease: cfg.camera?.ease, projection: v.projection === 'orthographic' ? 'orthographic' : 'perspective', warp: opts.warp ?? warpFor(v) });
      }
      const p = world.places.get(view);
      if (p) return flyToPosition(p, opts.warp !== undefined ? { warp: opts.warp } : undefined, { ref: view }, refFrame(view), opts.duration);
      lcardsLog.warn(`[Astrometrics] no view or point '${view}'`);
      return Promise.resolve();
    }
    if (view && typeof view === 'object' && typeof view.point === 'string') {
      const p = world.places.get(view.point);
      return p ? flyToPosition(p, opts.warp !== undefined ? { ...view, warp: opts.warp } : view, { ref: view.point }, refFrame(view.point), opts.duration) : Promise.resolve();
    }
    // keys with a projection switch to it (the Studio's quick views); without one the camera keeps its own
    const projection = view?.projection === 'orthographic' || view?.projection === 'perspective' ? view.projection : undefined;
    return fly(() => viewKeys(view), { ref: view?.target }, { duration, ease: cfg.camera?.ease, projection, warp: opts.warp ?? warpFor(view) });
  }

  /**
   * Whether a fly-to streaks the stars: the view's (or landing keys') `warp`, else the card's `camera.warp`.
   * @param {any} [view]
   */
  function warpFor(view) {
    if (view && typeof view === 'object' && typeof view.warp === 'boolean') return view.warp;
    // camera.warp from an entity (the card resolves it), else as configured
    return flightWarp ?? cfg.camera?.warp === true;
  }

  /**
   * Where a double-tap at (x, y) CSS px zooms to: an object's surface, else
   * the ground (y = 0) when the ray meets it within the target limit, else
   * the plane through the target facing the camera.
   * @param {number} x
   * @param {number} y
   * @returns {[number, number, number]}
   */
  function zoomSpot(x, y) {
    if (world) {
      ndc.set((x / cssW) * 2 - 1, -(y / cssH) * 2 + 1);
      ray.setFromCamera(ndc, rig.camera);
      const hits = ray.intersectObjects(world.list.flatMap((b) => b.pickMeshes), false);
      if (hits.length) return [hits[0].point.x, hits[0].point.y, hits[0].point.z];
      const r = screenRay(rig.keys, rig.projection, x, y, cssW, cssH);
      const ground = rayPlane(r, [0, 0, 0], [0, 1, 0], 0.15);
      if (ground) {
        const k = clampKeys({ ...rig.keys, tx: ground[0], ty: ground[1], tz: ground[2] }, rig.limits);
        if (k.tx === ground[0] && k.ty === ground[1] && k.tz === ground[2]) return ground;
      }
    }
    return rig.spotAt(x, y, cssW, cssH);
  }

  /**
   * The double-tap zoom: the spot becomes the orbit target, one zoom step
   * closer (further with `out`).
   * @param {number} x
   * @param {number} y
   * @param {{ out?: boolean }} [opts]
   */
  function zoomTo(x, y, { out = false } = {}) {
    if (!world) return Promise.resolve();
    const p = zoomSpot(x, y);
    const distance = rig.keys.distance * (out ? rig.zoomStep : 1 / rig.zoomStep);
    return fly(() => ({ tx: p[0], ty: p[1], tz: p[2], distance }), { pos: p }, { duration: DOUBLE_TAP_FLY_MS, ease: 'outCubic' });
  }

  /** @param {{ duration?: number }} [opts] */
  function goHome({ duration } = {}) {
    if (!home) return Promise.resolve();
    const h = home;
    const keys = () => {
      const p = h.ref !== null ? resolveRef(h.ref) : null;
      const [tx, ty, tz] = p ? p.toArray() : toCurrent([h.keys.tx, h.keys.ty, h.keys.tz], h.frame);
      return { ...h.keys, tx, ty, tz, distance: h.keys.distance * (world ? world.frames.ratio(h.frame, world.frames.current) : 1) };
    };
    return fly(keys, h.ref !== null ? { ref: h.ref } : { pos: [h.keys.tx, h.keys.ty, h.keys.tz], frame: h.frame }, { duration: duration ?? num(cfg.camera?.fly_duration, 1600), ease: cfg.camera?.ease, projection: h.projection });
  }

  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let pressTimer;
  /** @param {string} command */
  function press(command) {
    endPress();
    if (command === 'reset') { goHome(); return; }
    const c = CAMERA_COMMANDS[command];
    if (!c) return;
    rig.nudge(c.step);
    pressTimer = setTimeout(() => rig.setMotion(c.rate), PRESS_REPEAT_MS);
  }
  function endPress() {
    clearTimeout(pressTimer);
    pressTimer = undefined;
    if (rig.motion) rig.setMotion(null);
  }

  /** @param {KeyboardEvent} e */
  const onKeyDown = (e) => {
    if (e.key === 'Escape' && outlineEdit) {
      // not the dialog's Escape: it ends the outline editing only
      e.preventDefault();
      e.stopPropagation();
      outlineEdit.opts.onExit?.();
      return;
    }
    if (e.key === 'Escape' && cards.openId) {
      if (selected === cards.openId) select(null);
      cards.close();
      requestFrame();
      return;
    }
    // Keys typed into a card on a point are the card's
    if (cards.contains(e)) return;
    if (cfg.camera?.controls === false || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Home') {
      e.preventDefault();
      if (!e.repeat) press('reset');
      return;
    }
    // edit mode: F flies to what is selected
    if (editHooks && (e.key === 'f' || e.key === 'F')) {
      e.preventDefault();
      if (!e.repeat) api.frameSelected();
      return;
    }
    if (e.key === 'v' || e.key === 'V') {
      e.preventDefault();
      if (!e.repeat) setModelScale(modelScale === 'visible' ? 'real' : 'visible');
      return;
    }
    const command = KEY_COMMANDS[(e.shiftKey ? 'S' : '') + e.key] ?? KEY_COMMANDS[e.key];
    if (!command) return;
    e.preventDefault();
    if (!e.repeat) press(command);
  };
  const onKeyUp = () => endPress();
  wrap.addEventListener('keydown', onKeyDown);
  wrap.addEventListener('keyup', onKeyUp);
  wrap.addEventListener('blur', onKeyUp);

  // Observers --------------------------------------------------------------
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => resize()) : null;
  ro?.observe(wrap);
  const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((entries) => {
    onScreen = entries.some((e) => e.isIntersecting);
    if (onScreen && pending) requestFrame();
  }) : null;
  io?.observe(wrap);
  const onVisibility = () => { if (!document.hidden && pending) { last = 0; requestFrame(); } };
  document.addEventListener('visibilitychange', onVisibility);
  const offReduced = onReducedMotionChange((r) => { reduced = r; last = 0; requestFrame(); });
  const onFonts = () => { labels.invalidateSizes(); requestFrame(); };
  document.fonts?.addEventListener?.('loadingdone', onFonts);
  /** @param {boolean} on */
  const setControls = (on) => {
    // a pan keeps following: the view rides along with the point, offset from it (a planet on a fast clock
    // would leave the view at once if it let go)
    if (on) rig.attach(canvas, { onStart: () => { dragging = true; endPress(); }, shouldStart: () => !pointDrag });
    else { rig.detach(); endPress(); }
    wrap.style.touchAction = on ? 'none' : 'auto';
    if (on) wrap.tabIndex = 0;
    else wrap.removeAttribute('tabindex');
  };

  setControls(cfg.camera?.controls !== false);
  build();

  /** @type {AstroSceneApi} */
  const api = {
    setConfig(next) {
      cfg = flattenSystems(next ?? {});
      setControls(cfg.camera?.controls !== false);
      build();
    },
    setHass(next) {
      hass = next;
      ctx.geo?.connect?.();
      cards.setHass(next);
      if (refreshSky()) requestFrame();
    },
    flyTo,
    pointCard(id, mode = 'toggle') {
      const key = String(id);
      if (!cards.showsOnTap(key)) return false;
      const isOpen = cards.openId === key;
      if (mode === 'open' ? !isOpen : mode === 'close' ? isOpen : true) {
        const opened = cards.toggle(key);
        if (opened) select(key);
        else if (selected === key) select(null);
      }
      requestFrame();
      return true;
    },
    setTimeScale(scale) {
      timeScale = Math.max(0, Number.isFinite(scale) ? scale : 1);
      last = 0;
      requestFrame();
    },
    timeScale: () => timeScale,
    setModelScale,
    modelScale: () => modelScale,
    editOutline,
    finishOutline: () => outlineEdit?.editor.finish() ?? false,
    hasRealModels: () => !!world?.list.some((b) => !!b.magnify),
    setClock(opts) {
      // (no glide under reduced motion: the date lands at once)
      const ok = sceneClock.set(reduced ? { ...(opts ?? {}), glide: 0 } : opts ?? {}, performance.now());
      dateNow = sceneClock.date(performance.now());
      if (cfg.clock) refreshSky();
      options.onClock?.(clockState());
      requestFrame();
      return ok;
    },
    clock: clockState,
    setFlightWarp(on) {
      flightWarp = on;
    },
    setCruise(level, factor) {
      cruise = { level: Math.min(1, Math.max(0, level)), factor };
      requestFrame();
    },
    setLook(value) {
      const named = parseLook(value);
      if (named) showLook(named);
      return !!named;
    },
    setLive,
    press,
    release: endPress,
    home: goHome,
    zoomTo,
    setEditMode(hooks) {
      editHooks = hooks;
      viewSeen = '';
      requestFrame();
      blankTap = null;
      if (hooks) letGo();
      if (hooks && !tools) {
        import('./edit-tools.js').then((m) => {
          tools = m;
          showBox();
        }, (error) => lcardsLog.warn('[Astrometrics] could not load the edit tools:', error));
      }
      if (!hooks) {
        canvas.style.cursor = pickHandler ? 'crosshair' : '';
        boxed = null;
        showBox();
      }
    },
    highlight(id, kind = 'point') {
      select(kind === 'point' ? id : null);
      boxed = kind === 'object' ? id : null;
      showBox();
    },
    cameraKeys() {
      const k = rig.keys;
      const r1 = (/** @type {number} */ v) => Math.round(v * 10) / 10;
      // in scene units (a view's literal target is), whichever frame the camera is in
      const f = world?.frames;
      const t = f ? f.convert([k.tx, k.ty, k.tz], f.current, ROOT) : [k.tx, k.ty, k.tz];
      const d = k.distance * (f ? f.ratio(f.current, ROOT) : 1);
      const round = f && f.current !== ROOT ? (/** @type {number} */ v) => Number(v.toPrecision(9)) : r1;
      return { target: t.map(round), yaw: r1(k.yaw), tilt: r1(k.tilt), distance: round(d), fov: r1(k.fov), projection: rig.projection };
    },
    viewNow() {
      const keys = api.cameraKeys();
      if (!world) return keys;
      const k = rig.keys;
      world.places.invalidate();
      // after a fly-to the target is the point exactly; in any frame, so 1e-6 of the distance
      let best = null;
      let bestDist = Math.max(1e-6 * k.distance, 1e-9);
      for (const id of world.places.defs.keys()) {
        const p = world.places.get(id);
        const d = p ? Math.hypot(p.x - k.tx, p.y - k.ty, p.z - k.tz) : Infinity;
        if (d <= bestDist) {
          best = id;
          bestDist = d;
        }
      }
      if (best === null) return keys;
      const f = world.frames;
      const d = k.distance * f.ratio(f.current, refFrame(best));
      return { ...keys, target: best, distance: d >= 10 ? Math.round(d * 10) / 10 : Number(d.toPrecision(4)) };
    },
    viewIn(system) {
      const k = rig.keys;
      const f = world?.frames;
      const frame = system !== undefined && f?.frames.has(system) ? system : ROOT;
      const target = f ? f.convert([k.tx, k.ty, k.tz], f.current, frame) : [k.tx, k.ty, k.tz];
      const ratio = f ? f.ratio(f.current, frame) : 1;
      const aspect = cssW / Math.max(1, cssH);
      return { target, distance: k.distance * ratio, width: viewHeight(k, aspect) * aspect * ratio, px: cssW };
    },
    frameObject(id) {
      if (!world) return Promise.resolve();
      const f = world.frames;
      const duration = num(cfg.camera?.fly_duration, 1600);
      // a system: its origin, far enough out to see what it holds (inside it, so in its frame)
      if (id !== ROOT && f.frames.has(id)) {
        const r = f.get(id).radius || 1;
        return fly(() => {
          const c = toCurrent([0, 0, 0], id);
          return { tx: c[0], ty: c[1], tz: c[2], distance: r * FRAME_FIT * unitOf(id) };
        }, { pos: [0, 0, 0], frame: id }, { duration, ease: cfg.camera?.ease });
      }
      const b = world.objects.get(id);
      if (!b) return Promise.resolve();
      world.scene.updateMatrixWorld(true);
      const { center, radius } = bounds.world(b);
      const frame = b.config?._system ?? ROOT;
      // on a moving point: fly to the point and follow it (the object goes on moving)
      const on = movingAt(b.config);
      if (on) {
        const size = (radius || 1) * FRAME_FIT * f.ratio(f.current, frame);
        return fly(() => {
          const c = resolveRef(on) ?? center;
          return { tx: c.x, ty: c.y, tz: c.z, distance: size * unitOf(frame) };
        }, { ref: on }, { duration, ease: cfg.camera?.ease });
      }
      // in its own frame's units, read again once the flight has moved into it
      const pos = f.convert(center.toArray(), f.current, frame);
      const size = (radius || 1) * FRAME_FIT * f.ratio(f.current, frame);
      return fly(() => {
        const c = toCurrent(pos, frame);
        return { tx: c[0], ty: c[1], tz: c[2], distance: size * unitOf(frame) };
      }, { pos, frame }, { duration, ease: cfg.camera?.ease });
    },
    measureAt,
    showMeasure(a, b, system) {
      measure = a && b ? { a, b, ...(system !== undefined ? { system } : {}) } : null;
      showMeasure();
    },
    setHold,
    held: () => !!held,
    frameSelected() {
      if (boxed) return api.frameObject(boxed);
      if (selected && world?.places.has(selected)) return flyTo({ point: selected });
      return Promise.resolve();
    },
    pointPositions() {
      /** @type {Record<string, number[]>} */
      const out = {};
      if (!world) return out;
      world.places.invalidate();
      for (const id of world.places.defs.keys()) {
        const p = world.places.get(id);
        if (p) out[id] = [p.x, p.y, p.z];
      }
      return out;
    },
    setPickHandler(handler) {
      pickHandler = handler;
      blankTap = null;
      canvas.style.cursor = handler ? 'crosshair' : '';
    },
    placeAt,
    placementAt,
    partNames(id) {
      const b = world?.objects.get(id);
      return b?.partNames && b.loadState?.() === 'ready' ? b.partNames() : null;
    },
    modelInfo(id) {
      return world?.objects.get(id)?.modelInfo?.() ?? null;
    },
    modelState(id) {
      const b = world?.objects.get(id);
      return b?.config?.type === 'model' && b.loadState ? { src: String(b.config.src ?? ''), state: b.loadState() } : null;
    },
    requestFrame,
    setLabelValues,
    updatePoints,
    patch,
    setZoneRadii,
    refreshCentres,
    selectAreaAt,
    clearArea,
    /** Boxes of the frame the pointers at its edge and the points' cards stay clear of ([x0, y0, x1, y1], CSS px from the scene's top left): the card's legend and its credits line */
    setKeepOut(boxes) {
      const next = (Array.isArray(boxes) ? boxes : []).filter((b) => Array.isArray(b) && b.length === 4 && b.every(Number.isFinite));
      if (JSON.stringify(next) === JSON.stringify(labels.keepOut)) return;
      labels.keepOut = next;
      // (a point's card stays clear of them too)
      cards.keepOut = next;
      requestFrame();
    },
    /** A source tag for every map, feed and catalogue layer that shows: the map's credit, area feeds (once each, and never the ones a short list leaves out), then layers in object and list order */
    layerTags() {
      // (an object that does not show has no tag: a globe faded out for the map that took its place carries the same layers)
      const seen = (world?.list ?? []).filter(shows);
      const feeds = new Map(seen.flatMap((b) => b.sourceTags?.() ?? []).map((t) => [t.layer, t]));
      // (a tag marked `first` leads: the map's credit, which a short list must never leave out)
      const own = [...feeds.values()].sort((x, y) => Number(!!y.first) - Number(!!x.first));
      return [...own, ...seen.flatMap((b) => b.layers?.tags() ?? [])];
    },
    sky: () => sky,
    recolor() {
      if (!recolorInPlace()) build();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      clearInterval(skyTimer);
      clearInterval(clockTimer);
      clearTimeout(wakeTimer);
      clearTimeout(holdTimer);
      clearTimeout(pressTimer);
      wrap.removeEventListener('keydown', onKeyDown);
      wrap.removeEventListener('keyup', onKeyUp);
      wrap.removeEventListener('blur', onKeyUp);
      ro?.disconnect();
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      document.fonts?.removeEventListener?.('loadingdone', onFonts);
      offReduced();
      rig.dispose();
      depth.dispose();
      labels.dispose();
      cards.dispose();
      boxLine?.dispose();
      world?.dispose();
      world = null;
      for (const t of textures) t.dispose();
      textures.clear();
      if (renderer) release(user);
      renderer = null;
      loadingRing.dispose();
      outlineEdit?.editor.dispose();
      wrap.remove();
    },
    debug() {
      return {
        loading: loadingRing.state(),
        outline: outlineEdit ? { id: outlineEdit.id, ...outlineEdit.editor.state() } : null,
        frames,
        clock,
        builds,
        objectBuilds,
        builtLater: [...builtLater.keys()],
        ready,
        failed,
        keys: { ...rig.keys },
        projection: rig.projection,
        labels: { ...labels.stats },
        objectAlphas: Object.fromEntries(fader.alphas),
        live: Object.fromEntries([...live.values()].map((e) => [`${e.id}.${e.key}`, { value: e.value, to: e.to }])),
        depthSlices: lastSlices,
        frame: world?.frames.current ?? ROOT,
        frameChanges,
        setFrame,
        holdFrame: (/** @type {boolean} */ on) => { frameHold = on; },
        sky,
        world,
        // the config a full rebuild reads (rule effects and bound settings written back by patch())
        config: cfg,
        rig,
        labelItems: labels.items,
        // what an object says about itself (a map: its tiles, pieces and names; geo_locations: how many it lists and draws)
        objectInfo: (/** @type {string} */ id) => /** @type {any} */ (world?.objects.get(id))?.mapInfo?.() ?? /** @type {any} */ (world?.objects.get(id))?.geoInfo?.() ?? /** @type {any} */ (world?.objects.get(id))?.areasInfo?.() ?? null,
        labelLayer: labels,
        cardLayer: cards,
        depth,
        tap,
        hold,
        boxed,
        selectionBox: boxLine,
        limits: rig.limits,
        home,
        follow: follow ? { id: follow.id, moving: follow.moving } : null,
        look,
        lookWeights: { ...lookW },
        timeScale
      };
    }
  };
  return api;
}
