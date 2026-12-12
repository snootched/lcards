/**
 * A layout area as a rule target: an area with an `id` (or `tags`) registers like
 * a card, and a rule's animation on it plays on the area's surface and every card
 * in it, and stops when the rule stops matching.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

/** Inline opacity of the grid's items: the status surface, its two cards, the rest. */
const opacities = (page) => page.evaluate(() => {
    const grid = window.__card.shadowRoot.querySelector('#grid-root');
    const surface = grid.querySelector(':scope > .area-surface[data-area="status"]');
    const cards = [...grid.children].filter((c) => !c.classList.contains('area-surface'));
    return {
        surface: surface?.style.opacity ?? null,
        status: [cards[1].style.opacity, cards[2].style.opacity],
        side: cards[0].style.opacity,
        other: cards[3].style.opacity,
        sideSurface: grid.querySelector(':scope > .area-surface[data-area="side"]')?.style.opacity ?? null,
    };
});

test('an area with an id is a rule target: its surface and cards animate together, the rest stay', async ({ page }) => {
    await mountCase(page, 'layout-area-rule', { height: '240' });
    await expectNoErrors(page);
    // registered: by id, and by tag for the tags-only area (a generated id)
    const reg = await page.evaluate(() => [...window.lcards.core.systemsManager.getOverlayRegistry().values()]
        .filter((o) => o.type === 'layout-area').map((o) => ({ id: o.id, tags: o.tags })));
    expect(reg).toContainEqual({ id: 'area-status', tags: ['warning'] });
    expect(reg.some((o) => o.tags.includes('quiet') && o.id.endsWith('-area-side'))).toBe(true);

    await page.evaluate(() => window.__setState('switch.demo_switch', 'on'));
    // the fade runs on the surface and both status cards
    await expect.poll(async () => {
        const o = await opacities(page);
        return [o.surface, ...o.status].every((v) => v !== '' && v !== null && Number(v) < 1);
    }, { timeout: 5000 }).toBe(true);
    const during = await opacities(page);
    expect(during.side).toBe('');
    expect(during.other).toBe('');
    expect(during.sideSurface).toBe('');

    // the rule stops matching: the loop is reverted, the cells as they were
    await page.evaluate(() => window.__setState('switch.demo_switch', 'off'));
    await expect.poll(async () => {
        const o = await opacities(page);
        return [o.surface, ...o.status];
    }, { timeout: 5000 }).toEqual(['', '', '']);
});
