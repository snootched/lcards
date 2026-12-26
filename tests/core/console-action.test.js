/**
 * The set-state card action (src/core/bindings/console-action.js) and console keys in
 * followed values (follow-value.js, dynamic-values.js): a key stands in for an entity.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isConsoleAction, consoleActionValue, consoleOfAction, consoleActionValues } from '../../src/core/bindings/console-action.js';
import { consoleEntity, followsKey, resolveFollow, followStates } from '../../src/core/bindings/follow-value.js';
import { resolveWhen, dynamicValues, dynamicKeys, dynamicEntities, collectDynamicValues } from '../../src/core/bindings/dynamic-values.js';

test('set-state needs a key and exactly one of value, toggle and step', () => {
    assert.ok(isConsoleAction({ key: 'field', value: 'clouds' }));
    assert.ok(isConsoleAction({ key: 'field', value: null }), 'null removes the key');
    assert.ok(isConsoleAction({ key: 'on', toggle: true }));
    assert.ok(isConsoleAction({ key: 'n', step: -3 }));
    assert.ok(!isConsoleAction({ value: 1 }));
    assert.ok(!isConsoleAction({ key: 'n' }));
    assert.ok(!isConsoleAction({ key: 'n', value: 1, step: 1 }));
    assert.ok(!isConsoleAction({ key: 'n', step: 'x' }));
    assert.ok(!isConsoleAction({ key: 'n', toggle: false }));
});

test('set, toggle and step', () => {
    assert.deepEqual(consoleActionValue({ key: 'f', value: 'sea_temperature' }, 'clouds'), { value: 'sea_temperature' });
    assert.deepEqual(consoleActionValue({ key: 'f', value: null }, 'clouds'), { value: null });
    assert.equal(consoleActionValue({ key: 'f', value: { a: 1 } }, undefined), null);

    assert.deepEqual(consoleActionValue({ key: 'on', toggle: true }, true), { value: false });
    assert.deepEqual(consoleActionValue({ key: 'on', toggle: true }, false), { value: true });
    assert.deepEqual(consoleActionValue({ key: 'on', toggle: true }, undefined), { value: true }, 'no value, no default: starts off');
    assert.deepEqual(consoleActionValue({ key: 'on', toggle: true, default: true }, undefined), { value: false });

    assert.deepEqual(consoleActionValue({ key: 'h', step: 3, min: -72, max: 168 }, 0), { value: 3 });
    assert.deepEqual(consoleActionValue({ key: 'h', step: 3, min: -72, max: 168 }, 167), { value: 168 });
    assert.deepEqual(consoleActionValue({ key: 'h', step: -6, min: -72 }, -70), { value: -72 });
    assert.deepEqual(consoleActionValue({ key: 'h', step: 0.1 }, 0.2), { value: 0.3 }, 'no floating point tail');
    assert.deepEqual(consoleActionValue({ key: 'h', step: 2, default: 10 }, undefined), { value: 12 });
    assert.deepEqual(consoleActionValue({ key: 'h', step: 2 }, 'text'), { value: 2 }, 'a value that is not a number starts from 0');
});

test('the console is the action\'s own, else the card\'s', () => {
    assert.equal(consoleOfAction({ key: 'a', console: 'energy' }, 'weather'), 'energy');
    assert.equal(consoleOfAction({ key: 'a' }, 'weather'), 'weather');
    assert.equal(consoleOfAction({ key: 'a' }, undefined), null);
});

test('a console value in an entity state\'s shape', () => {
    assert.deepEqual(consoleEntity(true), { state: 'on', attributes: {} });
    assert.deepEqual(consoleEntity(false), { state: 'off', attributes: {} });
    assert.deepEqual(consoleEntity(0.5), { state: '0.5', attributes: {} });
    assert.deepEqual(consoleEntity('clouds'), { state: 'clouds', attributes: {} });
    assert.equal(consoleEntity(undefined), undefined);
    assert.equal(consoleEntity(null), undefined);
    assert.ok(followsKey({ key: 'a' }) && !followsKey({ entity: 'x' }) && !followsKey({ key: '' }));
});

test('key and console are follow words, not states', () => {
    assert.deepEqual(followStates({ key: 'layer.x.on', console: 'weather', active: 1, inactive: 0.2 }), { active: 1, inactive: 0.2 });
});

test('a followed value reads a console key as it reads an entity', () => {
    // a number as it is
    assert.equal(resolveFollow({ key: 'layer.clouds.opacity' }, consoleEntity(0.4))?.value, 0.4);
    // mapped
    assert.equal(resolveFollow({ key: 'zoom', input: [0, 10], output: [1, 3] }, consoleEntity(5))?.value, 2);
    // a boolean by the state words
    assert.equal(resolveFollow({ key: 'on', active: 'red', inactive: 'blue' }, consoleEntity(true))?.value, 'red');
    assert.equal(resolveFollow({ key: 'on', active: 'red', inactive: 'blue' }, consoleEntity(false))?.value, 'blue');
    // a string as a state
    assert.equal(resolveFollow({ key: 'field', sea_temperature: 1, default: 0 }, consoleEntity('sea_temperature'))?.value, 1);
    assert.equal(resolveFollow({ key: 'field', sea_temperature: 1, default: 0 }, consoleEntity('clouds'))?.value, 0);
    // no value: the default
    assert.equal(resolveFollow({ key: 'zoom', default: 7 }, consoleEntity(undefined))?.value, 7);
    assert.equal(resolveFollow({ key: 'zoom' }, consoleEntity(undefined)), undefined);
});

test('when on a console key: true and false read as on and off; no value and no default is off', () => {
    assert.equal(resolveWhen({ key: 'layer.clouds.on', state: true }, consoleEntity(true)), true);
    assert.equal(resolveWhen({ key: 'layer.clouds.on', state: true }, consoleEntity(false)), false);
    assert.equal(resolveWhen({ key: 'field', state: 'sea_temperature' }, consoleEntity('sea_temperature')), true);
    assert.equal(resolveWhen({ key: 'field', state: 'sea_temperature' }, consoleEntity('clouds')), false);
    assert.equal(resolveWhen({ key: 'zoom', above: 2 }, consoleEntity(3)), true);
    assert.equal(resolveWhen({ key: 'layer.clouds.on', state: true }, undefined), false, 'never the setting\'s own default');
    assert.equal(resolveWhen({ key: 'layer.clouds.on', state: true, default: true }, undefined), true);
    // an entity when keeps its meaning, and gains default
    assert.equal(resolveWhen({ entity: 'light.x', state: 'on' }, undefined), undefined);
    assert.equal(resolveWhen({ entity: 'light.x', state: 'on', default: false }, undefined), false);
});

test('dynamic values: keys are read from the console, entities from Home Assistant, and neither is mistaken for the other', () => {
    const found = collectDynamicValues({
        type: 'custom:lcards-button', entity: 'light.desk', console: 'weather',
        style: {
            opacity: { map_range: { key: 'layer.clouds.opacity', default: 0.5 } },
            border: { width: { map_range: { key: 'zoom', console: 'energy', input: [0, 10], output: [1, 5] } } },
            card: { color: { background: { map_range: { key: 'layer.clouds.on', active: 'red', inactive: 'blue' } } } },
            padding: { map_range: { input: [0, 100], output: [0, 10] } },
        },
    });
    assert.ok(found);
    const { specs } = /** @type {NonNullable<typeof found>} */ (found);
    assert.deepEqual(dynamicEntities(specs, 'light.desk'), ['light.desk'], 'a key binding does not fall back to the card\'s entity');
    assert.deepEqual(dynamicKeys(specs, 'weather'), [
        { console: 'weather', key: 'layer.clouds.opacity' },
        { console: 'energy', key: 'zoom' },
        { console: 'weather', key: 'layer.clouds.on' },
    ]);
    assert.deepEqual(dynamicKeys(specs, null), [{ console: 'energy', key: 'zoom' }], 'a card with no console follows only keys that name one');

    /** @type {Record<string, Record<string, any>>} */
    const consoles = { weather: { 'layer.clouds.opacity': 0.8, 'layer.clouds.on': true }, energy: { zoom: 5 } };
    const values = dynamicValues(specs, (id) => (id === 'light.desk' ? { state: '50', attributes: {} } : undefined), {
        cardEntity: 'light.desk', cardConsole: 'weather', keyValue: (c, k) => consoles[c]?.[k],
    });
    const at = (/** @type {string} */ path) => values.find((v) => v.path.join('.') === path)?.value;
    assert.equal(at('style.opacity'), 0.8);
    assert.equal(at('style.border.width'), 3);
    assert.equal(at('style.card.color.background'), 'red');
    assert.equal(at('style.padding'), 5);

    // no console service, or no value yet: the binding's default, or nothing
    const bare = dynamicValues(specs, () => undefined, { cardEntity: 'light.desk', cardConsole: 'weather' });
    assert.deepEqual(bare.map((v) => [v.path.join('.'), v.value]), [['style.opacity', 0.5]]);
});

