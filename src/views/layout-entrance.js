/**
 * The layout entrance (touch plan phase 6, 2026-12-12): when a layout view opens, or
 * a layout card is shown, its grid cells come on one after another, so the page
 * reads as one panel powering up instead of every card at once.
 *
 * Shared by `lcards-layout-view` and `lcards-layout-card` (config `layout.entrance`).
 * It animates the grid items themselves, so it works for any card in a cell, ours
 * or not. Everything in one grid area enters together (its area surface and any
 * cards stacked in it); a card placed without an area is a group of its own.
 *
 * - Order: `reading` (rows, left to right), `columns` (columns, top to bottom),
 *   `outward` (nearest first, from the centre or from an area), `random`. A group
 *   with `entrance.order: n` (area settings or a card's view_layout) goes first, in
 *   number order; `entrance.skip: true` is simply there.
 * - Each group waits hidden (visibility and opacity) until its turn, then plays an entrance
 *   preset: a card animation preset with entrance defaults (from hidden to shown,
 *   once). The anime.js instance is reverted when it ends, leaving the cell as it was.
 * - Reduced motion: no entrance. `when: first` plays once per page load.
 *
 * The ordering is pure (`orderEntranceGroups`) and tested in node
 * (tests/layout/layout-entrance.test.js).
 */
import { prefersReducedMotion } from '../utils/reduced-motion.js';
import { lcardsLog } from '../utils/lcards-logging.js';

/**
 * The entrance styles: each a card animation preset with entrance defaults. A
 * user's `params` go over these.
 * @type {Record<string, { preset: string, params: Record<string, any> }>}
 */
export const ENTRANCE_PRESETS = {
    fade: { preset: 'fade', params: { from: 0, to: 1, duration: 300, ease: 'outQuad' } },
    slide: { preset: 'slide', params: { from: 'bottom', distance: 24, duration: 350, ease: 'outCubic' } },
    scale: { preset: 'scale', params: { from: 0.92, scale: 1, duration: 300, ease: 'outBack' } },
    flicker: { preset: 'flicker', params: { min_opacity: 0, max_opacity: 1, duration: 450, loop: false } },
    'power-fluctuation': { preset: 'power-fluctuation', params: { max_opacity: 0, min_opacity: 1, duration: 600, steps: 8, loop: false, alternate: false } },
    glitch: { preset: 'glitch', params: { intensity: 6, frequency: 6, duration: 400 } },
    crt: { preset: 'crt', params: { mode: 'power_on', duration: 450 } },
};
export const ENTRANCE_ORDERS = /** @type {const} */ (['reading', 'columns', 'outward', 'random']);
export const ENTRANCE_DEFAULTS = { preset: 'fade', order: 'reading', step: 60, when: 'always' };

/** Pages a `when: first` entrance has already played on (per host element). */
const played = new WeakSet();

/**
 * The entrance config with its defaults, or null when there is none.
 * @param {any} layout - the view's or card's `layout`
 * @returns {{ preset: string, params: Record<string, any>, order: string, from: string|null, step: number, when: string } | null}
 */
export function entranceConfig(layout) {
    const e = layout?.entrance;
    if (!e || typeof e !== 'object' || e.enabled === false) return null;
    const preset = ENTRANCE_PRESETS[e.preset] ? e.preset : ENTRANCE_DEFAULTS.preset;
    const order = ENTRANCE_ORDERS.includes(e.order) ? e.order : ENTRANCE_DEFAULTS.order;
    const step = Number.isFinite(Number(e.step)) ? Math.max(0, Math.min(2000, Number(e.step))) : ENTRANCE_DEFAULTS.step;
    return {
        preset,
        params: { ...ENTRANCE_PRESETS[preset].params, ...(e.params && typeof e.params === 'object' ? e.params : {}) },
        order,
        from: typeof e.from === 'string' ? e.from : null,
        step,
        when: e.when === 'first' ? 'first' : 'always',
    };
}

/**
 * @typedef {{ x: number, y: number, width: number, height: number }} Rect
 * @typedef {{ key: string, rect: Rect, order?: number|null, skip?: boolean }} EntranceGroup
 */

