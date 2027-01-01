/**
 * A layout card in a closed area builds its cards later (src/cards/lcards-layout-card.js,
 * `buildLater`): a drawer that is shut shows nothing, and building what is in it at load
 * was most of what a console of drawers cost to open. It builds when its area opens, or in
 * an idle turn, whichever is first; at once where it shows, and at once while edited.
 */
import { test, expect } from '@playwright/test';
import { mountCase } from './support.js';

/** A layout with a map and a deck that a console key opens; the deck holds a layout card of three buttons */
async function mount(page, consoleId, { open = false, preview = false } = {}) {
    await page.setViewportSize({ width: 800, height: 600 });
    await mountCase(page, 'button-lozenge'); // loads the bundle
    await page.evaluate(async ({ consoleId, open, preview }) => {
        const w = /** @type {any} */ (window);
        if (open) w.lcards.core.consoleStateService.set(consoleId, { 'drawer.deck': true });
        const inner = {
            type: 'custom:lcards-layout-card', view_layout: { 'grid-area': 'deck' },
            layout: { 'grid-template-columns': 'repeat(3, minmax(0, 1fr))', 'grid-template-rows': 'minmax(0, 1fr)', height: '100%' },
            cards: [1, 2, 3].map((n) => ({ type: 'custom:lcards-button', preset: 'lozenge', id: `later_${n}` })),
        };
        w.__outer = await w.__mountExtra({
            type: 'custom:lcards-layout-card', console: consoleId, ...(preview ? {} : {}),
            layout: {
                'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': '100px 200px', 'grid-template-areas': '"map" "deck"', 'grid-gap': '0px', height: '300px',
                areas: { deck: { visible: { when: { key: 'drawer.deck', state: 'on' } } } },
            },
            cards: [{ type: 'custom:lcards-button', preset: 'lozenge', view_layout: { 'grid-area': 'map' } }, inner],
        });
        if (preview) w.__outer.preview = true;
        await w.__outer.updateComplete;
    }, { consoleId, open, preview });
}
const inner = (page) => page.evaluate(() => {
    const card = /** @type {any} */ (window).__outer._cardElements[1];
    return { waits: card?._buildWaits ?? null, cards: card?._cardElements?.length ?? null, closed: !!card?.closest?.('[data-lcards-area-closed]'), drawn: [...(card?.shadowRoot?.querySelectorAll('lcards-button') ?? [])].length };
});

test('in a closed area its cards are not built; they are when the area opens', async ({ page }) => {
    await mount(page, 'later_opens');
    // (longer than a build takes, shorter than the idle turn comes)
    await page.waitForTimeout(500);
    expect(await inner(page)).toEqual({ waits: true, cards: 0, closed: true, drawn: 0 });
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('later_opens', { 'drawer.deck': true }));
    await expect.poll(() => inner(page), { timeout: 5000 }).toEqual({ waits: false, cards: 3, closed: false, drawn: 3 });
});

test('left closed, its cards are built in an idle turn, and are there when the area first opens', async ({ page }) => {
    await mount(page, 'later_idle');
    await expect.poll(async () => (await inner(page)).cards, { timeout: 8000 }).toBe(3);
    // still closed: built, not shown
    expect(await inner(page)).toMatchObject({ waits: false, closed: true, drawn: 3 });
});

test('where it shows it builds at once, and so it does while the layout is edited', async ({ page }) => {
    await mount(page, 'later_open', { open: true });
    await expect.poll(() => inner(page), { timeout: 1500 }).toMatchObject({ waits: false, cards: 3, closed: false });
    await mount(page, 'later_edited', { preview: true });
    // (edited: every area is open, long before an idle turn would come)
    await expect.poll(() => inner(page), { timeout: 900 }).toMatchObject({ waits: false, cards: 3 });
});

test('taken off the page and put back while its area is closed, its cards do not connect again at once; they do when the area opens, or in an idle turn', async ({ page }) => {
    // (Home Assistant takes a view off the page and puts it back on a view change: a console's hidden cards were most of the pause)
    await mount(page, 'later_back');
    await expect.poll(async () => (await inner(page)).drawn, { timeout: 8000 }).toBe(3);
    // (a card that is not on the page cannot have connected: where the buttons are says it)
    const back = () => page.evaluate(async () => {
        const w = /** @type {any} */ (window), outer = w.__outer, deck = outer._cardElements[1];
        const buttons = [...deck.shadowRoot.querySelectorAll('lcards-button')];
        w.__buttons = buttons;
        const parent = outer.parentElement, next = outer.nextSibling;
        outer.remove();
        await new Promise((r) => setTimeout(r, 50));
        parent.insertBefore(outer, next);
        await new Promise((r) => setTimeout(r, 300));
        return { placed: buttons.filter((b) => b.isConnected).length, held: buttons.filter((b) => b.parentElement || b.getRootNode() !== b).length, pending: deck._buildPending(), closed: !!deck._closedAbove() };
    });
    expect(await back()).toEqual({ placed: 0, held: 0, pending: true, closed: true });
    // the area opens: the same cards are placed, and show
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('later_back', { 'drawer.deck': true }));
    await expect.poll(() => page.evaluate(() => { const w = /** @type {any} */ (window); return { placed: w.__buttons.filter((/** @type {any} */ b) => b.isConnected).length, shown: w.__buttons.filter((/** @type {any} */ b) => b.getBoundingClientRect().width > 0).length, pending: w.__outer._cardElements[1]._buildPending() }; }), { timeout: 5000 })
        .toEqual({ placed: 3, shown: 3, pending: false });
    // closed again and off and on once more: left alone, the cards are back in an idle turn
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('later_back', { 'drawer.deck': false }));
    await page.waitForTimeout(900);
    expect(await back()).toMatchObject({ placed: 0, pending: true });
    await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).__buttons.filter((/** @type {any} */ b) => b.isConnected).length), { timeout: 8000 }).toBe(3);
    expect(await page.evaluate(() => /** @type {any} */ (window).__outer._cardElements[1]._buildPending())).toBe(false);
});

test('taken off the page and put back while it shows, its cards stay where they are', async ({ page }) => {
    await mount(page, 'later_shown', { open: true });
    await expect.poll(async () => (await inner(page)).drawn, { timeout: 3000 }).toBe(3);
    const after = await page.evaluate(async () => {
        const w = /** @type {any} */ (window), outer = w.__outer, deck = outer._cardElements[1];
        const parent = outer.parentElement, next = outer.nextSibling;
        outer.remove();
        const kept = deck.shadowRoot.querySelectorAll('lcards-button').length;
        parent.insertBefore(outer, next);
        await new Promise((r) => setTimeout(r, 300));
        return { kept, pending: deck._buildPending(), drawn: [...deck.shadowRoot.querySelectorAll('lcards-button')].filter((b) => b.getBoundingClientRect().width > 0).length };
    });
    expect(after).toEqual({ kept: 3, pending: false, drawn: 3 });
});
