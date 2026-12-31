/**
 * chart-options-builder: the ECharts option per chart type, window axis,
 * theme defaults, marks, zoom and raw options. Shared by the card, the studio
 * and the docs' live demos.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

// CSS variables resolve to their fallback: no theme is loaded in node. These
// stubs must exist before the module loads, hence the dynamic import.
globalThis.document ??= { documentElement: {} };
globalThis.getComputedStyle ??= () => ({ getPropertyValue: () => '' });
const { buildChartOptions, windowAxis, chartStyleDefaults, isChartTypeSupported, expandCssVars } =
    await import('../../src/charts/chart-options-builder.js');
const { MARKS_SERIES_ID } = await import('../../src/charts/echarts/style.js');

const series = [{ name: 'A' }, { name: 'B', type: 'column' }];
const points = [[{ t: 1, v: 3 }, { t: 2, v: 4 }], [{ t: 1, v: 7 }]];

test('time charts get [t, v] data, stable ids and per-series type (column -> bar)', () => {
    const opts = buildChartOptions({ config: { chart_type: 'line' }, style: {}, series, points });
    assert.deepEqual(opts.series[0].data, [[1, 3], [2, 4]]);
    assert.equal(opts.series[0].id, 's0');
    assert.equal(opts.series[0].type, 'line');
    assert.equal(opts.series[1].type, 'bar');
    assert.equal(opts.series[1].id, 's1');
});

test('area series fill to the axis; a non-number value is a gap', () => {
    const opts = buildChartOptions({ config: { chart_type: 'area' }, style: {}, series: [{ name: 'A' }], points: [[{ t: 1, v: 3 }, { t: 2, v: 'unavailable' }]] });
    assert.equal(opts.series[0].areaStyle.origin, 'start');
    assert.deepEqual(opts.series[0].data, [[1, 3], [2, null]]);
});

test('windowAxis only applies to datetime time charts', () => {
    const span = { start: 10, end: 20 };
    assert.deepEqual(windowAxis({ chart_type: 'line' }, span), { min: 10, max: 20 });
    assert.deepEqual(windowAxis({ chart_type: 'pie' }, span), {});
    // Horizontal bars: min/max would clamp the value axis and hide every bar.
    assert.deepEqual(windowAxis({ chart_type: 'bar' }, span), {});
    assert.deepEqual(windowAxis({ chart_type: 'line', xaxis_type: 'category' }, span), {});
    const opts = buildChartOptions({ config: { chart_type: 'line' }, style: {}, series, points, span });
    assert.equal(opts.xAxis.min, 10);
    assert.equal(opts.xAxis.max, 20);
});

test('chartStyleDefaults maps components.chart tokens to style', () => {
    const tokens = { 'components.chart.colors': ['#f90'], 'components.chart.gridColor': '#333', 'components.chart.fontSize': 11 };
    assert.deepEqual(chartStyleDefaults(p => tokens[p]), {
        colors: { series: ['#f90'], grid: '#333' },
        typography: { font_size: 11 }
    });
});

// the 2026-12-06 upgrade test: theme.mode light kept the theme's light axis colour, so
// the axis labels stayed light on a light card
test('chartStyleDefaults: with theme.mode light the theme axis colour is left to light mode', () => {
    const tokens = { 'components.chart.axisColor': '#cccccc' };
    assert.deepEqual(chartStyleDefaults(p => tokens[p]).colors.axis, { x: '#cccccc', y: '#cccccc' });
    assert.equal(chartStyleDefaults(p => tokens[p], { theme: { mode: 'light' } }).colors, undefined);
    const light = buildChartOptions({ config: { chart_type: 'line' }, style: { theme: { mode: 'light' } }, series, points });
    const label = light.yAxis[0]?.axisLabel?.color ?? light.yAxis.axisLabel?.color;
    assert.match(String(label), /text-dark|#000000/);
});

test('time charts default to a time x-axis without xaxis_type; category and numeric on request', () => {
    const opts = buildChartOptions({ config: { chart_type: 'column' }, style: {}, series, points });
    assert.equal(opts.xAxis.type, 'time');
    const cat = buildChartOptions({ config: { chart_type: 'line', xaxis_type: 'category' }, style: {}, series, points });
    assert.equal(cat.xAxis.type, 'category');
    // values line up by category (the union of every series' times)
    assert.deepEqual(cat.series[0].data, [3, 4]);
    assert.deepEqual(cat.series[1].data, [7, null]);
    const num = buildChartOptions({ config: { chart_type: 'scatter', xaxis_type: 'numeric' }, style: {}, series, points });
    assert.equal(num.xAxis.type, 'value');
});

test('horizontal bars: a category y axis (one time label per bar), the value axis along x, no window', () => {
    const opts = buildChartOptions({ config: { chart_type: 'bar' }, style: {}, series: [{ name: 'a' }], points: [[{ t: 1, v: 2 }]], span: { start: 0, end: 10 } });
    assert.equal(opts.yAxis.type, 'category');
    assert.equal(opts.yAxis.min, undefined);
    assert.equal(opts.xAxis[0].type, 'value');
    assert.equal(opts.series[0].type, 'bar');
});

test('thresholds and the zero line ride on the marks series, which has no data and no legend entry', () => {
    const opts = buildChartOptions({
        config: { chart_type: 'line' },
        style: { zero_line: true, thresholds: [{ value: 25, label: 'High', color: '#ff0000', dash: true }] },
        series, points
    });
    const marks = opts.series.find(s => s.id === MARKS_SERIES_ID);
    assert.ok(marks);
    assert.deepEqual(marks.data, []);
    assert.deepEqual(marks.markLine.data.map(l => l.yAxis), [0, 25]);
    assert.equal(marks.markLine.data[1].label.formatter, 'High');
    assert.deepEqual(marks.markLine.data[1].lineStyle.type, [4, 4]);
    assert.deepEqual(opts.legend.data, ['A', 'B']);
    // no thresholds, no marks series
    const plain = buildChartOptions({ config: { chart_type: 'line' }, style: {}, series, points });
    assert.equal(plain.series.some(s => s.id === MARKS_SERIES_ID), false);
});

test('the value axis stretches to every threshold and the zero line, and back when they go', () => {
    const axis = (style, config = { chart_type: 'line' }) => {
        const y = buildChartOptions({ config, style, series, points }).yAxis;
        return Array.isArray(y) ? y[0] : y;
    };
    const lines = axis({ zero_line: true, thresholds: [{ value: 25 }, { value: -3 }] });
    assert.equal(lines.dataMin, -3);
    assert.equal(lines.dataMax, 25);
    // room above the highest line for its label
    assert.deepEqual(lines.boundaryGap, [0, '8%']);
    // null rather than missing: a merge update must undo the last stretch
    const none = axis({});
    assert.equal(none.dataMin, null);
    assert.equal(none.dataMax, null);
    assert.deepEqual(none.boundaryGap, [0, 0]);
    // a logarithmic axis has no 0 or below
    const log = axis({ zero_line: true, thresholds: [{ value: 100 }] }, { chart_type: 'line', yaxis: [{ logarithmic: true }] });
    assert.equal(log.dataMin, 100);
    // a horizontal bar chart draws no lines
    const bar = buildChartOptions({ config: { chart_type: 'bar' }, style: { thresholds: [{ value: 25 }] }, series, points });
    assert.equal(bar.xAxis[0].dataMin, undefined);
});

test('time charts can zoom (inside dataZoom, ctrl+wheel); the toolbox is invisible unless style.display.toolbar', () => {
    const opts = buildChartOptions({ config: { chart_type: 'line' }, style: {}, series, points });
    assert.equal(opts.dataZoom[0].type, 'inside');
    assert.equal(opts.dataZoom[0].zoomOnMouseWheel, 'ctrl');
    assert.equal(opts.dataZoom[0].moveOnMouseMove, false);
    assert.equal(opts.toolbox.iconStyle.opacity, 0);
    const shown = buildChartOptions({ config: { chart_type: 'line' }, style: { display: { toolbar: true } }, series, points });
    assert.ok(shown.toolbox.feature.myResetZoom);
    assert.equal(shown.toolbox.feature.restore, undefined, 'restore would put back the first data');
    assert.ok(shown.toolbox.feature.saveAsImage);
    // category axes don't zoom
    const cat = buildChartOptions({ config: { chart_type: 'bar' }, style: {}, series, points });
    assert.equal(cat.dataZoom, undefined);
});

test('style.echarts_options is merged last, with its colours made concrete', () => {
    const opts = buildChartOptions({
        config: { chart_type: 'line' },
        style: { echarts_options: { yAxis: [{ min: 0, max: 100 }], backgroundColor: 'var(--nope, #123456)' } },
        series, points
    });
    assert.equal(opts.yAxis[0].min, 0);
    assert.equal(opts.yAxis[0].max, 100);
    assert.equal(opts.backgroundColor, '#123456');
});

test('sync_group: a fixed label column so every member plots from the same x', () => {
    const opts = buildChartOptions({ config: { chart_type: 'line', sync_group: 'g' }, style: {}, series, points });
    assert.equal(opts.grid.left, 68);
    assert.equal(opts.grid.outerBoundsMode, 'none');
    const wide = buildChartOptions({ config: { chart_type: 'line', sync_group: 'g' }, style: { yaxis: { labels: { width: 90 } } }, series, points });
    assert.equal(wide.grid.left, 98);
});

test('chart types this build draws', () => {
    for (const type of ['line', 'area', 'column', 'bar', 'scatter']) assert.ok(isChartTypeSupported(type), type);
});

test('expandCssVars: canvas fonts get the variables expanded (fallbacks without a DOM)', () => {
    assert.equal(expandCssVars("var(--lcars-font, var(--x, 'Antonio')), sans-serif", null), "'Antonio', sans-serif");
    assert.equal(expandCssVars('Roboto', null), 'Roboto');
    const opts = buildChartOptions({ config: { chart_type: 'line' }, style: { typography: { font_family: "var(--f, 'Antonio')" } }, series, points });
    assert.equal(opts.textStyle.fontFamily, "'Antonio'");
});

// 2026-12-05: a 3D skyline of every entity in an area threw on the area's switches
// (a source with no numbers). Every chart type must draw with such sources.
test('every chart type builds with sources that have no numbers, or none at all', async () => {
    const { VALID_CHART_TYPES } = await import('../../src/charts/chart-types.js');
    const H = 3_600_000;
    const now = Date.UTC(2026, 11, 5, 12);
    const numbers = Array.from({ length: 48 }, (_, i) => ({ t: now - (48 - i) * H, v: 20 + (i % 5) }));
    const text = [{ t: now - 5 * H, v: 'on' }, { t: now - 2 * H, v: 'off' }];
    const cases = {
        'no numbers': [text, text, text],
        'nothing': [[], [], []],
        'mixed': [numbers, text, [], numbers]
    };
    for (const chart_type of VALID_CHART_TYPES) {
        for (const [label, pts] of Object.entries(cases)) {
            const srcs = pts.map((_, i) => ({ name: `S${i}`, entity: `sensor.s${i}`, from: 'A', to: `B${i}` }));
            assert.doesNotThrow(() => buildChartOptions({ config: { chart_type, graph_span: '2d' }, style: {}, series: srcs, points: pts, now }), `${chart_type}, ${label}`);
        }
    }
});

// ApexCharts' offsetY moved labels down; it upgrades to offset_y, which must too (ECharts' offset y is down)
test('the number over the highest value has room above the plot', () => {
    const top = (data_labels, chart_type = 'column') => buildChartOptions({ config: { chart_type }, style: { data_labels }, series, points }).grid.top;
    assert.equal(top({ show: false }), 12);
    assert.ok(top({ show: true, font_size: 20 }) >= 20 + 5, `${top({ show: true, font_size: 20 })}`);
    // (a bar's numbers stand beside it)
    assert.equal(top({ show: true, font_size: 20 }, 'bar'), 12);
});

test('a positive data_labels.offset_y moves the labels down', () => {
    const opts = buildChartOptions({ config: { chart_type: 'line' }, style: { data_labels: { show: true, offset_y: 6 } }, series, points });
    assert.deepEqual(opts.series[0].label.offset, [0, 6]);
});

test('names with no mark at the top are a title: one line over the plot, at the plot\'s own edge, with the range beside it', () => {
    const at = (style) => buildChartOptions({ config: { chart_type: 'line', sync_group: 'g' }, style: { typography: { font_size: 16 }, yaxis: { labels: { show: false, width: 18 }, show_range: true }, legend: { show: true, position: 'top', align: 'left', font_size: 16, ...style } }, series: [{ name: 'A' }], points: [[{ t: 1, v: 1 }, { t: 2, v: 3 }]] });
    const title = at({ show_icon: false }), marks = at({});
    // the line stands clear of the plot, and takes less room than a legend with its marks
    assert.deepEqual([title.legend.top, title.legend.left, title.grid.top], [0, title.grid.left, 25]);
    assert.ok(title.grid.top > title.legend.textStyle.fontSize && title.grid.top < marks.grid.top);
    assert.deepEqual([title.lcardsNotes.above, marks.lcardsNotes.above], [true, false]);
});

test('style.legend.text_transform: the legend writes the names in that case, the series keep their own', () => {
    const at = (legend, config = {}) => buildChartOptions({ config: { chart_type: 'line', ...config }, style: { legend: { show: true, ...legend } }, series: [{ name: 'Wind speed (north-east)' }, { name: 'été' }], points: [[{ t: 1, v: 1 }], [{ t: 1, v: 2 }]] });
    const shown = (opts) => opts.legend.data.map((d) => (opts.legend.formatter ?? ((n) => n))(d.name ?? d));
    assert.deepEqual(shown(at({ text_transform: 'uppercase' })), ['WIND SPEED (NORTH-EAST)', 'ÉTÉ']);
    assert.deepEqual(shown(at({ text_transform: 'lowercase' })), ['wind speed (north-east)', 'été']);
    assert.deepEqual(shown(at({ text_transform: 'capitalize' })), ['Wind Speed (North-East)', 'Été']);
    // none, unset and a word that is no case: the names as they are, with no formatter at all
    for (const legend of [{}, { text_transform: 'none' }, { text_transform: 'shout' }]) assert.equal(at(legend).legend.formatter, undefined);
    // the series are named as before: the tooltip and a tap on the legend go by the name
    const upper = at({ text_transform: 'uppercase' });
    assert.deepEqual(upper.series.filter((s) => s.name).map((s) => s.name).slice(0, 2), ['Wind speed (north-east)', 'été']);
    assert.deepEqual(upper.legend.data.map((d) => d.name ?? d), ['Wind speed (north-east)', 'été']);
    // names with no mark (a pane's title) too
    assert.deepEqual(shown(at({ text_transform: 'uppercase', show_icon: false, position: 'top' })), ['WIND SPEED (NORTH-EAST)', 'ÉTÉ']);
    // the legend of gauge rings carries the value after the name
    const gauge = buildChartOptions({ config: { chart_type: 'radialBar' }, style: { legend: { show: true, text_transform: 'uppercase' } }, series: [{ name: 'Attic' }, { name: 'Office' }], points: [[{ t: 1, v: 40 }], [{ t: 1, v: 60 }]] });
    assert.match(gauge.legend.formatter('Attic'), /^ATTIC: /);
});

test('a legend inside the plot: in its top left corner, and the plot keeps the room', () => {
    const series = [{ name: 'A' }, { name: 'B' }];
    const points = [[{ t: 1, v: 1 }], [{ t: 1, v: 2 }]];
    const at = (style, config = {}) => buildChartOptions({ config: { chart_type: 'line', ...config }, style, series, points });
    const top = at({ legend: { show: true, position: 'top' } });
    const inside = at({ legend: { show: true, position: 'inside' } });
    const none = at({ legend: { show: false } });
    // no room is taken: the plot starts where it does without a legend
    assert.equal(inside.grid.top, none.grid.top);
    assert.ok(top.grid.top > inside.grid.top);
    assert.equal(inside.legend.show, true);
    assert.deepEqual([inside.legend.left, inside.legend.top], [inside.grid.left + 4, inside.grid.top - 4]);
    // in a sync_group the plot's left edge is fixed, and the legend stands at it
    const synced = at({ legend: { show: true, position: 'inside' }, yaxis: { labels: { width: 44 } } }, { sync_group: 'g' });
    assert.deepEqual([synced.grid.left, synced.legend.left], [52, 56]);
    // at the right with align
    const right = at({ legend: { show: true, position: 'inside', align: 'right' } });
    assert.deepEqual([right.legend.left, right.legend.right], [null, right.grid.right + 4]);
});
