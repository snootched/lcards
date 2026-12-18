/**
 * The select menu editor's options list on Home Assistant's own sortable (ha-sortable),
 * in the dev Home Assistant: the browser harness has no ha-sortable, so a real drag is
 * only possible here. Drag a row by its grip with the mouse and by touch; the config
 * follows, and an open row stays open and stays with its option (keyed rows).
 * Entity-linked and manual lists both reorder; in entity-linked mode the move saves the
 * new order as the card's own list.
 */
import { test, expect } from '@playwright/test';
import { HAClient, HA_URL, TEST_DASHBOARD, readToken, ensureHelpers, ensureDashboard } from './ha-client.mjs';

const TOKEN = readToken();
test.skip(!TOKEN, 'HA_TOKEN (or .ha-token) not set: skipping real-HA smoke tests');
// Tall enough that every grip is on screen with a row open (pointer and touch events
// only land on what is visible)
test.use({ viewport: { width: 1400, height: 1400 } });

test.beforeAll(async () => {
    const client = await HAClient.connect(TOKEN);
    await ensureHelpers(client);
    await ensureDashboard(client);
    client.close();
});

/**
 * A dashboard page with the real select menu editor mounted over it.
 * @param {import('@playwright/test').Page} page @param {Record<string, any>} config
 */
async function openEditor(page, config) {
    await page.addInitScript(({ token, hassUrl }) => {
        localStorage.setItem('hassTokens', JSON.stringify({
            access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl,
            clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '',
        }));
    }, { token: TOKEN, hassUrl: HA_URL });
    await page.goto(`/${TEST_DASHBOARD}`);
    await page.waitForFunction(() => !!window.lcards?.core && !!customElements.get('ha-sortable') && !!customElements.get('lcards-select-menu'), null, { timeout: 30_000 });
    await page.evaluate(async (config) => {
        const ed = /** @type {any} */ (await /** @type {any} */ (customElements.get('lcards-select-menu')).getConfigElement());
        const ha = /** @type {any} */ (document.querySelector('home-assistant'));
        const host = document.createElement('div');
        host.style.cssText = 'position:fixed;inset:0;z-index:9999;overflow:auto;background:var(--primary-background-color);padding:24px;';
        ha.shadowRoot.appendChild(host);
        ed.hass = ha.hass;
        ed.setConfig(config);
        ed.addEventListener('config-changed', (/** @type {CustomEvent} */ e) => { /** @type {any} */ (window).__cfg = e.detail.config; });
        host.appendChild(ed);
        /** @type {any} */ (window).__ed = ed;
    }, config);
    await page.waitForFunction(() => !!(/** @type {any} */ (window).__ed?.shadowRoot?.querySelector('ha-tab-group-tab')));
    await page.evaluate(() => {
        const tab = [.../** @type {any} */ (window).__ed.shadowRoot.querySelectorAll('ha-tab-group-tab')].find((t) => /Options/.test(t.textContent));
        tab.click();
    });
    await page.waitForFunction(() => /** @type {any} */ (window).__ed.shadowRoot.querySelectorAll('.drag-handle').length > 2);
}

/** @param {import('@playwright/test').Page} page */
const grips = (page) => page.evaluate(() => [.../** @type {any} */ (window).__ed.shadowRoot.querySelectorAll('.drag-handle')].map((g) => {
    const r = g.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
}));
/** @param {import('@playwright/test').Page} page */
const titles = (page) => page.evaluate(() => [.../** @type {any} */ (window).__ed.shadowRoot.querySelectorAll('.option-title')].map((t) => t.textContent.trim()));
/** @param {import('@playwright/test').Page} page */
const openTitle = (page) => page.evaluate(() => /** @type {any} */ (window).__ed.shadowRoot.querySelector('.option-body')?.closest('.option-row')?.querySelector('.option-title')?.textContent.trim());
/** @param {import('@playwright/test').Page} page */
const savedValues = (page) => page.evaluate(() => (/** @type {any} */ (window).__cfg?.options ?? []).map((/** @type {any} */ o) => o.value));

/** Open the second row, so an expanded row rides along. @param {import('@playwright/test').Page} page */
async function openSecond(page) {
    await page.evaluate(() => /** @type {any} */ (window).__ed.shadowRoot.querySelectorAll('.option-header')[1].click());
    await page.waitForFunction(() => !!(/** @type {any} */ (window).__ed.shadowRoot.querySelector('.option-body')));
    await page.evaluate(() => /** @type {any} */ (window).__ed.shadowRoot.querySelector('ha-sortable').scrollIntoView({ block: 'start' }));
    await page.waitForTimeout(400); // the opened row's fields settle before the grips are measured
}

/** Drag a grip with the mouse to just past another. @param {import('@playwright/test').Page} page */
async function mouseDrag(page, from, to) {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    for (let i = 1; i <= 20; i++) {
        await page.mouse.move(from.x, from.y + (to.y - from.y) * i / 20);
        await page.waitForTimeout(25);
    }
    await page.mouse.up();
}

/** Drag a grip with a finger (Chrome DevTools touch events). @param {import('@playwright/test').Page} page */
async function touchDrag(page, from, to) {
    const cdp = await page.context().newCDPSession(page);
    const send = (/** @type {string} */ type, x = 0, y = 0) =>
        cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await send('touchStart', from.x, from.y);
    for (let i = 1; i <= 20; i++) {
        await send('touchMove', from.x, from.y + (to.y - from.y) * i / 20);
        await page.waitForTimeout(25);
    }
    await send('touchEnd');
    await cdp.detach();
}

test('manual list: a mouse drag by the grip reorders, the open row stays open', async ({ page }) => {
    await openEditor(page, { type: 'custom:lcards-select-menu', options: ['Alpha', 'Bravo', 'Charlie', 'Delta'].map((value) => ({ value })) });
    await openSecond(page);
    const g = await grips(page);
    await mouseDrag(page, g[0], { x: g[3].x, y: g[3].y + 30 });
    await expect.poll(() => titles(page)).toEqual(['Bravo', 'Charlie', 'Delta', 'Alpha']);
    await expect.poll(() => savedValues(page)).toEqual(['Bravo', 'Charlie', 'Delta', 'Alpha']); // the editor sends its change after a debounce
    expect(await openTitle(page)).toBe('Bravo');
});

test('entity-linked list: a touch drag reorders and saves the order as the card\'s own list', async ({ page }) => {
    await openEditor(page, { type: 'custom:lcards-select-menu', entity: 'input_select.lcards_test_mode' });
    const before = await titles(page);
    expect(before.length).toBeGreaterThan(2);
    await openSecond(page);
    const g = await grips(page);
    const last = g.length - 1;
    await touchDrag(page, g[last], { x: g[0].x, y: g[0].y - 20 });
    const expected = [before[last], ...before.slice(0, last)];
    await expect.poll(() => titles(page)).toEqual(expected);
    await expect.poll(() => savedValues(page)).toEqual(expected);
    expect(await openTitle(page)).toBe(before[1]);
});
