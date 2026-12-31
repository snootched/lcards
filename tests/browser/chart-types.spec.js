/**
 * Every chart type renders in the built bundle (2026.12.1, Apache ECharts):
 * its chunk loads, the chart draws with no errors, and what it draws is that
 * type. Mounted on the chart-line fixture and reconfigured per type.
 */
import { test, expect } from '@playwright/test';
import { mountCase, chartOption, chartReady, expectNoErrors } from './support.js';

const three = [
    { entity: 'sensor.demo_temperature', name: 'Toronto' },
    { entity: 'sensor.demo_humidity', name: 'Humidity' },
    { entity: 'sensor.demo_outdoor_temperature', name: 'Outside' }
];
const grouped = (func) => [{ entity: 'sensor.demo_temperature', name: 'Temperature', group_by: { func, duration: '1h' } }];

/** [chart_type, sources, the ECharts series type its first series draws] */
const CASES = [
    ['line', three, 'line'],
    ['area', three.slice(0, 2), 'line'],
    ['column', grouped('avg'), 'bar'],
    ['bar', grouped('avg'), 'bar'],
    ['scatter', three.slice(0, 1), 'scatter'],
    ['pie', three, 'pie'],
    ['donut', three, 'pie'],
    ['polarArea', three, 'pie'],
    ['radialBar', three, 'gauge'],
    ['radar', three, 'radar'],
    ['heatmap', three, 'custom'],
    ['treemap', three, 'treemap'],
    ['rangeBar', [{ entity: 'climate.demo_hall', name: 'Hall' }], 'custom'],
    ['rangeArea', grouped('minmax'), 'line'],
    ['candlestick', grouped('ohlc'), 'candlestick'],
    ['boxPlot', grouped('box'), 'boxplot'],
    ['calendar', [{ entity: 'sensor.demo_power', name: 'Power', statistics: { type: 'mean', period: 'day' } }], 'heatmap'],
    ['sankey', [
        { entity: 'sensor.demo_power', name: 'Solar', feeds: 'House' },
        { entity: 'sensor.demo_temperature', name: 'Grid', feeds: 'House' },
        { entity: 'sensor.demo_humidity', name: 'Kitchen', part_of: 'House' }
    ], 'sankey'],
    ['gauge', [{ entity: 'sensor.demo_humidity', name: 'Humidity', color: { 'above:70': '#cc6666', default: '#9999ff' } }], 'gauge'],
    ['barRace', three, 'bar'],
    ['polarBar', three.slice(0, 1), 'bar'],
    ['sunburst', [
        { entity: 'sensor.demo_power', name: 'Kitchen', path: ['Ground', 'Kitchen'] },
        { entity: 'sensor.demo_humidity', name: 'Office', path: ['Upstairs', 'Office'] }
    ], 'sunburst'],
    ['themeRiver', three.map(s => ({ ...s, group_by: { duration: '30min' } })), 'themeRiver'],
    ['bar3D', three.slice(0, 1), 'bar3D'],
    ['surface', three.slice(0, 1), 'surface'],
    ['scatter3D', three, 'scatter3D']
];

/** Chart types echarts-gl draws in WebGL. */
const GL = new Set(['bar3D', 'surface', 'scatter3D']);

/** Chart types that need days of history. */
const LONG = new Set(['calendar', 'polarBar', 'bar3D', 'surface']);

for (const [type, sources, drawn] of CASES) {
    test(`${type}: draws`, async ({ page }) => {
        const card = await mountCase(page, 'chart-line', { width: '600', height: '300' });
        await page.evaluate((c) => window.__reconfigure({ type: 'custom:lcards-chart', ...c }), { chart_type: type, sources, graph_span: type === 'calendar' ? '90d' : (LONG.has(type) ? '7d' : '12h') });
        await chartReady(card);
        const option = await chartOption(card);
        expect(option.series[0].type).toBe(drawn);
        // something is on the canvas: more than the background (3D bars draw in WebGL, outside it)
        if (!GL.has(type)) await expect.poll(() => card.evaluate(el => /** @type {any} */ (el)._chart.chart.getZr().storage.getDisplayList(true).length)).toBeGreaterThan(3);
        // a WebGL canvas (a 2D context can't be had from it)
        else await expect.poll(() => card.evaluate(el => [...el.shadowRoot.querySelectorAll('.chart-container canvas')].filter(c => c.getContext('2d') === null).length)).toBeGreaterThan(0);
        await expectNoErrors(page);
    });
}

