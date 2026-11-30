/**
 * Whether three.js background scenes can run on this page (main chunk; no
 * three.js here). Probed once with a throwaway WebGL2 context, which is freed
 * straight away.
 *
 * A lost shared context is not the end: while it is lost, cards draw their
 * Canvas2D fallback, and a context is tried again after 1 s, 3 s and 10 s. The
 * first that works ends the loss and fires `lcards:webgl-restored` on window,
 * so astrometrics and background scenes rebuild on WebGL. Only when all three
 * fail, or the context is lost three times within two minutes, is WebGL marked broken for the page (tablet lab K3 bug 2, 2026-11-29:
 * a loss used to leave "3D view unavailable" until a reload).
 *
 * @module core/packs/backgrounds/webgl/webgl-support
 */

/** Fired on window when WebGL works again after a context loss */
export const WEBGL_RESTORED_EVENT = 'lcards:webgl-restored';

/** Retry delays after a loss, in ms */
const RETRY_MS = [1000, 3000, 10000];

/** @type {boolean | null} */
let available = null;
let broken = false;
let lost = false;
/** @type {ReturnType<typeof setTimeout> | null} */
let retryTimer = null;
/** When recent losses happened: three within LOSS_WINDOW_MS mean the GPU keeps dropping it */
/** @type {number[]} */
let lossTimes = [];
const LOSS_WINDOW_MS = 120000;

/** A throwaway WebGL2 context works right now (freed straight away) */
function probe() {
  try {
    if (typeof document === 'undefined' || typeof WebGL2RenderingContext === 'undefined') return false;
    const gl = document.createElement('canvas').getContext('webgl2');
    const ok = !!gl && !gl.isContextLost();
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return ok;
  } catch {
    return false;
  }
}

/** @returns {boolean} */
export function webglAvailable() {
  if (broken || lost) return false;
  if (available === null) available = probe();
  return available;
}

/** Whether the page is waiting out a context loss (a restore may follow) */
export function webglLost() {
  return lost && !broken;
}

/**
 * The shared context was lost: draw the fallbacks until a new context works
 * (retried after 1, 3 and 10 s), then fire WEBGL_RESTORED_EVENT.
 */
export function markWebGLLost() {
  if (broken || lost) return;
  const now = Date.now();
  lossTimes = [...lossTimes.filter((t) => now - t < LOSS_WINDOW_MS), now];
  // lost again and again straight after each restore: stop rebuilding
  if (lossTimes.length >= 3) {
    markWebGLBroken();
    return;
  }
  lost = true;
  scheduleRetry(0);
}

/** @param {number} attempt */
function scheduleRetry(attempt) {
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = setTimeout(() => {
    retryTimer = null;
    if (!lost) return;
    if (probe()) {
      lost = false;
      available = true;
      if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(WEBGL_RESTORED_EVENT));
    } else if (attempt + 1 < RETRY_MS.length) {
      scheduleRetry(attempt + 1);
    } else {
      lost = false;
      broken = true;
    }
  }, RETRY_MS[attempt]);
}

/** WebGL cannot be used on this page: fallbacks from now on */
export function markWebGLBroken() {
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = null;
  lost = false;
  broken = true;
}

/**
 * Tests only: force the probe result (null re-probes).
 * @param {boolean | null} value
 */
export function _setWebGLAvailableForTests(value) {
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = null;
  available = value;
  broken = false;
  lost = false;
  lossTimes = [];
}
