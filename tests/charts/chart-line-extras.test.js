/**
 * Line and bar extras (2026.12): style.markers.live (a ripple on each series'
 * newest point), style.data_labels.end (name and value where a line ends) and
 * style.bar.segments (bars as blocks). All off by default.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.document ??= /** @type {any} */ ({ documentElement: {} });
globalThis.getComputedStyle ??= /** @type {any} */ (() => ({ getPropertyValue: () => '' }));
const { buildChartOptions } = await import('../../src/charts/chart-options-builder.js');
const { optionApplies } = await import('../../src/charts/chart-type-options.js');

const H = 3_600_000;
const two = [{ name: 'Inside', unit: '°C' }, { name: 'Outside', unit: '°C' }];
const pts = [
    [{ t: 0, v: 20 }, { t: H, v: 21 }, { t: 2 * H, v: 22.5 }],
    [{ t: 0, v: 5 }, { t: H, v: 'unavailable' }, { t: 2 * H, v: 7 }, { t: 3 * H, v: 'x' }]
];
const build = (chart_type, style = {}, extra = {}) => buildChartOptions({
    config: { chart_type, ...extra.config }, style, series: extra.series ?? two, points: extra.points ?? pts,
    size: [600, 300], span: { start: 0, end: 3 * H }, reducedMotion: extra.reducedMotion ?? false
});
const ids = (o) => o.series.map((s) => s.id);

test('all three are off by default', () => {
    const line = build('line');
    assert.deepEqual(ids(line).filter((id) => id.endsWith('-live')), []);
    assert.ok(line.series.every((s) => !s.endLabel));
    assert.ok(build('column').series.every((s) => s.type !== 'pictorialBar'));
});

test('live point: one rippling point per line on its newest number, no tooltip, named as its series', () => {
    const o = build('line', { markers: { live: true } });
    const live = o.series.filter((s) => String(s.id).endsWith('-live'));
    assert.deepEqual(live.map((s) => s.id), ['s0-live', 's1-live']);
    assert.ok(live.every((s) => s.type === 'effectScatter' && s.silent && s.tooltip.show === false));
    assert.deepEqual(live[0].data, [[2 * H, 22.5]]);
    // the newest number, past a state that isn't one
    assert.deepEqual(live[1].data, [[2 * H, 7]]);
    assert.equal(live[1].name, 'Outside');
    assert.equal(live[1].yAxisIndex, o.series.find((s) => s.id === 's1').yAxisIndex);
    // with reduced motion: a plain dot, no ripple
    const calm = build('line', { markers: { live: true } }, { reducedMotion: true });
    const dot = calm.series.find((s) => s.id === 's0-live');
    assert.equal(dot.type, 'scatter');
    assert.equal(dot.rippleEffect, undefined);
});

test('live point: on scatter and area too; not on columns, horizontal bars or a series with no number', () => {
    assert.ok(ids(build('scatter', { markers: { live: true } })).includes('s0-live'));
    assert.ok(ids(build('area', { markers: { live: true } })).includes('s0-live'));
    assert.deepEqual(ids(build('column', { markers: { live: true } })).filter((id) => id.endsWith('-live')), []);
    assert.deepEqual(ids(build('bar', { markers: { live: true } })).filter((id) => id.endsWith('-live')), []);
    const empty = build('line', { markers: { live: true } }, { points: [[{ t: 0, v: 'off' }], []] });
    assert.deepEqual(ids(empty).filter((id) => id.endsWith('-live')), []);
    // a line series on a column chart gets one
    const mixed = build('column', { markers: { live: true } }, { series: [{ name: 'A' }, { name: 'B', type: 'line' }] });
    assert.deepEqual(ids(mixed).filter((id) => id.endsWith('-live')), ['s1-live']);
});

test('live point: a series\' own echarts_options leave it alone', () => {
    const o = build('line', { markers: { live: true } }, { series: [{ name: 'A', echarts_options: { symbolSize: 30 } }] , points: [pts[0]] });
    assert.equal(o.series.find((s) => s.id === 's0').symbolSize, 30);
    assert.notEqual(o.series.find((s) => s.id === 's0-live').symbolSize, 30);
});

test('end labels: name and value in the series colour; the plot leaves room on the right', () => {
    const plain = build('line');
    const o = build('line', { data_labels: { end: true } });
    const [a, b] = o.series.filter((s) => /^s\d+$/.test(s.id));
    assert.equal(a.endLabel.show, true);
    assert.equal(a.endLabel.color, a.color);
    assert.equal(a.endLabel.formatter({ value: [2 * H, 22.5] }), 'Inside  22.5 °C');
    assert.equal(b.endLabel.formatter({ value: [2 * H, 7] }), 'Outside  7 °C');
    assert.ok(o.grid.right > plain.grid.right + 40, `${o.grid.right} vs ${plain.grid.right}`);
    // the room is capped at 40% of the width
    const long = build('line', { data_labels: { end: true } }, { series: [{ name: 'A very long series name that goes on and on and on' }], points: [pts[0]] });
    assert.ok(long.grid.right <= 16 + 600 * 0.4);
    // not on columns
    assert.ok(build('column', { data_labels: { end: true } }).series.every((s) => !s.endLabel));
    // a line series on a column chart gets one (the chart-type table lists column for it)
    const mixed = build('column', { data_labels: { end: true } }, { series: [{ name: 'A' }, { name: 'B', type: 'line' }] });
    assert.deepEqual(mixed.series.filter((s) => s.endLabel).map((s) => s.id), ['s1']);
    assert.equal(optionApplies('style.data_labels.end', 'column'), true);
    assert.equal(optionApplies('style.data_labels.end', 'bar'), false);
});

