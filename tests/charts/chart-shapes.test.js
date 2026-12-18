/**
 * The chart options audit's round 1 (2026-12-18, reports/chart-options-audit.md): pie and
 * donut corners, gaps, part of a circle and the donut's hole; bar tracks; a round radar
 * with shaded rings; a vertical calendar; the sankey's flow colour on the chord.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.document ??= /** @type {any} */ ({ documentElement: {} });
globalThis.getComputedStyle ??= /** @type {any} */ (() => ({ getPropertyValue: () => '' }));
const { buildChartOptions } = await import('../../src/charts/chart-options-builder.js');

const at = (v) => [{ t: 0, v }];
const build = (chart_type, series, points, style = {}, config = {}) =>
    buildChartOptions({ config: { chart_type, ...config }, style, series, points, size: [600, 300], span: null });
const three = [{ name: 'A' }, { name: 'B' }, { name: 'C' }];
const values = [at(5), at(3), at(2)];

test('pie: defaults as before (a full circle from the top, square slices, no gaps)', () => {
    const s = build('pie', three, values).series[0];
    assert.equal(s.startAngle, 90);
    assert.equal(s.endAngle, undefined);
    assert.equal(s.padAngle, undefined);
    assert.equal(s.itemStyle.borderRadius, undefined);
    const donut = build('donut', three, values).series[0];
    assert.ok(Math.abs(donut.radius[0] / donut.radius[1] - 0.6) < 1e-9, 'the hole is 60% by default');
});

test('pie: corners, gaps in degrees, the donut\'s hole', () => {
    const s = build('donut', three, values, { pie: { border_radius: 8, gap: 3, hollow: 80 } }).series[0];
    assert.equal(s.itemStyle.borderRadius, 8);
    assert.equal(s.padAngle, 3);
    assert.ok(Math.abs(s.radius[0] / s.radius[1] - 0.8) < 1e-9);
    assert.equal(build('pie', three, values, { pie: { gap: 99 } }).series[0].padAngle, 20, 'clamped');
});

test('pie: a half ring (the gauge\'s angles) is drawn over the middle and fitted to the box', () => {
    const full = build('donut', three, values).series[0];
    const half = build('donut', three, values, { pie: { start_angle: -90, end_angle: 90 } }).series[0];
    // ECharts: counterclockwise from three o'clock; ours: clockwise from the top
    assert.equal(half.startAngle, 180);
    assert.equal(half.endAngle, 0);
    assert.ok(half.radius[1] > full.radius[1], 'a half ring uses the room a full circle needs below');
    assert.ok(half.center[1] > full.center[1], 'its centre moves down to the bottom edge');
});

test('bar: a track behind each bar, in the grid\'s colour by default or your own', () => {
    const plain = build('column', [{ name: 'A' }], [at(5)]).series[0];
    assert.equal(plain.showBackground, undefined);
    const on = build('column', [{ name: 'A' }], [at(5)], { bar: { track: true, border_radius: 6 } }).series[0];
    assert.equal(on.showBackground, true);
    assert.equal(on.backgroundStyle.opacity, 0.25);
    assert.equal(on.backgroundStyle.borderRadius, 6, 'the track is rounded like the bar');
    const own = build('column', [{ name: 'A' }], [at(5)], { bar: { track: { color: '#ff9900', opacity: 0.5 } } }).series[0];
    assert.equal(own.backgroundStyle.color, '#ff9900');
    assert.equal(own.backgroundStyle.opacity, 0.5);
});

test('radar: a circle and shaded rings', () => {
    const series = [{ name: 'A' }, { name: 'B' }, { name: 'C' }];
    const plain = build('radar', series, values).radar;
    assert.equal(plain.shape, undefined);
    assert.equal(plain.splitArea.show, false);
    const round = build('radar', series, values, { radar: { shape: 'circle', bands: true } }).radar;
    assert.equal(round.shape, 'circle');
    assert.equal(round.splitArea.show, true);
    assert.equal(round.splitArea.areaStyle.color.length, 2, 'every other ring shaded');
});

test('calendar: weeks across by default, down with orient: vertical', () => {
    const series = [{ name: 'A', statistics: { type: 'mean', period: 'day' } }];
    const points = [[{ t: Date.UTC(2026, 11, 1), v: 3 }, { t: Date.UTC(2026, 11, 2), v: 4 }]];
    const across = build('calendar', series, points).calendar;
    assert.equal(across.orient, undefined);
    const down = build('calendar', series, points, { calendar: { orient: 'vertical' } }).calendar;
    assert.equal(down.orient, 'vertical');
    assert.ok(down.top > across.top, 'room for the weekday names along the top');
});

