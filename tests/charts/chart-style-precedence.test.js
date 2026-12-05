/**
 * Chart card bugs found by the D2 docs audit (2026-11-07):
 * - a registered card default (xaxis_type) masqueraded as a user choice, so
 *   horizontal bars got a datetime axis on a real dashboard;
 * - `||` turned 0 into the default for gauge angles and threshold opacity/width;
 * - chart-type defaults were merged over the user's style;
 * - style.formatters.yaxis_label was lost when yaxis: is a list;
 * - schema defaults and placement that did not match the code.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

// CSS variables resolve to their fallback: no theme is loaded in node. These
// stubs must exist before the module loads, hence the dynamic import.
globalThis.document ??= { documentElement: {} };
globalThis.getComputedStyle ??= () => ({ getPropertyValue: () => '' });
const { buildChartOptions, CHART_CARD_DEFAULTS } = await import('../../src/charts/chart-options-builder.js');
const { MARKS_SERIES_ID } = await import('../../src/charts/echarts/style.js');
const { deepMerge } = await import('../../src/utils/deepMerge.js');
const { getChartSchema } = await import('../../src/cards/schemas/chart-schema.js');

const one = [{ name: 'a' }];
const onePoints = [[{ t: 1, v: 2 }]];
/** The ECharts option for a style on a chart type. */
const gen = (style, { chartType = style.chart_type ?? 'line', series = one, points = onePoints, config = {} } = {}) =>
    buildChartOptions({ config: { chart_type: chartType, ...config }, style, series, points });

test('bar charts get a category axis after the card defaults are merged (as on a dashboard)', () => {
    // CoreConfigManager merges the registered defaults under the user config.
    const config = deepMerge(deepMerge({}, CHART_CARD_DEFAULTS), { chart_type: 'bar' });
    const opts = buildChartOptions({ config, style: {}, series: one, points: onePoints });
    assert.equal(opts.yAxis.type, 'category');
    // Other time charts still get the time axis, and an explicit choice wins.
    const line = deepMerge(deepMerge({}, CHART_CARD_DEFAULTS), {});
    assert.equal(buildChartOptions({ config: line, style: {}, series: one, points: [[]] }).xAxis.type, 'time');
    const own = deepMerge(deepMerge({}, CHART_CARD_DEFAULTS), { chart_type: 'bar', xaxis_type: 'datetime' });
    assert.equal(buildChartOptions({ config: own, style: {}, series: one, points: [[]] }).yAxis.type, 'time');
});

test('threshold opacity 0 and width 0 are kept; unset values default to 0.7 and 2', () => {
    const o = gen({ thresholds: [{ value: 1, opacity: 0, width: 0 }, { value: 2 }] });
    const lines = o.series.find(s => s.id === MARKS_SERIES_ID).markLine.data;
    assert.equal(lines[0].lineStyle.opacity, 0);
    assert.equal(lines[0].lineStyle.width, 0);
    assert.equal(lines[1].lineStyle.opacity, 0.7);
    assert.equal(lines[1].lineStyle.width, 2);
});

test('scatter: the user style wins over the type defaults, which apply when nothing is set', () => {
    const own = gen({
        chart_type: 'scatter',
        data_labels: { show: true },
        markers: { stroke: { width: 3 } },
        grid: { stroke_dash_array: 0 },
        colors: { grid: '#123456', legend: { default: '#abcdef' } },
        legend: { font_size: 20 }
    });
    assert.equal(own.series[0].label.show, true);
    assert.equal(own.series[0].itemStyle.borderWidth, 3);
    assert.equal(own.yAxis[0].splitLine.lineStyle.type, 'solid');
    assert.equal(own.yAxis[0].splitLine.lineStyle.color, '#123456');
    assert.equal(own.legend.textStyle.fontSize, 20);
    assert.equal(own.legend.textStyle.color, '#abcdef');
    const items = gen({ chart_type: 'scatter', colors: { legend: { items: ['#111111', '#222222'] } } }, { series: [{ name: 'a' }, { name: 'b' }], points: [[], []] });
    assert.deepEqual(items.legend.data.map(d => d.textStyle.color), ['#111111', '#222222']);

    const plain = gen({ chart_type: 'scatter' });
    assert.equal(plain.series[0].label.show, false);
    assert.equal(plain.series[0].itemStyle.borderWidth, 0);
    assert.equal(plain.series[0].symbolSize, 12);
    assert.deepEqual(plain.yAxis[0].splitLine.lineStyle.type, [4, 4]);
    assert.equal(plain.legend.textStyle.fontSize, 14);
});

test('legend colours: colors.legend.default colours the legend', () => {
    assert.equal(gen({ colors: { legend: { default: '#abcdef' } } }).legend.textStyle.color, '#abcdef');
});

