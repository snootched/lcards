/**
 * The Weather sources tab's explainers against the dev Home Assistant: one guide above the
 * sub-tabs (how a source becomes a layer or a feed, how the integration fetches it and how a
 * display uses it) and one at the top of each sub-tab, each closed until it is opened.
 *
 * Reads only: nothing is switched and no provider is contacted.
 */
import { test, expect } from '@playwright/test';
import { HA_URL, readToken } from './ha-client.mjs';

const TOKEN = readToken();

test.skip(!TOKEN, 'HA_TOKEN (or .ha-token) not set: skipping real-HA tests');

test('a guide above the sub-tabs and one in each: closed until opened, and the overview\'s links go to their sub-tab', async ({ page }) => {
    await page.addInitScript(({ token, hassUrl }) => {
        localStorage.setItem('hassTokens', JSON.stringify({
            access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl,
            clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '',
        }));
    }, { token: TOKEN, hassUrl: HA_URL });
    await page.goto('/lcards-config?tab=weather&sub=layers');
    const tab = page.locator('lcards-weather-sources-tab');
    const overview = tab.locator('[data-guide="weather-overview"]');
    await expect(overview).toBeVisible({ timeout: 30_000 });
    // closed: its header shows, its picture does not
    await expect(overview).toHaveAttribute('header', 'How weather sources work');
    await expect(overview.locator('.flow')).toBeHidden();
    await expect(tab.locator('[data-guide="weather-layers"]')).toBeVisible();
    // opened: four boxes in order, and what is not here
    await overview.evaluate((el) => { /** @type {any} */ (el).expanded = true; });
    await expect(overview.locator('.flow-box')).toHaveCount(4);
    expect(await overview.locator('.flow-title').allTextContents()).toEqual(['1 · Sources', '2 · Layers and alert feeds', '3 · The integration', '4 · Your displays']);
    await expect(overview).toContainText('A display never contacts a source itself.');
    await expect(overview).toContainText('Not here: lightning, earthquakes and trackers');
    // each box's link opens its sub-tab, whose own guide is at its top
    const guides = { sources: 'weather-sources', areas: 'weather-areas', usage: 'weather-usage', layers: 'weather-layers' };
    for (const [sub, guide] of Object.entries(guides)) {
        const link = overview.locator(`[data-guide-tab="${sub}"]`);
        if (!(await link.count())) continue; // (a sub-tab this installation does not have: no alert feed, or no statistics yet)
        await link.first().click();
        await expect(tab.locator(`.tab-panel[data-panel="${sub}"]`)).toBeVisible();
        await expect(tab.locator(`.tab-panel [data-guide="${guide}"]`)).toBeVisible();
        // (one guide a sub-tab: the other sub-tabs' are not on the page)
        await expect(tab.locator('.tab-panel [data-guide]')).toHaveCount(1);
    }
    // no em dash in what the guides say, and Home Assistant is named in full
    await tab.locator('[data-guide]').evaluateAll((els) => { for (const el of els) /** @type {any} */ (el).expanded = true; });
    const text = (await tab.locator('[data-guide]').allTextContents()).join(' ');
    expect(text).not.toMatch(/\u2014/);
    expect(text).not.toMatch(/\bHA\b/);
});
