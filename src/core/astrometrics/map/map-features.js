/**
 * @fileoverview What the regional map draws from a vector tile: the detail levels
 * and the selection they make. A tile holds far more than a regional view can show
 * (a zoom 6 tile round the Great Lakes: about 9,000 features and 120,000 line pieces),
 * so the map keeps the features that read at that scale and thins their lines.
 *
 * Pure, and free of three.js and of the tile decoder: it works on a decoded tile in a
 * plain shape (`decodeTile()` in map-decode.js makes it; tests write it by hand):
 *
 *   { <layer name>: { extent, features: [{ properties, rings: [[x0, y0, x1, y1, ...], ...] }] } }
 *
 * Coordinates are the tile's own: 0 to the layer's `extent` across, y down (layers of one
 * tile can differ in extent; what comes out is in one unit, MAP_EXTENT). The layers are the
 * Shortbread schema's (ocean, water_polygons, boundaries, water_lines, streets,
 * place_labels), which Home Assistant's map tiles follow.
 *
 * Tests: tests/core/astro-map-features.test.js.
 *
 * @module core/astrometrics/map/map-features
 */

/**
 * @typedef {Object} MapDetail
 * @property {number} water - the smallest sea or lake drawn, as a fraction of a tile's width (its area is compared with the square of this)
 * @property {number} thin - a point nearer than this to the last one kept is left out, as a fraction of a tile's width
 * @property {string[]} roads - the road classes drawn (`streets` kinds: motorway, trunk, primary, ...)
 * @property {number} names - how many place names, the largest places first
 * @property {boolean} rivers @property {boolean} countries @property {boolean} states
 */

/** The detail levels: `medium` is the pass spike S6 settled on (reports/weather-console/spikes/s6) */
export const MAP_DETAIL = /** @type {Record<'low' | 'medium' | 'high', MapDetail>} */ ({
    low: { water: 1 / 40, thin: 1 / 300, roads: [], names: 10, rivers: false, countries: true, states: false },
    medium: { water: 1 / 70, thin: 1 / 600, roads: ['motorway'], names: 22, rivers: true, countries: true, states: true },
    high: { water: 1 / 140, thin: 1 / 1200, roads: ['motorway', 'trunk'], names: 40, rivers: true, countries: true, states: true }
});

/** The unit of what tileFeatures() gives: a tile is this many across, whatever its layers' own extents */
export const MAP_EXTENT = 4096;

/** The kinds of place whose names are drawn */
const NAMED_KINDS = ['capital', 'state_capital', 'city'];

/**
 * A map's detail: a level, with any single choice written over it.
 * @param {any} written - `low`, `medium`, `high`, or `{ level, water, thin, roads, names, rivers, countries, states }`
 * @returns {MapDetail}
 */
export function mapDetail(written) {
    const own = written && typeof written === 'object' ? written : {};
    const level = typeof written === 'string' ? written : own.level;
    const base = MAP_DETAIL[/** @type {'low'} */ (Object.prototype.hasOwnProperty.call(MAP_DETAIL, level) ? level : 'medium')];
    const fraction = (/** @type {any} */ v, /** @type {number} */ fallback) => (Number.isFinite(Number(v)) && Number(v) >= 0 && v !== null && v !== '' ? Math.min(Number(v), 1) : fallback);
    const flag = (/** @type {any} */ v, /** @type {boolean} */ fallback) => (typeof v === 'boolean' ? v : fallback);
    return {
        water: fraction(own.water, base.water),
        thin: fraction(own.thin, base.thin),
        roads: Array.isArray(own.roads) ? own.roads.filter((r) => typeof r === 'string') : [...base.roads],
        names: Number.isFinite(Number(own.names)) && own.names !== null && own.names !== '' ? Math.max(0, Math.min(200, Math.round(Number(own.names)))) : base.names,
        rivers: flag(own.rivers, base.rivers),
        countries: flag(own.countries, base.countries),
        states: flag(own.states, base.states)
    };
}

/** A ring's area in tile units squared, signed (positive for an outer ring as vector tiles wind them) @param {ArrayLike<number>} ring */
export function ringArea(ring) {
    let area = 0;
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) area += (ring[j] - ring[i]) * (ring[i + 1] + ring[j + 1]);
    return area / 2;
}

/**
 * A line with the points too near the last one kept left out. The first and last
 * points always stay, so a line still meets its neighbour at a tile's edge.
 * With `extent` (a sea or lake cut at the tile's edge), a point on the edge always stays
 * too: the side that runs along the edge is then still exactly on it, so it can be told
 * from a coast and left out, and the fill meets the next tile's.
 * @param {ArrayLike<number>} ring - x0, y0, x1, y1, ...
 * @param {number} least - the distance, in tile units
 * @param {number} [extent] - the tile's width, for a ring cut at its edge
 * @returns {number[]}
 */
export function thinLine(ring, least, extent = 0) {
    const n = ring.length / 2;
    if (n < 4 || !(least > 0)) return Array.from(ring);
    const min = least * least;
    const out = [ring[0], ring[1]];
    for (let i = 1; i < n - 1; i++) {
        const x = ring[i * 2], y = ring[i * 2 + 1];
        const dx = x - out[out.length - 2], dy = y - out[out.length - 1];
        if (dx * dx + dy * dy >= min || (extent > 0 && (x <= 0 || y <= 0 || x >= extent || y >= extent))) out.push(x, y);
    }
    out.push(ring[(n - 1) * 2], ring[(n - 1) * 2 + 1]);
    return out;
}

