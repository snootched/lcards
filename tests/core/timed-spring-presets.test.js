/**
 * The anime.js 5 presets: snap, overshoot and settle (a spring stretched to settle
 * in `duration`) and power-fluctuation (opacity on the seeded `irregular` ease).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installJsdom } from '../helpers/jsdom-env.js';
import { getAnimationPreset } from '../../src/core/animation/presets.js';
import { registerBuiltinAnimationPresets } from '../../src/core/packs/animations/index.js';
import { ANIMATION_PRESET_PARAMS_SCHEMAS } from '../../src/cards/schemas/animation-preset-params-schemas.js';

installJsdom();
// after jsdom: anime.js reads `document` when it loads
const anime = await import('animejs');
/** @type {any} */ (window).lcards = { ...(/** @type {any} */ (window).lcards || {}), animejs: anime };
registerBuiltinAnimationPresets();

const build = (preset, params = {}) => getAnimationPreset(preset)({ preset, params });

for (const [preset, property, from, to, duration] of [
    ['snap', 'scale', 0.92, 1, 300],
    ['overshoot', 'scale', 0.8, 1, 600],
    ['settle', 'rotate', -4, 0, 1000],
]) {
    test(`${preset}: defaults match its schema, and the spring settles in duration`, () => {
        const { anime: a } = build(preset);
        assert.deepEqual(a[property], [from, to]);
        assert.equal(typeof a.ease, 'object', 'a spring');
        assert.ok(Math.abs(a.ease.settlingDuration - duration) <= duration * 0.05, `${a.ease.settlingDuration} ~ ${duration}`);
        const props = ANIMATION_PRESET_PARAMS_SCHEMAS[preset].properties;
        assert.equal(props.property.default, property);
        assert.equal(props.from.default, from);
        assert.equal(props.to.default, to);
        assert.equal(props.duration.default, duration);
        assert.equal(a.loop, false);
    });
}

test('timed springs: a longer duration settles later, bounce is clamped, an unknown property falls back', () => {
    assert.ok(build('snap', { duration: 900 }).anime.ease.settlingDuration > 800);
    assert.equal(build('overshoot', { bounce: 5 }).anime.ease.bounce <= 0.9 + 1e-9, true);
    const a = build('settle', { property: 'fill', from: 'red' }).anime;
    assert.deepEqual(a.rotate, [-4, 0], 'bad property and from fall back to the defaults');
    assert.deepEqual(build('settle', { property: 'translateY', from: -10 }).anime.translateY, [-10, 0]);
});

test('power-fluctuation: seeded irregular ease, the same curve for the same seed, another for another', () => {
    const one = build('power-fluctuation').anime;
    assert.deepEqual(one.opacity, [1, 0.35]);
    assert.equal(one.loop, true);
    assert.equal(one.alternate, true);
    const sample = (ease) => [0.1, 0.3, 0.5, 0.7, 0.9].map(ease);
    assert.deepEqual(sample(one.ease), sample(build('power-fluctuation').anime.ease), 'default seed is fixed');
    assert.notDeepEqual(sample(one.ease), sample(build('power-fluctuation', { seed: 42 }).anime.ease));
    assert.notDeepEqual(sample(one.ease), [0.1, 0.3, 0.5, 0.7, 0.9], 'uneven, not linear');
    const clamped = build('power-fluctuation', { min_opacity: -2, max_opacity: 7 }).anime.opacity;
    assert.deepEqual(clamped, [1, 0]);
});
