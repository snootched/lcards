/**
 * @fileoverview Shared CSS-Grid render helpers for the layout view and the
 * layout card. Both render the same grid model (`layout` + per-card `view_layout`
 * + per-area `layout.areas`); this module is the single source of truth for the
 * grid container style, per-card placement, and area backing surfaces.
 *
 * Pure-ish: these functions either build a string or mutate a passed-in element.
 * Theme-token resolution reaches the global singleton, matching project rules.
 */

import { getAreaNames, editReserve } from './layout-grid-utils.js';

// Per-card view_layout keys applied to the GRID ITEM (the card, or its wrapper).
// 'overflow' is handled separately (applied to the card element). Grid placement
// (grid-*) is matched by prefix.
export const CARD_ITEM_STYLE_KEYS = new Set([
    'place-self', 'align-self', 'justify-self', 'margin', 'z-index',
]);

/**
 * Build the inline style string for the grid container (#grid-root).
 *
 * @param {object}   layout    the `layout` config block
 * @param {string[]} columns   resolved column tracks
 * @param {string[]} rows      resolved row tracks
 * @param {string[][]} areas   2D area matrix
 * @param {string}   gap       grid gap
 * @param {object}   [opts]
 * @param {'grid'|'cards'|null} [opts.editMode] reserve space for the editor chrome (see editReserve)
 * @param {string}   [opts.defaultHeight]       height when `layout.height` is unset
 * @param {string}   [opts.overrideHeight]      unconditional height override (ignores layout.height)
 * @param {string}   [opts.overflowY]           overflow-y value (default 'auto')
 * @returns {string}
 */
export function buildGridStyle(layout = {}, columns, rows, areas, gap, opts = {}) {
    const {
        editMode = null,
        defaultHeight = 'calc(100dvh - var(--header-height, 56px))',
        // Unconditional height override. The view passes '100%' here so that #grid-root fills
        // the host element, which carries the actual height value. This way the CSS Grid engine
        // receives the height as a parent-provided size rather than a self-imposed one, and
        // CSS shares it between the fr tracks (a collapsed track's space goes to them).
        overrideHeight = undefined,
        overflowY = 'auto',
    } = opts;
    const parts = [];

    const height = overrideHeight !== undefined ? overrideHeight : (layout.height ?? defaultHeight);
    if (height) parts.push(`height: ${height}`);
    if (layout.height != null && layout.height !== 'auto') parts.push(`overflow-y: ${overflowY}`);

    if (layout.margin != null)  parts.push(`margin: ${layout.margin}`);
    if (layout.padding != null) parts.push(`padding: ${layout.padding}`);

    // Editor chrome (toolbar strip, row/column header gutter) so it never covers
    // cards. Longhand after `padding` so it overrides only top/left.
    const reserve = editReserve(editMode);
    if (reserve.top)  parts.push(`padding-top: ${reserve.top}px`);
    if (reserve.left) parts.push(`padding-left: ${reserve.left}px`);

    parts.push(`grid-template-columns: ${columns.join(' ')}`);
    parts.push(`grid-template-rows: ${rows.join(' ')}`);
    if (getAreaNames(areas).length > 0) {
        parts.push(`grid-template-areas: ${areas.map(r => `"${r.join(' ')}"`).join(' ')}`);
    }
    parts.push(`gap: ${gap}`);

    // Pass through grid auto-* and place-* container properties.
    for (const [key, value] of Object.entries(layout)) {
        if (key === 'place-items' || key === 'place-content'
            || key === 'grid-auto-flow' || key === 'grid-auto-columns' || key === 'grid-auto-rows') {
            parts.push(`${key}: ${value}`);
        }
    }

    return parts.join('; ');
}

