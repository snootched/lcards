/**
 * The chart families beyond line/area/bar (2026.12.1, Apache ECharts): pie,
 * donut, polar area, gauges, radar, heatmap, treemap, range area, candlestick
 * and box plot. Each builds a pure ECharts option; these check what each draws
 * and that the user's style wins over the type's defaults.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.document ??= /** @type {any} */ ({ documentElement: {} });
globalThis.getComputedStyle ??= /** @type {any} */ (() => ({ getPropertyValue: () => '' }));
const { buildChartOptions, isChartTypeSupported } = await import('../../src/charts/chart-options-builder.js');
const { VALID_CHART_TYPES } = await import('../../src/charts/chart-types.js');
const { arcExtent } = await import('../../src/charts/echarts/families/gauge.js');
const { fitRadar } = await import('../../src/charts/echarts/families/radar.js');

const three = [{ name: 'A' }, { name: 'B' }, { name: 'C' }];
const latest = [[{ t: 1, v: 10 }, { t: 2, v: 20 }], [{ t: 1, v: 30 }], [{ t: 1, v: 'unavailable' }]];
const build = (chartType, style = {}, extra = {}) => buildChartOptions({ config: { chart_type: chartType }, style, series: three, points: latest, size: [600, 300], ...extra });

test('every chart type has a builder', () => {
    for (const type of VALID_CHART_TYPES) assert.ok(isChartTypeSupported(type), type);
});

test('pie and donut: each source\'s latest value as a slice; donut has a hole; legend on by default', () => {
    const pie = build('pie');
    assert.deepEqual(pie.series[0].data.map(d => [d.name, d.value]), [['A', 20], ['B', 30], ['C', 0]]);
    assert.equal(pie.series[0].radius[0], 0);
    assert.equal(pie.legend.show, true);
    const donut = build('donut');
    assert.ok(donut.series[0].radius[0] > 0);
    assert.equal(build('pie', { legend: { show: false } }).legend.show, false);
});

test('polarArea: a rose; the user style wins over the type defaults, which apply when nothing is set', () => {
    const own = build('polarArea', { stroke: { width: 5 }, colors: { stroke: ['#123456'], legend: { default: '#abcdef' } }, fill: { opacity: 0.3 }, legend: { font_size: 20 } });
    assert.equal(own.series[0].roseType, 'area');
    assert.equal(own.series[0].itemStyle.borderWidth, 5);
    assert.equal(own.series[0].itemStyle.borderColor, '#123456');
    assert.equal(own.series[0].data[0].itemStyle.opacity, 0.3);
    assert.equal(own.legend.textStyle.fontSize, 20);
    assert.equal(own.legend.textStyle.color, '#abcdef');
    const plain = build('polarArea');
    assert.equal(plain.series[0].itemStyle.borderWidth, 2);
    assert.equal(plain.series[0].itemStyle.borderColor, '#000000');
    assert.equal(plain.series[0].data[0].itemStyle.opacity, 0.8);
    assert.equal(plain.legend.textStyle.fontSize, 14);
});

test('radialBar: ApexCharts angles (clockwise from the top) become ECharts angles; 0 means the top', () => {
    const half = build('radialBar');
    assert.equal(half.series[0].startAngle, 180);
    assert.equal(half.series[0].endAngle, 0);
    const top = build('radialBar', { gauge: { start_angle: 0, end_angle: 0 } });
    assert.equal(top.series[0].startAngle, 90);
    assert.equal(top.series[0].endAngle, 90);
    const wide = build('radialBar', { gauge: { start_angle: -135, end_angle: 135, hollow: 30 } });
    assert.equal(wide.series[0].startAngle, 225);
    assert.equal(wide.series[0].endAngle, -45);
    // the ring band is 70% of the radius, shared by three rings
    assert.ok(Math.abs(wide.series[0].axisLine.lineStyle.width - wide.series[0].radius * 0.7) < 0.01);
});

test('radialBar: one ring per source; the legend carries the values (an empty pie lists them); percent format; total', () => {
    const o = build('radialBar', { gauge: { percent: true, total: true } });
    assert.deepEqual(o.series[0].data.map(d => d.value), [20, 30, 0]);
    assert.equal(o.series[0].progress.overlap, false);
    assert.equal(o.legend.show, true);
    assert.equal(o.legend.formatter('B'), 'B: 30%');
    assert.deepEqual(o.series[1].data.map(d => d.name), ['A', 'B', 'C']);
    assert.deepEqual(o.series[1].radius, [0, 0]);
    // a sum of percents is a plain sum (a "129%" total read as a share)
    assert.match(o.graphic[0].style.text, /^TOTAL\n50$/);
    // one gauge: name and value in the middle, no legend
    const one = buildChartOptions({ config: { chart_type: 'radialBar' }, style: {}, series: [{ name: 'A' }], points: [latest[0]], size: [600, 300] });
    assert.equal(one.series[0].title.show, true);
    assert.equal(one.series[0].detail.show, true);
    assert.equal(one.legend.show, false);
});

