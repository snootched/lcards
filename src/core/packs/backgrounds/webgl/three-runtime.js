/**
 * The page's one WebGL context for three.js background scenes (lazy chunk).
 *
 * Browsers keep about 16 live WebGL contexts per page and drop the oldest
 * beyond that, so cards do not get a context each: every scene renders into
 * this shared offscreen canvas, and its ThreeSceneEffect copies the result
 * into the card's own Canvas2D canvas (drawImage) straight after. The canvas
 * only grows; each render uses the bottom-left `w x h` corner (GL origin).
 *
 * Importing `animejs/adapters/three` here registers the anime.js three.js
 * adapter, so scenes can animate cameras, meshes, instances, materials and
 * uniforms with plain `animate()`.
 *
 * @module core/packs/backgrounds/webgl/three-runtime
 */
import { WebGLRenderer } from 'three';
import 'animejs/adapters/three';
import { lcardsLog } from '../../../../utils/lcards-logging.js';
import { markWebGLLost } from './webgl-support.js';

/** @type {WebGLRenderer | null} */
let renderer = null;
let width = 0;
let height = 0;
/** @type {Set<{ onContextLost: () => void }>} */
const users = new Set();
let created = 0;
/**
 * How a render reaches the card: 'bitmap' renders on an OffscreenCanvas and
 * hands over an ImageBitmap (transferToImageBitmap, stays on the GPU where
 * the browser can); 'blit' copies straight from a DOM canvas. Default bitmap
 * where OffscreenCanvas exists. Switchable for the C2 benchmark and from the
 * console (debug.webgl.setMode, read once at load).
 * @type {'bitmap' | 'blit'}
 */
let mode = typeof OffscreenCanvas !== 'undefined' ? 'bitmap' : 'blit';
// window.lcards.debug.webgl.setMode(): an A/B switch kept across reloads
try {
  const stored = typeof localStorage !== 'undefined' ? localStorage.getItem('lcards.webglMode') : null;
  if (stored === 'blit' || (stored === 'bitmap' && typeof OffscreenCanvas !== 'undefined')) mode = stored;
} catch { /* storage blocked */ }

/**
 * The browser took the context away (too many contexts, GPU reset): every
 * scene falls back to Canvas2D until a new context works again
 * (webgl-support.js retries, then fires lcards:webgl-restored).
 * @param {Event} ev
 */
function onContextLost(ev) {
  ev.preventDefault();
  lcardsLog.warn('[ThreeRuntime] WebGL context lost: background scenes fall back to Canvas2D until it can be restored');
  markWebGLLost();
  const lost = [...users];
  users.clear();
  disposeRenderer();
  lost.forEach((u) => u.onContextLost());
}

/**
 * Join the shared context (created on first use).
 * @param {{ onContextLost: () => void }} user
 * @returns {WebGLRenderer}
 */
export function acquire(user) {
  if (!renderer) {
    const canvas = mode === 'bitmap' ? new OffscreenCanvas(1, 1) : document.createElement('canvas');
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
    renderer.setClearColor(0x000000, 0);
    renderer.setScissorTest(true);
    width = 0;
    height = 0;
    created++;
    canvas.addEventListener('webglcontextlost', /** @type {EventListener} */ (onContextLost));
    lcardsLog.debug('[ThreeRuntime] Shared WebGL context created');
  }
  users.add(user);
  return renderer;
}

/**
 * Leave the shared context; the last user out disposes it (no context is
 * held by a page without WebGL backgrounds).
 * @param {{ onContextLost: () => void }} user
 */
export function release(user) {
  if (!users.delete(user) || users.size > 0) return;
  disposeRenderer();
  lcardsLog.debug('[ThreeRuntime] Shared WebGL context released');
}

function disposeRenderer() {
  if (!renderer) return;
  const r = renderer;
  renderer = null;
  // A deliberate loss is not the browser taking it away
  r.domElement.removeEventListener('webglcontextlost', /** @type {EventListener} */ (onContextLost));
  r.dispose();
  r.forceContextLoss();
}

