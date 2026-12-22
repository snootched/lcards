/**
 * Keypad card (spike, 2026-12-22): the pure parts in src/cards/keypad-config.js.
 * The rendering side is in tests/browser/keypad.spec.js.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    keypadKeys, keyCells, pressKey, readoutText, submitCall, decorationCode, normalizeKey,
} from '../../src/cards/keypad-config.js';
import { getKeypadSchema } from '../../src/cards/schemas/keypad-schema.js';

test('the phone layout is a readout, 1 2 3 on top, then CLR 0 ENT', () => {
    const keys = keypadKeys({});
    assert.equal(keys[0].role, 'readout');
    assert.deepEqual(keys.slice(1, 4).map((k) => k.label), ['1', '2', '3']);
    assert.deepEqual(keys.slice(-3).map((k) => k.label), ['CLR', '0', 'ENT']);
    // the readout spans the 3 columns: 5 full rows
    assert.equal(keyCells(keys), 15);
});

test('the calculator layout puts 7 8 9 on top; keys replaces the layout', () => {
    assert.deepEqual(keypadKeys({ layout: 'calculator' }).slice(1, 4).map((k) => k.value), ['7', '8', '9']);
    const keys = keypadKeys({ layout: 'calculator', keys: ['A', 'B', { role: 'enter', span: 2 }] });
    assert.deepEqual(keys.map((k) => k.label), ['A', 'B', 'ENT']);
    assert.equal(keyCells(keys), 4);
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
    for (const k of ['layout', 'keys', 'max_length', 'mask', 'submit_action', 'decorations', 'grid', 'button_template']) assert.ok(s.properties[k], k);
    for (const k of ['options', 'tap_action']) assert.equal(s.properties[k], undefined, k);
    assert.equal(s.properties.type.const, 'custom:lcards-keypad');
});