test('arcExtent: the box a gauge arc needs', () => {
    const half = arcExtent(-90, 90);
    assert.deepEqual([half.minX, half.maxX, half.minY].map(n => Math.round(n * 100) / 100), [-1, 1, -1]);
    assert.ok(Math.abs(half.maxY) < 1e-9);
    const full = arcExtent(-180, 180);
    assert.ok(full.maxY > 0.99);
});

test('radar: one spoke per source on a shared scale, fitted to the card', () => {
    const o = build('radar');
    assert.deepEqual(o.radar.indicator.map(i => i.name), ['A', 'B', 'C']);
    assert.ok(o.radar.indicator.every(i => i.max === o.radar.indicator[0].max && i.max >= 30));
    assert.deepEqual(o.series[0].data[0].value, [20, 30, 0]);
    const fit = fitRadar({ width: 900, height: 312 }, ['Toronto', 'Bathroom', 'Bedroom'], 12, true);
    assert.ok(fit.radius > 120, `radius ${fit.radius}`);
    assert.ok(fit.offsetY > 0, 'a triangle moves down to stay centred');
    assert.equal(fitRadar({ width: 900, height: 312 }, ['a', 'b'], 12, true), null);
});

test('treemap: value bands colour the tiles unless a source has its own; data_labels.show false hides the labels', () => {
    const o = buildChartOptions({ config: { chart_type: 'treemap' }, style: {}, series: [{ name: 'A' }, { name: 'B', color: '#123456' }], points: [[{ t: 1, v: 80 }], [{ t: 1, v: 10 }]] });
    assert.equal(o.series[0].data[0].itemStyle.color.toLowerCase(), '#cc6666');
    assert.equal(o.series[0].data[1].itemStyle.color, '#123456');
    assert.equal(o.series[0].label.show, true);
    assert.equal(build('treemap', { data_labels: { show: false } }).series[0].label.show, false);
});

test('heatmap: a row per source along the time axis, cells shaded by value within their row', () => {
    const o = buildChartOptions({ config: { chart_type: 'heatmap' }, style: { colors: { series: ['#ff0000'] } }, series: [{ name: 'A' }], points: [[{ t: 0, v: 1 }, { t: 10, v: 5 }, { t: 20, v: 3 }]], span: { start: 0, end: 30 } });
    assert.equal(o.xAxis.type, 'time');
    assert.deepEqual(o.yAxis[0].data, ['A']);
    // each row's own scale, lowest to highest, at its right end
    assert.deepEqual(o.yAxis[1].data, ['1–5']);
    assert.equal(o.series[0].type, 'custom');
    assert.deepEqual(o.series[0].data.map(d => d.value), [[0, 0, 10, 1], [0, 10, 20, 5], [0, 20, 30, 3]]);
    assert.ok(o.dataZoom, 'zooms with the others');
});

const array = (values) => [[...values.map((v, i) => ({ t: i * 10, v }))]];

test('rangeArea: the band stacks max - min on the min line; its tooltip shows min to max', () => {
    const o = buildChartOptions({ config: { chart_type: 'rangeArea' }, style: {}, series: [{ name: 'T' }], points: array([[1, 4], [2, 6]]) });
    const [low, band] = o.series;
    assert.equal(low.id, 's0-low');
    assert.deepEqual(low.data, [[0, 1], [10, 2]]);
    assert.deepEqual(band.data, [[0, 3], [10, 4]]);
    assert.equal(low.stack, band.stack);
    assert.equal(band.areaStyle.opacity, 0.35);
    assert.equal(band.smooth, false, 'straight by default');
    const tip = o.tooltip.formatter([{ seriesId: 's0', dataIndex: 1, value: [10, 4], marker: '' }]);
    assert.match(tip, /2 – 6/);
    assert.deepEqual(o.legend.data, ['T']);
});

test('candlestick: [first, max, min, last] drawn as open/close/low/high; one series in the status colours, several in their own', () => {
    const o = buildChartOptions({ config: { chart_type: 'candlestick' }, style: {}, series: [{ name: 'T' }], points: array([[1, 9, 0, 5]]) });
    assert.deepEqual(o.series[0].data, [[0, 1, 5, 0, 9]]);
    assert.equal(o.series[0].itemStyle.color.toLowerCase(), '#99cc99');
    assert.equal(o.series[0].itemStyle.color0.toLowerCase(), '#cc6666');
    const own = buildChartOptions({ config: { chart_type: 'candlestick' }, style: { colors: { candlestick: { up: '#00ff00', down: '#ff00ff' } } }, series: [{ name: 'T' }], points: array([[1, 9, 0, 5]]) });
    assert.equal(own.series[0].itemStyle.color, '#00ff00');
    assert.equal(own.series[0].itemStyle.color0, '#ff00ff');
    const two = buildChartOptions({ config: { chart_type: 'candlestick' }, style: { colors: { series: ['#ff9900', '#9999ff'] } }, series: [{ name: 'A' }, { name: 'B' }], points: [array([[1, 9, 0, 5]])[0], array([[1, 9, 0, 5]])[0]] });
    assert.equal(two.series[1].itemStyle.color, '#9999ff');
    assert.notEqual(two.series[1].itemStyle.color0, '#9999ff');
});

