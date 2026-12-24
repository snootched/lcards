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
 * WebGL2 only: without it, or when the worker's WebGL fails, the tendril intro plays in
 * its place (BorgAssimilationEffect, its classic renderer), in the scene's colours.
 *
 * @module core/screen-effects/effects/BorgAssaultEffect
 */

import { parseColor } from '../../themes/color-syntax.js';
import { resolveColor } from '../../themes/resolve-color.js';
import { webglAvailable } from '../../packs/backgrounds/webgl/webgl-support.js';
import { lcardsLog } from '../../../utils/lcards-logging.js';
import { loadChunk } from '../../../utils/update-notice.js';
import { prefersReducedMotion, onReducedMotionChange } from '../../../utils/reduced-motion.js';
import { BorgAssimilationEffect, borgIntroSupported, preloadBorgModel, loadModelLayer } from './BorgAssimilationEffect.js';
import { borgAssaultModel } from '../../borg/borg-scenes.js';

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
 * Four colours of the dashboard, as 0-1 floats, for the pieces' LCARS faces: the LCARdS
 * orange family the buttons and panels default to (which the Borg palette turns green)
 * and the theme's quaternary role for contrast, read from the page's CSS variables (no
 * pixels), so the pieces are in the dashboard's colours of the moment.
 * @param {Element} el - where CSS variables are read
 * @returns {number[][]}
 */
export function dashboardPalette(el) {
    const roles = [
        ['var(--lcards-orange)', [1, 0.6, 0]], ['var(--lcards-orange-medium-light)', [1, 0.75, 0.4]],
        ['var(--lcards-orange-dark)', [0.75, 0.35, 0]], ['var(--lcars-ui-quaternary, var(--lcards-gray-medium))', [0.6, 0.6, 0.65]],
    ];
    return roles.map(([value, fallback]) => colorFloats(resolveColor(value, { concrete: true, element: el, fallback: '' }), /** @type {number[]} */ (fallback)));
}

/**
 * Where the dashboard's cards are, relative to `origin`: every `hui-card`, `ha-card` and
 * `ha-expansion-panel`
 * under <home-assistant>, through the shadow roots. One walk, when the scene starts.
 * @param {HTMLElement} origin
 * @returns {{ x: number, y: number, w: number, h: number }[]}
 */
