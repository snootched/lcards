/**
 * Keypad card (spike, 2026-12-22): the pure parts in src/cards/keypad-config.js.
 * The rendering side is in tests/browser/keypad.spec.js.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    keypadKeys, keypadKeyLooks, buttonPresetHasFill, keyCells, pressKey, readoutText, submitCall, decorationCode, normalizeKey, roleLabel,
} from '../../src/cards/keypad-config.js';
import { KEYPAD_PRESETS } from '../../src/core/packs/style-presets/keypads/index.js';

/** The base preset's role settings (labels) and a small preset for the layer tests */
const ROLES = KEYPAD_PRESETS.base.roles;
const background = (/** @type {any} */ look) => look?.style?.card?.color?.background;
import { getKeypadSchema } from '../../src/cards/schemas/keypad-schema.js';

test('the phone layout is a readout, 1 2 3 on top, then CLR 0 ENT', () => {
    const keys = keypadKeys({}, ROLES);
    assert.equal(keys[0].role, 'readout');
    assert.deepEqual(keys.slice(1, 4).map((k) => k.label), ['1', '2', '3']);
    assert.deepEqual(keys.slice(-3).map((k) => k.label), ['CLR', '0', 'ENT']);
    // the readout spans the 3 columns: 5 full rows
    assert.equal(keyCells(keys), 15);
});

test('keys: calculator puts 7 8 9 on top; a list of keys is the card\'s own', () => {
    assert.deepEqual(keypadKeys({ keys: 'calculator' }).slice(1, 4).map((k) => k.value), ['7', '8', '9']);
    const keys = keypadKeys({ keys: ['A', 'B', { role: 'enter', span: 2 }] }, ROLES);
    assert.deepEqual(keys.map((k) => k.label), ['A', 'B', 'ENT']);
    assert.equal(keyCells(keys), 4);
});

test('a label: the key\'s, then its role\'s settings, then the role\'s words', () => {
    assert.equal(roleLabel('arm_home'), 'ARM HOME');
    assert.equal(roleLabel('readout'), '');
    // no preset: the role's words
    assert.deepEqual(keypadKeys({ keys: [{ role: 'clear' }, { role: 'arm_night' }] }).map((k) => k.label), ['CLEAR', 'ARM NIGHT']);
    const roles = { clear: { label: 'CLR' }, arm_night: { label: 'NIGHT', icon: 'mdi:weather-night' } };
    const keys = keypadKeys({ keys: [{ role: 'clear' }, { role: 'arm_night' }, { role: 'arm_night', label: 'SLEEP', icon: 'mdi:bed' }] }, roles);
    assert.deepEqual(keys.map((k) => k.label), ['CLR', 'NIGHT', 'SLEEP']);
    assert.deepEqual(keys.map((k) => k.icon), [undefined, 'mdi:weather-night', 'mdi:bed']);
});

test('the look in layers: preset key, colour in turn, preset role, button_template; then the card\'s roles and the key\'s own', () => {
    const preset = {
        key: { preset: 'keypad', text: { label: { position: 'bottom-right' } } },
        colors: ['red', 'blue'],
        roles: { readout: { style: { card: { color: { background: 'transparent' } } } }, clear: { label: 'CLR', color: 'black' } },
    };
    const keys = keypadKeyLooks({ keys: [{ role: 'readout' }, '1', '2', { role: 'clear' }, '3', { role: 'enter' }] }, preset);
    // digits and a role without a colour take the colours in turn; a role with its own keeps it and takes no turn
    assert.deepEqual(keys.map((k) => background(k.template)), ['transparent', 'red', 'blue', 'black', 'red', 'blue']);
    // plain colours, not state maps: they hold whatever the entity's state
    assert.equal(typeof background(keys[1].template), 'string');
    assert.equal(keys[1].template.preset, 'keypad');
    // the readout is a display: no key template under it
    assert.equal(keys[0].template.preset, undefined);

    // the card's colours replace the preset's; button_template goes over both, but not on the readout
    const own = keypadKeyLooks({
        keys: [{ role: 'readout' }, '1', { role: 'clear' }, { role: 'arm_home', style: { border: { width: 2 } } }],
        colors: ['green'],
        button_template: { preset: 'lozenge', style: { card: { color: { background: 'white' } } } },
        roles: { arm_home: { label: 'STAY', style: { card: { color: { background: 'crimson' } } }, text: { label: { position: 'center' } } } },
    }, preset);
    assert.deepEqual(own.map((k) => background(k.template)), ['transparent', 'white', 'white', 'white']);
    assert.deepEqual(own.map((k) => k.template.preset), [undefined, 'lozenge', 'lozenge', 'lozenge']);
    // the card's role settings are the user's layer: style over the card's style, the rest over the template
    assert.equal(own[3].label, 'STAY');
    assert.deepEqual(own[3].style, { card: { color: { background: 'crimson' } }, border: { width: 2 } });
    assert.deepEqual(own[3].own, { text: { label: { position: 'center' } } });
    assert.deepEqual(own[1].style, {});
    // without a button_template the card's colours show
    assert.equal(background(keypadKeyLooks({ keys: ['1'], colors: ['green'] }, preset)[0].template), 'green');
});

