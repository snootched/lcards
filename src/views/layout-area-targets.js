/**
 * Layout areas as rule targets. An area whose settings (`layout.areas.<area>`)
 * have an `id` or `tags` registers with the rules engine like a card: a rule's
 * `apply.animations` item with `overlay: <id>` or `tag: <tag>` plays on the
 * whole area, its surface and every card in it (LCARdS or not), together.
 *
 * Shared by the layout view and the layout card. Registered after each placement
 * of the grid outside edit mode, cleared on disconnect and in edit mode.
 */
import { lcardsLog } from '../utils/lcards-logging.js';

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

let hostCount = 0;

/**
 * The targetable areas of a layout: `{ area, id, tags }` for every area with an
 * `id` or `tags` (an area with tags only gets a generated id).
 * @param {any} layout - the view's or card's `layout`
 * @param {string} hostKey - unique per layout host, for generated ids
 * @returns {Array<{ area: string, id: string, tags: string[] }>}
 */
export function areaTargets(layout, hostKey) {
    const areas = layout?.areas;
    if (!areas || typeof areas !== 'object') return [];
    /** @type {Array<{ area: string, id: string, tags: string[] }>} */
    const out = [];
    for (const [area, s] of Object.entries(areas)) {
        if (!s || typeof s !== 'object') continue;
        const id = typeof s.id === 'string' && ID_PATTERN.test(s.id) ? s.id : null;
        const tags = (Array.isArray(s.tags) ? s.tags : typeof s.tags === 'string' ? [s.tags] : [])
            .filter((/** @type {any} */ t) => typeof t === 'string' && t);
        if (!id && !tags.length) continue;
        out.push({ area, id: id ?? `${hostKey}-area-${area}`, tags });
    }
    return out;
}

export class LayoutAreaTargets {
    constructor() {
        this._key = `layout-${++hostCount}`;
        /** @type {HTMLElement|null} */
        this._grid = null;
        /** @type {() => Array<{ el: HTMLElement, area: string|null }>} */
        this._cards = () => [];
        /** @type {Map<string, { area: string, el: HTMLElement }>} id -> what it registered */
        this._registered = new Map();
    }

    /**
     * Register the layout's targetable areas (and drop the ones no longer there).
     * @param {any} layout
     * @param {HTMLElement} grid - the grid, holding the area surfaces and the cards
     * @param {() => Array<{ el: HTMLElement, area: string|null }>} cards - the card
     *   elements (grid items) and their grid-area, read each time an animation plays
     */
    sync(layout, grid, cards) {
        const core = /** @type {any} */ (window).lcards?.core;
        const systems = core?.systemsManager;
        const anim = core?.animationManager;
        if (!systems || !anim) return;
        // Read live by the scopes' targets(): the host may hand over new card elements
        this._grid = grid;
        this._cards = cards;
        const wanted = areaTargets(layout, this._key);
        const ids = new Set(wanted.map((t) => t.id));
        for (const id of [...this._registered.keys()]) if (!ids.has(id)) this._drop(id);

        for (const { area, id, tags } of wanted) {
            const surface = /** @type {HTMLElement|null} */ (grid.querySelector(`:scope > .area-surface[data-area="${CSS.escape(area)}"]`));
            const inArea = () => this._cards().filter((c) => c.area === area).map((c) => c.el);
            // The scope's element: the surface (an area with an id or tags has settings,
            // so it has one), else its first card
            const el = surface ?? inArea()[0];
            if (!el) continue;
            const prev = this._registered.get(id);
            if (prev && prev.el === el && prev.area === area) continue;   // unchanged
            systems.registerOverlay(id, { id, type: 'layout-area', tags, sourceCardId: this._key, animationScope: id, element: el });
            anim.onOverlayRendered(id, el, {
                animations: [],
                targets: () => [
                    .../** @type {HTMLElement[]} */ ([...(this._grid ?? grid).querySelectorAll(':scope > .area-surface')]).filter((s) => s.dataset.area === area),
                    ...inArea(),
                ].filter((e) => e.isConnected),
            }).catch((/** @type {any} */ error) => lcardsLog.warn('[LayoutAreaTargets] Area scope failed', { id, error }));
            this._registered.set(id, { area, el });
        }
    }

    /** Unregister every area (disconnect, edit mode). */
    clear() {
        for (const id of [...this._registered.keys()]) this._drop(id);
    }

    /** @param {string} id */
    _drop(id) {
        const core = /** @type {any} */ (window).lcards?.core;
        core?.animationManager?.destroyOverlayScope?.(id);
        core?.systemsManager?.unregisterOverlay?.(id);
        this._registered.delete(id);
    }
}
