/**
 * What the forecast card shows of a day (src/forecast/forecast-model.js): pure, from the day's weather state.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { barOf, clockText, daysReached, linesRoom, linesShown, rainOf, readingName, readingValueText, scaleOf, withNow } from '../../src/forecast/forecast-model.js';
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

test('a card not told how many days ends with the last one the forecast reaches', () => {
    const d = day({ temperature: 1 });
    assert.deepEqual([[d, d, null, null], [d, null, d, null], [null, null], []].map(daysReached), [2, 3, 0, 0]);
});

test('the lines a day has room for: the bar gives its room first, and the line that names the rest takes its own', () => {
    // a column 260 high whose head, low, smallest bar and rain take 190: 70 left for lines of 21.6
    const tight = { content: 190 + 4 * 21.6, room: 260, spare: 0, drawn: 4, line: 21.6, more: 22.4 };
    assert.deepEqual(linesRoom(tight), { all: 3, some: 2 });
    assert.deepEqual(linesShown(4, linesRoom(tight)), { count: 2, more: true });
    assert.deepEqual(linesShown(3, linesRoom(tight)), { count: 3, more: false });
    // the same column drawn with the two lines it keeps: the same answer, so it stands still
    assert.deepEqual(linesRoom({ ...tight, content: 260 - 22.4, room: 260, spare: 260 - 22.4 - 190 - 2 * 21.6, drawn: 2 }), { all: 3, some: 2 });
    // room to spare: the bar is taller than it has to be, and every line fits
    assert.deepEqual(linesShown(4, linesRoom({ content: 380, room: 380, spare: 380 - 190 - 4 * 21.6, drawn: 4, line: 21.6, more: 22.4 })), { count: 4, more: false });
    // no room for a line: none, and no line that would name them all
    assert.deepEqual(linesShown(2, linesRoom({ content: 190 + 2 * 21.6, room: 200, spare: 0, drawn: 2, line: 21.6, more: 22.4 })), { count: 0, more: false });
    // not measured yet: everything that is asked for
    assert.deepEqual(linesShown(5, null), { count: 5, more: false });
    assert.deepEqual(linesRoom({ content: 0, room: 0, spare: 0, drawn: 0, line: 0, more: 0 }), { all: 0, some: 0 });
});

test('a time of the day, as the user has it', () => {
    const t = new Date(2026, 11, 30, 14, 20, 20).getTime();
    assert.deepEqual([clockText(t, { time_format: '24' }), clockText(t, { time_format: '12' }), clockText(t)], ['14:20', '2:20 PM', '14:20']);
});

test('today with no entry left in the forecast is the weather as it is now: an entity\'s, or a place\'s', () => {
    const d = day({ temperature: 8, templow: 4 }), now = { entity_id: 'weather.place_hamburg', state: 'cloudy', attributes: { temperature: 7, humidity: 86 } };
    const [first, second] = withNow([null, d, null], now);
    assert.deepEqual([first.now, first.state, first.attributes.temperature, first.entity, second], [true, 'cloudy', 7, now, d]);
    // today has its entry: as it is; no forecast at all, nothing now, or a weather that is not available: no NOW
    const whole = [d, d];
    assert.equal(withNow(whole, now), whole);
    assert.deepEqual([withNow([null, null], now), withNow([null, d], null), withNow([null, d], { state: 'unavailable', attributes: {} })], [[null, null], [null, d], [null, d]]);
    // NOW counts for the scale, and has no bar of its own (no low)
    assert.deepEqual([scaleOf(withNow([null, d], now)), barOf(first, scaleOf([first, d]))], [{ low: 4, high: 8, freezing: null }, null]);
});
