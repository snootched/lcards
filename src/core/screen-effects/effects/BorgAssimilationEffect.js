/**
 * @fileoverview BorgAssimilationEffect — main-thread entry point + inline worker.
 *
 * Creates a sibling <canvas> alongside the SEM-managed slot canvas, then runs
 * the draw loop in a DedicatedWorker via an inline Blob URL.  A Blob worker
 * (rather than a separate worker file URL) keeps the effect self-contained:
 * no extra file has to be resolved against the integration's static path.
 *
 * Two renderers:
 *   - WebGL2 (`renderer: auto`/`webgl`, the default): BorgAssimilationGLWorker.js
 *     draws the layout from borg-layout.js (assimilation front, circuitry,
 *     glowing tendrils, the Borg cube, signal corruption). With `cubeStyle:
 *     model` a glTF model takes the cube's place, drawn on the page by
 *     borg-model-layer.js (three.js) over the worker's canvas.
 *   - Classic Canvas2D (`renderer: canvas`): BorgAssimilationWorker.js, unchanged.
 * Without WebGL2, or when the GL worker reports a failure, the classic one runs.
 *
 * The worker sources are `?raw` strings in a lazy chunk (borg-worker-sources.js),
 * loaded when the effect starts, or ahead of time by preloadBorgIntro() (the
 * preset's `preload`): the connection overlay plays the intro when Home
 * Assistant is unreachable, so the chunk can't be fetched then.
 *
 * The SEM-provided canvas is never transferred so it remains usable by
 * other effects (GlitchEffect, etc.) after the Borg sequence finishes.
 *
 * @module core/screen-effects/effects/BorgAssimilationEffect
 */

import { buildBorgLayout, BORG_FRONT_MS } from './borg-layout.js';
import { parseColor } from '../../themes/color-syntax.js';
import { webglAvailable } from '../../packs/backgrounds/webgl/webgl-support.js';
import { lcardsLog } from '../../../utils/lcards-logging.js';
import { loadChunk } from '../../../utils/update-notice.js';
import { prefersReducedMotion, onReducedMotionChange } from '../../../utils/reduced-motion.js';

/**
 * The last intro runs, for window.lcards.debug.borg.report(): what was
 * launched, what the worker said, and frames drawn on the worker's rAF, on its
 * timers and on the page, once a second (K4: replaces the pasted
 * reports/kiosk/borg-diag.js).
 * @type {any[]}
 */
const runs = [];

/** One line per run: what the numbers mean */
function runVerdict(/** @type {any} */ run) {
    const last = run.samples[run.samples.length - 1];
    if (run.errors.length) return `WORKER ERROR: ${run.errors[0]}`;
    if (!last) return 'WORKER SILENT: no report from the worker';
    const frames = last.raf + last.timer;
    if (frames === 0) return last.page > 10 ? `NO WORKER FRAMES: the page drew ${last.page} frames, the worker none` : `PAGE NOT PAINTING (${last.page} page frames)`;
    if (last.timer > 0 && last.raf === 0) return `DRAWING ON TIMERS: the worker's rAF never fired, ${last.timer} timer frames`;
    return `OK: ${frames} worker frames in ${Math.round(last.t / 1000)} s (${last.raf} rAF, ${last.timer} timer), page ${last.page}`;
}

/**
 * The Borg intro report (window.lcards.debug.borg.report()): environment and
 * the last runs, as JSON text to paste into an issue.
 * @returns {string}
 */
