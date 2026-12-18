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
const { sankeyFlows } = await import('../../src/charts/echarts/families/sankey.js');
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

/** A sankey's flows as "From > To: value" (boxes by name). */
const flowText = ({ boxes, flows }) => flows.map((f) => `${boxes[f.from].name} > ${boxes[f.to].name}: ${f.value}`);

test('sankey: two sources and nothing else stand side by side under a total (the tester\'s outlet and light)', () => {
    const r = sankeyFlows({ series: [{ name: 'Outlet 1' }, { name: 'Overhead' }], amounts: [120, 60] });
    assert.deepEqual(flowText(r), ['Total > Outlet 1: 120', 'Total > Overhead: 60']);
    assert.deepEqual(r.warnings, []);
    // one box alone has no flow but still shows
    const o = build('sankey', [{ name: 'Outlet 1' }], [at(120)]);
    assert.deepEqual(o.series[0].data.map((n) => n.name), ['Outlet 1']);
});

test('sankey: part_of puts a source in a box; a name no source has makes the box, as big as its parts', () => {
    const r = sankeyFlows({ series: [{ name: 'Outlet 1', part_of: 'Living room' }, { name: 'Overhead', part_of: 'Living room' }], amounts: [120, 60] });
    assert.deepEqual(flowText(r), ['Living room > Outlet 1: 120', 'Living room > Overhead: 60']);
    assert.equal(r.boxes.find((b) => b.name === 'Living room').value, 180);
});

test('sankey: a box with its own sensor shows the rest as untracked; parts that add up to more warn', () => {
    const series = [{ name: 'House' }, { name: 'Kitchen', part_of: 'House' }, { name: 'Office', part_of: 'House' }];
    assert.deepEqual(flowText(sankeyFlows({ series, amounts: [1000, 300, 200] })), ['House > Kitchen: 300', 'House > Office: 200', 'House > Untracked: 500']);
    assert.deepEqual(flowText(sankeyFlows({ series, amounts: [1000, 300, 200], style: { sankey: { untracked: false } } })), ['House > Kitchen: 300', 'House > Office: 200']);
    assert.equal(flowText(sankeyFlows({ series, amounts: [1000, 300, 200], style: { sankey: { untracked_name: 'Other' } } }))[2], 'House > Other: 500');
    const over = sankeyFlows({ series, amounts: [400, 300, 200] });
    assert.deepEqual(over.warnings, ['The parts of "House" add up to more than it, so it has no untracked box.']);
});

test('sankey: feeds makes a supply on the left, flowing into its box', () => {
    const series = [{ name: 'Grid', feeds: 'House' }, { name: 'Solar', feeds: 'House' }, { name: 'Kitchen', part_of: 'House' }];
    const r = sankeyFlows({ series, amounts: [700, 300, 400] });
    assert.deepEqual(flowText(r), ['Grid > House: 700', 'Solar > House: 300', 'House > Kitchen: 400', 'House > Untracked: 600']);
});

test('sankey: named boxes nest (a room in a floor); levels put top boxes under their area and floor', () => {
    const r = sankeyFlows({ series: [{ name: 'Lamp', part_of: 'Office' }, { name: 'Fan', part_of: 'Bedroom' }], amounts: [40, 30],
        style: { sankey: { boxes: [{ name: 'Office', part_of: 'Upstairs' }, { name: 'Bedroom', part_of: 'Upstairs' }] } } });
    assert.deepEqual(flowText(r).sort(), ['Bedroom > Fan: 30', 'Office > Lamp: 40', 'Upstairs > Bedroom: 30', 'Upstairs > Office: 40']);
    const hass = {
        entities: { 'sensor.lamp': { area_id: 'office' }, 'sensor.fan': { area_id: 'bed' } },
        areas: { office: { name: 'Office', floor_id: 'up' }, bed: { name: 'Bedroom', floor_id: 'up' } },
        floors: { up: { name: 'Upstairs' } }, devices: {}
    };
    const byPlace = sankeyFlows({ series: [{ name: 'Lamp', entity: 'sensor.lamp' }, { name: 'Fan', entity: 'sensor.fan' }], amounts: [40, 30], hass, style: { sankey: { levels: ['floor', 'area'] } } });
    assert.deepEqual(flowText(byPlace).sort(), ['Bedroom > Fan: 30', 'Office > Lamp: 40', 'Upstairs > Bedroom: 30', 'Upstairs > Office: 40']);
});

