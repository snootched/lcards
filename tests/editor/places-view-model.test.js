/**
 * The Places sub-tab, worked out (src/panels/components/places-view-model.js): how readings
 * and sources are written, the table's rows, and the edits the page makes to a place.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readPlaces, resolvePlace } from '../../src/core/places/place-record.js';
import { weatherNow } from '../../src/core/places/place-weather.js';
import { PLACE_READINGS } from '../../src/core/places/readings.js';
import { READING_NAMES, readingLabel, placeLine, sourceLine, readingRows, sourceOrigin, isExtra, withLink, withoutLink, withoutSource, withOrder, withReading } from '../../src/panels/components/places-view-model.js';

const entry = (/** @type {string} */ device_id, /** @type {any} */ more = {}) => ({ device_id, labels: [], ...more });
const hass = /** @type {any} */ ({
    states: {
        'weather.a': { state: 'sunny', attributes: { temperature: 1, humidity: 50, temperature_unit: '°C' } },
        'weather.b': { state: 'fog', attributes: { temperature: 2, cloud_coverage: 80, temperature_unit: '°C' } },
        'sensor.garden': { state: '3', attributes: { device_class: 'temperature', unit_of_measurement: '°C' } },
        'zone.a': { state: '0', attributes: { latitude: 1, longitude: 2 } },
    },
    entities: { 'weather.a': entry('a'), 'weather.b': entry('b'), 'sensor.garden': entry('g', { area_id: 'yard' }) },
    devices: { a: { id: 'a', name: 'A' }, b: { id: 'b', name: 'B', labels: ['lake'] }, g: { id: 'g', name: 'Garden' } }, areas: { yard: { area_id: 'yard', labels: [] } },
});
const place = readPlaces({ places: [{ name: 'Here', entities: ['weather.a'], areas: ['yard'], labels: ['lake'], order: ['a'] }] })[0];

test('every reading has a name in the table', () => assert.deepEqual(Object.keys(READING_NAMES).sort(), Object.keys(PLACE_READINGS).sort()));

test('readings are written with their unit, a wind as the way it comes from, none as "-"', () => {
    const a = { temperature: -4.52, temperature_unit: '°C', wind_speed: 22.2, wind_speed_unit: 'km/h', humidity: 63, wind_bearing: 330, pressure: 1013, pressure_unit: 'hPa', air_quality: 1.8, cloud_coverage: 0 };
    assert.deepEqual(['temperature', 'wind_speed', 'humidity', 'wind_bearing', 'pressure', 'air_quality', 'cloud_coverage', 'uv_index'].map((r) => readingLabel(r, a, 'en')), ['-4.5 °C', '22 km/h', '63%', 'NW', '1,013 hPa', '1.8', '0%', '-']);
    assert.equal(readingLabel('wind_bearing', { wind_bearing: 'NE' }), 'NE');
});

test('the lines under a place and a source count what they hold', () => {
    const r = resolvePlace(place, hass);
    assert.equal(placeLine(r), '2 weather services · 1 of your own');
    assert.equal(placeLine(null), 'Nothing linked yet');
    assert.equal(placeLine(null, { name: 'Ottawa', distance: 12 }), 'Weather of Ottawa, 12 km away');
    assert.equal(placeLine(null, { name: 'Ottawa', distance: 0 }, true), 'Weather of Ottawa, less than 1 mi away');
    assert.equal(sourceLine(r.sources[0], 'Environment Canada'), 'Environment Canada · weather');
    assert.equal(sourceLine(r.sources.find((s) => s.id === 'g') ?? r.sources[0], ''), '1 sensor');
});

test('a row for each reading a source has, with the sources to choose from', () => {
    const r = resolvePlace(place, hass), rows = readingRows(r, weatherNow(r, hass), null, hass.states);
    assert.deepEqual(rows.map((x) => [x.reading, x.from, x.choices.length]), [['temperature', 'a', 3], ['cloud_coverage', 'b', 1], ['humidity', 'a', 1]]);
});

