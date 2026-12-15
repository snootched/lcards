/**
 * Layer C: a custom SVG segment on its own entity follows that entity's latest
 * state in the real Home Assistant (schematic Phase 0). The core's entity cache is
 * updated after the card's own hass handler, so a readout built from the cache
 * showed the previous value (2026-12-15); the harness cannot show this. The
 * `segments` view of the lcards-test dashboard.
 */
import { test, expect } from '@playwright/test';
import { HAClient, HA_URL, TEST_DASHBOARD, readToken, ensureHelpers, ensureDashboard } from './ha-client.mjs';

const TOKEN = readToken();
const SHIELDS = 'input_number.lcards_test_shields';

test.skip(!TOKEN, 'HA_TOKEN (or .ha-token) not set: skipping real-HA checks');

/** @type {HAClient} */
let client;
test.beforeAll(async () => {
    client = await HAClient.connect(TOKEN);
    await ensureHelpers(client);
    await ensureDashboard(client);
    await client.callService('input_number', 'set_value', { entity_id: SHIELDS, value: 10 });
});
test.afterAll(async () => {
    await client?.callService('input_number', 'set_value', { entity_id: SHIELDS, value: 64 });
    client?.close();
});

const read = (page) => page.evaluate(() => {
    /** @type {any} */
    let card = null;
    const walk = (/** @type {Document|ShadowRoot} */ root) => {
        for (const el of root.querySelectorAll('*')) {
            if (el.tagName === 'LCARDS-BUTTON' && /** @type {any} */ (el).config?.svg?.segments?.shields_text) { card = el; return; }
            if (el.shadowRoot) walk(el.shadowRoot);
            if (card) return;
        }
    };
    walk(document);
    return {
        text: card?.shadowRoot?.querySelector('#shields_text')?.textContent ?? null,
        fill: card?.shadowRoot?.querySelector('#shields')?.getAttribute('fill') ?? null,
    };
});

test('a segment readout and colour follow their own entity, not one change behind', async ({ page }) => {
    await page.addInitScript(({ token, hassUrl }) => {
        localStorage.setItem('hassTokens', JSON.stringify({
            access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl,
            clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '',
        }));
    }, { token: TOKEN, hassUrl: HA_URL });
    await page.goto(`/${TEST_DASHBOARD}/segments`);
    await expect.poll(async () => (await read(page)).text, { timeout: 30_000 }).toBe('10%');
    expect((await read(page)).fill).toBe('#888888');

    // one change on its own
    await client.callService('input_number', 'set_value', { entity_id: SHIELDS, value: 50 });
    await expect.poll(async () => (await read(page)).text).toBe('50%');
    expect((await read(page)).fill).toBe('#0000ff');

    // several quick changes land on the last
    for (const value of [30, 45, 60, 25]) await client.callService('input_number', 'set_value', { entity_id: SHIELDS, value });
    await expect.poll(async () => (await read(page)).text).toBe('25%');
    await page.waitForTimeout(1500);
    expect(await read(page)).toEqual({ text: '25%', fill: '#0000ff' });
});
