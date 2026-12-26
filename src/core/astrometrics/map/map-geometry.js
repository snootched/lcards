/**
 * @fileoverview The regional map's geometry on its plane: where a tile's coordinates
 * land, and clipping to the plane's edge (tiles are whole; the plane shows part of the
 * outer ones). Pure and free of three.js: tests/core/astro-map-geometry.test.js.
 *
 * The plane is the object's own x and z: x east, z south, its centre the map's centre.
 * World coordinates are tile-math.js's (0 to 1 across the Mercator map).
 *
 * @module core/astrometrics/map/map-geometry
 */
import { lonLatToWorld, tileWidthKm } from './tile-math.js';
import { MAP_EXTENT } from './map-features.js';

/**
 * @typedef {Object} MapFrame
 * @property {number} cx @property {number} cy - the centre, world coordinates
 * @property {number} k - plane units per world unit
 * @property {number} halfW @property {number} halfD - half the plane's width and depth
 */

/**
 * How a map of a centre and a span on the ground lies on a plane.
 * @param {{ lon: number, lat: number, spanKm: number, width: number, depth: number }} view - `width` and `depth`: the plane, scene units
 * @returns {MapFrame}
 */
export function mapFrame({ lon, lat, spanKm, width, depth }) {
    const [cx, cy] = lonLatToWorld(lon, lat);
    // the whole map is as wide as the equator at zoom 0; at this latitude a kilometre is this much of it
    const worldPerKm = 1 / tileWidthKm(0, lat);
    return { cx, cy, k: width / (Math.max(spanKm, 0.001) * worldPerKm), halfW: width / 2, halfD: depth / 2 };
}

/**
 * A place on the plane: [x, z], which may be outside it.
 * @param {MapFrame} frame @param {number} lon @param {number} lat
 * @returns {[number, number]}
 */
export function lonLatOnPlane(frame, lon, lat) {
    const [wx, wy] = lonLatToWorld(lon, lat);
    // the short way round the antimeridian
    let dx = wx - frame.cx;
    if (dx > 0.5) dx -= 1; else if (dx < -0.5) dx += 1;
    return [dx * frame.k, (wy - frame.cy) * frame.k];
}

/**
 * The function that puts a tile's coordinates (MAP_EXTENT across) on the plane.
 * @param {MapFrame} frame
 * @param {{ z: number, x: number, y: number, wrap?: number }} tile
 * @returns {(px: number, py: number) => [number, number]}
 */
export function tileOnPlane(frame, tile) {
    const n = 2 ** tile.z;
    const x0 = (tile.x + (tile.wrap ?? 0) * n) / n, y0 = tile.y / n;
    const step = 1 / n / MAP_EXTENT;
    return (px, py) => [(x0 + px * step - frame.cx) * frame.k, (y0 + py * step - frame.cy) * frame.k];
}

/**
 * Line pieces (x0, z0, x1, z1 each) cut to the plane: a piece outside is dropped, one
 * that crosses the edge ends on it.
 * @param {ArrayLike<number>} pieces
 * @param {number} halfW @param {number} halfD
 * @returns {number[]}
 */
export function clipPieces(pieces, halfW, halfD) {
    const out = [];
    for (let i = 0; i + 3 < pieces.length; i += 4) {
        let ax = pieces[i], az = pieces[i + 1], bx = pieces[i + 2], bz = pieces[i + 3];
        // Liang-Barsky: the part of a to b inside the rectangle
        let t0 = 0, t1 = 1;
        const dx = bx - ax, dz = bz - az;
        let inside = true;
        for (const [p, q] of [[-dx, ax + halfW], [dx, halfW - ax], [-dz, az + halfD], [dz, halfD - az]]) {
            if (p === 0) { if (q < 0) { inside = false; break; } continue; }
            const r = q / p;
            if (p < 0) { if (r > t1) { inside = false; break; } if (r > t0) t0 = r; }
            else { if (r < t0) { inside = false; break; } if (r < t1) t1 = r; }
        }
        if (!inside || t0 > t1) continue;
        out.push(ax + t0 * dx, az + t0 * dz, ax + t1 * dx, az + t1 * dz);
    }
    return out;
}

/**
 * A closed ring (x0, z0, x1, z1, ...) cut to the plane (Sutherland-Hodgman, an edge of
 * the rectangle at a time). The result runs along the plane's edge where the ring left
 * it: right for a fill, not for an outline.
 * @param {ArrayLike<number>} ring
 * @param {number} halfW @param {number} halfD
 * @returns {number[]} empty when nothing of it is on the plane
 */
export function clipRing(ring, halfW, halfD) {
    let points = Array.from(ring);
    // a ring that repeats its first point at the end: once is enough
    if (points.length >= 4 && points[0] === points[points.length - 2] && points[1] === points[points.length - 1]) points = points.slice(0, -2);
    /** @type {[(x: number, z: number) => boolean, (ax: number, az: number, bx: number, bz: number) => [number, number]][]} */
    const edges = [
        [(x) => x >= -halfW, (ax, az, bx, bz) => [-halfW, az + ((bz - az) * (-halfW - ax)) / (bx - ax)]],
        [(x) => x <= halfW, (ax, az, bx, bz) => [halfW, az + ((bz - az) * (halfW - ax)) / (bx - ax)]],
        [(_x, z) => z >= -halfD, (ax, az, bx, bz) => [ax + ((bx - ax) * (-halfD - az)) / (bz - az), -halfD]],
        [(_x, z) => z <= halfD, (ax, az, bx, bz) => [ax + ((bx - ax) * (halfD - az)) / (bz - az), halfD]]
    ];
    for (const [isIn, cross] of edges) {
        if (points.length < 6) return [];
        const next = [];
        for (let i = 0; i < points.length; i += 2) {
            const ax = points[i], az = points[i + 1];
            const j = (i + 2) % points.length;
            const bx = points[j], bz = points[j + 1];
            const aIn = isIn(ax, az), bIn = isIn(bx, bz);
            if (aIn) next.push(ax, az);
            if (aIn !== bIn) next.push(...cross(ax, az, bx, bz));
        }
        points = next;
    }
    return points.length >= 6 ? points : [];
}
