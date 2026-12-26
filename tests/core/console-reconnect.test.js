/**
 * A console after a Home Assistant restart (ConsoleStateService, IntegrationService), on the
 * real websocket library (home-assistant-js-websocket, the one Home Assistant's frontend
 * uses) with a scripted socket.
 *
 * After a restart the frontend reconnects as soon as Home Assistant answers, which is before
 * the LCARdS integration has registered its commands (#426). The library subscribes again by
 * itself exactly once on a reconnect; that one try is refused (`unknown_command`) and the
 * subscription is gone for good. The page then follows no other display, and after a
 * redeclared console keeps its old declaration, until it is reloaded.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ConsoleStateService, SAVE_DELAY } from '../../src/core/services/ConsoleStateService.js';
import { IntegrationService } from '../../src/core/services/IntegrationService.js';

const library = await import('home-assistant-js-websocket').catch(() => null);
const skip = !library && 'home-assistant-js-websocket is not installed';
const wait = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));

/** A Home Assistant behind a scripted socket: `integration` false is one whose LCARdS has not loaded yet. */
function server() {
    const state = {
        integration: true, values: /** @type {Record<string, any>} */ ({ field: 'clouds' }),
        /** @type {any[]} every message received */ got: [],
        /** @type {any} */ socket: null,
        /** @type {Map<number, string>} live console subscriptions of the current socket */ subs: new Map(),
        failSets: 0,
    };
    const makeSocket = () => {
        /** @type {Record<string, Set<Function>>} */
        const listeners = { message: new Set(), close: new Set() };
        const socket = {
            OPEN: 1, readyState: 1, haVersion: '2026.12.0',
            addEventListener: (/** @type {string} */ type, /** @type {Function} */ fn) => listeners[type]?.add(fn),
            removeEventListener: (/** @type {string} */ type, /** @type {Function} */ fn) => listeners[type]?.delete(fn),
            emit: (/** @type {any} */ message) => { for (const fn of listeners.message) fn({ data: JSON.stringify(message) }); },
            close: () => { socket.readyState = 3; state.subs = new Map(); for (const fn of [...listeners.close]) fn({}); },
            send: (/** @type {string} */ text) => {
                const m = JSON.parse(text);
                state.got.push(m);
                const reply = (/** @type {any} */ body) => queueMicrotask(() => socket.emit({ id: m.id, type: 'result', ...body }));
                const refused = () => reply({ success: false, error: { code: 'unknown_command', message: 'Unknown command.' } });
                if (m.type === 'lcards/info') return state.integration ? reply({ success: true, result: { available: true, version: '2026.12.3', capabilities: ['console_state'] } }) : refused();
                if (m.type === 'lcards/console/subscribe') {
                    if (!state.integration) return refused();
                    state.subs.set(m.id, m.console);
                    reply({ success: true, result: null });
                    return queueMicrotask(() => socket.emit({ id: m.id, type: 'event', event: { type: 'snapshot', console: m.console, scope: 'shared', declaration: null, values: { ...state.values } } }));
                }
                if (m.type === 'lcards/console/set') {
                    if (!state.integration || state.failSets-- > 0) return refused();
                    Object.assign(state.values, m.values);
                    return reply({ success: true, result: { console: m.console, scope: 'shared' } });
                }
                if (m.type === 'subscribe_events') return reply({ success: true, result: null });
                return reply({ success: true, result: null });
            },
        };
        state.socket = socket;
        return socket;
    };
    /** Another display changed a value: every live subscription of the console hears */
    const push = (/** @type {string} */ console, /** @type {Record<string, any>} */ values) => {
        Object.assign(state.values, values);
        for (const [id, name] of state.subs) if (name === console) state.socket.emit({ id, type: 'event', event: { type: 'change', console, values, origin: 'another-page' } });
    };
    return { state, makeSocket, push };
}

/** The test window as a page that can be told it is going away */
const pageEvents = new EventTarget();

