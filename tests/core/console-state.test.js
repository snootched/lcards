/**
 * ConsoleStateService (src/core/services/ConsoleStateService.js): values in memory,
 * saved after a quiet time, changes from elsewhere, and a page's own unsaved write
 * winning over an older change (a slider drag never jumps back).
 */
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { ConsoleStateService, SAVE_DELAY, isConsoleId, isConsoleKey } from '../../src/core/services/ConsoleStateService.js';

const DECLARATION = {
    scope: 'device',
    keys: {
        field: { type: 'string', default: null, saved: true },
        'layer.clouds.on': { type: 'boolean', default: true, saved: true },
        'layer.clouds.opacity': { type: 'number', default: 0.5, saved: true },
        'time.offset_h': { type: 'number', default: 0, saved: false },
    },
};

/** A service on a scripted connection. `capable: false` is a Home Assistant without console state. */
function make({ capable = true } = {}) {
    /** @type {any[]} */
    const sent = [];
    /** @type {Map<string, (m: any) => void>} */
    const feeds = new Map();
    const connection = {
        subscribeMessage: async (/** @type {(m: any) => void} */ onMessage, /** @type {any} */ msg) => { feeds.set(msg.console, onMessage); sent.push(msg); return () => feeds.delete(msg.console); },
        sendMessagePromise: async (/** @type {any} */ msg) => { sent.push(msg); return { console: msg.console, scope: 'device' }; },
    };
    const integration = { available: true, capabilities: new Set(capable ? ['console_state'] : []), onReady: async () => {} };
    const service = new ConsoleStateService({ integration: () => integration, deviceId: () => 'device-1', connection: () => connection });
    service.updateHass({ connection });
    const settle = () => new Promise((r) => setImmediate(r));
    return { service, sent, feeds, settle, sets: () => sent.filter((m) => m.type === 'lcards/console/set') };
}

test('names', () => {
    assert.ok(isConsoleId('weather') && !isConsoleId('Weather') && !isConsoleId(''));
    assert.ok(isConsoleKey('layer.clouds.on') && !isConsoleKey('a b') && !isConsoleKey(5));
});

test('before the first answer a key has no value; the snapshot brings stored values and declared defaults', async () => {
    const { service, feeds, sent, settle } = make();
    /** @type {string[][]} */
    const heard = [];
    service.subscribe('weather', ['field', 'layer.clouds.on'], (keys) => heard.push(keys));
    assert.equal(service.get('weather', 'layer.clouds.on'), undefined);
    assert.equal(service.isLoaded('weather'), false);
    await settle();
    assert.deepEqual(sent[0], { type: 'lcards/console/subscribe', console: 'weather', device_id: 'device-1' });

    feeds.get('weather')?.({ type: 'snapshot', console: 'weather', scope: 'device', declaration: DECLARATION, values: { field: 'clouds' } });
    assert.equal(service.isLoaded('weather'), true);
    assert.equal(service.get('weather', 'field'), 'clouds');
    assert.equal(service.get('weather', 'layer.clouds.on'), true, 'the declared default');
    assert.equal(service.get('weather', 'layer.clouds.opacity'), 0.5);
    assert.equal(service.get('weather', 'nothing'), undefined);
    assert.equal(service.scopeOf('weather'), 'device');
    assert.equal(heard.length, 1);
    assert.deepEqual(heard[0].sort(), ['field', 'layer.clouds.on']);
});

test('a write is in memory at once and saved once after the quiet time', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
        const { service, feeds, settle, sets } = make();
        /** @type {string[][]} */
        const heard = [];
        service.subscribe('weather', null, (keys) => heard.push(keys));
        await settle();
        feeds.get('weather')?.({ type: 'snapshot', scope: 'device', declaration: DECLARATION, values: {} });
        heard.length = 0;

        for (const v of [0.1, 0.2, 0.3]) {
            service.set('weather', { 'layer.clouds.opacity': v });
            mock.timers.tick(SAVE_DELAY - 100);
        }
        assert.equal(service.get('weather', 'layer.clouds.opacity'), 0.3);
        assert.deepEqual(heard, [['layer.clouds.opacity'], ['layer.clouds.opacity'], ['layer.clouds.opacity']]);
        assert.equal(sets().length, 0, 'nothing is sent while the value keeps moving');
        mock.timers.tick(SAVE_DELAY);
        await settle();
        assert.equal(sets().length, 1);
        assert.deepEqual(sets()[0].values, { 'layer.clouds.opacity': 0.3 });
        assert.equal(sets()[0].origin, service.origin);
        assert.equal(sets()[0].device_id, 'device-1');

        // the same value again tells nobody
        heard.length = 0;
        service.set('weather', { 'layer.clouds.opacity': 0.3 });
        assert.deepEqual(heard, []);
    } finally {
        mock.timers.reset();
    }
});

test('an unsaved key reaches subscribers and is never sent', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
        const { service, feeds, settle, sets } = make();
        /** @type {string[][]} */
        const heard = [];
        service.subscribe('weather', ['time.offset_h'], (keys) => heard.push(keys));
        await settle();
        feeds.get('weather')?.({ type: 'snapshot', scope: 'device', declaration: DECLARATION, values: {} });
        heard.length = 0;
        service.set('weather', { 'time.offset_h': -24 });
        assert.equal(service.get('weather', 'time.offset_h'), -24);
        assert.deepEqual(heard, [['time.offset_h']]);
        mock.timers.tick(SAVE_DELAY * 2);
        await settle();
        assert.equal(sets().length, 0);
        // a new snapshot (a reconnect) does not throw the page's unsaved value away
        feeds.get('weather')?.({ type: 'snapshot', scope: 'device', declaration: DECLARATION, values: {} });
        assert.equal(service.get('weather', 'time.offset_h'), -24);
    } finally {
        mock.timers.reset();
    }
});

