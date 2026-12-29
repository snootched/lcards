/**
 * IntegrationService lcards/info probe — readiness and retry behaviour.
 *
 * Fresh page loads used to report the integration as unavailable until the
 * next entity state change (core dropped the first real hass during init),
 * and a single transient probe failure left LCARdS degraded until reload.
 * These tests pin the probe chain: retry with backoff, resolve onReady() only
 * on success or after the final failure.
 */
import { test, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { IntegrationService } from '../../src/core/services/IntegrationService.js';

const INFO = { available: true, version: '2026.10.0', storage_key_count: 3, options: {}, capabilities: ['scoped_storage'] };

/** Fake hass whose lcards/info replies follow `script` (Error → reject). */
function fakeHass(script) {
    const calls = [];
    let i = 0;
    return {
        calls,
        connection: {
            sendMessagePromise: async (msg) => {
                calls.push(msg.type);
                const step = script[Math.min(i++, script.length - 1)];
                if (step instanceof Error) throw step;
                return step;
            },
            subscribeMessage: async () => () => {},
        },
    };
}

/** Let pending promise continuations run. */
const flush = () => new Promise(resolve => setImmediate(resolve));

beforeEach(() => mock.timers.reset());

test('first probe succeeds → available and onReady resolves', async () => {
    const svc = new IntegrationService();
    svc.updateHass(fakeHass([INFO]));
    await svc.onReady();
    assert.equal(svc.isReady, true);
    assert.equal(svc.available, true);
    assert.equal(svc.version, '2026.10.0');
});

test('no connection → no probe; a later hass with a connection probes', async () => {
    const svc = new IntegrationService();
    svc.updateHass({ states: {} });                 // core's connection-less boot stub
    assert.equal(svc.isReady, false);
    const hass = fakeHass([INFO]);
    svc.updateHass(hass);
    await svc.onReady();
    assert.deepEqual(hass.calls, ['lcards/info']);
    assert.equal(svc.available, true);
});

test('transient failures are retried; onReady waits for the eventual success', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    const svc = new IntegrationService();
    const hass = fakeHass([new Error('not ready'), new Error('not ready'), INFO]);
    let ready = false;
    svc.onReady().then(() => { ready = true; });

    svc.updateHass(hass);
    await flush();
    assert.equal(ready, false, 'must not resolve on the first failure');
    assert.equal(svc.isReady, false);

    mock.timers.tick(IntegrationService.PROBE_RETRY_DELAYS_MS[0]);
    await flush();
    assert.equal(ready, false);

    mock.timers.tick(IntegrationService.PROBE_RETRY_DELAYS_MS[1]);
    await flush();
    assert.equal(ready, true);
    assert.equal(svc.available, true);
    assert.equal(hass.calls.length, 3);
});

test('all attempts fail → degraded, onReady still resolves', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    const svc = new IntegrationService();
    const err = Object.assign(new Error('Unknown command.'), { code: 'unknown_command' });
    const hass = fakeHass([err]);
    let ready = false;
    svc.onReady().then(() => { ready = true; });

    svc.updateHass(hass);
    await flush();
    for (const delay of IntegrationService.PROBE_RETRY_DELAYS_MS) {
        assert.equal(ready, false);
        mock.timers.tick(delay);
        await flush();
    }
    assert.equal(ready, true);
    assert.equal(svc.isReady, true);
    assert.equal(svc.available, false);
    assert.equal(hass.calls.length, IntegrationService.PROBE_RETRY_DELAYS_MS.length + 1);
});

test('later hass updates do not start a second probe chain', async () => {
    const svc = new IntegrationService();
    const hass = fakeHass([INFO]);
    svc.updateHass(hass);
    svc.updateHass(hass);
    svc.updateHass(hass);
    await svc.onReady();
    assert.equal(hass.calls.filter(t => t === 'lcards/info').length, 1);
});

// #426: after a Home Assistant restart the page reconnects before the LCARdS
// integration has registered lcards/subscribe; the library resubscribed once,
// dropped the failure, and lcards.* actions never reached the page again.