// chart_variant (2026.12): a fixture each, the variant's own series type drawn
for (const [fixture, drawn, check] of /** @type {Array<[string, string, (option: any) => void]>} */ ([
    ['chart-wind-rose', 'bar', (o) => {
        // a stacked bar per speed range round 16 directions, north centred at the top
        expect(o.series.length).toBe(5);
        expect(o.angleAxis[0].data.length).toBe(16);
        expect(o.angleAxis[0].startAngle).toBeCloseTo(90 + 180 / 16);
        expect(o.series.every((/** @type {any} */ s) => s.coordinateSystem === 'polar' && s.stack === 'speeds')).toBe(true);
        const total = o.series.flatMap((/** @type {any} */ s) => s.data).reduce((/** @type {number} */ a, /** @type {number} */ b) => a + b, 0);
        expect(total).toBeGreaterThan(0.5);
        expect(total).toBeLessThanOrEqual(1.0001);
    }],
    ['chart-chord', 'chord', (o) => {
        expect(o.series[0].data.map((/** @type {any} */ d) => d.name)).toEqual(expect.arrayContaining(['Grid', 'Solar', 'House', 'Kitchen', 'Office']));
        expect(o.series[0].links.length).toBeGreaterThan(3);
    }]
])) {
    test(`${fixture}: draws`, async ({ page }) => {
        const card = await mountCase(page, fixture, { width: '600', height: '360' });
        await chartReady(card);
        const option = await chartOption(card);
        expect(option.series[0].type).toBe(drawn);
        check(option);
        await expect.poll(() => card.evaluate(el => /** @type {any} */ (el)._chart.chart.getZr().storage.getDisplayList(true).length)).toBeGreaterThan(3);
        await expectNoErrors(page);
    });
}

test('switching the variant on a live card loads the new family and leaves one live chart', async ({ page }) => {
    const card = await mountCase(page, 'chart-chord', { width: '600', height: '360' });
    await chartReady(card);
    const config = await card.evaluate(el => /** @type {any} */ (el).config);
    const reconfigure = (/** @type {string|undefined} */ variant) => page.evaluate(([c, v]) => window.__reconfigure({ ...c, chart_variant: v }), [config, variant]);
    await reconfigure('flow');
    await chartReady(card);
    await expect.poll(async () => (await chartOption(card)).series[0].type).toBe('sankey');
    await reconfigure('chord');
    await chartReady(card);
    await expect.poll(async () => (await chartOption(card)).series[0].type).toBe('chord');
    // one chart: one canvas (ECharts' tooltip box is a div beside it)
    expect(await card.evaluate(el => el.shadowRoot.querySelectorAll('.chart-container canvas').length)).toBe(1);
    await expectNoErrors(page);
});

test('a wind rose\'s cursor: a mark at the rim that turns with the time, without the chart being drawn again', async ({ page }) => {
    const card = await mountCase(page, 'chart-wind-rose', { width: '600', height: '360' });
    await chartReady(card);
    const config = await card.evaluate(el => /** @type {any} */ (el).config);
    await page.evaluate((c) => window.__reconfigure({ ...c, console: 'rose', cursor: { offset: { map_range: { key: 't', default: 0, smooth: 0 } } } }), config);
    const mark = () => page.evaluate(() => {
        const c = /** @type {any} */ (window).__card, m = c._chart?.chart?.getOption()?.graphic?.[0]?.elements?.find((/** @type {any} */ g) => g.id === 'lcards-wind-mark');
        return m ? [m.scaleX, Number(((-m.rotation * 180) / Math.PI).toFixed(3))] : null;
    });
    // (where the recorded wind blew from at that time)
    const recorded = (/** @type {number} */ hours) => page.evaluate((h) => { const t = Date.now() + h * 3_600_000; return Number(/** @type {any} */ (window).__card._seriesPoints[0].filter((/** @type {any} */ p) => p.t <= t).at(-1).v.toFixed(3)); }, hours);
    await expect.poll(async () => JSON.stringify(await mark())).toBe(JSON.stringify([1, await recorded(0)]));
    const before = await page.evaluate(() => /** @type {any} */ (window).__card._cursorMoves);
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('rose', { t: -30 }));
    await expect.poll(async () => JSON.stringify(await mark())).toBe(JSON.stringify([1, await recorded(-30)]));
    expect(await page.evaluate(() => /** @type {any} */ (window).__card._cursorMoves)).toBeGreaterThan(before);
    // nothing says where the wind of an entity will blow from
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('rose', { t: 12 }));
    await expect.poll(async () => (await mark())?.[0]).toBe(0);
    await expectNoErrors(page);
});