test('style.formatters.yaxis_label applies to every axis when yaxis: is a list', () => {
    const o = gen(
        { formatters: { yaxis_label: '{value} u' } },
        { series: [{ name: 'A' }, { name: 'B', yaxis_id: 'b' }], points: [[], []], config: { yaxis: [{ id: 'a' }, { id: 'b', opposite: true }] } }
    );
    assert.equal(o.yAxis.length, 2);
    assert.equal(o.yAxis[0].axisLabel.formatter(3), '3 u');
    assert.equal(o.yAxis[1].axisLabel.formatter(4.25), '4.3 u');
    assert.equal(o.yAxis[1].position, 'right');
    assert.equal(o.series[1].yAxisIndex, 1);
    // A single axis keeps working.
    assert.equal(gen({ formatters: { yaxis_label: '{value} u' } }).yAxis[0].axisLabel.formatter(3), '3 u');
});

test('per-series colour, width, curve and dash win over style.stroke; monochrome shades one colour', () => {
    const o = gen({ stroke: { width: 2, curve: 'smooth' } }, {
        series: [{ name: 'a', color: '#ff0000', stroke_width: 5, curve: 'stepline', stroke_dash: 3 }, { name: 'b' }],
        points: [[], []]
    });
    assert.equal(o.series[0].color, '#ff0000');
    assert.equal(o.series[0].lineStyle.width, 5);
    assert.equal(o.series[0].step, 'end');
    assert.deepEqual(o.series[0].lineStyle.type, [3, 3]);
    assert.equal(o.series[1].lineStyle.width, 2);
    assert.equal(o.series[1].smooth, true);
    const mono = gen({ theme: { monochrome: { enabled: true, color: '#ff9900' } } }, { series: [{ name: 'a' }, { name: 'b' }], points: [[], []] });
    assert.equal(mono.series[0].color.toLowerCase(), '#ff9900');
    assert.notEqual(mono.series[1].color.toLowerCase(), '#ff9900');
});

test('gradient fills fade from the line down; opacity_from and opacity_to set the ends', () => {
    const o = gen({ chart_type: 'area', colors: { series: ['#ff0000'] }, fill: { type: 'gradient', gradient: { opacity_from: 0.8, opacity_to: 0.1 } } });
    const color = o.series[0].areaStyle.color;
    assert.equal(color.type, 'linear');
    assert.deepEqual([color.x, color.y, color.x2, color.y2], [0, 0, 0, 1]);
    assert.match(color.colorStops[0].color, /0\.8\)$/);
    assert.match(color.colorStops[1].color, /0\.1\)$/);
});

const schema = getChartSchema();
const style = schema.properties.style.properties;

test('schema defaults describe what the code does', () => {
    assert.equal(style.markers.properties.size.default, 0);
    assert.notEqual(style.legend.properties.font_size.default, 14);
    assert.match(style.legend.properties.font_size.description, /2/);
    assert.notEqual(style.typography.properties.font_family.default, 'Antonio, Helvetica Neue, sans-serif');
    assert.match(style.typography.properties.font_family.description, /theme/i);
    assert.ok(style.color?.description, 'style.color (boxPlot) is in the schema');
    assert.notEqual(schema.properties.xaxis_type.default, 'datetime');
});

test('rules, sounds, variables and zones are card keys, not group_by keys; triggers_update exists', () => {
    const series = schema.properties.sources.items;
    const branches = series.anyOf ?? [series];
    for (const key of ['rules', 'sounds', 'variables', 'zones', 'debug_zones']) {
        assert.ok(schema.properties[key], `card: ${key}`);
        for (const branch of branches) {
            assert.equal(branch.properties?.group_by?.properties?.[key], undefined, `group_by: ${key}`);
        }
    }
    assert.ok(schema.properties.triggers_update);
});

test('style.theme.palette is deprecated (it never took effect)', () => {
    const palette = getChartSchema({}).properties.style.properties.theme.properties.palette;
    assert.equal(palette.deprecated, true);
});

test('theme.mode light: dark text and a light tooltip by default; explicit colours still win', () => {
    const light = gen({ theme: { mode: 'light' } });
    assert.equal(light.textStyle.color, '#000000');
    assert.equal(light.tooltip.backgroundColor, 'rgba(255, 255, 255, 0.95)');
    const own = gen({ theme: { mode: 'light' }, colors: { foreground: '#123456' }, display: { tooltip: { theme: 'dark' } } });
    assert.equal(own.textStyle.color, '#123456');
    assert.equal(own.tooltip.backgroundColor, 'rgba(0, 0, 0, 0.85)');
});
