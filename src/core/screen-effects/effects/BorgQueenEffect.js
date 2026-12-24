/**
 * @fileoverview BorgQueenEffect — the Borg Queen intro (spike): the Queen is
 * lowered on cables and docks her spine into the dashboard; tendrils spread
 * from the socket and sections open onto alcoves. A scene of its own beside
 * the tendril intro and the assault.
 *
 * The Queen is the intro's model layer (borg-model-layer.js) over the worker's
 * canvas (BorgQueenGLWorker.js), which draws everything else.
 *
 * WebGL2 only: without it, or when the worker's WebGL fails, the tendril intro plays in
 * its place (BorgAssimilationEffect, its classic renderer), in the scene's colours.
 *
 * @module core/screen-effects/effects/BorgQueenEffect
 */

import { parseColor } from '../../themes/color-syntax.js';
import { webglAvailable } from '../../packs/backgrounds/webgl/webgl-support.js';
import { lcardsLog } from '../../../utils/lcards-logging.js';
import { loadChunk } from '../../../utils/update-notice.js';
import { prefersReducedMotion, onReducedMotionChange } from '../../../utils/reduced-motion.js';
import { BorgAssimilationEffect, borgIntroSupported, preloadBorgModel, loadModelLayer } from './BorgAssimilationEffect.js';
import { collectCardRects } from './BorgAssaultEffect.js';

const QUEEN_MODEL = 'builtin:borg_queen';
const LOCUTUS_MODEL = 'builtin:borg_locutus';

/** @type {Promise<typeof import('./borg-queen-sources.js')> | null} */
let sourcesLoad = null;

/**
 * Load the scene's worker source and layout builder once and keep them.
 * @returns {Promise<typeof import('./borg-queen-sources.js')>}
 */
export function preloadBorgQueen() {
    sourcesLoad ??= loadChunk(() => import('./borg-queen-sources.js')).catch((err) => {
        sourcesLoad = null;
        throw err;
    });
    return sourcesLoad;
}

/**
 * @param {unknown} value
 * @param {number[]} fallback
 * @returns {number[]}
 */
function colorFloats(value, fallback) {
    const c = parseColor(typeof value === 'string' ? value : '');
    return c ? [c.r / 255, c.g / 255, c.b / 255] : fallback;
}

/**
 * Where the Locutus model stands: a box 3.75 units square round a figure 2.8 units tall, in his alcove.
 * @param {{ locutus: { x: number, y: number, height: number } | null }} layout
 * @param {number} W
 * @param {number} H
 * @returns {{ at: number[], unit: number }}
 */
function locutusStage(layout, W, H) {
    const l = /** @type {{ x: number, y: number, height: number }} */ (layout.locutus);
    return { at: [l.x / W, l.y / H], unit: l.height / 2.8 / Math.min(W, H) };
}

/**
 * The Borg Queen intro for a `<canvas>` slot element.
 *
 * @param {HTMLCanvasElement} canvas - The managed canvas slot element (not transferred).
 * @param {Object} params
 * @param {number} [params.alcoveCount=8]    - Drone alcoves, 0 to 12: exactly that many, sized to fit.
 * @param {number} [params.tendrilCount=12]   - Tendrils from the socket.
 * @param {number} [params.dockDepth=0.4]     - How much of her spine goes into the socket, 0 (the tip touches) to 0.8.
 * @param {boolean} [params.locutus=true]     - Locutus of Borg stands in a large alcove of his own beside her.
 * @param {boolean} [params.dockHold=true]    - Once docked, the spine holds still where it enters the socket.
 * @param {string} [params.color='#00cc44']   - Tendrils and alcoves.
 * @param {string} [params.glowColor='#00ff66'] - Glows and lamps.
 * @param {number} [params.seed]              - The same layout every time.
 * @returns {() => void} Cleanup function.
 */