test('a wind rose with one source says it needs two', async ({ page }) => {
    const card = await mountCase(page, 'chart-wind-rose', { width: '600', height: '360' });
    await chartReady(card);
    const config = await card.evaluate(el => /** @type {any} */ (el).config);
    await page.evaluate((c) => window.__reconfigure({ ...c, sources: c.sources.slice(0, 1) }), config);
    await expect(card.locator('.chart-error')).toContainText('needs two series');
});

// Line and bar extras (2026.12): their series types load on demand
test('live point and end labels draw on a line chart', async ({ page }) => {
    const card = await mountCase(page, 'chart-live-end', { width: '600', height: '360' });
    await chartReady(card);
    const o = await chartOption(card);
    expect(o.series.filter((/** @type {any} */ s) => s.type === 'effectScatter').map((/** @type {any} */ s) => s.id)).toEqual(['s0-live', 's1-live']);
    expect(o.series.find((/** @type {any} */ s) => s.id === 's0').endLabel.show).toBe(true);
    await expectNoErrors(page);
});

test('segmented columns draw as blocks on a time axis', async ({ page }) => {
    const card = await mountCase(page, 'chart-segments', { width: '600', height: '360' });
    await chartReady(card);
    const o = await chartOption(card);
    expect(o.series[0].type).toBe('pictorialBar');
    // blocks on the canvas: many more elements than one bar per hour
    await expect.poll(() => card.evaluate(el => /** @type {any} */ (el)._chart.chart.getZr().storage.getDisplayList(true).length)).toBeGreaterThan(60);
    // cut at the plot area like a plain bar: the oldest bucket starts before the
    // window and slides further left as time passes, over the axis labels
    const clipped = await card.evaluate((el) => {
        const chart = /** @type {any} */ (el)._chart.chart;
        const view = chart.getViewOfSeriesModel(chart.getModel().getSeriesByIndex(0));
        const clip = view.group.getClipPath();
        const grid = chart.getModel().getComponent('grid').coordinateSystem.getRect();
        return clip ? { x: Math.round(clip.shape.x), left: Math.round(grid.x) } : null;
    });
    expect(clipped, 'the segmented series has a clip path').not.toBeNull();
    expect(clipped.x).toBeGreaterThanOrEqual(clipped.left - 1);
    await expectNoErrors(page);
});

test('off screen the chart\'s animations stop (the live point\'s ripple), and start again when it shows', async ({ page }) => {
    const card = await mountCase(page, 'chart-live-end', { width: '600', height: '360' });
    await chartReady(card);
    const paused = () => card.evaluate((el) => !!(/** @type {any} */ (el))._chart.chart.getZr().animation._paused);
    expect(await paused()).toBe(false);
    await card.evaluate((el) => { /** @type {HTMLElement} */ (el).style.transform = 'translateY(5000px)'; });
    await expect.poll(paused).toBe(true);
    await card.evaluate((el) => { /** @type {HTMLElement} */ (el).style.transform = ''; });
    await expect.poll(paused).toBe(false);
});

// effectScatter and pictorialBar are in the base chunk: an ECharts instance builds its layouts
// when it is made, so one loaded later (a rule turning the live point on) drew nothing
test('turning the live point and segments on in an update draws them (a rule patch)', async ({ page }) => {
    const card = await mountCase(page, 'chart-line', { width: '600', height: '300' });
    await chartReady(card);
    const before = await card.evaluate(el => /** @type {any} */ (el)._chart.chart.getZr().storage.getDisplayList(true).length);
    await card.evaluate((el) => {
        const host = /** @type {any} */ (el)._chart;
        const option = host.chart.getOption();
        const first = option.series[0];
        const last = first.data[first.data.length - 1];
        host.setOption({ series: [
            ...option.series,
            { id: 'probe-live', type: 'effectScatter', data: [last], symbolSize: 8 },
            { id: 'probe-blocks', type: 'pictorialBar', symbol: 'rect', symbolRepeat: true, symbolClip: true, symbolSize: ['100%', 6], data: first.data.slice(-3) }
        ] });
    });
    // drawn: more elements on the canvas, no errors
    await expect.poll(() => card.evaluate(el => /** @type {any} */ (el)._chart.chart.getZr().storage.getDisplayList(true).length)).toBeGreaterThan(before + 3);
    await expectNoErrors(page);
});

// split (2026.12): a chart that splits into a small chart per series and joins back
/** The chart's grid rectangles, rounded: '29,18 655x344' each. */
const gridRects = (/** @type {import('@playwright/test').Locator} */ card) => card.evaluate((el) => /** @type {any} */ (el)._chart.chart.getModel().findComponents({ mainType: 'grid' })
    .map((/** @type {any} */ g) => { const r = g.coordinateSystem.getRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; }));

