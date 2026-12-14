/**
 * control.drag (touch plan phase 3): how a press on the track works. jump (the
 * default) sets the value where the track is pressed; handle drags only from the
 * handle, and the rest of the track lets the page scroll (vertical sliders too);
 * relative moves the value by the distance dragged, and a tap does nothing.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const overlay = (card) => card.locator('.slider-input-overlay');
const calls = (page) => page.evaluate(() => window.__hass.serviceCalls.map((c) => Number(c.data.value)));
const now = (card) => overlay(card).evaluate((el) => Number(el.getAttribute('aria-valuenow')));

/**
 * Waits until the page has held still for 300 ms (a touch swipe leaves a fling that
 * runs on, longer on a slow machine) and returns scrollY.
 * @param {import('@playwright/test').Page} page
 */
async function settleScroll(page) {
    return page.evaluate(() => new Promise((resolve) => {
        let last = window.scrollY, still = performance.now();
        const tick = () => {
            const y = window.scrollY, t = performance.now();
            if (y !== last) { last = y; still = t; }
            if (t - still >= 300) resolve(y); else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    }));
}

/** A number slider (demo_level starts at 40, 0-100, step 1), horizontal or vertical. */
async function mount(page, drag, vertical = false) {
    const card = await mountCase(page, 'slider-live-number', vertical ? { width: '160', height: '400' } : { width: '400', height: '80' });
    await page.evaluate(([d, v]) => window.__reconfigure({
        type: 'custom:lcards-slider', entity: 'input_number.demo_level',
        preset: v ? 'gauge-left-border' : 'pills-left-border',
        ...(v ? { style: { track: { orientation: 'vertical' } } } : {}),
        ...(d ? { control: { drag: d } } : {}),
    }), [drag, vertical]);
    await page.waitForTimeout(400);
    return card;
}

test('jump (the default): a tap sets the value where the track is pressed', async ({ page }) => {
    const card = await mount(page, null);
    await expect(overlay(card)).toHaveAttribute('data-drag', 'jump');
    const box = await overlay(card).boundingBox();
    await page.mouse.click(box.x + box.width * 0.9, box.y + box.height / 2);
    await expect.poll(() => calls(page)).toHaveLength(1);
    expect((await calls(page))[0]).toBeGreaterThan(80);
    await expectNoErrors(page);
});

test('handle: a press off the handle does nothing; the handle drags by the distance moved', async ({ page }) => {
    const card = await mount(page, 'handle');
    const box = await overlay(card).boundingBox();
    const y = box.y + box.height / 2;
    await page.mouse.click(box.x + box.width * 0.9, y);
    await page.waitForTimeout(300);
    expect(await now(card)).toBe(40);
    expect(await calls(page)).toEqual([]);
    // the handle sits at 40 %; grabbed 10 px off its centre, it does not jump
    const handle = await card.locator('.slider-handle-hit').boundingBox();
    expect(Math.abs(handle.x + handle.width / 2 - (box.x + box.width * 0.4))).toBeLessThan(3);
    await page.mouse.move(handle.x + handle.width / 2 + 10, y);
    await page.mouse.down();
    expect(await now(card)).toBe(40);
    await page.mouse.move(handle.x + handle.width / 2 + 10 + box.width * 0.2, y, { steps: 6 });
    expect(await now(card)).toBe(60);
    // the handle followed the value
    const moved = await card.locator('.slider-handle-hit').boundingBox();
    expect(Math.abs(moved.x + moved.width / 2 - (box.x + box.width * 0.6))).toBeLessThan(3);
    await page.mouse.up();
    await expect.poll(() => calls(page)).toEqual([60]);
    await expectNoErrors(page);
});

test('relative: a tap does nothing; a drag moves the value by the distance dragged', async ({ page }) => {
    const card = await mount(page, 'relative');
    const box = await overlay(card).boundingBox();
    const y = box.y + box.height / 2;
    await page.mouse.click(box.x + box.width * 0.9, y);
    await page.waitForTimeout(300);
    expect(await now(card)).toBe(40);
    expect(await calls(page)).toEqual([]);
    // from near the right end, 25 % to the left: 40 down to 15
    await page.mouse.move(box.x + box.width * 0.9, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.65, y, { steps: 8 });
    expect(await now(card)).toBe(15);
    await page.mouse.up();
    await expect.poll(() => calls(page)).toEqual([15]);
    await expectNoErrors(page);
});

test.describe('touchscreen', () => {
    test.use({ hasTouch: true, isMobile: true });

    test('handle on a vertical slider: a swipe off the handle scrolls the page; the handle drags', async ({ page, context }) => {
        const card = await mount(page, 'handle', true);
        await page.evaluate(() => { document.body.style.minHeight = '3000px'; window.scrollTo(0, 0); });
        const box = await overlay(card).boundingBox();
        const x = Math.round(box.x + box.width / 2);
        const cdp = await context.newCDPSession(page);
        const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: Math.round(y) }] });
        // off the handle (it sits at 40 % from the bottom): near the top, swipe up
        const y0 = box.y + box.height * 0.1;
        await touch('touchStart', y0);
        for (let i = 1; i <= 8; i++) await touch('touchMove', y0 - 25 * i);
        await touch('touchEnd');
        // the swipe flings; a scrollTo does not stop a fling, so wait for it to end
        await settleScroll(page);
        expect(await page.evaluate(() => window.scrollY), 'the page scrolled').toBeGreaterThan(50);
        expect(await now(card)).toBe(40);
        expect(await calls(page)).toEqual([]);
        // the handle drags: up by a fifth of the track
        await page.evaluate(() => window.scrollTo(0, 0));
        expect(await settleScroll(page), 'back at the top before the drag').toBe(0);
        const handle = await card.locator('.slider-handle-hit').boundingBox();
        const track = await overlay(card).boundingBox();
        const hy = handle.y + handle.height / 2;
        await touch('touchStart', hy);
        for (let i = 1; i <= 8; i++) await touch('touchMove', hy - track.height * 0.2 * i / 8);
        await touch('touchEnd');
        await expect.poll(() => calls(page)).toEqual([60]);
        expect(await page.evaluate(() => window.scrollY), 'no scroll while dragging the handle').toBe(0);
        await expectNoErrors(page);
    });
});
