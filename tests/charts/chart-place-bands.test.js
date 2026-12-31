/**
 * What the weather console's charts draw besides lines (2026.12): a place's nights, value bands,
 * blocks (an index), arrows (a direction) and the mark where another weather source carries on.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.document ??= /** @type {any} */ ({ documentElement: {} });
globalThis.getComputedStyle ??= /** @type {any} */ (() => ({ getPropertyValue: () => '' }));
const { buildChartOptions } = await import('../../src/charts/chart-options-builder.js');
const { blocksOf, arrowsOf, roundCeiling, ARROW_ROOM } = await import('../../src/charts/echarts/families/strips.js');
const { placeBands, nightBands, normalizeStateBands, compareSources, sourceEntityKeys } = await import('../../src/charts/chart-sources.js');
const { sunStates, sunElevation } = await import('../../src/core/places/place-sun.js');

const H = 3_600_000;
const at = (...v) => v.map((value, i) => ({ t: i * H, v: value }));
const build = (series, points, extra = {}) => buildChartOptions({
    config: { chart_type: 'line', ...extra.config }, style: extra.style ?? {}, series, points, size: [600, 200],
    span: { start: 0, end: 6 * H }, bands: extra.bands, bandPoints: extra.bandPoints, valueBands: extra.valueBands
});
const marks = (o) => o.series.find((s) => s.markArea);

test('sunrise and sunset: Ottawa on 29 December, to a few minutes', () => {
    const day = Date.UTC(2026, 11, 29, 5);
    const states = sunStates(45.42, -75.7, day, day + 24 * H);
    assert.deepEqual(states.map((s) => s.v), ['below_horizon', 'above_horizon', 'below_horizon', 'below_horizon']);
    // 07:42 and 16:28 in Ottawa (UTC-5)
    assert.ok(Math.abs(states[1].t - Date.UTC(2026, 11, 29, 12, 42)) < 4 * 60_000, new Date(states[1].t).toISOString());
    assert.ok(Math.abs(states[2].t - Date.UTC(2026, 11, 29, 21, 28)) < 4 * 60_000, new Date(states[2].t).toISOString());
});

test('sun: no rise in a polar night, high at noon on the equator, nothing without a position', () => {
    const day = Date.UTC(2026, 11, 29);
    assert.deepEqual([...new Set(sunStates(78, 15, day, day + 48 * H).map((s) => s.v))], ['below_horizon']);
    assert.ok(sunElevation(0, 0, Date.UTC(2026, 2, 20, 12)) > 85);
    assert.deepEqual(sunStates(NaN, 0, day, day + H), []);
    assert.deepEqual(sunStates(0, 0, day, day), []);
});

test('bands of a place: the key before the place, an unknown place left out, an entity band kept apart', () => {
    const list = [{ place_key: 'place', place: 'home' }, { place: 'gone' }, { entity: 'climate.hall' }];
    const known = (id) => ['home', 'toronto'].includes(id);
    assert.deepEqual(placeBands(list, () => 'toronto', known).map((b) => b.place), ['toronto']);
    assert.deepEqual(placeBands(list, () => undefined, known).map((b) => b.place), ['home']);
    assert.deepEqual(placeBands(undefined, () => null, known), []);
    assert.deepEqual(normalizeStateBands({ state_bands: list }).map((b) => b.entity), ['climate.hall']);
});

test('nights are shaded areas behind the series', () => {
    const { bands, points } = nightBands([{ place: 'home', opacity: 0.1 }], () => [{ t: 0, v: 'below_horizon' }, { t: 2 * H, v: 'above_horizon' }, { t: 5 * H, v: 'below_horizon' }, { t: 6 * H, v: 'below_horizon' }]);
    const o = build([{ name: 'A' }], [at(1, 2, 3)], { bands, bandPoints: points });
    const areas = marks(o).markArea.data;
    assert.equal(areas.length, 2);
    assert.deepEqual(areas.map(([a, b]) => b.xAxis - a.xAxis), [2 * H, H]);
});

test('value bands: shaded between two values with their label, and the axis reaches them', () => {
    const o = build([{ name: 'A' }], [at(20, 21, 22)], { valueBands: [{ min: 1, max: 6.04, label: 'NORMAL' }, { min: 5, max: 5 }, { min: undefined, max: 3 }] });
    const areas = marks(o).markArea.data;
    assert.equal(areas.length, 1);
    assert.equal(areas[0][0].yAxis, 1);
    assert.equal(areas[0][1].yAxis, 6.04);
    assert.equal(areas[0][0].label.formatter, 'NORMAL 1 TO 6');
    const axis = Array.isArray(o.yAxis) ? o.yAxis[0] : o.yAxis;
    assert.equal(typeof axis.min === 'function' ? axis.min({ min: 20, max: 22 }) <= 1 : axis.dataMin <= 1, true);
});