test('a colour goes on the fill, or on the border and text of a key whose button preset has no fill', () => {
    const hasFill = (/** @type {string | undefined} */ name) => name !== 'outline';
    const preset = { key: { preset: 'outline', style: { border: { width: 3 } } }, colors: ['red', 'blue'], roles: { clear: { color: 'black' } } };
    const keys = keypadKeyLooks({ keys: ['1', { role: 'clear' }, '2'] }, preset, { hasFill });
    assert.deepEqual(keys[0].template.style, { border: { width: 3, color: 'red' }, text: { default: { color: 'red' } } });
    // a role with a colour in the preset keeps it and takes no turn
    assert.equal(keys[1].template.style.border.color, 'black');
    assert.equal(keys[2].template.style.border.color, 'blue');
    // a key given another button preset: its colour on the fill, and not the keypad preset's shape
    const mixed = keypadKeyLooks({ keys: ['1', { role: 'clear' }, { value: '2', preset: 'bullet' }], roles: { clear: { preset: 'toggle-tab', color: 'crimson' } }, button_template: {} }, preset, { hasFill });
    assert.deepEqual(mixed[1].template.style, { card: { color: { background: 'black' } } });
    assert.deepEqual(mixed[1].style, { card: { color: { background: 'crimson' } } });
    assert.equal(mixed[1].own.preset, 'toggle-tab');
    assert.deepEqual(mixed[2].template.style, { card: { color: { background: 'blue' } } });
    assert.equal(mixed[2].own.preset, 'bullet');
    // button_template.preset changes every key's shape; the readout is left alone
    const all = keypadKeyLooks({ keys: [{ role: 'readout' }, '1'], button_template: { preset: 'lozenge' } }, { ...preset, roles: { readout: { preset: 'keypad' } } }, { hasFill });
    assert.deepEqual(all[1].template.style, { card: { color: { background: 'red' } } });
    assert.equal(all[0].template.preset, 'keypad');
    assert.equal(buttonPresetHasFill({ card: { color: { background: { default: 'theme:components.button.background.transparent' } } } }), false);
    assert.equal(buttonPresetHasFill({ card: { color: { background: { default: 'theme:components.button.background.default' } } } }), true);
    assert.equal(buttonPresetHasFill(null), true);
});

test('an icon with an empty label takes the preset\'s icon_only settings (the icon centred)', () => {
    const preset = { key: { preset: 'keypad' }, icon_only: { icon_area: 'none', icon_style: { position: 'center' } } };
    const keys = keypadKeyLooks({ keys: [{ role: 'clear', label: '', icon: 'mdi:close' }, { role: 'clear', icon: 'mdi:close' }, '1'], roles: { backspace: { icon: 'mdi:x' } } }, preset);
    assert.equal(keys[0].template.icon_area, 'none');
    assert.equal(keys[0].template.icon_style.position, 'center');
    // with a label the icon keeps its strip beside it; a plain key has none of it
    assert.equal(keys[1].template.icon_area, undefined);
    assert.equal(keys[2].template.icon_area, undefined);
    assert.equal(KEYPAD_PRESETS.base.decorations, false);
});

test('color on a role or a key: under their own style, the key\'s over its role\'s', () => {
    const hasFill = (/** @type {string | undefined} */ name) => name !== 'outline';
    const config = { keys: [{ role: 'clear' }, { value: '1', color: 'pink' }, { role: 'enter', color: 'gold', style: { border: { width: 2 } } }], roles: { clear: { color: 'crimson' }, enter: { color: 'green' } } };
    const a = keypadKeyLooks(config, { key: { preset: 'keypad' }, colors: ['red'] }, { hasFill });
    assert.deepEqual(a[0].style, { card: { color: { background: 'crimson' } } });
    assert.deepEqual(a[1].style, { card: { color: { background: 'pink' } } });
    const b = keypadKeyLooks(config, { key: { preset: 'outline' }, colors: ['red'] }, { hasFill });
    assert.deepEqual(b[0].style, { border: { color: 'crimson' }, text: { default: { color: 'crimson' } } });
    assert.deepEqual(b[2].style, { border: { color: 'gold', width: 2 }, text: { default: { color: 'gold' } } });
    // color is not handed on as button config
    assert.equal(b[0].own.color, undefined);
    // a key's own text over its role's
    const t = keypadKeyLooks({ keys: [{ role: 'clear', text: { label: { position: 'center' } } }], roles: { clear: { text: { label: { position: 'top-left', font_size_percent: 30 } } } } }, {});
    assert.deepEqual(t[0].own.text, { label: { position: 'center', font_size_percent: 30 } });
});

test('every keypad preset names a button preset for its keys and builds on base', () => {
    for (const [name, preset] of Object.entries(KEYPAD_PRESETS)) {
        if (name === 'base') continue;
        assert.equal(/** @type {any} */ (preset).extends, 'keypad.base', name);
        assert.ok(/** @type {any} */ (preset).description, `${name} has a description`);
    }
    assert.ok(KEYPAD_PRESETS.base.key.preset);
    assert.equal(KEYPAD_PRESETS.base.colors.every((c) => c.startsWith('theme:components.keypad.')), true);
});

