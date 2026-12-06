/**
 * What the chart card gained with Apache ECharts beyond the old card (2026.12.1):
 * raw options that merge the way ECharts reads them, per-source raw options,
 * stacking, a logarithmic axis, colours by value, marks, the zoom slider and
 * the calendar chart.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.document ??= /** @type {any} */ ({ documentElement: {} });
globalThis.getComputedStyle ??= /** @type {any} */ (() => ({ getPropertyValue: () => '' }));
const { buildChartOptions, mergeEchartsOptions } = await import('../../src/charts/chart-options-builder.js');
const { migrateChartConfig } = await import('../../src/charts/chart-config-migration.js');
const { dailyValues, dayKey } = await import('../../src/charts/echarts/families/calendar.js');

const pts = (...values) => values.map((v, i) => ({ t: i * 10, v }));
const build = (config, style = {}, series = [{ name: 'A' }], points = [pts(1, 2, 3)]) =>
    buildChartOptions({ config: { chart_type: 'line', ...config }, style, series, points });

test('mergeEchartsOptions: objects by key, lists item by item, an object over a list applies to every item', () => {
    const target = { yAxis: [{ min: 1, axisLabel: { color: 'red' } }, { min: 2 }], series: [{ id: 'a', data: [1] }] };
    mergeEchartsOptions(target, { yAxis: { max: 9 } });
    assert.deepEqual(target.yAxis, [{ min: 1, max: 9, axisLabel: { color: 'red' } }, { min: 2, max: 9 }]);
    mergeEchartsOptions(target, { yAxis: [{ min: 0 }], series: [{ smooth: false }] });
    assert.equal(target.yAxis[0].min, 0);
    assert.equal(target.yAxis[0].axisLabel.color, 'red', 'the rest of the axis stays');
    assert.equal(target.yAxis[1].min, 2);
    assert.deepEqual(target.series[0], { id: 'a', data: [1], smooth: false }, 'data kept');
    mergeEchartsOptions(target, { yAxis: [{}, {}, { min: 5 }] });
    assert.equal(target.yAxis[2].min, 5, 'extra items are added');
    const polluted = mergeEchartsOptions({}, JSON.parse('{"__proto__": {"x": 1}}'));
    assert.equal(/** @type {any} */ ({}).x, undefined);
    assert.deepEqual(polluted, {});
});

test('style.echarts_options keeps the card\'s axes and data; `series` reaches the data series only', () => {
    const o = build({}, { thresholds: [{ value: 2 }], echarts_options: { yAxis: { min: 0 }, series: { smooth: false } } });
    assert.equal(o.yAxis[0].min, 0);
    assert.ok(o.yAxis[0].axisLabel.formatter, 'the card\'s label formatter is still there');
    assert.deepEqual(o.series[0].data, [[0, 1], [10, 2], [20, 3]]);
    assert.equal(o.series[0].smooth, false);
    assert.notEqual(o.series.find(s => s.id === 'lcards-marks').smooth, false, 'the marks series is left alone');
});

test('sources[].echarts_options merge into that source\'s series alone', () => {
    const o = build({}, {}, [{ name: 'A', echarts_options: { lineStyle: { shadowBlur: 8 } } }, { name: 'B' }], [pts(1), pts(2)]);
    assert.equal(o.series[0].lineStyle.shadowBlur, 8);
    assert.equal(o.series[0].lineStyle.width, 2, 'the card\'s line style stays');
    assert.equal(o.series[1].lineStyle.shadowBlur, undefined);
});

test('stack: series with one stack name are stacked, areas fill to the series below, the axis starts at zero', () => {
    const o = build({ chart_type: 'area' }, {}, [{ name: 'A', stack: 'total' }, { name: 'B', stack: 'total' }, { name: 'C' }], [pts(1), pts(2), pts(3)]);
    assert.deepEqual(o.series.map(s => s.stack), ['total', 'total', undefined]);
    assert.equal(o.series[0].areaStyle.origin, undefined);
    assert.equal(o.series[2].areaStyle.origin, 'start');
    assert.equal(o.yAxis[0].scale, false);
});

test('migration: ApexCharts chart.stacked puts every source in one stack', () => {
    const { config, notes } = migrateChartConfig({ type: 'custom:lcards-chart', sources: [{ entity: 'sensor.a' }, { entity: 'sensor.b', stack: 'own' }], style: { chart_options: { chart: { stacked: true } } } });
    assert.deepEqual(config.sources.map(s => s.stack), ['total', 'own']);
    assert.equal(config.style, undefined);
    assert.match(notes.join(' '), /stack: total/);
});

test('yaxis[].logarithmic: a log axis (no scale fitting)', () => {
    const o = build({ yaxis: [{ id: 'p', logarithmic: true }] });
    assert.equal(o.yAxis[0].type, 'log');
    assert.equal(o.yAxis[0].scale, false);
});

