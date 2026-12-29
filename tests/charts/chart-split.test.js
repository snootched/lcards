/**
 * Split and join (config `split`, 2026.12): a chart that splits into a cell
 * per series in the same space and joins back. Both states give every series
 * its own grid, so a toggle animates each line from one place to the other.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.document ??= /** @type {any} */ ({ documentElement: {} });
globalThis.getComputedStyle ??= /** @type {any} */ (() => ({ getPropertyValue: () => '' }));
const { buildChartOptions, cursorUpdate } = await import('../../src/charts/chart-options-builder.js');
const { splitAllowed, splitColumns, niceRange } = await import('../../src/charts/echarts/split.js');
const { splitCells } = await import('../../src/charts/chart-types.js');

const H = 3_600_000;
const names = ['Bridge', 'Engineering', 'Cargo', 'Sickbay'];
const series = names.map((name) => ({ name }));
const points = names.map((_, k) => [{ t: 0, v: 20 + k }, { t: H, v: 22 + k * 2 }, { t: 2 * H, v: 21 + k }]);
const build = (extra = {}, args = {}) => buildChartOptions({
    config: { chart_type: 'line', split: {}, ...extra }, style: args.style ?? {}, series: args.series ?? series, points: args.points ?? points,
    size: args.size ?? [800, 400], span: { start: 0, end: 2 * H }, split: args.split
});
const data = (o) => o.series.filter((s) => /^s\d+$/.test(s.id));

test('splitAllowed: with split, a line, area, column or scatter chart, two series or more, one y axis', () => {
    assert.equal(splitAllowed({ chart_type: 'line', split: {} }, 2), true);
    assert.equal(splitAllowed({ chart_type: 'column', split: { start: true } }, 3), true);
    assert.equal(splitAllowed({ chart_type: 'line' }, 3), false);
    assert.equal(splitAllowed({ chart_type: 'line', split: {} }, 1), false);
    assert.equal(splitAllowed({ chart_type: 'bar', split: {} }, 3), false);
    assert.equal(splitAllowed({ chart_type: 'pie', split: {} }, 3), false);
    assert.equal(splitAllowed({ chart_type: 'line', split: {}, yaxis: [{}, { opposite: true }] }, 3), false);
});

test('splitColumns: columns at most, no more than the series, fewer on a narrow card', () => {
    assert.equal(splitColumns(6, 900, 3), 3);
    assert.equal(splitColumns(2, 900, 3), 2);
    assert.equal(splitColumns(6, 420, 3), 2);
    assert.equal(splitColumns(6, 200, 3), 1);
    assert.equal(splitColumns(6, 2000, undefined), 3);
});

test('niceRange: round ends; from 0 for bars', () => {
    assert.deepEqual(niceRange([20.3, 27.8], false), { min: 20, max: 28, step: 2 });
    assert.deepEqual(niceRange([3, 47], true), { min: 0, max: 50, step: 10 });
    assert.equal(niceRange([], false), null);
});

test('joined: a grid per series on one box, one shared y range, axes drawn once, no titles', () => {
    const o = build();
    assert.equal(o.grid.length, 4);
    assert.equal(o.xAxis.length, 4);
    assert.deepEqual(new Set(o.grid.map((g) => JSON.stringify(g))).size, 1);
    assert.deepEqual(data(o).map((s) => [s.xAxisIndex, s.yAxisIndex]), [[0, 0], [1, 1], [2, 2], [3, 3]]);
    const ranges = new Set(o.yAxis.map((y) => `${y.min}-${y.max}`));
    assert.equal(ranges.size, 1);
    assert.equal(o.yAxis[0].axisLabel.color !== 'transparent', true);
    assert.equal(o.yAxis[1].axisLabel.color, 'transparent');
    const titles = o.graphic.filter((g) => String(g.id).startsWith('lcards-split-title'));
    assert.ok(titles.every((t) => t.invisible && t.style.text === ''));
    assert.equal(o.legend.show, true);
    // set for both states (the card merges options, which keeps anything left out)
    assert.ok(o.grid.every((g) => g.width === null && g.height === null));
    assert.ok(o.yAxis.every((y) => typeof y.interval === 'number'));
});