test('split: the chip splits the chart into a cell per series and joins it back', async ({ page }) => {
    const card = await mountCase(page, 'chart-split', { width: '700', height: '420' });
    await chartReady(card);
    const chip = card.locator('.split-toggle');
    await expect(chip).toHaveText('Split');
    // joined: every grid on one box
    expect(new Set(await gridRects(card)).size).toBe(1);
    await chip.click();
    await expect(chip).toHaveText('Join');
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    // split: four cells, two columns
    await expect.poll(async () => new Set(await gridRects(card)).size).toBe(4);
    const titles = await card.evaluate((el) => /** @type {any} */ (el)._chart.chart.getOption().graphic[0].elements
        .filter((/** @type {any} */ g) => String(g.id).startsWith('lcards-split-title')).map((/** @type {any} */ g) => g.style.text));
    expect(titles).toEqual(['Inside', 'Outside', 'Humidity', 'Battery']);
    // the chip sounds like any LCARdS tap (the page-wide listener skips LCARdS cards)
    await page.evaluate(() => {
        const sm = /** @type {any} */ (window).lcards.core.soundManager;
        /** @type {any} */ (window).__played = [];
        sm.play = (/** @type {string} */ type) => { /** @type {any} */ (window).__played.push(type); };
    });
    await chip.click();
    await expect.poll(async () => new Set(await gridRects(card)).size).toBe(1);
    expect(await page.evaluate(() => /** @type {any} */ (window).__played)).toEqual(['card_tap']);
    await expectNoErrors(page);
});

test('split: a button\'s split-chart action and lcards.split_chart reach the chart by its id', async ({ page }) => {
    const card = await mountCase(page, 'chart-split', { width: '700', height: '420' });
    await chartReady(card);
    // a button on the same page with tap_action split-chart
    await page.evaluate(async () => {
        const chart = /** @type {any} */ (document.querySelector('#mount > *'));
        const button = /** @type {any} */ (document.createElement('lcards-button'));
        button.setConfig({ type: 'custom:lcards-button', id: 'split_button', preset: 'lozenge', text: { name: { content: 'Split', show: true } }, tap_action: { action: 'split-chart', card: 'deck_temps', split: 'split' } });
        button.hass = chart.hass;
        button.style.cssText = 'display:block;width:200px;height:60px';
        document.body.appendChild(button);
        await button.updateComplete;
    });
    await page.locator('lcards-button#split_button, body > lcards-button').first().click();
    await expect.poll(async () => new Set(await gridRects(card)).size).toBe(4);
    // lcards.split_chart: the event the integration fires to every open dashboard
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.integrationService._handleLcardsEvent({ action: 'split_chart', card_id: 'deck_temps', split: 'join' }));
    await expect.poll(async () => new Set(await gridRects(card)).size).toBe(1);
    // targeted at another device: this tab doesn't follow
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.integrationService._handleLcardsEvent({ action: 'split_chart', card_id: 'deck_temps', split: 'split', target_device_ids: ['someone-else'] }));
    await page.waitForTimeout(300);
    expect(new Set(await gridRects(card)).size).toBe(1);
    // the registry: a chart with another id is left alone
    expect(await page.evaluate(() => /** @type {any} */ (window).lcards.cards.chart.split('nope'))).toBe(0);
    expect(await page.evaluate(() => /** @type {any} */ (window).lcards.cards.chart.split('deck_temps', 'toggle'))).toBe(1);
    await expect.poll(async () => new Set(await gridRects(card)).size).toBe(4);
    await expectNoErrors(page);
});

test('split: no chip on a chart without split, or with one series', async ({ page }) => {
    const card = await mountCase(page, 'chart-two-series', { width: '600', height: '300' });
    await chartReady(card);
    await expect(card.locator('.split-toggle')).toHaveCount(0);
    const config = await card.evaluate((el) => /** @type {any} */ (el).config);
    await page.evaluate((c) => window.__reconfigure({ ...c, split: {}, sources: c.sources.slice(0, 1) }), config);
    await chartReady(card);
    await expect(card.locator('.split-toggle')).toHaveCount(0);
});

// the heart-monitor tracer (2026-12-13): a run per new value, none on the first draw,
// a plain redraw or the minute tick (the last value carried to now is no new value)
/** How many tracer runs the card has started, and whether one is running now. */
const tracerState = (/** @type {import('@playwright/test').Locator} */ card) => card.evaluate((el) => ({ runs: /** @type {any} */ (el)._tracerLayer?.runs ?? 0, running: !!(/** @type {any} */ (el))._tracerLayer?.running }));

