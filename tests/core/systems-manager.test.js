/**
 * CoreSystemsManager entity cache (D3b): an entity that disappears from
 * hass.states (deleted or renamed in Home Assistant) leaves the cache and
 * its subscribers hear about it, instead of cards showing its last state.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CoreSystemsManager } from '../../src/core/systems-manager/index.js';

const st = (/** @type {string} */ state, t = '1') => ({ state, attributes: {}, last_changed: t, last_updated: t });

test('a removed entity is dropped from the cache and subscribers get (id, null, oldState)', () => {
    const sm = new CoreSystemsManager();
    const a = st('on');
    sm.initialize({ states: { 'light.a': a, 'light.b': st('off') } });
    /** @type {any[]} */
    const calls = [];
    sm.subscribeToEntity('light.a', (id, newState, oldState) => calls.push([id, newState, oldState]));
    /** @type {string[][]} */
    const changed = [];
    sm.addEntityChangeListener((/** @type {string[]} */ ids) => changed.push(ids));

    sm.updateHass({ states: { 'light.b': st('off') } });

    assert.deepEqual(calls, [['light.a', null, a]]);
    assert.deepEqual(changed, [['light.a']]);
    assert.equal(sm.getEntityState('light.a'), null);
    assert.equal(sm.getAllEntityStates().has('light.a'), false);
});

test('an unchanged hass update notifies nobody, and a re-added entity notifies as new', () => {
    const sm = new CoreSystemsManager();
    sm.initialize({ states: { 'light.a': st('on') } });
    /** @type {any[]} */
    const calls = [];
    sm.subscribeToEntity('light.a', (id, newState, oldState) => calls.push([newState?.state ?? null, oldState?.state ?? null]));
    sm.updateHass({ states: { 'light.a': st('on') } });
    assert.deepEqual(calls, []);
    sm.updateHass({ states: {} });
    sm.updateHass({ states: { 'light.a': st('off', '2') } });
    assert.deepEqual(calls, [[null, 'on'], ['off', null]]);
});

// 2026-11-17 (perf review item 15): the scan skips state objects it already has.
// K4 (2026-11-29): only watched entities (read or subscribed) are checked.
test('a rename in one update (one entity gone, one new) reports both; an attribute-only change still notifies', () => {
    const sm = new CoreSystemsManager();
    const a = st('on');
    const b = st('off');
    sm.initialize({ states: { 'light.a': a, 'light.b': b } });
    // watched: read once, or subscribed (light.c before it exists)
    sm.getEntityState('light.a');
    sm.getEntityState('light.b');
    sm.subscribeToEntity('light.c', () => {});
    /** @type {string[][]} */
    const changed = [];
    sm.addEntityChangeListener((/** @type {string[]} */ ids) => changed.push([...ids].sort()));

    sm.updateHass({ states: { 'light.b': b, 'light.c': st('on') } });
    assert.deepEqual(changed, [['light.a', 'light.c']]);
    assert.equal(sm.getEntityState('light.a'), null);

    // same last_changed, new last_updated: the brightness of a light that stays on
    sm.updateHass({ states: { 'light.b': { ...b, attributes: { brightness: 9 }, last_updated: '2' }, 'light.c': sm.getEntityState('light.c') } });
    assert.deepEqual(changed[1], ['light.b']);
    assert.equal(sm.getEntityState('light.b').attributes.brightness, 9);

    // the same objects again: nothing
    sm.updateHass({ states: { 'light.b': sm.getEntityState('light.b'), 'light.c': sm.getEntityState('light.c') } });
    assert.equal(changed.length, 2);
});

/**
 * hass.states as a kiosk app sees it: keyed reads are fine, an enumeration
 * (for...in, Object.keys, spread) switches its per-view update filter off.
 * @param {Record<string, any>} states
 */
function trappedStates(states) {
    const log = { enumerated: 0 };
    const proxy = new Proxy(states, {
        ownKeys() { log.enumerated++; throw new Error('hass.states enumerated'); },
    });
    return { proxy, log };
}

// K4 (tablet lab long run, 2026-11-29): the change scan walked every entity
test('updateHass never enumerates hass.states; it checks the watched entities only', () => {
    const sm = new CoreSystemsManager();
    const first = trappedStates({ 'light.a': st('on'), 'light.b': st('off'), 'sensor.x': st('1') });
    sm.initialize({ states: first.proxy });
    /** @type {any[]} */
    const calls = [];
    sm.subscribeToEntity('light.a', (id, n, o) => calls.push([id, n?.state, o?.state]));
    assert.equal(sm.getEntityState('sensor.x').state, '1');
    /** @type {string[][]} */
    const changed = [];
    sm.addEntityChangeListener((/** @type {string[]} */ ids) => changed.push([...ids].sort()));

    const next = trappedStates({ 'light.a': st('off', '2'), 'light.b': st('on', '2'), 'sensor.x': st('2', '2') });
    sm.updateHass({ states: next.proxy });
    assert.equal(first.log.enumerated + next.log.enumerated, 0, 'no enumeration');
    assert.deepEqual(calls, [['light.a', 'off', 'on']]);
    assert.deepEqual(changed, [['light.a', 'sensor.x']], 'light.b is not watched');
    assert.equal(sm.getEntityState('light.b').state, 'on', 'a first read gets the live state');
});

test('subscribing seeds the cache: the next update with the same state notifies nobody', () => {
    const sm = new CoreSystemsManager();
    const a = st('on');
    sm.initialize({ states: { 'light.a': a } });
    /** @type {any[]} */
    const calls = [];
    sm.subscribeToEntity('light.a', (...args) => calls.push(args));
    sm.updateHass({ states: { 'light.a': a } });
    assert.deepEqual(calls, []);
});
