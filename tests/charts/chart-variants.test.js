/**
 * Chart variants (chart_variant, 2026.12): a chart type that draws in more than
 * one way. polarBar: clock (default) or wind_rose; sankey: flow (default) or
 * chord. The variant mechanism (chart-types.js, the loader's module keys, the
 * builder dispatch, the option tables, the checker), the wind rose's shares and
 * the chord's arcs and ribbons. The checker's chart-variant warning is in
 * tests/docs/config-validator.test.js.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.document ??= /** @type {any} */ ({ documentElement: {} });
globalThis.getComputedStyle ??= /** @type {any} */ (() => ({ getPropertyValue: () => '' }));
const { buildChartOptions, isChartTypeSupported, cursorUpdate } = await import('../../src/charts/chart-options-builder.js');
const { CHART_TYPE_VARIANTS, VALID_CHART_TYPES, chartVariantOf, chartKindOf } = await import('../../src/charts/chart-types.js');
const { chartModuleKey } = await import('../../src/charts/echarts/loader.js');
const { windRose, speedEdges, compassNames, windDirections, windMarkAt, WIND_MARK_ID } = await import('../../src/charts/echarts/families/polar-bar.js');
const { chordData } = await import('../../src/charts/echarts/families/chord.js');
const { sankeyFlows } = await import('../../src/charts/echarts/families/sankey.js');
const { optionApplies, sourceOptionApplies, optionDefault } = await import('../../src/charts/chart-type-options.js');
const { chartVariantProblem } = await import('../../src/charts/chart-sources.js');

const H = 3_600_000;

// --- the mechanism ---

test('chartVariantOf: the config\'s variant when the type lists it, else the default, else undefined', () => {
    assert.equal(chartVariantOf({ chart_type: 'polarBar' }), 'clock');
    assert.equal(chartVariantOf({ chart_type: 'polarBar', chart_variant: 'wind_rose' }), 'wind_rose');
    assert.equal(chartVariantOf({ chart_type: 'polarBar', chart_variant: 'chord' }), 'clock');
    assert.equal(chartVariantOf({ chart_type: 'sankey', chart_variant: 'chord' }), 'chord');
    assert.equal(chartVariantOf({ chart_type: 'line', chart_variant: 'chord' }), undefined);
    assert.equal(chartKindOf({ chart_type: 'sankey', chart_variant: 'chord' }), 'sankey:chord');
    assert.equal(chartKindOf({ chart_type: 'sankey', chart_variant: 'flow' }), 'sankey');
    for (const type of Object.keys(CHART_TYPE_VARIANTS)) assert.ok(VALID_CHART_TYPES.includes(type), type);
});

test('every chart type and variant has a builder', () => {
    for (const [type, variants] of Object.entries(CHART_TYPE_VARIANTS)) {
        for (const variant of variants) assert.ok(isChartTypeSupported(type, variant), `${type}:${variant}`);
    }
    assert.equal(isChartTypeSupported('polarBar', 'nope'), false);
});

test('the loader: a chord loads the chord module and not the sankey\'s; a wind rose the polar one', () => {
    assert.equal(chartModuleKey('sankey', 'chord'), 'sankey:chord');
    assert.equal(chartModuleKey('sankey', 'flow'), 'sankey');
    assert.equal(chartModuleKey('sankey'), 'sankey');
    assert.equal(chartModuleKey('polarBar', 'wind_rose'), 'polarBar');
    assert.equal(chartModuleKey('donut'), 'pie');
    assert.equal(chartModuleKey('line'), undefined);
});

test('option tables: a variant keeps its type\'s options except what it doesn\'t use, and has its own', () => {
    assert.equal(optionApplies('style.wind_rose.calm', 'polarBar', 'wind_rose'), true);
    assert.equal(optionApplies('style.wind_rose.calm', 'polarBar'), false);
    assert.equal(optionApplies('style.wind_rose.calm', 'polarBar', 'clock'), false);
    assert.equal(optionApplies('style.yaxis.decimals', 'polarBar', 'wind_rose'), false);
    assert.equal(optionApplies('style.legend.show', 'polarBar', 'wind_rose'), true);
    assert.equal(sourceOptionApplies('group_by', 'polarBar', 0, 'wind_rose'), false);
    assert.equal(sourceOptionApplies('group_by', 'polarBar', 0), true);
    assert.equal(sourceOptionApplies('color', 'polarBar', 0, 'wind_rose'), false);
    assert.equal(optionApplies('style.sankey.total_name', 'sankey', 'chord'), false);
    assert.equal(optionApplies('style.sankey.untracked', 'sankey', 'chord'), true);
    assert.equal(optionDefault('style.legend.show', { chart_type: 'polarBar', chart_variant: 'wind_rose', sources: [{}, {}] }), true);
});

