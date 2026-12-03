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

/**
 * The WOFF2/WOFF must be the official TTF re-wrapped, not a "webfont" conversion:
 * the old files (until 2026-12-02) had rewritten vertical metrics (ascent 0.8 em
 * instead of 1.155 em) and only one weight, which lifted every Antonio text with
 * line-height 1 and clipped its tops (HA-LCARS sidebar, badges, header title).
 */
test('the bundled Antonio keeps the official metrics and its weight axis', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    const m = await page.evaluate(async () => {
        await document.fonts.load('100px Antonio');
        await document.fonts.load('700 100px Antonio');
        const c = document.createElement('canvas').getContext('2d');
        c.font = '100px Antonio';
        const thin = c.measureText('MMMMMMMMMM');
        c.font = '700 100px Antonio';
        const bold = c.measureText('MMMMMMMMMM');
        return { ascent: thin.fontBoundingBoxAscent, descent: thin.fontBoundingBoxDescent, thin: thin.width, bold: bold.width };
    });
    // Official Antonio: ascent 2365 and descent 285 of 2048 units per em (115.5
    // and 13.9 px at 100px; canvas rounds); the old file gave 80 and 20.
    expect(m.ascent).toBeGreaterThanOrEqual(115);
    expect(m.ascent).toBeLessThanOrEqual(116);
    expect(m.descent).toBeGreaterThanOrEqual(13);
    expect(m.descent).toBeLessThanOrEqual(15);
    // A variable font: bold is wider than regular, not the same single weight.
    expect(m.bold).toBeGreaterThan(m.thin * 1.05);
});
