/**
 * What the regional map draws from a vector tile (src/core/astrometrics/map/map-features.js)
 * and the tile decoder's wrapper (map-decode.js). The tiles are written here: no map
 * data is kept in the repository.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAP_DETAIL, MAP_EXTENT, mapDetail, ringArea, thinLine, tileFeatures, mapNames } from '../../src/core/astrometrics/map/map-features.js';
import { decodeTile, MAP_LAYERS } from '../../src/core/astrometrics/map/map-decode.js';
import { encodeTile } from '../helpers/mvt.js';

const E = 4096;
/** A square ring, wound as a vector tile's outer ring (positive area), or the other way for a hole */
const square = (x, y, size, hole = false) => (hole
    ? [x, y, x, y + size, x + size, y + size, x + size, y, x, y]
    : [x, y, x + size, y, x + size, y + size, x, y + size, x, y]);

test('detail: three levels, medium by default, and single choices over a level', () => {
    assert.deepEqual(mapDetail('medium'), MAP_DETAIL.medium);
    assert.deepEqual(mapDetail(undefined), MAP_DETAIL.medium);
    assert.deepEqual(mapDetail('ultra'), MAP_DETAIL.medium);
    assert.deepEqual(mapDetail('low').roads, []);
    assert.ok(MAP_DETAIL.high.water < MAP_DETAIL.medium.water && MAP_DETAIL.medium.water < MAP_DETAIL.low.water);
    assert.ok(MAP_DETAIL.high.names > MAP_DETAIL.medium.names);
    const own = mapDetail({ level: 'low', roads: ['motorway', 7], names: 3.4, rivers: true, water: 0 });
    assert.deepEqual([own.roads, own.names, own.rivers, own.water, own.thin, own.states], [['motorway'], 3, true, 0, MAP_DETAIL.low.thin, false]);
    // what cannot be a choice falls back to the level's
    assert.deepEqual(mapDetail({ level: 'high', names: 'many', thin: -1, countries: 'yes' }), MAP_DETAIL.high);
    // the returned detail is its own: changing it does not change the level
    mapDetail('high').roads.push('x');
    assert.deepEqual(MAP_DETAIL.high.roads, ['motorway', 'trunk']);
});

test('a ring\'s area is signed by its winding; thinning keeps the ends', () => {
    assert.equal(ringArea(square(0, 0, 10)), 100);
    assert.equal(ringArea(square(0, 0, 10, true)), -100);
    const line = [0, 0, 1, 0, 2, 0, 3, 0, 10, 0, 11, 0, 20, 0];
    assert.deepEqual(thinLine(line, 5), [0, 0, 10, 0, 20, 0]);
    assert.deepEqual(thinLine(line, 0), line);
    // short lines are left alone, and the last point stays however near it is
    assert.deepEqual(thinLine([0, 0, 1, 0, 2, 0], 50), [0, 0, 1, 0, 2, 0]);
    assert.deepEqual(thinLine([0, 0, 1, 0, 2, 0, 3, 0], 50), [0, 0, 3, 0]);
});

test('water: bodies smaller than the detail\'s least are left out, with their islands; a side on the tile\'s edge is not a coast', () => {
    const tile = {
        ocean: { extent: E, features: [{ properties: {}, rings: [square(0, 0, 2000)] }] },
        water_polygons: { extent: E, features: [
            // a lake with a large island and a tiny one
            { properties: {}, rings: [square(2500, 2500, 1000), square(2600, 2600, 400, true), square(3300, 3300, 20, true)] },
            // a pond, and an island that would have been in it
            { properties: {}, rings: [square(3000, 100, 30), square(3005, 105, 10, true)] },
        ] }
    };
    const medium = tileFeatures(tile, mapDetail('medium'));
    assert.equal(medium.water.length, 2, 'the sea and the lake; not the pond');
    assert.deepEqual(medium.water.map((w) => w.holes.length), [0, 1], 'the lake keeps its large island only');
    // the sea touches the tile's top and left edges: those two sides are not drawn
    assert.equal(medium.lines.coast.length / 4, 2);
    assert.equal(medium.lines.lake.length / 4, 4 + 4);
    // everything, with no least size
    const all = tileFeatures(tile, mapDetail({ water: 0, thin: 0 }));
    assert.equal(all.water.length, 3);
    assert.deepEqual(all.water.map((w) => w.holes.length), [0, 2, 1]);
});