test('chord: the sankey\'s flow colour works on the ring', () => {
    const series = [{ name: 'Grid', feeds: 'House' }, { name: 'Kitchen', part_of: 'House' }, { name: 'Office', part_of: 'House' }];
    const points = [at(500), at(300), at(150)];
    const plain = build('sankey', series, points, {}, { chart_variant: 'chord' }).series[0];
    assert.equal(plain.lineStyle.color, 'gradient');
    const target = build('sankey', series, points, { sankey: { links: { color: 'target' } } }, { chart_variant: 'chord' }).series[0];
    assert.equal(target.lineStyle.color, 'target');
});

// Round 2 (2026-12-18): the needle gauge's pointer, progress arc and ticks; treemap
// gaps and corners; sunburst corners and label direction

test('needle gauge: defaults as before (needle, banded arc, ticks); arrow, none, progress, no ticks', () => {
    const series = [{ name: 'Humidity', color: { 'above:70': '#ff0000', 'between:40:70': '#ff9900', default: '#0000ff' } }];
    const points = [at(55)];
    const plain = build('gauge', series, points).series[0];
    assert.equal(plain.pointer.show, undefined, 'a needle');
    assert.equal(plain.anchor.show, true);
    assert.equal(plain.progress, undefined);
    assert.notEqual(plain.axisTick.show, false);
    assert.ok(plain.axisLine.lineStyle.color.length > 1, 'the dial is banded');

    const ring = build('gauge', series, points, { gauge: { needle: 'none', progress: true, ticks: false } }).series[0];
    assert.equal(ring.pointer.show, false);
    assert.equal(ring.anchor.show, false);
    assert.equal(ring.progress.show, true);
    assert.equal(ring.axisLine.lineStyle.color.length, 1, 'one faint track behind the fill');
    assert.equal(ring.axisTick.show, false);
    assert.equal(ring.axisLabel.show, false);
    // 55 is in the 40 to 70 band: the fill takes its colour
    assert.equal(String(ring.data[0].itemStyle.color).toLowerCase(), '#ff9900');

    const arrow = build('gauge', [{ name: 'Load' }], points, { gauge: { needle: 'arrow' } }).series[0];
    assert.equal(arrow.pointer.icon, 'triangle');
    assert.equal(arrow.anchor.show, false);
    assert.equal(arrow.pointer.itemStyle.color, 'auto', 'without a fill the pointer takes the arc\'s colour');
    // with a fill the arc behind is the faint track: the pointer takes the value's colour instead
    const filled = build('gauge', series, points, { gauge: { needle: 'arrow', progress: true } }).series[0];
    assert.equal(filled.pointer.itemStyle, undefined);
    assert.equal(String(filled.data[0].itemStyle.color).toLowerCase(), '#ff9900');
});

test('treemap: gaps and corners', () => {
    const plain = build('treemap', three, values).series[0];
    assert.equal(plain.itemStyle.gapWidth, 2);
    assert.equal(plain.itemStyle.borderRadius, 0);
    const blocks = build('treemap', three, values, { treemap: { gap: 8, border_radius: 12 } }).series[0];
    assert.equal(blocks.itemStyle.gapWidth, 8);
    assert.equal(blocks.itemStyle.borderRadius, 12);
    assert.equal(build('treemap', three, values, { treemap: { gap: 99 } }).series[0].itemStyle.gapWidth, 30, 'clamped');
});

test('sunburst: corners and label direction', () => {
    const series = [{ name: 'A', path: ['Up'] }, { name: 'B', path: ['Down'] }];
    const plain = build('sunburst', series, [at(3), at(2)]).series[0];
    assert.equal(plain.itemStyle.borderRadius, 3);
    assert.equal(plain.label.rotate, 'radial');
    const look = build('sunburst', series, [at(3), at(2)], { sunburst: { border_radius: 10, labels: { rotate: 'tangential' } } }).series[0];
    assert.equal(look.itemStyle.borderRadius, 10);
    assert.equal(look.label.rotate, 'tangential');
    assert.equal(build('sunburst', series, [at(3), at(2)], { sunburst: { labels: { rotate: 'none' } } }).series[0].label.rotate, 0, 'level');
});
