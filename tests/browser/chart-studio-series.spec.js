/**
 * Chart Studio's series list: Add series shows the new series on the first click
 * and the delete button removes it. The studio used to edit its working config in
 * place, so the list's `config` property never changed and it did not re-render
 * (Add looked dead until a second click showed two; delete only worked in YAML).
 */
import { test, expect } from '@playwright/test';
import { mountCase } from './support.js';

test('add and remove a series in the Chart Studio', async ({ page }) => {
    await mountCase(page, 'chart-line', { height: '300' });
    const counts = await page.evaluate(async () => {
        await customElements.get('lcards-chart').getConfigElement(); // loads the editor chunk
        await customElements.whenDefined('lcards-chart-studio-dialog');
        const studio = /** @type {any} */ (document.createElement('lcards-chart-studio-dialog'));
        studio.config = { type: 'custom:lcards-chart', sources: [{ entity: 'sensor.demo_temperature' }] };
        document.body.appendChild(studio);
        await studio.updateComplete;
        const list = studio.shadowRoot.querySelector('lcards-chart-series-list-editor');
        const series = async () => {
            await studio.updateComplete;
            await list.updateComplete;
            return list.shadowRoot.querySelectorAll('lcards-form-section.series').length;
        };
        const result = { start: await series() };
        list.shadowRoot.querySelector('.header ha-button').click();
        result.afterAdd = await series();
        list.shadowRoot.querySelectorAll('ha-icon-button[slot="header-icons"]')[2].click(); // first series' delete
        result.afterRemove = await series();
        result.config = studio._workingConfig.sources;
        return result;
    });
    expect(counts.start).toBe(1);
    expect(counts.afterAdd).toBe(2);
    expect(counts.afterRemove).toBe(1);
    expect(counts.config).toEqual([{ entity: '' }]);
});

// With no series yet, the new one is index 0, which is already the expanded index,
// so nothing else changed to force a render (the "click twice" half of the bug).
test('the first series appears after one Add click', async ({ page }) => {
    await mountCase(page, 'chart-line', { height: '300' });
    const count = await page.evaluate(async () => {
        await customElements.get('lcards-chart').getConfigElement();
        await customElements.whenDefined('lcards-chart-studio-dialog');
        const studio = /** @type {any} */ (document.createElement('lcards-chart-studio-dialog'));
        studio.config = { type: 'custom:lcards-chart', sources: [] };
        document.body.appendChild(studio);
        await studio.updateComplete;
        const list = studio.shadowRoot.querySelector('lcards-chart-series-list-editor');
        await list.updateComplete;
        list.shadowRoot.querySelector('.header ha-button').click();
        await studio.updateComplete;
        await list.updateComplete;
        return list.shadowRoot.querySelectorAll('lcards-form-section.series').length;
    });
    expect(count).toBe(1);
});

// Every chart type's help panel links to its docs, and the footer Documentation
// button follows the active tab.
test('chart types and tabs link to the chart docs', async ({ page }) => {
    await mountCase(page, 'chart-line', { height: '300' });
    const result = await page.evaluate(async () => {
        await customElements.get('lcards-chart').getConfigElement();
        await customElements.whenDefined('lcards-chart-studio-dialog');
        const studio = /** @type {any} */ (document.createElement('lcards-chart-studio-dialog'));
        studio.config = { type: 'custom:lcards-chart', sources: [{ entity: 'a.a' }, { entity: 'b.b' }] };
        document.body.appendChild(studio);
        await studio.updateComplete;
        const links = {};
        for (const type of ['line', 'radar', 'pie', 'boxPlot']) {
            studio._workingConfig = { ...studio._workingConfig, chart_type: type };
            await studio.updateComplete;
            links[type] = [...studio.shadowRoot.querySelectorAll('lcards-form-section[header="Chart Type"] .info-guide-links a')].map(a => a.getAttribute('href'))
                .find(h => h.includes('/cards/chart/'));
        }
        const tabs = {};
        for (const tab of ['data', 'appearance', 'advanced']) {
            studio._activeTab = tab;
            tabs[tab] = studio._tabDocs();
        }
        // rangeBar is not offered (the card can't build its data yet)
        const html = studio.shadowRoot.innerHTML;
        return { links, tabs, rangeBarOffered: /Range Bar/.test(html), rangeAreaOffered: /Range Area/.test(html) };
    });
    // the chart types page (D2 batch 2)
    expect(result.links.radar).toMatch(/\/cards\/chart\/types\.html$/);
    expect(result.links.boxPlot).toMatch(/\/cards\/chart\/types\.html#range-charts$/);
    expect(result.links.line).toBeTruthy();
    expect(result.rangeAreaOffered).toBe(true);
    expect(result.rangeBarOffered).toBe(false);
    expect(result.links.pie).toBeTruthy();
    expect(result.tabs).toEqual({ data: '/cards/chart/series', appearance: '/cards/chart/styling', advanced: '/cards/chart/styling#raw-echarts-options' });
});

test('Chart Studio appearance tab: gauge and candle sections for their chart types, new ECharts-era fields', async ({ page }) => {
    await mountCase(page, 'chart-line', { height: '300' });
    const sections = await page.evaluate(async () => {
        await customElements.get('lcards-chart').getConfigElement(); // loads the editor chunk
        await customElements.whenDefined('lcards-chart-studio-dialog');
        const open = async (config) => {
            const studio = /** @type {any} */ (document.createElement('lcards-chart-studio-dialog'));
            studio.config = config;
            document.body.appendChild(studio);
            await studio.updateComplete;
            studio._activeTab = 'appearance';
            await studio.updateComplete;
            const headers = [...studio.shadowRoot.querySelectorAll('lcards-form-section')].map(s => s.getAttribute('header'));
            const html = studio.shadowRoot.innerHTML;
            studio.remove();
            return { headers, html };
        };
        const gauge = await open({ type: 'custom:lcards-chart', chart_type: 'radialBar', sources: [{ entity: 'sensor.demo_temperature' }] });
        const candle = await open({ type: 'custom:lcards-chart', chart_type: 'candlestick', sources: [{ entity: 'sensor.demo_temperature', group_by: { func: 'ohlc', duration: '1h' } }] });
        const line = await open({ type: 'custom:lcards-chart', chart_type: 'line', sources: [{ entity: 'sensor.demo_temperature' }] });
        return { gauge: gauge.headers, candle: candle.headers, line: line.headers };
    });
    expect(sections.gauge).toContain('Gauges');
    expect(sections.candle).toContain('Candles');
    expect(sections.line).not.toContain('Gauges');
    expect(sections.line).not.toContain('Candles');
});

/** Open the Chart Studio on a config, on one tab. */
async function openStudio(page, config, tab) {
    await mountCase(page, 'chart-line', { height: '300' });
    await page.evaluate(async ({ config, tab }) => {
        await customElements.get('lcards-chart').getConfigElement();
        await customElements.whenDefined('lcards-chart-studio-dialog');
        const studio = /** @type {any} */ (document.createElement('lcards-chart-studio-dialog'));
        studio.config = config;
        document.body.appendChild(studio);
        await studio.updateComplete;
        studio._activeTab = tab;
        await studio.updateComplete;
        /** @type {any} */ (window).__studio = studio;
    }, { config, tab });
}

/** Section headers on the open tab. */
const sectionHeaders = (page) => page.evaluate(() => [...(/** @type {any} */ (window).__studio.shadowRoot.querySelectorAll('lcards-form-section'))].map((s) => s.header));

// The 3D options, the type sections and the reference lines have studio fields (2026.12.1)
test('the studio shows the 3D options for the 3D chart types', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'surface', sources: [{ entity: 'sensor.demo_temperature' }] }, 'appearance');
    expect(await sectionHeaders(page)).toContain('3D');
    const fields = await page.evaluate(() => [...(/** @type {any} */ (window).__studio.shadowRoot.querySelectorAll('lcards-form-section[header="3D"] ha-selector'))].map((s) => s.label));
    expect(fields).toEqual(['Rows', 'Turn slowly by itself', 'Camera distance', 'Grid lines on the surface']);
    await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        studio._updateConfig('chart_type', 'scatter3D');
        await studio.updateComplete;
    });
    const scatter = await page.evaluate(() => [...(/** @type {any} */ (window).__studio.shadowRoot.querySelectorAll('lcards-form-section[header="3D"] ha-selector'))].map((s) => s.label));
    expect(scatter).toEqual(['Turn slowly by itself', 'Camera distance']);
});