/**
 * The order the groups come on in. Groups with an explicit `order` go first (in
 * number order, ties by the automatic order); `skip` groups are left out.
 * @param {EntranceGroup[]} groups
 * @param {{ order: string, from?: string|null }} cfg
 * @param {{ container?: Rect, rng?: () => number }} [opts]
 * @returns {string[]} the group keys, first to last
 */
export function orderEntranceGroups(groups, cfg, { container, rng = Math.random } = {}) {
    const live = groups.filter((g) => !g.skip);
    const centre = (/** @type {Rect} */ r) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
    /** @type {EntranceGroup[]} */
    let auto;
    if (cfg.order === 'random') {
        auto = [...live];
        for (let i = auto.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [auto[i], auto[j]] = [auto[j], auto[i]];
        }
    } else if (cfg.order === 'outward') {
        const fromGroup = cfg.from ? groups.find((g) => g.key === cfg.from) : null;
        const origin = fromGroup ? centre(fromGroup.rect)
            : container ? centre(container)
            : centre(bounds(live.map((g) => g.rect)));
        const dist = (/** @type {EntranceGroup} */ g) => Math.hypot(centre(g.rect).x - origin.x, centre(g.rect).y - origin.y);
        auto = [...live].sort((a, b) => dist(a) - dist(b));
    } else {
        // reading: rows top to bottom, each left to right; columns: the transpose.
        // Cells whose leading edges are within a few px share a row (or column).
        const cols = cfg.order === 'columns';
        const major = (/** @type {Rect} */ r) => (cols ? r.x : r.y);
        const minor = (/** @type {Rect} */ r) => (cols ? r.y : r.x);
        const sorted = [...live].sort((a, b) => major(a.rect) - major(b.rect) || minor(a.rect) - minor(b.rect));
        /** @type {EntranceGroup[][]} */
        const lines = [];
        for (const g of sorted) {
            const lineAt = lines[lines.length - 1];
            if (lineAt && Math.abs(major(g.rect) - major(lineAt[0].rect)) <= 4) lineAt.push(g);
            else lines.push([g]);
        }
        auto = lines.flatMap((l) => l.sort((a, b) => minor(a.rect) - minor(b.rect)));
    }
    const rank = new Map(auto.map((g, i) => [g.key, i]));
    const numbered = live.filter((g) => Number.isFinite(g.order))
        .sort((a, b) => /** @type {number} */ (a.order) - /** @type {number} */ (b.order) || /** @type {number} */ (rank.get(a.key)) - /** @type {number} */ (rank.get(b.key)));
    const rest = auto.filter((g) => !Number.isFinite(g.order));
    return [...numbered, ...rest].map((g) => g.key);
}

/** @param {Rect[]} rects @returns {Rect} */
function bounds(rects) {
    if (!rects.length) return { x: 0, y: 0, width: 0, height: 0 };
    const x = Math.min(...rects.map((r) => r.x));
    const y = Math.min(...rects.map((r) => r.y));
    return { x, y, width: Math.max(...rects.map((r) => r.x + r.width)) - x, height: Math.max(...rects.map((r) => r.y + r.height)) - y };
}

/**
 * The entrance of one layout (a view or a layout card). The host calls `arm()`
 * when it is shown and `run()` after it has placed its cells; the entrance plays
 * once per arm.
 */
export class LayoutEntrance {
    /** @param {HTMLElement} host */
    constructor(host) {
        this._host = host;
        this._armed = false;
        this._force = false;
        /** @type {(() => void)|null} */
        this._cancel = null;
    }

    /**
     * The host was shown: the next run() plays (unless it already played and `when: first`).
     * @param {{ force?: boolean }} [opts] - force: play even when `when: first` already played
     */
    arm({ force = false } = {}) {
        this._armed = true;
        this._force = force;
    }

    /** Stop a running entrance and show every cell. */
    cancel() {
        this._cancel?.();
        this._cancel = null;
    }

