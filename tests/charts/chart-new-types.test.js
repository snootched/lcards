/**
 * The chart types added in 2026.12.1 with Apache ECharts: sankey, gauge (needle),
 * barRace, polarBar (24-hour clock), sunburst, themeRiver and bar3D. Each is a
 * pure option builder; these check what each draws from sources.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.document ??= /** @type {any} */ ({ documentElement: {} });
globalThis.getComputedStyle ??= /** @type {any} */ (() => ({ getPropertyValue: () => '' }));
const { buildChartOptions, isChartTypeSupported } = await import('../../src/charts/chart-options-builder.js');
const { sankeyLinks } = await import('../../src/charts/echarts/families/sankey.js');
const { dialBands } = await import('../../src/charts/echarts/families/dial.js');
const { hourOfDay } = await import('../../src/charts/echarts/families/polar-bar.js');
const { entityPlace, sunburstTree } = await import('../../src/charts/echarts/families/sunburst.js');
const { riverRows } = await import('../../src/charts/echarts/families/theme-river.js');
const { hourByDay } = await import('../../src/charts/echarts/families/bar3d.js');

const H = 3_600_000;
const at = (v) => [{ t: 0, v }];
const build = (chart_type, series, points, extra = {}) => buildChartOptions({ config: { chart_type, ...extra.config }, style: extra.style ?? {}, series, points, size: [600, 300], span: extra.span ?? null, hass: extra.hass });

test('every new type has a builder', () => {
    for (const type of ['sankey', 'gauge', 'barRace', 'polarBar', 'sunburst', 'themeRiver', 'bar3D']) assert.ok(isChartTypeSupported(type), type);
});

test('sankey: one link per source from/to, boxes named by the links; loops, empty flows and missing ends left out', () => {
    const series = [
        { from: 'Solar', to: 'House' }, { from: 'Grid', to: 'House' }, { from: 'House', to: 'Kitchen' },
        { from: 'Kitchen', to: 'Solar' }, { from: 'House', to: 'Office' }, { from: 'House' }, { from: 'A', to: 'A' }
    ];
    const links = sankeyLinks(series, [5, 2, 4, 1, 0, 3, 1]);
    assert.deepEqual(links.map(l => `${l.from}>${l.to}:${l.value}`), ['Solar>House:5', 'Grid>House:2', 'House>Kitchen:4']);
    const o = build('sankey', series.slice(0, 3).map((s, i) => ({ ...s, name: `s${i}`, unit: 'W' })), [at(5), at(2), at(4)]);
    assert.deepEqual(o.series[0].data.map(n => n.name), ['Solar', 'House', 'Grid', 'Kitchen']);
    assert.deepEqual(o.series[0].links, [{ source: 'Solar', target: 'House', value: 5 }, { source: 'Grid', target: 'House', value: 2 }, { source: 'House', target: 'Kitchen', value: 4 }]);
});

test('sankey with statistics: a flow is the total over the window', () => {
    const o = build('sankey', [{ name: 'Solar', from: 'Solar', to: 'House', kind: 'statistics' }], [[{ t: 0, v: 2 }, { t: H, v: 3 }]]);
    assert.equal(o.series[0].links[0].value, 5);
});

test('gauge: a needle per source between gauge_min and gauge_max; colour by value bands the dial', () => {
    assert.deepEqual(dialBands({ pieces: [{ gte: 40, lte: 70, color: 'o' }, { gt: 70, color: 'r' }], fallback: 'b' }, 0, 100, 'g'), [[0.4, 'b'], [0.7, 'o'], [1, 'r']]);
    const o = build('gauge', [{ name: 'Hum', color: { 'above:70': '#ff0000', default: '#0000ff' } }], [at(150)], { style: { gauge_min: 0, gauge_max: 120 } });
    const [dial] = o.series;
    assert.equal(dial.type, 'gauge');
    assert.equal(dial.max, 120);
    assert.equal(dial.data[0].value, 120, 'clamped to the dial');
    assert.deepEqual(dial.axisLine.lineStyle.color.map(([f]) => Math.round(f * 100) / 100), [0.58, 1]);
    assert.equal(dial.data[0].itemStyle, undefined, 'the needle takes its band (auto)');
    assert.equal(dial.startAngle, 225, 'the dial defaults to -135..135');
});

test('barRace: one bar per source, sorted live, at most max_items', () => {
    const o = build('barRace', [{ name: 'A' }, { name: 'B' }, { name: 'C' }], [at(3), at(9), at(1)], { style: { bar_race: { max_items: 2 } } });
    assert.equal(o.series[0].realtimeSort, true);
    assert.deepEqual(o.series[0].data.map(d => d.value), [3, 9, 1]);
    assert.deepEqual(o.yAxis.data, ['A', 'B', 'C']);
    assert.equal(o.yAxis.max, 1);
});

