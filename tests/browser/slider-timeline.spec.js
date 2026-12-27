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

test('a PLAY button runs the timeline: the key steps, the handle follows, and a touch on the slider stops it', async ({ page }) => {
    await mountCase(page, 'slider-timeline', { width: '900', height: '70' });
    await expect.poll(async () => (await labels(page)).includes('NOW'), { timeout: 10_000 }).toBe(true);
    const playing = () => page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.get('time_test', 'time.offset_h.playing'));
    const button = await page.evaluateHandle(() => /** @type {any} */ (window).__mountExtra({
        type: 'custom:lcards-button', console: 'time_test', preset: 'lozenge',
        text: { name: { content: 'PLAY', show: true } },
        tap_action: { action: 'set-state', key: 'time.offset_h', play: 'toggle', step: 2, interval: 80, min: -72, max: 168, default: 0 },
    }));
    const tap = async () => { const box = await /** @type {any} */ (button).boundingBox(); await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); };
    await tap();
    await expect.poll(playing, { timeout: 5000 }).toBe(true);
    await expect.poll(async () => (await key(page)) >= 6, { timeout: 5000 }).toBe(true);
    // the slider's handle is where the key is
    await expect.poll(async () => page.evaluate(() => /** @type {any} */ (window).__card._sliderValue === /** @type {any} */ (window).lcards.core.consoleStateService.get('time_test', 'time.offset_h'))).toBe(true);
    // a second tap stops it
    await tap();
    await expect.poll(playing, { timeout: 5000 }).toBe(false);
    const stopped = await key(page);
    await page.waitForTimeout(400);
    expect(await key(page)).toBe(stopped);
    // playing again, a press on the slider takes over
    await tap();
    await expect.poll(playing, { timeout: 5000 }).toBe(true);
    const box = await page.locator('#mount > *').first().boundingBox();
    await page.mouse.click(box.x + ((100 + 72) / 240) * box.width, box.y + box.height / 2);
    await expect.poll(playing, { timeout: 5000 }).toBe(false);
    const held = await key(page);
    expect(Math.abs(held - 100)).toBeLessThan(6);
    await page.waitForTimeout(400);
    expect(await key(page)).toBe(held);
    await expectNoErrors(page);
});

test('bands in lanes: each band lies in its own row across the track, and a bound from a console key moves with it', async ({ page }) => {
    const card = await mountCase(page, 'slider-timeline', { width: '600', height: '90' });
    await page.evaluate(() => window.__reconfigure({
        type: 'custom:lcards-slider', console: 'time_test', preset: 'timeline',
        control: { key: 'time.offset_h', min: -72, max: 168, step: 1, default: 0, detent: 0 },
        style: {
            ranges: [
                { min: -72, max: 0, lane: 1, color: 'var(--lcards-blue-medium)' },
                { min: 0, max: 48, lane: 2, color: 'var(--lcards-orange-medium)' },
                { min: '{console:alert.from_h}', max: '{console:alert.to_h}', lane: 3, color: 'var(--lcards-orange-dark)' },
                { min: 100, max: 120, color: 'var(--lcards-gray-medium)' },
            ],
        },
    }));
    const bands = () => card.evaluate((el) => [...el.shadowRoot.querySelectorAll('rect.range-bg')].map((r) => {
        const b = r.getBoundingClientRect();
        const track = r.ownerSVGElement?.getBoundingClientRect() ?? b;
        return { lane: r.getAttribute('data-lane'), x: Math.round(b.x), w: Math.round(b.width), y: Math.round(b.y), h: Math.round(b.height), track: Math.round(track.height) };
    }));
    // the band on keys has no place until the keys have values: three bands
    await expect.poll(async () => (await bands()).length).toBe(3);
    const [observed, forecast, whole] = await bands();
    expect([observed.lane, forecast.lane, whole.lane]).toEqual(['1', '2', null]);
    // three lanes: each a third of the track high, one under the other; the band without a lane fills the track
    expect(Math.abs(observed.h - whole.h / 3)).toBeLessThanOrEqual(2);
    expect(Math.abs(forecast.h - whole.h / 3)).toBeLessThanOrEqual(2);
    expect(forecast.y).toBeGreaterThanOrEqual(observed.y + observed.h);
    expect(whole.y).toBe(observed.y);
    // along the track: observed ends where the forecast starts (now)
    expect(Math.abs(observed.x + observed.w - forecast.x)).toBeLessThanOrEqual(1);
    // the alert's band appears in the third lane once its keys have values, and moves with them
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('time_test', { 'alert.from_h': 6, 'alert.to_h': 30 }));
    await expect.poll(async () => (await bands()).find((b) => b.lane === '3')?.w ?? 0, { timeout: 5000 }).toBeGreaterThan(0);
    const alert = (await bands()).find((b) => b.lane === '3');
    expect(alert.y).toBeGreaterThanOrEqual(forecast.y + forecast.h);
    expect(alert.x).toBeGreaterThan(forecast.x);
    expect(alert.x + alert.w).toBeLessThan(forecast.x + forecast.w);
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('time_test', { 'alert.to_h': 60 }));
    await expect.poll(async () => (await bands()).find((b) => b.lane === '3')?.w ?? 0, { timeout: 5000 }).toBeGreaterThan(alert.w + 10);
    await expectNoErrors(page);
});
