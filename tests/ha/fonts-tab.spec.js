/**
 * The Fonts tab (LCARdS Config > Fonts, font manager step 4) in the dev Home Assistant,
 * used the way a person does: add a file, Add Tungsten with its two files, Add a font
 * from an unused file, and a non-admin sees it read-only. The fonts record and the
 * folder are put back as they were afterwards.
 */
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { HAClient, HA_URL, readToken, withNonAdminUser } from './ha-client.mjs';

const TOKEN = readToken();
const ANTONIO = readFileSync(fileURLToPath(new URL('../../src/assets/fonts/antonio-variablefont_wght.ttf', import.meta.url)));
const MICHROMA = readFileSync(fileURLToPath(new URL('../../src/assets/fonts/michroma-regular.ttf', import.meta.url)));
const FILES = ['lcards-test-okuda.ttf', 'lcards-test-Tungsten-Medium.ttf', 'lcards-test-Tungsten-Bold.ttf'];

/** @type {HAClient} */
let client;
/** @type {Record<string, any>} */
let before;

test.beforeAll(async () => {
    client = await HAClient.connect(TOKEN);
    before = (await client.call({ type: 'lcards/fonts/get' })).record.fonts;
    for (const f of FILES) await client.call({ type: 'lcards/fonts/delete', file: f, force: true }).catch(() => {});
});

test.afterAll(async () => {
    await client.call({ type: 'lcards/fonts/save', fonts: before }).catch(() => {});
    for (const f of FILES) await client.call({ type: 'lcards/fonts/delete', file: f, force: true }).catch(() => {});
    client?.close();
});

/** @param {import('@playwright/test').Page} page @param {string} token */
async function openTab(page, token) {
    await page.addInitScript(({ token, hassUrl }) => {
        localStorage.setItem('hassTokens', JSON.stringify({
            access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl,
            clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '',
        }));
    }, { token, hassUrl: HA_URL });
    await page.goto('/lcards-config?tab=fonts');
    const tab = page.locator('lcards-fonts-tab');
    await expect(tab.locator('lcards-form-section').first()).toBeVisible({ timeout: 30_000 });
    return tab;
}

const record = async () => (await client.call({ type: 'lcards/fonts/get' })).record.fonts;

test('fonts tab: add a file, Add Tungsten, Add a font; the page uses them', async ({ page }) => {
    const tab = await openTab(page, TOKEN);

    // add a file through "Add font files"
    const chooser = page.waitForEvent('filechooser');
    await tab.locator('ha-button', { hasText: 'Add font files' }).click();
    await (await chooser).setFiles([{ name: FILES[0], mimeType: 'font/ttf', buffer: MICHROMA }]);
    await expect(tab.locator('.upload.done', { hasText: `${FILES[0]} added (Michroma Regular)` })).toBeVisible({ timeout: 15_000 });
    await expect(tab.locator('.file-row', { hasText: FILES[0] })).toContainText('Not used');

    // Add Tungsten: Medium and Bold, HA-LCARS's weights, its other name and size
    const tungstenChooser = page.waitForEvent('filechooser');
    await tab.locator('ha-button', { hasText: 'Add Tungsten' }).click();
    await (await tungstenChooser).setFiles([
        { name: FILES[1], mimeType: 'font/ttf', buffer: ANTONIO },
        { name: FILES[2], mimeType: 'font/ttf', buffer: ANTONIO },
    ]);
    await expect.poll(async () => (await record()).lcards_tungsten, { timeout: 15_000 }).toMatchObject({
        aliases: ['Tungsten'],
        faces: [{ file: FILES[1], weight: 400, style: 'normal' }, { file: FILES[2], weight: 700, style: 'normal' }],
        metrics: { size_adjust: 120, ascent: 96, descent: 12.5 },
    });
    await expect(tab.locator('.status-row', { hasText: 'Tungsten (yours)' })).toBeVisible({ timeout: 15_000 });
    // the page (any page) now has a family named Tungsten
    await expect.poll(() => page.evaluate(async () => { await document.fonts.load('20px Tungsten'); return document.fonts.check('20px Tungsten'); }), { timeout: 15_000 }).toBe(true);

    // Add a font: from the unused file, under a key made from the name
    await tab.locator('ha-button', { hasText: 'Add a font' }).click();
    const dialog = page.locator('ha-dialog', { hasText: 'Add a font' });
    await expect(dialog).toBeAttached();
    await expect(dialog.locator('ha-input')).toBeAttached();
    // ha-dialog draws in the top layer: set the field and press its Add button directly
    await dialog.evaluate((d) => {
        /** @type {any} */ (d.querySelector('ha-input')).value = 'LCARdS Okuda';
        /** @type {HTMLElement} */ ([...d.querySelectorAll('ha-button')].find((b) => b.textContent.trim() === 'Add')).click();
    });
    await expect.poll(async () => (await record()).lcards_user_lcards_okuda, { timeout: 15_000 }).toMatchObject({
        name: 'LCARdS Okuda', faces: [{ file: FILES[0], weight: 400, style: 'normal' }],
    });
    const mine = tab.locator('lcards-form-section[data-key="lcards_user_lcards_okuda"]');
    await expect(mine).toBeVisible();
    await expect(tab.locator('.file-row', { hasText: FILES[0] })).toContainText('LCARdS Okuda');
    // the pickers' list knows it
    await expect.poll(() => page.evaluate(() => window.lcards.core.assetManager.listFonts().find((f) => f.key === 'lcards_user_lcards_okuda')?.displayName), { timeout: 15_000 }).toBe('LCARdS Okuda');
});