test('each chart type shows its own section', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'gauge', sources: [{ entity: 'sensor.demo_temperature' }] }, 'appearance');
    const seen = {};
    for (const [type, header] of [['gauge', 'Dial'], ['barRace', 'Bar race'], ['sunburst', 'Rings'], ['boxPlot', 'Boxes'], ['line', null]]) {
        await page.evaluate(async (t) => {
            const studio = /** @type {any} */ (window).__studio;
            studio._updateConfig('chart_type', t);
            await studio.updateComplete;
        }, type);
        const headers = await sectionHeaders(page);
        seen[type] = ['Dial', 'Bar race', 'Rings', 'Boxes', '3D'].filter((h) => headers.includes(h));
        expect(seen[type]).toEqual(header ? [header] : []);
    }
});

test('reference lines: add a threshold and a zero line', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'line', sources: [{ entity: 'sensor.demo_temperature' }] }, 'elements');
    expect(await sectionHeaders(page)).toContain('Reference lines');
    const style = await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        const section = studio.shadowRoot.querySelector('lcards-form-section[header="Reference lines"]');
        [...section.querySelectorAll('ha-button')].find((b) => b.textContent.includes('Add threshold')).click();
        await studio.updateComplete;
        const value = section.querySelector('.axis-row ha-selector');
        value.dispatchEvent(new CustomEvent('value-changed', { detail: { value: 25 } }));
        studio._updateConfig('style.zero_line', true);
        await studio.updateComplete;
        return studio._workingConfig.style;
    });
    expect(style.thresholds).toEqual([{ value: 25 }]);
    expect(style.zero_line).toBe(true);
    // a pie has no y axis: no reference lines
    await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        studio._updateConfig('chart_type', 'pie');
        await studio.updateComplete;
    });
    expect(await sectionHeaders(page)).not.toContain('Reference lines');
});

test('the series editor edits a sunburst path and raw options per series', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'sunburst', sources: [{ entity: 'sensor.demo_temperature', path: ['Ground', 'Kitchen'] }] }, 'data');
    const found = await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        const list = studio.shadowRoot.querySelector('lcards-chart-series-list-editor');
        await list.updateComplete;
        const rings = [...list.shadowRoot.querySelectorAll('ha-selector')].filter((s) => s.label === 'Middle ring' || /^Ring \d/.test(s.label));
        const path = { value: rings.map((r) => r.value) };
        const raw = list.shadowRoot.querySelector('lcards-form-section[header="Raw ECharts options"] ha-yaml-editor');
        raw.dispatchEvent(new CustomEvent('value-changed', { detail: { value: { label: { show: true } }, isValid: true } }));
        await studio.updateComplete;
        return { path: path?.value, source: studio._workingConfig.sources[0] };
    });
    expect(found.path).toEqual(['Ground', 'Kitchen']);
    expect(found.source.echarts_options).toEqual({ label: { show: true } });
});

// A new chart starts with its type: after the help (sources and docs links, the user
// 2026-12-05) the type comes first on the Data tab and every tile can be picked before
// there are series (they used to be locked until enough were added)
test('a new chart picks its type first, then adds series that type needs', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', sources: [] }, 'data');
    const r = await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        const tab = studio.shadowRoot.querySelector('.data-tab');
        const sections = [...tab.children].filter((e) => e.tagName === 'LCARDS-FORM-SECTION' || e.tagName === 'LCARDS-CHART-SERIES-LIST-EDITOR');
        const help = sections[0]?.getAttribute('header');
        const first = sections[1];
        const tile = [...studio.shadowRoot.querySelectorAll('.chart-type-card')].find((t) => t.textContent.includes('Sankey'));
        tile.click();
        await studio.updateComplete;
        const info = studio.shadowRoot.querySelector('lcards-form-section[header="Chart Type"]').textContent;
        const list = studio.shadowRoot.querySelector('lcards-chart-series-list-editor');
        list.shadowRoot.querySelector('.header ha-button').click();
        await studio.updateComplete;
        await list.updateComplete;
        return {
            help,
            first: first?.getAttribute('header') ?? first?.tagName,
            type: studio._workingConfig.chart_type,
            next: info.includes('Next, add a series below.'),
            warning: [...list.shadowRoot.querySelectorAll('lcards-message')].map((m) => m.textContent).join(' '),
            fields: [...list.shadowRoot.querySelectorAll('ha-selector')].map((s) => s.label)
        };
    });
    expect(r.help).toMatch(/^Help/);
    expect(r.first).toBe('Chart Type');
    expect(r.type).toBe('sankey');
    expect(r.next).toBe(true);
    // the box name stays with the series; where the box goes is step 2, the board (2026-12-18)
    expect(r.fields).toEqual(expect.arrayContaining(['Box name']));
    expect(r.fields).not.toContain('Part of');
});

