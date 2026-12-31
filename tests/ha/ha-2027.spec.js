/**
 * Layer C: what Home Assistant 2027.1 changed under LCARdS (reports/ha-impact/20261220-63aba4e.md).
 * These hold on 2026.11 and 2026.12 too; on 2027.1 they are where LCARdS broke.
 *
 * - hass is no longer replaced on every entity state change (frontend #57067): the core's own
 *   feed has to follow states on a page with no LCARdS card, and a portal card shown there
 *   has to update.
 * - Home Assistant loads its form elements only where it needs them: every element LCARdS
 *   renders has to be defined once an editor or the config panel is open on a fresh page.
 */
import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { HAClient, HA_URL, readToken, ensureHelpers, ensureGreenAlert } from './ha-client.mjs';

const TOKEN = readToken();
const TEST_DEVICE_ID = '1c4d5e57-0000-4000-8000-00000000c0de';
const TOGGLE = 'input_boolean.lcards_test_toggle';
test.skip(!TOKEN, 'HA_TOKEN (or .ha-token) not set: skipping real-HA checks');

/** Every Home Assistant tag LCARdS writes in a template */
const HA_TAGS = [...new Set(execFileSync('grep', ['-rhoE', '<(ha|hui|wa)-[a-z0-9-]+', 'src', '--include=*.js'], { encoding: 'utf8', maxBuffer: 1 << 26 })
    .split('\n').filter(Boolean).map((t) => t.slice(1)))].sort();

/** @type {HAClient} */
let client;
test.beforeAll(async () => {
    client = await HAClient.connect(TOKEN);
    await ensureHelpers(client);
    await client.callService('input_boolean', 'turn_off', { entity_id: TOGGLE });
});
test.beforeEach(async () => { await ensureGreenAlert(client); });
test.afterAll(async () => {
    await client?.callService('lcards', 'clear_portal_card', { target_device_ids: [TEST_DEVICE_ID] }).catch(() => {});
    await client?.callService('input_boolean', 'turn_off', { entity_id: TOGGLE });
    client?.close();
});

async function open(page, path) {
    const problems = [];
    page.on('pageerror', (e) => { if (/lcards/i.test(`${e.message}\n${e.stack}`)) problems.push(`pageerror: ${e.message}`); });
    await page.addInitScript(({ token, hassUrl, deviceId }) => {
        localStorage.setItem('hassTokens', JSON.stringify({
            access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl,
            clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '',
        }));
        localStorage.setItem('lcards_device_id', deviceId);
    }, { token: TOKEN, hassUrl: HA_URL, deviceId: TEST_DEVICE_ID });
    await page.goto(path);
    await page.waitForFunction(() => {
        const ha = document.querySelector('home-assistant');
        // (and listening to the integration's events: an action sent before the page subscribed is not shown.
        // On a page with no card that takes a moment longer, and the portal card test sent its card in it: 2026-12-31)
        return !!(ha?.shadowRoot && ha.hass?.states && window.lcards?.core?.portalOverlayManager && /** @type {any} */ (window).lcards.core.integrationService?._eventUnsubscribe);
    }, null, { timeout: 30_000 });
    return problems;
}