/**
 * Render `scene` at `w x h` and return where to copy it from.
 * @param {import('three').Scene} scene
 * @param {import('three').Camera} camera
 * @param {number} w
 * @param {number} h
 * @param {(renderer: WebGLRenderer) => void} [draw] - draws instead of one plain
 *   render (several passes into the same frame)
 * @returns {{ source: CanvasImageSource, sy: number, done?: () => void } | null} what to
 *   draw from, the y of the rendered region in it (top-left origin), and what
 *   to call once drawn (closes the bitmap)
 */
export function render(scene, camera, w, h, draw) {
  // Lost but the webglcontextlost event not yet delivered: draw nothing
  // (transferToImageBitmap would throw); the event swaps in the fallbacks
  if (!renderer || renderer.getContext().isContextLost()) return null;
  if (w > width || h > height) {
    width = Math.max(width, w);
    height = Math.max(height, h);
    renderer.setSize(width, height, false);
  }
  renderer.setViewport(0, 0, w, h);
  renderer.setScissor(0, 0, w, h);
  if (draw) draw(renderer);
  else renderer.render(scene, camera);
  if (mode === 'bitmap') {
    const bitmap = /** @type {OffscreenCanvas} */ (/** @type {unknown} */ (renderer.domElement)).transferToImageBitmap();
    return { source: bitmap, sy: height - h, done: () => bitmap.close() };
  }
  return { source: renderer.domElement, sy: height - h };
}

/**
 * Whether cards can show renders without a 2D copy: in bitmap mode a card's
 * frame is cropped from the shared canvas on the GPU (createImageBitmap) and
 * handed to a `bitmaprenderer` canvas. The 2D copy (drawImage into the card's
 * 2D canvas) fell to 20 fps on a Kiosk Satellite tablet once a view was made
 * again after an overlay page: 2D canvases made then lose the fast path, while
 * the crop and hand-off kept 85 fps (tablet lab K3 bug 4, 2026-11-29).
 * @returns {boolean}
 */
export function directSupported() {
  return mode === 'bitmap' && typeof createImageBitmap === 'function' && typeof ImageBitmapRenderingContext !== 'undefined';
}

/** Per target: the newest frame started and the newest shown */
/** @type {WeakMap<ImageBitmapRenderingContext, { started: number, shown: number }>} */
const presented = new WeakMap();

/**
 * Show a render() result on a `bitmaprenderer` canvas of size `w x h`. The
 * crop resolves a task later; a frame that resolves after a newer one was
 * shown is dropped. Calls `out.done` once the shared bitmap is no longer needed.
 * @param {ImageBitmapRenderingContext} target
 * @param {{ source: CanvasImageSource, sy: number, done?: () => void }} out
 * @param {number} w
 * @param {number} h
 */
export function present(target, out, w, h) {
  const state = presented.get(target) ?? { started: 0, shown: 0 };
  presented.set(target, state);
  const seq = ++state.started;
  const source = /** @type {ImageBitmap} */ (out.source);
  // The whole shared canvas is this frame: hand it over as it is
  if (out.sy === 0 && source.width === w && source.height === h) {
    state.shown = seq;
    target.transferFromImageBitmap(source);
    return;
  }
  createImageBitmap(source, 0, out.sy, w, h).then((frame) => {
    out.done?.();
    if (seq < state.shown) { frame.close(); return; }
    state.shown = seq;
    target.transferFromImageBitmap(frame);
  }, () => out.done?.());
}

/**
 * Benchmark only: switch how renders reach the cards (takes effect for
 * scenes built after the shared context is next created).
 * @param {'bitmap' | 'blit'} next
 */
export function _setMode(next) {
  mode = next;
}

/** Live users, whether a context exists, contexts created so far, shader programs compiled and held (tests, benchmarks) */
export function stats() {
  return { users: users.size, context: !!renderer, created, width, height, mode, programs: renderer?.info.programs?.length ?? null };
}

/** Tests and benchmarks: the shared canvas (to simulate a context loss) */
export function _canvas() {
  return /** @type {HTMLCanvasElement | OffscreenCanvas | null} */ (renderer?.domElement ?? null);
}
