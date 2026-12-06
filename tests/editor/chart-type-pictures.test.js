/**
 * The Chart Studio's type tiles show a picture of each chart type (2026-12-05):
 * every type has a sample (src/charts/chart-type-samples.js) and a picture rendered
 * from it (npm run chart:pictures), and no picture is left over.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { VALID_CHART_TYPES } from '../../src/charts/chart-types.js';
import { CHART_TYPE_SAMPLES, chartTypeSampleConfig } from '../../src/charts/chart-type-samples.js';

const DIR = new URL('../../src/assets/images/chart-types/', import.meta.url);

test('every chart type has a sample and a picture (npm run chart:pictures), and nothing is left over', () => {
    assert.deepEqual(Object.keys(CHART_TYPE_SAMPLES).sort(), [...VALID_CHART_TYPES].sort());
    for (const type of VALID_CHART_TYPES) {
        const file = new URL(`${type}.webp`, DIR);
        assert.ok(existsSync(file), `${type}.webp is missing: run npm run chart:pictures ${type}`);
        assert.ok(statSync(file).size > 500, `${type}.webp is nearly empty`);
    }
    const extra = readdirSync(DIR).filter((f) => !VALID_CHART_TYPES.includes(f.replace(/\.webp$/, '')));
    assert.deepEqual(extra, []);
});

test('a sample config is a whole chart card of its type, with nothing to read at tile size', () => {
    const config = chartTypeSampleConfig('pie');
    assert.equal(config.type, 'custom:lcards-chart');
    assert.equal(config.chart_type, 'pie');
    assert.equal(config.style.legend.show, false);
    assert.ok(config.sources.length >= 2);
});