// The tester's case (2026-12-05): two power sensors on a sankey. Left alone they stand
// side by side under a total. Since 2026-12-18 the board is the only place for the tree:
// a tap on a box opens its menu, which offers the other boxes (never the box itself or one
// inside it), and the flows list shows the result.
test('sankey: a box is placed from its menu on the board, and the flows show while building', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'sankey', sources: [
        { entity: 'sensor.demo_power', name: 'Outlet 1' },
        { entity: 'sensor.demo_humidity', name: 'Overhead' }
    ] }, 'data');
    const flows = () => page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        await studio.updateComplete;
        return [...studio.shadowRoot.querySelectorAll('.flow-line span:first-child')].map((e) => e.textContent.trim());
    });
    expect(await flows()).toEqual(['Total → Outlet 1', 'Total → Overhead']);
    const r = await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        const menu = [...studio.shadowRoot.querySelectorAll('.chip-menu')].find((m) => /Outlet 1/.test(m.querySelector('.board-chip')?.textContent ?? ''));
        const values = [...menu.querySelectorAll('ha-dropdown-item')].map((i) => i.getAttribute('value'));
        // the board's menu reports a choice as Home Assistant's dropdown does
        menu.dispatchEvent(new CustomEvent('wa-select', { detail: { item: { value: 'part_of:Overhead' } } }));
        await studio.updateComplete;
        return { values, part: studio._workingConfig.sources[0].part_of };
    });
    expect(r.values).toEqual(['part_of:Overhead', 'feeds:Total', 'feeds:Overhead', 'top']);
    expect(r.part).toBe('Overhead');
    expect(await flows()).toEqual(['Overhead → Outlet 1']);
    // Move to the top undoes it
    await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        const menu = [...studio.shadowRoot.querySelectorAll('.chip-menu')].find((m) => /Outlet 1/.test(m.querySelector('.board-chip')?.textContent ?? ''));
        menu.dispatchEvent(new CustomEvent('wa-select', { detail: { item: { value: 'top' } } }));
        await studio.updateComplete;
    });
    expect(await page.evaluate(() => /** @type {any} */ (window).__studio._workingConfig.sources[0])).toEqual({ entity: 'sensor.demo_power', name: 'Outlet 1' });
});

// Found in the 2026-12-05 walkthrough: a Box name typed before the entity turned the series
// into a data source (a series with neither reads as the old format). Since 2026-12-18 the
// series says where its box is in one line, with a way to the board.
test('sankey: a box name before the entity keeps an entity series; the series says where its box is', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'sankey', sources: [] }, 'data');
    const r = await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        const list = studio.shadowRoot.querySelector('lcards-chart-series-list-editor');
        list.shadowRoot.querySelector('.header ha-button').click();
        await studio.updateComplete;
        await list.updateComplete;
        const field = (label) => [...list.shadowRoot.querySelectorAll('ha-selector')].find((s) => s.label === label);
        field('Box name').dispatchEvent(new CustomEvent('value-changed', { detail: { value: 'Grid' } }));
        await studio.updateComplete;
        await list.updateComplete;
        const summary = list.shadowRoot.querySelector('.flow-summary')?.textContent.replace(/\s+/g, ' ').trim();
        let located = null;
        studio.addEventListener('sankey-locate', (e) => { located = e.detail; }, { once: true });
        list.shadowRoot.querySelector('.flow-summary ha-button').click();
        return { source: studio._workingConfig.sources[0], kind: field('Source').value, summary, located };
    });
    expect(r.source).toEqual({ entity: '', name: 'Grid' });
    expect(r.kind).toBe('history');
    expect(r.summary).toMatch(/^At the top/);
    expect(r.located).toEqual({ sourceIndex: 0 });
});

// The walkthrough's blocker: a typed box (Living room) had no place of its own. On the board
// (2026-12-18) its menu places it, renames it (everything in it follows) and deletes it
// (what was in it moves to the top)
test('sankey: a box without a series is placed, renamed and deleted from its menu', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'sankey', sources: [
        { entity: 'sensor.demo_power', name: 'Outlet 1', part_of: 'Living room' },
        { entity: 'sensor.demo_humidity', name: 'Overhead', part_of: 'Living room' }
    ] }, 'data');
    const r = await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        const menuOf = (name) => [...studio.shadowRoot.querySelectorAll('.chip-menu')].find((m) => m.querySelector('.board-chip')?.textContent.trim().startsWith(name));
        const values = [...menuOf('Living room').querySelectorAll('ha-dropdown-item')].map((i) => i.getAttribute('value'));
        // rename and delete confirm in a dialog: the change they make
        studio._changeSankeyBox('Living room', 'Lounge');
        await studio.updateComplete;
        const renamed = studio._workingConfig.sources.map((s) => s.part_of);
        studio._changeSankeyBox('Lounge', null);
        await studio.updateComplete;
        return { values, renamed, deleted: studio._workingConfig.sources.map((s) => s.part_of ?? null) };
    });
    // not the boxes inside it; rename and delete as it has no series of its own
    expect(r.values).not.toContain('part_of:Outlet 1');
    expect(r.values).toEqual(expect.arrayContaining(['top', 'rename', 'delete']));
    expect(r.renamed).toEqual(['Lounge', 'Lounge']);
    expect(r.deleted).toEqual([null, null]);
});

// The walkthrough's gauge blocker: "red below 20 and blue above 80" had no form control
test('colour by value: bands set in the series editor make a colour map (needle gauge)', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'gauge', sources: [{ entity: 'sensor.demo_humidity' }] }, 'data');
    const color = await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        const list = studio.shadowRoot.querySelector('lcards-chart-series-list-editor');
        await list.updateComplete;
        const sel = (label, nth = 0) => [...list.shadowRoot.querySelectorAll('ha-selector')].filter((s) => s.label === label)[nth];
        const fire = async (el, value) => {
            el.dispatchEvent(new CustomEvent('value-changed', { detail: { value } }));
            await studio.updateComplete;
            await list.updateComplete;
        };
        const pick = async (label, nth, value) => {
            const p = [...list.shadowRoot.querySelectorAll('label.field-label')].filter((l) => l.textContent === label)[nth].nextElementSibling;
            p.dispatchEvent(new CustomEvent('value-changed', { detail: { value } }));
            await studio.updateComplete;
            await list.updateComplete;
        };
        await fire(sel('Colour'), 'value');
        // first band: below 20, red
        await fire(sel('Value'), 20);
        await pick('Band colour', 0, 'var(--lcars-red)');
        // second band: above 80, blue
        [...list.shadowRoot.querySelectorAll('ha-button')].find((b) => b.textContent.includes('Add band')).click();
        await list.updateComplete;
        await fire(sel('When', 1), 'above');
        await fire(sel('Value', 1), 80);
        await pick('Band colour', 1, 'var(--lcars-blue)');
        await pick('Other values', 0, 'var(--lcars-orange)');
        return studio._workingConfig.sources[0].color;
    });
    expect(color).toEqual({ 'below:20': 'var(--lcars-red)', 'above:80': 'var(--lcars-blue)', default: 'var(--lcars-orange)' });
});