/**
 * Measure the real grid for the grid edit overlay: its resolved px tracks (so
 * the overlay's empty ghost grid matches content-sized tracks like `auto`) and
 * where its first cell starts relative to the overlay (edit reserve, padding,
 * margin and border included), in the overlay's own CSS pixels.
 *
 * @param {HTMLElement} grid     the real #grid-root
 * @param {HTMLElement} overlay  the lcards-grid-edit-overlay positioned over it
 * @returns {{measureColumns?: string[], measureRows?: string[], measureOffset: {top: number, left: number}}}
 */
export function measureGridFrame(grid, overlay) {
    const cs = getComputedStyle(grid);
    const g = grid.getBoundingClientRect();
    const o = overlay.getBoundingClientRect();
    // Undo any ancestor scale (e.g. a dialog's open animation): the overlay lays
    // its chrome out in its own CSS pixels.
    const sx = overlay.offsetWidth  ? (o.width  / overlay.offsetWidth)  || 1 : 1;
    const sy = overlay.offsetHeight ? (o.height / overlay.offsetHeight) || 1 : 1;
    /** @type {{measureColumns?: string[], measureRows?: string[], measureOffset: {top: number, left: number}}} */
    const frame = {
        measureOffset: {
            top:  (g.top  - o.top)  / sy + (parseFloat(cs.borderTopWidth)  || 0) + (parseFloat(cs.paddingTop)  || 0),
            left: (g.left - o.left) / sx + (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.paddingLeft) || 0),
        },
    };
    const cols = cs.gridTemplateColumns;
    const rows = cs.gridTemplateRows;
    if (cols && cols !== 'none') frame.measureColumns = cols.trim().split(/\s+/);
    if (rows && rows !== 'none') frame.measureRows = rows.trim().split(/\s+/);
    return frame;
}

/**
 * Apply placement / spacing styles for a single card.
 *
 * Precedence (low → high): global defaults (cardMargin / cardOverflow) <
 * per-area defaults (areaSettings) < per-card view_layout. Grid placement and
 * alignment land on the grid item (the card, or its edit-mode wrapper); overflow
 * lands on the card so its content clips regardless of any wrapper.
 *
 * @param {HTMLElement} gridItem
 * @param {HTMLElement} cardEl
 * @param {object} viewLayout
 * @param {string|null} cardMargin
 * @param {string} cardOverflow
 * @param {object} [areaSettings]
 * @param {{ cellFits?: boolean }} [opts] - cellFits: the cell has a definite height
 */
/**
 * Whether a card sits directly in a cell of a definite height: a layout card /
 * layout view cell (marked data-lcards-cell-fits by applyCardPlacement), or a
 * Home Assistant sections grid cell with a number of rows (`div.card.fit-rows` in
 * hui-grid-section). Itself, or through Home Assistant's hui-card wrapper (and
 * hui-card-edit-mode in edit mode). Since Home Assistant 2027.1 hui-card holds its
 * card in an ha-skeleton-overlay (hui-card > ha-skeleton-overlay > card); both
 * nestings are read. A card inside a stack in such a cell is not (stacks size cards
 * to content).
 * @param {Element} el
 * @returns {boolean}
 */
export function inFittedCell(el) {
    const fits = (/** @type {Element|null|undefined} */ e) => !!e && (e.hasAttribute?.('data-lcards-cell-fits')
        || (e.localName === 'div' && e.classList?.contains('card') && e.classList.contains('fit-rows')));
    if (fits(el)) return true;
    let parent = el.parentElement;
    if (fits(parent)) return true;
    // Home Assistant 2027.1: the overlay that draws a card's loading skeleton sits
    // between the card and its hui-card, which is the element a layout marks
    if (parent?.localName === 'ha-skeleton-overlay') {
        parent = parent.parentElement;
        if (fits(parent)) return true;
    }
    if (parent?.localName !== 'hui-card') return false;
    const outer = parent.parentElement;
    return fits(outer) || (outer?.localName === 'hui-card-edit-mode' && fits(outer.parentElement));
}

