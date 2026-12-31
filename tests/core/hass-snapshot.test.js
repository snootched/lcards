/**
 * The root hass read from outside a card (src/utils/hass-snapshot.js), on both shapes:
 * replaced per state change (Home Assistant up to 2026.12) and a `states` getter over
 * a store whose record is replaced per batch (2027.1, frontend #57067).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rootHassChanged, hassWithFixedStates, wrappersFollowStates, hassDiffersBesideStates, handHassDown } from '../../src/utils/hass-snapshot.js';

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

/** A root hass as Home Assistant 2027.1 has it: `states` is a getter over the store's record */
const liveRoot = (record) => {
    const root = { config: { version: '2027.1.0' }, themes: { darkMode: true }, callService() {} };
    Object.defineProperty(root, 'states', { get: () => record.now, enumerable: true, configurable: true });
    return root;
};

test('a hass that differs only in its states does not differ beside them', () => {
    const a = { states: { 'light.a': st('on') }, themes: {}, user: { id: 'u' } };
    assert.equal(hassDiffersBesideStates(a, a), false);
    assert.equal(hassDiffersBesideStates(a, { ...a, states: { 'light.a': st('off') } }), false);
    assert.equal(hassDiffersBesideStates(a, { ...a, themes: {} }), true, 'another themes object');
    assert.equal(hassDiffersBesideStates(a, { ...a, editMode: true }), true, 'a key more');
    assert.equal(hassDiffersBesideStates(a, null), true);
});

test('2027.1: a hui-card is handed a hass once, then only when something beside the states changed', () => {
    const record = { now: { 'light.a': st('on') } };
    const root = liveRoot(record);
    assert.equal(wrappersFollowStates(root), true);
    const sets = [];
    const wrapper = { localName: 'hui-card', set hass(h) { sets.push(h); } };
    const first = hassWithFixedStates(root);
    assert.equal(handHassDown(wrapper, first, root), true, 'the first is handed over');
    record.now = { 'light.a': st('off') };
    assert.equal(handHassDown(wrapper, hassWithFixedStates(root), root), false, 'a batch of state changes is the wrapper\'s own to take');
    const themed = { ...hassWithFixedStates(root), themes: { darkMode: false } };
    assert.equal(handHassDown(wrapper, themed, root), true, 'a theme change is handed over');
    assert.equal(handHassDown(wrapper, { ...themed, states: {} }, root), false, 'and compared with from then on');
    assert.deepEqual(sets, [first, themed]);
});

test('up to 2026.12, and for anything that is no hui-card: every hass is handed over', () => {
    const old = { states: { 'light.a': st('on') }, themes: {} };
    assert.equal(wrappersFollowStates(old), false);
    const sets = [];
    const wrapper = { localName: 'hui-card', set hass(h) { sets.push(h); } };
    handHassDown(wrapper, old, old);
    assert.equal(handHassDown(wrapper, { ...old, states: {} }, old), true, 'the wrapper has no states of its own there');
    // a card built without a wrapper (the docs, the test harness) has nobody else to hear from
    const record = { now: {} }, root = liveRoot(record), card = { localName: 'lcards-button', set hass(h) { sets.push(h); } };
    handHassDown(card, hassWithFixedStates(root), root);
    assert.equal(handHassDown(card, hassWithFixedStates(root), root), true);
    assert.equal(sets.length, 4);
    assert.equal(handHassDown(null, old), false);
});