test('how a source came: linked by hand, with an area, or with a label', () => {
    const r = resolvePlace(place, hass);
    assert.deepEqual(r.sources.map((s) => [s.id, sourceOrigin(r, s, hass)]), [
        ['a', { linked: true, area: null, label: null }], ['g', { linked: false, area: 'yard', label: null }], ['b', { linked: false, area: null, label: 'lake' }]]);
});

test('a weather service\'s extra that gets a tile is named by the place, and is not what linked the service', () => {
    const more = { ...hass, states: { ...hass.states, 'sensor.b_warnings': { state: '2', attributes: {} }, 'sensor.garden_battery': { state: '80', attributes: {} } }, entities: { ...hass.entities, 'sensor.b_warnings': entry('b'), 'sensor.garden_battery': entry('g', { area_id: 'yard' }) } };
    const named = withLink(place, 'entity', 'sensor.b_warnings'), r = resolvePlace(named, more), of = (/** @type {string} */ id) => /** @type {any} */ (r.sources.find((s) => s.id === id));
    assert.deepEqual([isExtra(of('b'), 'sensor.b_warnings'), isExtra(of('b'), 'weather.b'), isExtra(of('g'), 'sensor.garden_battery')], [true, false, false]);
    assert.deepEqual(sourceOrigin(r, of('b'), more), { linked: false, area: null, label: 'lake' });
    assert.deepEqual(withoutLink(named, 'entity', 'sensor.b_warnings'), withLink(place, 'entity', 'weather.a'));
});

test('links are added once and removed; a place whose zone goes is at its first zone', () => {
    const more = withLink(withLink({ ...place, exclude: ['weather.b'] }, 'entity', 'weather.b'), 'entity', 'weather.b');
    assert.deepEqual([more.entities, more.exclude], [['weather.a', 'weather.b'], []]);
    const zoned = { ...withLink(place, 'zone', 'zone.a'), position: { entity: 'zone.a' } };
    assert.deepEqual([withoutLink(zoned, 'zone', 'zone.a').zones, withoutLink(zoned, 'zone', 'zone.a').position], [[], null]);
    const gone = withoutSource({ ...place, readings: { humidity: 'a' } }, resolvePlace(place, hass).sources[0], hass);
    assert.deepEqual([gone.entities, gone.order, gone.readings], [[], [], {}]);
});

test('the order is stored whole; a reading\'s own source only when it differs from the order', () => {
    const r = resolvePlace(place, hass);
    assert.deepEqual(withOrder(r, 0, 2).order, ['g', 'b', 'a']);
    assert.deepEqual(withReading(r, 'temperature', 'b').readings, { temperature: 'b' });
    assert.deepEqual(withReading(r, 'temperature', 'a').readings, {});
    const own = resolvePlace(withReading(r, 'temperature', 'b'), hass);
    assert.equal(weatherNow(own, hass).state.attributes.temperature, 2);
    assert.deepEqual(withReading(own, 'temperature', null).readings, {});
    assert.deepEqual(withReading(own, 'temperature', 'a').readings, {}, 'back to the first by choosing it');
    // the first of the order does not have the cloud: the one that has it is no choice of its own
    assert.deepEqual(withReading(r, 'cloud_coverage', 'b', r.sources.filter((s) => s.id === 'b')).readings, {});
});

test('a forecast has its own choice, apart from the reading now', () => {
    const r = resolvePlace(place, hass), rows = readingRows(r, null, null, hass.states, { temperature: ['a', 'b'] });
    assert.deepEqual(rows.find((x) => x.reading === 'temperature')?.choicesAhead.map((s) => s.id), ['a', 'b']);
    const next = withReading(r, 'temperature', 'b', undefined, 'forecasts');
    assert.deepEqual([next.readings, next.forecasts], [{}, { temperature: 'b' }]);
    assert.deepEqual(withoutSource(next, r.sources.filter((s) => s.id === 'b')[0], hass).forecasts, {});
});