export function applyCardPlacement(gridItem, cardEl, viewLayout, cardMargin, cardOverflow, areaSettings = {}, { cellFits = false } = {}) {
    // A cell of a definite height (cellHeightDefinite): an LCARdS card directly in it
    // follows the cell instead of its preset's minimum height (inFittedCell). Cards
    // read the mark when they render, so a change asks the card to render again.
    if (gridItem.hasAttribute('data-lcards-cell-fits') !== cellFits) {
        gridItem.toggleAttribute('data-lcards-cell-fits', cellFits);
        /** @type {any} */ (cardEl).requestUpdate?.();
    }
    // Clear previously-applied item styles so removed keys don't persist on a
    // reused element.
    for (const k of ['grid-area', 'grid-column', 'grid-row',
                     'place-self', 'align-self', 'justify-self', 'z-index']) {
        gridItem.style.removeProperty(k);
    }
    const baseMargin = areaSettings.margin ?? cardMargin;
    gridItem.style.margin = baseMargin != null ? baseMargin : '';

    // Overflow: clear both axes first, then apply area-settings fallback, then
    // per-card view_layout (handled below in the loop).
    cardEl.style.removeProperty('overflow');
    cardEl.style.removeProperty('overflow-x');
    cardEl.style.removeProperty('overflow-y');
    const areaOverflow = areaSettings.overflow ?? cardOverflow;
    if (areaSettings['overflow-x'] || areaSettings['overflow-y']) {
        cardEl.style.setProperty('overflow-x', areaSettings['overflow-x'] ?? areaOverflow);
        cardEl.style.setProperty('overflow-y', areaSettings['overflow-y'] ?? areaOverflow);
    } else {
        cardEl.style.overflow = areaOverflow;
    }

    // Alignment: support both the shorthand (place-self) and per-axis overrides.
    if (areaSettings['align-self'] || areaSettings['justify-self']) {
        if (areaSettings['align-self'])   gridItem.style.setProperty('align-self',   String(areaSettings['align-self']));
        if (areaSettings['justify-self']) gridItem.style.setProperty('justify-self', String(areaSettings['justify-self']));
    } else if (areaSettings['place-self']) {
        gridItem.style.setProperty('place-self', String(areaSettings['place-self']));
    }

    for (const [key, value] of Object.entries(viewLayout ?? {})) {
        if (key === 'show') continue;
        const v = String(value);
        if (key === 'overflow' || key === 'overflow-x' || key === 'overflow-y') {
            cardEl.style.setProperty(key, v);
        } else if (key.startsWith('grid-') || CARD_ITEM_STYLE_KEYS.has(key)) {
            gridItem.style.setProperty(key, v);
        }
    }
}

/**
 * Carry a nested `lcards-layout-card`'s height onto its grid-item wrapper.
 *
 * A layout-card sets its own host height, but the wrapper that actually IS the
 * grid item (HA's `hui-card`, or the edit-mode `.card-edit-wrap`) stays auto-height
 * and does NOT propagate the card's height up to a content-sized
 * (`minmax(0,auto)` / `auto`) grid row — so that row collapses to 0 and the card
 * overflows the next row. Setting the height on the grid item itself makes the row
 * size to it (and it still collapses to 0 when the item is `display:none`).
 *
 * @param {HTMLElement} gridItem    the element participating in the grid
 * @param {object} cardConfig       the child card config
 */
export function applyGridItemHeight(gridItem, cardConfig) {
    if (cardConfig?.type !== 'custom:lcards-layout-card') return;
    const h = cardConfig.layout?.height;
    // Only forward a DEFINITE, non-percentage height (e.g. '8vh', '120px').
    // '100%' → leave to grid stretch. 'auto' → do NOT set: hui-card renders
    // into light DOM with no height of its own, and the layout-card host
    // inside it is height:100% — a percentage with nothing to resolve against
    // in an unsized row — so hui-card reports 0px and contributes nothing to
    // the row's max-content.  Clearing to '' is correct.
    gridItem.style.height = (h && h !== '100%' && h !== 'auto') ? h : '';
}

