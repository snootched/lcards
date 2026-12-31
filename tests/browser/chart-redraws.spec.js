/**
 * Chart redraws (2026-11-17, perf review item 13). The fetcher delivers every
 * changed series in one loop (a flush; the minute tick that moves a rolling window
 * to now, so the chart follows real time with no new data). Each delivery updated
 * the chart twice (the window, then the series): a chart of four series drew eight
 * times a minute while idle. Now once per flush (one ChartHost.setOption).
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors, cardErrors } from './support.js';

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

test('a cursor that follows a console key moves its line alone: the chart is not drawn again', async ({ page }) => {
    await mountCase(page, 'chart-four-series', { width: '600', height: '300' });
    await page.waitForFunction(() => window.__card?._chartReady && window.__card?._dataArrived, null, { timeout: 15000 });
    await page.evaluate(() => {
        const w = /** @type {any} */ (window);
        w.lcards.core.consoleStateService.set('bridge', { 'time.offset_h': -2 });
        w.__reconfigure({ ...JSON.parse(JSON.stringify(w.__card._rawConfig ?? w.__card.config)), console: 'bridge', cursor: { offset: { map_range: { key: 'time.offset_h', default: 0 } }, color: 'red' } });
    });
    const line = () => page.evaluate(() => {
        const card = /** @type {any} */ (window).__card;
        const s = card._chart?.chart?.getOption()?.series?.find((/** @type {any} */ x) => x?.id === 'lcards-cursor');
        // (the lines that hold data: a list slot left empty is not a line)
        return s ? { at: s.markLine.data[0].xAxis, series: card._chart.chart.getOption().series.filter((/** @type {any} */ x) => x && x.id !== 'lcards-cursor' && (x.data?.length ?? 0) > 0).length, color: s.markLine.lineStyle.color } : null;
    });
    await expect.poll(async () => (await line())?.at, { timeout: 15_000 }).toBeTruthy();
    await page.waitForTimeout(1200);
    const first = await line();
    // two hours before now, on the chart's own clock (the window's end is now)
    const end = await page.evaluate(() => /** @type {any} */ (window).__card._chart.chart.getOption().xAxis[0].max);
    expect(Math.abs((end - first.at) - 2 * 3_600_000)).toBeLessThan(120_000);
    expect(first.color).toMatch(/^(red|#ff0000|rgb\(255, ?0, ?0\))$/i);
    // the key moves (a timeline that plays): the line follows, with one small merge each time and no redraw
    await page.evaluate(() => {
        const host = /** @type {any} */ (window).__card._chart;
        /** @type {any} */ (window).__calls = [];
        const o = host.setOption.bind(host);
        host.setOption = (/** @type {any[]} */ ...a) => { /** @type {any} */ (window).__calls.push(Object.keys(a[0]).join(',') + (a[1]?.replace ? ':replace' : '')); return o(...a); };
        const patch = host.patch.bind(host);
        host.patch = (/** @type {any} */ option) => { /** @type {any} */ (window).__calls.push(`patch:${Object.keys(option).join(',')}`); return patch(option); };
        /** @type {any} */ (window).__moves = /** @type {any} */ (window).__card._cursorMoves;
    });
    for (const hours of [-3, -4, -5]) {
        await page.evaluate((h) => /** @type {any} */ (window).lcards.core.consoleStateService.set('bridge', { 'time.offset_h': h }), hours);
        await page.waitForTimeout(350);
    }
    await expect.poll(async () => { const l = await line(); return Math.round((end - l.at) / 3_600_000); }, { timeout: 5000 }).toBe(5);
    const calls = await page.evaluate(() => /** @type {any} */ (window).__calls);
    expect(calls.length).toBeGreaterThanOrEqual(1);
    expect(calls.every((c) => c === 'patch:series'), calls.join(' | ')).toBe(true);
    // every line that had data still has it
    expect(first.series).toBe(4);
    expect((await line()).series).toBe(4);
    expect(await page.evaluate(() => /** @type {any} */ (window).__card._cursorMoves - /** @type {any} */ (window).__moves)).toBeGreaterThanOrEqual(1);
    // a change of anything else still draws the chart
    await page.evaluate(() => { const w = /** @type {any} */ (window); w.__calls.length = 0; w.__reconfigure({ ...JSON.parse(JSON.stringify(w.__card._rawConfig ?? w.__card.config)), console: 'bridge', graph_span: '12h', cursor: { offset: { map_range: { key: 'time.offset_h', default: 0 } } } }); });
    await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).__card._chartReady), { timeout: 10_000 }).toBe(true);
    await expectNoErrors(page);
});