// Walkthrough batch B: a chart type sets up its series (grouping, statistics, a time span)
test('picking a type and adding series sets up what the type needs', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', sources: [{ entity: 'sensor.demo_power' }] }, 'data');
    const r = await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        const tile = (name) => [...studio.shadowRoot.querySelectorAll('.chart-type-card')].find((t) => t.textContent.includes(name));
        const out = {};
        tile('Candlestick').click();
        await studio.updateComplete;
        out.candle = studio._workingConfig.sources[0].group_by;
        tile('Line').click();
        await studio.updateComplete;
        out.line = studio._workingConfig.sources[0].group_by;
        tile('3D Skyline').click();
        await studio.updateComplete;
        out.span = studio._workingConfig.graph_span;
        tile('Calendar').click();
        await studio.updateComplete;
        const list = studio.shadowRoot.querySelector('lcards-chart-series-list-editor');
        [...list.shadowRoot.querySelectorAll('ha-button')].find((b) => b.textContent.includes('Add series')).click();
        await studio.updateComplete;
        out.calendarSeries = studio._workingConfig.sources[1];
        tile('3D Scatter').click();
        await studio.updateComplete;
        await list.updateComplete;
        out.short = list.shadowRoot.querySelector('.short')?.textContent.trim();
        // the preview redraws after a short pause
        await new Promise((r) => setTimeout(r, 1000));
        await studio.updateComplete;
        // the card's own placeholder for the type, not a generic panel (2026-12-18)
        const card = studio.shadowRoot.querySelector('.preview-mount lcards-chart');
        await card?.updateComplete;
        out.preview = card?.shadowRoot?.querySelector('.placeholder-title')?.textContent.trim();
        return out;
    });
    expect(r.candle).toEqual({ func: 'ohlc', duration: '1h', fill: 'null' });
    expect(r.line).toBeUndefined();
    expect(r.span).toBe('7d');
    expect(r.calendarSeries).toEqual({ entity: '', statistics: { type: 'mean', period: 'day' } });
    expect(r.short).toBe('Add 1 more series');
    expect(r.preview).toBe('3D scatter chart');
});

// Walkthrough 2 blocker: "Add" in the sunburst's path did nothing (the empty new row was dropped)
test('sunburst rings: Add ring keeps the empty ring, suggests names other series use', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'sunburst', sources: [
        { entity: 'sensor.demo_power', path: ['Engineering'] },
        { entity: 'sensor.demo_humidity' }
    ] }, 'data');
    const r = await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        const list = studio.shadowRoot.querySelector('lcards-chart-series-list-editor');
        list._expanded = 1;
        list.requestUpdate();
        await list.updateComplete;
        const card = list.shadowRoot.querySelectorAll('lcards-form-section.series')[1];
        const middle = [...card.querySelectorAll('ha-selector')].find((s) => s.label === 'Middle ring');
        const suggested = middle.selector.select.options.map((o) => o.value);
        middle.dispatchEvent(new CustomEvent('value-changed', { detail: { value: 'Engineering' } }));
        await studio.updateComplete;
        await list.updateComplete;
        [...card.querySelectorAll('ha-button')].find((b) => b.textContent.includes('Add ring')).click();
        await list.updateComplete;
        const rings = [...card.querySelectorAll('ha-selector')].filter((s) => s.label === 'Middle ring' || /^Ring \d/.test(s.label)).length;
        return { suggested, rings, path: studio._workingConfig.sources[1].path };
    });
    expect(r.suggested).toEqual(['Engineering']);
    expect(r.rings).toBe(2);
    expect(r.path).toEqual(['Engineering']);
});

/** Drag with the mouse from one element to another (the drop places show once a drag starts). */
async function mouseDrag(page, from, to) {
    const a = /** @type {{x: number, y: number, width: number, height: number}} */ (await from.boundingBox());
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(a.x + a.width / 2 + 12, a.y + a.height / 2 + 12, { steps: 4 });
    await page.waitForTimeout(150);
    const b = /** @type {{x: number, y: number, width: number, height: number}} */ (await to.boundingBox());
    await page.mouse.move(b.x + b.width / 2, b.y + Math.min(b.height - 4, 16), { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(300);
}

// Batch E (the user, 2026-12-05): series reorder by dragging their handle
test('series: drag a series by its handle to another place', async ({ page }) => {
    // the chart type tiles have pictures (2026-12-05): the list sits lower
    await page.setViewportSize({ width: 1200, height: 5200 });
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'line', sources: [
        { entity: 'sensor.demo_power', name: 'A' }, { entity: 'sensor.demo_humidity', name: 'B' }, { entity: 'sensor.demo_temperature', name: 'C' }
    ] }, 'data');
    await page.evaluate(async () => {
        const list = /** @type {any} */ (window).__studio.shadowRoot.querySelector('lcards-chart-series-list-editor');
        list._expanded = -1;
        list.requestUpdate();
        await list.updateComplete;
    });
    const list = page.locator('lcards-chart-series-list-editor');
    await mouseDrag(page, list.locator('.drag-handle').nth(2), list.locator('.series-slot').nth(0));
    const names = await page.evaluate(() => /** @type {any} */ (window).__studio._workingConfig.sources.map((s) => s.name));
    expect(names).toEqual(['C', 'A', 'B']);
});

// Batch E: the sankey board, boxes dragged into boxes (part of) and onto Fed by (feeds)
test('sankey board: drag series into a box and onto its Fed by', async ({ page }) => {
    // the whole studio in the viewport (the drags use page coordinates); the tiles grew 2026-12-13
    await page.setViewportSize({ width: 1200, height: 5200 });
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'sankey', sources: [
        { entity: 'sensor.demo_power', name: 'Outlet' }, { entity: 'sensor.demo_humidity', name: 'Solar' }
    ], style: { sankey: { boxes: [{ name: 'Living room' }, { name: 'House' }] } } }, 'data');
    const board = page.locator('.sankey-board');
    await board.scrollIntoViewIfNeeded();
    const chip = (name) => board.locator('.board-chip').filter({ hasText: name }).first();
    const box = (name) => board.locator('.board-box').filter({ has: page.locator('.board-box-head .board-chip', { hasText: name }) }).last();
    await mouseDrag(page, chip('Outlet'), box('Living room').locator(':scope > .board-parts'));
    await mouseDrag(page, chip('Living room'), box('House').locator(':scope > .board-parts'));
    await mouseDrag(page, chip('Solar'), box('House').locator(':scope > .board-fed'));
    // a box can't go into one of its own parts
    await mouseDrag(page, chip('House'), box('Living room').locator(':scope > .board-parts'));
    const cfg = await page.evaluate(() => /** @type {any} */ (window).__studio._workingConfig);
    expect(cfg.sources).toEqual([
        { entity: 'sensor.demo_power', name: 'Outlet', part_of: 'Living room' },
        { entity: 'sensor.demo_humidity', name: 'Solar', feeds: 'House' }
    ]);
    expect(cfg.style.sankey.boxes).toEqual([{ name: 'House' }, { name: 'Living room', part_of: 'House' }]);
});

