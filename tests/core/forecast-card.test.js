/**
 * What the forecast card shows of a day (src/forecast/forecast-model.js): pure, from the day's weather state.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { barOf, rainOf, readingName, readingValueText, scaleOf } from '../../src/forecast/forecast-model.js';
import { daysFromToday, entryOfDay, momentOfDay } from '../../src/core/services/forecast-entries.js';

const day = (attributes) => ({ state: 'sunny', attributes: { temperature_unit: '°C', wind_speed_unit: 'km/h', precipitation_unit: 'mm', pressure_unit: 'hPa', ...attributes } });
const write = (v, digits) => String(Number(v.toFixed(digits)));

test('the days share one scale, from the lowest low to the highest high, with the freezing line while it is on it', () => {
    const days = [day({ temperature: 6, templow: -2 }), null, day({ temperature: 0, templow: -4 })], scale = scaleOf(days);
    assert.deepEqual(scale, { low: -4, high: 6, freezing: 60 });
    assert.deepEqual(barOf(days[0], scale), { top: 0, height: 80 });
    assert.deepEqual(barOf(days[2], scale), { top: 60, height: 40 });
    assert.equal(barOf(null, scale), null);
    // a day with only a low (today, in the evening) counts for the scale and has no bar
    assert.equal(barOf(day({ templow: -4 }), scale), null);
    assert.equal(scaleOf([day({ temperature: 12, templow: 4 })])?.freezing, null);
    assert.equal(scaleOf([day({ temperature: 42, templow: 22, temperature_unit: '°F' })])?.freezing, 50);
    assert.equal(scaleOf([null, day({})]), null);
    // every day the same: a bar of the whole height would say nothing, it has none
    assert.deepEqual(barOf(day({ temperature: 5, templow: 5 }), scaleOf([day({ temperature: 5, templow: 5 })])), { top: 0, height: 0 });
});

test('the rain: dry, a chance, an amount, or nothing where the forecast does not say', () => {
    assert.deepEqual(rainOf(day({ precipitation_probability: 0, precipitation: 0 }), write), { text: 'DRY', more: '', wet: false, share: 0 });
    // rain in the day's condition with a chance of 0 (Environment Canada): it is not a dry day
    assert.deepEqual(rainOf({ ...day({ precipitation_probability: 0 }), state: 'rainy' }, write), { text: 'RAIN', more: '', wet: true, share: 0 });
    assert.deepEqual(rainOf(day({ precipitation_probability: 41 }), write), { text: '41%', more: '', wet: true, share: 41 });
    assert.deepEqual(rainOf(day({ precipitation_probability: 100, precipitation: 1.94 }), write), { text: '100%', more: '1.9 mm', wet: true, share: 100 });
    assert.deepEqual(rainOf(day({ precipitation: 3 }), write), { text: '3 mm', more: '', wet: true, share: 100 });
    assert.deepEqual(rainOf(day({}), write), { text: '', more: '', wet: false, share: 0 });
    assert.deepEqual(rainOf(null, write), { text: '', more: '', wet: false, share: 0 });
});

test('a reading is written with its unit, a wind direction as a compass point', () => {
    const d = day({ wind_speed: 14.4, humidity: 71, dew_point: -3.2, wind_bearing: 350, pressure: 1009.4, uv_index: 3, precipitation: 0.54 });
    assert.deepEqual(['wind_speed', 'humidity', 'dew_point', 'wind_bearing', 'pressure', 'uv_index', 'precipitation', 'visibility'].map((a) => readingValueText(d, a, write)),
        ['14 km/h', '71%', '-3°', 'N', '1009 hPa', '3', '0.5 mm', '']);
    assert.equal(readingValueText(day({ pressure: 29.92, pressure_unit: 'inHg' }), 'pressure', write), '29.92 inHg');
    assert.deepEqual([readingName({ attribute: 'wind_gust_speed' }), readingName({ attribute: 'some_thing' }), readingName({ attribute: 'humidity', name: 'Damp' })], ['Gusts', 'some thing', 'Damp']);
});

test('days are calendar days here, also over a change of the clocks', () => {
    const now = new Date(2026, 11, 30, 22, 30).getTime();
    assert.deepEqual([0, 1.4, 1.6, 48].map((h) => daysFromToday(now + h * 3_600_000, now)), [0, 0, 1, 2]);
    assert.equal(new Date(momentOfDay(3, 12, now)).getDate(), 2);
    const spring = new Date(2027, 2, 13, 12).getTime();
    assert.equal(daysFromToday(momentOfDay(2, 12, spring), spring), 2);
    const list = [0, 1, 2].map((n) => ({ datetime: new Date(momentOfDay(n, 7, now)).toISOString(), temperature: n }));
    assert.deepEqual([0, 1, 2, 3].map((n) => entryOfDay(list, n, now)?.temperature), [0, 1, 2, undefined]);
});
