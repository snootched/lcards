/**
 * @fileoverview Map tile arithmetic for the regional map: where a place is in the
 * tile pyramid, which tiles cover a view, and how big they are. Web Mercator, as
 * Home Assistant's map tiles are (the Shortbread vector tiles and the raster ones).
 * Pure: tests/core/astro-map-tiles.test.js.
 *
 * World coordinates run 0 to 1 across the whole map: x east from the antimeridian,
 * y south from the top (about 85.05 degrees north). A tile z/x/y covers
 * [x, x + 1] / 2^z by [y, y + 1] / 2^z.
 *
 * @module core/astrometrics/map/tile-math
 */

/** The latitude where the square Mercator map ends */
export const MAX_LATITUDE = 85.0511287798066;
/** The Earth's circumference at the equator, km */
const EQUATOR_KM = 40075.016686;

/**
 * Longitude and latitude to world coordinates (0 to 1).
 * @param {number} lon @param {number} lat
 * @returns {[number, number]}
 */
export function lonLatToWorld(lon, lat) {
    const clamped = Math.max(-MAX_LATITUDE, Math.min(MAX_LATITUDE, lat));
    const s = Math.sin((clamped * Math.PI) / 180);
    return [(lon + 180) / 360, 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)];
}

/**
 * World coordinates back to longitude and latitude.
 * @param {number} x @param {number} y
 * @returns {[number, number]}
 */
export function worldToLonLat(x, y) {
    return [x * 360 - 180, (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI];
}

/**
 * How wide a tile of a zoom is on the ground at a latitude, km (Mercator stretches
 * toward the poles, so a tile covers less ground there).
 * @param {number} z @param {number} lat
 * @returns {number}
 */
export function tileWidthKm(z, lat) {
    return (EQUATOR_KM * Math.cos((lat * Math.PI) / 180)) / 2 ** z;
}

/**
 * The zoom whose tiles are nearest a wanted width on the ground.
 * @param {number} km - the tile width wanted
 * @param {number} lat
 * @param {{ min?: number, max?: number }} [limits] - the zooms the source has (vector tiles: 0 to 14)
 * @returns {number}
 */
export function zoomForTileWidth(km, lat, { min = 0, max = 14 } = {}) {
    const exact = Math.log2((EQUATOR_KM * Math.cos((lat * Math.PI) / 180)) / Math.max(km, 0.001));
    return Math.max(min, Math.min(max, Math.round(exact)));
}

/**
 * The tiles that cover a view: a centre and a span on the ground, plus a ring round
 * them. East and west wrap round the antimeridian; north and south stop at the map's edge.
 * @param {{ lon: number, lat: number, spanKm: number, aspect?: number, z: number, ring?: number, limit?: number }} view
 *   - spanKm: the view's width on the ground; aspect: its width over its height (default 1);
 *     ring: extra tiles on every side (default 1); limit: at most this many, nearest the centre first
 * @returns {{ z: number, x: number, y: number, wrap: number }[]} nearest the centre first; `wrap` is how
 *   many worlds east (or west, negative) of the real tile this copy is drawn
 */
export function tilesForView({ lon, lat, spanKm, aspect = 1, z, ring = 1, limit = 25 }) {
    const n = 2 ** z;
    const [cx, cy] = lonLatToWorld(lon, lat);
    const halfX = spanKm / tileWidthKm(z, lat) / 2;
    const halfY = halfX / Math.max(aspect, 0.01);
    const x0 = Math.floor(cx * n - halfX) - ring, x1 = Math.floor(cx * n + halfX) + ring;
    const y0 = Math.max(0, Math.floor(cy * n - halfY) - ring), y1 = Math.min(n - 1, Math.floor(cy * n + halfY) + ring);
    const out = [];
    for (let ty = y0; ty <= y1; ty++) {
        for (let tx = x0; tx <= x1; tx++) {
            const wrap = Math.floor(tx / n);
            out.push({ z, x: tx - wrap * n, y: ty, wrap, d: (tx + 0.5 - cx * n) ** 2 + (ty + 0.5 - cy * n) ** 2 });
        }
    }
    out.sort((a, b) => a.d - b.d);
    return out.slice(0, limit).map(({ d: _d, ...tile }) => tile);
}

/** A tile's name, for caches and logs @param {{ z: number, x: number, y: number }} tile @returns {string} */
export const tileKey = ({ z, x, y }) => `${z}/${x}/${y}`;