// The user (2026-12-05): a state band on a number (a light's brightness) had nothing to
// compare. "Shade when: its value is in a range" writes a range key into states.
test('state band: shade a range of a number', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'line', sources: [{ entity: 'sensor.demo_temperature' }],
        state_bands: [{ entity: 'sensor.demo_power' }] }, 'data');
    const band = () => page.evaluate(() => /** @type {any} */ (window).__studio._workingConfig.state_bands[0]);
    const pick = (label, value) => page.evaluate(async ([label, value]) => {
        const studio = /** @type {any} */ (window).__studio;
        await studio.updateComplete;
        const section = studio.shadowRoot.querySelector('lcards-form-section[header="State bands"]');
        const sel = [...section.querySelectorAll('ha-selector')].find((s) => s.label === label);
        if (!sel) return false;
        sel.dispatchEvent(new CustomEvent('value-changed', { detail: { value } }));
        await studio.updateComplete;
        return true;
    }, [label, value]);
    expect(await pick('Shade when', 'range')).toBe(true);
    expect(await pick('Value', 50)).toBe(true);
    expect((await band()).states).toEqual(['above:50']);
    expect(await pick('When', 'between')).toBe(true);
    expect(await pick('To', 80)).toBe(true);
    expect((await band()).states).toEqual(['between:50:80']);
    // back to states clears the range
    expect(await pick('Shade when', 'states')).toBe(true);
    expect((await band()).states).toBeUndefined();
});

// The user (2026-12-05): Add state band wrote entity: '' (a schema error in the log
// until an entity was picked), and a band on a light's brightness drew nothing:
// Home Assistant never records it. The picker hides it; YAML that names it is warned.
test('state band: Add starts clean; a light\'s brightness is hidden and explained', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'line', sources: [{ entity: 'sensor.demo_temperature' }] }, 'data');
    const r = await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        const section = () => studio.shadowRoot.querySelector('lcards-form-section[header="State bands"]');
        [...section().querySelectorAll('ha-button')].find((b) => /Add state band/.test(b.textContent)).click();
        await studio.updateComplete;
        const added = structuredClone(studio._workingConfig.state_bands);
        studio._workingConfig = { ...studio._workingConfig, state_bands: [{ entity: 'light.tv', attribute: 'brightness' }] };
        await studio.updateComplete;
        const attr = [...section().querySelectorAll('ha-selector')].find((s) => s.label === 'Attribute');
        return {
            added,
            hidden: attr?.selector?.attribute?.hide_attributes ?? [],
            warning: [...section().querySelectorAll('lcards-message')].map((m) => m.textContent).join(' ')
        };
    });
    expect(r.added).toEqual([{}]);
    expect(r.hidden).toContain('brightness');
    expect(r.warning).toMatch(/doesn't keep a light's brightness/);
});

// the target filter (2026-12-05): a series from a target shows the filter fields with
// the values its entities have; picking one writes filter, clearing it removes filter.
// 2026-12-18: the target's values come first, with a count, then every other value in
// Home Assistant, so a field the target's entities lack (a helper's device class) still offers some
test('bands of a place: a state band takes one in place of its entity, a value band in place of its values', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', sources: [{ entity: 'sensor.demo_temperature' }], state_bands: [{ entity: 'climate.hall', states: ['heat'], opacity: 0.4 }] }, 'data');
    const out = await page.evaluate(async () => {
        const service = await /** @type {any} */ (window).lcards.core.placesService.load();
        await service.load();
        service.replace([{ id: 'home', name: 'Home', entities: [] }]);
        const studio = /** @type {any} */ (window).__studio;
        const settle = async () => { studio.requestUpdate(); await studio.updateComplete; await new Promise((r) => setTimeout(r, 150)); await studio.updateComplete; };
        const all = () => { const deep = (r) => [...r.querySelectorAll('*')].flatMap((e) => [e, ...(e.shadowRoot ? deep(e.shadowRoot) : [])]); return deep(studio.shadowRoot); };
        const pick = (e, value) => e.dispatchEvent(new CustomEvent('value-changed', { detail: { value } }));
        const config = () => structuredClone(studio._workingConfig);
        studio._placesService = undefined;
        await settle();
        const places = () => all().filter((e) => e.hasAttribute('data-band-place'));
        const labels = () => all().filter((e) => e.localName === 'ha-selector').map((e) => e.label);
        pick(places()[0], 'home');
        await settle();
        const nights = [config().state_bands, labels().includes('Write the state on each band')];
        all().find((e) => e.dataset?.action === 'add-value-band').click();
        await settle();
        const added = config().value_bands;
        pick(all().find((e) => e.label === 'To'), 22);
        await settle();
        pick(all().find((e) => e.label === 'Label' && e.helper?.startsWith('Written')), 'COMFORT');
        await settle();
        const typed = config().value_bands;
        pick(places()[1], 'home');
        await settle();
        return { nights, added, typed, normals: config().value_bands };
    });
    expect(out.nights).toEqual([[{ place: 'home', opacity: 0.4 }], false]);
    expect(out.added).toEqual([{ min: 0, max: 10 }]);
    expect(out.typed).toEqual([{ min: 0, max: 22, label: 'COMFORT' }]);
    expect(out.normals).toEqual([{ place: 'home', label: 'COMFORT' }]);
});

test('a target series: the filter fields write filter and the count follows', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'line', sources: [{ target: { area_id: ['lcards_test_engineering', 'lcards_test_bridge'] } }] }, 'data');
    const r = await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        // the harness's hass, with the sample registries (areas, entities)
        studio.hass = /** @type {any} */ (window).__hass;
        await studio.updateComplete;
        const list = studio.shadowRoot.querySelector('lcards-chart-series-list-editor');
        await list.updateComplete;
        const fields = () => [...list.shadowRoot.querySelectorAll('ha-selector')];
        const labels = fields().map((s) => s.label).filter((l) => /^Only these/.test(l));
        const domain = fields().find((s) => s.label === 'Only these domains');
        const offered = domain.selector.select.options;
        domain.dispatchEvent(new CustomEvent('value-changed', { detail: { value: ['input_number'] } }));
        await studio.updateComplete;
        await list.updateComplete;
        const written = structuredClone(studio._workingConfig.sources[0].filter);
        const hint = [...list.shadowRoot.querySelectorAll('.helper-text')].map((e) => e.textContent).join(' ');
        fields().find((s) => s.label === 'Only these domains').dispatchEvent(new CustomEvent('value-changed', { detail: { value: [] } }));
        await studio.updateComplete;
        return { labels, offered, written, hint, cleared: 'filter' in studio._workingConfig.sources[0] };
    });
    expect(r.labels).toEqual(['Only these domains', 'Only these device classes', 'Only these units', 'Only these integrations']);
    const values = r.offered.map((/** @type {any} */ o) => o.value);
    expect(values).toContain('input_number');
    // the target's own values first, labelled with how many entities have them
    const inTarget = r.offered.filter((/** @type {any} */ o) => /in the target$/.test(o.label));
    expect(inTarget.length).toBeGreaterThan(0);
    expect(r.offered.slice(0, inTarget.length)).toEqual(inTarget);
    // then the rest of Home Assistant: more than the target alone has
    expect(values.length).toBeGreaterThan(inTarget.length);
    expect(r.written).toEqual({ domain: 'input_number' });
    expect(r.hint).toMatch(/\d+ of \d+ entities kept as series/);
    expect(r.cleared).toBe(false);
});