export function collectCardRects(origin) {
    // Dashboard cards, and the boxes of other pages (the config panel's sections, settings cards)
    const BOXES = new Set(['hui-card', 'ha-card', 'ha-expansion-panel']);
    const o = origin.getBoundingClientRect();
    /** @type {{ x: number, y: number, w: number, h: number }[]} */
    const out = [];
    let budget = 30000;
    const walk = (/** @type {Element | ShadowRoot} */ node) => {
        for (const el of node.children) {
            if (--budget < 0 || out.length >= 200) return;
            if (el.hasAttribute('data-lcards-screen-effect-portal')) continue;
            if (BOXES.has(el.localName)) {
                // hui-card itself has no box worth the name: its card does
                const r = (el.localName === 'hui-card' ? el.firstElementChild ?? el : el).getBoundingClientRect();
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
 * @param {string} [params.attack='cut']      - 'cut' (cutting beam and tractor beam), 'blast' (weapons fire, debris) or 'mixed'.
 * @param {string} [params.extent='whole']   - 'whole' (every section, then the ending) or 'part'.
 * @param {number} [params.portion=50]        - With extent 'part': the share of the sections taken, 10 to 90 (%).
 * @param {number} [params.interval=1000]     - ms between the first shots (they come faster as it goes on).
 * @param {string} [params.backdrop='mixed']  - Behind the holes: 'mixed' (stars and gas), 'stars', 'gas', 'lattice' or 'black'.
 * @param {string} [params.ending='space']    - With the whole screen taken: 'space' (the rest goes too, the cube alone
 *                                              over the backdrop), 'lattice' (Borg lattice grows over everything) or 'none'.
 * @param {string} [params.color='#00cc44']   - The pieces' colour.
 * @param {string} [params.glowColor='#00ff66'] - Beams and glowing edges.
 * @param {string} [params.src]               - builtin:borg_cube (default) or builtin:borg_sphere.
 * @param {string} [params.pieces='interface'] - What the pieces show: 'interface' (LCARS in the dashboard's colours) or 'plating' (the back of a console).
 * @param {number} [params.seed]              - The same layout every time.
 * @returns {() => void} Cleanup function.
 */
export function BorgAssaultEffect(canvas, params = {}) {
    const parent = canvas.parentElement;
    if (!parent) return () => {};
    // The scene cannot play here: the tendril intro does (it skips itself where no intro can draw)
    const tendrils = () => BorgAssimilationEffect(canvas, { color: params.color, glowColor: params.glowColor });
    if (!borgIntroSupported() || !webglAvailable()) {
        lcardsLog.info('[BorgAssaultEffect] WebGL2 not available: playing the tendril intro');
        return tendrils();
    }

    let stopped = false;
    /** @type {ReturnType<typeof setTimeout> | null} */
    let paletteTimer = null;
    /** @type {(() => void) | null} the tendril intro's cleanup, once the scene has given way to it */
    let fallback = null;
    // One layout seed for the run, so a resize lays the same attack out again
    const seeded = { ...params, seed: Number.isFinite(Number(params.seed)) && params.seed !== undefined && params.seed !== null ? Number(params.seed) : Math.floor(Math.random() * 2147483647) };
    let startedAt = 0;
    /** @type {typeof import('./borg-assault-sources.js') | null} */
    let sources = null;
    /** @type {{ worker: Worker, blobUrl: string, canvas: HTMLCanvasElement } | null} */
    let current = null;
    /** @type {import('./borg-model-layer.js').BorgModelLayer | null} */
    let modelLayer = null;
    /** @type {ReturnType<typeof setTimeout> | null} */
    let raiseTimer = null;
    const size = () => ({ w: parent.clientWidth || window.innerWidth, h: parent.clientHeight || window.innerHeight });
    const src = borgAssaultModel(params.src);
    const glow = colorFloats(params.glowColor, [0, 1, 0.4]);

    // The model first (it is kept once loaded), so the cube is there when the worker's clock starts
    const model = Promise.all([loadModelLayer(), preloadBorgModel(src)]).catch((err) => {
        lcardsLog.warn(`[BorgAssaultEffect] Borg model ${src} could not be shown:`, err);
        return null;
    });

    Promise.all([preloadBorgAssault(), model]).then(([mod, loaded]) => {
        if (stopped) return;
        sources = mod;
        const { w: W, h: H } = size();
        const ownCanvas = document.createElement('canvas');
        ownCanvas.width = W;
        ownCanvas.height = H;
        ownCanvas.dataset.lcardsRenderer = 'webgl';
        ownCanvas.dataset.lcardsScene = 'borg-assault';
        Object.assign(ownCanvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', willChange: 'transform' });
        parent.insertBefore(ownCanvas, canvas.nextSibling);

        const layout = mod.buildBorgAssaultLayout(W, H, collectCardRects(parent), seeded);
        ownCanvas.dataset.lcardsTargets = String(layout.targets.length);
        lcardsLog.debug('[BorgAssaultEffect] layout', { targets: layout.targets.length, shards: layout.shards.length });

        const blobUrl = URL.createObjectURL(new Blob([mod.assaultWorkerSource], { type: 'application/javascript' }));
        const worker = new Worker(blobUrl);
        current = { worker, blobUrl, canvas: ownCanvas };
        worker.onmessage = (e) => {
            const msg = e.data ?? {};
            if (msg.type === 'fallback') {
                lcardsLog.info(`[BorgAssaultEffect] WebGL scene stopped (${msg.reason}): playing the tendril intro`);
                if (stopped || fallback) return;
                release();
                fallback = tendrils();
            } else if (msg.type === 'stats') ownCanvas.dataset.lcardsFps = String(msg.fps);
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
        startedAt = performance.now();
        scheduleRaise(layout.endAt, reducedMotion);
        const offscreen = ownCanvas.transferControlToOffscreen();
        worker.postMessage({
            type: 'start',
            canvas: offscreen,
            layout,
            colors: { color: colorFloats(params.color, [0, 0.8, 0.27]), glow, palette: dashboardPalette(parent) },
            options: {
                cutMs: mod.ASSAULT_CUT_MS, pullMs: mod.ASSAULT_PULL_MS, boltMs: mod.ASSAULT_BOLT_MS, endMs: mod.ASSAULT_END_MS,
                backdrop, endBackdrop: params.ending === 'lattice' ? mod.ASSAULT_BACKDROPS.lattice : backdrop,
                pieces: params.pieces === 'plating' ? 1 : 0,
            },
            reducedMotion,
        }, [offscreen]);
        // The palette was read as the scene started, while the assimilation's colours were
        // still fading in: read it again once they have settled (before the first piece comes loose)
        paletteTimer = setTimeout(() => {
            paletteTimer = null;
            if (!stopped) current?.worker.postMessage({ type: 'palette', palette: dashboardPalette(parent) });
        }, 2000);
    }).catch((err) => lcardsLog.warn('[BorgAssaultEffect] Could not start the scene:', err));

    const unsubscribeMotion = onReducedMotionChange((reduced) => {
        current?.worker.postMessage({ type: 'motion', reduced });
        modelLayer?.motion(reduced);
    });

    // The screen changed (a rotation, the sidebar): the buffer follows at once, the layout
    // once the cards have settled in their new places. The worker's clock keeps running.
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
            if (relayout !== null) clearTimeout(relayout);
            relayout = setTimeout(() => {
                relayout = null;
                if (stopped || !current || !sources) return;
                const layout = sources.buildBorgAssaultLayout(w, h, collectCardRects(parent), seeded);
                current.canvas.dataset.lcardsTargets = String(layout.targets.length);
                current.worker.postMessage({ type: 'layout', layout });
                scheduleRaise(layout.endAt, prefersReducedMotion());
            }, 300);
        });
        ro.observe(parent);
    }

    /**
     * The ending paints over the whole screen: the cube comes out on top of it then.
     * @param {number} endAt - ms into the scene (Infinity: no ending)
     * @param {boolean} reduced
     */
    function scheduleRaise(endAt, reduced) {
        if (raiseTimer !== null) clearTimeout(raiseTimer);
        raiseTimer = null;
        if (!Number.isFinite(endAt)) return;
        raiseTimer = setTimeout(() => modelLayer?.raise(), reduced ? 0 : Math.max(0, endAt - (performance.now() - startedAt)));
    }

    /** Stop the scene's own worker, model and timers */
    function release() {
        if (raiseTimer !== null) clearTimeout(raiseTimer);
        if (relayout !== null) clearTimeout(relayout);
        if (paletteTimer !== null) clearTimeout(paletteTimer);
        raiseTimer = relayout = paletteTimer = null;
        modelLayer?.stop();
        modelLayer = null;
        const run = current;
        current = null;
        if (!run) return;
        run.worker.postMessage({ type: 'stop' });
        setTimeout(() => { run.worker.terminate(); URL.revokeObjectURL(run.blobUrl); run.canvas.remove(); }, 100);
    }

    return () => {
        stopped = true;
        ro?.disconnect();
        unsubscribeMotion?.();
        release();
        fallback?.();
        fallback = null;
    };
}