test('a page with no LCARdS card: the core follows state changes, and a portal card shown there updates', async ({ page }) => {
    const problems = await open(page, '/config/info');
    const coreState = () => page.evaluate((id) => {
        const core = /** @type {any} */ (window).lcards.core;
        return { cards: core._cardInstances.size, state: core._currentHass?.states?.[id]?.state };
    }, TOGGLE);
    expect((await coreState()).cards).toBe(0);
    await client.callService('input_boolean', 'turn_on', { entity_id: TOGGLE });
    await expect.poll(async () => (await coreState()).state, { timeout: 10_000 }).toBe('on');

    // a portal card of each kind: an LCARdS card (fed by the core) and a Home Assistant tile
    await client.callService('lcards', 'show_portal_card', {
        target_device_ids: [TEST_DEVICE_ID], width: '420px', position: 'center',
        content: { type: 'vertical-stack', cards: [
            { type: 'custom:lcards-button', preset: 'lozenge', entity: TOGGLE, text: { state: { content: 'STATE {entity.state}', show: true } }, tap_action: { action: 'none' } },
            { type: 'tile', entity: TOGGLE },
        ] },
    });
    /** The texts the portal's two cards show */
    const shown = () => page.evaluate(() => {
        const texts = (/** @type {Element|undefined} */ el) => {
            if (!el) return null;
            let out = '';
            const walk = (/** @type {any} */ root) => { for (const n of root.childNodes) { if (n.nodeType === 3) out += ` ${n.textContent}`; else if (n.nodeType === 1) { if (n.shadowRoot) walk(n.shadowRoot); walk(n); } } };
            walk(el.shadowRoot ?? el);
            return out.replace(/\s+/g, ' ').trim();
        };
        const all = [];
        const find = (/** @type {any} */ root) => { for (const el of root.querySelectorAll('*')) { all.push(el); if (el.shadowRoot) find(el.shadowRoot); } };
        find(document);
        // the page itself (Settings > About) has neither kind of card: these are the portal's
        return {
            button: texts(all.find((el) => el.localName === 'lcards-button')),
            tile: texts(all.find((el) => el.localName === 'hui-tile-card')),
        };
    });
    await expect.poll(async () => (await shown()).button, { timeout: 15_000 }).toMatch(/STATE on/i);
    await expect.poll(async () => (await shown()).tile, { timeout: 15_000 }).toMatch(/\bOn\b/);

    await client.callService('input_boolean', 'turn_off', { entity_id: TOGGLE });
    await expect.poll(async () => (await shown()).button, { timeout: 10_000 }).toMatch(/STATE off/i);
    await expect.poll(async () => (await shown()).tile, { timeout: 10_000 }).toMatch(/\bOff\b/);

    await client.callService('lcards', 'clear_portal_card', { target_device_ids: [TEST_DEVICE_ID] });
    expect(problems).toEqual([]);
});

test('every Home Assistant element LCARdS renders is defined on a fresh config panel', async ({ page }) => {
    const problems = await open(page, '/lcards-config');
    await page.waitForFunction(() => !!customElements.get('lcards-config-panel-impl'), null, { timeout: 30_000 });
    const missing = () => page.evaluate((tags) => tags.filter((t) => !customElements.get(t)), HA_TAGS);
    await expect.poll(missing, { timeout: 30_000 }).toEqual([]);
    expect(problems).toEqual([]);
});

test('every Home Assistant element LCARdS renders is defined once a card editor is created on a fresh dashboard', async ({ page }) => {
    const problems = await open(page, '/lcards-test/cards');
    await page.evaluate(() => customElements.whenDefined('lcards-button'));
    await page.evaluate(async () => {
        const editor = await /** @type {any} */ (customElements.get('lcards-button')).getConfigElement();
        const ha = /** @type {any} */ (document.querySelector('home-assistant'));
        editor.hass = ha.hass;
        editor.setConfig({ type: 'custom:lcards-button', preset: 'lozenge' });
        editor.id = 'lcards-test-editor';
        ha.shadowRoot.appendChild(editor);
    });
    const missing = () => page.evaluate((tags) => tags.filter((t) => !customElements.get(t)), HA_TAGS);
    await expect.poll(missing, { timeout: 30_000 }).toEqual([]);
    // the editor drew its fields (no spinner left)
    await expect(page.locator('#lcards-test-editor ha-tab-group-tab').first()).toBeVisible({ timeout: 15_000 });
    await page.evaluate(() => /** @type {any} */ (document.querySelector('home-assistant')).shadowRoot.getElementById('lcards-test-editor')?.remove());
    expect(problems).toEqual([]);
});
