/**
 * The keypad card in the dev Home Assistant, with real mouse taps on real entities:
 * a number Home Assistant accepts and one it refuses (out of range), a code on the
 * template alarm, and an action key that must work on every tap with nothing typed
 * (2026-12-22: the keys only got Home Assistant's state when the keypad rendered, so a
 * toggle acted on a stale state until something was typed).
 */
import { test, expect } from '@playwright/test';
import {
    HAClient, HA_URL, TEST_DASHBOARD, readToken, ensureHelpers, ensureDashboard, ensureTestKeypad,
    GALLERY_HELPERS, TEST_KEYPAD_CODE,
} from './ha-client.mjs';

const TOKEN = readToken();
test.skip(!TOKEN, 'HA_TOKEN (or .ha-token) not set: skipping real-HA smoke tests');
test.use({ viewport: { width: 1400, height: 1500 } });

const STAGE = 'input_number.lcards_test_stage';
const LIGHTS = 'input_boolean.lcards_test_lights';
const ALARM = 'alarm_control_panel.lcards_test_alarm';
const ALARM_STATE = 'input_select.lcards_test_alarm_state';

/** @type {HAClient} */
let client;
/** @type {Record<string, string>} what the helpers held before the run */
let before = {};

/** @param {string} id */
const stateOf = async (id) => (await client.call({ type: 'get_states' })).find((/** @type {any} */ s) => s.entity_id === id)?.state;

test.beforeAll(async () => {
    client = await HAClient.connect(TOKEN);
    await ensureHelpers(client);
    await ensureHelpers(client, { [STAGE]: GALLERY_HELPERS[STAGE], [LIGHTS]: GALLERY_HELPERS[LIGHTS] });
    await ensureTestKeypad(client);
    await ensureDashboard(client);
    before = { stage: await stateOf(STAGE), lights: await stateOf(LIGHTS), alarm: await stateOf(ALARM_STATE) };
    await client.callService('input_number', 'set_value', { entity_id: STAGE, value: 3 });
    await client.callService('input_boolean', 'turn_off', { entity_id: LIGHTS });
    await client.callService('input_select', 'select_option', { entity_id: ALARM_STATE, option: 'armed_away' });
});
test.afterAll(async () => {
    await client?.callService('input_number', 'set_value', { entity_id: STAGE, value: Number(before.stage) || 0 });
    await client?.callService('input_boolean', before.lights === 'on' ? 'turn_on' : 'turn_off', { entity_id: LIGHTS });
    if (before.alarm) await client?.callService('input_select', 'select_option', { entity_id: ALARM_STATE, option: before.alarm });
    client?.close();
});

test.beforeEach(async ({ page }) => {
    await page.addInitScript(({ token, hassUrl }) => {
        localStorage.setItem('hassTokens', JSON.stringify({
            access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl,
            clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '',
        }));
    }, { token: TOKEN, hassUrl: HA_URL });
    await page.goto(`/${TEST_DASHBOARD}/keypad`);
    await page.waitForFunction(() => {
        const walk = (/** @type {any} */ root, /** @type {any[]} */ out = []) => { for (const el of root.querySelectorAll('*')) { if (el.localName === 'lcards-keypad') out.push(el); if (el.shadowRoot) walk(el.shadowRoot, out); } return out; };
        const pads = walk(document);
        /** @type {any} */ (window).__pads = Object.fromEntries(pads.map((p) => [p.config?.id, p]));
        return pads.length === 3 && pads.every((p) => p.shadowRoot?.querySelectorAll('lcards-button').length > 2);
    }, null, { timeout: 40_000 });
    await page.waitForTimeout(800);
});

/** A real mouse tap on a key, by its label. @param {import('@playwright/test').Page} page */
async function tap(page, /** @type {string} */ pad, /** @type {string} */ label) {
    const box = await page.evaluate(([pad, label]) => {
        const b = [.../** @type {any} */ (window).__pads[pad].shadowRoot.querySelectorAll('lcards-button')].find((x) => x.config?.text?.label?.content === label);
        if (!b) return null;
        b.scrollIntoView({ block: 'center' });
        const r = b.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    }, [pad, label]);
    if (!box) throw new Error(`no key ${label} on ${pad}`);
    await page.mouse.click(box.x, box.y);
    await page.waitForTimeout(250);
}
/** The readout's text. @param {import('@playwright/test').Page} page */
const readout = (page, /** @type {string} */ pad) => page.evaluate((pad) => /** @type {any} */ (window).__pads[pad].shadowRoot.querySelector('lcards-button').config?.text?.label?.content, pad);

test('a number: Home Assistant takes 7 and refuses 99 (DENIED), the value stays', async ({ page }) => {
    await tap(page, 'kp-stage', '7');
    await tap(page, 'kp-stage', 'ENT');
    await expect.poll(() => stateOf(STAGE)).toBe('7.0');
    await tap(page, 'kp-stage', '9');
    await tap(page, 'kp-stage', '9');
    await tap(page, 'kp-stage', 'ENT');
    await expect.poll(() => readout(page, 'kp-stage')).toBe('DENIED');
    expect(await stateOf(STAGE)).toBe('7.0');
    // the entry is gone, and the readout comes back
    await expect.poll(() => readout(page, 'kp-stage'), { timeout: 5000 }).toBe('_ _');
});

test('the code on the alarm: 1234 ENT disarms it, and a second ENT right after does not arm it again', async ({ page }) => {
    for (const d of TEST_KEYPAD_CODE) await tap(page, 'kp-alarm', d);
    expect(await readout(page, 'kp-alarm')).toBe('• • • •');
    await tap(page, 'kp-alarm', 'ENT');
    await expect.poll(() => stateOf(ALARM)).toBe('disarmed');
    await tap(page, 'kp-alarm', 'ENT');
    await page.waitForTimeout(600);
    expect(await stateOf(ALARM)).toBe('disarmed');
});

test('an action key works on every tap with nothing typed, and leaves the entry alone', async ({ page }) => {
    for (const expected of ['on', 'off', 'on']) {
        await tap(page, 'kp-action', 'LIGHTS');
        await expect.poll(() => stateOf(LIGHTS)).toBe(expected);
        await page.waitForTimeout(400);
    }
    await tap(page, 'kp-action', '1');
    await tap(page, 'kp-action', 'LIGHTS');
    await expect.poll(() => stateOf(LIGHTS)).toBe('off');
    expect(await readout(page, 'kp-action')).toBe('1');
});