test('blocks: equal neighbours are one, a gap ends a block, the last one holds', () => {
    const text = (v) => String(v);
    assert.deepEqual(blocksOf(at(1, 1, 2, null, 3), text).map((b) => [b.start / H, b.end / H, b.value]), [[0, 2, 1], [2, 3, 2], [4, 5, 3]]);
    assert.deepEqual(blocksOf([], text), []);
    assert.deepEqual([0, 0.7, 1, 3, 7, 11, 42].map(roundCeiling), [1, 1, 1, 5, 10, 20, 50]);
});

test('arrows: on whole hours, wider apart when there is less room, pointing where the wind goes', () => {
    assert.deepEqual(arrowsOf(at(0, 90, 270), 30), [[0, 180], [H, 270], [2 * H, 90]]);
    assert.deepEqual(arrowsOf(at(0, 90, 270), 12).map(([t]) => t / H), [0, 2]);
    assert.deepEqual(arrowsOf([{ t: 0, v: 'NW' }], 30), []);
});

test('blocks and arrows take no part in the value axis, and arrows have no legend entry', () => {
    const o = build([{ name: 'Wind', unit: 'km/h' }, { name: 'DIRECTION', type: 'arrows', unit: '°' }], [at(10, 20, 15), at(300, 310, 320)], { style: { legend: { show: true }, xaxis: { labels: { show: false } } } });
    const arrows = o.series.find((s) => s.type === 'custom');
    assert.equal(arrows.data.length, 3);
    assert.ok(arrows.data.every((d) => Number.isNaN(d[arrows.encode.y])));
    assert.deepEqual((o.legend.data ?? []).map((d) => d.name ?? d), ['Wind']);
    const plain = build([{ name: 'Wind', unit: 'km/h' }], [at(10, 20, 15)], { style: { legend: { show: true }, xaxis: { labels: { show: false } } } });
    assert.equal(o.grid.bottom - plain.grid.bottom, ARROW_ROOM);
    const alone = build([{ name: 'UV', type: 'blocks' }], [at(1, 1, 3)]);
    const axis = Array.isArray(alone.yAxis) ? alone.yAxis[0] : alone.yAxis;
    assert.equal(axis.axisLabel.show, false);
    assert.equal(alone.series[0].data.length, 2);
});

test('marks source: a line where the next weather source carries on; near the right edge no name over the range', () => {
    const points = [[{ t: 0, v: 1, source: 'Toronto' }, { t: H, v: 2, source: 'Toronto' }, { t: 2 * H, v: 3, source: 'Home' }, { t: 5.5 * H, v: 3, source: 'Pier' }]];
    const lines = (style) => build([{ name: 'A', marks: ['source'] }], points, { style }).series[0].markLine.data;
    assert.deepEqual(lines({}).map((d) => [d.xAxis / H, d.label.formatter, d.label.align]), [[2, 'HOME', 'left'], [5.5, 'PIER', 'right']]);
    assert.deepEqual(lines({ yaxis: { show_range: true } }).map((d) => d.label.show), [true, false]);
    assert.equal(build([{ name: 'A' }], points).series[0].markLine, undefined);
    // (a place with one source: an empty list, or the mark of the place shown before stayed on the chart)
    assert.deepEqual(build([{ name: 'A', marks: ['source'] }], [points[0].slice(0, 2)]).series[0].markLine.data, []);
});

test('compare: a line for each source of the place, recorded and ahead in one colour, under a heading', () => {
    const two = [{ id: 'a', name: 'Environment Canada' }, { id: 'b', name: 'OpenWeatherMap' }];
    const config = { sources: [{ place: 'home', attribute: 'temperature', name: 'TEMPERATURE', compare: true, marks: ['source'], color: 'red' }, { place: 'home', attribute: 'temperature', name: 'TEMPERATURE', compare: true, forecast: {} }, { entity: 'sensor.a' }] };
    const out = compareSources(config, () => true, () => two).sources;
    assert.deepEqual(out.map((s) => [s.name, s.placeSource, s.colorIndex, !!s.forecast]), [['ENVIRONMENT CANADA', 'a', 0, false], ['OPENWEATHERMAP', 'b', 1, false], ['ENVIRONMENT CANADA', 'a', 0, true], ['OPENWEATHERMAP', 'b', 1, true], [undefined, undefined, undefined, false]]);
    assert.ok(out.every((s) => !s.compare && !s.marks));
    // off, or nothing to compare: the one line; a name not in capitals leaves the sources' names as they are
    assert.deepEqual(compareSources(config, () => false, () => two).sources.map((s) => s.name), ['TEMPERATURE', 'TEMPERATURE', undefined]);
    assert.equal(compareSources(config, () => true, () => []).sources.length, 3);
    // one source alone keeps the source's own colour; several are told apart by the chart's colours
    const coloured = { sources: [{ place: 'home', color: 'red', compare: true }] };
    assert.deepEqual(compareSources(coloured, () => true, () => two.slice(0, 1)).sources.map((s) => s.color), ['red']);
    assert.deepEqual(compareSources(coloured, () => true, () => two).sources.map((s) => s.color), [undefined, undefined]);
    assert.equal(compareSources({ sources: [{ place: 'home', compare: true }] }, () => true, () => two).sources[0].heading.name, 'temperature · 2 sources');
    assert.deepEqual(sourceEntityKeys({ sources: [{ place: 'home', compare: { when: { key: 'deck.compare', state: true } } }] }), ['deck.compare']);
    const o = build(out.slice(0, 4), [at(1, 2), at(2, 3), at(3, 4), at(4, 5)], { style: { legend: { show: true, show_icon: false }, colors: { series: ['#ff0000', '#00ff00'] } } });
    assert.deepEqual(o.legend.data.map((d) => d.name), ['TEMPERATURE · 2 SOURCES', 'ENVIRONMENT CANADA', 'OPENWEATHERMAP']);
    const line = (id) => o.series.find((s) => s.id === id).lineStyle.color;
    assert.deepEqual([line('s0') === line('s2'), line('s1') === line('s3'), line('s0') === line('s1')], [true, true, false]);
    assert.ok(o.series.some((s) => s.name === 'TEMPERATURE · 2 SOURCES' && !s.data.length));
});

