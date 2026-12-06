/**
 * Processor preview chart options (src/core/data-sources/processor-preview-chart.js).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { processorPreviewChartOptions, seriesProcessorKey, formatAxisValue } from '../../src/core/data-sources/processor-preview-chart.js';

const series = [
    { name: 'raw', points: [{ t: 1, v: 1000 }], axis: 0, raw: true },
    { name: 'kw', points: [{ t: 1, v: 1 }], axis: 1 },
    { name: 'stats.min', points: [{ t: 1, v: 900 }], axis: 0 },
];

test('raw is dashed and muted; second-axis series share one right-hand axis', () => {
    const o = processorPreviewChartOptions(series, { rawColor: '#888', colors: ['#a', '#b'] });
    assert.deepEqual(o.color, ['#888', '#a', '#b']);
    assert.deepEqual(o.series.map(s => s.lineStyle.type), [[3, 3], 'solid', 'solid']);
    assert.equal(o.yAxis.length, 2);
    assert.equal(o.yAxis[1].position, 'right');
    assert.deepEqual(o.series.map(s => s.yAxisIndex), [0, 1, 0]);
    assert.deepEqual(o.series.map(s => s.data), [[[1, 1000]], [[1, 1]], [[1, 900]]]);
    // one axis when nothing is on the second scale
    assert.equal(processorPreviewChartOptions([series[0], series[2]]).yAxis.length, 1);
});

test('the selected processor is drawn heavier, the rest lighter', () => {
    const widths = (o) => o.series.map(s => s.lineStyle.width);
    assert.deepEqual(widths(processorPreviewChartOptions(series)), [1.5, 2.5, 2.5]);
    assert.deepEqual(widths(processorPreviewChartOptions(series, { selected: 'stats' })), [1.5, 1.5, 3.5]);
});

test('series names map back to their processor; axis labels stay compact', () => {
    assert.equal(seriesProcessorKey('stats.min'), 'stats');
    assert.equal(seriesProcessorKey('warm (min)'), 'warm');
    assert.equal(seriesProcessorKey('kw'), 'kw');
    assert.deepEqual([1234.5, 12.34, 0.01234, 0, NaN].map(formatAxisValue), ['1235', '12.3', '0.012', '0', '']);
    assert.equal(processorPreviewChartOptions([]).series.length, 1); // an empty chart still has the raw slot
});
