/**
 * Cost of opening a view (reports/perf-open, 2026-12-10). Two paths, both counted
 * here because times are not stable enough to gate on:
 *
 *   created      a view built for the first time: each card used to update 7 times
 *                (placeholder, raw config, merged config, three identical renders
 *                from font and mount timers, the measured size) and read
 *                `document.fonts.ready` once per card
 *   reconnected  Home Assistant keeps a view's cards and connects them again on a
 *                tab switch: each card used to update 3 times, forgetting its
 *                measured size, drawing at the fallback size and then at the size
 *                it already had
 *
 * Raise a limit only for a reason that is worth its cost, and say so here.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const BUTTONS = 10;
const CARDS = BUTTONS + 4;

/**
 * Per card. Measured 2026-12-10 after the change: see the console line each test
 * prints. Before it: 7 updates per card created, 3 per card reconnected, one
 * `fonts.ready` read per card each time, the SVG redrawn twice on a reconnect.
 */
const LIMITS = {
    createdUpdatesPerCard: 3,       // placeholder, the merged config, the measured size
    reconnectedUpdatesPerCard: 1,   // one render so updated() re-attaches; it changes nothing
    fontsReadyReads: 0,
    reconnectedNodesChanged: 0,     // no attribute or node of the drawn SVG changes
};

const dashboard = (n) => {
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
    return cards;
};

/** Count updates of every button, elbow and slider from now on, and the font waits the cards start. */
const instrument = (page) => page.evaluate(() => {
    const w = /** @type {any} */ (window);
    w.__open = { updates: 0, fontsReady: 0 };
    // Elbows and sliders extend the button: its update() is theirs too
    const proto = customElements.get('lcards-button').prototype;
    if (!Object.prototype.hasOwnProperty.call(proto, '__openCounted')) {
        proto.__openCounted = true;
        const update = proto.update;
        proto.update = function (/** @type {any[]} */ ...a) { w.__open.updates++; return update.apply(this, a); };
    }
    const ready = Object.getOwnPropertyDescriptor(FontFaceSet.prototype, 'ready');
    Object.defineProperty(FontFaceSet.prototype, 'ready', { configurable: true, get() { if (/\/lcards\/(chunks\/)?lcards/.test(new Error().stack ?? '')) w.__open.fontsReady++; return ready.get.call(this); } });
});

test.beforeEach(async ({ page }) => {
    await mountCase(page, 'button-lozenge', { width: '1200', height: '120' });
    await page.evaluate((n) => {
        const w = /** @type {any} */ (window);
        for (let i = 1; i <= n; i++) w.__setState(`light.c${i}`, { state: 'on', attributes: { friendly_name: `C${i}`, brightness: 200 } });
        w.__setState('input_number.c1', { state: '40', attributes: { min: 0, max: 100, step: 1 } });
        w.__setState('input_number.c2', { state: '40', attributes: { min: 0, max: 100, step: 1 } });
    }, BUTTONS);
    await page.waitForTimeout(800);
});

test('creating a dashboard: few updates per card, no font wait per card', async ({ page }) => {
    await instrument(page);
    await page.evaluate(async (cards) => {
        const w = /** @type {any} */ (window);
        w.__extra = await Promise.all(cards.map((c) => w.__mountExtra(c)));
    }, dashboard(BUTTONS));
    await page.waitForTimeout(2500);
    const counts = await page.evaluate(() => /** @type {any} */ (window).__open);
    const drawn = await page.evaluate(() => /** @type {any} */ (window).__extra.filter((c) => c.shadowRoot.querySelector('svg')).length);

    console.log('open cost, created', JSON.stringify({ ...counts, perCard: +(counts.updates / CARDS).toFixed(2) }));
    expect(drawn).toBe(CARDS);
    expect(counts.updates).toBeLessThanOrEqual(LIMITS.createdUpdatesPerCard * CARDS);
    expect(counts.fontsReady).toBeLessThanOrEqual(LIMITS.fontsReadyReads);
    await expectNoErrors(page);
});