test('segments: unstacked columns and bars become blocks lined up along the axis, cut at the value', () => {
    const o = build('column', { bar: { segments: { size: 8, gap: 4 } } });
    const s0 = o.series[0];
    assert.equal(s0.type, 'pictorialBar');
    assert.equal(s0.symbol, 'rect');
    assert.equal(s0.symbolRepeat, true);
    assert.equal(s0.symbolClip, true);
    assert.deepEqual(s0.symbolSize, ['100%', 8]);
    assert.equal(s0.symbolMargin, 2);
    // cut at the plot edge like a plain bar (pictorialBar does not clip by default):
    // a bucket that slides past the start of the window must not draw over the axis
    assert.equal(s0.clip, true);
    const bars = build('bar', { bar: { segments: {} } });
    assert.deepEqual(bars.series[0].symbolSize, [6, '100%']);
    assert.equal(bars.series[0].symbolMargin, 1);
    // rounded blocks with a corner radius
    assert.equal(build('column', { bar: { segments: {}, border_radius: 3 } }).series[0].symbol, 'roundRect');
});

test('segments: a stacked bar series keeps the chart\'s bars plain; lines are untouched', () => {
    const stacked = build('column', { bar: { segments: {} } }, { series: [{ name: 'A', stack: 'x' }, { name: 'B', stack: 'x' }] });
    assert.ok(stacked.series.every((s) => s.type === 'bar'));
    const mixed = build('column', { bar: { segments: {} } }, { series: [{ name: 'A' }, { name: 'B', type: 'line' }] });
    assert.deepEqual(mixed.series.map((s) => s.type), ['pictorialBar', 'line']);
});

// style.markers.tracer (2026-12-13): the stretch a dot runs along on a new value, drawn by the
// card over the chart (src/charts/chart-tracer.js), handed over as option.lcardsTracers
const { pathLengths, pointAlong } = await import('../../src/charts/chart-tracer.js');
const plans = (o) => o.lcardsTracers ?? [];

test('tracer: off by default; true plans each line\'s last quarter, not an ECharts series', () => {
    assert.deepEqual(plans(build('line')), []);
    const span = { start: 0, end: 4 * H };
    const long = [[0, 1, 2, 3, 4].map((n) => ({ t: n * H, v: 10 + n })), [0, 1, 2, 3, 4].map((n) => ({ t: n * H, v: 20 + n }))];
    const o = buildChartOptions({ config: { chart_type: 'line' }, style: { markers: { tracer: true } }, series: two, points: long, size: [600, 300], span });
    const p = plans(o);
    assert.equal(p.length, 2);
    assert.deepEqual(p[0].coords.map((c) => c[0]), [3 * H, 4 * H]);
    assert.equal(p[0].duration, 1500);
    assert.equal(p[0].tail, 0.3);
    assert.equal(p[0].repeat, null);
    // a lighter shade of its line's colour
    assert.notEqual(p[1].color, o.series.find((s) => s.id === 's1').color);
    assert.ok(o.series.every((s) => s.type !== 'lines'));
});

test('tracer: changed is the line\'s last change (the value carried to now is no new value)', () => {
    const style = { markers: { tracer: { length: 1, duration: 800, tail: 0.7, repeat: 4000 } } };
    const a = plans(build('line', style));
    assert.equal(a[0].changed, 2 * H);
    assert.equal(a[0].tail, 0.7);
    assert.equal(a[0].repeat, 4000);
    const more = [[...pts[0], { t: 3 * H, v: 23 }], pts[1]];
    assert.equal(plans(build('line', style, { points: more }))[0].changed, 3 * H);
    const carried = [[...pts[0], { t: 5 * H, v: pts[0].at(-1).v }], pts[1]];
    assert.equal(plans(build('line', style, { points: carried }))[0].changed, 2 * H);
});

test('tracer: none with reduced motion, on columns or with fewer than two points in the stretch', () => {
    assert.deepEqual(plans(build('line', { markers: { tracer: true } }, { reducedMotion: true })), []);
    assert.deepEqual(plans(build('column', { markers: { tracer: true } })), []);
    // a line series on a column chart runs one (the chart-type table lists column for it)
    const long = [[0, 1, 2, 3].map((n) => ({ t: n * H, v: 10 + n })), [0, 1, 2, 3].map((n) => ({ t: n * H, v: 20 + n }))];
    const mixed = build('column', { markers: { tracer: { length: 1 } } }, { series: [{ name: 'A' }, { name: 'B', type: 'line' }], points: long });
    assert.equal(plans(mixed).length, 1);
    assert.equal(optionApplies('style.markers.tracer.length', 'column'), true);
    assert.equal(optionApplies('style.markers.tracer.length', 'bar'), false);
    assert.deepEqual(plans(build('line', { markers: { tracer: true } }, { points: [[{ t: 0, v: 1 }], [{ t: 0, v: 2 }]] })), []);
});

test('tracer: path maths: distances along the stretch, the point at a distance', () => {
    const px = /** @type {Array<[number, number]>} */ ([[0, 0], [30, 40], [30, 100]]);
    const lengths = pathLengths(px);
    assert.deepEqual(lengths, [0, 50, 110]);
    assert.deepEqual(pointAlong(px, lengths, 25), [15, 20]);
    assert.deepEqual(pointAlong(px, lengths, 80), [30, 70]);
    assert.deepEqual(pointAlong(px, lengths, -5), [0, 0]);
    assert.deepEqual(pointAlong(px, lengths, 500), [30, 100]);
});