test('a span control: the window follows a console key, in the chart that is there, and its series load again', async ({ page }) => {
    await mountCase(page, 'chart-span-key', { width: '600', height: '300' });
    await page.waitForFunction(() => window.__card?._chartReady && window.__card?._dataArrived, null, { timeout: 15000 });
    const view = () => page.evaluate(() => {
        const card = /** @type {any} */ (window).__card;
        const axis = card._chart?.chart?.getOption()?.xAxis?.[0];
        const span = card._fetcher?.span;
        return { hours: span ? Math.round(span.duration / 3_600_000) : null, ahead: span ? Math.round((span.end - Date.now()) / 3_600_000) : null, axis: axis ? Math.round((axis.max - axis.min) / 3_600_000) : null };
    });
    // no span picked yet: the defaults, a day back and two ahead
    await expect.poll(view, { timeout: 10_000 }).toEqual({ hours: 72, ahead: 48, axis: 72 });
    await page.evaluate(() => { /** @type {any} */ (window).__host = /** @type {any} */ (window).__card._chart; /** @type {any} */ (window).__fetcher = /** @type {any} */ (window).__card._fetcher; });
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('span_test', { 'time.span': '10d' }));
    await expect.poll(view, { timeout: 10_000 }).toEqual({ hours: 240, ahead: 192, axis: 240 });
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('span_test', { 'time.span': '24h' }));
    await expect.poll(view, { timeout: 10_000 }).toEqual({ hours: 24, ahead: 18, axis: 24 });
    // the same chart and the same fetcher: nothing was torn down, and the line still has its data
    const kept = await page.evaluate(() => {
        const w = /** @type {any} */ (window);
        return { host: w.__host === w.__card._chart, fetcher: w.__fetcher === w.__card._fetcher, points: (w.__card._seriesPoints?.[0] ?? []).length };
    });
    expect(kept.host).toBe(true);
    expect(kept.fetcher).toBe(true);
    await expect.poll(() => page.evaluate(() => (/** @type {any} */ (window).__card._seriesPoints?.[0] ?? []).length), { timeout: 10_000 }).toBeGreaterThan(0);
    await expectNoErrors(page);
});

