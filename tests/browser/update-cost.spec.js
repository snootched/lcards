/**
 * Update cost guard (reports/perf-animejs5, plan item 13). Times are not stable
 * enough to gate on; counts are. A burst (every entity of a small dashboard changing
 * in one tick) must stay within these per-card budgets:
 *
 *   renders      one per card that changed (token and JavaScript templates render
 *                with the state, LCARdSCard.scheduleUpdate())
 *   nodes added  none for the button family (morphMarkup keeps the SVG's nodes)
 *   style reads  getComputedStyle() calls: each one forces a style recalculation
 *   rect reads   getBoundingClientRect() calls: each one forces layout
 *
 * Raise a limit only for a reason that is worth its cost, and say so here.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const BUTTONS = 10;
const CARDS = BUTTONS + 4;

/**
 * Limits for one burst of the dashboard below (see the header). Measured 2026-12-09:
 * 14 renders, 0 nodes, 118 style reads (about 8 per card, mostly the interaction
 * colours materialized for hover), 0 rect reads. Since 2026-12-10 the hover set-up
 * paints only while the pointer is over the card, a handler colour is left on it, or
 * the generated colour is not concrete (`var()`: the lights that are off here)
 * (LCARdSCard._setupBaseInteractivity()): 82 style reads. The style limit leaves
 * room for noise in which cards re-resolve, not for one more read per card.
 */
const LIMITS = {
    renders: CARDS,
    nodesAdded: 0,
    styleReads: 90,
    rectReads: 0,
};

test('a burst stays within its render, node and forced style and layout budgets', async ({ page }) => {
    await mountCase(page, 'button-lozenge', { width: '1200', height: '120' });
    await page.evaluate(async (n) => {
        const w = /** @type {any} */ (window);
        for (let i = 1; i <= n; i++) w.__setState(`light.c${i}`, { state: 'on', attributes: { friendly_name: `C${i}`, brightness: 200 } });
        w.__setState('input_number.c1', { state: '40', attributes: { min: 0, max: 100, step: 1 } });
        w.__setState('input_number.c2', { state: '40', attributes: { min: 0, max: 100, step: 1 } });
        const cards = [];
        for (let i = 1; i <= n; i++) {
            cards.push({
                type: 'custom:lcards-button', entity: `light.c${i}`, preset: 'lozenge', tap_action: { action: 'toggle' },
                text: { name: { content: `ROOM ${i}`, show: true }, label: { content: '{entity.state}', show: true, position: 'top-right' } },
            });
        }
        cards.push({ type: 'custom:lcards-elbow', entity: 'light.c1', elbow: { type: 'header-left' }, text: { label: { content: 'DECK {entity.state}', show: true } } });
        cards.push({ type: 'custom:lcards-elbow', entity: 'light.c2', elbow: { type: 'header-right' } });
        cards.push({ type: 'custom:lcards-slider', entity: 'input_number.c1', preset: 'pills-basic' });
        cards.push({ type: 'custom:lcards-slider', entity: 'input_number.c2', preset: 'gauge-basic' });
        w.__extra = [];
        for (const c of cards) w.__extra.push(await w.__mountExtra(c));
    }, BUTTONS);
    await page.waitForTimeout(2000);

    const counts = await page.evaluate(async (n) => {
        const w = /** @type {any} */ (window);
        const out = { renders: 0, nodesAdded: 0, styleReads: 0, rectReads: 0 };
        const observers = [];
        for (const card of w.__extra) {
            const proto = Object.getPrototypeOf(card);
            card.update = function (/** @type {any[]} */ ...a) { out.renders++; return proto.update.apply(this, a); };
            const mo = new MutationObserver((recs) => { for (const r of recs) for (const node of r.addedNodes) if (node.nodeType === 1) out.nodesAdded++; });
            mo.observe(card.shadowRoot, { childList: true, subtree: true });
            observers.push(mo);
        }
        const gcs = window.getComputedStyle;
        window.getComputedStyle = function (/** @type {any[]} */ ...a) { out.styleReads++; return gcs.apply(this, a); };
        const gbr = Element.prototype.getBoundingClientRect;
        Element.prototype.getBoundingClientRect = function () { out.rectReads++; return gbr.call(this); };

        for (let i = 1; i <= n; i++) w.__setState(`light.c${i}`, 'off');
        w.__setState('input_number.c1', '75');
        w.__setState('input_number.c2', '75');
        await new Promise((r) => setTimeout(r, 1500));

        window.getComputedStyle = gcs;
        Element.prototype.getBoundingClientRect = gbr;
        for (const mo of observers) mo.disconnect();
        return out;
    }, BUTTONS);

    console.log('update cost', JSON.stringify(counts));
    expect(counts.renders).toBeLessThanOrEqual(LIMITS.renders);
    expect(counts.nodesAdded).toBeLessThanOrEqual(LIMITS.nodesAdded);
    expect(counts.styleReads).toBeLessThanOrEqual(LIMITS.styleReads);
    expect(counts.rectReads).toBeLessThanOrEqual(LIMITS.rectReads);
    await expectNoErrors(page);
});
