/**
 * A layer's credit (src/core/services/WeatherLayerService.js creditOf): the source's entry,
 * with the layer's own credit text where its provider asks for one per layer (Cloudy Marble:
 * the layer's own data source). The source tag and the credits panel show what this returns.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { creditOf } from '../../src/core/services/WeatherLayerService.js';

const catalogue = JSON.parse(readFileSync(fileURLToPath(new URL('../../custom_components/lcards/weather_layers/catalogue.json', import.meta.url)), 'utf8'));

test('a layer shows its own credit where it has one, else its source\'s', () => {
    const source = catalogue.sources.cloudy_marble;
    const smoke = creditOf(source, catalogue.layers.smoke);
    assert.equal(smoke.credit, 'Smoke: Cloudy Marble, from NOAA GEFS-Aerosols, 0.25 degree.');
    assert.equal(smoke.credit_short, 'Cloudy Marble, from NOAA GEFS-Aerosols, 0.25 degree');
    assert.equal(smoke.url, source.url, 'the link and the name stay the source\'s');
    assert.equal(smoke.name, 'Cloudy Marble');
    // the clouds have no credit of their own: the source's words
    assert.equal(creditOf(source, catalogue.layers.clouds.sources[1]), source);
    assert.equal(creditOf(catalogue.sources.eccc, catalogue.layers.radar_north_america).credit, 'Data Source: Environment and Climate Change Canada');
    assert.equal(creditOf(undefined, {}), null);
});