test('candlestick and boxPlot: data labels write the highest over and the lowest under each, with room for them; marks: average is a line over the whole window', () => {
    const days = [{ t: 0, v: [2, 9, 1, 5], avg: 4, held: 3 }, { t: 1, v: [5, 6, -0.3, 3], avg: 8, held: 1 }, { t: 2, v: null }];
    const draw = (chart_type, style, marks) => buildChartOptions({ config: { chart_type }, style, series: [{ name: 'T', marks }], points: [days] });
    const full = draw('candlestick', { data_labels: { show: true }, yaxis: { decimals: 0 } }, ['average']);
    const candle = full.series.find((s) => s.type === 'candlestick');
    assert.deepEqual(candle.markPoint.data.map((d) => [d.coord, d.label.position, d.label.formatter]), [[[0, 9], 'top', '9'], [[0, 1], 'bottom', '1'], [[1, 6], 'top', '6'], [[1, -0.3], 'bottom', '0']]);
    // 4 for three parts of the time and 8 for one
    assert.equal(candle.markLine.data[0].yAxis, 5);
    const axis = [full.yAxis].flat()[0];
    assert.deepEqual([axis.min({ min: 0, max: 54 }), axis.max({ min: 0, max: 54 }), axis.min({ min: 3, max: 3 })], [-10, 65, 2.5]);
    // neither asked for: neither drawn, and the scale is the chart's own
    const plain = draw('candlestick', {}, undefined), bare = plain.series.find((s) => s.type === 'candlestick');
    assert.deepEqual([bare.markPoint, bare.markLine, typeof [plain.yAxis].flat()[0].min], [undefined, undefined, 'undefined']);
    // the user's own ends win
    const own = buildChartOptions({ config: { chart_type: 'candlestick', yaxis: [{ min: -5 }] }, style: { data_labels: { show: true } }, series: [{ name: 'T' }], points: [days] });
    assert.equal([own.yAxis].flat()[0].min, -5);
    assert.equal(draw('boxPlot', { data_labels: { show: true } }).series.find((s) => s.type === 'boxplot').markPoint.data.length, 4);
});

test('surface and bar3D: with no readings yet there is still a sheet to draw', () => {
    const option = buildChartOptions({ config: { chart_type: 'surface' }, style: {}, series: [{ name: 'T' }], points: [[]] });
    const sheet = option.series.find((s) => s.type === 'surface');
    assert.deepEqual([sheet.dataShape, sheet.data.length], [[1, 24], 24]);
    assert.doesNotThrow(() => buildChartOptions({ config: { chart_type: 'bar3D' }, style: {}, series: [{ name: 'T' }], points: [[]] }));
});

test('boxPlot: the five numbers as ECharts wants them; the user stroke wins; style.box_plot.color colours the boxes', () => {
    const own = buildChartOptions({ config: { chart_type: 'boxPlot' }, style: { stroke: { width: 4 }, colors: { stroke: ['#123456'] }, box_plot: { color: '#00ff00' } }, series: [{ name: 'T' }], points: array([[1, 2, 3, 4, 5]]) });
    assert.deepEqual(own.series[0].data, [[0, 1, 2, 3, 4, 5]]);
    assert.equal(own.series[0].itemStyle.borderWidth, 4);
    assert.equal(own.series[0].itemStyle.borderColor, '#123456');
    assert.match(own.series[0].itemStyle.color, /rgba\(0,\s*255,\s*0/);
    const plain = buildChartOptions({ config: { chart_type: 'boxPlot' }, style: {}, series: [{ name: 'T' }], points: array([[1, 2, 3, 4, 5]]) });
    assert.equal(plain.series[0].itemStyle.borderWidth, 2);
});

// walkthrough 2: a highest value of 100 put the radar's rim at 200
test('radar: the automatic rim is the next round step at or above the highest value', async () => {
    const { niceMax } = await import('../../src/charts/echarts/families/radar.js');
    assert.deepEqual([100, 96, 77, 23, 1.7, 0].map((v) => niceMax([v])), [100, 100, 80, 24, 1.8, 1]);
});

test('a time past a series\' data: that series is left out of the popup, and a popup with no series says nothing', () => {
    // one series to 30, one to 60 (a recording that ends now, a forecast that goes on)
    const points = [[0, 10, 20, 30].map((t) => ({ t, v: 1 })), [0, 10, 20, 30, 40, 50, 60].map((t) => ({ t, v: 2 }))];
    const o = buildChartOptions({ config: { chart_type: 'line' }, style: {}, series: [{ name: 'Recorded' }, { name: 'Forecast' }], points });
    const at = (time) => o.tooltip.formatter([
        { seriesId: 's0', dataIndex: 3, value: [30, 1], axisValue: 30, pointerTime: time, marker: '' },
        { seriesId: 's1', dataIndex: 5, value: [50, 2], axisValue: 50, pointerTime: time, marker: '' }
    ]);
    assert.match(at(25), /Recorded/);
    assert.match(at(38), /Recorded/, 'within a gap of its last point it still holds');
    assert.doesNotMatch(at(55), /Recorded/);
    assert.match(at(55), /Forecast/);
    assert.equal(at(90), '');
});
