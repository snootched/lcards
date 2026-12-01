/**
 * Antonio, the default font, comes from LCARdS itself (/lcards/fonts/), never
 * from Google Fonts: dashboards without internet keep it (2026-11-30).
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

test('Antonio loads from the bundle and nothing asks Google Fonts', async ({ page }) => {
    const external = [];
    page.on('request', (r) => { if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) external.push(r.url()); });
    await mountCase(page, 'button-lozenge');
    await expect.poll(() => page.evaluate(async () => {
        await document.fonts.load('24px Antonio');
        return document.fonts.check('24px Antonio');
    }), { timeout: 10_000 }).toBe(true);
    const sources = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name).filter((n) => /antonio/i.test(n)));
    expect(sources.some((n) => n.includes('/lcards/fonts/antonio-variablefont_wght-webfont.woff2'))).toBe(true);
    expect(external).toEqual([]);
    await expectNoErrors(page);
});