export function BorgQueenEffect(canvas, params = {}) {
    const parent = canvas.parentElement;
    if (!parent) return () => {};
    // The scene cannot play here: the tendril intro does (it skips itself where no intro can draw)
    const tendrils = () => BorgAssimilationEffect(canvas, { color: params.color, glowColor: params.glowColor });
    if (!borgIntroSupported() || !webglAvailable()) {
        lcardsLog.info('[BorgQueenEffect] WebGL2 not available: playing the tendril intro');
        return tendrils();
    }
    /** @type {(() => void) | null} the tendril intro's cleanup, once the scene has given way to it */
    let fallback = null;

    let stopped = false;
    /** @type {{ worker: Worker, blobUrl: string, canvas: HTMLCanvasElement } | null} */
    let current = null;
    /** @type {import('./borg-model-layer.js').BorgModelLayer | null} */
    let modelLayer = null;
    /** @type {import('./borg-model-layer.js').BorgModelLayer | null} */
    let locutusLayer = null;
    const size = () => ({ w: parent.clientWidth || window.innerWidth, h: parent.clientHeight || window.innerHeight });
    // One layout seed for the run, so a resize lays the same scene out again
    const seeded = { ...params, seed: Number.isFinite(Number(params.seed)) && params.seed !== undefined && params.seed !== null ? Number(params.seed) : Math.floor(Math.random() * 2147483647) };
    /** @type {any} the scene's sources, once loaded (the layout is built again from them on a resize) */
    let sources = null;
    const src = QUEEN_MODEL;
    const glow = colorFloats(params.glowColor, [0, 1, 0.4]);

    // The model first (it is kept once loaded), so the Queen is there when the worker's clock starts
    const model = Promise.all([loadModelLayer(), preloadBorgModel(src)]).catch((err) => {
        lcardsLog.warn(`[BorgQueenEffect] Borg model ${src} could not be shown:`, err);
        return null;
    });

    const locutusModel = params.locutus === false ? Promise.resolve(null) : preloadBorgModel(LOCUTUS_MODEL).catch((err) => {
        lcardsLog.warn(`[BorgQueenEffect] Borg model ${LOCUTUS_MODEL} could not be shown:`, err);
        return null;
    });

    Promise.all([preloadBorgQueen(), model, locutusModel]).then(([mod, loaded, locutus]) => {
        if (stopped) return;
        const { w: W, h: H } = size();
        const ownCanvas = document.createElement('canvas');
        ownCanvas.width = W;
        ownCanvas.height = H;
        ownCanvas.dataset.lcardsRenderer = 'webgl';
        ownCanvas.dataset.lcardsScene = 'borg-queen';
        Object.assign(ownCanvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', willChange: 'transform' });
        parent.insertBefore(ownCanvas, canvas.nextSibling);

        sources = mod;
        const layout = mod.buildBorgQueenLayout(W, H, collectCardRects(parent), seeded);
        ownCanvas.dataset.lcardsTargets = String(layout.alcoves.length);

        const blobUrl = URL.createObjectURL(new Blob([mod.queenWorkerSource], { type: 'application/javascript' }));
        const worker = new Worker(blobUrl);
        current = { worker, blobUrl, canvas: ownCanvas };
        worker.onmessage = (e) => {
            const msg = e.data ?? {};
            if (msg.type === 'fallback') {
                lcardsLog.info(`[BorgQueenEffect] WebGL scene stopped (${msg.reason}): playing the tendril intro`);
                if (stopped || fallback) return;
                release();
                fallback = tendrils();
            } else if (msg.type === 'stats') ownCanvas.dataset.lcardsFps = String(msg.fps);
            else if (msg.type === 'ready') ownCanvas.dataset.lcardsReady = 'true';
        };
        worker.addEventListener('error', (e) => lcardsLog.warn('[BorgQueenEffect] worker error:', e.message || e));

        const reducedMotion = prefersReducedMotion();
        const depth = mod.queenDockDepth(params.dockDepth);
        if (loaded) {
            const [layerMod, prepared] = loaded;
            modelLayer = layerMod.startBorgModelLayer({
                parent, after: ownCanvas, model: prepared, cubeAt: layout.arriveAt, W, H, glow, reducedMotion,
                onLost: () => { modelLayer = null; },
                stage: { at: [...mod.QUEEN_STAGE.at], unit: mod.QUEEN_STAGE.unit, descend: mod.QUEEN_DESCEND_MS,
                    // Nothing of her shows below the socket's centre: the spine goes in
                    clipBelow: (w, h) => Math.min(h - Math.min(w, h) * mod.QUEEN_STAGE.unit * 0.4, h * mod.QUEEN_STAGE.at[1] + Math.min(w, h) * mod.QUEEN_STAGE.unit * mod.queenSocketOffset(depth)),
                    // Docked, the spine is held where it enters the socket (that far along it)
                    pin: params.dockHold === false ? undefined : 1 - depth },
            });
        }
        if (loaded && locutus && layout.locutus) {
            locutusLayer = loaded[0].startBorgModelLayer({
                parent, after: ownCanvas, model: locutus, cubeAt: layout.locutus.at, W, H, glow, reducedMotion,
                onLost: () => { locutusLayer = null; },
                stage: { ...locutusStage(layout, W, H), fadeIn: 1100 },
            });
        }
        const offscreen = ownCanvas.transferControlToOffscreen();
        worker.postMessage({
            type: 'start',
            canvas: offscreen,
            layout,
            colors: { color: colorFloats(params.color, [0, 0.8, 0.27]), glow },
            options: { descendMs: mod.QUEEN_DESCEND_MS, doorMs: mod.QUEEN_DOOR_MS },
            reducedMotion,
        }, [offscreen]);
    }).catch((err) => lcardsLog.warn('[BorgQueenEffect] Could not start the scene:', err));

    const unsubscribeMotion = onReducedMotionChange((reduced) => {
        current?.worker.postMessage({ type: 'motion', reduced });
        modelLayer?.motion(reduced);
        locutusLayer?.motion(reduced);
    });

    // A resize lays the scene out again (after it settles), from the same seed
    /** @type {ResizeObserver | null} */
    let ro = null;
    /** @type {ReturnType<typeof setTimeout> | null} */
    let relayout = null;
    let lastSize = '';
    if (typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver((entries) => {
            const rect = entries[0]?.contentRect;
            if (!rect || !current) return;
            const w = Math.round(rect.width), h = Math.round(rect.height);
            if (`${w}x${h}` === lastSize) return;
            const first = lastSize === '';
            lastSize = `${w}x${h}`;
            if (first && w === current.canvas.width && h === current.canvas.height) return;
            current.worker.postMessage({ type: 'resize', width: w, height: h });
            modelLayer?.resize(w, h);
            locutusLayer?.resize(w, h);
            if (relayout !== null) clearTimeout(relayout);
            relayout = setTimeout(() => {
                relayout = null;
                if (stopped || !current || !sources) return;
                const layout = sources.buildBorgQueenLayout(w, h, collectCardRects(parent), seeded);
                current.canvas.dataset.lcardsTargets = String(layout.alcoves.length);
                current.worker.postMessage({ type: 'layout', layout });
                if (locutusLayer && layout.locutus) {
                    const st = locutusStage(layout, w, h);
                    locutusLayer.restage(st.at, st.unit, w, h);
                } else if (locutusLayer) {
                    // No room for him at this size
                    locutusLayer.stop();
                    locutusLayer = null;
                }
            }, 300);
        });
        ro.observe(parent);
    }

    /** Stop the scene's own worker and models */
    function release() {
        modelLayer?.stop();
        modelLayer = null;
        locutusLayer?.stop();
        locutusLayer = null;
        const run = current;
        current = null;
        if (!run) return;
        run.worker.postMessage({ type: 'stop' });
        setTimeout(() => { run.worker.terminate(); URL.revokeObjectURL(run.blobUrl); run.canvas.remove(); }, 100);
    }

    return () => {
        stopped = true;
        ro?.disconnect();
        if (relayout !== null) clearTimeout(relayout);
        relayout = null;
        unsubscribeMotion?.();
        release();
        fallback?.();
        fallback = null;
    };
}