// --- wind rose ---

test('windRose: time-weighted shares; 359 and 1 both land in N; band edges; calm; shares add up to 1', () => {
    // 1 h from 359°, 3 h from 1° (both N), 2 h from 90° (E), then 2 h calm
    const pairs = [
        { t: 0, values: [359, 3] },
        { t: 1 * H, values: [1, 12] },
        { t: 4 * H, values: [90, 25] },
        { t: 6 * H, values: [180, 0.5] }
    ];
    const r = windRose(pairs, { directions: 16, edges: [5, 10, 20], calm: 1, end: 8 * H });
    const n = r.shares[0];
    assert.equal(r.covered, 8 * H);
    assert.equal(r.calm, 2 / 8);
    assert.deepEqual(n, [1 / 8, 0, 3 / 8, 0]);       // 3 in 0-5, 12 in 10-20
    assert.deepEqual(r.shares[4], [0, 0, 0, 2 / 8]); // 25 is over the last edge
    const sum = r.shares.flat().reduce((a, b) => a + b, 0) + r.calm;
    assert.ok(Math.abs(sum - 1) < 1e-9, String(sum));
    // a sensor that reports more often does not count more: 10 readings in 1 h weigh as one
    const gusty = [...Array.from({ length: 10 }, (_, i) => ({ t: i * 6 * 60_000, values: [90, 30] })), { t: H, values: [270, 3] }];
    const g = windRose(gusty, { directions: 8, edges: [5], end: 2 * H });
    assert.equal(g.shares[2][1], 0.5);  // E, over 5
    assert.equal(g.shares[6][0], 0.5);  // W, under 5
});

