/**
 * Slider sounds (2026-12-11): a tap that jumps the value plays the grab sound on
 * press and nothing on release (it played grab and release: two beeps for one tap);
 * a real drag plays grab, the value changes and release.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

/** Record the sounds the card asks for. */
const spySounds = (card) => card.evaluate((el) => {
    const c = /** @type {any} */ (el);
    c.__sounds = [];
    if (c.__spied) return;
    c.__spied = true;
    const play = c._playSound.bind(c);
    c._playSound = (/** @type {string} */ e) => { c.__sounds.push(e); return play(e); };
});
const sounds = (card) => card.evaluate((el) => /** @type {any} */ (el).__sounds.filter((/** @type {string} */ s) => s !== 'slider_change'));

/** A tap at 30 % along the target, then a drag from 50 % to 20 %. */
async function tapThenDrag(page, card, target, vertical) {
    const box = await target.boundingBox();
    const at = (f) => vertical ? [box.x + box.width / 2, box.y + box.height * f] : [box.x + box.width * f, box.y + box.height / 2];
    await spySounds(card);
    await page.mouse.click(...at(0.3));
    await page.waitForTimeout(100);
    expect(await sounds(card)).toEqual(['slider_drag_start']);
    await spySounds(card);
    await page.mouse.move(...at(0.5));
    await page.mouse.down();
    await page.mouse.move(...at(0.2), { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(100);
    expect(await sounds(card)).toEqual(['slider_drag_start', 'slider_drag_end']);
}

test('vertical slider: a tap plays the grab sound only; a drag plays grab and release', async ({ page }) => {
    const card = await mountCase(page, 'slider-picard-column', { width: '160', height: '400' });
    await tapThenDrag(page, card, card.locator('.vertical-slider-overlay'), true);
    await expectNoErrors(page);
});

test('horizontal slider: a tap plays the grab sound only; a drag plays grab and release', async ({ page }) => {
    const card = await mountCase(page, 'slider-pills', { width: '400', height: '80' });
    await tapThenDrag(page, card, card.locator('.horizontal-slider-overlay'), false);
    await expectNoErrors(page);
});

test('ring slider: a tap plays the grab sound only; a drag plays grab and release', async ({ page }) => {
    const card = await mountCase(page, 'slider-ring', { width: '300', height: '300' });
    // a point on the ring's band at a fraction of its sweep, in page pixels
    const geo = await card.evaluate((el) => {
        const l = /** @type {any} */ (el)._ringLayout;
        const rect = el.shadowRoot.querySelector('.ring-overlay').getBoundingClientRect();
        const k = rect.width / l.box.width;
        return { x: rect.left + (l.cx - l.box.x) * k, y: rect.top + (l.cy - l.box.y) * k, r: l.rMid * k, start: l.start, sweep: l.sweep };
    });
    const on = (f) => { const a = (geo.start + geo.sweep * f) * Math.PI / 180; return [geo.x + geo.r * Math.sin(a), geo.y - geo.r * Math.cos(a)]; };
    await spySounds(card);
    await page.mouse.click(...on(0.3));
    await page.waitForTimeout(100);
    expect(await sounds(card)).toEqual(['slider_drag_start']);
    await spySounds(card);
    await page.mouse.move(...on(0.5));
    await page.mouse.down();
    for (const f of [0.55, 0.6, 0.65, 0.7]) await page.mouse.move(...on(f));
    await page.mouse.up();
    await page.waitForTimeout(100);
    expect(await sounds(card)).toEqual(['slider_drag_start', 'slider_drag_end']);
    await expectNoErrors(page);
});
