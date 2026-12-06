/**
 * Charts follow their card's size (2026-10-18), timelines, state bands and
 * sync_group (E1.1-E1.3), drawn with Apache ECharts (2026.12.1). Assertions read
 * the chart's ECharts option and canvas through the card's ChartHost.
 */
import { test, expect } from '@playwright/test';
import { mountCase, chartOption, chartPlot, chartReady, expectNoErrors } from './support.js';

/** The chart's canvas size in CSS px. */
const canvasSize = (page) => page.evaluate(() => {
    const canvas = document.querySelector('#mount > *').shadowRoot.querySelector('.chart-container canvas');
    const r = canvas.getBoundingClientRect();
    return [Math.round(r.width), Math.round(r.height)];
});

test('the chart follows its card when the card is resized', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    const card = await mountCase(page, 'chart-two-series', { width: '900', height: '312' });
    await chartReady(card);
    await expect.poll(() => canvasSize(page)).toEqual([900, 312]);
    await page.evaluate(() => Object.assign(document.getElementById('mount').style, { width: '450px', height: '250px' }));
    await expect.poll(() => canvasSize(page)).toEqual([450, 250]);
    // the chart's own size must not feed back into the card (ApexCharts used to grow ~75px per redraw)
    await page.waitForTimeout(800);
    expect(await canvasSize(page)).toEqual([450, 250]);
    await page.evaluate(() => Object.assign(document.getElementById('mount').style, { width: '700px', height: '400px' }));
    await expect.poll(() => canvasSize(page)).toEqual([700, 400]);
    await expectNoErrors(page);
});

test('a state change draws at once (the live history stream, a rolling window that ends now); one subscription per series', async ({ page }) => {
    const card = await mountCase(page, 'chart-live', { width: '600', height: '300' });
    const last = () => card.evaluate(el => /** @type {any} */ (el)._seriesPoints?.[0]?.at(-1)?.v);
    await expect.poll(last).not.toBeUndefined();
    await page.evaluate(() => window.__setState('input_number.demo_level', '87'));
    await expect.poll(last, { timeout: 2500 }).toBe(87);
    // and it is drawn: the chart's last point
    await chartReady(card);
    await expect.poll(async () => (await chartOption(card)).series[0].data.at(-1)[1], { timeout: 2500 }).toBe(87);
    await page.evaluate(() => window.__setState('input_number.demo_level', '12'));
    await expect.poll(last, { timeout: 2500 }).toBe(12);
    // one series, one subscription (a start racing another start left a second one, drawing every update twice)
    const streams = await card.evaluate(el => /** @type {any} */ (el).hass.connection.subs.filter(s => s.active && s.message?.type === 'history/stream').length);
    expect(streams).toBe(1);
});

test('rangeBar timeline: state runs as bars in their colours; a state change opens a new bar (E1.2)', async ({ page }) => {
    const card = await mountCase(page, 'chart-timeline', { width: '600', height: '240' });
    await chartReady(card);
    // the drawn bars: rectangles with their fills and state text
    const bars = () => card.evaluate(el => /** @type {any} */ (el)._chart.chart.getZr().storage.getDisplayList(true)
        .filter((/** @type {any} */ e) => e.type === 'rect' && e.shape.width > 0 && e.style.fill && e.style.fill !== 'transparent')
        .map((/** @type {any} */ e) => ({ fill: String(e.style.fill).toLowerCase(), text: e.getTextContent?.()?.style?.text })));
    await expect.poll(async () => (await bars()).length).toBeGreaterThan(2);
    // the configured heat colour is drawn
    await expect.poll(async () => (await bars()).some(b => b.fill === '#ff7700')).toBe(true);
    // the mode row: one run (the helper's current value) until it changes
    const modeRuns = () => card.evaluate(el => /** @type {any} */ (el)._chart.chart.getOption().series[1].data.length);
    await expect.poll(modeRuns).toBe(1);
    await page.evaluate(() => window.__setState('input_select.demo_mode', 'Cool'));
    await expect.poll(modeRuns, { timeout: 4000 }).toBe(2);
    // the state is written on the bars that are wide enough
    expect((await bars()).some(b => b.text === 'Auto')).toBe(true);
    await expectNoErrors(page);
});