/**
 * Size and spacing in the tab change the preview (the user, 2026-12-03: they didn't).
 * Two causes, both covered: the stylesheet left the metrics out for a bring-your-own
 * key using a file named after it, and a fixed line height hid ascent/descent/line gap.
 */
test('fonts tab: size and spacing change the preview, for a font set up either way', async ({ page }) => {
    const NAMED = 'lcards_jeffries.ttf';
    await client.call({ type: 'lcards/fonts/delete', file: NAMED, force: true }).catch(() => {});
    const form = new FormData();
    form.append('file', new Blob([MICHROMA]), NAMED);
    expect((await fetch(`${HA_URL}/api/lcards/fonts/upload`, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}` }, body: form })).status).toBe(200);
    try {
        await client.call({ type: 'lcards/fonts/save', fonts: { ...before, lcards_jeffries: { aliases: [], faces: [] } } });
        const tab = await openTab(page, TOKEN);
        const section = tab.locator('lcards-form-section[data-key="lcards_jeffries"]');
        await section.evaluate((el) => { /** @type {any} */ (el).expanded = true; });
        const span = section.locator('.preview-line:not(.antonio) span');
        await expect(span).toBeVisible();
        // the text's width over all its lines (it wraps at the larger size), and its height
        const box = async () => span.evaluate((el) => ({
            w: [...el.getClientRects()].reduce((sum, r) => sum + r.width, 0),
            h: el.getBoundingClientRect().height / el.getClientRects().length,
        }));
        await expect.poll(async () => (await box()).w, { timeout: 15_000 }).toBeGreaterThan(0);
        const start = await box();
        /** @param {string} label @param {number} value */
        // the field the user types in (an ha-selector number field) reports its value
        const setMetric = (label, value) => section.evaluate((el, [l, v]) => {
            const sel = [...el.querySelectorAll('.metrics ha-selector')].find((s) => /** @type {any} */ (s).label === l);
            sel.dispatchEvent(new CustomEvent('value-changed', { detail: { value: v } }));
        }, [label, value]);
        await setMetric('Size', 150);
        await expect.poll(async () => Math.round((await box()).w / start.w * 100), { timeout: 15_000 }).toBe(150);
        const sized = await box();
        await setMetric('Line gap', 60);
        await expect.poll(async () => (await box()).h > sized.h * 1.2, { timeout: 15_000 }).toBe(true);
        expect((await record()).lcards_jeffries.metrics).toEqual({ size_adjust: 150, line_gap: 60 });
    } finally {
        await client.call({ type: 'lcards/fonts/delete', file: NAMED, force: true }).catch(() => {});
    }
});

test('fonts tab: a non-admin sees it read-only', async ({ browser }) => {
    await withNonAdminUser(client, async (user) => {
        const page = await (await browser.newContext({ baseURL: HA_URL })).newPage();
        const tab = await openTab(page, user._token);
        await expect(tab.locator('lcards-message[message="Only an administrator can change fonts."]')).toBeAttached();
        await expect(tab.locator('ha-button', { hasText: 'Add font files' })).toHaveCount(0);
        await expect(tab.locator('ha-button', { hasText: 'Add Tungsten' })).toHaveCount(0);
        await expect(tab.locator('ha-button', { hasText: 'Delete' })).toHaveCount(0);
        // everyone sees the fonts LCARdS ships, with their keys, and the bring-your-own list
        await expect(tab.locator('.included-row')).toHaveCount(14);
        await expect(tab.locator('.included-row').first()).toContainText('Antonio (default)');
        await expect(tab.locator('lcards-form-section[header="Bring your own fonts"]')).toBeAttached();
        await page.context().close();
    });
});