test('tracer: runs when a new value arrives, not on load, a redraw or the minute tick', async ({ page }) => {
    const card = await mountCase(page, 'chart-tracer', { width: '640', height: '360' });
    await chartReady(card);
    await page.waitForTimeout(800);
    expect((await tracerState(card)).runs).toBe(0);
    await card.evaluate((el) => /** @type {any} */ (el)._draw());
    await card.evaluate((el) => /** @type {any} */ (el)._fetcher.refreshSpan());
    await page.waitForTimeout(1500);
    expect((await tracerState(card)).runs).toBe(0);
    // a new value: one run, drawn over the chart, and it ends
    await page.evaluate(() => window.__setState('sensor.demo_temperature', '23.4'));
    await expect.poll(async () => (await tracerState(card)).runs, { timeout: 4000 }).toBe(1);
    // something is drawn on the canvas while it runs
    const painted = await card.evaluate((el) => {
        const canvas = /** @type {HTMLCanvasElement} */ (el.shadowRoot.querySelector('canvas.tracer-layer'));
        const data = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d')).getImageData(0, 0, canvas.width, canvas.height).data;
        let n = 0; for (let k = 3; k < data.length; k += 4) if (data[k] > 0) n++;
        return n;
    });
    expect(painted).toBeGreaterThan(10);
    await expect.poll(async () => (await tracerState(card)).running, { timeout: 4000 }).toBe(false);
    expect((await tracerState(card)).runs).toBe(1);
    await expectNoErrors(page);
});

test('tracer: repeat runs it on a beat with no new values (no chart update), and not off screen', async ({ page }) => {
    const card = await mountCase(page, 'chart-tracer-repeat', { width: '640', height: '360' });
    await chartReady(card);
    await expect.poll(async () => (await tracerState(card)).runs, { timeout: 5000 }).toBeGreaterThan(0);
    // a beat runs the dot only: no chart update
    await card.evaluate((el) => {
        const host = /** @type {any} */ (el)._chart;
        /** @type {any} */ (window).__setOptions = 0;
        const original = host.setOption.bind(host);
        host.setOption = (/** @type {any[]} */ ...args) => { /** @type {any} */ (window).__setOptions++; return original(...args); };
    });
    const before = (await tracerState(card)).runs;
    await expect.poll(async () => (await tracerState(card)).runs, { timeout: 5000 }).toBeGreaterThan(before);
    expect(await page.evaluate(() => /** @type {any} */ (window).__setOptions)).toBe(0);
    // off screen: no runs
    await card.evaluate((el) => { /** @type {HTMLElement} */ (el).style.transform = 'translateY(5000px)'; });
    await page.waitForTimeout(400);
    const held = (await tracerState(card)).runs;
    await page.waitForTimeout(3500);
    expect((await tracerState(card)).runs).toBe(held);
    await expectNoErrors(page);
});

test('a three-spoke radar fills most of a wide card', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 600 });
    const card = await mountCase(page, 'chart-line', { width: '900', height: '312' });
    await page.evaluate((sources) => window.__reconfigure({ type: 'custom:lcards-chart', chart_type: 'radar', sources }), three);
    await chartReady(card);
    const radius = async () => (await chartOption(card)).radar[0].radius;
    await expect.poll(radius).toBeGreaterThan(120); // ECharts' default 75% of half the height: about 117
});

test('switching chart type on a live card loads the new family and draws it', async ({ page }) => {
    const card = await mountCase(page, 'chart-line', { width: '600', height: '300' });
    await chartReady(card);
    await page.evaluate((sources) => window.__reconfigure({ type: 'custom:lcards-chart', chart_type: 'radialBar', sources }), three);
    await chartReady(card);
    await expect.poll(async () => (await chartOption(card)).series[0].type).toBe('gauge');
    await page.evaluate((sources) => window.__reconfigure({ type: 'custom:lcards-chart', chart_type: 'treemap', sources }), three);
    await chartReady(card);
    await expect.poll(async () => (await chartOption(card)).series[0].type).toBe('treemap');
    await expectNoErrors(page);
});

test('configs in quick succession leave one live chart (a stale load never disposes the new chart)', async ({ page }) => {
    const card = await mountCase(page, 'chart-line', { width: '600', height: '300' });
    await page.evaluate(async (sources) => {
        for (const type of ['line', 'column', 'line', 'area', 'line']) {
            window.__reconfigure({ type: 'custom:lcards-chart', chart_type: type, sources });
            await new Promise((resolve) => setTimeout(resolve, 30));
        }
    }, three);
    await chartReady(card);
    expect((await chartOption(card)).series[0].type).toBe('line');
    expect(await card.evaluate(el => el.shadowRoot.querySelectorAll('.chart-container canvas').length)).toBeGreaterThan(0);
    await expectNoErrors(page);
});