/**
 * A connection like home-assistant-js-websocket's: events, a connected flag,
 * scripted lcards/info replies and a record of lcards/subscribe calls.
 */
function fakeConnection(infoScript) {
    /** @type {Record<string, Function[]>} */
    const listeners = {};
    const subs = [];
    let i = 0;
    let backendUp = true;
    const conn = {
        connected: true,
        subs,
        setBackendUp(v) { backendUp = v; },
        addEventListener(type, cb) { (listeners[type] ??= []).push(cb); },
        removeEventListener() {},
        fire(type) { [...(listeners[type] ?? [])].forEach((cb) => cb()); },
        sendMessagePromise: async (msg) => {
            const step = infoScript[Math.min(i++, infoScript.length - 1)];
            if (step instanceof Error) throw step;
            return step;
        },
        subscribeMessage: async (callback, msg, options) => {
            if (!backendUp) throw Object.assign(new Error('Unknown command.'), { code: 'unknown_command' });
            subs.push({ callback, msg, options });
            return () => {};
        },
    };
    return conn;
}
const unknown = () => Object.assign(new Error('Unknown command.'), { code: 'unknown_command' });

test('#426: the push channel comes back after a reconnect that beat the integration', async () => {
    mock.timers.enable({ apis: ['setTimeout', 'Date'] });
    const conn = fakeConnection([INFO, unknown(), unknown(), INFO]);
    const svc = new IntegrationService();
    svc.updateHass({ connection: conn });
    await svc.onReady();
    await flush();
    assert.equal(conn.subs.length, 1);
    assert.deepEqual(conn.subs[0].options, { resubscribe: false }, 'we resubscribe, not the library');

    // Home Assistant restarts: the socket drops and comes back while LCARdS is not set up yet
    conn.connected = false;
    conn.fire('disconnected');
    conn.connected = true;
    conn.fire('ready');
    await flush();
    assert.equal(conn.subs.length, 1, 'lcards/info failed: no subscribe yet');

    const delays = IntegrationService.RECONNECT_DELAYS_MS;
    mock.timers.tick(delays[0]);
    await flush();
    assert.equal(conn.subs.length, 1);
    mock.timers.tick(delays[1]);
    await flush();
    assert.equal(conn.subs.length, 2, 'subscribed again once the integration answers');

    // an action sent now reaches the page
    const seen = [];
    svc._handleLcardsEvent = (msg) => seen.push(msg.action);
    conn.subs[1].callback({ action: 'reload' });
    assert.deepEqual(seen, ['reload']);
    assert.equal(svc.available, true);
});

test('#426: a failed subscribe is retried', async () => {
    mock.timers.enable({ apis: ['setTimeout', 'Date'] });
    const conn = fakeConnection([INFO]);
    conn.setBackendUp(false);
    const svc = new IntegrationService();
    svc.updateHass({ connection: conn });
    await svc.onReady();
    await flush();
    assert.equal(conn.subs.length, 0);
    conn.setBackendUp(true);
    mock.timers.tick(IntegrationService.RECONNECT_DELAYS_MS[0]);
    await flush();
    await flush();
    assert.equal(conn.subs.length, 1);
});

test('#426: a page that loaded while Home Assistant was starting picks the backend up later', async () => {
    mock.timers.enable({ apis: ['setTimeout', 'Date'] });
    const failures = IntegrationService.PROBE_RETRY_DELAYS_MS.length + 1;
    const conn = fakeConnection([...Array(failures).fill(unknown()), unknown(), INFO]);
    const svc = new IntegrationService();
    svc.updateHass({ connection: conn });
    await flush();
    for (const delay of IntegrationService.PROBE_RETRY_DELAYS_MS) { mock.timers.tick(delay); await flush(); }
    await svc.onReady();
    assert.equal(svc.available, false, 'degraded after the first chain');

    const delays = IntegrationService.RECONNECT_DELAYS_MS;
    mock.timers.tick(delays[0]); await flush();
    assert.equal(svc.available, false);
    mock.timers.tick(delays[1]); await flush(); await flush();
    assert.equal(svc.available, true);
    assert.equal(conn.subs.length, 1);
});

