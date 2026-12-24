/**
 * Console state end to end in the dev Home Assistant, on the demo view
 * lcards-demo/console-state: two browsers on two devices keep their own values of a
 * device console, a reload brings a device's values back, and a shared console keeps
 * both in step. Needs `npm run build`, `npm run demo:push` and a Home Assistant that
 * has loaded console.py.
 *
 * Uses the device ids below (their records and console values are removed afterwards)
 * and the shared console lcards_test_wall.
 */
import { test, expect } from '@playwright/test';
import { HAClient, HA_URL, readToken } from './ha-client.mjs';

const TOKEN = readToken();
const DEVICE_A = '1c4d5e57-0000-4000-8000-0000000c0a0a';
const DEVICE_B = '1c4d5e57-0000-4000-8000-0000000c0b0b';
const WALL = 'lcards_test_wall';
const KEYS = ['level', 'offset', 'layer.clouds.on'];

test.skip(!TOKEN, 'HA_TOKEN (or .ha-token) not set: skipping real-HA tests');

/** @type {HAClient} */
let admin;

async function clean() {
    const none = Object.fromEntries(KEYS.map((k) => [k, null]));
    for (const d of [DEVICE_A, DEVICE_B]) {
        await admin.call({ type: 'lcards/console/set', console: 'demo', device_id: d, values: none });
        await admin.call({ type: 'lcards/storage/devices/clear', device_id: d }).catch(() => {});
    }
    await admin.call({ type: 'lcards/console/declare', console: WALL, scope: null });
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

/** Open the demo view as one device. */
async function open(browser, deviceId) {
    const context = await browser.newContext();
    const page = await context.newPage();
    /** @type {string[]} */
    const errors = [];
    page.on('pageerror', (e) => { if (/lcards/i.test(`${e.message}\n${e.stack}`)) errors.push(e.message); });
    await page.addInitScript(({ token, hassUrl, id }) => {
        localStorage.setItem('hassTokens', JSON.stringify({
            access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl,
            clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '',
        }));
        localStorage.setItem('lcards_device_id', id);
    }, { token: TOKEN, hassUrl: HA_URL, id: deviceId });
    await page.goto(`${HA_URL}/lcards-demo/console-state`);
    await page.waitForFunction(() => !!(/** @type {any} */ (window).lcards?.core?.consoleStateService?.isLoaded('demo')), null, { timeout: 30_000 });
    return { context, page, errors };
}

const get = (page, key, consoleId = 'demo') => page.evaluate(([c, k]) => /** @type {any} */ (window).lcards.core.consoleStateService.get(c, k), [consoleId, key]);
const set = (page, values, consoleId = 'demo') => page.evaluate(([c, v]) => /** @type {any} */ (window).lcards.core.consoleStateService.set(c, v), [consoleId, values]);
/** The live border width of the card titled BORDER (found through the shadow roots). */
const border = (page) => page.evaluate(() => {
    /** @param {any} root @returns {any} */
    const find = (root) => {
        for (const el of root.querySelectorAll('*')) {
            if (el.localName === 'lcards-button' && el.config?.text?.name?.content === 'BORDER') return el;
            const inner = el.shadowRoot && find(el.shadowRoot);
            if (inner) return inner;
        }
        return null;
    };
    return find(document)?.config?.style?.border?.width ?? null;
});
const stored = async (deviceId) => (await admin.call({ type: 'lcards/console/get', console: 'demo', device_id: deviceId })).values;

test('two devices keep their own values, and a reload brings a device\'s values back', async ({ browser }) => {
    const a = await open(browser, DEVICE_A);
    const b = await open(browser, DEVICE_B);
    try {
        // a fresh device: the bindings' defaults
        expect(await get(a.page, 'level')).toBeUndefined();
        await expect.poll(() => border(a.page)).toBe(10);

        await set(a.page, { level: 80 });
        await expect.poll(() => border(a.page)).toBe(16);
        await expect.poll(() => stored(DEVICE_A)).toEqual({ level: 80 });
        // the other device heard nothing and stored nothing
        expect(await get(b.page, 'level')).toBeUndefined();
        expect(await stored(DEVICE_B)).toEqual({});
        await set(b.page, { level: 20 });
        await expect.poll(() => stored(DEVICE_B)).toEqual({ level: 20 });
        expect(await get(a.page, 'level')).toBe(80);

        // an automation writes to device A only
        await admin.callService('lcards', 'set_console_state', { console: 'demo', key: 'level', value: 40, target_device_ids: [DEVICE_A] });
        await expect.poll(() => get(a.page, 'level')).toBe(40);
        await expect.poll(() => border(a.page)).toBe(8);
        expect(await get(b.page, 'level')).toBe(20);

        // reload: the value is where it was left
        await a.page.reload();
        await a.page.waitForFunction(() => !!(/** @type {any} */ (window).lcards?.core?.consoleStateService?.isLoaded('demo')), null, { timeout: 30_000 });
        await expect.poll(() => get(a.page, 'level')).toBe(40);
        await expect.poll(() => border(a.page)).toBe(8);
        expect(a.errors).toEqual([]);
        expect(b.errors).toEqual([]);
    } finally {
        await a.context.close();
        await b.context.close();
    }
});

test('a shared console keeps two devices in step', async ({ browser }) => {
    await admin.call({ type: 'lcards/console/declare', console: WALL, scope: 'shared', keys: { mode: { type: 'string', default: 'day' } } });
    const a = await open(browser, DEVICE_A);
    const b = await open(browser, DEVICE_B);
    try {
        for (const p of [a.page, b.page]) {
            await p.evaluate((c) => { /** @type {any} */ (window).lcards.core.consoleStateService.subscribe(c, null, () => {}); }, WALL);
            await p.waitForFunction((c) => /** @type {any} */ (window).lcards.core.consoleStateService.isLoaded(c), WALL);
            expect(await get(p, 'mode', WALL)).toBe('day');
            expect(await p.evaluate((c) => /** @type {any} */ (window).lcards.core.consoleStateService.scopeOf(c), WALL)).toBe('shared');
        }
        await set(a.page, { mode: 'night' }, WALL);
        await expect.poll(() => get(b.page, 'mode', WALL)).toBe('night');
        await set(b.page, { mode: 'dusk' }, WALL);
        await expect.poll(() => get(a.page, 'mode', WALL)).toBe('dusk');
    } finally {
        await a.context.close();
        await b.context.close();
    }
});
