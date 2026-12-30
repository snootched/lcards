/**
 * The slider as a timeline (src/cards/slider-timeline.js): scale labels for hours from now,
 * and the detent that pulls a release near a value onto it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hoursFromNowLabel, detentValue, bandLanes, bandAcross, clockTicks, timelineBadgeText, laneBox, dayKey, dayForecasts } from '../../src/cards/slider-timeline.js';
import { SLIDER_PRESETS } from '../../src/core/packs/style-presets/sliders/index.js';

test('labels: NOW at zero, else the weekday and day the hour falls on', () => {
    const now = Date.parse('2026-12-24T20:00:00Z'); // a Thursday
    assert.equal(hoursFromNowLabel(0, now, true), 'NOW');
    assert.equal(hoursFromNowLabel(24, now, true), 'FRI 25');
    assert.equal(hoursFromNowLabel(-24, now, true), 'WED 23');
    assert.equal(hoursFromNowLabel(-72, now, true), 'MON 21');
    assert.equal(hoursFromNowLabel(168, now, true), 'THU 31');
    // across a month and a year
    assert.equal(hoursFromNowLabel(192, now, true), 'FRI 1');
    // four hours on is still today
    assert.equal(hoursFromNowLabel(3, now, true), 'THU 24');
    assert.equal(hoursFromNowLabel(4, now, true), 'FRI 25');
    assert.equal(hoursFromNowLabel(NaN, now, true), '');
});

test('detent: a release within a few steps of the value lands on it', () => {
    // a number: within two steps
    assert.equal(detentValue(2, 0, 1), 0);
    assert.equal(detentValue(-2, 0, 1), 0);
    assert.equal(detentValue(3, 0, 1), 3);
    assert.equal(detentValue(5, 0, 3), 0, 'steps are the slider\'s own');
    assert.equal(detentValue(7, 0, 3), 7);
    // an object: its own reach, and a value other than zero
    assert.equal(detentValue(46, { value: 50, steps: 5 }, 1), 50);
    assert.equal(detentValue(44, { value: 50, steps: 5 }, 1), 44);
    assert.equal(detentValue(1, { value: 0, steps: 0 }, 1), 1, 'no reach: only the value itself');
    // none configured, or not a number: the value as released
    assert.equal(detentValue(1, undefined, 1), 1);
    assert.equal(detentValue(1, null, 1), 1);
    assert.equal(detentValue(1, 'now', 1), 1);
    assert.equal(detentValue(1, 0, NaN), 0, 'a slider with no step counts in ones');
});

test('a day carries its forecast: the sky, the high and the low, by the calendar\'s day', () => {
    const days = dayForecasts([
        { datetime: '2026-12-30T17:00:00Z', condition: 'cloudy', temperature: null, templow: -2.4 },
        { datetime: '2026-12-31T17:00:00Z', condition: 'partlycloudy', temperature: 7, templow: -0.3 },
        { datetime: '2027-01-01T17:00:00Z', condition: 'rainy', temperature: 3.6 },
        { datetime: '2027-01-01T23:00:00Z', condition: 'sunny', temperature: 9 },
        { datetime: '2027-01-02T17:00:00Z' }, { condition: 'sunny' }, null
    ], (v) => String(v).replace('-', '−'), true);
    // (an evening with no high left says that it is the low; the first entry of a day counts; no minus zero)
    assert.deepEqual([...days], [
        [dayKey(Date.parse('2026-12-30T01:00:00Z'), true), { sky: 'cloudy', text: 'LOW −2°' }],
        [dayKey(Date.parse('2026-12-31T23:59:00Z'), true), { sky: 'partlycloudy', text: '7° 0°' }],
        [dayKey(Date.parse('2027-01-01T00:00:00Z'), true), { sky: 'rainy', text: '4°' }]
    ]);
    assert.equal(dayForecasts(undefined).size, 0);
});

test('the timeline preset: a ruler with a tick a day, labelled as days', () => {
    const preset = /** @type {any} */ (SLIDER_PRESETS).timeline ?? /** @type {any} */ (SLIDER_PRESETS)['timeline'];
    assert.ok(preset, 'the preset exists');
    assert.equal(preset.extends, 'slider.gauge-basic');
    const { scale } = preset.style.gauge;
    assert.deepEqual([scale.tick_marks.major.interval, scale.tick_marks.minor.interval], [24, 6]);
    assert.deepEqual([scale.labels.format, scale.labels.show_unit], ['hours_from_now', false]);
});

test('lanes: as many rows as the highest lane a band names; a band without one fills the track', () => {
    const ranges = [{ min: -24, max: 0, lane: 1 }, { min: 0, max: 48, lane: 2 }, { min: 3, max: 9, lane: 3 }, { min: -5, max: 5 }, { value: 0, lane: 9 }];
    assert.equal(bandLanes(ranges), 3);
    assert.equal(bandLanes([{ min: 0, max: 1 }]), 0);
    assert.equal(bandLanes(undefined), 0);
    assert.deepEqual(bandAcross(1, 3), { from: 0, to: 1 / 3, lane: 1 });
    assert.deepEqual(bandAcross(3, 3), { from: 2 / 3, to: 1, lane: 3 });
    assert.deepEqual(bandAcross(undefined, 3), { from: 0, to: 1, lane: 0 });
    assert.deepEqual(bandAcross(2, 0), { from: 0, to: 1, lane: 0 });
    // a lane past the last is the last; a part of a lane is its whole
    assert.equal(bandAcross(7, 3).lane, 3);
    assert.equal(bandAcross(2.6, 3).lane, 2);
    assert.equal(bandAcross(0, 3).lane, 0);
});


