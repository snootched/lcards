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

test('an area that opens in a layout that does not glide: its cards come on with the layout\'s entrance, and a layout card in it plays its own for its cells', async ({ page }) => {
    // (the user, 2026-12-31: the panes of a deck should come on like a layout does, not glide open)
    await page.setViewportSize({ width: 900, height: 700 });
    await mountCase(page, 'button-lozenge');
    await page.evaluate(async () => {
        const w = /** @type {any} */ (window);
        const button = (/** @type {string} */ id, /** @type {string} */ area) => ({ type: 'custom:lcards-button', preset: 'lozenge', id, view_layout: { 'grid-area': area } });
        w.__outer = await w.__mountExtra({
            type: 'custom:lcards-layout-card', console: 'entrance_open',
            layout: {
                glide_changes: false, 'grid-template-columns': 'minmax(0, 1fr) minmax(0, 1fr)', 'grid-template-rows': '80px 200px', 'grid-template-areas': '"map map" "pane tiles"', 'grid-gap': '0px', height: '280px',
                areas: { pane: { visible: { when: { key: 'pane.on', state: 'on' } } }, tiles: { visible: { when: { key: 'pane.on', state: 'on' } } } },
                entrance: { preset: 'fade', step: 0 },
            },
            cards: [
                button('map', 'map'),
                // a card straight in the area: the outer layout's entrance
                button('pane', 'pane'),
                // a layout card in the area: its own entrance, a cell after the other
                { type: 'custom:lcards-layout-card', view_layout: { 'grid-area': 'tiles' },
                    layout: { 'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': 'repeat(3, minmax(0, 1fr))', height: '100%', entrance: { preset: 'fade', order: 'reading', step: 150 } },
                    cards: [button('t1', ''), button('t2', ''), button('t3', '')].map(({ view_layout: _v, ...c }) => c) },
            ],
        });
        await w.__outer.updateComplete;
    });
    // (the entrance of the first show is over, and the layout in the closed area has its cards: built in an idle turn)
    await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).__outer._cardElements[2]._cardElements?.length ?? 0), { timeout: 8000 }).toBe(3);
    await page.waitForTimeout(1200);
    // open the areas and watch when each cell first shows
    const first = await page.evaluate(async () => {
        const w = /** @type {any} */ (window), outer = w.__outer, inner = outer._cardElements[2];
        const shows = (/** @type {Element} */ el) => { const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && Number(cs.opacity) > 0.05; };
        w.lcards.core.consoleStateService.set('entrance_open', { 'pane.on': true });
        /** @type {Record<string, number>} */ const at = {}; const t0 = performance.now(); let hiddenOnce = { pane: false, t3: false };
        while (performance.now() - t0 < 1500) {
            await new Promise((r) => requestAnimationFrame(r));
            const cells = { map: outer._cardElements[0], pane: outer._cardElements[1], t1: inner._cardElements[0], t2: inner._cardElements[1], t3: inner._cardElements[2] };
            for (const [name, el] of Object.entries(cells)) {
                if (!el.checkVisibility()) continue;
                if (!shows(el)) { if (name in hiddenOnce) hiddenOnce[name] = true; continue; }
                if (!(name in at)) at[name] = Math.round(performance.now() - t0);
            }
        }
        return { at, hiddenOnce };
    });
    // every cell is there in the end; the pane's card and the last tile were held back first
    expect(Object.keys(first.at).sort()).toEqual(['map', 'pane', 't1', 't2', 't3']);
    expect(first.hiddenOnce).toEqual({ pane: true, t3: true });
    // the tiles come on in turn, a step apart; the map (an area that did not open) was never held back
    expect(first.at.t2).toBeGreaterThan(first.at.t1 + 80);
    expect(first.at.t3).toBeGreaterThan(first.at.t2 + 80);
    expect(first.at.map).toBeLessThan(60);
    await expectNoErrors(page);
});

/** A lozenge button for a layout in these tests @param {string} id @param {string} [area] */
const BUTTON = `(id, area) => ({ type: 'custom:lcards-button', preset: 'lozenge', id, ...(area ? { view_layout: { 'grid-area': area } } : {}) })`;