test('a key with its own tap_action and no role is an action key', () => {
    assert.equal(normalizeKey({ label: 'LIGHTS', tap_action: { action: 'toggle' } }, 0).role, 'action');
});

test('two keys of the same value keep apart; the corner number is stable', () => {
    const keys = keypadKeys({ keys: ['1', '1'] });
    assert.notEqual(keys[0].id, keys[1].id);
    assert.equal(decorationCode('digit:5'), decorationCode('digit:5'));
    assert.match(decorationCode('digit:5'), /^\d{4}$/);
    assert.equal(normalizeKey({ value: 5, code: '0012' }, 0).code, '0012');
});

test('keys edit the entry; max_length stops it; auto_submit sends at the length', () => {
    const digit = (/** @type {string} */ v) => ({ role: 'digit', value: v });
    assert.deepEqual(pressKey('12', digit('3')), { entry: '123', submit: null });
    assert.deepEqual(pressKey('1234', digit('5'), { max_length: 4 }), { entry: '1234', submit: null });
    assert.deepEqual(pressKey('123', digit('4'), { max_length: 4, auto_submit: true }), { entry: '1234', submit: 'enter' });
    assert.deepEqual(pressKey('123', { role: 'backspace' }), { entry: '12', submit: null });
    assert.deepEqual(pressKey('123', { role: 'clear' }), { entry: '', submit: null });
    assert.deepEqual(pressKey('123', { role: 'disarm' }), { entry: '123', submit: 'disarm' });
    assert.deepEqual(pressKey('1', { role: 'readout' }), { entry: '1', submit: null });
});

test('the readout masks the entry and shows a slot per missing character', () => {
    assert.equal(readoutText('12'), '••');
    assert.equal(readoutText('12', { mask: false }), '12');
    assert.equal(readoutText('12', { mask: '*' }), '**');
    assert.equal(readoutText('12', { max_length: 4 }), '• • _ _');
    assert.equal(readoutText(''), '-');
});

test('enter sends by the entity\'s domain', () => {
    assert.deepEqual(submitCall('enter', '1234', { entity: 'alarm_control_panel.house', state: 'armed_away' }),
        { domain: 'alarm_control_panel', service: 'alarm_disarm', data: { entity_id: 'alarm_control_panel.house', code: '1234' } });
    assert.equal(/** @type {any} */ (submitCall('enter', '1234', { entity: 'alarm_control_panel.house', state: 'disarmed', arm_mode: 'night' })).service, 'alarm_arm_night');
    assert.equal(/** @type {any} */ (submitCall('enter', '1', { entity: 'lock.door', state: 'locked' })).service, 'unlock');
    assert.deepEqual(submitCall('enter', '42', { entity: 'input_text.code' }),
        { domain: 'input_text', service: 'set_value', data: { entity_id: 'input_text.code', value: '42' } });
    assert.deepEqual(submitCall('enter', '42', { entity: 'input_number.deck' }),
        { domain: 'input_number', service: 'set_value', data: { entity_id: 'input_number.deck', value: 42 } });
    // nothing typed: nothing to set
    assert.equal(submitCall('enter', '', { entity: 'input_text.code' }), null);
    assert.ok('error' in /** @type {any} */ (submitCall('enter', '1', { entity: 'light.kitchen' })));
});

test('an alarm without a code gets none; arm keys need an alarm', () => {
    assert.deepEqual(/** @type {any} */ (submitCall('arm_home', '', { entity: 'alarm_control_panel.house' })).data, { entity_id: 'alarm_control_panel.house' });
    assert.ok('error' in /** @type {any} */ (submitCall('arm_home', '1', { entity: 'input_text.code' })));
});

test('submit_action wins and gets the entry under entry_key', () => {
    const action = { action: 'perform-action', perform_action: 'script.check_code', data: { door: 'front' } };
    assert.deepEqual(submitCall('enter', '9', { entity: 'input_text.code', submit_action: action }),
        { domain: 'script', service: 'check_code', data: { door: 'front', code: '9' } });
    assert.equal(/** @type {any} */ (submitCall('enter', '9', { submit_action: action, entry_key: 'pin' })).data.pin, '9');
});

test('the schema has the keypad keys and none of the select menu\'s option keys', () => {
    const s = /** @type {any} */ (getKeypadSchema());
    for (const k of ['keys', 'max_length', 'mask', 'submit_action', 'decorations', 'grid', 'button_template', 'roles', 'preset']) assert.ok(s.properties[k], k);
    for (const k of ['options', 'tap_action', 'glide_changes']) assert.equal(s.properties[k], undefined, k);
    // a role block per key role, each closed
    assert.deepEqual(Object.keys(s.properties.roles.properties).includes('arm_home'), true);
    assert.equal(s.properties.roles.additionalProperties, false);
    assert.equal(s.properties.type.const, 'custom:lcards-keypad');
});
