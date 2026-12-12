/**
 * The vertical slider's drag on Pointer Events (2026-12-11 review). It was a mouse
 * path and a touch path with listeners on window: no cancel handling (a touch the
 * system took left the drag open), no keyboard and no ARIA. Now one path, as the ring.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const overlay = (card) => card.locator('.vertical-slider-overlay');
const setCalls = (page) => page.evaluate(() => window.__hass.serviceCalls
    .filter((c) => c.domain === 'input_number').map((c) => Number(c.data.value)));
const now = (card) => overlay(card).evaluate((el) => Number(el.getAttribute('aria-valuenow')));
const dragging = (card) => card.evaluate((el) => /** @type {any} */ (el)._isDragging);

test('a mouse drag follows the pointer and sets the entity once, on release', async ({ page }) => {
    const card = await mountCase(page, 'slider-picard-column', { width: '160', height: '400' });
    const box = await overlay(card).boundingBox();
    const x = box.x + box.width / 2;
    await page.mouse.move(x, box.y + box.height * 0.9);
    await page.mouse.down();
    const low = await now(card);
    // off the track sideways: the overlay keeps the pointer (capture)
    await page.mouse.move(x + 120, box.y + box.height * 0.5, { steps: 5 });
    await page.mouse.move(x + 120, box.y + box.height * 0.1, { steps: 5 });
    const high = await now(card);
    expect(high).toBeGreaterThan(low);
    expect(await setCalls(page)).toEqual([]);
    await page.mouse.up();
    await expect.poll(() => setCalls(page)).toEqual([high]);
    expect(await dragging(card)).toBe(false);
    await expectNoErrors(page);
});

test('a cancelled pointer ends the drag', async ({ page }) => {
    const card = await mountCase(page, 'slider-picard-column', { width: '160', height: '400' });
    const box = await overlay(card).boundingBox();
    const x = box.x + box.width / 2;
    await page.mouse.move(x, box.y + box.height * 0.8);
    await page.mouse.down();
    expect(await dragging(card)).toBe(true);
    await overlay(card).evaluate((el) => el.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, bubbles: true })));
    expect(await dragging(card)).toBe(false);
    const after = await now(card);
    await page.mouse.move(x, box.y + box.height * 0.2);
    expect(await now(card)).toBe(after);
    await page.mouse.up();
    await expectNoErrors(page);
});

test('keyboard: arrows step the value and a burst commits once', async ({ page }) => {
    const card = await mountCase(page, 'slider-picard-column', { width: '160', height: '400' });
    await expect(overlay(card)).toHaveAttribute('role', 'slider');
    await expect(overlay(card)).toHaveAttribute('aria-orientation', 'vertical');
    const start = await now(card);
    await overlay(card).focus();
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await expect.poll(() => now(card)).toBeGreaterThan(start);
    const value = await now(card);
    await expect.poll(() => setCalls(page)).toEqual([value]);
    await expectNoErrors(page);
});

// With control.invert_value the slider works in a flipped space; aria-valuemin and
// -max are the range's ends, not flipped (they were min 100, max 0).
test('aria-valuemin/max stay in order with control.invert_value', async ({ page }) => {
    const card = await mountCase(page, 'slider-invert-blind', { width: '200', height: '400' });
    const range = await overlay(card).evaluate((el) => [Number(el.getAttribute('aria-valuemin')), Number(el.getAttribute('aria-valuemax'))]);
    expect(range[0]).toBeLessThan(range[1]);
    const value = await now(card);
    expect(value).toBeGreaterThanOrEqual(range[0]);
    expect(value).toBeLessThanOrEqual(range[1]);
    await expectNoErrors(page);
});

test.describe('touchscreen', () => {
    test.use({ hasTouch: true, isMobile: true });
    test('a finger drags the slider', async ({ page, context }) => {
        const card = await mountCase(page, 'slider-picard-column', { width: '160', height: '400' });
        const box = await overlay(card).boundingBox();
        const x = Math.round(box.x + box.width / 2);
        const cdp = await context.newCDPSession(page);
        const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: Math.round(y) }] });
        await touch('touchStart', box.y + box.height * 0.9);
        const low = await now(card);
        for (let i = 1; i <= 8; i++) await touch('touchMove', box.y + box.height * (0.9 - 0.1 * i));
        await page.waitForTimeout(100);   // the render that writes aria-valuenow
        const high = await now(card);
        expect(high).toBeGreaterThan(low);
        await touch('touchEnd');
        await expect.poll(() => setCalls(page)).toEqual([high]);
        expect(await dragging(card)).toBe(false);
        await expectNoErrors(page);
    });
});