test('clock ticks: marks fall on midnights and whole hours of the day, whatever the range starts at', () => {
    const now = Date.parse('2026-12-27T07:00:00Z'); // a Sunday, 07:00
    // three days: a day back, two ahead; a mark a day, small ones every six hours
    const three = clockTicks(-24, 48, 24, 6, { now, utc: true });
    assert.deepEqual(three.majors.map((m) => [m.value, m.label, m.kind]), [[-7, 'SUN 27', 'day'], [0, 'NOW', 'now'], [17, 'MON 28', 'day'], [41, 'TUE 29', 'day']]);
    // 06:00, 12:00 and 18:00 of each day, in hours from now
    assert.deepEqual(three.minors, [-19, -13, -1, 5, 11, 23, 29, 35, 47]);
    // a day: six hours back, eighteen ahead; a mark every three hours of the clock, named as times
    const one = clockTicks(-6, 18, 3, 1, { now, utc: true });
    assert.deepEqual(one.majors.map((m) => m.label), ['03:00', '06:00', 'NOW', '09:00', '12:00', '15:00', '18:00', '21:00', 'MON 28']);
    assert.equal(one.majors.find((m) => m.label === 'MON 28')?.value, 17);
    assert.equal(one.minors.length, 16, 'the other whole hours');
    assert.equal(one.minors.includes(0), false, 'NOW takes the place of the mark at 07:00');
    // ten days: two back, eight ahead; every midnight, a small mark at each noon
    const ten = clockTicks(-48, 192, 24, 12, { now, utc: true });
    assert.deepEqual(ten.majors.filter((m) => m.kind === 'day').map((m) => m.label), ['SAT 26', 'SUN 27', 'MON 28', 'TUE 29', 'WED 30', 'THU 31', 'FRI 1', 'SAT 2', 'SUN 3', 'MON 4']);
    assert.equal(ten.minors.length, 10);
    // every second day, counted from today's midnight
    assert.deepEqual(clockTicks(-48, 192, 48, 0, { now, utc: true }).majors.filter((m) => m.kind === 'day').map((m) => m.label), ['SUN 27', 'TUE 29', 'THU 31', 'SAT 2', 'MON 4']);
    // the 12 hour clock
    assert.deepEqual(clockTicks(-6, 18, 6, 0, { now, utc: true, hour12: true }).majors.map((m) => m.label), ['6 AM', 'NOW', '12 PM', '6 PM', 'MON 28']);
    // a range that does not hold now has no NOW; nothing for a range that is none
    assert.equal(clockTicks(24, 48, 24, 6, { now, utc: true }).majors.some((m) => m.kind === 'now'), false);
    assert.deepEqual(clockTicks(5, 5, 24, 6, { now, utc: true }), { majors: [], minors: [] });
    // time passes: the marks move toward now, the days keep their names
    const later = clockTicks(-24, 48, 24, 6, { now: now + 30 * 60000, utc: true });
    assert.deepEqual(later.majors.map((m) => [m.value, m.label]), [[-7.5, 'SUN 27'], [0, 'NOW'], [16.5, 'MON 28'], [40.5, 'TUE 29']]);
});

test('the badge on a timeline\'s handle: NOW at zero, else the moment and how far from now it is', () => {
    const moment = (/** @type {number} */ h) => `T${h}`;
    assert.equal(timelineBadgeText(0, moment), 'NOW');
    assert.equal(timelineBadgeText(21, moment), 'T21 · +21 H');
    assert.equal(timelineBadgeText(-3, moment), 'T-3 · -3 H');
    assert.equal(timelineBadgeText(1.5, moment), 'T1.5 · +1.5 H');
    assert.equal(timelineBadgeText(NaN, moment), '');
});

test('lane rows: they share the track, or are thin rows of a set height under the marks', () => {
    // no height: thirds of the track, 1 px apart
    assert.deepEqual(laneBox(1, 3, 60), { from: 0, size: 20, lane: 1 });
    assert.deepEqual(laneBox(2, 3, 60), { from: 21, size: 19, lane: 2 });
    // a band without a lane fills the track, whatever the lanes are
    assert.deepEqual(laneBox(undefined, 3, 60, { height: 10 }, 14), { from: 0, size: 60, lane: 0 });
    // a height: rows from the offset on (the caller's default: under the marks), 2 px apart
    assert.deepEqual(laneBox(1, 3, 60, { height: 10 }, 14), { from: 14, size: 10, lane: 1 });
    assert.deepEqual(laneBox(3, 3, 60, { height: 10 }, 14), { from: 38, size: 10, lane: 3 });
    assert.deepEqual(laneBox(2, 8, 60, { height: 6, gap: 1, offset: 20 }, 14), { from: 27, size: 6, lane: 2 });
    // not a height: as without one
    assert.deepEqual(laneBox(1, 2, 40, { height: 0 }), { from: 0, size: 20, lane: 1 });
});
