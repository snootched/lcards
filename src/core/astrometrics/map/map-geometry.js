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
import { lonLatToWorld, worldToLonLat, tileWidthKm } from './tile-math.js';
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
 * The place under a point of the plane: [lon, lat] (the other way round from `lonLatOnPlane`).
 * @param {MapFrame} frame @param {number} x @param {number} z
 * @returns {[number, number]}
 */
export function planeToLonLat(frame, x, z) {
    const wx = frame.cx + x / frame.k, wy = Math.min(1, Math.max(0, frame.cy + z / frame.k));
    const [lon, lat] = worldToLonLat(((wx % 1) + 1) % 1, wy);
    return [lon, lat];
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

/**
 * The tile zoom for a view: the one whose tiles are nearest a third of the view's width.
 * A zoom in use is kept until the view is well past the half-way point to the next, so a
 * small pinch back and forth does not swap levels.
 * @param {MapFrame} frame
 * @param {number} viewWidth - the ground the view shows across, plane units
 * @param {number | null} [current] - the zoom in use
 * @param {{ min?: number, max?: number, across?: number, hold?: number }} [opts] - the zooms the source has
 *   (vector tiles: 0 to 14); `across`: tiles across the view; `hold`: how far (in zooms) the view may be from `current` before it changes
 * @returns {number}
 */
export function zoomForView(frame, viewWidth, current = null, { min = 0, max = 14, across = 3, hold = 0.75 } = {}) {
    const exact = Math.log2((across * frame.k) / Math.max(viewWidth, 1e-9));
    const held = current !== null && Math.abs(exact - current) < hold ? current : Math.round(exact);
    return Math.max(min, Math.min(max, held));
}

/**
 * @typedef {Object} PlaneRect
 * @property {number} x0 @property {number} z0 @property {number} x1 @property {number} z1 - west, north, east, south (plane units)
 */

/**
 * The whole world on the plane, once: half of it east and half west of the map's centre
 * (where `lonLatOnPlane` puts every place, the short way round), from the map's north
 * edge to its south edge. An endless map ends here: nothing is drawn a second time.
 * @param {MapFrame} frame
 * @returns {PlaneRect}
 */
export function worldRect(frame) {
    return { x0: -frame.k / 2, z0: -frame.cy * frame.k, x1: frame.k / 2, z1: (1 - frame.cy) * frame.k };
}

/**
 * The tiles of a zoom that touch a rectangle of the plane, nearest a point first. East
 * and west wrap round the antimeridian (at most one world's worth); north and south
 * stop at the map's edge.
 * @param {MapFrame} frame
 * @param {PlaneRect} rect
 * @param {number} z
 * @param {{ limit?: number, centre?: [number, number] }} [opts] - at most `limit` tiles (default 25), nearest `centre` (default the rectangle's middle)
 * @returns {{ z: number, x: number, y: number, wrap: number }[]}
 */
export function tilesForRect(frame, rect, z, { limit = 25, centre } = {}) {
    const n = 2 ** z;
    const tx = (/** @type {number} */ x) => (frame.cx + x / frame.k) * n;
    const ty = (/** @type {number} */ zz) => (frame.cy + zz / frame.k) * n;
    // a rectangle that ends on a tile's edge does not take the tile beyond it
    const eps = 1e-9;
    const x0 = Math.floor(tx(rect.x0) + eps);
    const x1 = Math.min(Math.ceil(tx(rect.x1) - eps) - 1, x0 + n - 1);
    const y0 = Math.max(0, Math.floor(ty(rect.z0) + eps)), y1 = Math.min(n - 1, Math.ceil(ty(rect.z1) - eps) - 1);
    const mx = tx(centre ? centre[0] : (rect.x0 + rect.x1) / 2), my = ty(centre ? centre[1] : (rect.z0 + rect.z1) / 2);
    const out = [];
    for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
            const wrap = Math.floor(x / n);
            out.push({ z, x: x - wrap * n, y, wrap, d: (x + 0.5 - mx) ** 2 + (y + 0.5 - my) ** 2 });
        }
    }
    out.sort((a, b) => a.d - b.d);
    return out.slice(0, Math.max(0, limit)).map(({ d: _d, ...tile }) => tile);
}

/**
 * The part of the plane a view shows, as a rectangle: the box round where the screen's
 * corners meet the plane, held to `reach` view widths round the middle (a tilted camera
 * sees to the horizon; the map does not follow it there).
 * @param {([number, number] | null)[]} hits - where screen points meet the plane ([x, z]); null for one that misses it
 * @param {[number, number]} centre - where the screen's middle meets it
 * @param {number} width - the ground the view shows across at its middle
 * @param {number} [reach]
 * @returns {PlaneRect}
 */
export function viewRect(hits, centre, width, reach = 1.5) {
    const r = Math.max(width, 0) * reach;
    const lim = { x0: centre[0] - r, z0: centre[1] - r, x1: centre[0] + r, z1: centre[1] + r };
    // a corner that misses the plane looks past the horizon: the view reaches as far as it may
    if (hits.some((h) => !h)) return lim;
    const rect = { x0: centre[0], z0: centre[1], x1: centre[0], z1: centre[1] };
    for (const h of hits) {
        if (!h) continue;
        rect.x0 = Math.min(rect.x0, h[0]); rect.x1 = Math.max(rect.x1, h[0]);
        rect.z0 = Math.min(rect.z0, h[1]); rect.z1 = Math.max(rect.z1, h[1]);
    }
    return { x0: Math.max(rect.x0, lim.x0), z0: Math.max(rect.z0, lim.z0), x1: Math.min(rect.x1, lim.x1), z1: Math.min(rect.z1, lim.z1) };
}

/**
 * Two rectangles' common part, or null when they do not meet.
 * @param {PlaneRect} a @param {PlaneRect} b
 * @returns {PlaneRect | null}
 */
export function rectMeet(a, b) {
    const r = { x0: Math.max(a.x0, b.x0), z0: Math.max(a.z0, b.z0), x1: Math.min(a.x1, b.x1), z1: Math.min(a.z1, b.z1) };
    return r.x1 > r.x0 && r.z1 > r.z0 ? r : null;
}

/**
 * A surface over a rectangle of the plane for pictures given in latitude and longitude
 * (the weather layers a sphere takes): a strip of rows, each corner with the place of
 * the picture it shows (u across from 180 west, v up from the south pole). Longitude
 * runs evenly across a Mercator map, so two columns are enough; latitude does not, so
 * the rows carry it, and between two rows the picture is off by far less than a pixel.
 * @param {MapFrame} frame
 * @param {PlaneRect} rect
 * @param {number} [rows]
 * @returns {{ positions: Float32Array, uvs: Float32Array, index: number[] }} positions x, y, z; two corners a row
 */
export function pictureSurface(frame, rect, rows = 48) {
    const positions = new Float32Array((rows + 1) * 2 * 3), uvs = new Float32Array((rows + 1) * 2 * 2);
    const index = [];
    const u0 = frame.cx + rect.x0 / frame.k, u1 = frame.cx + rect.x1 / frame.k;
    for (let r = 0; r <= rows; r++) {
        const z = rect.z0 + ((rect.z1 - rect.z0) * r) / rows;
        const lat = worldToLonLat(0, Math.min(1, Math.max(0, frame.cy + z / frame.k)))[1];
        const v = (lat + 90) / 180;
        positions.set([rect.x0, 0, z, rect.x1, 0, z], r * 6);
        uvs.set([u0, v, u1, v], r * 4);
        if (r < rows) { const a = r * 2; index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    return { positions, uvs, index };
}
