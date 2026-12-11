/**
 * Chart redraws (2026-11-17, perf review item 13). The fetcher delivers every
 * changed series in one loop (a flush; the minute tick that moves a rolling window
 * to now, so the chart follows real time with no new data). Each delivery updated
 * the chart twice (the window, then the series): a chart of four series drew eight
 * times a minute while idle. Now once per flush (one ChartHost.setOption).
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

test('four series: the minute tick moves the window to now and redraws once, with every series', async ({ page }) => {
    await mountCase(page, 'chart-four-series', { width: '600', height: '300' });
    await page.waitForFunction(() => window.__card?._chartReady && window.__card?._dataArrived, null, { timeout: 15000 });
    await page.waitForTimeout(1000);
    await page.evaluate(() => {
        const host = /** @type {any} */ (window).__card._chart;
        /** @type {any} */ (window).__calls = [];
        const o = host.setOption.bind(host);
        host.setOption = (/** @type {any[]} */ ...a) => { /** @type {any} */ (window).__calls.push('setOption'); return o(...a); };
    });
    const max0 = await page.evaluate(() => /** @type {any} */ (window).__card._chart.chart.getOption().xAxis[0].max);
    await page.waitForTimeout(1100); // past the flush throttle, and time moves on
    await page.evaluate(() => /** @type {any} */ (window).__card._fetcher._onWindowTick());
    await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).__calls.length), { timeout: 3000 }).toBeGreaterThan(0);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => /** @type {any} */ (window).__calls)).toEqual(['setOption']);
    const after = await page.evaluate(() => {
        const option = /** @type {any} */ (window).__card._chart.chart.getOption();
        return { max: option.xAxis[0].max, series: option.series.map((/** @type {any} */ s) => s.data.length) };
    });
    // the window ends now: it moved on by the time that passed
    expect(after.max - max0).toBeGreaterThanOrEqual(1000);
    expect(after.max - max0).toBeLessThan(10000);
    expect(after.series).toHaveLength(4);
    for (const n of after.series) expect(n).toBeGreaterThan(0);
    await expectNoErrors(page);
});

test('off screen: deliveries do not redraw; the chart draws once, with the latest data, when it shows again', async ({ page }) => {
    await mountCase(page, 'chart-four-series', { width: '600', height: '300' });
    await page.waitForFunction(() => window.__card?._chartReady && window.__card?._dataArrived, null, { timeout: 15000 });
    await page.waitForTimeout(1000);
    await page.evaluate(() => {
        const host = /** @type {any} */ (window).__card._chart;
        /** @type {any} */ (window).__calls = 0;
        const o = host.setOption.bind(host);
        host.setOption = (/** @type {any[]} */ ...a) => { /** @type {any} */ (window).__calls++; return o(...a); };
        // push the card far below the fold
        const spacer = document.createElement('div');
        spacer.id = 'spacer';
        spacer.style.height = '5000px';
        document.querySelector('#mount')?.before(spacer);
    });
    await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).__card._onScreen)).toBe(false);
    const max0 = await page.evaluate(() => /** @type {any} */ (window).__card._chart.chart.getOption().xAxis[0].max);
    for (let i = 0; i < 3; i++) {
        await page.waitForTimeout(1100);
        await page.evaluate(() => /** @type {any} */ (window).__card._fetcher._onWindowTick());
    }
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => /** @type {any} */ (window).__calls)).toBe(0);
    // back on screen: one draw, and it shows where the window is now
    await page.evaluate(() => document.getElementById('spacer')?.remove());
    await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).__calls), { timeout: 3000 }).toBe(1);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => /** @type {any} */ (window).__calls)).toBe(1);
    const max1 = await page.evaluate(() => /** @type {any} */ (window).__card._chart.chart.getOption().xAxis[0].max);
    expect(max1 - max0).toBeGreaterThanOrEqual(3000);
    await expectNoErrors(page);
});

/** The update animation of every setOption() the card makes from now on. */
const recordUpdateAnimation = (page) => page.evaluate(() => {
    const host = /** @type {any} */ (window).__card._chart;
    /** @type {any} */ (window).__updates = [];
    const o = host.setOption.bind(host);
    host.setOption = (/** @type {any} */ option, /** @type {any[]} */ ...rest) => { /** @type {any} */ (window).__updates.push(option.animationDurationUpdate); return o(option, ...rest); };
});
const updates = (page) => page.evaluate(() => /** @type {any} */ (window).__updates);
const ready = (page) => page.waitForFunction(() => window.__card?._chartReady && window.__card?._dataArrived, null, { timeout: 15000 });

for (const [fixture, expected, what] of [
    ['chart-four-series', 0, 'by default new data draws at once'],
    ['chart-value-tween', 120, 'value_tween glides each update for its duration'],
    ['chart-gauge-live', 350, 'a gauge animates its needle (the preset update time)'],
]) {
    test(`live updates: ${what}`, async ({ page }) => {
        await mountCase(page, fixture, { width: '600', height: '300' });
        await ready(page);
        await page.waitForTimeout(1000);
        await recordUpdateAnimation(page);
        await page.waitForTimeout(1100);
        await page.evaluate(() => window.__setState('input_number.demo_level', String(10 + Math.round(Math.random() * 80))));
        await page.evaluate(() => /** @type {any} */ (window).__card._fetcher._onWindowTick());
        await expect.poll(() => updates(page), { timeout: 4000 }).not.toEqual([]);
        for (const u of await updates(page)) expect(u).toBe(expected);
        await expectNoErrors(page);
    });
}

test('live updates: a new point repaints the chart once, not for an animation', async ({ page }) => {
    await mountCase(page, 'chart-four-series', { width: '600', height: '300' });
    await ready(page);
    await page.waitForTimeout(2000);
    const frames = await page.evaluate(async () => {
        const zr = /** @type {any} */ (window).__card._chart.chart.getZr();
        let n = 0;
        zr.on('rendered', () => n++);
        for (let i = 0; i < 3; i++) {
            window.__setState('input_number.demo_level', String(20 + i * 10));
            await new Promise((r) => setTimeout(r, 1200));
        }
        return n;
    });
    // one repaint per update (an animated update repainted about 21 times)
    expect(frames).toBeLessThanOrEqual(4);
    await expectNoErrors(page);
});