// The user (2026-12-05): an area source didn't show on the Flows board, and there was no
// way to say solar feeds everything. The board shows a target's entities (as the chart
// draws them); Top level's Fed by writes feeds: Total; Group by area sets the levels.
test('sankey board: a target\'s entities show; a supply on Top level feeds everything', async ({ page }) => {
    // the whole studio in the viewport (the drags use page coordinates); the tiles grew 2026-12-13
    await page.setViewportSize({ width: 1200, height: 5200 });
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'sankey', sources: [
        { target: { area_id: ['lcards_test_engineering', 'lcards_test_bridge'] } },
        { entity: 'sensor.demo_power', name: 'Solar' }
    ] }, 'data');
    await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        studio.hass = /** @type {any} */ (window).__hass;
        await studio.updateComplete;
    });
    const board = page.locator('.sankey-board');
    await board.scrollIntoViewIfNeeded();
    const chips = await board.locator('.board-chip').allTextContents();
    expect(chips.map((c) => c.trim().split(/\s{2,}|\d/)[0].trim())).toEqual(expect.arrayContaining(['Lcards Test Power', 'Lcards Test Shields', 'Lcards Test Temperature', 'Solar']));
    await mouseDrag(page, board.locator('.board-chip').filter({ hasText: 'Solar' }).first(), board.locator('.board-top > .board-fed'));
    const cfg = await page.evaluate(() => /** @type {any} */ (window).__studio._workingConfig);
    expect(cfg.sources[1]).toEqual({ entity: 'sensor.demo_power', name: 'Solar', feeds: 'Total' });
    // the flows: solar into the total, the total out to each entity
    const lines = await page.locator('.flow-line span:first-child').allTextContents();
    expect(lines.map((l) => l.trim())).toEqual(expect.arrayContaining(['Solar → Total', 'Total → Lcards Test Power']));
    // Group by is a row of pills on the board (2026-12-18)
    await board.locator('.board-group ha-button').filter({ hasText: /^\s*Area\s*$/ }).click();
    expect(await page.evaluate(() => /** @type {any} */ (window).__studio._workingConfig.style.sankey.levels)).toEqual(['area']);
    // now each entity sits under its area box
    await expect(board.locator('.board-box-head .board-chip').filter({ hasText: 'Engineering' })).toHaveCount(1);
});

// The user (2026-12-18): moving one entity of an area series (a lamp, onto another floor)
// moved the whole series, and the floor it came from emptied out. Moving only it leaves
// it out of the target (exclude, Home Assistant's own) and gives it a series of its own
// in its new place; the rest of the area stays where it was.
test('sankey board: one entity of an area series moves on its own', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'sankey', sources: [
        { target: { area_id: ['lcards_test_engineering', 'lcards_test_bridge'] }, sort: 'state' },
        { entity: 'sensor.demo_power', name: 'Solar' }
    ] }, 'data');
    const r = await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        studio.hass = /** @type {any} */ (window).__hass;
        await studio.updateComplete;
        const before = studio._sankeySeries().filter((s) => s.fromTarget).map((s) => s.entity);
        const moved = before[0];
        // "Move only" in the dialog: the split the board makes
        studio._splitFromTarget(0, moved, (s) => ({ ...s, part_of: 'Solar' }));
        await studio.updateComplete;
        const sources = studio._workingConfig.sources;
        return { before, moved, sources, after: studio._sankeySeries().filter((s) => s.fromTarget).map((s) => s.entity) };
    });
    expect(r.before.length).toBeGreaterThan(1);
    expect(r.sources[0].target.exclude).toEqual({ entity_id: [r.moved] });
    expect(r.sources[0].sort).toBe('state');
    expect(r.sources[1]).toEqual({ entity: r.moved, part_of: 'Solar' });
    expect(r.sources[2]).toEqual({ entity: 'sensor.demo_power', name: 'Solar' });
    // the area keeps the rest
    expect(r.after).toEqual(r.before.slice(1));
});

// The user (2026-12-05): renaming the total on the Appearance tab left the supplies
// feeding a new box still called Total; the rename now carries feeds and part_of along
test('sankey: renaming the total keeps what feeds it on Top level', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'sankey', sources: [
        { entity: 'sensor.demo_power', name: 'Kitchen' }, { entity: 'sensor.demo_humidity', name: 'Office' },
        { entity: 'sensor.demo_energy', name: 'Solar', feeds: 'Total' }
    ], style: { sankey: { boxes: [{ name: 'Floor', part_of: 'Total' }] } } }, 'data');
    const cfg = await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        studio._updateConfig('style.sankey.total_name', 'Home');
        studio._updateConfig('style.sankey.total_name', 'House');
        await studio.updateComplete;
        return studio._workingConfig;
    });
    expect(cfg.sources[2].feeds).toBe('House');
    expect(cfg.style.sankey.boxes[0].part_of).toBe('House');
    expect(cfg.style.sankey.total_name).toBe('House');
});

// The user (2026-12-05): (None) in the Background / Foreground colour pickers saved '',
// which failed the colour pattern; an empty colour now removes the key
test('a colour picker set to (None) removes the colour instead of saving an empty one', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'line', sources: [{ entity: 'sensor.demo_temperature' }],
        style: { colors: { background: 'var(--lcars-black)', foreground: 'var(--lcars-white)' } } }, 'data');
    const colors = await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        studio._setNestedValue('style.colors.background', '');
        studio._setNestedValue('style.colors.foreground', null);
        await studio.updateComplete;
        return studio._workingConfig.style.colors;
    });
    expect(colors).toEqual({});
});

// Walkthrough 3 (2026-12-05): a box's first part filled its parts area, so a second
// meter dropped there went inside the first; meters in a box are chips now, and the
// flow list repeated the tree once per supply; the Feeds list started empty
test('sankey board: a second part dropped into a box joins the box; flows list once; Feeds offers the total', async ({ page }) => {
    // the whole studio in the viewport (the drags use page coordinates); the tiles grew 2026-12-13
    await page.setViewportSize({ width: 1200, height: 5200 });
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'sankey', sources: [
        { entity: 'sensor.demo_power', name: 'Console' }, { entity: 'sensor.demo_humidity', name: 'Lighting' },
        { entity: 'sensor.demo_energy', name: 'Grid', feeds: 'Total' }, { entity: 'sensor.demo_battery', name: 'Solar', feeds: 'Total' },
        { entity: 'sensor.demo_temperature', name: 'Climate' }
    ], style: { sankey: { boxes: [{ name: 'Bridge' }] } } }, 'data');
    const board = page.locator('.sankey-board');
    await board.scrollIntoViewIfNeeded();
    const chip = (name) => board.locator('.board-chip').filter({ hasText: name }).first();
    const box = (name) => board.locator('.board-box').filter({ has: page.locator('.board-box-head .board-chip', { hasText: name }) }).last();
    await mouseDrag(page, chip('Console'), box('Bridge').locator(':scope > .board-parts'));
    await mouseDrag(page, chip('Lighting'), box('Bridge').locator(':scope > .board-parts'));
    const cfg = await page.evaluate(() => /** @type {any} */ (window).__studio._workingConfig);
    expect(cfg.sources.slice(0, 2).map((s) => s.part_of)).toEqual(['Bridge', 'Bridge']);
    // each flow once, though two supplies reach the same total
    const lines = (await page.locator('.flow-line span:first-child').allTextContents()).map((l) => l.trim());
    expect(lines.filter((l) => l === 'Bridge → Console')).toHaveLength(1);
    // Feeds in a box's menu: the total first, then the boxes, never another supply
    const options = await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        const menu = [...studio.shadowRoot.querySelectorAll('.chip-menu')].find((m) => m.querySelector('.board-chip')?.textContent.trim().startsWith('Grid'));
        return [...menu.querySelectorAll('ha-dropdown-item')].map((i) => i.getAttribute('value')).filter((v) => v.startsWith('feeds:')).map((v) => v.slice(6));
    });
    expect(options?.[0]).toBe('Total');
    expect(options).toContain('Bridge');
    expect(options).not.toContain('Solar');
});