test('timeline: hovering a bar shows its state, times and duration', async ({ page }) => {
    const card = await mountCase(page, 'chart-timeline', { width: '600', height: '240' });
    await chartReady(card);
    const plot = await chartPlot(card);
    // the first row (Hall), a quarter of the way along
    await page.mouse.move(plot.left + plot.width * 0.25, plot.top + plot.height * 0.25);
    await page.mouse.move(plot.left + plot.width * 0.26, plot.top + plot.height * 0.25);
    const tip = () => card.evaluate(el => el.shadowRoot.querySelector('.lcards-chart-tooltip')?.textContent ?? '');
    await expect.poll(tip).toMatch(/Hall/);
    expect(await tip()).toMatch(/\d+ (h|min|s)/);
});

test('state bands: a thermostat\'s heat and cool runs shaded behind the line; a state change adds a band (E1.1)', async ({ page }) => {
    const card = await mountCase(page, 'chart-bands', { width: '600', height: '300' });
    await chartReady(card);
    const marks = async () => (await chartOption(card)).series.find(s => s.id === 'lcards-marks');
    const bands = async () => (await marks())?.markArea.data ?? [];
    await expect.poll(async () => (await bands()).length).toBeGreaterThan(0);
    expect((await bands()).every(([from]) => ['#ff7700', '#4455ff'].includes(from.itemStyle.color))).toBe(true);
    // the line is still the only data series; the bands are not in the legend
    const option = await chartOption(card);
    expect(option.series.filter(s => s.id !== 'lcards-marks').length).toBe(1);
    expect(option.legend[0].data).toEqual(['Hall']);
    const count = async () => (await bands()).length;
    await page.evaluate(() => window.__setState('climate.demo_hall', 'off'));
    await page.waitForTimeout(1200);
    const before = await count();
    await page.evaluate(() => window.__setState('climate.demo_hall', 'heat'));
    // the new heat run opens a band only once it has length: wait for the next update
    await page.waitForTimeout(1500);
    await page.evaluate(() => window.__setState('climate.demo_hall', 'cool'));
    await expect.poll(count, { timeout: 5000 }).toBeGreaterThan(before);
});

test('sync_group: hovering one chart shows its time on every member, other windows and timelines included (E1.3)', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 1200 });
    const first = await mountCase(page, 'chart-sync', { width: '600', height: '220' });
    const base = { type: 'custom:lcards-chart', sync_group: 'hall', height: 220 };
    await page.evaluate(async (b) => {
        await window.__mountExtra({ ...b, chart_type: 'line', graph_span: '12h', sources: [{ entity: 'sensor.demo_humidity', name: 'Humidity' }] });
        await window.__mountExtra({ ...b, chart_type: 'rangeBar', graph_span: '12h', sources: [{ entity: 'climate.demo_hall', name: 'Hall' }] });
        await window.__mountExtra({ ...b, chart_type: 'line', graph_span: '6h', sources: [{ entity: 'sensor.demo_power', name: 'Power' }] });
    }, base);
    const charts = page.locator('lcards-chart');
    await expect(charts).toHaveCount(4);
    for (const chart of await charts.all()) await chartReady(chart);
    // every member plots from the same x in its card (a fixed label column)
    const lefts = await Promise.all((await charts.all()).map(c => c.evaluate(el => Math.round(/** @type {any} */ (el)._chart.plotRect().x))));
    expect(new Set(lefts).size).toBe(1);
    /** Per chart: its tooltip shows, and the time its x-axis pointer shows (null: hidden). */
    const state = () => page.evaluate(() => [...document.querySelectorAll('lcards-chart')].map(el => {
        const tip = el.shadowRoot.querySelector('.lcards-chart-tooltip');
        const cs = tip ? getComputedStyle(tip) : null;
        // ECharts hides its tooltip with visibility and opacity
        const shown = !!cs && cs.display !== 'none' && cs.visibility !== 'hidden' && tip.style.opacity !== '0' && tip.textContent.trim() !== '';
        const pointer = /** @type {any} */ (el)._chart.chart.getOption().xAxis[0].axisPointer;
        return { tooltip: shown, pointer: pointer?.status === 'show' ? pointer.value : null };
    }));
    // hover three quarters across the first chart's plot (late in the 12 h window: inside the 6 h one too)
    const plot = await chartPlot(first);
    await page.mouse.move(plot.left + plot.width * 0.75, plot.top + plot.height / 2);
    await page.mouse.move(plot.left + plot.width * 0.76, plot.top + plot.height / 2);
    // __mountExtra puts each card right after the first: power (6 h), timeline, humidity
    await expect.poll(async () => (await state()).map(s => s.tooltip)).toEqual([true, true, false, true]);
    const shown = await state();
    // the timeline shows the time as its axis line, at the time the 12 h members show
    expect(shown[2].pointer).not.toBeNull();
    expect(Math.abs(shown[2].pointer - shown[3].pointer)).toBeLessThan(5 * 60_000);
    // leaving hides every tooltip (below the last chart)
    await page.mouse.move(780, 1190);
    await expect.poll(async () => (await state()).map(s => s.tooltip)).toEqual([false, false, false, false]);
    await expectNoErrors(page);
});