test('connecting a dashboard again: one update per card, and nothing drawn changes', async ({ page }) => {
    await page.evaluate(async (cards) => {
        const w = /** @type {any} */ (window);
        w.__extra = await Promise.all(cards.map((c) => w.__mountExtra(c)));
    }, dashboard(BUTTONS));
    await page.waitForTimeout(2500);
    const before = await page.evaluate(() => /** @type {any} */ (window).__extra.map((c) => c.shadowRoot.querySelector('svg')?.outerHTML.length ?? 0));

    await instrument(page);
    const changed = await page.evaluate(async () => {
        const w = /** @type {any} */ (window);
        // What a redraw at another size or colour would write; handler bookkeeping attributes are not drawing
        const GEOMETRY = ['d', 'width', 'height', 'viewBox', 'x', 'y', 'cx', 'cy', 'r', 'rx', 'ry', 'transform', 'fill', 'stroke', 'font-size', 'points'];
        let nodesChanged = 0;
        const observers = [];
        const places = w.__extra.map((c) => [c, c.parentNode, c.nextSibling]);
        for (const [c, parent] of places) parent.removeChild(c);
        await new Promise((r) => setTimeout(r, 300));
        for (const [c] of places) {
            const svg = c.shadowRoot.querySelector('svg');
            if (!svg) continue;
            const mo = new MutationObserver((recs) => { nodesChanged += recs.length; });
            mo.observe(svg, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: GEOMETRY });
            observers.push(mo);
        }
        for (const [c, parent, next] of places) parent.insertBefore(c, next);
        await new Promise((r) => setTimeout(r, 1500));
        for (const mo of observers) { nodesChanged += mo.takeRecords().length; mo.disconnect(); }
        return nodesChanged;
    });
    const counts = await page.evaluate(() => /** @type {any} */ (window).__open);
    const after = await page.evaluate(() => /** @type {any} */ (window).__extra.map((c) => c.shadowRoot.querySelector('svg')?.outerHTML.length ?? 0));

    console.log('open cost, reconnected', JSON.stringify({ ...counts, perCard: +(counts.updates / CARDS).toFixed(2), nodesChanged: changed }));
    expect(after).toEqual(before);
    expect(counts.updates).toBeLessThanOrEqual(LIMITS.reconnectedUpdatesPerCard * CARDS);
    expect(counts.fontsReady).toBeLessThanOrEqual(LIMITS.fontsReadyReads);
    expect(changed).toBeLessThanOrEqual(LIMITS.reconnectedNodesChanged);
    await expectNoErrors(page);
});

test('a node added to a card\'s shadow root while the placeholder is up survives the first full render', async ({ page }) => {
    // The elbow's imprint <style> in an embedded card, a theme tool's style node: Lit
    // removes foreign nodes when the template it renders is replaced by another, so
    // the placeholder and the card are one outer template (LCARdSNativeCard.render()).
    const result = await page.evaluate(async () => {
        const w = /** @type {any} */ (window);
        const el = /** @type {any} */ (document.createElement('lcards-button'));
        el.setConfig({ type: 'custom:lcards-button', entity: 'light.c1', preset: 'lozenge', text: { name: { content: 'KEEP', show: true } } });
        el.hass = w.__hass;
        const box = document.createElement('div');
        box.style.cssText = 'width:240px;height:64px;position:relative';
        document.body.appendChild(box);
        box.appendChild(el);
        for (let i = 0; i < 200 && !el.hasUpdated; i++) await Promise.resolve();
        const placeholder = !!el.shadowRoot.querySelector('.lcards-loading');
        const style = document.createElement('style');
        style.id = 'foreign-node';
        style.textContent = ':host { outline: 0 solid transparent; }';
        el.shadowRoot.appendChild(style);
        await el.updateComplete;
        await new Promise((r) => setTimeout(r, 600));
        return { placeholder, drawn: !!el.shadowRoot.querySelector('svg'), kept: !!el.shadowRoot.querySelector('#foreign-node') };
    });
    expect(result).toEqual({ placeholder: true, drawn: true, kept: true });
    await expectNoErrors(page);
});