test('astrometrics: a setting follows a console key through the same binding, read as one id', async () => {
    const { collectBindings, mapEntity, whenValue, followSource, consoleSource, isBinding, isTourView } = await import('../../src/core/astrometrics/bindings.js');
    assert.ok(isBinding({ map_range: { key: 'zoom' } }) && isBinding({ key: 'zoom' }) && isBinding({ when: { key: 'on', state: true } }));
    assert.ok(isTourView({ key: 'zoom' }) && isTourView({ entity: 'input_select.stop' }), 'a tour follows a console key or an entity');
    assert.ok(!isTourView({ key: '' }) && !isTourView('over'), 'an empty key or a plain view name is no tour');
    assert.equal(followSource({ entity: 'light.x' }, 'weather'), 'light.x');
    assert.equal(followSource({ key: 'layer.clouds.opacity' }, 'weather'), 'console!weather!layer.clouds.opacity');
    assert.equal(followSource({ key: 'zoom', console: 'energy' }, 'weather'), 'console!energy!zoom');
    assert.equal(followSource({ key: 'zoom' }, null), null, 'no console to belong to');
    assert.deepEqual(consoleSource('console!weather!layer.clouds.opacity'), { console: 'weather', key: 'layer.clouds.opacity' });
    assert.equal(consoleSource('light.x'), null);

    const bindings = collectBindings({
        console: 'weather',
        clock: { rate: { map_range: { key: 'time.rate', default: 1 } } },
        objects: [
            { type: 'sphere', id: 'earth', radius: 15, opacity: { map_range: { key: 'layer.clouds.opacity' } } },
            { type: 'sphere', id: 'moon', radius: { map_range: { key: 'zoom', console: 'energy', input: [0, 10], output: [1, 3] } }, spin: { map_range: { entity: 'input_number.spin' } } },
        ],
    });
    const reads = Object.fromEntries(bindings.map((b) => [`${b.id}.${b.path.join('.')}`, b.entities]));
    assert.deepEqual(reads, {
        'earth.opacity': ['console!weather!layer.clouds.opacity'],
        'moon.radius': ['console!energy!zoom'],
        'moon.spin': ['input_number.spin'],
        '.clock.rate': ['console!weather!time.rate'],
    });
    assert.ok(bindings.find((b) => b.id === 'earth')?.live, 'opacity still eases in place');

    assert.equal(mapEntity({ key: 'zoom', input: [0, 10], output: [1, 3] }, consoleEntity(5)), 2);
    assert.equal(mapEntity({ key: 'layer.clouds.opacity' }, consoleEntity(0.4)), 0.4);
    assert.equal(mapEntity({ key: 'on', active: 1, inactive: 0.2 }, consoleEntity(true)), 1);
    assert.equal(mapEntity({ key: 'zoom', default: 7 }, undefined), 7);
    assert.equal(whenValue({ key: 'on', state: true }, consoleEntity(true)), true);
    assert.equal(whenValue({ key: 'on', state: true }, undefined), false);
});

