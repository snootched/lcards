/**
 * The Connectivity tab (LCARdS Config > Connectivity) in the dev Home Assistant, used
 * the way a person does: the display style and the Borg scene are picture tiles picked
 * with the mouse or the arrow keys, the settings are in three sub-tabs, and the bar at
 * the bottom holds the preview, Save and a menu of the rarer actions. Nothing is saved:
 * the edits stay in the tab and are discarded with the page.
 */
import { test, expect } from '@playwright/test';
import { HA_URL, readToken } from './ha-client.mjs';

const TOKEN = readToken();

/** @param {import('@playwright/test').Page} page */
async function openTab(page) {
    await page.addInitScript(({ token, hassUrl }) => {
        localStorage.setItem('hassTokens', JSON.stringify({
            access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl,
            clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '',
        }));
    }, { token: TOKEN, hassUrl: HA_URL });
    await page.setViewportSize({ width: 1400, height: 1000 });
    await page.goto('/lcards-config?tab=connectivity');
    const tab = page.locator('lcards-connectivity-tab');
    await expect(tab.locator('.picture-tile').first()).toBeVisible({ timeout: 30_000 });
    return tab;
}

/** @param {import('@playwright/test').Locator} tab @param {string} path */
const edited = (tab, path) => tab.evaluate((t, p) => p.split('.').reduce((n, k) => n?.[k], /** @type {any} */ (t)._editConfig), path);

test('connectivity tab: style and scene tiles, sub-tabs, the bar and its menu', async ({ page }) => {
    const tab = await openTab(page);
    const styles = tab.locator('[role="radiogroup"][aria-label="Display style"] .picture-tile');
    await expect(styles).toHaveCount(3);
    // every tile's picture loads (no icon stands in for one)
    await expect.poll(() => tab.locator('.picture-tile img').evaluateAll((imgs) => imgs.every((i) => /** @type {HTMLImageElement} */ (i).complete && /** @type {HTMLImageElement} */ (i).naturalWidth > 0))).toBe(true);

    // the mouse: the Borg style, then a scene
    await styles.filter({ hasText: 'Resistance is Futile' }).click();
    expect(await edited(tab, 'message.mode')).toBe('borg');
    await expect(styles.filter({ hasText: 'Resistance is Futile' })).toHaveAttribute('aria-checked', 'true');
    const scenes = tab.locator('[role="radiogroup"][aria-label="Scene"] .picture-tile');
    await expect(scenes).toHaveCount(3);
    await scenes.filter({ hasText: 'Queen' }).click();
    expect(await edited(tab, 'message.borgLayers.canvas.preset')).toBe('borg-queen');
    await expect(tab.locator('lcards-form-section[header="Scene settings"]')).toContainText('Drone alcoves');

    // the keyboard: an arrow moves the pick, and focus with it
    await scenes.filter({ hasText: 'Queen' }).focus();
    await page.keyboard.press('ArrowLeft');
    expect(await edited(tab, 'message.borgLayers.canvas.preset')).toBe('borg-assault');
    await expect(tab.locator('lcards-form-section[header="Scene settings"]')).toContainText('How much it takes');

    // the Effects tab in Borg style: the assimilation's look
    await tab.getByRole('tab', { name: 'Effects' }).click();
    await expect(tab.locator('lcards-form-section[header="Palette and font"]')).toBeVisible();
    // the Behaviour tab: no dismiss in Borg style, a line saying why
    await tab.getByRole('tab', { name: 'Behaviour' }).click();
    await expect(tab.locator('lcards-form-section[header="Behaviour"]')).toContainText('Disconnect tolerance');
    await expect(tab.locator('lcards-form-section[header="Behaviour"]')).toContainText('a tap ends the intro');

    // text style: the two message sections, and the Effects tab's layers
    await tab.getByRole('tab', { name: 'Overlay', exact: true }).click();
    await styles.filter({ hasText: 'Simple text' }).click();
    expect(await edited(tab, 'message.mode')).toBe('text');
    await expect(tab.locator('lcards-form-section[header="Connection lost"]')).toBeVisible();
    await tab.getByRole('tab', { name: 'Effects' }).click();
    await expect(tab.locator('lcards-form-section[header="Canvas effect"]')).toBeVisible();

    // the bar: in view without scrolling, says there are edits, holds the menu
    const bar = tab.locator('.action-bar');
    await expect(bar).toBeInViewport();
    await expect(bar).toContainText('Unsaved changes');
    await expect(bar.locator('ha-button', { hasText: 'Save' })).toBeEnabled();
    await bar.getByRole('button', { name: 'More actions' }).click();
    for (const item of ['Push the saved settings to every browser', 'Reload every browser', 'Reset global settings']) {
        await expect(page.getByText(item, { exact: true })).toBeVisible();
    }
    await page.keyboard.press('Escape');
    // Discard puts the stored settings back
    await bar.locator('ha-button', { hasText: 'Discard' }).click();
    await expect(bar).not.toContainText('Unsaved changes');
});

test('connectivity tab: a running test has an End test button over the overlay, in the Borg style too; Esc ends it', async ({ page }) => {
    test.setTimeout(90_000);
    const tab = await openTab(page);
    const escape = page.locator('[data-lcards-test-escape]');
    const assimilated = () => page.evaluate(() => !!(/** @type {any} */ (window)).lcards.core.borgAssimilationManager?.isAssimilated);

    // Borg: the font swap would make the bar unreadable; the button stays in the system font
    await tab.locator('.picture-tile[data-value="borg"]').click();
    await tab.locator('.action-bar ha-button', { hasText: 'Simulate disconnect' }).click();
    await expect(escape).toBeVisible({ timeout: 15_000 });
    await expect.poll(assimilated).toBe(true);
    expect(await escape.locator('button').evaluate((b) => getComputedStyle(b).fontFamily)).not.toContain('lcards_borg');
    // it takes focus, so Esc works however the test was started
    await expect.poll(() => page.evaluate(() => {
        let a = /** @type {any} */ (document.activeElement);
        while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
        return !!a?.closest?.('[data-lcards-test-escape]');
    })).toBe(true);
    await escape.locator('button').click();
    await expect(escape).toHaveCount(0);
    await expect.poll(assimilated, { timeout: 15_000 }).toBe(false);

    // Esc in the Borg style, with the starting button's focus where a mouse leaves it
    await tab.locator('.action-bar ha-button', { hasText: 'Simulate disconnect' }).click();
    await expect(escape).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(500);
    await page.keyboard.press('Escape');
    await expect(escape).toHaveCount(0);
    await expect.poll(assimilated, { timeout: 15_000 }).toBe(false);

    // text: the overlay covers the bar; Esc ends it
    await tab.locator('.picture-tile[data-value="text"]').click();
    await tab.locator('.action-bar ha-button', { hasText: 'Simulate disconnect' }).click();
    await expect(escape).toBeVisible({ timeout: 15_000 });
    await page.keyboard.press('Escape');
    await expect(escape).toHaveCount(0);
    await expect(tab.locator('.action-bar ha-button', { hasText: 'Simulate disconnect' })).toBeEnabled();
});

