/**
 * Live data draws at once unless style.animation.value_tween is on
 * (src/charts/chart-live-updates.js, 2026-12-09).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { liveUpdateAnimation, ANIMATED_UPDATE_TYPES } from '../../src/charts/chart-live-updates.js';

const option = () => ({ animation: true, animationDuration: 800, animationDurationUpdate: 350 });

test('by default a live update draws at once (changed and appended points)', () => {
    const o = liveUpdateAnimation(option(), { chart_type: 'line' });
    assert.equal(o.animation, false, 'one repaint: zero durations alone still animate');
    assert.equal(o.animationDurationUpdate, 0);
    assert.equal(o.animationDuration, 0);
    assert.equal(liveUpdateAnimation(option(), {}).animationDurationUpdate, 0);
});

test('value_tween.enabled keeps the preset update time, or uses its duration', () => {
    assert.equal(liveUpdateAnimation(option(), { style: { animation: { value_tween: { enabled: true } } } }).animationDurationUpdate, 350);
    const t = liveUpdateAnimation(option(), { style: { animation: { value_tween: { enabled: true, duration: 120 } } } });
    assert.equal(t.animationDurationUpdate, 120);
    assert.equal(t.animationDuration, 120, 'appended points glide for the same time');
    assert.equal(liveUpdateAnimation(option(), { style: { animation: { value_tween: { enabled: false, duration: 120 } } } }).animationDurationUpdate, 0);
});

test('with animation off (reduced motion, preset none) updates stay instant', () => {
    const o = { animation: false, animationDurationUpdate: 350 };
    assert.equal(liveUpdateAnimation(o, { style: { animation: { value_tween: { enabled: true } } } }).animationDurationUpdate, 0);
});

test('gauges, dials and bar races keep animating their updates', () => {
    for (const chart_type of ANIMATED_UPDATE_TYPES) {
        const g = liveUpdateAnimation(option(), { chart_type });
        assert.equal(g.animationDurationUpdate, 350, chart_type);
        assert.equal(g.animationDuration, 800, chart_type);
    }
    assert.deepEqual([...ANIMATED_UPDATE_TYPES].sort(), ['barRace', 'gauge', 'radialBar']);
});
