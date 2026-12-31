/**
 * Layout areas that open and close (src/views/layout-area-visible.js): which areas a
 * layout can close, which are closed for given console values and entity states, and
 * how an area's cards hold still while its track moves.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { areaVisibleSpecs, closedAreas, areaWipe } from '../../src/views/layout-area-visible.js';

const layout = {
    areas: {
        layers: { visible: { when: { key: 'drawer.layers', state: 'on' } } },
        alert: { visible: { when: { key: 'drawer.alert', state: 'on', default: true } } },
        deck: { visible: { when: { key: 'view.level', above: 0.5, console: 'other' } } },
        door: { visible: { when: { entity: 'binary_sensor.door', state: 'on' } } },
        gone: { visible: false },
        map: { background: '#000' },
        shown: { visible: true },
    },
};

test('the areas that can close, each with the console its key belongs to', () => {
    const specs = areaVisibleSpecs(layout, 'weather');
    assert.deepEqual(specs.map((s) => [s.area, s.off, s.console]), [
        ['layers', false, 'weather'], ['alert', false, 'weather'], ['deck', false, 'other'], ['door', false, null], ['gone', true, null],
    ]);
    // no console named anywhere: the key has nothing to read
    assert.equal(areaVisibleSpecs(layout, undefined)[0].console, null);
    assert.deepEqual(areaVisibleSpecs({}, 'weather'), []);
    assert.deepEqual(areaVisibleSpecs(null, 'weather'), []);
});

test('closed areas: a key with no value is off unless it has a default; an entity that is missing leaves the area open', () => {
    const specs = areaVisibleSpecs(layout, 'weather');
    const closed = (values, states = {}) => [...closedAreas(specs, { keyValue: (id, key) => values[`${id}/${key}`], stateOf: (id) => states[id] })].sort();
    assert.deepEqual(closed({}), ['deck', 'gone', 'layers']);
    assert.deepEqual(closed({ 'weather/drawer.layers': true, 'weather/drawer.alert': false, 'other/view.level': 1 }), ['alert', 'gone']);
    // the deck's key is read on its own console, not the layout's
    assert.deepEqual(closed({ 'weather/view.level': 2 }), ['deck', 'gone', 'layers']);
    assert.deepEqual(closed({}, { 'binary_sensor.door': { state: 'off', attributes: {} } }), ['deck', 'door', 'gone', 'layers']);
    assert.deepEqual(closed({}, { 'binary_sensor.door': { state: 'on', attributes: {} } }), ['deck', 'gone', 'layers']);
});

test('a wipe: the track that moves, the edge the cards stay on and the open size', () => {
    const areas = [['title', 'title', 'title'], ['layers', 'map', 'alert'], ['deck', 'deck', 'deck']];
    const open = { rows: ['60px', 'minmax(0, 1fr)', '200px'], columns: ['240px', 'minmax(0, 1fr)', '300px'] };
    const shut = (rows, columns) => ({ rows: open.rows.map((t, i) => (rows.includes(i) ? '0px' : t)), columns: open.columns.map((t, i) => (columns.includes(i) ? '0px' : t)) });
    // the first column: the cards stay on the grid's left edge
    assert.deepEqual(areaWipe('layers', areas, open, shut([], [0])), { axis: 'x', anchor: 'start', opening: false, index: 0 });
    assert.deepEqual(areaWipe('layers', areas, shut([], [0]), open), { axis: 'x', anchor: 'start', opening: true, index: 0 });
    // the last column and the last row: on the right and bottom edges
    assert.deepEqual(areaWipe('alert', areas, shut([], [2]), open), { axis: 'x', anchor: 'end', opening: true, index: 2 });
    assert.deepEqual(areaWipe('deck', areas, open, shut([2], [])), { axis: 'y', anchor: 'end', opening: false, index: 2 });
    // a track in any unit: the size is measured, not read from the track
    assert.deepEqual(areaWipe('map', areas, shut([], [1]), open), { axis: 'x', anchor: 'start', opening: true, index: 1 });
    // nothing of the area's own moves, an area that spans the moving tracks, an unknown area
    assert.equal(areaWipe('layers', areas, open, shut([], [2])), null);
    assert.equal(areaWipe('title', areas, open, shut([], [0])), null);
    assert.equal(areaWipe('nope', areas, open, shut([], [0])), null);
    // another arrangement (a media query changed the track count): no wipe
    assert.equal(areaWipe('layers', areas, { rows: open.rows, columns: ['1fr'] }, shut([], [0])), null);
});

test('a wipe of an area alone in its row and its column: along the axis with more tracks, held across too', () => {
    // a list that drops down: every row closes, so its one column closes with them
    const list = [['a'], ['b'], ['c']];
    const open = { rows: ['50px', '50px', '50px'], columns: ['minmax(0, 1fr)'] };
    const shut = { rows: ['0px', '0px', '0px'], columns: ['0px'] };
    assert.deepEqual(areaWipe('a', list, shut, open), { axis: 'y', anchor: 'start', opening: true, index: 0, cross: 0 });
    assert.deepEqual(areaWipe('b', list, shut, open), { axis: 'y', anchor: 'start', opening: true, index: 1, cross: 0 });
    assert.deepEqual(areaWipe('c', list, open, shut), { axis: 'y', anchor: 'end', opening: false, index: 2, cross: 0 });
    // a strip of columns closes along x
    const strip = [['a', 'b', 'c']];
    const wide = { rows: ['1fr'], columns: ['80px', '80px', '80px'] };
    const none = { rows: ['0px'], columns: ['0px', '0px', '0px'] };
    assert.deepEqual(areaWipe('b', strip, none, wide), { axis: 'x', anchor: 'start', opening: true, index: 1, cross: 0 });
    // one cell: down
    assert.deepEqual(areaWipe('a', [['a']], { rows: ['0px'], columns: ['0px'] }, { rows: ['1fr'], columns: ['1fr'] }), { axis: 'y', anchor: 'start', opening: true, index: 0, cross: 0 });
    // a row that opens while its column closes is no wipe
    assert.equal(areaWipe('a', [['a']], { rows: ['0px'], columns: ['1fr'] }, { rows: ['1fr'], columns: ['0px'] }), null);
});

test('when with a list: the area is open while every condition holds, and follows each key and entity', () => {
    const both = { areas: { card: { visible: { when: [{ key: 'place', state: 'toronto' }, { key: 'drawer.place', state: false, default: true }, { entity: 'binary_sensor.door', state: 'on' }] } } } };
    const specs = areaVisibleSpecs(both, 'wx');
    // one entry for each condition, so every key and entity is followed
    assert.deepEqual(specs.map((s) => [s.area, s.when.key ?? s.when.entity, s.console]), [['card', 'place', 'wx'], ['card', 'drawer.place', 'wx'], ['card', 'binary_sensor.door', null]]);
    const closed = (/** @type {Record<string, any>} */ keys, /** @type {string} */ door = 'on') => closedAreas(specs, { keyValue: (_c, key) => keys[key], stateOf: () => ({ state: door }) }).has('card');
    assert.equal(closed({ place: 'toronto', 'drawer.place': false }), false);
    assert.equal(closed({ place: 'toronto', 'drawer.place': true }), true);
    assert.equal(closed({ place: 'halifax', 'drawer.place': false }), true);
    assert.equal(closed({ place: 'toronto', 'drawer.place': false }, 'off'), true);
    // a key with no value: its default, else closed
    assert.equal(closed({ place: 'toronto' }), false);
    assert.equal(closed({}), true);
});
