/**
 * The editors' entrance order list for the layout entrance (src/views/layout-entrance.js):
 * which areas, and which cards outside an area, come on in which order, and the
 * config edits a drag or a skip makes (`layout.areas.<area>.entrance` for an area,
 * the card's `view_layout.entrance` for a card). Pure; only the lazy editors import
 * it (tests/layout/layout-entrance.test.js).
 */
import { orderEntranceGroups, ENTRANCE_DEFAULTS } from './layout-entrance.js';

/**
 * @typedef {{ x: number, y: number, width: number, height: number }} Rect
 * @typedef {{
 *   key: string,              // the area's name, or '#<card index>' for a card
 *   kind: 'area' | 'card',
 *   name: string|null,        // the area's name
 *   index: number|null,       // the card's index in `cards`
 *   label: string,
 *   order: number|null,
 *   skip: boolean,
 * }} EntranceItem
 */

/** The list key of the card at `index` (area names can't hold '#'). @param {number} index */
export const cardKey = (index) => `#${index}`;

/** A card's place in a grid line (`grid-column: 2`, `2 / 4`, `span 2`), or null. @param {any} v */
const startLine = (v) => {
    const m = /^\s*(\d+)/.exec(String(v ?? ''));
    return m ? Number(m[1]) - 1 : null;
};

/**
 * A short label for a card outside an area: its type and its number in the layout
 * (the list marks it as a card with an icon).
 * @param {any} card @param {number} index
 */
export function cardLabel(card, index) {
    const type = String(card?.type ?? 'card').replace(/^custom:(lcards-)?/, '');
    return `${type} ${index + 1}`;
}

/**
 * Every area of the grid and every card outside an area, in the order the entrance
 * plays them: explicit orders first, then the automatic order (`random` lists in
 * reading order), then the ones that skip the entrance.
 *
 * Positions come from `rects` when the editor measured the grid (keys as in the
 * list); otherwise areas are read from the grid template, cards from their
 * `grid-column` / `grid-row`, and an auto-placed card without a rect goes last.
 * @param {{
 *   grid: string[][],                       // the parsed grid-template-areas
 *   areaSettings?: Record<string, any>,     // layout.areas
 *   cards?: any[],                          // the layout's card configs
 *   entrance?: { order?: string, from?: string|null } | null,
 *   rects?: Map<string, Rect> | null,
 * }} opts
 * @returns {EntranceItem[]}
 */
export function entranceList({ grid, areaSettings, cards = [], entrance = null, rects = null }) {
    const CELL = 100;   // cell units, past the 4 px line tolerance of the ordering
    /** @type {Map<string, { r1: number, c1: number, r2: number, c2: number }>} */
    const boxes = new Map();
    (grid ?? []).forEach((row, r) => row.forEach((name, c) => {
        if (!name || name === '.') return;
        const b = boxes.get(name);
        if (!b) boxes.set(name, { r1: r, c1: c, r2: r + 1, c2: c + 1 });
        else Object.assign(b, { r1: Math.min(b.r1, r), c1: Math.min(b.c1, c), r2: Math.max(b.r2, r + 1), c2: Math.max(b.c2, c + 1) });
    }));
    const far = 1e9;
    /** @type {Array<{ key: string, rect: Rect, order: number|null, skip: boolean, item: EntranceItem }>} */
    const groups = [];
    for (const [name, b] of boxes) {
        const e = areaSettings?.[name]?.entrance;
        groups.push({
            key: name,
            rect: rects?.get(name) ?? { x: b.c1 * CELL, y: b.r1 * CELL, width: (b.c2 - b.c1) * CELL, height: (b.r2 - b.r1) * CELL },
            order: Number.isFinite(e?.order) ? e.order : null,
            skip: e?.skip === true,
            item: /** @type {EntranceItem} */ ({ key: name, kind: 'area', name, index: null, label: name, order: null, skip: false }),
        });
    }
    cards.forEach((card, i) => {
        const vl = card?.view_layout ?? {};
        if (vl['grid-area']) return;
        const e = vl.entrance;
        const col = startLine(vl['grid-column']);
        const row = startLine(vl['grid-row']);
        const key = cardKey(i);
        groups.push({
            key,
            rect: rects?.get(key) ?? (col != null || row != null
                ? { x: (col ?? 0) * CELL, y: (row ?? 0) * CELL, width: CELL, height: CELL }
                : { x: far + i, y: far, width: 1, height: 1 }),
            order: Number.isFinite(e?.order) ? e.order : null,
            skip: e?.skip === true,
            item: { key, kind: 'card', name: null, index: i, label: cardLabel(card, i), order: null, skip: false },
        });
    });
    const order = entrance?.order === 'random' ? 'reading' : (entrance?.order ?? ENTRANCE_DEFAULTS.order);
    // the centre (outward) is that of the placed items: a card with no known place
    // (listed last) must not move it
    const placed = groups.filter((g) => g.rect.x < far).map((g) => g.rect);
    const container = placed.length ? {
        x: Math.min(...placed.map((r) => r.x)),
        y: Math.min(...placed.map((r) => r.y)),
        width: Math.max(...placed.map((r) => r.x + r.width)) - Math.min(...placed.map((r) => r.x)),
        height: Math.max(...placed.map((r) => r.y + r.height)) - Math.min(...placed.map((r) => r.y)),
    } : undefined;
    const keys = orderEntranceGroups(groups, { order, from: entrance?.from ?? null }, container ? { container } : {});
    const byKey = new Map(groups.map((g) => [g.key, g]));
    return [...keys, ...groups.filter((g) => g.skip).map((g) => g.key)].map((k) => {
        const g = /** @type {any} */ (byKey.get(k));
        return { ...g.item, order: g.order, skip: g.skip };
    });
}