test('style.renderer: svg draws the chart as SVG (the SVG renderer chunk loads on demand)', async ({ page }) => {
    const chunk = page.waitForResponse(r => /\/lcards\/chunks\/echarts-svg-[^/]*\.js$/.test(r.url()));
    const card = await mountCase(page, 'chart-line', { width: '600', height: '300' });
    await page.evaluate(() => window.__reconfigure({ type: 'custom:lcards-chart', sources: [{ entity: 'sensor.demo_temperature' }], style: { renderer: 'svg' } }));
    expect((await chunk).status()).toBe(200);
    await chartReady(card);
    await expect.poll(() => card.evaluate(el => el.shadowRoot.querySelectorAll('.chart-container svg path').length)).toBeGreaterThan(3);
    expect(await card.evaluate(el => el.shadowRoot.querySelectorAll('.chart-container canvas').length)).toBe(0);
    await expectNoErrors(page);
});

test.describe('touch', () => {
    test.use({ hasTouch: true, isMobile: true });

    test('a touch drag across a time chart does not zoom it (it scrolls the dashboard)', async ({ page }) => {
        const card = await mountCase(page, 'chart-line', { width: '360', height: '260' });
        await chartReady(card);
        const plot = await card.evaluate(el => {
            const host = /** @type {any} */ (el)._chart;
            const rect = host.plotRect();
            const box = host.el.getBoundingClientRect();
            return { left: box.left + rect.x, top: box.top + rect.y, width: rect.width, height: rect.height };
        });
        const y = plot.top + plot.height / 2;
        const cdp = await page.context().newCDPSession(page);
        const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
        await touch('touchStart', plot.left + plot.width * 0.2);
        for (let i = 1; i <= 8; i++) await touch('touchMove', plot.left + plot.width * (0.2 + i * 0.06));
        await touch('touchEnd', 0);
        await page.waitForTimeout(400);
        expect(await card.evaluate(el => /** @type {any} */ (el)._chart.isZoomed())).toBe(false);
        await expectNoErrors(page);
    });

    test('a vertical swipe over a chart scrolls the page', async ({ page }) => {
        await page.setViewportSize({ width: 400, height: 500 });
        const card = await mountCase(page, 'chart-line', { width: '360', height: '300' });
        await chartReady(card);
        // the harness page doesn't scroll on its own: give it something to scroll
        await page.evaluate(() => {
            for (const el of [document.documentElement, document.body]) Object.assign(el.style, { overflow: 'auto', height: 'auto' });
            const spacer = document.createElement('div');
            spacer.style.height = '3000px';
            document.body.appendChild(spacer);
        });
        const box = await card.boundingBox();
        const x = box.x + box.width / 2;
        const cdp = await page.context().newCDPSession(page);
        const swipe = async (y0) => {
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: Math.round(x), y: y0 }] });
            for (let i = 1; i <= 10; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: Math.round(x), y: y0 - i * 20 }] });
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            await page.waitForTimeout(300);
        };
        // a swipe below the chart scrolls (the control), and so does one over it
        await swipe(470);
        expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(50);
        await page.evaluate(() => window.scrollTo(0, 0));
        await swipe(Math.round(box.y + box.height * 0.9));
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(50);
    });
});

test('treemap: two sources with the same name each show their own value', async ({ page }) => {
    const card = await mountCase(page, 'chart-line', { width: '600', height: '300' });
    await page.evaluate(() => window.__reconfigure({ type: 'custom:lcards-chart', chart_type: 'treemap', sources: [
        { entity: 'sensor.demo_temperature', name: 'Room' },
        { entity: 'sensor.demo_humidity', name: 'Room' }
    ] }));
    await chartReady(card);
    const labels = await card.evaluate(el => /** @type {any} */ (el)._chart.chart.getZr().storage.getDisplayList(true)
        .map((/** @type {any} */ e) => e.getTextContent?.()?.style?.text).filter(Boolean));
    const values = labels.filter(t => t.startsWith('Room')).map(t => t.split('\n')[1]);
    expect(values).toHaveLength(2);
    expect(values[0]).not.toBe(values[1]);
});

