/**
 * What the sky card says of a day (src/sky/sky-model.js): pure, from a position and a day.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { crossings, darkSky, dayOf, fullAt, highest, hoursOf, lengthText, reachOf, skyDay, stretches } from '../../src/sky/sky-model.js';

const H = 3_600_000, near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} for ${b}`);
const TORONTO = [43.65, -79.38], TROMSO = [69.65, 18.96];
/** Midnight to midnight in Toronto (UTC-5), 30 December 2026 */
const DAY = Date.UTC(2026, 11, 30, 5);

test('a winter day in Toronto: sunrise, sunset, noon, the daylight and how it grows', () => {
    const day = skyDay(...TORONTO, DAY, DAY + 24 * H);
    const [rise, set] = day.sunTurns;
    assert.deepEqual([day.sunTurns.length, rise.up, set.up], [2, true, false]);
    near(rise.t, Date.UTC(2026, 11, 30, 12, 51), 3 * 60_000, 'sunrise');
    near(set.t, Date.UTC(2026, 11, 30, 21, 50), 3 * 60_000, 'sunset');
    near(day.noon.altitude, 23.2, 0.5, 'highest');
    // the sun at its highest to the minute, halfway between sunrise and sunset (not on a ten minute step of the way)
    near(day.noon.t, (rise.t + set.t) / 2, 90_000, 'noon');
    assert.equal(highest((t) => -((t - 1_234_567) ** 2), 0, 3_000_000) - 1_234_567 < 30_000, true);
    near(day.daylight, set.t - rise.t, 60_000, 'daylight');
    assert.ok(day.change > 0 && day.change < 2 * 60_000);
    // twilight reaches past both
    assert.ok(day.light[0][0] < rise.t && day.light[0][1] > set.t);
    assert.ok(reachOf(day) > day.noon.altitude && reachOf(day) <= 95);
});

test('far north: the sun stays down in December and up in June, and it does not get dark then', () => {
    const winter = skyDay(...TROMSO, Date.UTC(2026, 11, 29, 23), Date.UTC(2026, 11, 30, 23));
    assert.deepEqual([winter.daylight, winter.sunTurns, winter.up], [0, [], []]);
    assert.ok(winter.noon.altitude < 0 && winter.light.length === 1);
    const from = Date.UTC(2026, 5, 20, 22), summer = skyDay(...TROMSO, from, from + 24 * H);
    assert.equal(summer.daylight, 24 * H);
    assert.deepEqual(darkSky(...TROMSO, from + 12 * H, () => 0), { kind: 'light' });
});

test('dark and clear: the longest stretch of the night with little cloud; no cloud known; cloud all night', () => {
    const noon = DAY + 12 * H;
    const all = darkSky(...TORONTO, noon, () => 10);
    assert.equal(all.kind, 'clear');
    near(all.from, Date.UTC(2026, 11, 30, 23, 32), 10 * 60_000, 'dusk');
    // clear only from 22:00 to 01:00 there
    const some = darkSky(...TORONTO, noon, (t) => (t >= DAY + 22 * H && t < DAY + 25 * H ? 20 : 80));
    assert.equal(some.kind, 'clear');
    near(some.from, DAY + 22 * H, 10 * 60_000, 'from');
    near(some.to, DAY + 25 * H, 10 * 60_000, 'to');
    assert.deepEqual(darkSky(...TORONTO, noon, () => 90), { kind: 'cloudy' });
    assert.equal(darkSky(...TORONTO, noon, () => null).kind, 'dark');
});

test('the hours of a reading: the record up to now, the forecast after it, null where nothing says', () => {
    const now = 3.5 * H, recorded = [{ t: -H, v: 5 }, { t: 1.5 * H, v: 20 }, { t: 3.2 * H, v: 30 }];
    const hourly = [3, 4, 5].map((h) => ({ datetime: new Date(h * H).toISOString(), cloud_coverage: h * 10 }));
    assert.deepEqual(hoursOf(recorded, hourly, 'cloud_coverage', 0, 7 * H, now).map((h) => h.v), [5, 20, 20, 30, 40, 50, null]);
    // without a record: the hour it is comes from the forecast, those before are not known
    assert.deepEqual(hoursOf([], hourly, 'cloud_coverage', 2 * H, 6 * H, now).map((h) => h.v), [null, 30, 40, 50]);
    assert.deepEqual([fullAt('cloud_coverage', [{ v: 3 }]), fullAt('uv_index', [{ v: 1 }]), fullAt('uv_index', [{ v: 9 }]), fullAt('wind_speed', [{ v: 40 }, { v: null }])], [100, 6, 9, 40]);
});

test('crossings, stretches, a day by the calendar and a length in words', () => {
    const wave = (t) => Math.sin((t / (12 * H)) * Math.PI);
    assert.deepEqual(crossings(wave, 0.5, 0, 24 * H).map((c) => [Math.round(c.t / H), c.up]), [[2, true], [10, false]]);
    assert.deepEqual(stretches(wave, -0.5, 0, 24 * H).map((s) => s.map((t) => Math.round(t / H))), [[0, 14], [22, 24]]);
    const { start, end } = dayOf(new Date(2026, 11, 30, 15, 20).getTime());
    assert.deepEqual([start, end], [new Date(2026, 11, 30).getTime(), new Date(2026, 11, 31).getTime()]);
    assert.equal(lengthText(8 * H + 59 * 60_000), '8 h 59');
});