/**
 * The areas of a grid in entrance order (areas only; see entranceList).
 * @param {string[][]} grid2d
 * @param {Record<string, any>|undefined} areaSettings
 * @param {{ order?: string, from?: string|null }|null} [cfg]
 * @returns {Array<{ name: string, order: number|null, skip: boolean }>}
 */
export function areaEntranceList(grid2d, areaSettings, cfg) {
    return entranceList({ grid: grid2d, areaSettings, entrance: cfg })
        .map((it) => ({ name: /** @type {string} */ (it.name), order: it.order, skip: it.skip }));
}

/**
 * The config after a change to the list: every key in `keys` numbered in that
 * order (1, 2, ...), or every order removed when `keys` is null (automatic).
 * Areas write `layout.areas.<area>.entrance`, cards their `view_layout.entrance`.
 * @param {{ areaSettings?: Record<string, any>, cards?: any[] }} config
 * @param {string[]|null} keys - the playing items, first to last
 * @returns {{ areaSettings: Record<string, any>|undefined, cards: any[] }}
 */
export function withEntranceOrder({ areaSettings, cards = [] }, keys) {
    let areas = areaSettings;
    let list = cards;
    if (keys) {
        keys.forEach((k, i) => {
            if (k.startsWith('#')) list = withCardEntrance(list, Number(k.slice(1)), { order: i + 1 });
            else areas = withAreaEntrance(areas, k, { order: i + 1 });
        });
    } else {
        Object.keys(areaSettings ?? {}).forEach((n) => { areas = withAreaEntrance(areas, n, { order: undefined }); });
        cards.forEach((c, i) => { if (c?.view_layout?.entrance?.order != null) list = withCardEntrance(list, i, { order: undefined }); });
    }
    return { areaSettings: areas, cards: list };
}

/**
 * `layout.areas` with every area that plays numbered in the given order, or with
 * every area's order removed when `names` is null (areas only; see withEntranceOrder).
 * @param {Record<string, any>|undefined} areaSettings
 * @param {string[]|null} names
 * @returns {Record<string, any>|undefined}
 */
export function withAreaOrder(areaSettings, names) {
    return withEntranceOrder({ areaSettings }, names).areaSettings;
}

/**
 * `layout.areas` with one area's `entrance` patched (an undefined value removes
 * the key); empty `entrance` and area entries are dropped.
 * @param {Record<string, any>|undefined} areaSettings
 * @param {string} name
 * @param {Record<string, any>} patch
 * @returns {Record<string, any>|undefined}
 */
export function withAreaEntrance(areaSettings, name, patch) {
    /** @type {Record<string, any>} */
    const out = { ...(areaSettings ?? {}) };
    const s = { ...(out[name] ?? {}) };
    const e = patchEntrance(s.entrance, patch);
    if (e) s.entrance = e; else delete s.entrance;
    if (Object.keys(s).length) out[name] = s; else delete out[name];
    return Object.keys(out).length ? out : undefined;
}

/**
 * The cards with one card's `view_layout.entrance` patched; an empty `entrance`
 * (and an empty `view_layout`) is dropped. Other cards are kept as they are.
 * @param {any[]} cards
 * @param {number} index
 * @param {Record<string, any>} patch
 * @returns {any[]}
 */
export function withCardEntrance(cards, index, patch) {
    const card = cards[index];
    if (!card) return cards;
    const vl = { ...(card.view_layout ?? {}) };
    const e = patchEntrance(vl.entrance, patch);
    if (e) vl.entrance = e; else delete vl.entrance;
    const next = { ...card };
    if (Object.keys(vl).length) next.view_layout = vl; else delete next.view_layout;
    const out = [...cards];
    out[index] = next;
    return out;
}

/** @param {any} current @param {Record<string, any>} patch @returns {Record<string, any>|null} */
function patchEntrance(current, patch) {
    const e = { ...(current ?? {}), ...patch };
    for (const k of Object.keys(e)) if (e[k] === undefined) delete e[k];
    return Object.keys(e).length ? e : null;
}