// chart_variant (2026.12): a type with variants cycles its pictures on hover, with a dot each
test('variant tiles: dots, hover steps through the pictures, the picker writes chart_variant', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'line', sources: [{ entity: 'sensor.demo_temperature' }] }, 'data');
    const tile = page.locator('.chart-type-card[data-type="polarBar"]');
    const current = () => tile.evaluate((t) => t.querySelector('.chart-type-picture.current')?.getAttribute('data-variant'));
    expect(await tile.locator('.variant-dots span').count()).toBe(2);
    expect(await page.locator('.chart-type-card[data-type="line"] .variant-dots').count()).toBe(0);
    expect(await tile.getAttribute('title')).toContain('2 variants');
    expect(await current()).toBe('clock');
    await tile.hover();
    await expect.poll(current, { timeout: 4000 }).toBe('wind_rose');
    await expect.poll(() => tile.evaluate((t) => [...t.querySelectorAll('.variant-dots span')].findIndex((d) => d.classList.contains('current')))).toBe(1);
    // leaving goes back to the chosen variant (the default)
    await page.mouse.move(0, 0);
    await expect.poll(current).toBe('clock');

    // the dots sit under the picture, at its left edge (not over the chart)
    const dots = await tile.evaluate((t) => {
        const pic = /** @type {HTMLElement} */ (t.querySelector('.chart-type-stack')).getBoundingClientRect();
        const row = /** @type {HTMLElement} */ (t.querySelector('.variant-dots')).getBoundingClientRect();
        const first = /** @type {HTMLElement} */ (t.querySelector('.variant-dots span')).getBoundingClientRect();
        return { below: row.top >= pic.bottom, left: Math.abs(first.left - pic.left) };
    });
    expect(dots.below).toBe(true);
    expect(dots.left).toBeLessThan(2);

    // clicking the tile picks the type on its default variant; the picker picks the variant
    await tile.click();
    await page.mouse.move(0, 0);
    // the type's info and its picker: a full-width row right under the selected tile's row
    const placed = await page.evaluate(() => {
        const root = /** @type {any} */ (window).__studio.shadowRoot;
        const picker = root.querySelector('.type-info').getBoundingClientRect();
        const tileBox = root.querySelector('.chart-type-card[data-type="polarBar"]').getBoundingClientRect();
        const grid = root.querySelector('.type-info').parentElement.getBoundingClientRect();
        if (!root.querySelector('.type-info .variant-picker')) return { gap: -1, width: 0 };
        return { gap: picker.top - tileBox.bottom, width: picker.width / grid.width };
    });
    expect(placed.gap).toBeGreaterThanOrEqual(0);
    expect(placed.gap).toBeLessThan(30);
    expect(placed.width).toBeGreaterThan(0.95);
    const picked = await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        await studio.updateComplete;
        const before = studio._workingConfig.chart_variant;
        const button = studio.shadowRoot.querySelector('.variant-picker ha-button[data-variant="wind_rose"]');
        button.click();
        await studio.updateComplete;
        const after = studio._workingConfig.chart_variant;
        const info = studio.shadowRoot.querySelector('lcards-form-section[header="Chart Type"]').textContent;
        // another type drops the variant
        [...studio.shadowRoot.querySelectorAll('.chart-type-card')].find((t) => t.dataset.type === 'sankey').click();
        await studio.updateComplete;
        return { before, after, info, dropped: !('chart_variant' in studio._workingConfig), type: studio._workingConfig.chart_type };
    });
    expect(picked.before).toBeUndefined();
    expect(picked.after).toBe('wind_rose');
    expect(picked.info).toContain('Wind rose');
    expect(picked.info).toContain('needs 2');
    expect(picked.dropped).toBe(true);
    expect(picked.type).toBe('sankey');
});

test('variant tiles: no cycling with reduced motion (the dots still show)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'line', sources: [{ entity: 'sensor.demo_temperature' }] }, 'data');
    const tile = page.locator('.chart-type-card[data-type="sankey"]');
    await tile.hover();
    await page.waitForTimeout(1800);
    expect(await tile.evaluate((t) => t.querySelector('.chart-type-picture.current')?.getAttribute('data-variant'))).toBe('flow');
    expect(await tile.locator('.variant-dots span').count()).toBe(2);
});

test('wind rose: its own section; directions save as a number, speed ranges as a sorted list when the field is left', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'polarBar', chart_variant: 'wind_rose', sources: [
        { entity: 'sensor.demo_wind_direction' }, { entity: 'sensor.demo_wind_speed' }
    ] }, 'appearance');
    expect(await sectionHeaders(page)).toContain('Wind rose');
    const r = await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        const directions = studio.shadowRoot.querySelector('ha-selector.wind-rose-directions');
        directions.dispatchEvent(new CustomEvent('value-changed', { detail: { value: '32' } }));
        const speeds = studio.shadowRoot.querySelector('ha-selector.wind-rose-speeds');
        speeds.dispatchEvent(new CustomEvent('value-changed', { detail: { value: '20, 5,' } }));
        await studio.updateComplete;
        const whileTyping = studio._workingConfig.style?.wind_rose?.speeds;
        speeds.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
        await studio.updateComplete;
        return { whileTyping, wind: studio._workingConfig.style.wind_rose };
    });
    expect(r.whileTyping).toBeUndefined();
    expect(r.wind).toEqual({ directions: 32, speeds: [5, 20] });
    // the clock has no wind rose section
    await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        studio._updateConfig('chart_variant', undefined);
        await studio.updateComplete;
    });
    expect(await sectionHeaders(page)).not.toContain('Wind rose');
});

// The type's info shows where the type was picked (the user, 2026-12-13): a full-width row
// right under the selected tile's row, not above the tiles where it needed a scroll back up
test('the selected type\'s info is a row under its tile, and moves with the pick', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'line', sources: [{ entity: 'sensor.demo_temperature' }] }, 'data');
    const where = (/** @type {string} */ type) => page.evaluate((t) => {
        const root = /** @type {any} */ (window).__studio.shadowRoot;
        const rows = root.querySelectorAll('.type-info');
        const info = rows[0];
        const tile = root.querySelector(`.chart-type-card[data-type="${t}"]`).getBoundingClientRect();
        const box = info.getBoundingClientRect();
        return { count: rows.length, gap: box.top - tile.bottom, picker: !!info.querySelector('.variant-picker'), text: info.textContent };
    }, type);
    const line = await where('line');
    expect(line.count).toBe(1);
    expect(line.gap).toBeGreaterThanOrEqual(0);
    expect(line.gap).toBeLessThan(30);
    expect(line.picker).toBe(false);
    expect(line.text).toContain('Line chart docs');
    await page.locator('.chart-type-card[data-type="treemap"]').click();
    const treemap = await where('treemap');
    expect(treemap.count).toBe(1);
    expect(treemap.gap).toBeGreaterThanOrEqual(0);
    expect(treemap.gap).toBeLessThan(30);
    expect(treemap.text).toContain('Treemap');
});