test('borders, rivers and roads follow the detail', () => {
    const line = [0, 0, 500, 500, 1000, 0];
    const tile = {
        boundaries: { extent: E, features: [
            { properties: { admin_level: 2 }, rings: [line] },
            { properties: { admin_level: 2, maritime: true }, rings: [line] },
            { properties: { admin_level: 4 }, rings: [line] },
            { properties: { admin_level: 6 }, rings: [line] },
        ] },
        water_lines: { extent: E, features: [{ properties: { kind: 'river' }, rings: [line] }, { properties: { kind: 'stream' }, rings: [line] }] },
        streets: { extent: E, features: [{ properties: { kind: 'motorway' }, rings: [line] }, { properties: { kind: 'trunk' }, rings: [line] }, { properties: { kind: 'residential' }, rings: [line] }] }
    };
    const count = (level) => Object.fromEntries(Object.entries(tileFeatures(tile, mapDetail(level)).lines).map(([k, v]) => [k, v.length / 4]));
    assert.deepEqual(count('low'), { coast: 0, lake: 0, country: 2, state: 0, river: 0, road: 0 });
    assert.deepEqual(count('medium'), { coast: 0, lake: 0, country: 2, state: 2, river: 2, road: 2 });
    assert.deepEqual(count('high'), { coast: 0, lake: 0, country: 2, state: 2, river: 2, road: 4 });
    assert.deepEqual(count({ level: 'high', countries: false, roads: ['residential'] }).road, 2);
});

test('names: cities and capitals inside the tile, one label a name, the largest first', () => {
    const place = (name, kind, population, x, y) => ({ properties: { name, kind, population }, rings: [[x, y]] });
    const tile = { place_labels: { extent: E, features: [
        place('Toronto', 'city', 2_900_000, 100, 100), place('Ottawa', 'capital', 1_000_000, 200, 200), place('Guelph', 'town', 140_000, 300, 300),
        place('Hamilton', 'city', 570_000, 400, 400), place('Outside', 'city', 9_000_000, -50, 100),
        { properties: { name: 'Montréal', name_en: 'Montreal', kind: 'city', population: 1_700_000 }, rings: [[500, 500]] },
        { properties: { kind: 'city', population: 5 }, rings: [[600, 600]] },
    ] } };
    const { places } = tileFeatures(tile, mapDetail('medium'));
    assert.deepEqual(places.map((p) => p.name).sort(), ['Guelph', 'Hamilton', 'Montreal', 'Ottawa', 'Toronto']);
    // the same place comes from every tile near it: one label
    const twice = [...places, ...places];
    assert.deepEqual(mapNames(twice, 22).map((p) => p.name), ['Toronto', 'Montreal', 'Ottawa', 'Hamilton']);
    assert.deepEqual(mapNames(twice, 2).map((p) => p.name), ['Toronto', 'Montreal']);
    assert.deepEqual(mapNames(twice, 0), []);
});

test('layers of one tile can differ in extent: what comes out is in one unit', () => {
    // (real tiles: the sea at 4096, names at another extent; the first layer's extent used for all dropped most names)
    const tile = {
        ocean: { extent: 4096, features: [{ properties: {}, rings: [square(1000, 1000, 2000)] }] },
        boundaries: { extent: 1024, features: [{ properties: { admin_level: 2 }, rings: [[0, 0, 512, 512]] }] },
        place_labels: { extent: 16384, features: [{ properties: { name: 'Toronto', kind: 'city', population: 5 }, rings: [[8192, 12288]] }] }
    };
    const out = tileFeatures(tile, mapDetail({ thin: 0 }));
    assert.equal(out.extent, MAP_EXTENT);
    assert.deepEqual(out.lines.country, [0, 0, 2048, 2048]);
    assert.deepEqual([out.places[0].x, out.places[0].y], [2048, 3072]);
    assert.deepEqual(out.water[0].outer.slice(0, 4), [1000, 1000, 3000, 1000]);
});

