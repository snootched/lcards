/**
 * The one resolver for a setting that follows an entity (src/core/bindings/follow-value.js),
 * the shape every editor writes since 2026-12-21: `{ map_range: { ... } }` on every card and
 * Astrometrics, whose flat form (released 2026.11) is read the same way.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveFollow, followStates } from '../../src/core/bindings/follow-value.js';
import { resolveMapRange, collectDynamicValues, dynamicPatch } from '../../src/core/bindings/dynamic-values.js';
import { collectBindings, mapEntity, entityColor, whenValue } from '../../src/core/astrometrics/bindings.js';

const st = (state, attributes = {}) => ({ entity_id: 'x.y', state, attributes });

test('order: a matching state, then the range, then default', () => {
    const spec = { input: [0, 100], output: [0, 10], playing: 7, 'above:90': 9, default: 1 };
    assert.equal(resolveFollow(spec, st('playing')).value, 7, 'the exact state');
    assert.equal(resolveFollow(spec, st('95')).value, 9, 'a range key');
    assert.equal(resolveFollow(spec, st('50')).value, 5, 'the range');
    assert.equal(resolveFollow(spec, st('unavailable')).value, 1, 'default');
    assert.equal(resolveFollow({ output: [0, 10] }, st('unavailable')), undefined, 'nothing: the setting keeps its own default');
    assert.deepEqual(followStates(spec), { playing: 7, 'above:90': 9 });
});

test('input is optional: the entity\'s min and max, else 0 to 100', () => {
    assert.equal(resolveFollow({ output: [0, 10] }, st('50')).value, 5);
    assert.equal(resolveFollow({ output: [0, 10] }, st('5', { min: 0, max: 10 })).value, 5);
    assert.equal(resolveFollow({ input: [0], output: [0, 10] }, st('5')), undefined, 'a written range that is not two numbers gives nothing');
});

test('an on/off entity: the low end while inactive, the high end while active', () => {
    assert.equal(resolveFollow({ output: [2, 10] }, st('on')).value, 10);
    assert.equal(resolveFollow({ output: [2, 10] }, st('off')).value, 2);
    assert.equal(resolveFollow({ input: [0, 1], output: [2, 10] }, st('open')).value, 10);
    // with values per state, a state none names gives default, not an end
    assert.equal(resolveFollow({ output: [2, 10], playing: 5, default: 3 }, st('on')).value, 3);
});

test('colours: two outputs blend, a state picks, no output takes the entity\'s own colour', () => {
    assert.equal(resolveFollow({ input: [0, 100], output: ['#000000', '#ffffff'] }, st('50')).value, 'color-mix(in srgb, #000000 50%, #ffffff)');
    assert.equal(resolveFollow({ input: [0, 100], output: ['#000000', '#ffffff'] }, st('50'), { concrete: true }).value, '#808080', 'concrete for canvas');
    assert.equal(resolveFollow({ heat: 'var(--lcars-red)', default: 'var(--lcars-blue)' }, st('heat')).value, 'var(--lcars-red)');
    assert.equal(resolveFollow({ attribute: 'rgb_color' }, st('on', { rgb_color: [255, 120, 0] }), { colour: true }).value, 'rgb(255, 120, 0)');
    assert.equal(resolveFollow({ attribute: 'rgb_color', default: 'var(--lcars-blue)' }, st('off', {})).value, 'var(--lcars-blue)', 'a light that is off: default');
});

test('cards: map_range takes a value per state and default (2026-12-21)', () => {
    const states = { 'media_player.tv': st('paused'), 'sensor.t': st('unavailable') };
    const { specs } = collectDynamicValues({
        entity: 'media_player.tv',
        style: { border: { width: { map_range: { playing: 10, paused: 4, default: 1 } } }, opacity: { map_range: { entity: 'sensor.t', output: [0, 1], default: 0.3 } } },
    });
    assert.deepEqual(dynamicPatch(specs, (id) => states[id], { cardEntity: 'media_player.tv' }), { style: { border: { width: 4 }, opacity: 0.3 } });
    assert.equal(resolveMapRange({ attribute: 'brightness_pct', output: [0, 20] }, st('on', { brightness: 255 })), 20);
});

test('Astrometrics: map_range and the flat form give the same value; when on an on/off setting', () => {
    const flat = { entity: 'sensor.p', input: [0, 100], output: [5, 40], playing: 12 };
    for (const entity of [st('25'), st('playing'), st('unavailable')]) {
        assert.equal(mapEntity({ map_range: flat }, entity, 'active'), mapEntity(flat, entity, 'active'));
    }
    assert.equal(entityColor({ map_range: { entity: 'x.y', heat: 'orange', default: 'blue' } }, st('heat'), 'active'), 'orange');
    assert.equal(entityColor({ map_range: { entity: 'x.y', input: [0, 100], output: ['#000000', '#ffffff'] } }, st('100'), 'active'), '#ffffff');
    const config = {
        objects: [
            { type: 'grid', id: 'g', opacity: { map_range: flat }, radius: flat, visible: { when: { entity: 'binary_sensor.door', state: 'on' } } },
        ],
    };
    const found = collectBindings(config).map((b) => `${b.path.join('.')}:${b.kind}:${b.entities.join(',')}`).sort();
    assert.deepEqual(found, ['opacity:number:sensor.p', 'radius:number:sensor.p', 'visible:bool:binary_sensor.door']);
    assert.equal(whenValue({ entity: 'binary_sensor.door', state: 'on' }, st('on')), true);
    assert.equal(whenValue({ entity: 'binary_sensor.door', state: 'on' }, st('off')), false);
    assert.equal(whenValue({ entity: 'binary_sensor.door', state: 'on' }, undefined), null);
});
