/**
 * The root hass read from outside a card (src/utils/hass-snapshot.js), on both shapes:
 * replaced per state change (Home Assistant up to 2026.12) and a `states` getter over
 * a store whose record is replaced per batch (2027.1, frontend #57067).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rootHassChanged, hassWithFixedStates } from '../../src/utils/hass-snapshot.js';

const st = (state) => ({ state, attributes: {} });

test('up to 2026.12: a new root object per state change is a change; the object passes through', () => {
    const last = {};
    const a = { states: { 'light.a': st('on') }, callService() {} };
    assert.equal(rootHassChanged(a, last), true);
    assert.equal(rootHassChanged(a, last), false);
    const b = { ...a, states: { 'light.a': st('off') } };
    assert.equal(rootHassChanged(b, last), true);
    assert.equal(hassWithFixedStates(b), b);
    assert.equal(rootHassChanged(undefined, last), false);
});

test('2027.1: the root object stays, its states record is replaced; the copy holds the states still', () => {
    let record = { 'light.a': st('on') };
    const root = { config: { version: '2027.1.0' }, callService() { return 'called'; } };
    Object.defineProperty(root, 'states', { get: () => record, enumerable: true, configurable: true });
    const last = {};
    assert.equal(rootHassChanged(root, last), true);
    assert.equal(rootHassChanged(root, last), false, 'nothing changed');
    const first = hassWithFixedStates(root);
    assert.notEqual(first, root);
    assert.equal(first.states, record);
    assert.equal(first.callService(), 'called');
    assert.equal(first.config, root.config);

    // a batch of state changes: the same root, a new record
    record = { ...record, 'light.a': st('off') };
    assert.equal(rootHassChanged(root, last), true);
    const second = hassWithFixedStates(root);
    // the old copy still answers with the old state, so old and new can be compared
    assert.equal(first.states['light.a'].state, 'on');
    assert.equal(second.states['light.a'].state, 'off');
    assert.notEqual(first.states['light.a'], second.states['light.a']);
    // the copy's states is a plain property (a receiver may overlay it)
    assert.equal(Object.getOwnPropertyDescriptor(second, 'states').get, undefined);

    // something else than states changed: Home Assistant replaces the root
    const root2 = Object.defineProperties({}, Object.getOwnPropertyDescriptors(root));
    assert.equal(rootHassChanged(root2, last), true);
});
