/**
 * The street map's style document (src/core/astrometrics/map/street/street-style.js):
 * what MapLibre is told to draw, in the colours given, and the view that puts a square of
 * the map on its canvas.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { streetStyle, streetView, streetPlaces, ROAD_CLASSES, STREET_MAX_ZOOM } from '../../src/core/astrometrics/map/street/street-style.js';
import { lonLatToWorld } from '../../src/core/astrometrics/map/tile-math.js';

const colors = { ground: '#000', water: '#012', shore: '#9cf', rivers: '#9cf', borders: '#f90', states: '#c9c', roads: '#fc9', names: '#fff' };
const tiles = 'http://ha.local/api/map_tiles/vector/{z}/{x}/{y}.mvt';

test('the style: one source on Home Assistant, no glyph address, every text in the font given', () => {
    const style = streetStyle({ tiles, colors, font: 'Antonio' });
    assert.equal(style.version, 8);
    assert.deepEqual(Object.values(style.sources).map((s) => s.tiles), [[tiles]]);
    assert.equal(Object.values(style.sources)[0].maxzoom, STREET_MAX_ZOOM);
    // no glyphs and no sprite: nothing is fetched but the tiles
    assert.equal(style.glyphs, undefined);
    assert.equal(style.sprite, undefined);
    assert.ok(!JSON.stringify(style).includes('https://'));
    const symbols = style.layers.filter((l) => l.type === 'symbol');
    // street names only: the names of places are the card's own labels (streetPlaces)
    assert.deepEqual(symbols.map((l) => l.id), ['street-names']);
    for (const l of symbols) {
        assert.deepEqual(l.layout['text-font'], ['Antonio']);
        assert.equal(l.layout['text-transform'], 'uppercase');
        assert.equal(l.paint['text-color'], colors.names);
    }
    assert.equal(style.layers[0].type, 'background');
    assert.equal(style.layers[0].paint['background-color'], colors.ground);
    // ids are unique, and every layer but the ground reads a Shortbread layer of the one source
    const ids = style.layers.map((l) => l.id);
    assert.equal(new Set(ids).size, ids.length);
    const known = ['ocean', 'water_polygons', 'water_lines', 'buildings', 'streets', 'boundaries', 'street_labels', 'place_labels'];
    for (const l of style.layers.slice(1)) assert.ok(known.includes(l['source-layer']), `${l.id} reads ${l['source-layer']}`);
});

test('the style: roads by class, a motorway over the street it crosses, borders without the sea\'s', () => {
    const style = streetStyle({ tiles, colors });
    const roads = style.layers.filter((l) => l.id.startsWith('road-')).map((l) => l.id.slice(5));
    assert.deepEqual(roads, [...ROAD_CLASSES].map((r) => r.id).reverse());
    assert.equal(roads[roads.length - 1], 'motorway');
    const kinds = ROAD_CLASSES.flatMap((r) => r.kinds);
    assert.equal(new Set(kinds).size, kinds.length);
    for (const l of style.layers.filter((x) => x.id.startsWith('road-'))) assert.equal(l.paint['line-color'], colors.roads);
    for (const id of ['borders', 'states']) assert.ok(JSON.stringify(style.layers.find((l) => l.id === id).filter).includes('maritime'));
    assert.equal(style.layers.find((l) => l.id === 'borders').paint['line-color'], colors.borders);
});

test('the style: a part set false is left out', () => {
    const ids = (show) => streetStyle({ tiles, colors, show }).layers.map((l) => l.id);
    assert.ok(!ids({ roads: false }).some((id) => id.startsWith('road-') || id === 'buildings' || id === 'rail' || id === 'street-names'));
    assert.ok(!ids({ names: false }).some((id) => id.startsWith('names-') || id === 'street-names'));
    assert.ok(!ids({ water: false }).some((id) => id === 'sea' || id === 'lakes'));
    assert.ok(!ids({ rivers: false }).includes('rivers'));
    assert.ok(!ids({ borders: false }).includes('borders'));
    assert.ok(ids({ borders: false }).includes('states'));
    assert.deepEqual(ids({ water: false, rivers: false, roads: false, borders: false, states: false, names: false }), ['ground']);
});

test('the view: a square of the map on the canvas', () => {
    const [cx, cy] = lonLatToWorld(-79.38, 43.65);
    // a square one zoom 10 tile wide on a 1024 pixel canvas: MapLibre's tiles are 512 pixels, so zoom 11
    const v = streetView(cx, cy, 1 / 2 ** 10, 1024);
    assert.ok(Math.abs(v.lon + 79.38) < 1e-9);
    assert.ok(Math.abs(v.lat - 43.65) < 1e-9);
    assert.ok(Math.abs(v.zoom - 11) < 1e-9);
    // half the ground: one zoom closer
    assert.ok(Math.abs(streetView(cx, cy, 1 / 2 ** 11, 1024).zoom - 12) < 1e-9);
    assert.ok(Math.abs(streetView(0.5, 0.5, 1, 512).zoom) < 1e-9);
});

test('the style: several fonts are a list, the first the page has is used', () => {
    const style = streetStyle({ tiles, colors, font: ['Tungsten', 'Antonio'] });
    for (const l of style.layers.filter((x) => x.type === 'symbol')) assert.deepEqual(l.layout['text-font'], ['Tungsten', 'Antonio']);
});

test('the places a street map names: by kind as the view closes in, cities first, one label a name', () => {
    const places = [
        { name: 'Smallville', kind: 'village', population: 900 },
        { name: 'Toronto', kind: 'city', population: 2_800_000 },
        { name: 'Downtown', kind: 'suburb', population: 0 },
        { name: 'Oakville', kind: 'town', population: 210_000 },
        { name: 'Toronto', kind: 'city', population: 2_800_000 },
        { name: 'Milton', kind: 'town', population: 130_000 },
        { name: 'A farm', kind: 'farm', population: 0 }
    ];
    const names = (zoom, count) => streetPlaces(places, zoom, count).map((p) => p.name);
    assert.deepEqual(names(5), ['Toronto']);
    assert.deepEqual(names(8), ['Toronto', 'Oakville', 'Milton']);
    assert.deepEqual(names(10.5), ['Toronto', 'Oakville', 'Milton', 'Smallville']);
    assert.deepEqual(names(13), ['Toronto', 'Oakville', 'Milton', 'Smallville', 'Downtown']);
    assert.deepEqual(names(13, 2), ['Toronto', 'Oakville']);
    assert.deepEqual(streetPlaces(places, 13).map((p) => p.rank), [0, 1, 1, 2, 3]);
    // smaller districts come in closer still; what shows depends on the zoom, not on how many there are
    const districts = [{ name: 'Q', kind: 'quarter', population: 0 }, { name: 'N', kind: 'neighbourhood', population: 0 }, ...Array.from({ length: 40 }, (_v, i) => ({ name: `S${i}`, kind: 'suburb', population: 0 }))];
    assert.equal(streetPlaces(districts, 12).length, 40);
    assert.equal(streetPlaces(districts, 13.5).length, 41);
    assert.equal(streetPlaces(districts, 15).length, 42);
});
