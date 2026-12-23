/**
 * @fileoverview BorgAssaultEffect — the Borg assault intro (spike): a Borg cube
 * looms over the dashboard and takes it apart, section by section. A scene of
 * its own beside the tendril intro (BorgAssimilationEffect.js), which it does
 * not change.
 *
 * The page cannot hand its pixels to a canvas, so nothing here moves the real
 * cards: the effect reads where the cards are, once, and the worker
 * (BorgAssaultGLWorker.js) paints holes over those places and stand-in pieces
 * that leave them. The cube is the intro's model layer (borg-model-layer.js),
 * under the worker's canvas so the beams start on its faces.
 *
 * WebGL2 only: without it (or without OffscreenCanvas and Worker) nothing is drawn.
 *
 * @module core/screen-effects/effects/BorgAssaultEffect
 */

import { parseColor } from '../../themes/color-syntax.js';
import { webglAvailable } from '../../packs/backgrounds/webgl/webgl-support.js';
import { lcardsLog } from '../../../utils/lcards-logging.js';
import { loadChunk } from '../../../utils/update-notice.js';
import { prefersReducedMotion, onReducedMotionChange } from '../../../utils/reduced-motion.js';
import { borgIntroSupported, preloadBorgModel, DEFAULT_BORG_MODEL } from './BorgAssimilationEffect.js';

/** @type {Promise<typeof import('./borg-assault-sources.js')> | null} */
let sourcesLoad = null;

/**
 * Load the scene's worker source and layout builder once and keep them.
 * @returns {Promise<typeof import('./borg-assault-sources.js')>}
 */
