/**
 * The timeline preset: a slider whose value is hours from now, written to a console key.
 * Its scale reads as days with NOW at zero, and control.detent pulls a release near NOW onto it.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const key = (page) => page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.get('time_test', 'time.offset_h'));
const labels = (page) => page.evaluate(() => [.../** @type {any} */ (window).__card.renderRoot.querySelectorAll('svg text')].map((t) => t.textContent.trim()).filter(Boolean));

test('the scale reads as days: NOW at zero, a weekday and day at each tick', async ({ page }) => {
    await mountCase(page, 'slider-timeline', { width: '900', height: '70' });
    await expect.poll(async () => (await labels(page)).includes('NOW'), { timeout: 10_000 }).toBe(true);
    const seen = await labels(page);
    // three days back to a week ahead, a label a day (the first tick has none)
    const days = seen.filter((t) => /^(SUN|MON|TUE|WED|THU|FRI|SAT) \d{1,2}$/.test(t));
    expect(days.length).toBeGreaterThanOrEqual(8);
    // the day after NOW is tomorrow
    const tomorrow = new Date(Date.now() + 24 * 3600e3);
    expect(seen[seen.indexOf('NOW') + 1]).toBe(`${['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][tomorrow.getDay()]} ${tomorrow.getDate()}`);
    // no unit on a scale of days
    expect(seen.some((t) => /\d\s*(h|hours?)$/i.test(t))).toBe(false);
    await expectNoErrors(page);
});

test('a release near NOW lands on NOW; further away it stays where it was let go', async ({ page }) => {
    await mountCase(page, 'slider-timeline', { width: '900', height: '70' });
    await expect.poll(async () => (await labels(page)).includes('NOW'), { timeout: 10_000 }).toBe(true);
    const release = (value) => page.evaluate((v) => /** @type {any} */ (window).__card._setEntityValue(v), value);
    await release(30);
    await expect.poll(() => key(page)).toBe(30);
    await release(2);
    await expect.poll(() => key(page)).toBe(0);
    expect(await page.evaluate(() => /** @type {any} */ (window).__card._sliderValue)).toBe(0);
    await release(-2);
    await expect.poll(() => key(page)).toBe(0);
    await release(-3);
    await expect.poll(() => key(page)).toBe(-3);
    // a real drag ends on the detent too: press on the track near NOW and let go
    const box = await page.locator('#mount > *').boundingBox();
    const xOf = (hours) => box.x + ((hours + 72) / 240) * box.width;
    await page.mouse.move(xOf(40), box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(xOf(10), box.y + box.height / 2, { steps: 5 });
    await page.mouse.move(xOf(1), box.y + box.height / 2, { steps: 5 });
    await page.mouse.up();
    await expect.poll(() => key(page), { timeout: 5000 }).toBe(0);
    await expectNoErrors(page);
});
