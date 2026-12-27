/**
 * The sample pictures of the Weather sources page's tiles (scripts/weather-layer-pictures.mjs):
 * one for every layer of the catalogue, and none that belongs to no layer.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { SAMPLE_PICTURES } from '../../src/panels/components/weather-layer-gallery.js';
import { LOOKS } from '../../scripts/weather-layer-pictures.mjs';

const DIR = 'src/assets/images/weather-layers';
const layers = Object.keys(JSON.parse(readFileSync('custom_components/lcards/weather_layers/catalogue.json', 'utf8')).layers);

test('every catalogue layer has a sample picture, the page knows it, and no picture is left without a layer', () => {
    const files = readdirSync(DIR).filter((f) => f.endsWith('.webp')).map((f) => f.replace(/\.webp$/, '')).sort();
    assert.deepEqual(files, [...layers].sort(), 'run npm run weather:pictures after the catalogue changes');
    assert.deepEqual([...SAMPLE_PICTURES].sort(), [...layers].sort(), 'SAMPLE_PICTURES in weather-layer-gallery.js lists the catalogue\'s layers');
    assert.deepEqual(Object.keys(LOOKS).sort(), [...layers].sort(), 'LOOKS in the script has a look for each layer, and no other');
    // (small: twenty of them ship in the integration's folder)
    for (const f of files) assert.ok(statSync(`${DIR}/${f}.webp`).size < 60 * 1024, `${f}.webp is under 60 KB`);
});
