/**
 * Console state against the dev Home Assistant: the lcards/console/* commands
 * (custom_components/lcards/console.py) and the lcards.set_console_state action.
 * Two devices stay apart in device scope and in step in a shared console, a fresh
 * device gets the declared defaults, an unsaved key is delivered and not stored,
 * only an administrator declares. Python changes need a Home Assistant restart
 * before this sees them.
 *
 * Uses consoles named lcards_test_*; each is removed afterwards.
 */
import { test, expect } from '@playwright/test';
import { HAClient, readToken, withNonAdminUser } from './ha-client.mjs';

const TOKEN = readToken();
const DEVICE = 'lcards_test_console_device';
const SHARED = 'lcards_test_console_shared';
const PLAIN = 'lcards_test_console_plain';
const DEV_A = 'lcards-test-device-a';
const DEV_B = 'lcards-test-device-b';

const KEYS = {
    field: { type: 'string', default: null },
    'layer.clouds.on': { type: 'boolean', default: true },
    'layer.clouds.opacity': { type: 'number', default: 0.5 },
    'time.offset_h': { type: 'number', default: 0, saved: false },
};

/** @type {HAClient} */
let admin;

/** Subscribe and collect every message. @param {HAClient} client */
async function listen(client, console_, deviceId) {
    /** @type {any[]} */
    const messages = [];
    const unsubscribe = await client.subscribe({ type: 'lcards/console/subscribe', console: console_, ...(deviceId ? { device_id: deviceId } : {}) }, (m) => messages.push(m));
    await expect.poll(() => messages.length).toBeGreaterThan(0);
    return { messages, unsubscribe, changes: () => messages.filter((m) => m.type === 'change') };
}

const set = (client, console_, deviceId, values, extra = {}) =>
    client.call({ type: 'lcards/console/set', console: console_, ...(deviceId ? { device_id: deviceId } : {}), values, ...extra });

async function clean() {
    for (const c of [DEVICE, SHARED]) await admin.call({ type: 'lcards/console/declare', console: c, scope: null });
    for (const d of [DEV_A, DEV_B]) {
        const { values } = await admin.call({ type: 'lcards/console/get', console: PLAIN, device_id: d });
        const keys = Object.keys(values);
        if (keys.length) await set(admin, PLAIN, d, Object.fromEntries(keys.map((k) => [k, null])));
    }
}

test.beforeAll(async () => {
    admin = await HAClient.connect(TOKEN);
    const info = await admin.call({ type: 'lcards/info' });
    test.skip(!info.capabilities.includes('console_state'), 'this Home Assistant has not loaded console.py yet: restart it');
    await clean();
});

test.afterAll(async () => {
    if (!admin) return;
    await clean().catch(() => {});
    admin.close();
});

test('a console nobody declared is kept per device, and two devices stay apart', async () => {
    const a = await listen(admin, PLAIN, DEV_A);
    const b = await listen(admin, PLAIN, DEV_B);
    expect(a.messages[0]).toMatchObject({ type: 'snapshot', console: PLAIN, scope: 'device', declaration: null, values: {} });

    await set(admin, PLAIN, DEV_A, { field: 'clouds', zoom: 2 }, { origin: 'page-1', seq: 7 });
    await expect.poll(() => a.changes().length).toBe(1);
    expect(a.changes()[0]).toMatchObject({ console: PLAIN, values: { field: 'clouds', zoom: 2 }, origin: 'page-1', seq: 7 });
    await set(admin, PLAIN, DEV_B, { field: 'rain' });
    await expect.poll(() => b.changes().length).toBe(1);
    expect(a.changes().length, 'device A did not hear device B').toBe(1);

    expect((await admin.call({ type: 'lcards/console/get', console: PLAIN, device_id: DEV_A })).values).toEqual({ field: 'clouds', zoom: 2 });
    expect((await admin.call({ type: 'lcards/console/get', console: PLAIN, device_id: DEV_B })).values).toEqual({ field: 'rain' });

    // a null removes the key
    await set(admin, PLAIN, DEV_A, { zoom: null });
    expect((await admin.call({ type: 'lcards/console/get', console: PLAIN, device_id: DEV_A })).values).toEqual({ field: 'clouds' });

    await expect(admin.call({ type: 'lcards/console/get', console: PLAIN })).rejects.toThrow(/device_id/);
    await a.unsubscribe();
    await b.unsubscribe();
});

