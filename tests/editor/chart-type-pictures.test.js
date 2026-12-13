/**
 * The Chart Studio's type tiles show a picture of each chart type (2026-12-05):
 * every type has a sample (src/charts/chart-type-samples.js) and a picture rendered
 * from it (npm run chart:pictures), and no picture is left over.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { VALID_CHART_TYPES } from '../../src/charts/chart-types.js';
import { CHART_TYPE_SAMPLES, CHART_VARIANT_SAMPLES, chartTypeSampleConfig, chartPictures, chartPictureName } from '../../src/charts/chart-type-samples.js';
import { CHART_TYPE_VARIANTS } from '../../src/charts/chart-types.js';

const DIR = new URL('../../src/assets/images/chart-types/', import.meta.url);

test('every chart type has a sample and a picture (npm run chart:pictures), and nothing is left over', () => {
    assert.deepEqual(Object.keys(CHART_TYPE_SAMPLES).sort(), [...VALID_CHART_TYPES].sort());
    const pictures = chartPictures();
    for (const { file } of pictures) {
        assert.ok(existsSync(new URL(file, DIR)), `${file} is missing: run npm run chart:pictures ${file.replace(/\.webp$/, '')}`);
        assert.ok(statSync(new URL(file, DIR)).size > 500, `${file} is nearly empty`);
    }
    const names = new Set(pictures.map((p) => p.file));
    assert.deepEqual(readdirSync(DIR).filter((f) => !names.has(f)), []);
});

test('every variant has a sample and its own picture; the default keeps the type\'s', () => {
    for (const [type, variants] of Object.entries(CHART_TYPE_VARIANTS)) {
        assert.equal(chartPictureName(type, variants[0]), `${type}.webp`);
        for (const variant of variants.slice(1)) {
            assert.ok(CHART_VARIANT_SAMPLES[type]?.[variant], `${type}:${variant} has no sample`);
            assert.equal(chartPictureName(type, variant), `${type}--${variant}.webp`);
            assert.equal(chartTypeSampleConfig(type, variant).chart_variant, variant);
        }
    }
    assert.equal(chartTypeSampleConfig('polarBar').chart_variant, undefined);
    assert.equal(chartTypeSampleConfig('polarBar', 'wind_rose').sources[0].entity, 'sensor.demo_wind_direction');
});

test('a sample config is a whole chart card of its type, with nothing to read at tile size', () => {
    const config = chartTypeSampleConfig('pie');
    assert.equal(config.type, 'custom:lcards-chart');
    assert.equal(config.chart_type, 'pie');
    assert.equal(config.style.legend.show, false);
    assert.ok(config.sources.length >= 2);
});