test('speedEdges and compass names', () => {
    assert.deepEqual(speedEdges([20, 5, 5, 10, -1], 0), [5, 10, 20]);
    assert.deepEqual(speedEdges(undefined, 47), [10, 20, 30, 40]);
    assert.deepEqual(speedEdges(undefined, 9), [2, 4, 6, 8]);
    assert.deepEqual(compassNames(8), ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']);
    assert.equal(compassNames(16)[1], 'NNE');
    assert.equal(compassNames(32).length, 32);
    assert.equal(windDirections(12), 16);
});

test('the wind rose option: north centred at the top, a stacked series per speed range, legend on, calm in the middle', () => {
    const series = [{ name: 'Direction' }, { name: 'Speed', unit: 'km/h' }];
    const points = [[{ t: 0, v: 0 }, { t: H, v: 90 }], [{ t: 0, v: 8 }, { t: H, v: 15 }]];
    const o = buildChartOptions({
        config: { chart_type: 'polarBar', chart_variant: 'wind_rose' },
        style: { wind_rose: { directions: 8, speeds: [5, 10, 20], calm: 1 } },
        series, points, size: [500, 400], span: { start: 0, end: 2 * H }
    });
    assert.equal(o.angleAxis.startAngle, 90 + 180 / 8);
    assert.equal(o.angleAxis.data.length, 8);
    assert.equal(o.series.length, 4);
    assert.ok(o.series.every((s) => s.stack === 'speeds' && s.coordinateSystem === 'polar'));
    assert.deepEqual(o.series.map((s) => s.name), ['1–5 km/h', '5–10 km/h', '10–20 km/h', '20+ km/h']);
    assert.equal(o.legend.show, true);
    assert.equal(o.series[1].data[0], 0.5); // N at 8 km/h for 1 h of 2
    assert.equal(o.series[2].data[2], 0.5); // E at 15 km/h until the end
    assert.match(o.graphic[0].style.text, /^Calm/);
    // the clock is unchanged
    const clock = buildChartOptions({ config: { chart_type: 'polarBar' }, style: {}, series, points, size: [500, 400] });
    assert.equal(clock.angleAxis.data.length, 24);
});

test('a wind rose\'s cursor: a mark at the rim, turned to where the wind blows from, moved by itself', () => {
    const args = (/** @type {any} */ cursor, /** @type {any} */ cursorBearing) => /** @type {any} */ ({
        config: { chart_type: 'polarBar', chart_variant: 'wind_rose', ...(cursor && { cursor }) }, style: {},
        series: [{ name: 'Direction' }, { name: 'Speed' }], points: [[{ t: 0, v: 0 }], [{ t: 0, v: 8 }]], size: [500, 400], span: { start: 0, end: 2 * H }, cursorBearing
    });
    const mark = (/** @type {any} */ o) => o.graphic.find((/** @type {any} */ g) => g.id === WIND_MARK_ID);
    assert.equal(mark(buildChartOptions(args(null, 90))), undefined, 'no cursor, no mark');
    const east = mark(buildChartOptions(args({ color: '#FF9900' }, 90)));
    // (ECharts turns against the clock)
    assert.deepEqual([east.rotation, east.scaleX], [-Math.PI / 2, 1]);
    assert.equal(mark(buildChartOptions(args({}, null))).scaleX, 0, 'a direction that is not known has no mark');
    const move = cursorUpdate({ config: args({ offset: 6 }).config, hass: null, bearing: 180 });
    assert.deepEqual(move, { graphic: { elements: [windMarkAt(180)] } });
});

test('chartVariantProblem: two history series in degrees, no grouping', () => {
    const cfg = { chart_type: 'polarBar', chart_variant: 'wind_rose' };
    const hist = (entity, extra = {}) => ({ kind: 'history', entity, ...extra });
    assert.match(chartVariantProblem([hist('sensor.dir')], cfg), /two series/);
    assert.match(chartVariantProblem([hist('sensor.dir'), { kind: 'statistics', entity: 'sensor.s' }], cfg), /speed.*Entity history/);
    assert.match(chartVariantProblem([hist('sensor.dir', { group_by: { func: 'avg' } }), hist('sensor.s')], cfg), /direction.*No grouping/);
    assert.match(chartVariantProblem([hist('sensor.dir'), hist('sensor.s')], cfg, () => ({ state: 'NNW' })), /"NNW".*degrees/);
    assert.equal(chartVariantProblem([hist('sensor.dir'), hist('sensor.s')], cfg, () => ({ state: '270' })), null);
    assert.equal(chartVariantProblem([hist('sensor.dir'), hist('sensor.s')], cfg, () => ({ state: 'unavailable' })), null);
    assert.equal(chartVariantProblem([hist('sensor.dir')], { chart_type: 'polarBar' }), null);
});

// --- chord ---

test('chordData: the sankey\'s boxes and flows without the total box; untracked boxes stay', () => {
    const series = [{ name: 'House' }, { name: 'Kitchen', part_of: 'House' }, { name: 'Office', part_of: 'House' }, { name: 'Garage' }];
    const r = sankeyFlows({ series, amounts: [1000, 300, 200, 150] });
    assert.ok(r.boxes.some((b) => b.kind === 'total'), 'the sankey has a total over House and Garage');
    const { nodes, links } = chordData(r);
    assert.deepEqual(nodes.map((b) => b.name), ['House', 'Kitchen', 'Office', 'Garage', 'Untracked']);
    const text = links.map((f) => `${r.boxes[f.from].name} > ${r.boxes[f.to].name}: ${f.value}`);
    assert.deepEqual(text.sort(), ['House > Kitchen: 300', 'House > Office: 200', 'House > Untracked: 500']);
});

test('chordData: a total a supply feeds stays (it is where the supplies go)', () => {
    const series = [{ name: 'Grid', feeds: 'Total' }, { name: 'Solar', feeds: 'Total' }, { name: 'Kitchen', part_of: 'House' }, { name: 'Office', part_of: 'House' }, { name: 'Garage' }];
    const r = sankeyFlows({ series, amounts: [400, 60, 50, 21, 12] });
    const { nodes, links } = chordData(r);
    assert.ok(nodes.some((b) => b.kind === 'total'));
    const text = links.map((f) => `${r.boxes[f.from].name} > ${r.boxes[f.to].name}`);
    assert.ok(text.includes('Grid > Total') && text.includes('Total > House') && text.includes('Total > Untracked'), text.join(', '));
});

test('the chord option: a chord series with the sankey\'s colours and links by place', () => {
    const series = [{ name: 'Grid', feeds: 'House' }, { name: 'Solar', feeds: 'House' }, { name: 'Kitchen', part_of: 'House' }];
    const points = [[{ t: 0, v: 700 }], [{ t: 0, v: 300 }], [{ t: 0, v: 400 }]];
    const args = { series, points, size: [500, 400], style: {} };
    const chord = buildChartOptions({ ...args, config: { chart_type: 'sankey', chart_variant: 'chord' } });
    const sankey = buildChartOptions({ ...args, config: { chart_type: 'sankey' } });
    assert.equal(chord.series[0].type, 'chord');
    assert.equal(sankey.series[0].type, 'sankey');
    const names = chord.series[0].data.map((d) => d.name);
    assert.deepEqual(names, sankey.series[0].data.map((d) => d.name));
    assert.deepEqual(chord.series[0].data.map((d) => d.itemStyle.color), sankey.series[0].data.map((d) => d.itemStyle.color));
    for (const l of chord.series[0].links) {
        assert.equal(typeof l.source, 'number');
        assert.ok(l.source < names.length && l.target < names.length);
    }
});
