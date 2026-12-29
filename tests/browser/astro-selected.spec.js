/**
 * The selected point: a point's `selected` follows a console key (the place a button or a tap
 * names), and `labels.selected` draws it with a larger marker and hairlines through it.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const state = (page) => page.evaluate(() => {
    const card = /** @type {any} */ (document.querySelector('#mount > *'));
    const root = card.shadowRoot;
    const out = { points: {}, hairs: [] };
    for (const el of root.querySelectorAll('.astro-label')) {
        const mk = el.querySelector('.mk');
        if (!mk) continue;
        const box = mk.getBoundingClientRect();
        out.points[el.dataset.id] = { sel: el.classList.contains('sel'), size: Math.round(box.width), cx: Math.round(box.x + box.width / 2), cy: Math.round(box.y + box.height / 2), color: getComputedStyle(el).color };
    }
    for (const h of root.querySelectorAll('.astro-hair')) {
        const b = h.getBoundingClientRect();
        out.hairs.push({ axis: h.classList.contains('h') ? 'h' : 'v', shown: Number(getComputedStyle(h).opacity) > 0.05, x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) });
    }
    return out;
});
const write = (page, value) => page.evaluate((v) => /** @type {any} */ (window).lcards.core.consoleStateService.set('sel', { place: v }), value);

test('a point selected by a console key: its colour, a larger marker and hairlines through it; a tap on another moves them', async ({ page }) => {
    await mountCase(page, 'astro-selected');
    await expect.poll(async () => Object.keys((await state(page)).points).sort(), { timeout: 30_000 }).toEqual(['halifax', 'toronto']);
    // nothing selected: both at their own size, no hairlines
    let s = await state(page);
    expect([s.points.toronto.sel, s.points.halifax.sel]).toEqual([false, false]);
    expect(s.points.toronto.size).toBe(24);
    expect(s.hairs.some((h) => h.shown)).toBe(false);

    await write(page, 'toronto');
    await expect.poll(async () => (await state(page)).points.toronto.sel, { timeout: 5000 }).toBe(true);
    await expect.poll(async () => (await state(page)).points.toronto.size, { timeout: 5000 }).toBe(36);
    await expect.poll(async () => (await state(page)).hairs.every((h) => h.shown), { timeout: 5000 }).toBe(true);
    s = await state(page);
    expect(s.points.halifax).toMatchObject({ sel: false, size: 24 });
    expect(s.points.toronto.color).not.toBe(s.points.halifax.color);
    // the hairlines cross on the point, and run the card's width and height
    const across = s.hairs.find((h) => h.axis === 'h'), down = s.hairs.find((h) => h.axis === 'v');
    expect(Math.abs(across.y - s.points.toronto.cy)).toBeLessThanOrEqual(1);
    expect(Math.abs(down.x - s.points.toronto.cx)).toBeLessThanOrEqual(1);
    expect(across.w).toBeGreaterThan(300);
    expect(down.h).toBeGreaterThan(300);

    // a real tap on the other point writes the key: the selection moves with it
    await page.mouse.click(s.points.halifax.cx, s.points.halifax.cy);
    await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.get('sel', 'place'))).toBe('halifax');
    await expect.poll(async () => (await state(page)).points.halifax.sel, { timeout: 5000 }).toBe(true);
    // (the label is built again for it: text from a template is still there)
    const texts = () => page.evaluate(() => [.../** @type {any} */ (document.querySelector('#mount > *')).shadowRoot.querySelectorAll('.astro-label')].filter((l) => l.dataset.id === 'halifax').map((l) => l.textContent.trim()));
    await expect.poll(texts, { timeout: 2000 }).toEqual(['HALIFAX']);
    s = await state(page);
    expect(s.points.toronto.sel).toBe(false);
    await expect.poll(async () => { const now = await state(page); return Math.abs(now.hairs.find((h) => h.axis === 'v').x - now.points.halifax.cx); }, { timeout: 5000 }).toBeLessThanOrEqual(1);
    await page.screenshot({ path: 'test-results/astro-selected.png' });
    await expectNoErrors(page);
});