test('colours by value and the zoom slider draw (2026.12.1)', async ({ page }) => {
    const card = await mountCase(page, 'chart-line', { width: '600', height: '300' });
    await page.evaluate(() => window.__reconfigure({
        type: 'custom:lcards-chart',
        graph_span: '12h',
        sources: [{ entity: 'sensor.demo_temperature', name: 'Temp', marks: ['min', 'max'], color: { 'above:21': '#ff3333', 'between:20:21': '#ff9900', default: '#5599ff' } }],
        style: { display: { zoom_slider: true } }
    }));
    await chartReady(card);
    const option = await chartOption(card);
    expect(option.visualMap[0].pieces.length).toBe(2);
    expect(option.dataZoom.map((/** @type {any} */ z) => z.type)).toEqual(['inside', 'slider']);
    // the line is drawn in more than one colour
    const strokes = await card.evaluate(el => /** @type {any} */ (el)._chart.chart.getZr().storage.getDisplayList(true)
        .filter((/** @type {any} */ e) => e.type === 'ec-polyline').map((/** @type {any} */ e) => typeof e.style.stroke === 'object' ? 'gradient' : e.style.stroke));
    expect(strokes).toContain('gradient');
    await expectNoErrors(page);
});

test('a 3D chart keeps the camera the user turned it to, and a plain wheel scrolls past it', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    const card = await mountCase(page, 'chart-line', { width: '800', height: '500' });
    await page.evaluate(() => window.__reconfigure({ type: 'custom:lcards-chart', chart_type: 'bar3D', graph_span: '7d', sources: [{ entity: 'sensor.demo_temperature', name: 'T' }] }));
    await chartReady(card);
    const camera = () => card.evaluate((el) => {
        const control = /** @type {any} */ (el)._chart._camera();
        return { alpha: Math.round(control.getAlpha()), beta: Math.round(control.getBeta()), distance: Math.round(control.getDistance()) };
    });
    await expect.poll(camera).toEqual({ alpha: 28, beta: 35, distance: 260 });
    const box = /** @type {{x: number, y: number, width: number, height: number}} */ (await card.boundingBox());
    const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    // many small moves a frame (a fast mouse): the scene still turns by the whole drag,
    // half a turn across the chart's width and a quarter across its height
    const width = await card.evaluate((el) => /** @type {any} */ (el)._chart.chart.getWidth());
    const height = await card.evaluate((el) => /** @type {any} */ (el)._chart.chart.getHeight());
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 200, cy + 120, { steps: 100 });
    await page.mouse.up();
    await page.waitForTimeout(1000);
    const turned = await camera();
    expect(turned.beta).toBeCloseTo(35 - (200 / width) * 180, -0.5);
    expect(turned.alpha).toBeCloseTo(28 + (120 / height) * 90, -0.5);
    // new data redraws the chart: the scene stays where it was turned
    await card.evaluate((el) => /** @type {any} */ (el)._draw());
    await page.waitForTimeout(1200);
    expect(await camera()).toEqual(turned);
    // a plain wheel is the page's; ctrl+wheel zooms the scene
    await page.mouse.wheel(0, -300);
    await page.waitForTimeout(800);
    expect((await camera()).distance).toBe(turned.distance);
    await page.keyboard.down('Control');
    await page.mouse.wheel(0, -300);
    await page.keyboard.up('Control');
    await expect.poll(async () => (await camera()).distance).toBeLessThan(turned.distance);
    await expectNoErrors(page);
});