    /**
     * Hide the cells now (before the next paint) and play the entrance from the next
     * frame. No-op unless armed; disarms.
     * @param {any} layout - `layout` config
     * @param {Array<{ el: HTMLElement, area: string|null, entrance?: any }>} items - grid items in
     *   grid order: cards (with their view_layout.entrance) and area surfaces
     * @param {HTMLElement} container - the grid
     */
    run(layout, items, container) {
        if (!this._armed) return;
        this._armed = false;
        const cfg = entranceConfig(layout);
        if (!cfg || !items.length || prefersReducedMotion()) return;
        const force = this._force;
        this._force = false;
        if (cfg.when === 'first' && played.has(this._host) && !force) return;
        played.add(this._host);
        this.cancel();

        // groups: one per area, one per card without an area
        /** @type {Map<string, { els: HTMLElement[], order: number|null, skip: boolean }>} */
        const groups = new Map();
        items.forEach(({ el, area, entrance }, i) => {
            const key = area ? `area:${area}` : `item:${i}`;
            const g = groups.get(key) ?? { els: [], order: null, skip: false };
            const own = { ...(area ? layout?.areas?.[area]?.entrance : null), ...(entrance ?? {}) };
            if (Number.isFinite(Number(own.order)) && own.order !== null && own.order !== '') g.order = Number(own.order);
            if (own.skip === true) g.skip = true;
            g.els.push(el);
            groups.set(key, g);
        });
        const shown = [...groups.values()].filter((g) => !g.skip).flatMap((g) => g.els);
        // visibility keeps taps off a hidden cell; opacity because a descendant can set
        // `visibility: visible` and show through (Home Assistant's light card ring did)
        const hide = (/** @type {HTMLElement} */ el) => { el.style.visibility = 'hidden'; el.style.opacity = '0'; };
        const unhide = (/** @type {HTMLElement} */ el) => { el.style.removeProperty('visibility'); el.style.removeProperty('opacity'); };
        for (const el of shown) hide(el);

        /** @type {ReturnType<typeof setTimeout>[]} */
        const timers = [];
        /** @type {any[]} */
        const instances = [];
        let raf = 0;
        let done = false;
        const finish = () => {
            if (done) return;
            done = true;
            cancelAnimationFrame(raf);
            timers.forEach(clearTimeout);
            for (const inst of instances) { try { inst.revert?.(); } catch (_) { /* gone */ } }
            for (const el of shown) unhide(el);
        };
        this._cancel = finish;

        raf = requestAnimationFrame(() => {
            const box = container.getBoundingClientRect();
            /** @type {EntranceGroup[]} */
            const measured = [...groups.entries()].map(([key, g]) => {
                const rects = g.els.map((el) => el.getBoundingClientRect()).filter((r) => r.width || r.height);
                return { key, rect: bounds(rects.map((r) => ({ x: r.x - box.x, y: r.y - box.y, width: r.width, height: r.height }))), order: g.order, skip: g.skip };
            });
            const order = orderEntranceGroups(measured, { order: cfg.order, from: cfg.from ? `area:${cfg.from}` : null },
                { container: { x: 0, y: 0, width: box.width, height: box.height } });
            const animate = /** @type {any} */ (window).lcards?.anim?.animateElement;
            let pending = order.length;
            const settle = () => { if (--pending <= 0) { this._cancel = null; finish(); } };
            /**
             * Start group i, then the next one `step` ms after this one really started:
             * chained, not all timed from the start, so a busy main thread (Home
             * Assistant building its cards on the first load) delays the sequence
             * instead of letting several late timers fire at once.
             * @param {number} i
             */
            const startGroup = (i) => {
                if (done || i >= order.length) return;
                const els = /** @type {{ els: HTMLElement[] }} */ (groups.get(order[i])).els;
                for (const el of els) unhide(el);
                if (i + 1 < order.length) timers.push(setTimeout(() => startGroup(i + 1), cfg.step));
                if (typeof animate !== 'function') { settle(); return; }
                const { duration, ease, ...params } = cfg.params;
                let left = els.length;
                const ended = () => { if (--left <= 0) settle(); };
                Promise.resolve(animate({ id: 'layout-entrance' }, {
                    type: ENTRANCE_PRESETS[cfg.preset].preset, targets: els, root: container.getRootNode(),
                    params, duration, ease, loop: false,
                }, null, (/** @type {any} */ inst) => {
                    instances.push(inst);
                    // revert at the end: the cell is back exactly as it was
                    Promise.resolve(inst.then?.(() => {})).then(() => { try { inst.revert?.(); } catch (_) { /* gone */ } ended(); });
                })).catch((/** @type {any} */ e) => {
                    lcardsLog.warn('[LayoutEntrance] Entrance animation failed', e);
                    ended();
                });
            };
            startGroup(0);
            if (!order.length) finish();
        });
    }
}
