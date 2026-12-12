/**
 * The layout entrance (touch plan phase 6): the order the grid cells come on in,
 * the config defaults, and the schema's names matching the code's.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orderEntranceGroups, entranceConfig, ENTRANCE_PRESETS, ENTRANCE_ORDERS, ENTRANCE_DEFAULTS } from '../../src/views/layout-entrance.js';
import { areaEntranceList, withAreaOrder, withAreaEntrance, entranceList, withEntranceOrder, withCardEntrance, cardLabel } from '../../src/views/layout-entrance-areas.js';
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

// ---- The editors' area order list (layout-entrance-areas.js) ----

const AREA_GRID = [
    ['header', 'header', 'header'],
    ['left', 'centre', 'right'],
    ['footer', 'footer', 'footer'],
];

test('area list: automatic reading order from the grid template', () => {
    assert.deepEqual(areaEntranceList(AREA_GRID, undefined, null).map((a) => a.name),
        ['header', 'left', 'centre', 'right', 'footer']);
    assert.deepEqual(areaEntranceList(AREA_GRID, undefined, { order: 'columns' }).map((a) => a.name),
        ['header', 'left', 'footer', 'centre', 'right']);
    assert.equal(areaEntranceList(AREA_GRID, undefined, { order: 'outward' })[0].name, 'centre');
    // random has no fixed order to show: the list reads it in reading order
    assert.equal(areaEntranceList(AREA_GRID, undefined, { order: 'random' })[0].name, 'header');
});

test('area list: explicit orders first, skipped areas last', () => {
    const areas = { footer: { entrance: { order: 1 } }, header: { background: 'red', entrance: { skip: true } } };
    const list = areaEntranceList(AREA_GRID, areas, null);
    assert.deepEqual(list.map((a) => a.name), ['footer', 'left', 'centre', 'right', 'header']);
    assert.deepEqual(list[0], { name: 'footer', order: 1, skip: false });
    assert.equal(list[4].skip, true);
});

test('withAreaOrder numbers every playing area, keeps other settings, and clears back to automatic', () => {
    const areas = { header: { background: 'red', entrance: { skip: true } } };
    const ordered = withAreaOrder(areas, ['right', 'left', 'centre', 'footer']);
    assert.deepEqual(ordered, {
        header: { background: 'red', entrance: { skip: true } },
        right: { entrance: { order: 1 } },
        left: { entrance: { order: 2 } },
        centre: { entrance: { order: 3 } },
        footer: { entrance: { order: 4 } },
    });
    assert.deepEqual(areaEntranceList(AREA_GRID, ordered, null).map((a) => a.name),
        ['right', 'left', 'centre', 'footer', 'header']);
    // automatic: the orders go, the empty entries with them
    assert.deepEqual(withAreaOrder(ordered, null), { header: { background: 'red', entrance: { skip: true } } });
    assert.equal(withAreaOrder({ left: { entrance: { order: 1 } } }, null), undefined);
});

test('withAreaEntrance patches one area and drops what is left empty', () => {
    assert.deepEqual(withAreaEntrance(undefined, 'left', { skip: true }), { left: { entrance: { skip: true } } });
    assert.equal(withAreaEntrance({ left: { entrance: { skip: true } } }, 'left', { skip: undefined }), undefined);
    assert.deepEqual(withAreaEntrance({ left: { border: 'x', entrance: { order: 2 } } }, 'left', { skip: true, order: undefined }),
        { left: { border: 'x', entrance: { skip: true } } });
});

test('entrance list: cards outside an area are listed by where they sit, with a label', () => {
    const grid = [['head', 'head'], ['.', '.']];
    const cards = [
        { type: 'custom:lcards-button', view_layout: { 'grid-area': 'head' } },
        { type: 'tile', view_layout: { 'grid-column': '2', 'grid-row': '2' } },
        { type: 'custom:lcards-slider' },                                     // auto-placed
        { type: 'markdown', view_layout: { entrance: { skip: true } } },
    ];
    // measured by the editor: the auto-placed slider sits bottom left
    const rects = new Map([
        ['head', { x: 0, y: 0, width: 200, height: 50 }],
        ['#1', { x: 100, y: 60, width: 100, height: 50 }],
        ['#2', { x: 0, y: 60, width: 100, height: 50 }],
    ]);
    const list = entranceList({ grid, cards, rects });
    assert.deepEqual(list.map((it) => it.key), ['head', '#2', '#1', '#3']);
    assert.deepEqual(list[1], { key: '#2', kind: 'card', name: null, index: 2, label: 'slider 3', order: null, skip: false });
    assert.equal(list[3].skip, true);
    assert.equal(cardLabel({ type: 'tile' }, 0), 'tile 1');
    // without measurements: placed cards by their grid lines, auto-placed ones last
    assert.deepEqual(entranceList({ grid, cards }).map((it) => it.key), ['head', '#1', '#2', '#3']);
});

test('withEntranceOrder numbers areas and cards together and clears both', () => {
    const cards = [
        { type: 'tile', view_layout: { 'grid-area': 'a' } },
        { type: 'tile' },
        { type: 'tile', view_layout: { 'grid-column': 2 } },
    ];
    const next = withEntranceOrder({ areaSettings: { a: { background: 'red' } }, cards }, ['#2', 'a', '#1']);
    assert.deepEqual(next.areaSettings, { a: { background: 'red', entrance: { order: 2 } } });
    assert.deepEqual(next.cards[1], { type: 'tile', view_layout: { entrance: { order: 3 } } });
    assert.deepEqual(next.cards[2], { type: 'tile', view_layout: { 'grid-column': 2, entrance: { order: 1 } } });
    assert.equal(next.cards[0], cards[0], 'an area card is left as it is');
    const cleared = withEntranceOrder(next, null);
    assert.deepEqual(cleared.areaSettings, { a: { background: 'red' } });
    assert.deepEqual(cleared.cards, cards);
});

test('withCardEntrance patches one card and drops what is left empty', () => {
    const cards = [{ type: 'tile' }];
    assert.deepEqual(withCardEntrance(cards, 0, { skip: true }), [{ type: 'tile', view_layout: { entrance: { skip: true } } }]);
    assert.deepEqual(withCardEntrance([{ type: 'tile', view_layout: { entrance: { skip: true } } }], 0, { skip: undefined }), [{ type: 'tile' }]);
    assert.equal(withCardEntrance(cards, 5, { skip: true }), cards);
});