test('a change from elsewhere is taken; this page\'s own echo and a change under an unsaved write are not', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
        const { service, feeds, settle, sets } = make();
        /** @type {string[][]} */
        const heard = [];
        service.subscribe('weather', null, (keys) => heard.push(keys));
        await settle();
        const feed = /** @type {(m: any) => void} */ (feeds.get('weather'));
        feed({ type: 'snapshot', scope: 'device', declaration: DECLARATION, values: {} });
        heard.length = 0;

        feed({ type: 'change', values: { field: 'rain' }, origin: 'another-tab', seq: 4 });
        assert.equal(service.get('weather', 'field'), 'rain');
        assert.deepEqual(heard, [['field']]);

        // a drag: the page writes 0.8; the server still echoes this page's older 0.2, and
        // another device's 0.4 arrives before the 0.8 is saved
        service.set('weather', { 'layer.clouds.opacity': 0.8 });
        feed({ type: 'change', values: { 'layer.clouds.opacity': 0.2 }, origin: service.origin, seq: 1 });
        assert.equal(service.get('weather', 'layer.clouds.opacity'), 0.8, 'its own echo');
        feed({ type: 'change', values: { 'layer.clouds.opacity': 0.4 }, origin: 'another-device', seq: 9 });
        assert.equal(service.get('weather', 'layer.clouds.opacity'), 0.8, 'the unsaved write wins: it is newer and on its way');
        mock.timers.tick(SAVE_DELAY);
        await settle();
        assert.deepEqual(sets().at(-1).values, { 'layer.clouds.opacity': 0.8 });
        // once saved, a change from elsewhere is taken again
        feed({ type: 'change', values: { 'layer.clouds.opacity': 0.4 }, origin: 'another-device', seq: 10 });
        assert.equal(service.get('weather', 'layer.clouds.opacity'), 0.4);

        // a removal returns the key to its default
        feed({ type: 'change', values: { 'layer.clouds.opacity': null }, origin: 'another-device', seq: 11 });
        assert.equal(service.get('weather', 'layer.clouds.opacity'), 0.5);
    } finally {
        mock.timers.reset();
    }
});

test('null removes a key here too, and is sent as null', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
        const { service, feeds, settle, sets } = make();
        service.subscribe('weather', null, () => {});
        await settle();
        feeds.get('weather')?.({ type: 'snapshot', scope: 'device', declaration: DECLARATION, values: { field: 'clouds' } });
        service.set('weather', { field: null });
        assert.equal(service.get('weather', 'field'), undefined);
        mock.timers.tick(SAVE_DELAY);
        await settle();
        assert.deepEqual(sets()[0].values, { field: null });
        // a snapshot that still holds the old value (it raced the save) does not bring it back
        service.set('weather', { field: null });
        feeds.get('weather')?.({ type: 'snapshot', scope: 'device', declaration: DECLARATION, values: { field: 'clouds' } });
        assert.equal(service.get('weather', 'field'), undefined);
    } finally {
        mock.timers.reset();
    }
});

test('a new declaration changes the defaults subscribers see', async () => {
    const { service, feeds, settle } = make();
    /** @type {string[][]} */
    const heard = [];
    service.subscribe('weather', null, (keys) => heard.push(keys));
    await settle();
    const feed = /** @type {(m: any) => void} */ (feeds.get('weather'));
    feed({ type: 'snapshot', scope: 'device', declaration: DECLARATION, values: {} });
    heard.length = 0;
    feed({ type: 'snapshot', scope: 'shared', declaration: { scope: 'shared', keys: { ...DECLARATION.keys, 'layer.clouds.on': { type: 'boolean', default: false, saved: true } } }, values: {} });
    assert.equal(service.get('weather', 'layer.clouds.on'), false);
    assert.equal(service.scopeOf('weather'), 'shared');
    assert.deepEqual(heard, [['layer.clouds.on']]);
});

test('without the capability the console works in memory only', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
        const { service, sent, settle } = make({ capable: false });
        /** @type {string[][]} */
        const heard = [];
        service.subscribe('weather', ['field'], (keys) => heard.push(keys));
        await settle();
        assert.equal(service.isLoaded('weather'), true);
        service.set('weather', { field: 'clouds' });
        assert.equal(service.get('weather', 'field'), 'clouds');
        mock.timers.tick(SAVE_DELAY);
        await settle();
        assert.deepEqual(sent, [], 'nothing is sent to a Home Assistant that would refuse it');
        assert.ok(heard.some((k) => k.includes('field')));
    } finally {
        mock.timers.reset();
    }
});

test('a bad console id or key writes nothing', () => {
    const { service } = make();
    assert.equal(service.set('Weather', { a: 1 }), false);
    assert.equal(service.set('weather', { 'Bad Key': 1 }), false);
    assert.equal(service.set('weather', {}), false);
    assert.equal(service.get('weather', 'a'), undefined);
});

test('an unsubscribed listener hears nothing more', async () => {
    const { service } = make();
    let count = 0;
    const off = service.subscribe('weather', ['field'], () => { count++; });
    service.set('weather', { field: 'a' });
    off();
    service.set('weather', { field: 'b' });
    assert.equal(count, 1);
});