test('a layout card with an entrance of its own waits for its cell\'s turn and comes on with its own; the layout above plays nothing on it', async ({ page }) => {
    // (the user, 2027-01-01: a console comes on piece after piece, the large parts fading and the buttons one after another)
    await page.setViewportSize({ width: 900, height: 700 });
    await mountCase(page, 'button-lozenge');
    const seen = await page.evaluate(async (BUTTON) => {
        const w = /** @type {any} */ (window), button = (0, eval)(BUTTON);
        const outer = await w.__mountExtra({
            type: 'custom:lcards-layout-card',
            layout: { 'grid-template-columns': 'minmax(0, 1fr) minmax(0, 1fr)', 'grid-template-rows': '240px', 'grid-template-areas': '"large buttons"', 'grid-gap': '0px', height: '240px', entrance: { preset: 'fade', order: 'reading', step: 500 } },
            cards: [
                button('large', 'large'),
                { type: 'custom:lcards-layout-card', id: 'piece', view_layout: { 'grid-area': 'buttons' },
                    layout: { 'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': 'repeat(3, minmax(0, 1fr))', height: '100%', entrance: { preset: 'fade', order: 'reading', step: 150 } },
                    cards: [button('b1'), button('b2'), button('b3')] },
            ],
        });
        const shows = (/** @type {Element} */ el) => { const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && Number(cs.opacity) > 0.05; };
        /** @type {Record<string, number>} */ const at = {}; const t0 = performance.now(); let least = 1, held = false;
        while (performance.now() - t0 < 2200) {
            await new Promise((r) => requestAnimationFrame(r));
            const piece = outer._cardElements?.[1];
            if (!piece) continue;
            held = held || piece._entranceHeld === true;
            const cells = { large: outer._cardElements[0], piece, b1: piece._cardElements?.[0], b2: piece._cardElements?.[1], b3: piece._cardElements?.[2] };
            // (the piece itself: once its turn came, the layout above leaves its opacity alone)
            if (getComputedStyle(piece).visibility !== 'hidden') least = Math.min(least, Number(getComputedStyle(piece).opacity));
            for (const [name, el] of Object.entries(cells)) if (el && !(name in at) && shows(el) && (name === 'large' || name === 'piece' || shows(piece))) at[name] = Math.round(performance.now() - t0);
        }
        return { at, least, held, after: outer._cardElements[1]._entranceHeld, left: [...outer._cardElements, ...outer._cardElements[1]._cardElements].filter((el) => el.style.visibility || el.style.opacity).length };
    }, BUTTON);
    // the piece waited for its turn, a step after the large part, and its buttons came on a step apart from then
    expect(seen.held).toBe(true);
    expect(Object.keys(seen.at).sort()).toEqual(['b1', 'b2', 'b3', 'large', 'piece']);
    expect(seen.at.piece).toBeGreaterThan(seen.at.large + 350);
    expect(seen.at.b1).toBeGreaterThanOrEqual(seen.at.piece);
    expect(seen.at.b2).toBeGreaterThan(seen.at.b1 + 80);
    expect(seen.at.b3).toBeGreaterThan(seen.at.b2 + 80);
    // the layout above played nothing on the piece itself, and nothing is left held or hidden
    expect(seen.least).toBeGreaterThan(0.99);
    expect([seen.after, seen.left]).toEqual([false, 0]);
    await expectNoErrors(page);
});

test('a layout that glides its changes does not play its entrance for an area of its own that opens; a layout card in the area still plays its own', async ({ page }) => {
    // (areas that swap two states of one thing, a word for another, would play the effect at every change)
    await page.setViewportSize({ width: 900, height: 700 });
    await mountCase(page, 'button-lozenge');
    await page.evaluate(async (BUTTON) => {
        const w = /** @type {any} */ (window), button = (0, eval)(BUTTON);
        w.__outer = await w.__mountExtra({
            type: 'custom:lcards-layout-card', console: 'entrance_glide',
            layout: {
                'grid-template-columns': 'minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr)', 'grid-template-rows': '240px', 'grid-template-areas': '"map word drawer"', 'grid-gap': '0px', height: '240px',
                areas: { word: { visible: { when: { key: 'open', state: 'on' } } }, drawer: { visible: { when: { key: 'open', state: 'on' } } } },
                entrance: { preset: 'fade', step: 0 },
            },
            cards: [
                button('map', 'map'), button('word', 'word'),
                { type: 'custom:lcards-layout-card', view_layout: { 'grid-area': 'drawer' },
                    layout: { 'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': 'repeat(3, minmax(0, 1fr))', height: '100%', entrance: { preset: 'fade', order: 'reading', step: 150 } },
                    cards: [button('r1'), button('r2'), button('r3')] },
            ],
        });
        await w.__outer.updateComplete;
    }, BUTTON);
    await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).__outer._cardElements[2]._cardElements?.length ?? 0), { timeout: 8000 }).toBe(3);
    await page.waitForTimeout(1200);
    const seen = await page.evaluate(async () => {
        const w = /** @type {any} */ (window), outer = w.__outer, inner = outer._cardElements[2];
        const shows = (/** @type {Element} */ el) => { const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && Number(cs.opacity) > 0.05; };
        w.lcards.core.consoleStateService.set('entrance_glide', { open: true });
        const hiddenOnce = { word: false, drawer: false, r3: false }; const t0 = performance.now();
        while (performance.now() - t0 < 1500) {
            await new Promise((r) => requestAnimationFrame(r));
            if (!shows(outer._cardElements[1])) hiddenOnce.word = true;
            if (!shows(inner)) hiddenOnce.drawer = true;
            if (!shows(inner._cardElements[2])) hiddenOnce.r3 = true;
        }
        return { hiddenOnce, all: [outer._cardElements[1], inner, ...inner._cardElements].every(shows) };
    });
    // the word and the drawer were uncovered by the glide alone; the drawer's own rows came on in turn
    expect(seen.hiddenOnce).toEqual({ word: false, drawer: false, r3: true });
    expect(seen.all).toBe(true);
    await expectNoErrors(page);
});