test('a fresh device gets the declared defaults; an unsaved key is delivered and not stored', async () => {
    const declared = await admin.call({ type: 'lcards/console/declare', console: DEVICE, scope: 'device', keys: KEYS });
    expect(declared.changed).toBe(true);
    const a = await listen(admin, DEVICE, DEV_A);
    expect(a.messages[0].declaration.keys['layer.clouds.on']).toEqual({ type: 'boolean', default: true, saved: true });
    expect(a.messages[0].declaration.keys['time.offset_h']).toEqual({ type: 'number', default: 0, saved: false });
    expect(a.messages[0].values).toEqual({});

    await set(admin, DEVICE, DEV_A, { 'time.offset_h': -24, field: 'clouds' });
    await expect.poll(() => a.changes().length).toBe(1);
    expect(a.changes()[0].values).toEqual({ 'time.offset_h': -24, field: 'clouds' });
    expect((await admin.call({ type: 'lcards/console/get', console: DEVICE, device_id: DEV_A })).values).toEqual({ field: 'clouds' });

    await expect(set(admin, DEVICE, DEV_A, { 'layer.clouds.on': 'yes' })).rejects.toThrow(/declared as a boolean/);
    await expect(set(admin, DEVICE, DEV_A, { 'Bad Key': 1 })).rejects.toThrow(/invalid_format/);
    await a.unsubscribe();
});

test('a shared console stays in step for every user, and only an administrator declares', async () => {
    await admin.call({ type: 'lcards/console/declare', console: SHARED, scope: 'shared', keys: { mode: { type: 'string', default: 'day' } } });
    const a = await listen(admin, SHARED, DEV_A);
    expect(a.messages[0].scope).toBe('shared');

    await withNonAdminUser(admin, async (user) => {
        const u = await listen(user, SHARED, DEV_B);
        await set(user, SHARED, DEV_B, { mode: 'night' }, { origin: 'user-page', seq: 1 });
        await expect.poll(() => a.changes().length).toBe(1);
        expect(a.changes()[0]).toMatchObject({ values: { mode: 'night' }, origin: 'user-page' });
        await expect.poll(() => u.changes().length, 'the writer hears its own change, to drop by origin').toBe(1);

        await expect(user.call({ type: 'lcards/console/declare', console: SHARED, scope: 'device' })).rejects.toThrow(/unauthorized/);
        await expect(user.call({ type: 'lcards/console/declare', console: 'lcards_test_console_mine', scope: 'shared' })).rejects.toThrow(/unauthorized/);
        await u.unsubscribe();
    });

    // a declaration change starts every subscriber over
    const before = a.messages.length;
    await admin.call({ type: 'lcards/console/declare', console: SHARED, scope: 'shared', keys: { mode: { type: 'string', default: 'dusk' } } });
    await expect.poll(() => a.messages.length).toBeGreaterThan(before);
    expect(a.messages.at(-1)).toMatchObject({ type: 'snapshot', values: { mode: 'night' } });
    expect(a.messages.at(-1).declaration.keys.mode.default).toBe('dusk');
    await a.unsubscribe();
});

test('lcards.set_console_state writes where the console keeps its values', async () => {
    await admin.call({ type: 'lcards/console/declare', console: DEVICE, scope: 'device', keys: KEYS });
    const a = await listen(admin, DEVICE, DEV_A);
    const b = await listen(admin, DEVICE, DEV_B);

    await expect(admin.callService('lcards', 'set_console_state', { console: DEVICE, key: 'field', value: 'rain' })).rejects.toThrow(/kept per device/);
    await admin.callService('lcards', 'set_console_state', { console: DEVICE, key: 'field', value: 'rain', target_device_ids: [DEV_A] });
    await expect.poll(() => a.changes().length).toBe(1);
    expect(a.changes()[0].values).toEqual({ field: 'rain' });
    expect(b.changes().length).toBe(0);

    await admin.call({ type: 'lcards/console/declare', console: SHARED, scope: 'shared', keys: {} });
    const s = await listen(admin, SHARED, DEV_B);
    await admin.callService('lcards', 'set_console_state', { console: SHARED, values: { mode: 'night', level: 3 } });
    await expect.poll(() => s.changes().length).toBe(1);
    expect(s.changes()[0].values).toEqual({ mode: 'night', level: 3 });

    await expect(admin.callService('lcards', 'set_console_state', { console: SHARED })).rejects.toThrow(/key and value, or values/);
    for (const x of [a, b, s]) await x.unsubscribe();
});

test('the 21st write inside ten seconds on one connection is refused', async () => {
    const burst = await HAClient.connect(TOKEN);
    try {
        const results = await Promise.allSettled(Array.from({ length: 21 }, (_, i) => set(burst, PLAIN, DEV_B, { n: i })));
        expect(results.filter((r) => r.status === 'fulfilled').length).toBe(20);
        const refused = results.find((r) => r.status === 'rejected');
        expect(String(/** @type {PromiseRejectedResult} */ (refused).reason)).toMatch(/rate_limited/);
    } finally {
        burst.close();
    }
});