test('colour by value: above/between/below keys become visualMap pieces for that series; default is the rest', () => {
    const o = build({}, {}, [{ name: 'A', color: { 'above:21': '#ff0000', 'between:20:21': '#ff9900', 'below:5': '#0000ff', default: '#00ff00' } }, { name: 'B' }], [pts(1), pts(2)]);
    assert.equal(o.visualMap.length, 1);
    const [map] = o.visualMap;
    assert.equal(map.seriesIndex, 0);
    // open bands get a far end (ECharts' line gradient needs bounded pieces)
    assert.deepEqual(map.pieces, [{ gte: 20, lte: 21, color: '#ff9900' }, { lte: 1e15, gt: 21, color: '#ff0000' }, { gte: -1e15, lt: 5, color: '#0000ff' }]);
    assert.equal(map.outOfRange.color, '#00ff00');
    assert.equal(o.series[0].lineStyle.color, undefined, 'the visualMap paints the line');
    assert.equal(o.series[0].color, '#00ff00');
    // a plain colour string is still a plain colour
    assert.equal(build({}, {}, [{ name: 'A', color: '#123456' }]).visualMap, undefined);
});

test('marks: min and max pills, the latest value, a dashed average line', () => {
    const o = build({}, {}, [{ name: 'A', marks: ['min', 'max', 'average', 'last'] }], [pts(3, 9, 1, 4)]);
    assert.deepEqual(o.series[0].markPoint.data.map(d => d.name), ['min', 'max', 'last']);
    assert.deepEqual(o.series[0].markPoint.data[2].coord, [30, 4]);
    assert.equal(o.series[0].markLine.data[0].type, 'average');
    assert.equal(build().series[0].markPoint, undefined);
});

test('style.display.zoom_slider: a slider under the chart, linked to the same zoom', () => {
    const o = build({}, { display: { zoom_slider: true } });
    assert.deepEqual(o.dataZoom.map(z => z.type), ['inside', 'slider']);
    assert.equal(o.dataZoom[0].id, 'lcards-zoom');
    assert.ok(o.grid.bottom >= 30);
    assert.equal(build().dataZoom.length, 1);
});

test('calendar: one cell per day (days with several points average), the window\'s days, weeks from the profile\'s first day', () => {
    const day = 86_400_000;
    const t0 = Date.UTC(2026, 10, 1, 12);
    assert.equal(dayKey(t0, 'UTC'), '2026-11-01');
    assert.deepEqual(dailyValues([{ t: t0, v: 2 }, { t: t0 + 3_600_000, v: 4 }, { t: t0 + day, v: 9 }, { t: t0 + day, v: 'x' }], 'UTC'), [['2026-11-01', 3], ['2026-11-02', 9]]);
    const o = buildChartOptions({
        config: { chart_type: 'calendar' }, style: {}, series: [{ name: 'Energy', unit: 'kWh' }],
        points: [[{ t: t0, v: 2 }, { t: t0 + day, v: 8 }]], span: { start: t0 - 10 * day, end: t0 + day },
        hass: { config: { time_zone: 'UTC' }, locale: { language: 'en', time_zone: 'server', first_weekday: 'monday' } }
    });
    assert.equal(o.series[0].coordinateSystem, 'calendar');
    assert.deepEqual(o.series[0].data, [['2026-11-01', 2], ['2026-11-02', 8]]);
    assert.deepEqual(o.calendar.range, ['2026-10-22', '2026-11-02']);
    assert.equal(o.calendar.firstDay, 1);
    assert.deepEqual([o.visualMap.min, o.visualMap.max], [2, 8]);
    assert.equal(o.calendar.dayLabel.nameMap[1], 'Mon');
});

test('marks on a series coloured by value take their value\'s colour', () => {
    const o = build({}, {}, [{ name: 'A', marks: ['min', 'max'], color: { 'above:5': '#ff0000', default: '#0000ff' } }], [pts(1, 9, 3)]);
    const [min, max] = o.series[0].markPoint.data;
    assert.equal(min.label.backgroundColor, '#0000ff');
    assert.equal(max.label.backgroundColor, '#ff0000');
});

test('stacked series line up: times a few ms apart snap onto the first series in the stack', () => {
    const a = [{ t: 0, v: 1 }, { t: 600_000, v: 2 }, { t: 1_200_000, v: 3 }];
    const b = a.map(p => ({ t: p.t + 7, v: p.v }));
    const o = build({ chart_type: 'column' }, {}, [{ name: 'A', stack: 's' }, { name: 'B', stack: 's' }, { name: 'C' }], [a, b, b]);
    assert.deepEqual(o.series[1].data.map(d => d[0]), [0, 600_000, 1_200_000]);
    assert.deepEqual(o.series[2].data.map(d => d[0]), [7, 600_007, 1_200_007], 'not stacked: untouched');
});

// values in no band were left undrawn when the map had no default
test('colour by value without a default: the other values take the series colour', () => {
    const o = build({}, { colors: { series: ['#123456'] } }, [{ name: 'A', color: { 'below:10': '#0000ff' } }], [pts(5, 15)]);
    assert.equal(o.visualMap[0].outOfRange.color, '#123456');
});