test('an empty tile, and one with no layer the map reads, draw nothing', () => {
    for (const tile of [{}, null, { buildings: { extent: E, features: [{ properties: {}, rings: [square(0, 0, 100)] }] } }]) {
        const out = tileFeatures(/** @type {any} */ (tile), mapDetail('high'));
        assert.equal(out.water.length + out.places.length + Object.values(out.lines).reduce((n, l) => n + l.length, 0), 0);
    }
});

test('decoding: a vector tile\'s bytes become the plain shape, for the layers the map reads', () => {
    const bytes = encodeTile({
        ocean: { features: [{ type: 3, properties: {}, rings: [[0, 0, 2000, 0, 2000, 2000, 0, 2000]] }] },
        boundaries: { features: [{ type: 2, properties: { admin_level: 2, maritime: false }, rings: [[10, 10, 500, 600, 900, -20]] }] },
        place_labels: { features: [{ type: 1, properties: { name: 'Toronto', kind: 'city', population: 2900000 }, rings: [[1200, 1300]] }] },
        buildings: { features: [{ type: 3, properties: {}, rings: [[0, 0, 5, 0, 5, 5]] }] }
    });
    const tile = decodeTile(bytes);
    assert.deepEqual(Object.keys(tile).sort(), ['boundaries', 'ocean', 'place_labels']);
    assert.ok(MAP_LAYERS.includes('water_polygons'));
    assert.equal(tile.ocean.extent, 4096);
    // the polygon comes back closed
    assert.deepEqual(tile.ocean.features[0].rings, [[0, 0, 2000, 0, 2000, 2000, 0, 2000, 0, 0]]);
    const plain = (/** @type {any} */ f) => ({ properties: { ...f.properties }, rings: f.rings });
    assert.deepEqual(plain(tile.boundaries.features[0]), { properties: { admin_level: 2, maritime: false }, rings: [[10, 10, 500, 600, 900, -20]] });
    assert.deepEqual(plain(tile.place_labels.features[0]), { properties: { name: 'Toronto', kind: 'city', population: 2900000 }, rings: [[1200, 1300]] });
    // ...and goes straight into the detail rules (an ArrayBuffer too)
    const drawn = tileFeatures(decodeTile(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)), mapDetail('medium'));
    assert.deepEqual([drawn.water.length, drawn.lines.country.length / 4, drawn.places[0].name], [1, 2, 'Toronto']);
});

test('a sea cut at the tile\'s edge draws no line along the edge, however far lines are thinned', () => {
    // the sea fills the tile's east half; its ring comes to the edge two units from each corner,
    // as real tiles do, so thinning must not move the corner off the edge
    const E = 2048;
    const ring = [1000, 0, 2046, 0, 2048, 0, 2048, 2, 2048, 2046, 2048, 2048, 2046, 2048, 1000, 2048, 900, 1024, 1000, 0];
    assert.deepEqual(thinLine(ring, 50, E).slice(2, 12), [2046, 0, 2048, 0, 2048, 2, 2048, 2046, 2048, 2048]);
    const tile = { ocean: { extent: E, features: [{ properties: {}, rings: [ring] }] } };
    const drawn = tileFeatures(tile, mapDetail({ level: 'low', thin: 0.05, water: 0 }));
    const coast = drawn.lines.coast;
    assert.ok(coast.length >= 8);
    for (let i = 0; i < coast.length; i += 4) {
        const onEdge = (a, b) => (a <= 0 && b <= 0) || (a >= MAP_EXTENT && b >= MAP_EXTENT);
        assert.ok(!onEdge(coast[i], coast[i + 2]) && !onEdge(coast[i + 1], coast[i + 3]), `a piece along the edge: ${coast.slice(i, i + 4)}`);
        // and none that runs most of the tile: the coast here is the two short western sides
        assert.ok(Math.hypot(coast[i + 2] - coast[i], coast[i + 3] - coast[i + 1]) < MAP_EXTENT * 0.6);
    }
    // the fill still reaches the tile's corners, so it meets the next tile's
    assert.ok(drawn.water[0].outer.includes(MAP_EXTENT));
});
