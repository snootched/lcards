/**
 * Dynamic values (src/core/bindings/dynamic-values.js): a card setting written as
 * { map_range } is lifted out of the config and comes back as a patch of its
 * mapped value. A config without one is left untouched.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { collectDynamicValues, isMapRangeValue, isWhenValue, whenItems, resolveWhenAll, resolveMapRange, dynamicPatch, dynamicEntities, dynamicKeys, dynamicValues, entityNumber } from '../../src/core/bindings/dynamic-values.js';
import { ACTIVE_STATES, classifyState } from '../../src/utils/entity-states.js';

const MR = (extra = {}) => ({ map_range: { entity: 'sensor.level', input: [0, 100], output: [2, 12], ...extra } });
const states = {
    'sensor.level': { state: '50', attributes: { raw: 25 } },
    'light.desk': { state: 'on', attributes: { brightness: 255 } },
    'sensor.bad': { state: 'unavailable', attributes: {} },
};
const stateOf = (id) => states[id];

test('a config without dynamic values is left alone (null: the card takes its usual path)', () => {
    const config = { type: 'custom:lcards-button', entity: 'light.desk', style: { border: { width: 4 } }, text: { name: { content: 'A' } } };
    assert.equal(collectDynamicValues(config), null);
    assert.equal(collectDynamicValues({}), null);
});

test('only the exact { map_range } form counts', () => {
    assert.equal(isMapRangeValue(MR()), true);
    assert.equal(isMapRangeValue({ map_range: {}, other: 1 }), false, 'another key beside it');
    assert.equal(isMapRangeValue({ entity: 'sensor.level', input: [0, 1], output: [0, 1] }), false, 'the bare form is not taken on cards');
    assert.equal(isMapRangeValue({ map_range: [1, 2] }), false);
    assert.equal(isMapRangeValue('x'), false);
});

test('dynamic values are found by path and lifted out; the input is not mutated', () => {
    const config = Object.freeze({ entity: 'light.desk', height: MR(), style: Object.freeze({ border: Object.freeze({ width: MR({ output: [1, 9] }), radius: 8 }) }) });
    const found = collectDynamicValues(config);
    assert.deepEqual(found.specs.map((s) => s.path.join('.')).sort(), ['height', 'style.border.width']);
    assert.deepEqual(found.config, { entity: 'light.desk', style: { border: { radius: 8 } } });
    assert.ok(isMapRangeValue(config.height), 'the original still holds it');
});

test('parts that resolve map_range themselves, hold other cards or are lists are not touched', () => {
    const config = {
        animations: [{ preset: 'pulse', duration: MR() }],
        background_animation: [{ preset: 'grid', config: { line_spacing: MR() } }],
        shape_texture: { preset: 'level', opacity: MR(), config: { fill_pct: MR() } },
        rules: [{ apply: { overlays: { x: { style: { opacity: MR() } } } } }],
        tap_action: { action: 'call-service', data: { v: MR() } },
        card: { type: 'tile', x: MR() },
        style: { ranges: [{ min: MR() }] },
    };
    const found = collectDynamicValues(config);
    assert.deepEqual(found.specs.map((s) => s.path.join('.')), ['shape_texture.opacity'], 'only the texture\'s own opacity (its config resolves itself)');
    assert.ok(isMapRangeValue(found.config.animations[0].duration));
    assert.ok(isMapRangeValue(found.config.shape_texture.config.fill_pct));
    assert.ok(isMapRangeValue(found.config.style.ranges[0].min), 'a list item is left as it was');
});

test('resolveMapRange: numbers map and clamp, colours blend, attribute, failures are undefined', () => {
    assert.equal(resolveMapRange(MR().map_range, states['sensor.level']), 7);
    assert.equal(resolveMapRange({ entity: 'x', input: [0, 25], output: [0, 10] }, states['sensor.level']), 10, 'clamped by default');
    assert.equal(resolveMapRange({ entity: 'x', input: [0, 25], output: [0, 10], clamp: false }, states['sensor.level']), 20);
    assert.equal(resolveMapRange({ attribute: 'raw', input: [0, 100], output: [0, 1] }, states['sensor.level']), 0.25);
    assert.equal(resolveMapRange({ attribute: 'brightness', input: [0, 255], output: [0, 100] }, states['light.desk']), 100);
    assert.equal(resolveMapRange(MR().map_range, states['sensor.bad']), undefined, 'not a number');
    assert.equal(resolveMapRange(MR().map_range, undefined), undefined, 'no entity');
    assert.equal(resolveMapRange({ input: [0], output: [0, 1] }, states['sensor.level']), undefined, 'a bad range');
    assert.equal(resolveMapRange({ attribute: 'missing', input: [0, 1], output: [0, 1] }, states['sensor.level']), undefined, 'a missing attribute is not 0');
    const colour = resolveMapRange({ input: [0, 100], output: ['#000000', '#ffffff'] }, states['sensor.level']);
    assert.equal(colour, 'color-mix(in srgb, #000000 50%, #ffffff)', 'a live CSS blend, not a fixed colour');
    assert.equal(resolveMapRange({ input: [0, 100], output: ['#000000', '#ffffff'] }, { state: '0', attributes: {} }), '#000000');
    assert.equal(resolveMapRange({ input: [0, 100], output: ['nonsense', '#ffffff'] }, states['sensor.level']), undefined, 'not colours');
});

test('dynamicPatch: config-shaped, unresolved values left out, the card entity as the default', () => {
    const { specs } = collectDynamicValues({
        entity: 'sensor.level',
        height: { map_range: { input: [0, 100], output: [40, 140] } },
        style: { border: { width: MR({ entity: 'sensor.bad' }) }, opacity: MR({ output: [0, 1] }) },
    });
    assert.deepEqual(dynamicPatch(specs, stateOf, { cardEntity: 'sensor.level' }), { height: 90, style: { opacity: 0.5 } });
    assert.deepEqual(dynamicEntities(specs, 'sensor.level').sort(), ['sensor.bad', 'sensor.level']);
    assert.deepEqual(dynamicPatch(specs, stateOf, {}), { style: { opacity: 0.5 } }, 'no entity anywhere: left out');
});

test('a mapped number carries no floating-point tail', () => {
    const mr = { input: [0, 100], output: [0, 12] };
    assert.equal(resolveMapRange(mr, { state: '10', attributes: {} }), 1.2);
    assert.equal(resolveMapRange({ input: [0, 100], output: [1, 8] }, { state: '10', attributes: {} }), 1.7);
});

test('style.card is the card\'s own surface (found); an embedded card\'s config is not', () => {
    const found = collectDynamicValues({ style: { card: { color: { background: MR() } } }, symbiont: { card: { height: MR() } }, card: { height: MR() } });
    assert.deepEqual(found?.specs.map((s) => s.path.join('.')), ['style.card.color.background']);
});

test('fixed settings (structure, timing, formatting) are not lifted', () => {
    const mr = { map_range: { input: [0, 100], output: [1, 9] } };
    const config = { grid_options: { columns: mr }, z_index: mr, control: { step: mr }, value_tween: { duration: mr }, style: { stroke: { dash_array: mr, width: mr } }, grid: { columns: mr, gap: mr } };
    const found = collectDynamicValues(config).specs.map((s) => s.path.join('.'));
    assert.deepEqual(found.sort(), ['grid.gap', 'style.stroke.width']);
});

test('a JavaScript template on a number setting is a dynamic value; elsewhere it stays in the config', async () => {
    const { isJsTemplate, templateNumber } = await import('../../src/core/bindings/dynamic-values.js');
    assert.equal(isJsTemplate('[[[ return 4 ]]]'), true);
    assert.equal(isJsTemplate('x [[[ return 4 ]]]'), false);
    assert.equal(isJsTemplate('{{ states("a.b") }}'), false);
    const config = { style: { border: { width: '[[[ return 4 ]]]' } }, text: { name: { content: '[[[ return "A" ]]]' } } };
    // without a schema nothing is lifted
    assert.equal(collectDynamicValues(config), null);
    const found = collectDynamicValues(config, { isNumberSetting: (path) => path.join('.') === 'style.border.width' });
    assert.deepEqual(found.specs, [{ path: ['style', 'border', 'width'], template: '[[[ return 4 ]]]' }]);
    assert.equal(found.config.style.border.width, undefined);
    assert.equal(found.config.text.name.content, '[[[ return "A" ]]]');
    assert.deepEqual(dynamicPatch(found.specs, () => undefined, { evaluate: () => '7.5' }), { style: { border: { width: 7.5 } } });
    // not a number: left out, the setting's default applies
    assert.deepEqual(dynamicPatch(found.specs, () => undefined, { evaluate: () => '[[[ return 4 ]]]' }), {});
    assert.deepEqual(dynamicPatch(found.specs, () => undefined, { evaluate: () => '' }), {});
    assert.equal(templateNumber(3), 3);
    assert.deepEqual(dynamicEntities(found.specs, 'light.x'), []);
});

test('smooth: a number through map_range glides (300 ms unless set), a template steps', async () => {
    const { dynamicValues, glide, DEFAULT_SMOOTH } = await import('../../src/core/bindings/dynamic-values.js');
    const state = () => ({ state: '50', attributes: {} });
    const specs = [
        { path: ['a'], mapRange: { input: [0, 100], output: [0, 10] } },
        { path: ['b'], mapRange: { input: [0, 100], output: [0, 10], smooth: 0 } },
        { path: ['c'], mapRange: { input: [0, 100], output: [0, 10], smooth: 800 } },
        { path: ['d'], template: '[[[ return 4 ]]]' },
    ];
    const values = dynamicValues(specs, state, { cardEntity: 'sensor.x', evaluate: () => 4 });
    assert.deepEqual(values.map((v) => [v.path[0], v.value, v.smooth]), [['a', 5, DEFAULT_SMOOTH], ['b', 5, 0], ['c', 5, 800], ['d', 4, 0]]);
    assert.equal(DEFAULT_SMOOTH, 300);
    assert.equal(glide(0, 10, 0), 0);
    assert.equal(glide(0, 10, 1), 10);
    assert.equal(glide(0, 10, 2), 10);
    assert.ok(glide(0, 10, 0.5) > 5 && glide(0, 10, 0.5) < 10, 'eased out: past halfway at half time');
});

test('when: an on/off setting follows a condition; a JavaScript template gives true or false', async () => {
    const { resolveWhen, templateBoolean, isWhenValue, dynamicValues } = await import('../../src/core/bindings/dynamic-values.js');
    const st = (state, attributes = {}) => ({ state, attributes });
    assert.equal(resolveWhen({ state: 'on' }, st('on')), true);
    assert.equal(resolveWhen({ state: 'on' }, st('off')), false);
    // a bare on / off in YAML arrives as true / false
    assert.equal(resolveWhen({ state: true }, st('on')), true);
    assert.equal(resolveWhen({ state: false }, st('on')), false);
    assert.equal(resolveWhen({ not_state: false }, st('on')), true);
    assert.equal(resolveWhen({ not_state: 'unavailable' }, st('unavailable')), false);
    assert.equal(resolveWhen({ not_state: 'off' }, st('unavailable')), true);
    assert.equal(resolveWhen({ above: 50 }, st('51')), true);
    assert.equal(resolveWhen({ above: 50 }, st('50')), false);
    assert.equal(resolveWhen({ at_least: 50 }, st('50')), true);
    assert.equal(resolveWhen({ above: 20, below: 80 }, st('50')), true);
    assert.equal(resolveWhen({ above: 20, below: 80 }, st('90')), false);
    assert.equal(resolveWhen({ at_most: 5 }, st('unavailable')), false, 'no number: a numeric comparison does not hold');
    assert.equal(resolveWhen({ attribute: 'brightness', above: 100 }, st('on', { brightness: 200 })), true);
    assert.equal(resolveWhen({ state: 'on' }, undefined), undefined, 'no entity: the default applies');
    assert.equal(resolveWhen({ entity: 'a.b' }, st('on')), undefined, 'no comparison: the default applies');
    assert.equal(templateBoolean(true), true);
    assert.equal(templateBoolean(' False '), false);
    assert.equal(templateBoolean('yes'), undefined);
    assert.equal(isWhenValue({ when: { state: 'on' } }), true);
    assert.equal(isWhenValue({ when: { state: 'on' }, x: 1 }), false);

    const config = { show_icon: { when: { state: 'on' } }, text: { name: { show: '[[[ return true ]]]' } }, sounds: { enabled: { when: { state: 'on' } } } };
    assert.equal(collectDynamicValues(config), null, 'without a schema nothing is lifted');
    const found = collectDynamicValues(config, { isBooleanSetting: (path) => ['show_icon', 'text.name.show'].includes(path.join('.')) });
    assert.deepEqual(found.specs.map((s) => s.path.join('.')), ['show_icon', 'text.name.show']);
    assert.deepEqual(found.config.sounds.enabled, { when: { state: 'on' } }, 'a setting that does not follow keeps what was written');
    assert.deepEqual(dynamicEntities(found.specs, 'light.x'), ['light.x']);
    const values = dynamicValues(found.specs, () => st('on'), { cardEntity: 'light.x', evaluate: () => 'true' });
    assert.deepEqual(values.map((v) => [v.path.join('.'), v.value, v.smooth]), [['show_icon', true, 0], ['text.name.show', true, 0]]);
});

test('smooth: a colour glides along its blend (mix: its two colours and where it stands)', async () => {
    const { dynamicValues, blendColours } = await import('../../src/core/bindings/dynamic-values.js');
    const specs = [{ path: ['c'], mapRange: { input: [0, 100], output: ['#000000', '#ffffff'] } }, { path: ['d'], mapRange: { input: [0, 100], output: ['#000000', '#ffffff'], smooth: 0 } }];
    const [c, d] = dynamicValues(specs, () => ({ state: '25', attributes: {} }), { cardEntity: 'sensor.x' });
    assert.equal(c.smooth, 300);
    assert.equal(c.mix.t, 0.25);
    assert.equal(c.value, blendColours(c.mix.a, c.mix.b, 0.25));
    assert.match(c.value, /^color-mix\(in srgb, .+ 75%, .+\)$/);
    assert.equal(d.smooth, 0);
    assert.equal(blendColours('red', 'blue', 0), 'red');
    assert.equal(blendColours('red', 'blue', 1), 'blue');
});

test('a map_range merged into a preset\'s object value follows as a whole, and the preset\'s keys stay as the default', () => {
    const mapRange = { input: [0, 100], output: ['var(--lcars-blue)', 'var(--lcars-red)'] };
    // what the config merge gives for `text.default.color: { map_range }` over a preset's colour per state,
    // and for `padding: { map_range }` over a preset's padding per side
    const config = {
        text: { default: { color: { default: 'black', active: 'white', map_range: mapRange } }, name: { padding: { left: 0, right: 24, map_range: { input: [0, 100], output: [2, 30] } } } },
        // not a range: left alone
        other: { map_range: { speed: 2 }, size: 4 }
    };
    const found = collectDynamicValues(config);
    assert.deepEqual(found.specs.map((s) => s.path.join('.')), ['text.default.color', 'text.name.padding']);
    assert.deepEqual(found.config.text.default.color, { default: 'black', active: 'white' });
    assert.deepEqual(found.config.text.name.padding, { left: 0, right: 24 });
    assert.deepEqual(found.config.other, config.other);
    const patch = dynamicPatch(found.specs.filter((s) => s.path.at(-1) === 'padding'), () => ({ state: '50' }), { cardEntity: 'sensor.level' });
    assert.equal(patch.text.name.padding, 16);
});

test('an on/off entity reads as 1 while active and 0 while inactive; unavailable and unknown stay "no number"', () => {
    const mr = { input: [0, 1], output: [100, 300] };
    assert.equal(resolveMapRange(mr, { state: 'off', attributes: {} }), 100);
    assert.equal(resolveMapRange(mr, { state: 'on', attributes: {} }), 300);
    // every state of the cards' active list is on; any other text is off
    for (const state of ACTIVE_STATES) assert.equal(resolveMapRange(mr, { state, attributes: {} }), 300, state);
    for (const state of ['closed', 'idle', 'not_home', 'unlocked', 'disarmed', 'below_horizon']) assert.equal(resolveMapRange(mr, { state, attributes: {} }), 100, state);
    for (const state of ['unavailable', 'unknown', '']) assert.equal(resolveMapRange(mr, { state, attributes: {} }), undefined, state);
    // a number is still a number, and wins over the reading by state
    assert.equal(resolveMapRange({ input: [0, 100], output: [0, 10] }, { state: '50', attributes: {} }), 5);
    assert.deepEqual(entityNumber({}, { state: '50' }), { value: 50, onOff: false });
    assert.deepEqual(entityNumber({}, { state: 'open' }), { value: 1, onOff: true });
    // an attribute: a boolean, or text by the same list
    assert.equal(resolveMapRange({ ...mr, attribute: 'charging' }, { state: '80', attributes: { charging: true } }), 300);
    assert.equal(resolveMapRange({ ...mr, attribute: 'charging' }, { state: '80', attributes: { charging: false } }), 100);
    assert.equal(resolveMapRange({ ...mr, attribute: 'hvac_action' }, { state: 'heat', attributes: { hvac_action: 'idle' } }), 100);
    assert.equal(resolveMapRange({ ...mr, attribute: 'gone' }, { state: 'on', attributes: {} }), undefined);
    assert.equal(classifyState('unknown'), 'unavailable');
});

test('the card\'s own state classification decides on and off for a followed entity', () => {
    const mr = { input: [0, 1], output: [2, 12] };
    const specs = [{ path: ['style', 'border', 'width'], mapRange: { ...mr, entity: 'vacuum.robot' } }];
    const stateOf = () => ({ state: 'error', attributes: {} });
    // by the plain list "error" is inactive
    assert.deepEqual(dynamicPatch(specs, stateOf), { style: { border: { width: 2 } } });
    // a card that classifies it as active
    assert.deepEqual(dynamicPatch(specs, stateOf, { classify: () => 'active' }), { style: { border: { width: 12 } } });
    // a custom bucket is neither: the setting keeps its default
    assert.deepEqual(dynamicPatch(specs, stateOf, { classify: () => 'work_zone' }), {});
});

test('brightness_pct: a light\'s brightness as 0 to 100, wherever a config names an attribute', async () => {
    const { readAttribute } = await import('../../src/utils/entity-attribute.js');
    const { resolveWhen } = await import('../../src/core/bindings/dynamic-values.js');
    const on = { state: 'on', attributes: { brightness: 128, effect: 'none' } };
    const off = { state: 'off', attributes: { brightness: null } };
    assert.equal(readAttribute(on, 'brightness_pct'), 50);
    assert.equal(readAttribute(on, 'brightness'), 128);
    assert.equal(readAttribute(off, 'brightness_pct'), 0);
    assert.equal(readAttribute({ state: 'on', attributes: {} }, 'brightness_pct'), undefined);
    assert.equal(readAttribute(undefined, 'brightness_pct'), undefined);
    // a followed number and a followed switch
    assert.equal(entityNumber({ attribute: 'brightness_pct' }, on).value, 50);
    assert.equal(resolveMapRange({ attribute: 'brightness_pct', input: [0, 100], output: [0, 20] }, on), 10);
    assert.equal(resolveWhen({ attribute: 'brightness_pct', above: 40 }, on), true);
    assert.equal(resolveWhen({ attribute: 'brightness_pct', above: 40 }, off), false);
});

test('a span control: a slider\'s range and a chart\'s window follow one console key, a value per state', () => {
    // the slider's range in hours from now, the chart's window as time spans: one key names the span
    const slider = { console: 'wx', control: { key: 'time.offset_h', step: 1,
        min: { map_range: { key: 'time.span', '24h': -6, '3d': -24, '10d': -48, default: -24 } },
        max: { map_range: { key: 'time.span', '24h': 18, '3d': 48, '10d': 192, default: 48 } } } };
    const found = collectDynamicValues(slider);
    assert.deepEqual(found.specs.map((s) => s.path.join('.')).sort(), ['control.max', 'control.min']);
    assert.deepEqual(found.config.control, { key: 'time.offset_h', step: 1 }, 'the descriptors are out of the config');
    assert.deepEqual(dynamicKeys(found.specs, 'wx'), [{ console: 'wx', key: 'time.span' }]);
    const at = (/** @type {any} */ span, /** @type {any} */ specs = found.specs) => dynamicPatch(specs, () => undefined, { cardConsole: 'wx', keyValue: () => span });
    assert.deepEqual(at('24h').control, { min: -6, max: 18 });
    assert.deepEqual(at('10d').control, { min: -48, max: 192 });
    // no value yet, or one the map does not know: the default
    assert.deepEqual(at(undefined).control, { min: -24, max: 48 });
    assert.deepEqual(at('2w').control, { min: -24, max: 48 });
    // the range glides to its new ends (a number), so the ruler zooms
    assert.equal(dynamicValues(found.specs, () => undefined, { cardConsole: 'wx', keyValue: () => '3d' }).every((v) => v.smooth === 300 && typeof v.value === 'number'), true);

    const chart = { console: 'wx',
        graph_span: { map_range: { key: 'time.span', '24h': '24h', '3d': '72h', '10d': '240h', default: '72h' } },
        span: { offset: { map_range: { key: 'time.span', '24h': '+18h', '3d': '+48h', '10d': '+192h', default: '+48h' } } } };
    const window = collectDynamicValues(chart);
    assert.deepEqual(window.specs.map((s) => s.path.join('.')).sort(), ['graph_span', 'span.offset']);
    assert.deepEqual(at('10d', window.specs), { graph_span: '240h', span: { offset: '+192h' } });
    assert.deepEqual(at(undefined, window.specs), { graph_span: '72h', span: { offset: '+48h' } });
    // text steps: nothing to glide between two time spans
    assert.equal(dynamicValues(window.specs, () => undefined, { cardConsole: 'wx', keyValue: () => '24h' }).every((v) => v.smooth === 0 && typeof v.value === 'string'), true);
});

