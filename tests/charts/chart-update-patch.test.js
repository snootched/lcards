// The chart card draws only through its ChartHost (src/charts/echarts/chart-host.js):
// no ECharts or ApexCharts call and no engine internals in the card, so the
// zoom-keeping, sync and lifecycle rules live in one place.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../../src/cards/lcards-chart.js', import.meta.url), 'utf8');

test('the chart card reaches the chart only through ChartHost', () => {
    for (const pattern of [/\becharts\b(?!\/)/i, /apexcharts/i, /\.w\.(globals|config|interact)/, /\.getModel\(/, /dispatchAction\(/, /\.updateOptions\(/]) {
        const lines = source.split('\n').map((line, i) => [i + 1, line]).filter(([, line]) => pattern.test(line) && !/^\s*(\*|\/\/)/.test(line));
        assert.deepEqual(lines, [], `${pattern} in lcards-chart.js`);
    }
});
