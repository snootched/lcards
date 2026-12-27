/**
 * The regional map's geometry on its plane (src/core/astrometrics/map/map-geometry.js):
 * where places and tile coordinates land, and clipping to the plane's edge.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapFrame, lonLatOnPlane, tileOnPlane, clipPieces, clipRing, zoomForView, tilesForRect, viewRect, rectMeet, worldRect, lonLatOnPlane as placeOf } from '../../src/core/astrometrics/map/map-geometry.js';
import { tileWidthKm, zoomForTileWidth, tilesForView } from '../../src/core/astrometrics/map/tile-math.js';

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} is not ${b}`);

test('the centre is the plane\'s middle, and the span is its width on the ground', () => {
    const frame = mapFrame({ lon: -79.38, lat: 43.65, spanKm: 1000, width: 60, depth: 40 });
    assert.deepEqual(lonLatOnPlane(frame, -79.38, 43.65), [0, 0]);
    assert.deepEqual([frame.halfW, frame.halfD], [30, 20]);
    // 500 km east along the parallel is the plane's east edge
    const degPer500 = 500 / (tileWidthKm(0, 43.65) / 360);
    near(lonLatOnPlane(frame, -79.38 + degPer500, 43.65)[0], 30, 1e-6);
    // north is toward -z, south toward +z
    assert.ok(lonLatOnPlane(frame, -79.38, 45)[1] < 0);
    assert.ok(lonLatOnPlane(frame, -79.38, 42)[1] > 0);
    // across the antimeridian the short way
    const fiji = mapFrame({ lon: 179, lat: -17, spanKm: 1000, width: 60, depth: 60 });
    assert.ok(lonLatOnPlane(fiji, -179, -17)[0] > 0 && lonLatOnPlane(fiji, -179, -17)[0] < 30);
});

test('a tile\'s coordinates land where the same place does', () => {
    const frame = mapFrame({ lon: -79.38, lat: 43.65, spanKm: 1000, width: 60, depth: 60 });
    // the corner of tile 6/17/23 is longitude -84.375, and so is 0 across the tile
    const at = tileOnPlane(frame, { z: 6, x: 17, y: 23 });
    const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * 23) / 64))) * 180) / Math.PI;
    const [px, pz] = lonLatOnPlane(frame, -84.375, lat);
    near(at(0, 0)[0], px); near(at(0, 0)[1], pz);
    // 4096 across is the next tile's corner; a copy one world east is the map's width further
    near(at(4096, 0)[0], tileOnPlane(frame, { z: 6, x: 18, y: 23 })(0, 0)[0]);
    near(tileOnPlane(frame, { z: 6, x: 17, y: 23, wrap: 1 })(0, 0)[0] - at(0, 0)[0], frame.k);
});

test('line pieces are cut to the plane', () => {
    const cut = (pieces) => clipPieces(pieces, 10, 5);
    assert.deepEqual(cut([-2, 0, 2, 0]), [-2, 0, 2, 0]);
    assert.deepEqual(cut([-20, 0, 20, 0]), [-10, 0, 10, 0]);
    assert.deepEqual(cut([0, -9, 0, 9]), [0, -5, 0, 5]);
    assert.deepEqual(cut([8, 0, 12, 4]), [8, 0, 10, 2]);
    // wholly outside, and passing a corner without touching
    assert.deepEqual(cut([11, 0, 20, 0, 12, -6, 11, 7, 0, 6, 9, 6]), []);
    // several pieces: each on its own
    assert.deepEqual(cut([-20, 1, 20, 1, 30, 30, 40, 40, 1, 1, 2, 2]), [-10, 1, 10, 1, 1, 1, 2, 2]);
});

test('a ring is cut to the plane, running along its edge where it left', () => {
    const area = (r) => { let a = 0; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) a += (r[j] - r[i]) * (r[i + 1] + r[j + 1]); return Math.abs(a / 2); };
    // inside: unchanged (its closing point dropped)
    assert.deepEqual(clipRing([-1, -1, 1, -1, 1, 1, -1, 1, -1, -1], 10, 5), [-1, -1, 1, -1, 1, 1, -1, 1]);
    // a square over the east edge: the half inside
    near(area(clipRing([8, -1, 12, -1, 12, 1, 8, 1], 10, 5)), 4);
    // a square covering the whole plane: the plane itself
    near(area(clipRing([-50, -50, 50, -50, 50, 50, -50, 50], 10, 5)), 200);
    // outside
    assert.deepEqual(clipRing([20, 20, 30, 20, 30, 30], 10, 5), []);
    assert.deepEqual(clipRing([0, 0, 1, 1], 10, 5), []);
});

test('the zoom follows the view: a third of it a tile, held against small changes', () => {
    const frame = mapFrame({ lon: -79.38, lat: 43.65, spanKm: 1300, width: 60, depth: 60 });
    // the whole plane in view: the zoom its span asks for
    assert.equal(zoomForView(frame, 60), zoomForTileWidth(1300 / 3, 43.65));
    assert.equal(zoomForView(frame, 60), 6);
    // half the ground in view: one zoom finer; a quarter: two
    assert.equal(zoomForView(frame, 30), 7);
    assert.equal(zoomForView(frame, 15), 8);
    assert.equal(zoomForView(frame, 240), 4);
    // a zoom in use stays until the view is well past the half-way point
    const exactHalf = 60 / 2 ** 0.6;
    assert.equal(zoomForView(frame, exactHalf), 7);
    assert.equal(zoomForView(frame, exactHalf, 6), 6);
    assert.equal(zoomForView(frame, 60 / 2 ** 0.8, 6), 7);
    // the source's zooms are the limit
    assert.equal(zoomForView(frame, 0.0001), 14);
    assert.equal(zoomForView(frame, 1e9), 0);
});

test('the tiles under a rectangle of the plane, nearest its middle first', () => {
    const view = { lon: -79.38, lat: 43.65, spanKm: 1300, width: 60, depth: 60 };
    const frame = mapFrame(view);
    const plane = { x0: -30, z0: -30, x1: 30, z1: 30 };
    const names = (tiles) => tiles.map((t) => `${t.z}/${t.x}/${t.y}`).sort();
    // the whole plane: what a centre and a span gave before
    assert.deepEqual(names(tilesForRect(frame, plane, 6)), names(tilesForView({ ...view, aspect: 1, z: 6, ring: 0 })));
    // a small rectangle inside one tile: that tile, at any zoom
    for (const z of [5, 6, 7, 9]) {
        const one = tilesForRect(frame, { x0: -0.01, z0: -0.01, x1: 0.01, z1: 0.01 }, z);
        assert.equal(one.length, 1);
        const n = 2 ** z;
        assert.equal(one[0].x, Math.floor(frame.cx * n));
        assert.equal(one[0].y, Math.floor(frame.cy * n));
    }
    // moved east by the plane's width: other tiles, none shared with a view moved west
    const east = names(tilesForRect(frame, { x0: 60, z0: -30, x1: 120, z1: 30 }, 6));
    const west = names(tilesForRect(frame, { x0: -120, z0: -30, x1: -60, z1: 30 }, 6));
    assert.ok(east.length > 0 && west.length > 0);
    assert.equal(east.filter((k) => west.includes(k)).length, 0);
    // the limit keeps the nearest: the first is the tile under the middle
    const few = tilesForRect(frame, { x0: -300, z0: -300, x1: 300, z1: 300 }, 6, { limit: 5 });
    assert.equal(few.length, 5);
    assert.deepEqual([few[0].x, few[0].y], [Math.floor(frame.cx * 64), Math.floor(frame.cy * 64)]);
    // a rectangle that ends on a tile's edge does not take the next tile
    const edge = (17 / 64 - frame.cx) * frame.k;
    assert.ok(tilesForRect(frame, { x0: edge - 1, z0: -1, x1: edge, z1: 1 }, 6).every((t) => t.x === 16));
    // across the antimeridian: copies of the world east and west, never more than one world wide
    const fiji = mapFrame({ lon: 179.5, lat: -17, spanKm: 1000, width: 60, depth: 60 });
    const wrapped = tilesForRect(fiji, { x0: -30, z0: -5, x1: 30, z1: 5 }, 6);
    assert.ok(wrapped.some((t) => t.wrap === 1) && wrapped.some((t) => t.wrap === 0));
    assert.ok(wrapped.every((t) => t.x >= 0 && t.x < 64));
    assert.ok(tilesForRect(frame, { x0: -1e6, z0: -1, x1: 1e6, z1: 1 }, 2, { limit: 100 }).length <= 4);
});

test('the view on the plane: the box round the screen corners, held near its middle', () => {
    // every corner on the plane: their box
    assert.deepEqual(viewRect([[-10, -6], [10, -6], [-14, 8], [14, 8]], [0, 0], 22), { x0: -14, z0: -6, x1: 14, z1: 8 });
    // a far corner of a tilted view: held to one and a half widths round the middle
    assert.deepEqual(viewRect([[-900, -700], [900, -700], [-12, 6], [12, 6]], [5, 0], 20), { x0: -25, z0: -30, x1: 35, z1: 6 });
    // a corner that looks past the horizon: as far as the view may reach
    assert.deepEqual(viewRect([null, [9, -9], [-9, 9], [9, 9]], [0, 0], 10), { x0: -15, z0: -15, x1: 15, z1: 15 });
    // a map with an edge shows what is on it; a view off the map shows nothing of it
    const plane = { x0: -30, z0: -30, x1: 30, z1: 30 };
    assert.deepEqual(rectMeet({ x0: 20, z0: -5, x1: 50, z1: 5 }, plane), { x0: 20, z0: -5, x1: 30, z1: 5 });
    assert.equal(rectMeet({ x0: 40, z0: -5, x1: 50, z1: 5 }, plane), null);
});

test('a picture surface: each corner knows the latitude and longitude it shows', async () => {
    const { pictureSurface } = await import('../../src/core/astrometrics/map/map-geometry.js');
    const { worldToLonLat } = await import('../../src/core/astrometrics/map/tile-math.js');
    const frame = mapFrame({ lon: -79.38, lat: 43.65, spanKm: 1300, width: 60, depth: 60 });
    const rows = 8;
    const s = pictureSurface(frame, { x0: -30, z0: -30, x1: 30, z1: 30 }, rows);
    assert.equal(s.positions.length, (rows + 1) * 2 * 3);
    assert.equal(s.index.length, rows * 6);
    for (let i = 0; i < (rows + 1) * 2; i++) {
        const x = s.positions[i * 3], z = s.positions[i * 3 + 2];
        const [lon, lat] = worldToLonLat(frame.cx + x / frame.k, frame.cy + z / frame.k);
        near(s.uvs[i * 2], (lon + 180) / 360, 1e-6);
        near(s.uvs[i * 2 + 1], (lat + 90) / 180, 1e-6);
    }
    // the middle row is the map's own latitude, and north (-z) is up the picture
    near(s.uvs[(rows / 2) * 4 + 1], (43.65 + 90) / 180, 1e-6);
    assert.ok(s.uvs[1] > s.uvs[rows * 4 + 1]);
    // west to east runs up the picture's u, and a place lands where lonLatOnPlane puts it
    assert.ok(s.uvs[0] < s.uvs[2]);
    const [px] = lonLatOnPlane(frame, -75.7, 45.42);
    near(frame.cx + px / frame.k, (-75.7 + 180) / 360, 1e-6);
    // past the map's north edge the latitude stops at the Mercator limit, it does not run away
    const top = pictureSurface(frame, { x0: -30, z0: -1e6, x1: 30, z1: 0 }, 2);
    assert.ok(top.uvs[1] <= 1 && top.uvs[1] > 0.97);
});

test('the world on the plane, once: half each side of the centre, every place inside it', () => {
    const frame = mapFrame({ lon: -79.38, lat: 43.65, spanKm: 1300, width: 60, depth: 60 });
    const world = worldRect(frame);
    assert.ok(Math.abs(world.x1 + world.x0) < 1e-9);
    assert.ok(Math.abs((world.x1 - world.x0) - frame.k) < 1e-9);
    // north of the centre the plane's z is negative: the map's top is nearer than its bottom at 43 north
    assert.ok(world.z0 < 0 && world.z1 > 0 && -world.z0 < world.z1);
    for (const [lon, lat] of [[-79.38, 43.65], [100, 0], [-180, 80], [179.9, -80], [101, 43], [-259, 43]]) {
        const [x, z] = placeOf(frame, lon, lat);
        assert.ok(x >= world.x0 - 1e-9 && x <= world.x1 + 1e-9 && z >= world.z0 - 1e-9 && z <= world.z1 + 1e-9, `${lon}, ${lat}`);
    }
    // a view over the far edge asks for tiles inside the world only, each once
    const tiles = tilesForRect(frame, { x0: world.x1 - 100, z0: -30, x1: world.x1, z1: 30 }, 4, { limit: 100 });
    assert.ok(tiles.length > 0);
    assert.equal(new Set(tiles.map((t) => `${t.x}/${t.y}`)).size, tiles.length);
});

