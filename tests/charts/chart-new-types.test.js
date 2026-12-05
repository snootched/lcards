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
const { hourGrid, fullGrid } = await import('../../src/charts/echarts/families/grid3d.js');
const { pairedValues } = await import('../../src/charts/echarts/families/scatter3d.js');

const H = 3_600_000;
const at = (v) => [{ t: 0, v }];
const build = (chart_type, series, points, extra = {}) => buildChartOptions({ config: { chart_type, ...extra.config }, style: extra.style ?? {}, series, points, size: [600, 300], span: extra.span ?? null, hass: extra.hass });

test('every new type has a builder', () => {
    for (const type of ['sankey', 'gauge', 'barRace', 'polarBar', 'sunburst', 'themeRiver', 'bar3D', 'surface', 'scatter3D']) assert.ok(isChartTypeSupported(type), type);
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
    const at = (h, d) => cells.find((c) => c[0] === h && c[1] === d)?.[2];
    assert.equal(at(10, 0), 3, 'readings in an hour average');
    assert.equal(at(11, 0), 4, 'an hour without a reading holds the value before it');
    assert.equal(at(9, 1), 4);
    assert.equal(at(10, 1), 7);
    assert.equal(at(11, 1), undefined, 'nothing after the last reading');
    assert.equal(at(9, 0), undefined, 'nothing before the first');
    const o = build('bar3D', [{ name: 'T' }], [[{ t: t0, v: 2 }]], { hass: { config: { time_zone: 'UTC' }, locale: { language: 'en', time_zone: 'server' } } });
    assert.equal(o.series[0].type, 'bar3D');
    assert.equal(o.xAxis3D.data.length, 24);
    assert.equal(o.grid3D.viewControl.autoRotate, false);
});

const UTC_HASS = { config: { time_zone: 'UTC' }, locale: { language: 'en', time_zone: 'server', time_format: '24', first_weekday: 'monday' } };
const MONDAY = Date.UTC(2026, 0, 5, 0);
const hourly = (days, f) => Array.from({ length: 24 * days }, (_, i) => ({ t: MONDAY + i * H, v: f(i) }));

test('3D grid: rows by weekday combine every week, Monday first, on a shared set of rows', () => {
    const { cells, rows } = hourGrid([hourly(14, (i) => (i < 168 ? 2 : 4)), [{ t: MONDAY + 30 * H, v: 9 }]], 'UTC', [undefined, undefined], 'weekday', 1);
    assert.equal(rows.length, 7);
    assert.deepEqual(rows.map((r) => /** @type {any} */ (r).weekday), [1, 2, 3, 4, 5, 6, 0]);
    assert.deepEqual(cells[0].find((c) => c[0] === 5 && c[1] === 0), [5, 0, 3], 'Monday 05:00 averaged over two weeks');
    assert.deepEqual(cells[1], [[6, 1, 9]], 'Tuesday 06:00 on the same rows');
    // Monday 05:00 read in week one only: week two's Monday 05:00 holds its value, both combine
    const held = hourGrid([[{ t: MONDAY + 5 * H, v: 10 }, { t: MONDAY + 7 * 24 * H + 3 * H, v: 2 }, { t: MONDAY + 7 * 24 * H + 6 * H, v: 2 }]], 'UTC', [undefined], 'weekday', 1);
    assert.equal(held.cells[0].find((c) => c[0] === 5 && c[1] === 0)?.[2], 6, '(10 + 2) / 2');
    const sunday = hourGrid([hourly(1, () => 1)], 'UTC', [undefined], 'weekday', 0);
    assert.deepEqual(sunday.cells[0][0], [0, 1, 1], 'with Sunday first, Monday is the second row');
    assert.deepEqual(fullGrid([[1, 0, 5]], 1, '-').slice(0, 3), [[0, 0, '-'], [1, 0, 5], [2, 0, '-']]);
});

test('3D grid: a Home Assistant zone of UTC reads hours in UTC, not the browser zone', () => {
    const o = build('bar3D', [{ name: 'T' }], [[{ t: Date.UTC(2026, 0, 1, 10), v: 2 }]], { hass: UTC_HASS });
    assert.deepEqual(o.series[0].data[0].value, [10, 0, 2]);
});

