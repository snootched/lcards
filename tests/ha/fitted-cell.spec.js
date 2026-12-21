/**
 * Layer C: an LCARdS button or slider in a cell of a definite height follows the
 * cell (it drops its preset's 56 px floor), through whatever Home Assistant puts
 * between the cell and the card. Up to 2026.12 that is hui-card; since 2027.1 it is
 * hui-card > ha-skeleton-overlay (frontend #56106), which inFittedCell()
 * (src/views/layout-render.js) has to step over.
 *
 * Adds generated views to the lcards-test dashboard: a layout view with 30 px rows,
 * and a sections view whose layout card has 30 px rows.
 */
import { test, expect } from '@playwright/test';
import { HAClient, HA_URL, TEST_DASHBOARD, readToken, ensureHelpers, ensureDashboard } from './ha-client.mjs';

const TOKEN = readToken();
test.skip(!TOKEN, 'HA_TOKEN (or .ha-token) not set: skipping real-HA checks');

const button = (label) => ({ type: 'custom:lcards-button', preset: 'lozenge', text: { label: { content: label, show: true } } });
const slider = { type: 'custom:lcards-slider', entity: 'input_number.lcards_test_value', preset: 'pills-basic' };

/** @type {HAClient} */
let client;
test.beforeAll(async () => {
    client = await HAClient.connect(TOKEN);
    await ensureHelpers(client);
    const config = await ensureDashboard(client);
    config.views.push({
        title: 'fit-view', path: 'fit-view', type: 'custom:lcards-layout-view',
        layout: { height: 'auto', 'grid-gap': '4px', 'grid-template-columns': '1fr 1fr', 'grid-template-rows': '30px 30px 90px' },
        cards: [button('A'), button('B'), slider, button('C'), button('TALL')],
    });
    config.views.push({
        title: 'fit-card', path: 'fit-card', type: 'sections', max_columns: 2,
        sections: [{ type: 'grid', cards: [{
            type: 'custom:lcards-layout-card', grid_options: { columns: 12, rows: 2 },
            layout: { height: '64px', 'grid-gap': '4px', 'grid-template-columns': '1fr 1fr', 'grid-template-rows': '30px 30px' },
            cards: [button('A'), button('B'), slider, button('C')],
        }] }],
    });
    await client.call({ type: 'lovelace/config/save', url_path: TEST_DASHBOARD, config });
});
test.afterAll(async () => {
    if (client) await ensureDashboard(client);
    client?.close();
});

/** Every LCARdS button and slider on the page: its tag, label, drawn height and the chain up to its cell */
const cards = (page) => page.evaluate(() => {
    const out = [];
    const walk = (/** @type {Document|ShadowRoot} */ root) => {
        for (const el of root.querySelectorAll('*')) {
            if (el.localName === 'lcards-button' || el.localName === 'lcards-slider') {
                const chain = [];
                for (let p = el.parentElement, i = 0; p && i < 3; p = p.parentElement, i++) chain.push(p.localName + (p.hasAttribute('data-lcards-cell-fits') ? '[fits]' : ''));
                // the host is always the cell's height; the preset's floor shows in what it draws (it paints past the cell)
                const top = el.getBoundingClientRect().top;
                let bottom = top;
                let tallest = ''; for (const part of el.shadowRoot?.querySelectorAll('*') ?? []) { const b = part.getBoundingClientRect().bottom; if (b > bottom) { bottom = b; tallest = `${part.localName}.${part.getAttribute('class') ?? ''} minH=${getComputedStyle(part).minHeight} style=${(part.getAttribute('style') ?? '').slice(0, 90)}`; } }
                out.push({ tag: el.localName, label: /** @type {any} */ (el).config?.text?.label?.content ?? '', h: Math.round(bottom - top), tallest, chain: chain.join(' < ') });
            }
            if (el.shadowRoot) walk(el.shadowRoot);
        }
    };
    walk(document);
    return out;
});

for (const path of ['fit-view', 'fit-card']) {
    test(`a button and a slider in a 30 px cell are 30 px tall (${path})`, async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.addInitScript(({ token, hassUrl }) => {
            localStorage.setItem('hassTokens', JSON.stringify({
                access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl,
                clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '',
            }));
        }, { token: TOKEN, hassUrl: HA_URL });
        await page.goto(`${HA_URL}/${TEST_DASHBOARD}/${path}`);
        await expect.poll(async () => (await cards(page)).length, { timeout: 30_000 }).toBeGreaterThanOrEqual(4);
        await page.waitForTimeout(1500);
        const found = await cards(page);
        const short = found.filter((c) => c.label !== 'TALL');
        expect(short.length).toBe(4);
        // the cell's height, not the preset's 56 px floor
        for (const c of short) expect(c.h, `${c.tag} ${c.label} (${c.chain})`).toBeLessThanOrEqual(31);
        for (const c of short) expect(c.h, `${c.tag} ${c.label}`).toBeGreaterThanOrEqual(29);
        const tall = found.find((c) => c.label === 'TALL');
        if (tall) expect(tall.h).toBeGreaterThanOrEqual(89);
    });
}