test('polarBar: values by hour of the day in the zone, averaged unless group_by.func says otherwise', () => {
    const t0 = Date.UTC(2026, 0, 1, 0);
    const points = [{ t: t0, v: 2 }, { t: t0 + 24 * H, v: 4 }, { t: t0 + 13 * H, v: 10 }];
    const hours = hourOfDay(points, 'UTC', undefined);
    assert.equal(hours[0], 3);
    assert.equal(hours[13], 10);
    assert.equal(hours[5], null);
    assert.equal(hourOfDay(points, 'UTC', 'sum')[0], 6);
    assert.equal(hourOfDay(points, 'Asia/Tokyo', undefined)[9], 3, 'midnight UTC is 9 in Tokyo');
    const o = build('polarBar', [{ name: 'A' }, { name: 'B' }], [points, points], { hass: { config: { time_zone: 'UTC' }, locale: { language: 'en', time_zone: 'server', time_format: '24' } } });
    assert.equal(o.angleAxis.data.length, 24);
    assert.equal(o.angleAxis.data[0], '00');
    assert.equal(o.series[0].coordinateSystem, 'polar');
    assert.equal(o.series[0].stack, 'hours', 'several sources stack');
});

test('sunburst: rings from Home Assistant\'s floor and area, or a source\'s own path', () => {
    const hass = {
        entities: { 'sensor.k': { device_id: 'd1' }, 'sensor.o': { area_id: 'office' } },
        devices: { d1: { area_id: 'kitchen', name: 'Oven' } },
        areas: { kitchen: { name: 'Kitchen', floor_id: 'g' }, office: { name: 'Office', floor_id: 'u' } },
        floors: { g: { name: 'Ground' }, u: { name: 'Upstairs' } }
    };
    assert.deepEqual(entityPlace(hass, 'sensor.k'), { floor: 'Ground', area: 'Kitchen', device: 'Oven' });
    const o = build('sunburst', [
        { name: 'Oven', entity: 'sensor.k' }, { name: 'Desk', entity: 'sensor.o' }, { name: 'Shed', path: ['Outside'] }, { name: 'Off', entity: 'sensor.k' }
    ], [at(5), at(3), at(2), at(0)], { hass, style: { sunburst: { levels: ['floor', 'area'] } } });
    const tree = o.series[0].data;
    assert.deepEqual(tree.map(n => n.name), ['Ground', 'Upstairs', 'Outside']);
    assert.deepEqual(tree[0].children[0].children.map(n => [n.name, n.value]), [['Oven', 5]], 'zero amounts are left out');
    assert.deepEqual(tree[2].children.map(n => n.name), ['Shed']);
    assert.deepEqual(sunburstTree([{ name: 'x' }], [1], () => ['A', 'B']).map(n => n.children[0].children[0].name), ['x']);
});

test('themeRiver: every source on one set of times, carrying its last value forward', () => {
    const rows = riverRows([{ name: 'A' }, { name: 'B' }], [[{ t: 0, v: 1 }, { t: 20, v: 3 }], [{ t: 10, v: 5 }, { t: 20, v: -2 }]]);
    assert.deepEqual(rows, [[0, 1, 'A'], [10, 1, 'A'], [20, 3, 'A'], [0, 0, 'B'], [10, 5, 'B'], [20, 0, 'B']]);
    const o = build('themeRiver', [{ name: 'A' }], [[{ t: 0, v: 1 }]]);
    assert.equal(o.series[0].type, 'themeRiver');
    assert.equal(o.singleAxis.type, 'time');
    assert.equal(o.dataZoom, undefined, 'no x axis to zoom');
});

test('bar3D: one cell per hour of each day, days oldest first', () => {
    const t0 = Date.UTC(2026, 0, 1, 10);
    const { cells, days } = hourByDay([{ t: t0, v: 2 }, { t: t0 + 60_000, v: 4 }, { t: t0 + 24 * H, v: 7 }], 'UTC', undefined);
    assert.equal(days.length, 2);
    assert.deepEqual(cells.sort((a, b) => a[1] - b[1]), [[10, 0, 3], [10, 1, 7]]);
    const o = build('bar3D', [{ name: 'T' }], [[{ t: t0, v: 2 }]], { hass: { config: { time_zone: 'UTC' }, locale: { language: 'en', time_zone: 'server' } } });
    assert.equal(o.series[0].type, 'bar3D');
    assert.equal(o.xAxis3D.data.length, 24);
    assert.equal(o.grid3D.viewControl.autoRotate, false);
});