test('bar3D: several sources stack on every cell in their own colours; opacity makes them see-through', () => {
    const o = build('bar3D', [{ name: 'A', color: '#ff0000' }, { name: 'B', opacity: 0.4 }], [hourly(2, () => 1), [{ t: MONDAY + 3 * H, v: 5 }]], { hass: UTC_HASS, style: { grid3d: { rows: 'weekday', rotate: true } } });
    assert.deepEqual(o.series.map((s) => s.stack), ['skyline', 'skyline']);
    assert.deepEqual(o.series.map((s) => s.data.length), [168, 168], 'aligned by index');
    assert.equal(o.series[1].data[3].value[2], 5);
    assert.equal(o.series[1].data[4].value[2], 0);
    assert.equal(o.series[0].itemStyle.color, '#ff0000');
    assert.equal(o.series[1].itemStyle.opacity, 0.4);
    assert.equal(o.visualMap, undefined, 'no low-to-high shading over a stack');
    assert.equal(o.legend.show, true);
    assert.equal(o.yAxis3D.data[0], 'Mon');
    assert.equal(o.grid3D.viewControl.autoRotate, true);
    const one = build('bar3D', [{ name: 'A' }], [hourly(1, () => 1)], { hass: UTC_HASS, style: { fill: { opacity: 0.5 } } });
    assert.equal(one.series[0].stack, undefined);
    assert.equal(one.series[0].itemStyle.opacity, 0.5);
});

test('surface: one sheet of rows by 24 hours, holes where an hour has no value, wireframe on by default', () => {
    const o = build('surface', [{ name: 'T', unit: '°C' }], [hourly(2, (i) => i).slice(0, 30)], { hass: UTC_HASS });
    const [sheet] = o.series;
    assert.equal(sheet.type, 'surface');
    assert.deepEqual(sheet.dataShape, [2, 24]);
    assert.equal(sheet.data.length, 48);
    assert.deepEqual(sheet.data[29], [5, 1, 29]);
    assert.equal(sheet.data[30][2], '-');
    assert.equal(sheet.wireframe.show, true);
    assert.equal(o.visualMap.dimension, 2);
    assert.equal(o.xAxis3D.axisLabel.formatter(9), '09');
    assert.equal(build('surface', [{ name: 'T' }], [hourly(1, () => 1)], { style: { surface: { wireframe: false } } }).series[0].wireframe.show, false);
});

test('scatter3D: three sources paired by time with their latest values; a fourth shades the dots', () => {
    const rows = pairedValues([[{ t: 0, v: 1 }, { t: 20, v: 2 }], [{ t: 10, v: 5 }], [{ t: 0, v: 7 }, { t: 30, v: 'x' }]]);
    assert.deepEqual(rows, [{ t: 10, values: [1, 5, 7] }, { t: 20, values: [2, 5, 7] }]);
    const three = [{ name: 'Temp', unit: '°C' }, { name: 'Hum' }, { name: 'Power' }];
    const pts = [hourly(1, (i) => i), hourly(1, (i) => 2 * i), hourly(1, () => 3)];
    const o = build('scatter3D', three, pts, { hass: UTC_HASS });
    assert.equal(o.series[0].type, 'scatter3D');
    assert.equal(o.series[0].data.length, 24);
    assert.deepEqual(o.series[0].data[2].value, [2, 4, 3]);
    const dots = o.series[0].data.map((d) => d.itemStyle.color);
    assert.notEqual(dots[0], dots[23], 'without a fourth source, the oldest is darker than the newest');
    assert.equal(dots[23], o.series[0].data[23].itemStyle.color);
    assert.equal(o.xAxis3D.name, 'Temp (°C)');
    assert.equal(o.zAxis3D.name, 'Power');
    const shaded = build('scatter3D', [...three, { name: 'Light' }], [...pts, hourly(1, () => 8)], { hass: UTC_HASS });
    assert.equal(shaded.series[0].data[0].itemStyle.color.toLowerCase(), '#cc6666', 'one shade value: the top of the ramp');
    assert.equal(build('scatter3D', three.slice(0, 2), pts.slice(0, 2)).series[0].data.length, 0, 'two sources draw nothing');
});