test('#426: no integration installed: asking stops after the give-up window', async () => {
    mock.timers.enable({ apis: ['setTimeout', 'Date'] });
    let asked = 0;
    const conn = fakeConnection([unknown()]);
    const send = conn.sendMessagePromise;
    conn.sendMessagePromise = (msg) => { asked++; return send(msg); };
    const svc = new IntegrationService();
    svc.updateHass({ connection: conn });
    await flush();
    for (const delay of IntegrationService.PROBE_RETRY_DELAYS_MS) { mock.timers.tick(delay); await flush(); }
    await svc.onReady();
    for (let t = 0; t < IntegrationService.RECONNECT_GIVE_UP_MS + 120000; t += 1000) { mock.timers.tick(1000); await flush(); }
    const after = asked;
    for (let t = 0; t < 300000; t += 1000) { mock.timers.tick(1000); await flush(); }
    assert.equal(asked, after, 'no more asking');
    assert.ok(after < 40, `asked ${after} times`);
});

test('fonts: with the fonts capability the record is read after the probe; fonts_changed and a reconnect reload the stylesheet', async () => {
    const calls = [];
    const prevLcards = globalThis.window.lcards;
    globalThis.window.lcards = { core: { assetManager: {
        loadUserFontSettings: () => calls.push('load'),
        reloadUserFonts: (_hass, revision) => calls.push(`reload:${revision}`),
    } } };
    try {
        const svc = new IntegrationService();
        svc.updateHass(fakeHass([{ ...INFO, capabilities: ['fonts'] }]));
        await svc.onReady();
        assert.deepEqual(calls, ['load']);
        svc._handleLcardsEvent({ action: 'fonts_changed', revision: 5 });
        assert.deepEqual(calls, ['load', 'reload:5']);
        // without the capability (an older backend) nothing is asked
        const old = new IntegrationService();
        old.updateHass(fakeHass([INFO]));
        await old.onReady();
        old._handleLcardsEvent({ action: 'fonts_changed', revision: 6 });
        assert.deepEqual(calls, ['load', 'reload:5']);
    } finally {
        globalThis.window.lcards = prevLcards;
    }
});

test('weather: the service is told when Home Assistant is back, and when the integration was reloaded', async () => {
    const heard = [];
    window.lcards = { core: { weatherLayerService: { restarted: () => heard.push('reconnect'), handleEvent: (p) => heard.push(p.action) } } };
    try {
        const conn = fakeConnection([INFO]);
        const svc = new IntegrationService();
        svc.updateHass({ connection: conn });
        await svc.onReady();
        await flush();
        assert.deepEqual(heard, [], 'a first start is no restart');
        conn.fire('disconnected');
        conn.fire('ready');
        await flush();
        assert.deepEqual(heard, ['reconnect']);
        svc._handleLcardsEvent({ action: 'weather_started' });
        assert.deepEqual(heard, ['reconnect', 'weather_started']);
    } finally {
        delete window.lcards;
    }
});

test('storage: a listener of a global key hears of its changes, of a reset and of a reconnect, until it stops', async () => {
    const conn = fakeConnection([INFO]);
    const svc = new IntegrationService();
    svc.updateHass({ connection: conn });
    await svc.onReady();
    await flush();
    const heard = [];
    svc.onStorageChanged('places', () => { throw new Error('a broken listener'); });
    const stop = svc.onStorageChanged('places', () => heard.push('places'));
    svc.onStorageChanged('other', () => heard.push('other'));
    svc._handleLcardsEvent({ action: 'storage_changed', keys: ['places', 'unheard'] });
    assert.deepEqual(heard, ['places'], 'only its own key, and a broken listener stops nobody');
    svc._handleLcardsEvent({ action: 'storage_changed', keys: [], all: true });
    assert.deepEqual(heard, ['places', 'places', 'other']);
    conn.fire('disconnected');
    conn.fire('ready');
    await flush();
    assert.deepEqual(heard.slice(3), ['places', 'other']);
    stop();
    svc._handleLcardsEvent({ action: 'storage_changed', keys: ['places'] });
    svc._handleLcardsEvent({ action: 'storage_changed' });
    assert.equal(heard.length, 5);
});