test('sources on a console key: no entity behind the key is "No data", not a data source by the source\'s name; an entity draws; one with no values says so', async ({ page }) => {
    /** @type {string[]} */
    const warned = [];
    page.on('console', (m) => { if (/DataSource .* not found/.test(m.text())) warned.push(m.text()); });
    await mountCase(page, 'chart-source-key', { width: '600', height: '300' });
    const write = (/** @type {any} */ value) => page.evaluate((v) => /** @type {any} */ (window).lcards.core.consoleStateService.set('source_key_test', { 'place.sensor': v }), value);
    const card = page.locator('lcards-chart');
    // the key has no value: nothing to draw, said quietly (not the "add a series" picture of a chart still to set up)
    await expect(card.locator('.chart-empty[data-empty="entity"]')).toHaveText('No data');
    await expect(card.locator('.chart-placeholder')).toHaveCount(0);
    // a word that is not an entity id (a place with no weather entity): the same
    await write('none');
    await page.waitForTimeout(2600);
    await expect(card.locator('.chart-empty[data-empty="entity"]')).toHaveText('No data');
    expect(warned).toEqual([]);
    // an entity: the chart draws it
    await write('sensor.demo_temperature');
    await page.waitForFunction(() => window.__card?._chartReady && window.__card?._dataArrived, null, { timeout: 15000 });
    await expect(card.locator('.chart-empty')).toHaveCount(0);
    expect(await page.evaluate(() => /** @type {any} */ (window).__card._seriesPoints[0].length)).toBeGreaterThan(0);
    // nothing recorded in the window (the harness has history for every entity, so the series is handed an
    // empty answer): the chart stays, and says there is no data, after a moment
    const points = await page.evaluate(() => { const c = /** @type {any} */ (window).__card; const kept = c._seriesPoints[0]; c._onSeriesUpdate(0, []); return kept; });
    await expect(card.locator('.chart-empty')).toHaveCount(0);
    await expect(card.locator('.chart-empty[data-empty="values"]')).toHaveText('No data', { timeout: 8000 });
    await expect(card.locator('.chart-container')).toHaveCount(1);
    // values again: the note goes at once
    await page.evaluate((kept) => /** @type {any} */ (window).__card._onSeriesUpdate(0, kept), points);
    await expect(card.locator('.chart-empty')).toHaveCount(0, { timeout: 2000 });
    await expectNoErrors(page);
});

test('a chart with no size yet (a closed pane) whose key loses its entity and gets one again still draws when it opens', async ({ page }) => {
    await mountCase(page, 'chart-source-key', { width: '600', height: '300' });
    const set = (/** @type {any} */ keys) => page.evaluate((k) => /** @type {any} */ (window).lcards.core.consoleStateService.set(/** @type {any} */ (window).__card.config.console, k), keys);
    const shut = (/** @type {boolean} */ yes) => page.evaluate((y) => { /** @type {any} */ (document.querySelector('#mount')).style.display = y ? 'none' : ''; }, yes);
    await shut(true);
    await set({ 'place.sensor': 'none' });
    await page.waitForTimeout(300);
    await set({ 'place.sensor': 'sensor.demo_temperature' });
    // closed: it waits for its container's size
    await expect.poll(() => page.evaluate(() => !!(/** @type {any} */ (window).__card._sizeWait)), { timeout: 8000 }).toBe(true);
    await set({ 'place.sensor': 'none' });
    await page.waitForTimeout(500);
    await set({ 'place.sensor': 'sensor.demo_temperature' });
    await page.waitForTimeout(1500);
    await shut(false);
    await page.waitForFunction(() => /** @type {any} */ (window).__card?._chartReady, null, { timeout: 8000 });
    // (shown from one moment to the next, the browser reports a size that changed within a frame: a notice, no error)
    expect((await cardErrors(page)).filter((e) => !/ResizeObserver loop/.test(e))).toEqual([]);
});