export function preloadBorgAssault() {
    sourcesLoad ??= loadChunk(() => import('./borg-assault-sources.js')).catch((err) => {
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
 * Where the dashboard's cards are, relative to `origin`: every `hui-card`
 * under <home-assistant>, through the shadow roots. One walk, when the scene starts.
 * @param {HTMLElement} origin
 * @returns {{ x: number, y: number, w: number, h: number }[]}
 */
export function collectCardRects(origin) {
    const o = origin.getBoundingClientRect();
    /** @type {{ x: number, y: number, w: number, h: number }[]} */
    const out = [];
    let budget = 30000;
    const walk = (/** @type {Element | ShadowRoot} */ node) => {
        for (const el of node.children) {
            if (--budget < 0 || out.length >= 200) return;
            if (el.hasAttribute('data-lcards-screen-effect-portal')) continue;
            if (el.localName === 'hui-card') {
                // hui-card itself has no box worth the name: its card does
                const r = (el.firstElementChild ?? el).getBoundingClientRect();
                if (r.width > 0 && r.height > 0) out.push({ x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height });
            }
            if (el.shadowRoot) walk(el.shadowRoot);
            walk(el);
        }
    };
    const root = document.querySelector('home-assistant');
    if (root) walk(root.shadowRoot ?? root);
    return out;
}

/**
 * The Borg assault intro for a `<canvas>` slot element.
 *
 * @param {HTMLCanvasElement} canvas - The managed canvas slot element (not transferred).
 * @param {Object} params
 * @param {string} [params.mode='cut']        - 'cut' (cutting beam and tractor beam), 'blast' (weapons fire, debris) or 'mixed'.
 * @param {number} [params.targetCount=0]     - How many sections the cube takes; 0 for the whole screen.
 * @param {number} [params.interval=1000]     - ms between the first shots (they come faster as it goes on).
 * @param {string} [params.backdrop='mixed']  - Behind the holes: 'mixed' (stars and gas), 'stars', 'gas', 'lattice' or 'black'.
 * @param {string} [params.ending='space']    - With the whole screen taken: 'space' (the rest goes too, the cube alone
 *                                              over the backdrop), 'lattice' (Borg lattice grows over everything) or 'none'.
 * @param {string} [params.color='#00cc44']   - The pieces' colour.
 * @param {string} [params.glowColor='#00ff66'] - Beams and glowing edges.
 * @param {string} [params.src]               - The model, default builtin:borg_cube.
 * @param {number} [params.seed]              - The same layout every time.
 * @returns {() => void} Cleanup function.
 */
export function BorgAssaultEffect(canvas, params = {}) {
    const parent = canvas.parentElement;
    if (!parent) return () => {};
    if (!borgIntroSupported() || !webglAvailable()) {
        lcardsLog.debug('[BorgAssaultEffect] WebGL2, OffscreenCanvas or Worker not available: effect skipped');
        return () => {};
    }

    let stopped = false;
    /** @type {{ worker: Worker, blobUrl: string, canvas: HTMLCanvasElement } | null} */
    let current = null;
    /** @type {import('./borg-model-layer.js').BorgModelLayer | null} */
    let modelLayer = null;
    /** @type {ReturnType<typeof setTimeout> | null} */
    let raiseTimer = null;
    const size = () => ({ w: parent.clientWidth || window.innerWidth, h: parent.clientHeight || window.innerHeight });
    const src = typeof params.src === 'string' && params.src.trim() ? params.src.trim() : DEFAULT_BORG_MODEL;
    const glow = colorFloats(params.glowColor, [0, 1, 0.4]);

    // The model first (it is kept once loaded), so the cube is there when the worker's clock starts
    const model = Promise.all([import('./borg-model-layer.js'), preloadBorgModel(src)]).catch((err) => {
        lcardsLog.warn(`[BorgAssaultEffect] Borg model ${src} could not be shown:`, err);
        return null;
    });

    Promise.all([preloadBorgAssault(), model]).then(([mod, loaded]) => {
        if (stopped) return;
        const { w: W, h: H } = size();
        const ownCanvas = document.createElement('canvas');
        ownCanvas.width = W;
        ownCanvas.height = H;
        ownCanvas.dataset.lcardsRenderer = 'webgl';
        ownCanvas.dataset.lcardsScene = 'borg-assault';
        Object.assign(ownCanvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', willChange: 'transform' });
        parent.insertBefore(ownCanvas, canvas.nextSibling);

        const layout = mod.buildBorgAssaultLayout(W, H, collectCardRects(parent), params);
        ownCanvas.dataset.lcardsTargets = String(layout.targets.length);
        lcardsLog.debug('[BorgAssaultEffect] layout', { targets: layout.targets.length, shards: layout.shards.length });

        const blobUrl = URL.createObjectURL(new Blob([mod.assaultWorkerSource], { type: 'application/javascript' }));
        const worker = new Worker(blobUrl);
        current = { worker, blobUrl, canvas: ownCanvas };
        worker.onmessage = (e) => {
            const msg = e.data ?? {};
            if (msg.type === 'fallback') lcardsLog.warn(`[BorgAssaultEffect] WebGL scene stopped (${msg.reason})`);
            else if (msg.type === 'stats') ownCanvas.dataset.lcardsFps = String(msg.fps);
            else if (msg.type === 'ready') ownCanvas.dataset.lcardsReady = 'true';
        };
        worker.addEventListener('error', (e) => lcardsLog.warn('[BorgAssaultEffect] worker error:', e.message || e));

        const reducedMotion = prefersReducedMotion();
        if (loaded) {
            const [layerMod, prepared] = loaded;
            modelLayer = layerMod.startBorgModelLayer({
                parent, after: ownCanvas, model: prepared, cubeAt: layout.cubeAt, W, H, glow, reducedMotion,
                onLost: () => { modelLayer = null; },
                stage: { ...mod.ASSAULT_CUBE, at: [...mod.ASSAULT_CUBE.at], under: true },
            });
        }
        const backdrop = mod.ASSAULT_BACKDROPS[/** @type {keyof typeof mod.ASSAULT_BACKDROPS} */ (params.backdrop)] ?? 0;
        // The ending paints over the whole screen: the cube comes out on top of it
        if (Number.isFinite(layout.endAt)) raiseTimer = setTimeout(() => modelLayer?.raise(), reducedMotion ? 0 : layout.endAt);
        const offscreen = ownCanvas.transferControlToOffscreen();
        worker.postMessage({
            type: 'start',
            canvas: offscreen,
            layout,
            colors: { color: colorFloats(params.color, [0, 0.8, 0.27]), glow },
            options: {
                cutMs: mod.ASSAULT_CUT_MS, pullMs: mod.ASSAULT_PULL_MS, boltMs: mod.ASSAULT_BOLT_MS, endMs: mod.ASSAULT_END_MS,
                backdrop, endBackdrop: params.ending === 'lattice' ? mod.ASSAULT_BACKDROPS.lattice : backdrop,
            },
            reducedMotion,
        }, [offscreen]);
    }).catch((err) => lcardsLog.warn('[BorgAssaultEffect] Could not start the scene:', err));

    const unsubscribeMotion = onReducedMotionChange((reduced) => {
        current?.worker.postMessage({ type: 'motion', reduced });
        modelLayer?.motion(reduced);
    });

    // Spike: the layout is built once, so a resize keeps the picture's scale but not the cards' new places
    /** @type {ResizeObserver | null} */
    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver((entries) => {
            const rect = entries[0]?.contentRect;
            if (!rect) return;
            current?.worker.postMessage({ type: 'resize', width: Math.round(rect.width), height: Math.round(rect.height) });
            modelLayer?.resize(Math.round(rect.width), Math.round(rect.height));
        });
        ro.observe(parent);
    }

    return () => {
        stopped = true;
        if (raiseTimer !== null) clearTimeout(raiseTimer);
        ro?.disconnect();
        unsubscribeMotion?.();
        modelLayer?.stop();
        modelLayer = null;
        const run = current;
        current = null;
        if (!run) return;
        run.worker.postMessage({ type: 'stop' });
        setTimeout(() => { run.worker.terminate(); URL.revokeObjectURL(run.blobUrl); run.canvas.remove(); }, 100);
    };
}
