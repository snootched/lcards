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

test('Astrometrics: the Studio\'s upgrade wraps the flat form in map_range, and only settings', async () => {
    const { upgradeFollowValues } = await import('../../src/core/astrometrics/bindings.js');
    const config = {
        time_scale: { entity: 'input_number.speed', output: [0, 10] },
        camera: { view: { entity: 'input_select.views', views: ['a', 'b'] } },
        points: [{ id: 'p', entity: 'device_tracker.phone', latlon: { entity: 'device_tracker.phone' }, size: { entity: 'sensor.s', output: [1, 4] } }],
        objects: [
            { type: 'belt', id: 'b', radius: [40, { entity: 'sensor.r', output: [50, 80] }], color: { entity: 'light.x', attribute: 'rgb_color' }, opacity: { map_range: { entity: 'sensor.o' } } },
            { type: 'system', id: 'sol', objects: [{ type: 'sphere', id: 'earth', radius: { entity: 'sensor.e' } }] },
        ],
    };
    const { config: out, changed } = upgradeFollowValues(config);
    assert.equal(changed, 5);
    assert.deepEqual(out.time_scale, { map_range: { entity: 'input_number.speed', output: [0, 10] } });
    assert.deepEqual(out.camera, config.camera, 'a guided tour is not a setting');
    assert.equal(out.points[0].entity, 'device_tracker.phone', 'a point\'s own entity stays');
    assert.deepEqual(out.points[0].latlon, config.points[0].latlon, 'a position binding stays');
    assert.deepEqual(out.points[0].size, { map_range: { entity: 'sensor.s', output: [1, 4] } });
    assert.deepEqual(out.objects[0].radius, [40, { map_range: { entity: 'sensor.r', output: [50, 80] } }]);
    assert.deepEqual(out.objects[0].color, { map_range: { entity: 'light.x', attribute: 'rgb_color' } });
    assert.deepEqual(out.objects[0].opacity, config.objects[0].opacity, 'already map_range');
    assert.deepEqual(out.objects[1].objects[0].radius, { map_range: { entity: 'sensor.e' } }, 'inside a system');
    assert.deepEqual(upgradeFollowValues(out).changed, 0, 'once is enough');
});

test('Astrometrics: warp and camera.warp take when; the older { entity } form still works and is upgraded', async () => {
    const { upgradeFollowValues } = await import('../../src/core/astrometrics/follow-walk.js');
    const { warpFollow, warpFollowOn } = await import('../../src/core/astrometrics/warp-follow.js');
    const on = { entity_id: 'input_boolean.warp', state: 'on', attributes: {} };
    const off = { ...on, state: 'off' };
    const speed = { entity_id: 'sensor.speed', state: '7', attributes: { factor: 3 } };
    // either form names the entity; true / false do not follow
    assert.deepEqual(warpFollow({ entity: 'input_boolean.warp' }), { entity: 'input_boolean.warp' });
    assert.deepEqual(warpFollow({ when: { entity: 'input_boolean.warp' } }), { entity: 'input_boolean.warp' });
    assert.equal(warpFollow(true), null);
    assert.equal(warpFollow({ when: {} }), null);
    // no comparison: on while the entity is on (the released rule)
    assert.equal(warpFollowOn({ entity: 'input_boolean.warp' }, on), true);
    assert.equal(warpFollowOn({ entity: 'input_boolean.warp' }, off), false);
    assert.equal(warpFollowOn({ entity: 'input_boolean.warp' }, undefined), false);
    // a comparison decides
    assert.equal(warpFollowOn({ entity: 'sensor.speed', above: 5 }, speed), true);
    assert.equal(warpFollowOn({ entity: 'sensor.speed', below: 5 }, speed), false);
    assert.equal(warpFollowOn({ entity: 'input_boolean.warp', state: 'off' }, off), true);
    assert.equal(warpFollowOn({ entity: 'sensor.speed', attribute: 'factor' }, speed), true);
    // the Studio's upgrade
    const config = { warp: { entity: 'input_boolean.warp' }, camera: { warp: { entity: 'input_boolean.fly', attribute: 'x' } } };
    const found = /** @type {any[]} */ ([]);
    const { config: out, changed } = upgradeFollowValues(config, found);
    assert.equal(changed, 2);
    assert.deepEqual(out.warp, { when: { entity: 'input_boolean.warp' } });
    assert.deepEqual(out.camera.warp, { when: { entity: 'input_boolean.fly', attribute: 'x' } });
    assert.deepEqual(found.map(([, path]) => path.join('.')), ['warp', 'camera.warp']);
    assert.equal(upgradeFollowValues(out).changed, 0, 'once is enough');
    assert.equal(upgradeFollowValues({ warp: true }).changed, 0);
});