test('a pane of several lines: a series is drawn while its switch is on, the chart counts them, and its plot says its range and where its data ends', async ({ page }) => {
    await mountCase(page, 'chart-four-series', { width: '600', height: '300' });
    await page.waitForFunction(() => window.__card?._chartReady && window.__card?._dataArrived, null, { timeout: 15000 });
    await page.evaluate(() => {
        const w = /** @type {any} */ (window);
        const raw = JSON.parse(JSON.stringify(w.__card._rawConfig ?? w.__card.config));
        w.__reconfigure({
            ...raw, console: 'deck_test', count_key: 'chart.shown',
            // (each series on a switch of its own; the cursor on a key)
            sources: raw.sources.map((/** @type {any} */ s, /** @type {number} */ i) => ({ ...s, visible: { when: { key: `show.${i}`, state: true, default: true } } })),
            cursor: { offset: { map_range: { key: 'time.offset_h', default: 0 } } },
            style: { legend: { show: true, position: 'inside', show_icon: false }, yaxis: { labels: { show: false }, show_range: true } }
        });
    });
    const state = () => page.evaluate(() => {
        const w = /** @type {any} */ (window);
        const option = w.__card._chart?.chart?.getOption();
        if (!option) return null;
        const notes = Object.fromEntries((option.graphic?.[0]?.elements ?? []).filter((/** @type {any} */ e) => /^lcards-note-/.test(e.id ?? '')).map((/** @type {any} */ e) => [e.id, e.style?.text]));
        return {
            lines: option.series.filter((/** @type {any} */ x) => x && x.id !== 'lcards-cursor' && (x.data?.length ?? 0) > 0).length,
            legend: (option.legend?.[0]?.data ?? []).map((/** @type {any} */ d) => (typeof d === 'string' ? d : d.name)),
            icon: option.legend?.[0]?.icon, coloured: (option.legend?.[0]?.data ?? []).every((/** @type {any} */ d) => typeof d === 'object' && !!d.textStyle?.color),
            notes, count: w.lcards.core.consoleStateService.get('deck_test', 'chart.shown'), axisLabels: option.yAxis?.[0]?.axisLabel?.show
        };
    });
    const set = (/** @type {Record<string, any>} */ values) => page.evaluate((v) => /** @type {any} */ (window).lcards.core.consoleStateService.set('deck_test', v), values);
    // all four drawn and counted; the names have no mark beside them and each is in its line's colour
    await expect.poll(async () => (await state())?.lines, { timeout: 15_000 }).toBe(4);
    const all = await state();
    expect([all.count, all.legend, all.icon, all.coloured, all.axisLabels]).toEqual([4, ['Inside', 'Outside', 'Humidity', 'Level'], 'none', true, false]);
    // the scale's range in the plot's corner, in place of the axis numbers
    expect(all.notes['lcards-note-range']).toMatch(/^-?[\d.,]+ TO -?[\d.,]+/);
    expect(all.notes['lcards-note-no-data']).toBeUndefined();
    // a switch takes one line out, with its name; the count follows
    await set({ 'show.1': false });
    await expect.poll(async () => (await state()).lines, { timeout: 5000 }).toBe(3);
    expect([(await state()).count, (await state()).legend]).toEqual([3, ['Inside', 'Humidity', 'Level']]);
    await set({ 'show.0': false, 'show.2': false, 'show.3': false });
    await expect.poll(async () => (await state()).count, { timeout: 5000 }).toBe(0);
    await set({ 'show.0': true, 'show.1': true });
    await expect.poll(async () => (await state()).lines, { timeout: 5000 }).toBe(2);
    expect((await state()).count).toBe(2);
    // a line with nothing in the window is not counted, once that has settled; its value counts at once
    const kept = await page.evaluate(() => { const c = /** @type {any} */ (window).__card; const p = c._seriesPoints[1]; c._onSeriesUpdate(1, []); return p; });
    expect((await state()).count).toBe(2);
    await expect.poll(async () => (await state()).count, { timeout: 5000 }).toBe(1);
    // nor is one whose groups hold no value (group_by with fill: 'null')
    await page.evaluate((p) => /** @type {any} */ (window).__card._onSeriesUpdate(1, p), kept);
    await expect.poll(async () => (await state()).count, { timeout: 1000 }).toBe(2);
    await page.evaluate(() => /** @type {any} */ (window).__card._onSeriesUpdate(1, [{ t: Date.now() - 7_200_000, v: null }, { t: Date.now() - 3_600_000, v: null }]));
    await expect.poll(async () => (await state()).count, { timeout: 5000 }).toBe(1);
    await page.evaluate((p) => /** @type {any} */ (window).__card._onSeriesUpdate(1, p), kept);
    await expect.poll(async () => (await state()).count, { timeout: 1000 }).toBe(2);
    // the cursor past the last point: the plot says where its data ends; back inside it says nothing
    await set({ 'time.offset_h': 2 });
    await expect.poll(async () => (await state()).notes['lcards-note-no-data'] ?? '', { timeout: 5000 }).toMatch(/^NO DATA PAST [A-Z]{3} \d+ \d\d:\d\d$/);
    // (the note ends before the cursor's line, which ran through it at the plot's edge, 2026-12-28)
    const [noteRight, line] = await page.evaluate(() => { const h = /** @type {any} */ (window).__card._chart; const e = h.chart.getOption().graphic[0].elements.find((/** @type {any} */ x) => x.id === 'lcards-note-no-data'); return [e.x, h.chart.convertToPixel({ xAxisIndex: 0 }, h._cursorTime)]; });
    expect(noteRight).toBeLessThan(line);
    // (and a linked chart's hover shows no crosshair there: the host says the time is past its data)
    expect(await page.evaluate(() => { const h = /** @type {any} */ (window).__card._chart; const d = h._dataWindow; return [h.pastData(d.max + 2 * 3600000), h.pastData((d.min + d.max) / 2), h.pastData(d.min - 2 * 3600000)]; })).toEqual([true, false, true]);
    await set({ 'time.offset_h': -1 });
    await expect.poll(async () => (await state()).notes['lcards-note-no-data'], { timeout: 5000 }).toBeUndefined();
    await expectNoErrors(page);
});

