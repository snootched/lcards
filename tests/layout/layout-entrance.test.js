/**
 * The layout entrance (touch plan phase 6): the order the grid cells come on in,
 * the config defaults, and the schema's names matching the code's.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orderEntranceGroups, entranceConfig, ENTRANCE_PRESETS, ENTRANCE_ORDERS, ENTRANCE_DEFAULTS } from '../../src/views/layout-entrance.js';
import { entranceSchema } from '../../src/cards/schemas/layout-card-schema.js';

/** A 3 x 2 grid of 100 x 50 cells: a b c / d e f */
const cell = (key, col, row, extra = {}) => ({ key, rect: { x: col * 110, y: row * 60, width: 100, height: 50 }, ...extra });
const grid = () => [cell('e', 1, 1), cell('a', 0, 0), cell('f', 2, 1), cell('c', 2, 0), cell('d', 0, 1), cell('b', 1, 0)];

test('reading order: rows top to bottom, each left to right', () => {
    assert.deepEqual(orderEntranceGroups(grid(), { order: 'reading' }), ['a', 'b', 'c', 'd', 'e', 'f']);
});

test('reading order: cells a few px apart vertically share a row', () => {
    const g = [cell('b', 1, 0), cell('a', 0, 0)];
    g[0].rect.y += 3;
    assert.deepEqual(orderEntranceGroups(g, { order: 'reading' }), ['a', 'b']);
});

test('columns order: columns left to right, each top to bottom', () => {
    assert.deepEqual(orderEntranceGroups(grid(), { order: 'columns' }), ['a', 'd', 'b', 'e', 'c', 'f']);
});

test('outward: nearest the centre first, or nearest a named group', () => {
    const container = { x: 0, y: 0, width: 320, height: 110 };
    const out = orderEntranceGroups(grid(), { order: 'outward' }, { container });
    assert.deepEqual(out.slice(0, 2).sort(), ['b', 'e'], 'the middle column first');
    const fromA = orderEntranceGroups(grid(), { order: 'outward', from: 'a' }, { container });
    assert.equal(fromA[0], 'a');
    assert.equal(fromA.at(-1), 'f');
});

test('random: a shuffle of every group (seeded here)', () => {
    let seed = 1;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const out = orderEntranceGroups(grid(), { order: 'random' }, { rng });
    assert.deepEqual([...out].sort(), ['a', 'b', 'c', 'd', 'e', 'f']);
});

test('explicit order goes first (lowest number first); skip is left out', () => {
    const g = grid().map((c) => (c.key === 'f' ? { ...c, order: 1 } : c.key === 'c' ? { ...c, order: 2 } : c.key === 'a' ? { ...c, skip: true } : c));
    assert.deepEqual(orderEntranceGroups(g, { order: 'reading' }), ['f', 'c', 'b', 'd', 'e']);
});

test('config: none, off, or defaults filled in; params go over the preset defaults', () => {
    assert.equal(entranceConfig({}), null);
    assert.equal(entranceConfig({ entrance: { enabled: false } }), null);
    const cfg = entranceConfig({ entrance: {} });
    assert.deepEqual({ preset: cfg?.preset, order: cfg?.order, step: cfg?.step, when: cfg?.when }, ENTRANCE_DEFAULTS);
    assert.deepEqual(cfg?.params, ENTRANCE_PRESETS.fade.params, 'fade from hidden to shown');
    const crt = entranceConfig({ entrance: { preset: 'crt', params: { duration: 800 }, step: 5000, order: 'nope' } });
    assert.equal(crt?.params.duration, 800);
    assert.equal(crt?.params.mode, 'power_on');
    assert.equal(crt?.step, 2000, 'step clamped');
    assert.equal(crt?.order, 'reading', 'unknown order: the default');
});

test('every entrance preset starts hidden and ends shown, once', () => {
    for (const [name, { params }] of Object.entries(ENTRANCE_PRESETS)) {
        assert.notEqual(params.loop, true, `${name} loops`);
    }
    assert.deepEqual([ENTRANCE_PRESETS.fade.params.from, ENTRANCE_PRESETS.fade.params.to], [0, 1]);
    // power-fluctuation animates [max_opacity, min_opacity]: from 0 to 1 here
    assert.deepEqual([ENTRANCE_PRESETS['power-fluctuation'].params.max_opacity, ENTRANCE_PRESETS['power-fluctuation'].params.min_opacity], [0, 1]);
});

test('schema names match the code', () => {
    assert.deepEqual(entranceSchema.properties.preset.enum, Object.keys(ENTRANCE_PRESETS));
    assert.deepEqual(entranceSchema.properties.order.enum, [...ENTRANCE_ORDERS]);
    assert.equal(entranceSchema.properties.step.default, ENTRANCE_DEFAULTS.step);
});
