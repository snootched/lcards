/**
 * The Borg page's live demos assimilate the page. While it lasts a "Restore the page"
 * button shows over the scene in the site's own font (the Borg font has replaced the
 * cards' LCARS font, so their RESTORE label is unreadable), and Esc does the same
 * (doc/.vitepress/theme/BorgRestore.vue, the manager's `lcards-borg-changed` event).
 */
import { test, expect } from './support.js';

const assimilated = (/** @type {import('@playwright/test').Page} */ page) =>
    page.evaluate(() => !!(/** @type {any} */ (window)).lcards?.core?.borgAssimilationManager?.isAssimilated);

test('a Borg demo button shows a way back; the button and Esc restore the page', async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1300, height: 900 });
    await page.goto('/core/borg');
    const restore = page.locator('.borg-restore button');
    await expect(restore).toHaveCount(0);
    const assimilate = page.locator('lcards-button').filter({ hasText: 'ASSIMILATE' }).first();
    await assimilate.scrollIntoViewIfNeeded();
    await assimilate.click();
    await expect(restore).toBeVisible({ timeout: 10_000 });
    expect(await assimilated(page)).toBe(true);
    // the site's font, not the Borg one
    expect(await restore.evaluate((b) => getComputedStyle(b).fontFamily)).not.toContain('lcards_borg');
    await restore.click();
    await expect(page.locator('.borg-restore')).toHaveCount(0, { timeout: 10_000 });
    expect(await assimilated(page)).toBe(false);

    await assimilate.click();
    await expect(restore).toBeVisible({ timeout: 10_000 });
    await page.keyboard.press('Escape');
    await expect(page.locator('.borg-restore')).toHaveCount(0, { timeout: 10_000 });
    expect(await assimilated(page)).toBe(false);
});