test('count_key counts names: a record and its forecast are one, and the arrows under a line are none', async ({ page }) => {
    await mountCase(page, 'chart-four-series', { width: '600', height: '300' });
    await page.waitForFunction(() => window.__card?._chartReady && window.__card?._dataArrived, null, { timeout: 15000 });
    await page.evaluate(() => {
        const w = /** @type {any} */ (window);
        const raw = JSON.parse(JSON.stringify(w.__card._rawConfig ?? w.__card.config));
        const as = [{ name: 'WIND' }, { name: 'WIND' }, { name: 'GUSTS' }, { name: 'DIRECTION', type: 'arrows' }];
        w.__reconfigure({ ...raw, console: 'count_test', count_key: 'chart.shown', sources: raw.sources.map((/** @type {any} */ s, /** @type {number} */ i) => ({ ...s, ...as[i], visible: { when: { key: `show.${i}`, state: true, default: true } } })) });
    });
    const count = () => page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.get('count_test', 'chart.shown'));
    await expect.poll(count, { timeout: 15_000 }).toBe(2);
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('count_test', { 'show.2': false }));
    await expect.poll(count, { timeout: 5000 }).toBe(1);
    // (and since when: the first value drawn, in hours from now)
    const from = await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.get('count_test', 'chart.shown.from_h'));
    expect(from).toBeLessThan(0);
    expect(from).toBeGreaterThan(-24 * 30);
    await expectNoErrors(page);
});

test('the one note a plot has is drawn (ECharts threw on the other one, which was never there, and drew neither)', async ({ page }) => {
    await mountCase(page, 'chart-four-series', { width: '600', height: '300' });
    await page.waitForFunction(() => window.__card?._chartReady && window.__card?._dataArrived, null, { timeout: 15000 });
    await page.evaluate(() => {
        const w = /** @type {any} */ (window);
        const raw = JSON.parse(JSON.stringify(w.__card._rawConfig ?? w.__card.config));
        w.__reconfigure({ ...raw, console: 'note_test', cursor: { offset: { map_range: { key: 'time.offset_h', default: 0 } } } });
        w.lcards.core.consoleStateService.set('note_test', { 'time.offset_h': 5 });
    });
    // (what ECharts draws, not what its option says)
    const drawn = () => page.evaluate(() => (/** @type {any} */ (window).__card._chart?.chart?.getZr().storage.getDisplayList(true) ?? []).map((/** @type {any} */ d) => d.parent?.style?.text ?? '').filter((/** @type {string} */ t) => /^NO DATA PAST/.test(t)).length);
    await expect.poll(drawn, { timeout: 10_000 }).toBe(1);
    await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.set('note_test', { 'time.offset_h': -1 }));
    await expect.poll(drawn, { timeout: 5000 }).toBe(0);
    await expectNoErrors(page);
});
