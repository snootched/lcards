/**
 * The editors' area order list for the layout entrance (src/views/layout-entrance.js):
 * which areas play in which order, read from the grid template, and the
 * `layout.areas` edits a drag or a skip makes. Pure; only the lazy editors import
 * it (tests/layout/layout-entrance.test.js).
 */
import { orderEntranceGroups, ENTRANCE_DEFAULTS } from './layout-entrance.js';

/**
 * The areas of a grid in the order their entrance plays, for the editors' area
 * order list: the explicit orders first, then the automatic order (read from the
 * grid template, so the editor needs no DOM; `random` lists in reading order),
 * then the areas that skip the entrance.
 * @param {string[][]} grid2d - the parsed grid-template-areas
 * @param {Record<string, any>|undefined} areaSettings - `layout.areas`
 * @param {{ order?: string, from?: string|null }|null} [cfg] - the entrance config
 * @returns {Array<{ name: string, order: number|null, skip: boolean }>}
 */
export function areaEntranceList(grid2d, areaSettings, cfg) {
    /** @type {Map<string, { r1: number, c1: number, r2: number, c2: number }>} */
    const boxes = new Map();
    grid2d.forEach((row, r) => row.forEach((name, c) => {
        if (!name || name === '.') return;
        const b = boxes.get(name);
        if (!b) boxes.set(name, { r1: r, c1: c, r2: r + 1, c2: c + 1 });
        else Object.assign(b, { r1: Math.min(b.r1, r), c1: Math.min(b.c1, c), r2: Math.max(b.r2, r + 1), c2: Math.max(b.c2, c + 1) });
    }));
    const CELL = 100;   // cell units scaled past the 4 px line tolerance
    const groups = [...boxes].map(([name, b]) => {
        const e = areaSettings?.[name]?.entrance;
        return {
            key: name,
            rect: { x: b.c1 * CELL, y: b.r1 * CELL, width: (b.c2 - b.c1) * CELL, height: (b.r2 - b.r1) * CELL },
            order: Number.isFinite(e?.order) ? e.order : null,
            skip: e?.skip === true,
        };
    });
    const order = cfg?.order === 'random' ? 'reading' : (cfg?.order ?? ENTRANCE_DEFAULTS.order);
    const keys = orderEntranceGroups(groups, { order, from: cfg?.from ?? null });
    const byKey = new Map(groups.map((g) => [g.key, g]));
    return [...keys, ...groups.filter((g) => g.skip).map((g) => g.key)].map((k) => {
        const g = /** @type {any} */ (byKey.get(k));
        return { name: k, order: g.order, skip: g.skip };
    });
}

/**
 * `layout.areas` with every area that plays numbered in the given order (1, 2,
 * ...), or with every area's order removed when `names` is null (automatic).
 * Other area settings and `skip` are kept; an area left with no settings is dropped.
 * @param {Record<string, any>|undefined} areaSettings
 * @param {string[]|null} names - the playing areas, first to last
 * @returns {Record<string, any>|undefined}
 */
export function withAreaOrder(areaSettings, names) {
    let out = areaSettings;
    if (names) names.forEach((n, i) => { out = withAreaEntrance(out, n, { order: i + 1 }); });
    else Object.keys(areaSettings ?? {}).forEach((n) => { out = withAreaEntrance(out, n, { order: undefined }); });
    return out;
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
    const e = { ...(s.entrance ?? {}), ...patch };
    for (const k of Object.keys(e)) if (e[k] === undefined) delete e[k];
    if (Object.keys(e).length) s.entrance = e; else delete s.entrance;
    if (Object.keys(s).length) out[name] = s; else delete out[name];
    return Object.keys(out).length ? out : undefined;
}
