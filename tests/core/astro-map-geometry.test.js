/**
 * The regional map's geometry on its plane (src/core/astrometrics/map/map-geometry.js):
 * where places and tile coordinates land, and clipping to the plane's edge.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapFrame, lonLatOnPlane, tileOnPlane, clipPieces, clipRing } from '../../src/core/astrometrics/map/map-geometry.js';
import { tileWidthKm } from '../../src/core/astrometrics/map/tile-math.js';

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
