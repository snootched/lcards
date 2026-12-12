/**
 * A slider drag without a full render per move (touch plan phase 3): the fill, the
 * needle, the pills, the ring arc, the drag badge and ARIA are patched in place, and
 * the card renders once on release. What the drag paints must equal what a full
 * render paints at the same value.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

/** Count the card's renders from now on. */
const countRenders = (card) => card.evaluate((el) => {
    const c = /** @type {any} */ (el);
    c.__renders = 0;
    if (!c.__countWrapped) {
        const update = c.update.bind(c);
        c.update = (changed) => { c.__renders++; return update(changed); };
        c.__countWrapped = true;
    }
});
/**
 * Pixels that differ between two PNGs, decoded in the page: edge antialiasing (a
 * needle placed by a transform while dragging, by coordinates in a render) moves a
 * few pixels by a fraction.
 */
const differingPixels = (page, a, b) => page.evaluate(async ([a64, b64]) => {
    const load = async (b) => createImageBitmap(await (await fetch(`data:image/png;base64,${b}`)).blob());
    const [ia, ib] = await Promise.all([load(a64), load(b64)]);
    if (ia.width !== ib.width || ia.height !== ib.height) return Infinity;
    const px = (img) => {
        const canvas = new OffscreenCanvas(img.width, img.height);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        return ctx.getImageData(0, 0, img.width, img.height).data;
    };
    const [pa, pb] = [px(ia), px(ib)];
    let n = 0;
    for (let i = 0; i < pa.length; i += 4) {
        if (Math.abs(pa[i] - pb[i]) + Math.abs(pa[i + 1] - pb[i + 1]) + Math.abs(pa[i + 2] - pb[i + 2]) > 30) n++;
    }
    return n;
}, [a.toString('base64'), b.toString('base64')]);
const renders = (card) => card.evaluate((el) => /** @type {any} */ (el).__renders);

const CASES = [
    { name: 'slider-pills', size: { width: '400', height: '80' }, axis: 'x', overlay: '.slider-input-overlay' },
    { name: 'slider-shaped', size: { width: '400', height: '80' }, axis: 'x', overlay: '.slider-input-overlay' },
    { name: 'slider-drag-gauge', size: { width: '400', height: '100' }, axis: 'x', overlay: '.slider-input-overlay' },
    { name: 'slider-picard-column', size: { width: '160', height: '400' }, axis: 'y', overlay: '.vertical-slider-overlay' },
    { name: 'slider-ring', size: { width: '300', height: '300' }, axis: 'ring', overlay: '.ring-overlay' },
    { name: 'slider-invert-blind', size: { width: '160', height: '400' }, axis: 'y', overlay: '.vertical-slider-overlay' },
];

for (const c of CASES) {
    test(`${c.name}: a drag renders at most twice, and paints what a render paints`, async ({ page }) => {
        const card = await mountCase(page, c.name, c.size);
        await page.waitForTimeout(300);
        const box = await card.locator(c.overlay).boundingBox();
        // the ring: from its left edge over the top to the right
        const at = (fx, fy) => [box.x + box.width * fx, box.y + box.height * fy];
        const [from, to] = { x: [at(0.2, 0.5), at(0.7, 0.5)], y: [at(0.5, 0.8), at(0.5, 0.3)], ring: [at(0.1, 0.5), at(0.5, 0.08)] }[c.axis];
        const value = () => card.evaluate((el) => /** @type {any} */ (el)._sliderValue);
        await page.mouse.move(...from);
        await countRenders(card);
        await page.mouse.down();
        const start = await value();
        await page.mouse.move(...to, { steps: 30 });
        await page.waitForTimeout(300);
        const during = await renders(card);
        expect(await value(), 'the drag moved the value').not.toBe(start);
        // the drag badge fades; hide it so both pictures compare the slider itself (the
        // Picard indicator lights pulse: pictures with animations stopped)
        await card.evaluate((el) => el.shadowRoot.querySelectorAll('.drag-badge').forEach((b) => { /** @type {HTMLElement} */ (b).style.visibility = 'hidden'; }));
        const dragged = await card.screenshot({ animations: 'disabled' });
        await card.evaluate(async (el) => {
            const c = /** @type {any} */ (el);
            // a full render at the same value, as if the drag had ended
            const flags = [c._isDragging, c._isHorizontalDragging];
            c._isDragging = false; c._isHorizontalDragging = false;
            c.requestUpdate('_sliderValue', -1);
            await c.updateComplete;
            [c._isDragging, c._isHorizontalDragging] = flags;
        });
        await page.waitForTimeout(300);
        const rendered = await card.screenshot({ animations: 'disabled' });
        await countRenders(card);
        await page.mouse.up();
        await expect.poll(() => renders(card), { message: 'one render when the drag ends' }).toBeGreaterThanOrEqual(1);
        if (process.env.DRAG_SHOTS) {
            const fs = await import('node:fs');
            fs.writeFileSync(`${process.env.DRAG_SHOTS}/${c.name}-drag.png`, dragged);
            fs.writeFileSync(`${process.env.DRAG_SHOTS}/${c.name}-render.png`, rendered);
        }
        console.log(`${c.name}: ${during} renders during the drag`);
        expect(during).toBeLessThanOrEqual(2);
        expect(await differingPixels(page, dragged, rendered), 'the drag paints what a render paints').toBeLessThanOrEqual(40);
        await expectNoErrors(page);
    });
}

test('a drag that starts mid-glide stops the glide: the fill follows the finger', async ({ page }) => {
    const card = await mountCase(page, 'slider-picard-column', { width: '160', height: '400' });
    await page.waitForTimeout(300);
    const box = await card.locator('.vertical-slider-overlay').boundingBox();
    const x = box.x + box.width / 2;
    await page.mouse.move(x, box.y + box.height * 0.5);
    // a state change starts the value glide (value_tween, 500 ms by default)
    await page.evaluate(() => window.__setState('input_number.demo_level', '95'));
    await expect.poll(() => card.evaluate((el) => !!(/** @type {any} */ (el))._valueTween)).toBe(true);
    await page.mouse.down();
    await page.mouse.move(x, box.y + box.height * 0.7, { steps: 10 });
    expect(await card.evaluate((el) => !!(/** @type {any} */ (el))._valueTween), 'the glide stopped').toBe(false);
    await page.waitForTimeout(600);
    const state = await card.evaluate((el) => {
        const c = /** @type {any} */ (el);
        return { value: c._sliderValue, shown: c._displayValue };
    });
    expect(state.shown).toBe(state.value);
    await page.mouse.up();
    await expectNoErrors(page);
});