// echarts-gl picks from offsetX/offsetY (touch events have none), and a tap's click
// found no 2D element and hid the tip: a tap on a 3D chart showed nothing
test.describe('on a touch screen', () => {
    test.use({ hasTouch: true });
    for (const type of ['bar3D', 'surface']) {
        test(`a tap on a ${type} shows the value under it`, async ({ page }) => {
            await page.setViewportSize({ width: 1000, height: 700 });
            const card = await mountCase(page, 'chart-line', { width: '800', height: '500' });
            await page.evaluate((t) => window.__reconfigure({ type: 'custom:lcards-chart', chart_type: t, graph_span: '7d', sources: [{ entity: 'sensor.demo_temperature', name: 'T' }] }), type);
            await chartReady(card);
            await page.waitForTimeout(1000);
            const box = /** @type {{x: number, y: number, width: number, height: number}} */ (await card.boundingBox());
            const shown = () => card.evaluate((el) => {
                const t = [...el.shadowRoot.querySelectorAll('.chart-container div')].find((d) => d.style.position === 'absolute' && d.textContent.trim());
                return t ? { visible: getComputedStyle(t).display !== 'none' && getComputedStyle(t).visibility !== 'hidden' && getComputedStyle(t).opacity !== '0', text: t.textContent } : null;
            });
            // the sample values follow the time of day, so the shape moves: tap near the middle
            // until a tap lands on it (a surface has holes where an hour has no value)
            let tip = null;
            for (const [fx, fy] of [[0.45, 0.5], [0.5, 0.55], [0.55, 0.5], [0.4, 0.55], [0.5, 0.45], [0.6, 0.55]]) {
                await page.touchscreen.tap(box.x + box.width * fx, box.y + box.height * fy);
                await page.waitForTimeout(400);
                tip = await shown();
                if (tip?.visible) break;
            }
            expect(tip?.visible).toBe(true);
            expect(tip?.text).toMatch(/°C/);
            await expectNoErrors(page);
        });
    }

    test.describe('at a fixed time', () => {
        test.use({ timezoneId: 'UTC' });
        // a dot answers only inside its own square (6 px): a finger beside it still finds it.
        // The sample values follow the clock: at 01:50 UTC the first spot found is outside the
        // box round every dot, which claygl tested before asking the dots (CI, 2026-12-22)
        // (and after a resize: echarts-gl draws its dots by turns with two meshes, and only the
        // first one had the wider square)
        for (const resized of [false, true]) test(`a tap beside a 3D scatter dot shows its values${resized ? ', after a resize too' : ''}`, async ({ page }) => {
            await page.clock.install({ time: new Date('2026-12-22T01:50:00Z') });
            await page.setViewportSize({ width: 1000, height: 700 });
            const card = await mountCase(page, 'chart-line', { width: '800', height: '500' });
            // a few dots (half-hour buckets)
            await page.evaluate((sources) => window.__reconfigure({ type: 'custom:lcards-chart', chart_type: 'scatter3D', graph_span: '3h', sources }), three.map((t) => ({ ...t, group_by: { duration: '30min' } })));
            await chartReady(card);
            await page.waitForTimeout(1500);
            if (resized) {
                await card.evaluate((el) => /** @type {any} */ (el)._chart.resize());
                await page.waitForTimeout(500);
            }
            // a dot's place on the screen, from echarts-gl's own projection of it
            const dot = await card.evaluate((el) => {
                const chart = /** @type {any} */ (el)._chart.chart;
                const mesh = chart._chartsViews.find((v) => v?.type === 'scatter3D')._pointsBuilderList[0]._mesh;
                const ndc = mesh._positionNDC;
                const rect = el.shadowRoot.querySelector('.chart-container').getBoundingClientRect();
                const dots = [];
                for (let i = 0; i < ndc.length / 2; i++) dots.push({ x: ((ndc[i * 2] + 1) / 2) * chart.getWidth(), y: ((1 - ndc[i * 2 + 1]) / 2) * chart.getHeight() });
                // 9 px beside a dot and over 6 px from every other: outside every dot's own
                // 6 px square (3 px each way), inside the wider one
                for (const d of dots) {
                    for (const [dx, dy] of [[9, 0], [-9, 0], [0, 9], [0, -9], [9, 9], [-9, 9], [9, -9], [-9, -9]]) {
                        const tap = { x: d.x + dx, y: d.y + dy };
                        if (dots.every((o) => o === d || Math.max(Math.abs(o.x - tap.x), Math.abs(o.y - tap.y)) > 6)) return { x: rect.left + tap.x, y: rect.top + tap.y };
                    }
                }
                return null;
            });
            expect(dot).toBeTruthy();
            await page.touchscreen.tap(dot.x, dot.y);
            await page.waitForTimeout(400);
            const tip = await card.evaluate((el) => {
                const t = [...el.shadowRoot.querySelectorAll('.chart-container div')].find((d) => d.style.position === 'absolute' && d.textContent.trim());
                return t ? { visible: getComputedStyle(t).display !== 'none' && getComputedStyle(t).visibility !== 'hidden' && getComputedStyle(t).opacity !== '0', text: t.textContent } : null;
            });
            expect(tip?.visible).toBe(true);
            expect(tip?.text).toContain('Humidity');
            await expectNoErrors(page);
        });
    });
});

// 2026-12-05: one open-ended colour band (below:10 alone) left ECharts' line gradient with no
// colour stops: "Cannot read properties of undefined (reading 'coord')" and no chart
for (const color of [{ 'below:10': 'var(--lcards-blue)' }, { 'above:15': '#cc6666', default: '#9999ff' }]) {
    test(`a line coloured by one open band draws: ${Object.keys(color).join(', ')}`, async ({ page }) => {
        const card = await mountCase(page, 'chart-line', { width: '600', height: '300' });
        await page.evaluate((c) => window.__reconfigure({ type: 'custom:lcards-chart', chart_type: 'line', sources: [{ entity: 'sensor.demo_temperature', marks: ['min', 'max'], color: c }] }), color);
        await chartReady(card);
        await expect.poll(() => card.evaluate(el => /** @type {any} */ (el)._chart.chart.getZr().storage.getDisplayList(true).length)).toBeGreaterThan(3);
        await expectNoErrors(page);
    });
}