test('sankey: loops, look-alike names and empty flows are caught', () => {
    const loop = sankeyFlows({ series: [{ name: 'A', part_of: 'B' }, { name: 'B', part_of: 'A' }], amounts: [1, 2] });
    // B keeps A as its part (B's own amount, 2, leaves 1 untracked); A part of B would close a loop
    assert.deepEqual(flowText(loop), ['B > A: 1', 'B > Untracked: 1']);
    assert.match(loop.warnings[0], /can't be part of/);
    const spelled = sankeyFlows({ series: [{ name: 'Lamp', part_of: 'Living room' }, { name: 'Fan', part_of: 'living  room' }], amounts: [1, 2] });
    assert.match(spelled.warnings.join(' '), /two different boxes/);
    assert.deepEqual(flowText(sankeyFlows({ series: [{ name: 'A', part_of: 'X' }, { name: 'B', part_of: 'X' }], amounts: [0, 2] })), ['X > B: 2']);
});

test('sankey: the chart draws each box once by place (untracked boxes may share a name)', () => {
    const series = [{ name: 'House', unit: 'W' }, { name: 'Kitchen', part_of: 'House', unit: 'W' }, { name: 'Den', unit: 'W' }, { name: 'Lamp', part_of: 'Den', unit: 'W' }];
    const o = build('sankey', series, [at(1000), at(300), at(50), at(20)]);
    const { data, links } = o.series[0];
    assert.equal(new Set(data.map((n) => n.id)).size, data.length);
    assert.equal(data.filter((n) => n.name === 'Untracked').length, 2);
    for (const l of links) assert.ok(data[l.source] && data[l.target], 'links point at boxes');
});

test('sankey with statistics: a box is the total over the window', () => {
    const r = sankeyFlows({ series: [{ name: 'Solar', feeds: 'House', kind: 'statistics' }], amounts: [5] });
    assert.deepEqual(flowText(r), ['Solar > House: 5']);
    const o = build('sankey', [{ name: 'Solar', feeds: 'House', kind: 'statistics' }], [[{ t: 0, v: 2 }, { t: H, v: 3 }]]);
    assert.equal(o.series[0].links[0].value, 5);
});

test('gauge: a needle per source between style.gauge.min and max; colour by value bands the dial', () => {
    assert.deepEqual(dialBands({ pieces: [{ gte: 40, lte: 70, color: 'o' }, { gt: 70, color: 'r' }], fallback: 'b' }, 0, 100, 'g'), [[0.4, 'b'], [0.7, 'o'], [1, 'r']]);
    const o = build('gauge', [{ name: 'Hum', color: { 'above:70': '#ff0000', default: '#0000ff' } }], [at(150)], { style: { gauge: { min: 0, max: 120 } } });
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

test('theme river: the bands run on to the window\'s end with their latest value', () => {
    const rows = riverRows([{ name: 'A' }], [[{ t: 0, v: 1 }, { t: 20, v: 3 }]], 35);
    assert.deepEqual(rows, [[0, 1, 'A'], [20, 3, 'A'], [35, 3, 'A']]);
});

// the demo of power by area (2026-12-05): long names on the right ran off the card
test('sankey: the right margin fits the last column\'s labels, up to 40% of the width', () => {
    const short = build('sankey', [{ name: 'A' }, { name: 'B' }], [at(1), at(2)]).series[0];
    assert.equal(short.right, 48);
    const long = build('sankey', [{ name: 'LCARdS Test Cargo Transporter Power' }, { name: 'B' }], [at(1), at(2)]).series[0];
    assert.ok(long.right > 150 && long.right <= 240, String(long.right));
    assert.equal(long.label.width, long.right - 8);
    assert.equal(long.label.overflow, 'truncate');
    const huge = build('sankey', [{ name: 'x'.repeat(200) }, { name: 'B' }], [at(1), at(2)]).series[0];
    assert.equal(huge.right, 240);
});

// the user (2026-12-05): solar should feed everything at the top. feeds: Total (the
// total box's name) feeds the total, drawn even over one box, with what is left untracked
test('sankey: a supply that feeds the total feeds everything at the top', () => {
    const two = sankeyFlows({ series: [{ name: 'Kitchen' }, { name: 'Office' }, { name: 'Solar', feeds: 'Total' }], amounts: [300, 200, 600] });
    assert.deepEqual(flowText(two), ['Solar > Total: 600', 'Total > Kitchen: 300', 'Total > Office: 200', 'Total > Untracked: 100']);
    const one = sankeyFlows({ series: [{ name: 'Kitchen' }, { name: 'Solar', feeds: 'Home' }], amounts: [300, 300], style: { sankey: { total_name: 'Home' } } });
    assert.deepEqual(flowText(one), ['Solar > Home: 300', 'Home > Kitchen: 300']);
});

// The sankey's look (2026-12-18): style.sankey.orient, nodes and links, ECharts' own options
test('sankey look: defaults as before; orient, align, width, gap, flow colour and curve reach ECharts', () => {
    const series = [{ name: 'Grid', feeds: 'House' }, { name: 'Kitchen', part_of: 'House' }, { name: 'Office', part_of: 'House' }];
    const points = [at(500), at(300), at(150)];
    const plain = build('sankey', series, points).series[0];
    assert.equal(plain.orient, undefined, 'horizontal by default');
    assert.equal(plain.nodeAlign, 'justify');
    assert.equal(plain.nodeWidth, 18);
    assert.equal(plain.nodeGap, 12);
    assert.equal(plain.lineStyle.color, 'gradient');
    assert.equal(plain.lineStyle.curveness, 0.5);
    assert.equal(plain.levels, undefined);
    assert.ok(plain.data.every((d) => d.itemStyle?.color), 'each box its colour');

    const look = build('sankey', series, points, { style: { sankey: {
        orient: 'vertical',
        nodes: { align: 'right', width: 30, gap: 99, color_by: 'depth' },
        links: { color: 'target', curveness: 0.2 }
    } } }).series[0];
    assert.equal(look.orient, 'vertical');
    assert.equal(look.label.position, 'bottom', 'labels under the boxes');
    assert.deepEqual(look.labelLayout, { hideOverlap: true }, 'a label that would run into its neighbour is left out');
    assert.ok(look.label.width < 600, 'each label gets its share of the width');
    assert.equal(plain.labelLayout, undefined, 'horizontal keeps every label');
    assert.ok(look.bottom > 12, 'room for them at the bottom');
    assert.equal(look.right, 8);
    assert.equal(look.nodeAlign, 'right');
    assert.equal(look.nodeWidth, 30);
    assert.equal(look.nodeGap, 80, 'clamped');
    assert.equal(look.lineStyle.color, 'target');
    assert.equal(look.lineStyle.curveness, 0.2);
    // by depth: the palette per column in levels; boxes keep only a series' own colour
    assert.ok(Array.isArray(look.levels) && look.levels.length > 0);
    assert.deepEqual(look.levels.slice(0, 2).map((l) => l.depth), [0, 1]);
    assert.ok(look.data.filter((d) => d.name !== 'Untracked').every((d) => !d.itemStyle), 'no per-box colour');

    const one = build('sankey', series, points, { style: { sankey: { links: { color: '#ff9900' } } } }).series[0];
    assert.equal(one.lineStyle.color, '#ff9900', 'one colour for every flow');
});