test('when with a list: on while every condition holds, each on its own entity or console key', () => {
    const both = { when: [{ key: 'place', state: 'toronto' }, { key: 'drawer.place', state: false, default: true }] };
    assert.equal(isWhenValue(both), true);
    assert.equal(isWhenValue({ when: [] }), false, 'an empty list is no condition');
    assert.equal(isWhenValue({ when: ['x'] }), false);
    assert.deepEqual(whenItems(both.when).length, 2);
    assert.deepEqual(whenItems({ key: 'a' }), [{ key: 'a' }]);
    // off as soon as one fails, on while all hold, undefined while none fails and one cannot tell
    assert.equal(resolveWhenAll([{}, {}], () => true), true);
    assert.equal(resolveWhenAll([{}, {}, {}], (item) => (item === undefined ? true : false)), false);
    const answers = [true, undefined];
    assert.equal(resolveWhenAll([{}, {}], () => answers.shift()), undefined);
    assert.equal(resolveWhenAll([], () => true), undefined);

    const config = { console: 'wx', show_icon: both, style: { border: { width: 2 } } };
    const found = collectDynamicValues(config, { isBooleanSetting: (path) => path.join('.') === 'show_icon' });
    assert.deepEqual(found.specs.map((s) => s.path.join('.')), ['show_icon']);
    assert.equal(found.config.show_icon, undefined);
    assert.deepEqual(dynamicKeys(found.specs, 'wx'), [{ console: 'wx', key: 'place' }, { console: 'wx', key: 'drawer.place' }]);
    const at = (/** @type {Record<string, any>} */ keys) => dynamicPatch(found.specs, () => undefined, { cardConsole: 'wx', keyValue: (_c, key) => keys[key] }).show_icon;
    assert.equal(at({ place: 'toronto', 'drawer.place': false }), true);
    assert.equal(at({ place: 'toronto', 'drawer.place': true }), false, 'the deck is open');
    assert.equal(at({ place: 'halifax', 'drawer.place': false }), false, 'another place');
    // a key with no value: its own default, else off
    assert.equal(at({ place: 'toronto' }), true);
    assert.equal(at({ 'drawer.place': false }), false);
    // an entity beside a key: both are read
    const mixed = collectDynamicValues({ show_icon: { when: [{ entity: 'light.desk', state: 'on' }, { key: 'night', state: true }] } }, { isBooleanSetting: () => true });
    assert.deepEqual(dynamicEntities(mixed.specs, null), ['light.desk']);
    const lit = (/** @type {any} */ night) => dynamicPatch(mixed.specs, stateOf, { cardConsole: 'wx', keyValue: () => night }).show_icon;
    assert.deepEqual([lit(true), lit(false)], [true, false]);
});
