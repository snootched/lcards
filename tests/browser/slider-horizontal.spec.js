/**
 * The horizontal slider on Pointer Events (touch plan phase 3). It was a native range
 * input; now it has the vertical slider's path: a role="slider" overlay with the
 * keyboard, a drag that keeps the pointer, and touch-action: pan-y, so a vertical
 * swipe over the track scrolls the page and sets nothing.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const overlay = (card) => card.locator('.horizontal-slider-overlay');
// an input_number (a light would follow the drag: control.live_update)
const calls = (page) => page.evaluate(() => window.__hass.serviceCalls.map((c) => c.data));
const now = (card) => overlay(card).evaluate((el) => Number(el.getAttribute('aria-valuenow')));
const dragging = (card) => card.evaluate((el) => /** @type {any} */ (el)._isDragging);

test('a slider role with its range; the keyboard steps the value and a burst commits once', async ({ page }) => {
    const card = await mountCase(page, 'slider-live-number', { width: '400', height: '80' });
    await expect(overlay(card)).toHaveAttribute('role', 'slider');
    await expect(overlay(card)).toHaveAttribute('aria-orientation', 'horizontal');
    await expect(overlay(card)).toHaveAttribute('tabindex', '0');
    const start = await now(card);
    await overlay(card).focus();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => now(card)).toBe(start - 3);   // demo_level starts at 40, step 1
    await expect.poll(() => calls(page)).toHaveLength(1);
    await expectNoErrors(page);
});

test('a mouse drag follows the pointer off the track and sets the entity once, on release', async ({ page }) => {
    const card = await mountCase(page, 'slider-live-number', { width: '400', height: '80' });
    const box = await overlay(card).boundingBox();
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width * 0.2, y);
    await page.mouse.down();
    const low = await now(card);
    // off the track downwards: the overlay keeps the pointer (capture)
    await page.mouse.move(box.x + box.width * 0.5, y + 150, { steps: 5 });
    await page.mouse.move(box.x + box.width * 0.8, y + 150, { steps: 5 });
    const high = await now(card);
    expect(high).toBeGreaterThan(low);
    expect(await calls(page)).toEqual([]);
    await page.mouse.up();
    await expect.poll(() => calls(page)).toHaveLength(1);
    expect(await dragging(card)).toBe(false);
    await expectNoErrors(page);
});

test('invert_fill: the left end is the top of the range', async ({ page }) => {
    const card = await mountCase(page, 'slider-live-number', { width: '400', height: '80' });
    await page.evaluate(() => window.__reconfigure({
        type: 'custom:lcards-slider', entity: 'input_number.demo_level', preset: 'pills-left-border',
        style: { track: { invert_fill: true } },
    }));
    await page.waitForTimeout(400);
    const box = await overlay(card).boundingBox();
    await page.mouse.click(box.x + 2, box.y + box.height / 2);
    await expect.poll(() => now(card)).toBeGreaterThan(95);
    await expectNoErrors(page);
});

test('a cancelled press (the browser took it as a scroll) puts the value back and sets nothing', async ({ page }) => {
    const card = await mountCase(page, 'slider-live-number', { width: '400', height: '80' });
    const box = await overlay(card).boundingBox();
    const start = await now(card);
    await page.mouse.move(box.x + box.width * 0.1, box.y + box.height / 2);
    await page.mouse.down();
    expect(await now(card)).not.toBe(start);
    await overlay(card).evaluate((el) => el.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, bubbles: true })));
    expect(await dragging(card)).toBe(false);
    await expect.poll(() => now(card)).toBe(start);
    await page.mouse.up();
    await page.waitForTimeout(300);
    expect(await calls(page)).toEqual([]);
    await expectNoErrors(page);
});

test.describe('touchscreen', () => {
    test.use({ hasTouch: true, isMobile: true });

    /** A page taller than the screen, the slider near its top. */
    const tallPage = (page) => page.evaluate(() => {
        document.body.style.minHeight = '3000px';
        window.scrollTo(0, 0);
    });

    test('a finger drags along the track', async ({ page, context }) => {
        const card = await mountCase(page, 'slider-live-number', { width: '400', height: '80' });
        const box = await overlay(card).boundingBox();
        const y = Math.round(box.y + box.height / 2);
        const cdp = await context.newCDPSession(page);
        const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: Math.round(x), y }] });
        await touch('touchStart', box.x + box.width * 0.2);
        for (let i = 1; i <= 8; i++) await touch('touchMove', box.x + box.width * (0.2 + 0.07 * i));
        const high = await now(card);
        await touch('touchEnd');
        await expect.poll(() => calls(page)).toHaveLength(1);
        expect(high).toBeGreaterThan(60);
        await expectNoErrors(page);
    });

    test('a vertical swipe over the track scrolls the page and sets nothing', async ({ page, context }) => {
        const card = await mountCase(page, 'slider-live-number', { width: '400', height: '80' });
        await tallPage(page);
        const start = await now(card);
        const box = await overlay(card).boundingBox();
        const x = Math.round(box.x + box.width * 0.1);
        const cdp = await context.newCDPSession(page);
        const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: Math.round(y) }] });
        const y0 = box.y + box.height / 2;
        await touch('touchStart', y0);
        for (let i = 1; i <= 10; i++) await touch('touchMove', y0 - 30 * i);
        await touch('touchEnd');
        await page.waitForTimeout(400);
        expect(await page.evaluate(() => window.scrollY), 'the page scrolled').toBeGreaterThan(50);
        expect(await now(card), 'the value is back').toBe(start);
        expect(await calls(page)).toEqual([]);
        await expectNoErrors(page);
    });
});
