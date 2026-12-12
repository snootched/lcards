/**
 * The layout entrance (touch plan phase 6): when a layout card (or view) is shown,
 * its grid cells come on one after another. Everything in an area enters together
 * (its surface and its cards); a numbered cell goes first; a skipped one is there
 * from the start; reduced motion turns it off.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

/** Record, every frame for `ms`, when each child (by area) and the main surface first became visible. */
const watch = (card, ms) => card.evaluate(async (el, ms) => {
    const root = /** @type {any} */ (el).shadowRoot;
    const grid = root.querySelector('#grid-root');
    const t0 = performance.now();
    /** @type {Record<string, number>} */
    const first = {};
    const look = () => {
        for (const child of grid.children) {
            const area = child.dataset?.area ? `surface:${child.dataset.area}` : child.config?.view_layout?.['grid-area'] ?? /** @type {any} */ (el)._config.cards[/** @type {any} */ (el)._cardElements.indexOf(child)]?.view_layout?.['grid-area'];
            if (!area || area in first) continue;
            const cs = getComputedStyle(child);
            if (cs.visibility !== 'hidden' && Number(cs.opacity) > 0.05) first[area] = Math.round(performance.now() - t0);
        }
    };
    await new Promise((resolve) => {
        const tick = () => { look(); if (performance.now() - t0 < ms) requestAnimationFrame(tick); else resolve(undefined); };
        tick();
    });
    return first;
}, ms);

test('cells come on in turn: numbered first, the rest in reading order, a skipped one at once', async ({ page }) => {
    const card = await mountCase(page, 'layout-card-entrance', { width: '500', height: '340' });
    // show the card again (a view switch reconnects its cards): the entrance plays
    await card.evaluate((el) => { const p = el.parentNode; p.removeChild(el); p.appendChild(el); });
    const first = await watch(card, 1600);
    // main (order 1) with its surface, then b1, b2 (300 ms apart); b3 skipped (at once)
    expect(first.b3).toBeLessThan(100);
    expect(first.main).toBeLessThan(200);
    expect(Math.abs(first['surface:main'] - first.main)).toBeLessThan(60);
    expect(first.b1).toBeGreaterThan(first.main + 200);
    expect(first.b2).toBeGreaterThan(first.b1 + 200);
    // afterwards every cell is exactly as before: no inline visibility, opacity or transform left
    await page.waitForTimeout(400);
    const left = await card.evaluate((el) => [.../** @type {any} */ (el).shadowRoot.querySelector('#grid-root').children]
        .map((c) => [c.style.visibility, c.style.opacity, c.style.transform].join('')).filter(Boolean));
    expect(left).toEqual([]);
    await expectNoErrors(page);
});

test('reduced motion: no entrance, everything is there at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const card = await mountCase(page, 'layout-card-entrance', { width: '500', height: '340' });
    await card.evaluate((el) => { const p = el.parentNode; p.removeChild(el); p.appendChild(el); });
    const first = await watch(card, 300);
    for (const area of ['b1', 'b2', 'b3', 'main']) expect(first[area], area).toBeLessThan(100);
    await expectNoErrors(page);
});

test('the crt preset plays on the cells and leaves them as they were', async ({ page }) => {
    const card = await mountCase(page, 'layout-card-entrance', { width: '500', height: '340' });
    await page.evaluate(() => {
        const c = /** @type {any} */ (window).__card;
        window.__reconfigure({ ...c._config, layout: { ...c._config.layout, entrance: { preset: 'crt', step: 50 } } });
    });
    await page.waitForTimeout(500);
    // mid-effect: some cell is squashed (the line) or bright (the glare)
    const seen = await card.evaluate(async (el) => {
        /** @type {any} */ (el).playEntrance();
        const grid = /** @type {any} */ (el).shadowRoot.querySelector('#grid-root');
        let squashed = false;
        const t0 = performance.now();
        await new Promise((resolve) => {
            const tick = () => {
                for (const c of grid.children) if (/scale|brightness/.test(c.style.transform + c.style.filter)) squashed = true;
                if (performance.now() - t0 < 700) requestAnimationFrame(tick); else resolve(undefined);
            };
            tick();
        });
        return squashed;
    });
    expect(seen).toBe(true);
    await page.waitForTimeout(500);
    const left = await card.evaluate((el) => [.../** @type {any} */ (el).shadowRoot.querySelector('#grid-root').children]
        .map((c) => [c.style.visibility, c.style.opacity, c.style.transform, c.style.filter].join('')).filter(Boolean));
    expect(left).toEqual([]);
    await expectNoErrors(page);
});

test('a card that measures itself while its cell is squashed (crt) still ends at its full size', async ({ page }) => {
    // 2026-12-12: the footer elbow of the demo stayed narrow. Its first measurement read
    // the scaled on-screen box; the ResizeObserver, blind to transforms, never fixed it.
    const card = await mountCase(page, 'layout-card-entrance-crt', { width: '500', height: '340' });
    await page.waitForTimeout(1500);
    const sizes = await card.evaluate((el) => {
        const elbow = /** @type {any} */ (el)._cardElements.find((c) => c.tagName === 'LCARDS-ELBOW');
        return { measured: elbow._containerSize?.width, real: elbow.offsetWidth };
    });
    expect(Math.abs(sizes.measured - sizes.real)).toBeLessThanOrEqual(2);
    await expectNoErrors(page);
});

test('a hidden cell stays hidden even when something inside it sets visibility: visible', async ({ page }) => {
    // 2026-12-12: Home Assistant's light card ring showed before its cell's turn
    const card = await mountCase(page, 'layout-card-entrance', { width: '500', height: '340' });
    await page.waitForTimeout(1500);
    const seen = await card.evaluate(async (el) => {
        const c = /** @type {any} */ (el);
        const b2 = c._cardElements[1];
        const inner = document.createElement('div');
        inner.style.cssText = 'visibility: visible; width: 20px; height: 20px; background: red';
        b2.appendChild(inner);
        c.playEntrance();
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        // b2 comes on third (300 ms steps): now it is hidden
        const cellOpacity = Number(getComputedStyle(b2).opacity);
        inner.remove();
        return cellOpacity;
    });
    expect(seen).toBe(0);
    await expectNoErrors(page);
});