/** Resolve a `theme:` token to its value; pass CSS colors/vars through unchanged. */
export function resolveColorValue(v) {
    if (typeof v === 'string' && v.startsWith('theme:')) {
        const resolver = window.lcards?.core?.themeManager?.resolver;
        return resolver?.resolve?.(v, 'transparent') ?? v;
    }
    return v;
}

/** Apply the surface (decoration) keys of an area settings object to an element. */
/**
 * When an area's border colour and width draw (an `x-ui-hints.when`,
 * src/editor/utils/applies-when.js): only with a border style, which CSS
 * leaves at none. The Layout Studio and the layout view's area tool hide them otherwise.
 */
export const AREA_BORDER_DRAWS = Object.freeze([{ key: 'border-style', set: true }, { key: 'border-style', not_in: ['none'] }]);

export function applyAreaSurfaceStyle(el, s) {
    if (s.background) el.style.background = resolveColorValue(s.background);
    if (s['background-image']) {
        el.style.backgroundImage    = s['background-image'];
        el.style.backgroundSize     = s['background-size']     ?? 'cover';
        el.style.backgroundPosition = s['background-position'] ?? 'center';
        el.style.backgroundRepeat   = s['background-repeat']   ?? 'no-repeat';
    }
    if (s['border-width']) el.style.borderWidth = s['border-width'];
    if (s['border-style']) el.style.borderStyle = s['border-style'];
    if (s['border-color']) el.style.borderColor = resolveColorValue(s['border-color']);
    if (s['border-radius']) el.style.borderRadius = s['border-radius'];
    if (s['z-index'] != null && s['z-index'] !== '') el.style.zIndex = String(s['z-index']);
}

/**
 * Append a non-interactive backing surface for each named area that has settings
 * in `layout.areas`. Surfaces share the area's grid cell with the card (as
 * siblings) and sit beneath it, so they show through margins and remain visible
 * when the area is empty.
 *
 * @param {HTMLElement|DocumentFragment} grid    the grid container (or a fragment for placeGridChildren)
 * @param {object} layout       the `layout` block (reads `layout.areas`)
 * @param {string[][]} areas    2D area matrix (used to validate names)
 */
export function renderAreaSurfaces(grid, layout, areas) {
    const areaSettings = layout?.areas;
    if (!areaSettings || typeof areaSettings !== 'object') return;
    const valid = new Set(getAreaNames(areas));
    for (const [name, settings] of Object.entries(areaSettings)) {
        if (!valid.has(name) || !settings || typeof settings !== 'object') continue;
        const surface = document.createElement('div');
        surface.className = 'area-surface';
        surface.style.gridArea = name;
        surface.dataset.area = name; // the layout entrance groups it with its area's cards
        applyAreaSurfaceStyle(surface, settings);
        grid.appendChild(surface);
    }
}

/**
 * Put the cards into the grid, after the area surfaces, without moving a card
 * that is already in place. Moving or re-appending a card disconnects and
 * reconnects it (every LCARdS card then tears down and renders again), and
 * Home Assistant hands a view the same card elements several times while it
 * builds (#409). Only cards out of order move; other children (old surfaces,
 * edit-mode wrappers, cards that left) are removed.
 *
 * @param {HTMLElement} grid
 * @param {HTMLElement[]} cards     in grid order
 * @param {DocumentFragment} [surfaces]  area surfaces (renderAreaSurfaces), painted under the cards
 */
export function placeGridChildren(grid, cards, surfaces) {
    const wanted = new Set(cards);
    for (const child of [...grid.children]) {
        if (!wanted.has(/** @type {HTMLElement} */ (child))) child.remove();
    }
    let next = grid.firstElementChild;
    for (const card of cards) {
        if (card === next) next = next.nextElementSibling;
        else grid.insertBefore(card, next);
    }
    if (surfaces) grid.insertBefore(surfaces, grid.firstChild);
}