// Line and bar extras (2026.12): the studio fields
test('segmented bars: the switch adds style.bar.segments and shows its fields; live point and end labels have fields', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'column', sources: [{ entity: 'sensor.demo_power' }] }, 'appearance');
    const r = await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        const labels = () => [...studio.shadowRoot.querySelectorAll('ha-selector')].map((s) => s.label);
        const before = labels();
        studio.shadowRoot.querySelector('ha-selector.bar-segments').dispatchEvent(new CustomEvent('value-changed', { detail: { value: true } }));
        await studio.updateComplete;
        const on = { segments: studio._workingConfig.style?.bar?.segments, labels: labels() };
        studio.shadowRoot.querySelector('ha-selector.bar-segments').dispatchEvent(new CustomEvent('value-changed', { detail: { value: false } }));
        await studio.updateComplete;
        const off = studio._workingConfig.style?.bar?.segments;
        // a line chart: no segments; live point and end labels on the Elements tab
        studio._updateConfig('chart_type', 'line');
        await studio.updateComplete;
        const lineAppearance = labels();
        studio._activeTab = 'elements';
        await studio.updateComplete;
        return { before, on, off, line: labels(), lineAppearance };
    });
    expect(r.before).toContain('Segmented bars');
    expect(r.before).not.toContain('Block size');
    expect(r.on.segments).toEqual({ size: 6 });
    expect(r.on.labels).toEqual(expect.arrayContaining(['Block size', 'Gap']));
    expect(r.off).toBeUndefined();
    expect(r.line).toEqual(expect.arrayContaining(['Live point', 'Name and value at the end of each line']));
    expect(r.lineAppearance).not.toContain('Segmented bars');
});

test('split: the switch adds split and shows its settings and how to reach the chart by id', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', id: 'deck', chart_type: 'line', sources: [{ entity: 'sensor.demo_power' }, { entity: 'sensor.demo_humidity' }] }, 'appearance');
    expect(await sectionHeaders(page)).toContain('Split');
    const r = await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        const section = () => studio.shadowRoot.querySelector('lcards-form-section[header="Split"]');
        const labels = () => [...section().querySelectorAll('ha-selector')].map((s) => s.label);
        const before = labels();
        section().querySelector('ha-selector.split-allow').dispatchEvent(new CustomEvent('value-changed', { detail: { value: true } }));
        await studio.updateComplete;
        const on = { split: studio._workingConfig.split, labels: labels(), note: section().querySelector('lcards-message')?.textContent ?? '' };
        section().querySelector('ha-selector.split-allow').dispatchEvent(new CustomEvent('value-changed', { detail: { value: false } }));
        await studio.updateComplete;
        return { before, on, off: studio._workingConfig.split };
    });
    expect(r.before).toEqual(['Can split']);
    expect(r.on.split).toEqual({});
    expect(r.on.labels).toEqual(expect.arrayContaining(['Open split', 'Split chip on the chart', 'Columns', 'Same scale for every small chart']));
    expect(r.on.note).toContain('card: deck');
    expect(r.off).toBeUndefined();
});

test('tracer: the switch sets style.markers.tracer; length and run time make it an object', async ({ page }) => {
    await openStudio(page, { type: 'custom:lcards-chart', chart_type: 'line', sources: [{ entity: 'sensor.demo_power' }] }, 'elements');
    const r = await page.evaluate(async () => {
        const studio = /** @type {any} */ (window).__studio;
        const labels = () => [...studio.shadowRoot.querySelectorAll('ha-selector')].map((s) => s.label);
        const before = labels();
        studio.shadowRoot.querySelector('ha-selector.tracer-toggle').dispatchEvent(new CustomEvent('value-changed', { detail: { value: true } }));
        await studio.updateComplete;
        const on = { tracer: studio._workingConfig.style?.markers?.tracer, labels: labels() };
        studio._updateConfig('style.markers.tracer.length', 0.5);
        await studio.updateComplete;
        const tuned = studio._workingConfig.style.markers.tracer;
        studio.shadowRoot.querySelector('ha-selector.tracer-toggle').dispatchEvent(new CustomEvent('value-changed', { detail: { value: false } }));
        await studio.updateComplete;
        return { before, on, tuned, off: studio._workingConfig.style?.markers?.tracer };
    });
    expect(r.before).toContain('Tracer');
    expect(r.before).not.toContain('Tracer length');
    expect(r.on.tracer).toBe(true);
    expect(r.on.labels).toEqual(expect.arrayContaining(['Tracer length', 'Tracer run time']));
    expect(r.tuned).toEqual({ length: 0.5 });
    expect(r.off).toBeUndefined();
});

// Entity history over a long window loads every change: the series shows a hint
// (info, not a warning) to use 5-minute statistics; statistics and 24 h don't.
test('long history: a 7-day history series suggests 5-minute statistics', async ({ page }) => {
    await mountCase(page, 'chart-line', { height: '300' });
    const hints = await page.evaluate(async () => {
        await customElements.get('lcards-chart').getConfigElement();
        await customElements.whenDefined('lcards-chart-studio-dialog');
        const read = async (config) => {
            const studio = /** @type {any} */ (document.createElement('lcards-chart-studio-dialog'));
            studio.config = config;
            document.body.appendChild(studio);
            await studio.updateComplete;
            const list = studio.shadowRoot.querySelector('lcards-chart-series-list-editor');
            await list.updateComplete;
            const out = [...list.shadowRoot.querySelectorAll('lcards-message')].map(m => ({ type: m.getAttribute('type'), text: m.textContent.trim() }));
            studio.remove();
            return out;
        };
        const sources = [{ entity: 'sensor.not_in_hass' }];
        return {
            week: await read({ type: 'custom:lcards-chart', graph_span: '7d', sources }),
            day: await read({ type: 'custom:lcards-chart', sources }),
            stats: await read({ type: 'custom:lcards-chart', graph_span: '7d', sources: [{ entity: 'sensor.not_in_hass', statistics: { period: '5minute' } }] }),
        };
    });
    const week = hints.week.filter(m => m.text.includes('Period 5 minutes'));
    expect(week).toHaveLength(1);
    expect(week[0].type).toBe('info');
    expect(hints.day.some(m => m.text.includes('Period 5 minutes'))).toBe(false);
    expect(hints.stats.some(m => m.text.includes('Period 5 minutes'))).toBe(false);
});
