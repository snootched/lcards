/**
 * A slider on a console key (control.key) in place of an entity: it shows the key's value
 * (control.default until it has one), writes it while dragged and on the keyboard, follows
 * a change from elsewhere, and goes back to its default after control.reset_after. The
 * harness has no integration, so the console lives in memory.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const overlay = (card) => card.locator('.horizontal-slider-overlay');
const now = (card) => overlay(card).evaluate((el) => Number(el.getAttribute('aria-valuenow')));
const key = (page) => page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.get('bridge', 'time.offset'));
const write = (page, value) => page.evaluate((v) => /** @type {any} */ (window).lcards.core.consoleStateService.set('bridge', { 'time.offset': v }), value);
const calls = (page) => page.evaluate(() => window.__hass.serviceCalls.length);

test('it shows the default, the keyboard writes the key, and no Home Assistant action is called', async ({ page }) => {
    const card = await mountCase(page, 'slider-console', { width: '400', height: '80' });
    await expect(overlay(card)).toHaveAttribute('role', 'slider');
    await expect(overlay(card)).toHaveAttribute('aria-valuemin', '-20');
    await expect(overlay(card)).toHaveAttribute('aria-valuemax', '20');
    await expect.poll(() => now(card)).toBe(0);
    expect(await key(page)).toBeUndefined();
    await overlay(card).focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => now(card)).toBe(3);
    await expect.poll(() => key(page)).toBe(3);
    expect(await calls(page)).toBe(0);
    await expectNoErrors(page);
});

test('a drag writes the key as it moves, and a change from elsewhere moves the handle', async ({ page }) => {
    const card = await mountCase(page, 'slider-console', { width: '400', height: '80' });
    const box = await overlay(card).boundingBox();
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width * 0.5, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.75, y, { steps: 6 });
    // still held: the key already follows the handle (the globe moves while the timeline is dragged)
    await expect.poll(() => key(page)).toBe(10);
    // a change from elsewhere does not pull the handle out of the hand
    await write(page, -15);
    await page.waitForTimeout(100);
    expect(await now(card)).toBe(10);
    await page.mouse.move(box.x + box.width * 0.9, y, { steps: 4 });
    await page.mouse.up();
    await expect.poll(() => key(page)).toBe(16);
    await expect.poll(() => now(card)).toBe(16);

    // let go: now it follows
    await write(page, -15);
    await expect.poll(() => now(card)).toBe(-15);
    // out of range values are held inside the range; the key removed is the default again
    await write(page, 99);
    await expect.poll(() => now(card)).toBe(20);
    await write(page, null);
    await expect.poll(() => now(card)).toBe(0);
    expect(await calls(page)).toBe(0);
    await expectNoErrors(page);
});

test('reset_after returns the key to its default once the slider has been left alone', async ({ page }) => {
    const card = await mountCase(page, 'slider-console', { width: '400', height: '80' });
    await page.evaluate(() => window.__reconfigure({
        type: 'custom:lcards-slider', console: 'bridge', preset: 'pills-basic',
        control: { key: 'time.offset', min: -20, max: 20, step: 1, default: 0, reset_after: 1 },
    }));
    await overlay(card).focus();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => key(page)).toBe(-2);
    await expect.poll(() => key(page), { timeout: 4000 }).toBe(0);
    await expect.poll(() => now(card)).toBe(0);
    await expectNoErrors(page);
});

test('reset_after counts from any change of the key (a button, play), and never returns a key while it plays', async ({ page }) => {
    const card = await mountCase(page, 'slider-console', { width: '400', height: '80' });
    await page.evaluate(() => window.__reconfigure({
        type: 'custom:lcards-slider', console: 'bridge', preset: 'pills-basic',
        control: { key: 'time.offset', min: -20, max: 20, step: 1, default: 0, reset_after: 1 },
    }));
    const service = (fn) => page.evaluate(`(${fn})(window.lcards.core.consoleStateService)`);
    // written by something else (a button's set-state): the slider was never touched, the key still returns
    await service((s) => s.set('bridge', { 'time.offset': 7 }));
    await expect.poll(() => key(page)).toBe(7);
    await expect.poll(() => key(page), { timeout: 4000 }).toBe(0);
    // played for longer than reset_after: it is not returned on the way, and the play is not stopped
    await service((s) => s.play('bridge', 'time.offset', { step: 1, interval: 250, min: -20, max: 10, start: 0 }, true));
    await page.waitForTimeout(1900);
    expect(await service((s) => s.isPlaying('bridge', 'time.offset'))).toBe(true);
    expect(await key(page)).toBeGreaterThanOrEqual(6);
    // play ends at the end of its range and leaves the key there; after reset_after it returns
    await expect.poll(() => service((s) => s.isPlaying('bridge', 'time.offset')), { timeout: 4000 }).toBe(false);
    expect(await key(page)).toBe(10);
    await expect.poll(() => key(page), { timeout: 4000 }).toBe(0);
    await expect.poll(() => now(card)).toBe(0);
    await expectNoErrors(page);
});

test('reset_after still returns the key when its slider has left the page (another view was opened)', async ({ page }) => {
    const card = await mountCase(page, 'slider-console', { width: '400', height: '80' });
    await page.evaluate(() => window.__reconfigure({
        type: 'custom:lcards-slider', console: 'bridge', preset: 'pills-basic',
        control: { key: 'time.offset', min: -20, max: 20, step: 1, default: 0, reset_after: 2 },
    }));
    await overlay(card).focus();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => key(page)).toBe(-2);
    // the view is left while the timeline is in the past: the slider is gone, the key must not stay there
    await page.evaluate(() => { const el = document.querySelector('#mount > *'); /** @type {any} */ (window).__gone = el; el?.remove(); });
    await page.waitForTimeout(500);
    expect(await key(page)).toBe(-2);
    await expect.poll(() => key(page), { timeout: 5000 }).toBe(0);
    // back on the view and moved again: its own timer takes over, one return, not two
    await page.evaluate(() => document.querySelector('#mount')?.append(/** @type {any} */ (window).__gone));
    await overlay(card).focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => key(page)).toBe(1);
    await expect.poll(() => key(page), { timeout: 5000 }).toBe(0);
    await expectNoErrors(page);
});

test('a key and an entity together, or a key with no console, is a config error', async ({ page }) => {
    await mountCase(page, 'slider-console', { width: '400', height: '80' });
    const thrown = (config) => page.evaluate((c) => {
        const el = /** @type {any} */ (document.createElement('lcards-slider'));
        try { el.setConfig(c); return null; } catch (e) { return String(/** @type {any} */ (e).message); }
    }, config);
    expect(await thrown({ type: 'custom:lcards-slider', console: 'bridge', entity: 'input_number.demo_level', control: { key: 'time.offset' } })).toMatch(/cannot be used together/);
    expect(await thrown({ type: 'custom:lcards-slider', control: { key: 'time.offset' } })).toMatch(/needs console/);
    expect(await thrown({ type: 'custom:lcards-slider', console: 'bridge', control: { key: 'time.offset', min: 0, max: 10 } })).toBeNull();
});