/**
 * A line as pieces (x0, y0, x1, y1 each), leaving out the pieces that run along the
 * tile's edge: a sea or lake cut at the edge has a side there that is not a coast.
 * @param {number[]} into
 * @param {ArrayLike<number>} ring
 * @param {number} extent
 * @param {boolean} cut - drop the pieces on the tile's edge (polygons)
 */
function pushPieces(into, ring, extent, cut) {
    const k = MAP_EXTENT / extent;
    for (let i = 0; i + 3 < ring.length; i += 2) {
        const ax = ring[i], ay = ring[i + 1], bx = ring[i + 2], by = ring[i + 3];
        if (cut && ((ax <= 0 && bx <= 0) || (ay <= 0 && by <= 0) || (ax >= extent && bx >= extent) || (ay >= extent && by >= extent))) continue;
        into.push(ax * k, ay * k, bx * k, by * k);
    }
}

/**
 * @typedef {Object} TileFeatures
 * @property {number} extent - MAP_EXTENT: every coordinate below is in this unit
 * @property {Record<'coast' | 'lake' | 'country' | 'state' | 'river' | 'road', number[]>} lines - pieces: x0, y0, x1, y1, ...
 * @property {{ outer: number[], holes: number[][] }[]} water - sea and lakes to fill: an outer ring and the islands in it
 * @property {{ name: string, kind: string, population: number, x: number, y: number }[]} places - every named place of the tile, unsorted
 */

/**
 * What one tile draws at a detail.
 * @param {Record<string, { extent: number, features: { properties: Record<string, any>, rings: ArrayLike<number>[] }[] }>} tile - a decoded tile
 * @param {MapDetail} detail
 * @returns {TileFeatures}
 */
export function tileFeatures(tile, detail) {
    /** @type {TileFeatures} */
    const out = { extent: MAP_EXTENT, lines: { coast: [], lake: [], country: [], state: [], river: [], road: [] }, water: [], places: [] };
    const extentOf = (/** @type {string} */ layer) => tile?.[layer]?.extent || MAP_EXTENT;
    const scaled = (/** @type {number[]} */ ring, /** @type {number} */ extent) => (extent === MAP_EXTENT ? ring : ring.map((v) => (v * MAP_EXTENT) / extent));

    for (const [layer, key] of /** @type {const} */ ([['ocean', 'coast'], ['water_polygons', 'lake']])) {
        const extent = extentOf(layer);
        const least = detail.thin * extent;
        const smallest = (detail.water * extent) ** 2;
        for (const feature of tile?.[layer]?.features ?? []) {
            /** @type {{ outer: number[], holes: number[][] } | null} */
            let shape = null;
            for (const full of feature.rings) {
                const area = ringArea(full);
                const outer = area > 0 || !shape;
                // water too small to read at this scale, and islands that small, are left out
                if (Math.abs(area) < smallest) { if (outer) shape = null; continue; }
                const ring = thinLine(full, least, extent);
                pushPieces(out.lines[key], ring, extent, true);
                if (outer) { shape = { outer: scaled(ring, extent), holes: [] }; out.water.push(shape); } else if (shape) shape.holes.push(scaled(ring, extent));
            }
        }
    }
    for (const feature of tile?.boundaries?.features ?? []) {
        const level = Number(feature.properties.admin_level);
        if (feature.properties.maritime === true || feature.properties.maritime === 1) continue;
        const key = level <= 2 ? (detail.countries ? 'country' : null) : level <= 4 ? (detail.states ? 'state' : null) : null;
        const extent = extentOf('boundaries');
        if (key) for (const ring of feature.rings) pushPieces(out.lines[key], thinLine(ring, detail.thin * extent), extent, false);
    }
    if (detail.rivers) {
        const extent = extentOf('water_lines');
        for (const feature of tile?.water_lines?.features ?? []) {
            if (feature.properties.kind === 'river') for (const ring of feature.rings) pushPieces(out.lines.river, thinLine(ring, detail.thin * extent), extent, false);
        }
    }
    if (detail.roads.length) {
        const extent = extentOf('streets');
        for (const feature of tile?.streets?.features ?? []) {
            if (detail.roads.includes(feature.properties.kind)) for (const ring of feature.rings) pushPieces(out.lines.road, thinLine(ring, detail.thin * extent), extent, false);
        }
    }
    const extent = extentOf('place_labels');
    for (const feature of tile?.place_labels?.features ?? []) {
        const x = feature.rings[0]?.[0], y = feature.rings[0]?.[1];
        const name = feature.properties.name_en || feature.properties.name;
        // (a tile also holds the names just outside its edge, for a map that draws them across it)
        if (typeof name !== 'string' || !name || !(x >= 0 && y >= 0 && x <= extent && y <= extent)) continue;
        out.places.push({ name, kind: String(feature.properties.kind ?? ''), population: Number(feature.properties.population) || 0, x: (x * MAP_EXTENT) / extent, y: (y * MAP_EXTENT) / extent });
    }
    return out;
}

/**
 * The names a map shows, from the places of every tile it holds: cities and capitals,
 * one label a name, the largest first.
 * @template {{ name: string, kind: string, population: number }} P
 * @param {P[]} places
 * @param {number} count
 * @returns {P[]}
 */
export function mapNames(places, count) {
    const seen = new Set();
    return places
        .filter((p) => NAMED_KINDS.includes(p.kind))
        .sort((a, b) => b.population - a.population || a.name.localeCompare(b.name))
        .filter((p) => !seen.has(p.name) && seen.add(p.name))
        .slice(0, Math.max(0, count));
}