for (const toolbar of [true, false]) test(`sync_group zoom (toolbar ${toolbar ? 'on' : 'off'}): zooming one zooms both; live updates keep it; reset on either resets both (E1.3)`, async ({ page }) => {
    const config = { type: 'custom:lcards-chart', chart_type: 'line', graph_span: '1h', sync_group: 'zoom', height: 220, style: { display: { toolbar } } };
    await mountCase(page, 'chart-sync', { width: '600', height: '220' });
    await page.evaluate(async (c) => {
        window.__reconfigure({ ...c, sources: [{ entity: 'input_number.demo_level', name: 'Level', curve: 'stepline' }] });
        await window.__mountExtra({ ...c, sources: [{ entity: 'sensor.demo_humidity', name: 'Humidity' }] });
    }, config);
    const charts = page.locator('lcards-chart');
    await expect(charts).toHaveCount(2);
    for (const chart of await charts.all()) await chartReady(chart);
    const state = () => page.evaluate(() => [...document.querySelectorAll('lcards-chart')].map(el => {
        const host = /** @type {any} */ (el)._chart;
        const win = host.xWindow();
        return { zoomed: host.isZoomed(), min: win.min, max: win.max, chip: !!el.shadowRoot.querySelector('.reset-zoom') };
    }));
    const before = await state();
    expect(before[0].min).toBe(before[1].min);
    // drag a range across the first chart
    const plot = await chartPlot(charts.first());
    await page.mouse.move(plot.left + plot.width * 0.3, plot.top + plot.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(plot.left + plot.width * 0.6, plot.top + plot.height * 0.5, { steps: 8 });
    await page.mouse.up();
    await expect.poll(async () => (await state()).map(s => s.zoomed)).toEqual([true, true]);
    const zoomed = await state();
    expect(zoomed[1].min).toBe(zoomed[0].min);
    expect(zoomed[1].max).toBe(zoomed[0].max);
    expect(zoomed[0].max - zoomed[0].min).toBeLessThan(before[0].max - before[0].min);
    // toolbar off: the card's own reset control; on: the toolbar's
    expect(zoomed.map(s => s.chip)).toEqual([!toolbar, !toolbar]);
    // a live update on the first chart keeps both zoomed where they were
    await page.evaluate(() => window.__setState('input_number.demo_level', '77'));
    await expect.poll(() => charts.first().evaluate(el => /** @type {any} */ (el)._seriesPoints?.[0]?.at(-1)?.v)).toBe(77);
    await page.waitForTimeout(500);
    expect((await state()).map(s => [s.zoomed, s.min, s.max])).toEqual(zoomed.map(s => [true, s.min, s.max]));
    // reset on the second chart resets both
    if (toolbar) {
        // the toolbar's reset button (its click handler, as the canvas icon calls it)
        await charts.nth(1).evaluate(el => {
            const chart = /** @type {any} */ (el)._chart.chart;
            chart.getOption().toolbox[0].feature.myResetZoom.onclick(chart.getModel(), { dispatchAction: (/** @type {any} */ a) => chart.dispatchAction(a) });
        });
    } else {
        await charts.nth(1).locator('.reset-zoom').click();
    }
    await expect.poll(async () => (await state()).map(s => s.zoomed)).toEqual([false, false]);
    const after = await state();
    expect(after[0].max - after[0].min).toBe(before[0].max - before[0].min);
    expect(after[1].min).toBe(after[0].min);
    await expectNoErrors(page);
});