test('set-state with play: its own way, with step as how far each step goes', async () => {
    const { isPlayAction, playOptions, playStep } = await import('../../src/core/bindings/console-action.js');
    assert.equal(isPlayAction({ key: 'time.offset_h', play: 'toggle' }), true);
    assert.equal(isPlayAction({ key: 'time.offset_h', play: false }), true);
    assert.equal(isPlayAction({ key: 'time.offset_h', play: 'yes' }), false);
    assert.equal(isPlayAction({ key: 'time.offset_h', step: 1 }), false);
    // play with a step is one action, not two ways at once; play with a value or a toggle is not valid
    assert.equal(isConsoleAction({ key: 'time.offset_h', play: 'toggle', step: 3, min: -72, max: 168 }), true);
    assert.equal(isConsoleAction({ key: 'time.offset_h', play: true }), true);
    assert.equal(isConsoleAction({ key: 'time.offset_h', play: true, value: 4 }), false);
    assert.equal(isConsoleAction({ key: 'time.offset_h', play: true, toggle: true }), false);
    assert.equal(isConsoleAction({ key: 'time.offset_h', play: true, step: 'fast' }), false);
    assert.equal(isConsoleAction({ play: true }), false);

    assert.deepEqual(playOptions({ key: 'k', play: true }), { step: 1, interval: 250, min: undefined, max: undefined, start: undefined });
    assert.deepEqual(playOptions({ key: 'k', play: true, step: 3, interval: 10, min: -72, max: 168, default: 0 }), { step: 3, interval: 50, min: -72, max: 168, start: 0 });
    const o = playOptions({ key: 'k', play: true, step: 3, min: -72, max: 168, default: 0 });
    assert.deepEqual(playStep(0, o), { value: 3, done: false });
    assert.deepEqual(playStep(undefined, o), { value: 3, done: false }, 'no value yet: from the default');
    assert.deepEqual(playStep(166, o), { value: 168, done: true }, 'the end of the range ends the play');
    assert.deepEqual(playStep(168, o), { value: 168, done: true });
    // backward: to min
    const back = playOptions({ key: 'k', play: true, step: -6, min: -72, max: 0 });
    assert.deepEqual(playStep(-70, back), { value: -72, done: true });
    // no range: it plays on
    assert.deepEqual(playStep(1e6, playOptions({ key: 'k', play: true })), { value: 1000001, done: false });
});

test('values: several keys in one press, on its own', () => {
    const action = { action: 'set-state', values: { place: 'cottage', 'place.weather': 'weather.cottage', 'place.name': 'COTTAGE', level: 3, on: true, gone: null } };
    assert.equal(isConsoleAction(action), true);
    assert.deepEqual(consoleActionValues(action), action.values);
    // not beside a key or another way
    for (const extra of [{ key: 'place' }, { value: 1 }, { toggle: true }, { step: 1 }, { play: true }]) {
        assert.equal(isConsoleAction({ ...action, ...extra }), false, JSON.stringify(extra));
    }
    // an empty map, a list, a bad key or a value that is not a number, text, on/off or null
    for (const values of [{}, [], 'place', { 'Bad Key': 1 }, { place: { id: 1 } }, { place: [1] }]) {
        assert.equal(isConsoleAction({ action: 'set-state', values }), false, JSON.stringify(values));
        assert.equal(consoleActionValues({ values }), null);
    }
    // an action without values is not one
    assert.equal(consoleActionValues({ action: 'set-state', key: 'a', value: 1 }), null);
});