export function borgReport() {
    let gpu = null;
    try {
        const gl = document.createElement('canvas').getContext('webgl2');
        const ext = gl?.getExtension('WEBGL_debug_renderer_info');
        gpu = gl ? String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : 'no WebGL2';
        gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch (e) { gpu = `error: ${e}`; }
    const env = {
        lcards: /** @type {any} */ (window).lcards?.version ?? null,
        ua: navigator.userAgent,
        gpu,
        offscreenCanvas: typeof OffscreenCanvas !== 'undefined',
        reducedMotion: prefersReducedMotion(),
        kiosk: /** @type {any} */ (window).kioskSatellite ? { masked: !!(/** @type {any} */ (window).__ksVisibilityMasked) } : null,
    };
    return JSON.stringify({ env, runs: runs.map((run) => ({ verdict: runVerdict(run), ...run })) }, null, 1);
}

/**
 * A resolved colour as 0-1 floats for the shaders.
 * @param {unknown} value
 * @param {number[]} fallback
 * @returns {number[]}
 */
function colorFloats(value, fallback) {
    const c = parseColor(typeof value === 'string' ? value : '');
    return c ? [c.r / 255, c.g / 255, c.b / 255] : fallback;
}

/**
 * A resolved colour as `rgb(r, g, b)` for the classic worker, whose gradient
 * stops throw on anything but hex and rgb(): an unresolved `var(--lcars-martian)`
 * (no HA-LCARS theme) froze the intro on its first frame.
 * @param {unknown} value
 * @param {string} fallback
 * @returns {string}
 */
function colorRgb(value, fallback) {
    const c = parseColor(typeof value === 'string' ? value : '');
    return c ? `rgb(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)})` : fallback;
}

/**
 * Borg assimilation intro animation for a `<canvas>` slot element.
 *
 * @param {HTMLCanvasElement} canvas - The managed canvas slot element (not transferred).
 * @param {Object} params
 * @param {number}  [params.siteCount=7]          - Number of injection sites.
 * @param {number}  [params.tendrilsPerSite=8]    - Bézier tendrils per site.
 * @param {number}  [params.tendrilLength=600]    - Maximum tendril length in px.
 * @param {number}  [params.particleCount=2]      - Nano-probe particles (WebGL: pulses) per tendril.
 * @param {string}  [params.color='#00cc44']      - Primary tendril / site colour.
 * @param {string}  [params.glowColor='#00ff66']  - Inner glow colour at each site.
 * @param {string}  [params.renderer='auto']      - 'auto' | 'webgl' | 'canvas' (the classic intro).
 * @param {boolean} [params.cube=true]            - WebGL: the Borg cube at the centre.
 * @param {string}  [params.cubeStyle='detailed'] - WebGL: 'detailed' (solid cube with machinery,
 *                                                  lattice, glow spots, halo), 'classic' (wireframe) or
 *                                                  'model' (a glTF model, `src`, drawn by borg-model-layer.js).
 * @param {string}  [params.src]                  - WebGL, cubeStyle 'model': the model, `builtin:<key>`,
 *                                                  `media-source://...` or a path (default builtin:borg_cube).
 * @param {number}  [params.corruption=0.5]       - WebGL: signal corruption strength, 0 to 1.
 * @param {number}  [params.overrun=0.65]         - WebGL: darkness behind the assimilation front, 0 to 1.
 * @param {number}  [params.seed]                 - WebGL: the same layout every time.
 * @returns {() => void} Cleanup function — stops the worker and removes the sibling canvas.
 */
/** @type {Promise<typeof import('./borg-worker-sources.js')> | null} */
let sourcesLoad = null;

/**
 * Load the intro's worker sources once and keep them (a failed load is tried
 * again on the next call). The effect and the connection overlay's warm-up share it.
 * @returns {Promise<typeof import('./borg-worker-sources.js')>}
 */
export function preloadBorgIntro() {
    sourcesLoad ??= loadChunk(() => import('./borg-worker-sources.js')).catch((err) => {
        sourcesLoad = null;
        throw err;
    });
    return sourcesLoad;
}

/** The built-in model `cube: model` shows without a `src` */
export const DEFAULT_BORG_MODEL = 'builtin:borg_cube';

/** @type {Promise<typeof import('./borg-model-layer.js')> | null} */
let modelLayerLoad = null;

/**
 * The model layer's chunk (three.js and the model loader), loaded once.
 * @returns {Promise<typeof import('./borg-model-layer.js')>}
 */
export function loadModelLayer() {
    modelLayerLoad ??= loadChunk(() => import('./borg-model-layer.js')).catch((err) => {
        modelLayerLoad = null;
        throw err;
    });
    return modelLayerLoad;
}

/**
 * Load the intro's model and keep it (`cube: model`): the effect, and the
 * connection overlay's warm-up so the offline intro has it.
 * @param {string} [src] - default the built-in Borg cube
 * @returns {Promise<import('./borg-model-layer.js').PreparedModel>}
 */
export function preloadBorgModel(src = DEFAULT_BORG_MODEL) {
    return loadModelLayer().then((mod) => mod.prepareBorgModel(src));
}

/** True when this browser can draw the intro (OffscreenCanvas and Worker). */
export function borgIntroSupported() {
    return typeof HTMLCanvasElement !== 'undefined'
        && typeof HTMLCanvasElement.prototype.transferControlToOffscreen === 'function'
        && typeof Worker !== 'undefined';
}

export function BorgAssimilationEffect(canvas, params = {}) {
    const parent = canvas.parentElement;
    if (!parent) return () => {}; // effect canvas not mounted: nothing to attach a sibling to
    if (!borgIntroSupported()) {
        lcardsLog.debug('[BorgAssimilationEffect] OffscreenCanvas or Worker not available: effect skipped');
        return () => {};
    }

    /** @type {{ worker: Worker, blobUrl: string, canvas: HTMLCanvasElement } | null} */
    let current = null;
    /** @type {{ classicWorkerSource: string, glWorkerSource: string } | null} */
    let sources = null;
    let stopped = false;
    /** @type {import('./borg-model-layer.js').BorgModelLayer | null} the model over the worker's canvas (cubeStyle: model) */
    let modelLayer = null;
    const size = () => ({ w: parent.clientWidth || window.innerWidth, h: parent.clientHeight || window.innerHeight });

    /**
     * Start one worker on a fresh sibling canvas.
     * @param {'webgl'|'canvas'} kind
     */
    const launch = (kind) => {
        if (!sources) return;
        const { w: W, h: H } = size();
        // Create a fresh sibling canvas that we own and can safely transfer.
        // The SEM-provided `canvas` is left untouched so other effects can reuse it.
        const ownCanvas = document.createElement('canvas');
        ownCanvas.width  = W;
        ownCanvas.height = H;
        ownCanvas.dataset.lcardsRenderer = kind;
        Object.assign(ownCanvas.style, {
            position:      'absolute',
            inset:         '0',
            width:         '100%',
            height:        '100%',
            pointerEvents: 'none',
            // The classic draws dark-on-light through multiply; the WebGL picture
            // carries its own alpha (the overrun behind the front)
            mixBlendMode:  kind === 'canvas' ? 'multiply' : 'normal',
            // Promote to own compositor layer so compositing is GPU-accelerated.
            willChange:    'transform',
        });

        // Insert immediately after the SEM canvas so z-order is correct.
        parent.insertBefore(ownCanvas, canvas.nextSibling);

        // Build an inline Blob worker from the pre-bundled source string.
        // URL.createObjectURL is revoked in the cleanup function.
        const blobUrl = URL.createObjectURL(
            new Blob([kind === 'webgl' ? sources.glWorkerSource : sources.classicWorkerSource], { type: 'application/javascript' })
        );
        const worker = new Worker(blobUrl);
        current = { worker, blobUrl, canvas: ownCanvas };
        // the report's record of this run (debug.borg.report())
        const run = {
            at: new Date().toISOString(), renderer: kind, size: `${W}x${H}`, visibility: document.visibilityState,
            kioskMasked: !!(/** @type {any} */ (window).__ksVisibilityMasked), readyMs: /** @type {number|null} */ (null),
            fallback: /** @type {string|null} */ (null), errors: /** @type {string[]} */ ([]), samples: /** @type {any[]} */ ([]),
            model: /** @type {Record<string, any>|null} */ (null),
        };
        runs.push(run);
        if (runs.length > 5) runs.shift();
        const runT0 = performance.now();
        let pageFrames = 0;
        const countPage = () => { pageFrames++; if (current?.worker === worker && run.samples.length < 30) requestAnimationFrame(countPage); };
        requestAnimationFrame(countPage);
        const onDiag = (/** @type {any} */ msg) => {
            if (msg?.type !== 'diag' || run.samples.length >= 30) return;
            run.samples.push({ t: msg.t, raf: msg.raf, timer: msg.timer, page: pageFrames, ...(msg.cube ? { cube: msg.cube } : {}) });
        };
        worker.addEventListener('message', (e) => onDiag(e.data));
        worker.addEventListener('error', (e) => { run.errors.push(String(e.message || e)); });

        // Transfer our sibling canvas to the worker thread.
        const offscreen = ownCanvas.transferControlToOffscreen();
        // The worker has no matchMedia: it gets the reduced-motion setting here and on change
        const reducedMotion = prefersReducedMotion();
        if (kind === 'canvas') {
            const classicParams = { ...params, color: colorRgb(params.color, '#00cc44'), glowColor: colorRgb(params.glowColor, '#00ff66') };
            worker.postMessage({ type: 'start', canvas: offscreen, params: classicParams, reducedMotion }, [offscreen]);
            return;
        }

        worker.onmessage = (e) => {
            const msg = e.data ?? {};
            if (msg.type === 'fallback') {
                run.fallback = String(msg.reason);
                lcardsLog.info(`[BorgAssimilationEffect] WebGL intro unavailable (${msg.reason}): playing the classic intro`);
                if (stopped || current?.worker !== worker) return;
                dispose(current);
                launch('canvas');
            } else if (msg.type === 'stats') {
                ownCanvas.dataset.lcardsFps = String(msg.fps);
                lcardsLog.debug(`[BorgAssimilationEffect] WebGL intro: ${msg.fps} fps`);
            } else if (msg.type === 'ready') {
                ownCanvas.dataset.lcardsReady = 'true';
                run.readyMs = Math.round(performance.now() - runT0);
            }
        };
        const layout = buildBorgLayout(W, H, params);
        const glow = colorFloats(params.glowColor, [0, 1, 0.4]);
        const wantsModel = params.cube !== false && params.cubeStyle === 'model';
        if (wantsModel) {
            const src = typeof params.src === 'string' && params.src.trim() ? params.src.trim() : DEFAULT_BORG_MODEL;
            /** @type {Record<string, any>} */
            const model = { src, error: null, stats: null };
            run.model = model;
            const showCube = (/** @type {unknown} */ err) => {
                model.error = String(/** @type {any} */ (err)?.message ?? err);
                lcardsLog.warn(`[BorgAssimilationEffect] Borg model ${src} could not be shown (${model.error}): drawing the detailed cube`);
                if (current?.worker === worker) worker.postMessage({ type: 'cube' });
            };
            Promise.all([loadModelLayer(), preloadBorgModel(src)]).then(([mod, prepared]) => {
                if (stopped || current?.worker !== worker) return;
                const { w, h } = size();
                modelLayer = mod.startBorgModelLayer({
                    parent, after: ownCanvas, model: prepared, cubeAt: layout.cubeAt, W: w, H: h, glow,
                    reducedMotion: prefersReducedMotion(), onLost: () => { modelLayer = null; showCube('WebGL context lost'); },
                });
                model.stats = modelLayer.stats;
            }).catch(showCube);
        }
        worker.postMessage({
            type: 'start',
            canvas: offscreen,
            layout,
            colors: {
                color: colorFloats(params.color, [0, 0.8, 0.27]),
                glow,
            },
            options: {
                cube: params.cube !== false,
                cubeStyle: wantsModel ? 'model' : params.cubeStyle === 'classic' ? 'classic' : 'detailed',
                corruption: Number.isFinite(Number(params.corruption)) ? Number(params.corruption) : 0.5,
                overrun: Number.isFinite(Number(params.overrun)) ? Number(params.overrun) : 0.65,
                particleCount: Number.isFinite(Number(params.particleCount)) ? Number(params.particleCount) : 2,
                frontMs: BORG_FRONT_MS,
            },
            reducedMotion,
        }, [offscreen]);
    };

    /** @param {{ worker: Worker, blobUrl: string, canvas: HTMLCanvasElement } | null} run */
    const dispose = (run) => {
        if (!run) return;
        run.worker.terminate();
        URL.revokeObjectURL(run.blobUrl);
        run.canvas.remove();
        if (current === run) current = null;
    };

    const renderer = params.renderer === 'canvas' ? 'canvas' : 'webgl';
    preloadBorgIntro().then((mod) => {
        if (stopped) return;
        sources = mod;
        launch(renderer === 'webgl' && webglAvailable() ? 'webgl' : 'canvas');
    }).catch((err) => lcardsLog.warn('[BorgAssimilationEffect] Could not load the intro:', err));

    const unsubscribeMotion = onReducedMotionChange((reduced) => {
        current?.worker.postMessage({ type: 'motion', reduced });
        modelLayer?.motion(reduced);
    });

    // Forward resize events so the draw buffer matches the container.
    let _ro = null;
    if (typeof ResizeObserver !== 'undefined') {
        _ro = new ResizeObserver(entries => {
            const rect = entries[0]?.contentRect;
            if (!rect) return;
            current?.worker.postMessage({
                type:   'resize',
                width:  Math.round(rect.width),
                height: Math.round(rect.height),
            });
            modelLayer?.resize(Math.round(rect.width), Math.round(rect.height));
        });
        _ro.observe(parent);
    }

    return () => {
        stopped = true;
        if (_ro) { _ro.disconnect(); _ro = null; }
        unsubscribeMotion?.();
        modelLayer?.stop();
        modelLayer = null;
        const run = current;
        if (!run) return;
        run.worker.postMessage({ type: 'stop' });
        // Give the worker one tick to clear the canvas before terminating.
        setTimeout(() => dispose(run), 100);
    };
}