test('heatmap: every row on one scale when asked; a synced plot writes its ranges on the cells', () => {
    const series = [{ name: 'A', unit: '°C' }, { name: 'B', unit: '°C' }], points = [at(0, 10), at(10, 20)];
    const heat = (style, config = {}) => build(series, points, { config: { chart_type: 'heatmap', ...config }, style: { colors: { series: ['#ff0000', '#ff0000'] }, ...style } });
    const fills = (o) => o.series.slice(0, 2).map((s) => s.data.map((_, i) => s.renderItem({ dataIndex: i, coordSys: { x: 0, y: 0, width: 600, height: 100 } }, { coord: ([x, y]) => [x / H * 100, y * 50 + 25], size: () => [0, 50] }).style.fill));
    const own = fills(heat({})), shared = fills(heat({ heatmap: { same_scale: true } }));
    assert.deepEqual(own[0], own[1]);
    // (A's highest is B's lowest)
    assert.equal(shared[0][1], shared[1][0]);
    assert.notEqual(shared[0][0], shared[1][0]);
    assert.equal(shared[1][1], own[1][1]);
    assert.deepEqual([heat({}).yAxis[1].axisLabel.inside, heat({}, { sync_group: 'x' }).yAxis[1].axisLabel.inside], [undefined, true]);
    // a row's range: a dash beside a value below zero reads as a minus, so it is said in words there and on one scale
    const ranges = (/** @type {number[]} */ values, /** @type {any} */ style = {}) => build([{ name: 'A' }], [values.map((v, n) => ({ t: n * 3600000, v }))], { config: { chart_type: 'heatmap', sync_group: 'g' }, style: { colors: { series: ['#ff0000'] }, ...style } }).yAxis.find((/** @type {any} */ y) => /\d/.test(String(y.data?.[0] ?? '')))?.data[0];
    assert.deepEqual([ranges([-9, 2.4]), ranges([3, 12]), ranges([3, 12], { heatmap: { same_scale: true } })], ['-9 TO 2.4', '3–12', '3 TO 12']);
    // and where its places have an hourly forecast and the chart a cursor, what it says after the last hour
    const now = Date.now(), hours = [{ t: now, v: 1 }, { t: now + 30 * 3600000, v: 2 }];
    const notes = (/** @type {any} */ config) => build([{ name: 'A' }], [hours], { config: { chart_type: 'heatmap', ...config }, style: {} }).lcardsNotes;
    const told = notes({ cursor: { offset: 0 }, sources: [{ place: 'home', forecast: { type: 'hourly' } }] });
    assert.match(told.ends(told.last), /^HOURLY FORECAST ENDS [A-Z]{3} \d+$/);
    assert.ok(told.last > hours[1].t);
    assert.deepEqual([notes({ cursor: { offset: 0 }, sources: [{ entity: 'sensor.a' }] }), notes({ sources: [{ place: 'home', forecast: {} }] })], [undefined, undefined]);
});

test('3D charts: colours low to high of your own, and a camera nearer or further', () => {
    const three = (style, chart_type = 'surface') => build([{ name: 'A' }], [at(1, 2, 3)], { config: { chart_type }, style });
    const colors = ['#010203', '#040506'];
    assert.deepEqual(['surface', 'bar3D'].map((t) => three({ grid3d: { colors } }, t).visualMap.inRange.color), [colors, colors]);
    assert.equal(three({ grid3d: { colors: [colors[0]] } }).visualMap.inRange.color.length, 2);
    assert.equal(three({}).visualMap.inRange.color.length, 3);
    const view = (/** @type {any} */ camera_distance) => three({ grid3d: { camera_distance } }).grid3D.viewControl;
    assert.deepEqual([undefined, 2, 'x'].map((d) => view(d).distance), [260, 520, 260]);
    assert.deepEqual([view(1).center, !!view(0.5).center], [undefined, true]);
});
