/**
 * A map in a layout that comes on with an entrance starts its scene once the entrance is over: building
 * a scene is a second and a half of work on the main thread, and an entrance that plays through it
 * stutters (measured on the weather console, 2027-01-01). Without an entrance it starts at once.
 */
import { test, expect } from '@playwright/test';
import { mountCase, cardErrors } from './support.js';

/** The layout of the test: a map and two buttons, with or without an entrance */
const LAYOUT = `(entrance) => ({
    type: 'custom:lcards-layout-card',
    layout: { 'grid-template-columns': 'minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr)', 'grid-template-rows': '300px', 'grid-template-areas': '"a map b"', 'grid-gap': '0px', height: '300px', ...(entrance ? { entrance } : {}) },
    cards: [
        { type: 'custom:lcards-button', preset: 'lozenge', id: 'a', view_layout: { 'grid-area': 'a' } },
        { type: 'custom:lcards-astrometrics-card', id: 'map', height: '100%', view_layout: { 'grid-area': 'map' }, camera: { views: { v: { target: [0, 0, 0], yaw: 0, tilt: 0, distance: 30 } } }, points: [{ id: 'star', xyz: [-200, 0, 0] }], objects: [{ type: 'asteroid', id: 'rock', size: 14, seed: 3, tumble: 0, light: 'star' }] },
        { type: 'custom:lcards-button', preset: 'lozenge', id: 'b', view_layout: { 'grid-area': 'b' } },
    ],
})`;

/** Mount the layout and watch: when the last cell showed, and when the map had its scene */
const watch = (page, entrance) => page.evaluate(async ([LAYOUT, entrance]) => {
    const w = /** @type {any} */ (window), layout = (0, eval)(LAYOUT);
    const t0 = performance.now();
    const outer = await w.__mountExtra(layout(entrance));
    const shows = (/** @type {Element} */ el) => { const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && Number(cs.opacity) > 0.95; };
    const at = { last: -1, scene: -1, hidden: false };
    while (performance.now() - t0 < 6000 && (at.scene < 0 || at.last < 0)) {
        await new Promise((r) => requestAnimationFrame(r));
        const cells = outer._cardElements ?? [];
        if (cells.length < 3) continue;
        if (cells.some((el) => !shows(el))) at.hidden = true;
        else if (at.last < 0) at.last = Math.round(performance.now() - t0);
        if (at.scene < 0 && cells[1]._scene) at.scene = Math.round(performance.now() - t0);
    }
    return at;
}, [LAYOUT, entrance]);

test('a map in a layout that comes on with an entrance starts its scene once the entrance is over', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 700 });
    await mountCase(page, 'button-lozenge');
    const seen = await watch(page, { preset: 'fade', order: 'reading', step: 400 });
    // the cells came on in turn (the last one 800 ms after the first, then its fade), and the scene was made after that
    expect(seen.hidden).toBe(true);
    expect(seen.last).toBeGreaterThan(800);
    expect(seen.scene).toBeGreaterThanOrEqual(seen.last);
    expect(seen.scene).toBeLessThan(seen.last + 1500);
    expect(await cardErrors(page)).toEqual([]);
});

test('with no entrance to wait for, and under reduced motion, the map starts its scene at once', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 700 });
    await mountCase(page, 'button-lozenge');
    const plain = await watch(page, null);
    expect(plain.hidden).toBe(false);
    expect(plain.scene).toBeGreaterThan(-1);
    expect(plain.scene).toBeLessThan(1500);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await mountCase(page, 'button-lozenge');
    const reduced = await watch(page, { preset: 'fade', order: 'reading', step: 400 });
    expect(reduced.hidden).toBe(false);
    expect(reduced.scene).toBeLessThan(1500);
    expect(await cardErrors(page)).toEqual([]);
});
