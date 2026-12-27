/**
 * The charts of the Weather sources page's Use section
 * (src/panels/components/weather-use-charts.js): ECharts options from the counters, with
 * the limits as lines.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { slots, slotLabel, requestChart, downloadChart, cacheChart, feedChart, METRICS, SPANS } from '../../src/panels/components/weather-use-charts.js';

const NOW = '2026-12-26T14:30:00Z';
const HOUR = Date.parse('2026-12-26T14:00:00Z') / 1000;
const MB = 1024 * 1024;
const limits = { requests_per_day: 2000, alert_checks_per_day: 600, cache_max_mb: 500 };
const hours = (fn) => Array.from({ length: 48 }, (_, i) => [HOUR - (47 - i) * 3600, ...fn(i)]);
const stats = {
    now: NOW, limits, feed_fields: ['requests', 'bytes', 'stored', 'unchanged', 'failed'], host_fields: ['requests', 'alerts'],
    hosts: {
        'geo.weather.gc.ca': { last_day: [0, 0], hours: hours((i) => [80, 6]), days: [['2026-12-24', 900, 100], ['2026-12-25', 1920, 144], ['2026-12-26', 1200, 87]] },
        'quiet.example.org': { last_day: [0, 0], hours: [], days: [] },
    },
    feeds: {
        'radar|eccc': { hours: hours((i) => [10, 2 * MB, 10, 0, i === 47 ? 1 : 0]), days: [['2026-12-25', 240, 48 * MB, 240, 0, 0]] },
        'clouds|live': { hours: hours((i) => (i % 3 ? [0, 0, 0, 0, 0] : [1, MB, 1, 0, 0])), days: [] },
        'areas|alerts_canada': { hours: hours(() => [6, 0.25 * MB, 0, 6, 0]), days: [] },
    },
    cache: [
        { layer: 'radar', source: 'eccc', bytes: 7 * MB, needs_bytes: 6.5 * MB, needs_frames: 31, frames: 32 },
        { layer: 'air', source: 'eccc', bytes: 62 * MB, needs_bytes: 430 * MB, needs_frames: 265, frames: 38 },
        { layer: 'wind', source: 'eccc', bytes: 0, needs_bytes: null, needs_frames: 265, frames: 0 },
        { layer: 'clouds', source: 'live', bytes: 2 * MB, needs_bytes: null, needs_frames: 9, frames: 2 },
    ],
};
const catalogue = { sources: { eccc: { name: 'ECCC' }, live: { name: 'Live cloud maps' } }, layers: { radar: { name: 'Radar', sources: [{}] }, air: { name: 'Air temperature', sources: [{}] }, clouds: { name: 'Clouds', sources: [{}] } } };

test('the slots of a span: 48 hours to the running one, or 30 days to today', () => {
    const h = slots('hours', NOW), d = slots('days', NOW);
    assert.equal(h.length, 48);
    assert.equal(h.at(-1), HOUR);
    assert.equal(h[0], HOUR - 47 * 3600);
    assert.deepEqual([d.length, d[0], d.at(-1)], [30, '2026-11-27', '2026-12-26']);
    assert.equal(slotLabel(HOUR, 'UTC'), '14:00');
    assert.equal(slotLabel(HOUR - 14 * 3600, 'UTC'), '26 Dec', 'a day\'s first hour carries the date');
    assert.equal(slotLabel(HOUR, 'America/Toronto'), '09:00', 'hours are shown in the page\'s time');
    assert.equal(slotLabel('2026-12-25'), '25 Dec');
    assert.deepEqual(SPANS.map(([v]) => v), ['hours', 'days']);
    assert.deepEqual(METRICS.map(([v]) => v), ['bytes', 'requests', 'stored', 'failed']);
});

test('requests to a provider over 48 hours: each hour as bars, the last 24 hours as a line, the limits as lines', () => {
    const option = requestChart(stats, 'geo.weather.gc.ca', 'hours', { timeZone: 'UTC' });
    assert.equal(option.xAxis.data.length, 48);
    const [pictures, checks, total, alertTotal] = option.series;
    assert.deepEqual([pictures.type, pictures.stack, checks.stack, total.type, total.yAxisIndex], ['bar', 'requests', 'requests', 'line', undefined]);
    assert.equal(option.yAxis.length, 1, 'one scale: an hour\'s bar is as small beside the limit as it is');
    assert.equal(pictures.data.at(-1), 74, 'alert checks are counted apart from the rest');
    assert.equal(checks.data.at(-1), 6);
    // the 24 hours up to each hour, once 24 hours stand before it
    assert.deepEqual(total.data.slice(0, 23), Array(23).fill(null));
    assert.equal(total.data[23], 24 * 80);
    assert.equal(total.data.at(-1), 1920);
    assert.equal(alertTotal.data.at(-1), 144);
    assert.deepEqual(total.markLine.data, [{ yAxis: 2000 }]);
    assert.equal(total.markLine.label.formatter, 'Limit: 2,000 in 24 hours');
    assert.deepEqual(alertTotal.markLine.data, [{ yAxis: 600 }]);
    assert.ok(option.yAxis[0].max >= 2000, 'the limit line is always on the chart');
    assert.equal(option.animation, false);
    assert.equal(requestChart(stats, 'quiet.example.org', 'hours'), null, 'a provider asked nothing has no chart');
    assert.equal(requestChart(stats, 'nope', 'hours'), null);
});

test('requests over 30 days: a day\'s bar stands against the day\'s limit', () => {
    const option = requestChart(stats, 'geo.weather.gc.ca', 'days');
    assert.equal(option.xAxis.data.length, 30);
    assert.deepEqual(option.xAxis.data.slice(-2), ['25 Dec', '26 Dec']);
    const [pictures, checks] = option.series;
    assert.equal(option.series.length, 2);
    assert.deepEqual(pictures.data.slice(-3), [800, 1776, 1113]);
    assert.deepEqual(checks.data.slice(-3), [100, 144, 87]);
    assert.equal(pictures.data[0], 0, 'a day with no counters is a day with none');
    assert.deepEqual(pictures.markLine.data, [{ yAxis: 2000 }]);
    assert.equal(pictures.markLine.label.formatter, 'Limit: 2,000 a day');
    assert.ok(option.yAxis[0].max >= 2000);
});

test('downloads by layer: stacked, the busiest first, megabytes as megabytes', () => {
    const mbChart = downloadChart(stats, 'bytes', 'hours', { catalogue, areaFeeds: { alerts_canada: { name: 'Weather alerts, Canada' } } }, { timeZone: 'UTC' });
    assert.deepEqual(mbChart.series.map((s) => s.name), ['Radar', 'Clouds', 'Weather alerts, Canada']);
    assert.ok(mbChart.series.every((s) => s.type === 'bar' && s.stack === 'feeds'));
    assert.equal(mbChart.series[0].data.at(-1), 2);
    assert.equal(mbChart.series[2].data.at(-1), 0.25);
    assert.equal(mbChart.yAxis[0].axisLabel.formatter, '{value} MB');
    assert.equal(mbChart.tooltip.valueFormatter(2), '2 MB');
    const failed = downloadChart(stats, 'failed', 'hours', { catalogue });
    assert.deepEqual(failed.series.map((s) => s.name), ['Radar'], 'only what has any');
    assert.equal(failed.series[0].data.at(-1), 1);
    const days = downloadChart(stats, 'requests', 'days', { catalogue });
    assert.deepEqual([days.series.length, days.series[0].data.at(-2)], [1, 240]);
    assert.equal(downloadChart(stats, 'stored', 'days', { catalogue })?.series.length, 1);
    assert.equal(downloadChart({ ...stats, feeds: {} }, 'bytes', 'hours'), null);
    // more layers than colours to tell apart: the rest are one
    const many = { ...stats, feeds: Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`l${i}|s`, { hours: [[HOUR, 11 - i, 0, 0, 0, 0]], days: [] }])) };
    const crowded = downloadChart(many, 'requests', 'hours');
    assert.equal(crowded.series.length, 9);
    assert.equal(crowded.series.at(-1).name, 'Other (3)');
    assert.equal(crowded.series.at(-1).data.at(-1), 3 + 2 + 1);
});

test('the cache: each layer now and when full, all of them against the cache\'s size', () => {
    const option = cacheChart(stats, { catalogue });
    // (listed upward: the total is drawn on top, then the largest)
    assert.deepEqual(option.yAxis.data, ['Clouds', 'Radar', 'Air temperature', 'All layers']);
    const [now, full] = option.series;
    assert.deepEqual(now.data, [2, 7, 62, 71]);
    assert.deepEqual(full.data, [null, 6.5, 430, 439], 'a layer with no size to go by stands in the total at what it holds');
    assert.deepEqual(full.markLine.data, [{ xAxis: 500 }]);
    assert.equal(full.markLine.label.formatter, 'Cache size: 500 MB');
    assert.ok(option.xAxis.max >= 500);
    assert.equal(option._rows, 4);
    assert.equal(option.tooltip.valueFormatter(null), 'not known yet');
    assert.equal(cacheChart({ ...stats, cache: [{ layer: 'wind', source: 'eccc', bytes: 0, needs_bytes: null }] }), null);
});

test('one feed alone: its megabytes or its requests as bars over the span, with no legend', () => {
    const sent = feedChart(stats, 'radar|eccc', 'bytes', 'hours');
    assert.equal(sent.series.length, 1);
    assert.equal(sent.series[0].type, 'bar');
    assert.equal(sent.series[0].data.length, 48);
    assert.equal(sent.series[0].data.at(-1), 2, 'megabytes as megabytes');
    assert.equal(sent.legend.show, false);
    assert.equal(sent.tooltip.valueFormatter(2), '2 MB');
    const asked = feedChart(stats, 'radar|eccc', 'requests', 'days');
    assert.equal(asked.xAxis.data.length, 30);
    assert.equal(asked.series[0].data.at(-2), 240);
    assert.notEqual(asked.series[0].itemStyle.color, sent.series[0].itemStyle.color);
    assert.equal(feedChart(stats, 'radar|eccc', 'unchanged', 'hours'), null, 'nothing of that kind in the span');
    assert.equal(feedChart(stats, 'nope|x', 'bytes', 'hours'), null);
    assert.equal(feedChart(stats, 'radar|eccc', 'nope', 'hours'), null);
});