test('split: cells across and down, titles in the series colours, x labels on the bottom row, no legend', () => {
    const o = build({}, { split: true });
    const g = o.grid;
    assert.equal(g.length, 4);
    // 3 columns at 800 px: Bridge, Engineering, Cargo on the first row, Sickbay under Bridge
    assert.ok(g[1].left > g[0].left && g[2].left > g[1].left);
    assert.equal(g[3].left, g[0].left);
    assert.ok(g[3].top > g[0].top);
    const titles = o.graphic.filter((g) => String(g.id).startsWith('lcards-split-title'));
    assert.deepEqual(titles.map((t) => t.style.text), names);
    assert.equal(titles[1].style.fill, data(o)[1].color);
    assert.ok(titles.every((t) => !t.invisible));
    // two intervals a cell, from the bottom to the top
    assert.ok(o.yAxis.every((y) => y.max - y.min === 2 * y.interval));
    // a cell with nothing below it shows its x labels
    assert.deepEqual(o.xAxis.map((x) => x.axisLabel.show), [false, true, true, true]);
    assert.deepEqual(o.yAxis.map((y) => y.axisLabel.show), [true, false, false, true]);
    assert.equal(o.legend.show, false);
    // one scale for every cell by default; their own with same_scale: false
    assert.equal(new Set(o.yAxis.map((y) => `${y.min}-${y.max}`)).size, 1);
    const own = build({ split: { same_scale: false } }, { split: true });
    assert.ok(new Set(own.yAxis.map((y) => `${y.min}-${y.max}`)).size > 1);
});

test('split: start says how it opens; the card\'s toggle wins', () => {
    const text = (o) => o.graphic.filter((g) => String(g.id).startsWith('lcards-split-title')).map((t) => t.style.text);
    assert.ok(text(build({ split: { start: true } })).includes('Bridge'));
    assert.ok(text(build({ split: { start: true } }, { split: false })).every((t) => t === ''));
});

test('split: one zoom over every cell, the hover time on every cell, no stacks, marks in every cell', () => {
    const o = build({}, { split: true, series: series.map((s) => ({ ...s, stack: 'x' })), style: { thresholds: [{ value: 22 }] } });
    const zoom = o.dataZoom.find((z) => z.id === 'lcards-zoom');
    assert.deepEqual(zoom.xAxisIndex, [0, 1, 2, 3]);
    assert.deepEqual(o.axisPointer.link, [{ xAxisIndex: 'all' }]);
    assert.ok(data(o).every((s) => s.stack === undefined));
    const marks = o.series.filter((s) => String(s.id).startsWith('lcards-marks'));
    assert.equal(marks.length, 4);
    assert.deepEqual(marks.map((m) => m.xAxisIndex ?? 0), [0, 1, 2, 3]);
});

test('without split, or where it can\'t split, the chart is unchanged', () => {
    const plain = buildChartOptions({ config: { chart_type: 'line' }, style: {}, series, points, size: [800, 400], span: { start: 0, end: 2 * H } });
    assert.ok(!Array.isArray(plain.grid));
    const one = build({}, { series: [series[0]], points: [points[0]], split: true });
    assert.ok(!Array.isArray(one.grid));
});

test('split by source: a record and its forecast share a small chart; in a sync_group the plots keep their edge, with the cursor and one range', () => {
    const heading = { name: 'TEMPERATURE · 2 SOURCES', what: 'TEMPERATURE' };
    const of = (/** @type {string} */ name, /** @type {any} */ more = {}) => ({ name, entity: 'weather.place_home', place: 'home', placeSource: name, attribute: 'temperature', heading, ...more });
    const list = [of('A', { color: '#111111' }), of('B'), of('A', { forecast: {}, color: '#222222' }), of('B', { forecast: {} })];
    assert.deepEqual(splitCells(list), [0, 1, 0, 1]);
    // (two series of one name that are different things stay apart, as do series with no name)
    assert.deepEqual(splitCells([{ name: 'X', entity: 'sensor.a' }, { name: 'X', entity: 'sensor.b' }, { entity: 'sensor.a' }, { entity: 'sensor.a' }]), [0, 1, 2, 3]);
    const four = [points[0], points[1], points[2], points[3]];
    const o = build({ split: { columns: 1 }, sync_group: 'g', cursor: { offset: 0 } }, { split: true, series: list, points: four, style: { yaxis: { labels: { show: false, width: 18 }, show_range: true }, xaxis: { labels: { show: false } }, legend: { show: true, position: 'top', show_icon: false } } });
    assert.equal(o.grid.length, 2);
    assert.deepEqual(data(o).map((s) => s.xAxisIndex), [0, 1, 0, 1]);
    assert.deepEqual(o.grid.map((g) => g.left), [26, 26]);
    const titles = o.graphic.filter((g) => String(g.id).startsWith('lcards-split-title'));
    assert.deepEqual(titles.map((t) => t.style.text), ['TEMPERATURE · A', 'TEMPERATURE · B']);
    assert.deepEqual(o.series.filter((s) => String(s.id).startsWith('lcards-cursor')).map((s) => [s.id, s.xAxisIndex ?? 0]), [['lcards-cursor', 0], ['lcards-cursor-1', 1]]);
    assert.ok(o.lcardsNotes.range && !o.lcardsNotes.noData);
    assert.deepEqual(cursorUpdate({ config: { chart_type: 'line', cursor: { offset: 0 } }, hass: null, cells: 2 }).series.map((s) => s.id), ['lcards-cursor', 'lcards-cursor-1']);
});