async function page() {
    const ha = server();
    Object.assign(globalThis.window, { addEventListener: pageEvents.addEventListener.bind(pageEvents), dispatchEvent: pageEvents.dispatchEvent.bind(pageEvents) });
    const connection = new /** @type {any} */ (library).Connection(ha.makeSocket(), { setupRetry: 0, createSocket: async () => ha.makeSocket() });
    const hass = { connection };
    const integration = new IntegrationService();
    const service = new ConsoleStateService({ integration: () => integration, deviceId: () => 'device-1', connection: () => connection });
    const prev = globalThis.window.lcards;
    globalThis.window.lcards = { core: { consoleStateService: service } };
    integration.updateHass(hass);
    service.updateHass(hass);
    return { ha, connection, service, integration, done: () => { connection.close(); globalThis.window.lcards = prev; } };
}

test('after a Home Assistant restart whose integration loads late, a console follows other displays again without a reload', { skip, timeout: 30_000 }, async () => {
    const { ha, service, done } = await page();
    try {
        /** @type {string[]} */
        const heard = [];
        service.subscribe('weather', null, (keys) => heard.push(...keys));
        await wait(50);
        assert.equal(service.get('weather', 'field'), 'clouds');
        ha.push('weather', { field: 'rain' });
        assert.equal(service.get('weather', 'field'), 'rain', 'before the restart it follows');

        // Home Assistant restarts: the socket closes, comes back in a moment, and LCARdS is not loaded yet
        ha.state.integration = false;
        ha.state.socket.close();
        await wait(300);
        // (before the fix the library subscribed again here by itself, once, was refused, and that was the
        // end of it; now the service waits for the integration to answer and subscribes itself)
        assert.equal(ha.state.got.filter((m) => m.type === 'lcards/console/subscribe').length, 1, 'nothing is asked of a Home Assistant whose LCARdS has not loaded');
        assert.equal(ha.state.subs.size, 0);
        // the integration finishes loading; the values changed while the page was away
        ha.state.values.field = 'radar';
        ha.state.integration = true;
        await wait(2500);
        assert.equal(service.get('weather', 'field'), 'radar', 'the page has the values of the Home Assistant that came back');
        ha.push('weather', { field: 'wind' });
        assert.equal(service.get('weather', 'field'), 'wind', 'and follows other displays again');
        assert.equal(ha.state.subs.size, 1, 'on one subscription');
        assert.ok(heard.includes('field'));
    } finally { done(); }
});

test('a restart with the integration there at once leaves one subscription, not two', { skip, timeout: 30_000 }, async () => {
    const { ha, service, done } = await page();
    try {
        service.subscribe('weather', null, () => {});
        await wait(50);
        ha.state.socket.close();
        await wait(1500);
        assert.equal(ha.state.subs.size, 1);
        ha.push('weather', { field: 'snow' });
        assert.equal(service.get('weather', 'field'), 'snow');
    } finally { done(); }
});

test('a write that could not be saved is sent again, and one made while Home Assistant was away is sent when it is back', { skip, timeout: 30_000 }, async () => {
    const { ha, service, done } = await page();
    try {
        service.subscribe('weather', null, () => {});
        await wait(50);
        // the save is refused twice (a restart in progress), then taken
        ha.state.failSets = 2;
        service.set('weather', { field: 'rain' });
        await wait(SAVE_DELAY + 50);
        assert.equal(ha.state.values.field, 'clouds', 'not saved yet');
        assert.equal(service.get('weather', 'field'), 'rain', 'the page keeps its value');
        await wait(4500);
        assert.equal(ha.state.values.field, 'rain', 'saved by a later try');
        // a newer write is never overwritten by an older one that is tried again
        ha.state.failSets = 1;
        service.set('weather', { field: 'a' });
        await wait(SAVE_DELAY + 50);
        service.set('weather', { field: 'b' });
        await wait(3000);
        assert.equal(ha.state.values.field, 'b');
        assert.equal(service.get('weather', 'field'), 'b');
    } finally { done(); }
});

test('a page that goes away saves what it had waiting', { skip }, async () => {
    const { ha, service, done } = await page();
    try {
        service.subscribe('weather', null, () => {});
        await wait(50);
        service.set('weather', { field: 'fires' });
        globalThis.window.dispatchEvent(new globalThis.Event('pagehide'));
        await wait(20);
        assert.equal(ha.state.values.field, 'fires', 'sent at once, not after the usual quiet');
    } finally { done(); }
});
