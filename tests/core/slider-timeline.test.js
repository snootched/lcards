/**
 * The slider as a timeline (src/cards/slider-timeline.js): scale labels for hours from now,
 * and the detent that pulls a release near a value onto it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hoursFromNowLabel, detentValue, bandLanes, bandAcross } from '../../src/cards/slider-timeline.js';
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

