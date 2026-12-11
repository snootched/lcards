/**
 * Card size overrides (doc/cards/common.md, Sizing): a % width or height is the
 * card's size, set once on the card. The button and slider also gave it to their
 * inner container, so it applied twice (width: 50% drew a quarter of the cell).
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

/** The card's box and its drawing's box. */
const boxes = (page, tag) => page.evaluate((tag) => {
    const card = document.querySelector(tag);
    const inner = card.shadowRoot.querySelector('.button-container, .slider-container');
    // (the drawing is not there yet while the card shows its placeholder)
    const r = (/** @type {Element|null} */ e) => { if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; };
    return { card: r(card), inner: r(inner), parent: r(card.parentElement) };
}, tag);

test('a button with a % width or height is that share of its cell, drawn once', async ({ page }) => {
    await mountCase(page, 'button-lozenge', { width: '400', height: '200' });
    await page.evaluate(() => window.__reconfigure({ type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge', width: '50%', height: '50%' }));
    await expect.poll(() => boxes(page, 'lcards-button')).toMatchObject({ card: [200, 100], inner: [200, 100] });
    // px sizes are unchanged
    await page.evaluate(() => window.__reconfigure({ type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge', width: 120, height: 60 }));
    await expect.poll(() => boxes(page, 'lcards-button')).toMatchObject({ card: [120, 60], inner: [120, 60] });
    // a % max_width caps the card, not a share of it
    await page.evaluate(() => window.__reconfigure({ type: 'custom:lcards-button', entity: 'light.demo', preset: 'lozenge', max_width: '50%' }));
    await expect.poll(async () => (await boxes(page, 'lcards-button')).inner[0]).toBe(200);
    await expectNoErrors(page);
});

test('a slider with a % height is that share of its cell, drawn once', async ({ page }) => {
    await mountCase(page, 'button-lozenge', { width: '400', height: '200' });
    await page.evaluate(() => {
        const old = document.querySelector('lcards-button');
        const host = old.parentElement;
        old.remove();
        const s = /** @type {any} */ (document.createElement('lcards-slider'));
        s.setConfig({ type: 'custom:lcards-slider', entity: 'light.demo', preset: 'pills-basic', height: '50%' });
        s.hass = window.__hass;
        host.appendChild(s);
    });
    await expect.poll(() => boxes(page, 'lcards-slider')).toMatchObject({ card: [400, 100], inner: [400, 100] });
    await expectNoErrors(page);
});

test('a chart keeps its configured height after it first measures its cell', async ({ page }) => {
    await mountCase(page, 'chart-line', { width: '400', height: '300' });
    await page.evaluate(() => window.__reconfigure({ type: 'custom:lcards-chart', sources: [{ entity: 'sensor.demo_temperature' }], height: 150 }));
    // the first-measure auto sizing cleared the host's height on cards that don't set it again in render
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => {
        const c = document.querySelector('lcards-chart');
        return [c.style.height, Math.round(c.getBoundingClientRect().height)];
    })).toEqual(['150px', 150]);
    await expectNoErrors(page);
});

test('a chart reconfigured on a slow machine does not resize the new chart while it is still rendering', async ({ page }) => {
    // CI runners are slow enough that the old chart's resize timer fired on the new chart
    // mid-render (ApexCharts threw "reading 'radar'"). 8x CPU throttling reproduces it.
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 8 });
    await mountCase(page, 'chart-line', { width: '400', height: '300' });
    await page.evaluate(() => window.__reconfigure({ type: 'custom:lcards-chart', sources: [{ entity: 'sensor.demo_temperature' }], height: 150 }));
    await page.waitForTimeout(1500);
    await expectNoErrors(page);
});

test('a line chart keeps working after it is resized', async ({ page }) => {
    // With ApexCharts, the resize update wiped the chart's plotOptions and every
    // later update threw "reading 'radar'" (entering edit mode on a layout view
    // resized it; tests/ha/issues.spec.js). A resize, then live data, still draws.
    const card = await mountCase(page, 'chart-line', { width: '400', height: '300' });
    await page.waitForFunction(() => document.querySelector('lcards-chart')?._chartReady === true, null, { timeout: 15_000 });
    await page.evaluate(() => { document.getElementById('mount').style.width = '520px'; });
    await page.waitForTimeout(600);
    await page.evaluate(() => window.__setState('sensor.demo_temperature', '23.5'));
    await page.waitForTimeout(600);
    await expect.poll(() => card.evaluate((el) => el._chart?.chart.getOption().series[0].data.at(-1)[1])).toBe(23.5);
    expect(await card.evaluate((el) => Math.round(el.shadowRoot.querySelector('.chart-container canvas').getBoundingClientRect().width))).toBe(520);
    await expectNoErrors(page);
});

test('a button in a layout cell of a definite height follows the cell, not its preset floor', async ({ page }) => {
    await mountCase(page, 'layout-card-short-row', { width: '400' });
    const heights = () => page.evaluate(() => {
        const layout = document.querySelector('lcards-layout-card');
        return [...layout.shadowRoot.querySelectorAll('lcards-button')].map((b) => ({
            fits: b.hasAttribute('data-lcards-cell-fits'),
            card: Math.round(b.getBoundingClientRect().height),
            drawn: Math.round(b.shadowRoot.querySelector('svg')?.getBoundingClientRect().height ?? 0),
        }));
    });
    // the 40px row: the drawing is 40px (it was the theme's 56px, spilling into the next row);
    // the auto row keeps the preset's floor, so the button stays visible
    await expect.poll(heights).toEqual([
        { fits: true, card: 40, drawn: 40 },
        expect.objectContaining({ fits: false }),
    ]);
    const [, auto] = await heights();
    expect(auto.drawn).toBeGreaterThanOrEqual(40);
    await expectNoErrors(page);
});

test('a layout card filling a definite cell gives its rows a definite height (nested buttons follow them)', async ({ page }) => {
    await mountCase(page, 'layout-card-nested-short-row', { width: '400' });
    const heights = () => page.evaluate(() => {
        const outer = document.querySelector('lcards-layout-card');
        return [...outer.shadowRoot.querySelectorAll('lcards-layout-card')].map((inner) => ({
            fits: inner.hasAttribute('data-lcards-cell-fits'),
            buttons: [...inner.shadowRoot.querySelectorAll('lcards-button')].map((b) => ({
                fits: b.hasAttribute('data-lcards-cell-fits'),
                drawn: Math.round(b.shadowRoot.querySelector('svg')?.getBoundingClientRect().height ?? 0),
            })),
        }));
    });
    // the 40px row: two 18px rows (4px gap); before, the inner layout card's 100% did not
    // count as definite, both buttons kept 56px and spilled out of the row
    await expect.poll(heights).toEqual([
        { fits: true, buttons: [{ fits: true, drawn: 18 }, { fits: true, drawn: 18 }] },
        { fits: false, buttons: [expect.objectContaining({ fits: false }), expect.objectContaining({ fits: false })] },
    ]);
    const [, auto] = await heights();
    for (const b of auto.buttons) expect(b.drawn).toBeGreaterThanOrEqual(40);
    await expectNoErrors(page);
});

test('a window resize that changes nothing does not render a card of fractional width again', async ({ page }) => {
    await mountCase(page, 'button-lozenge', { width: '230.4', height: '64.6' });
    await page.waitForTimeout(1200);
    await page.evaluate(() => {
        const c = /** @type {any} */ (window).__card;
        const proto = Object.getPrototypeOf(c);
        /** @type {any} */ (window).__renders = 0;
        c.update = function (/** @type {any[]} */ ...a) { /** @type {any} */ (window).__renders++; return proto.update.apply(this, a); };
        window.dispatchEvent(new Event('resize'));
    });
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => /** @type {any} */ (window).__renders)).toBe(0);
});
