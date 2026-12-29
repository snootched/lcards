/**
 * The Chart Studio shows each chart type the options that do something for it,
 * and no others (2026-12-05 audit). For every chart type the studio is opened with
 * its switches on (legend, data labels, gradient fill, monochrome, grid), every
 * tab visited with every section open, and the options its fields edit are
 * compared with the table the code was audited into (src/charts/chart-type-options.js).
 * The series editor's fields are checked the same way.
 */
import { test, expect } from '@playwright/test';
import { mountCase } from './support.js';
import { VALID_CHART_TYPES } from '../../src/charts/chart-types.js';
import { OPTION_CHART_TYPES, SOURCE_OPTION_CHART_TYPES, LATEST_VALUE_TYPES } from '../../src/charts/chart-type-options.js';

/** Switches that reveal the fields under them */
const REVEAL = { legend: { show: true }, data_labels: { show: true }, fill: { type: 'gradient' }, theme: { monochrome: { enabled: true } }, grid: { show: true }, display: { tooltip: { show: true } }, zero_line: true, animation: { value_tween: { enabled: true } },
    // switches that add their key (2026-12-13)
    bar: { segments: {} }, markers: { tracer: true, size: 4 },
    // x-ui-hints.when (2026-12-18): tick and border colours need ticks and borders on; marker shape, stroke and colours a size above 0
    xaxis: { ticks: { show: true }, border: { show: true } }, yaxis: { ticks: { show: true }, border: { show: true } } };

/** Options edited by controls of their own (time and axes, lists, raw options), not form fields */
const OWN_CONTROLS = new Set(['graph_span', 'span.start', 'span.end', 'span.offset', 'sync_group', 'yaxis', 'state_bands', 'value_bands',
    // (the monochrome colour is a picker of its own, but asks for its schema: it can follow an entity, 2026-12-19)
    'style.thresholds', 'style.echarts_options', 'style.sankey.boxes',
    // the sankey board's Group by pills (2026-12-18)
    'style.sankey.levels',
    // the sankey flow colour: a word or (One colour) a colour picker (2026-12-18)
    'style.sankey.links.color',
    // the bar track: a switch, then its colour and opacity (2026-12-18)
    'style.bar.track',
    // shown only with fill.type image (REVEAL picks gradient)
    'style.fill.image']);

/** The series editor's label for each per-source option */
const SOURCE_LABELS = {
    name: 'Name', unit: 'Unit', float_precision: 'Decimals', type: 'Series type', curve: 'Line', stroke_width: 'Line width',
    stroke_dash: 'Dash length', opacity: 'Fill opacity', stack: 'Stack', marks: 'Marks', part_of: 'Part of', feeds: 'This series',
    path: 'Middle ring', group_by: 'Group points by', min_duration: 'Shortest state', states: 'States to draw (default: all)'
};

/** Open the studio on a config and record, per tab, the options its fields edit and its labels. */
async function record(config) {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    await customElements.get('lcards-chart').getConfigElement();
    await customElements.whenDefined('lcards-chart-studio-dialog');
    const studio = /** @type {any} */ (document.createElement('lcards-chart-studio-dialog'));
    studio.hass = /** @type {any} */ (window).__hass;
    studio.config = config;
    let paths = new Set();
    // every form field asks for its schema; colour pickers and lists are the studio's own
    for (const m of ['_getSchemaForPath', '_renderSingleColorPicker', '_renderColorList']) {
        const own = studio[m].bind(studio);
        studio[m] = (p, ...rest) => {
            const out = own(p, ...rest);
            // rest[0] true: a lookup of an object on the way to a field (x-ui-hints.when), not a field
            if (out !== '' && !(m === '_getSchemaForPath' && rest[0] === true)) paths.add(p);
            return out;
        };
    }
    document.body.appendChild(studio);
    await studio.updateComplete;
    const deep = (r) => [...r.querySelectorAll('*')].flatMap((e) => [e, ...(e.shadowRoot ? deep(e.shadowRoot) : [])]);
    const shown = new Set();
    const tabs = {};
    for (const tab of ['data', 'appearance', 'elements', 'theme', 'effects', 'advanced']) {
        paths = new Set();
        studio._activeTab = tab;
        studio.requestUpdate();
        await studio.updateComplete;
        await sleep(100);
        for (const s of deep(studio.shadowRoot).filter((e) => e.tagName === 'LCARDS-FORM-SECTION')) s.expanded = true;
        studio.requestUpdate();
        await studio.updateComplete;
        await sleep(100);
        const all = deep(studio.shadowRoot);
        paths.forEach((p) => shown.add(p));
        tabs[tab] = {
            labels: all.filter((e) => e.tagName === 'HA-SELECTOR').map((e) => e.label),
            sections: all.filter((e) => e.tagName === 'LCARDS-FORM-SECTION').map((e) => e.header),
            pickers: all.filter((e) => e.tagName === 'LCARDS-COLOR-PICKER').length,
            text: studio.shadowRoot.textContent
        };
    }
    studio.remove();
    return { shown: [...shown].sort(), tabs };
}

for (const type of VALID_CHART_TYPES) {
    test(`${type}: the studio shows the options that apply and no others`, async ({ page }) => {
        await mountCase(page, 'chart-line', { height: '300' });
        const sources = [{ entity: 'sensor.demo_temperature', name: 'A' }, { entity: 'sensor.demo_humidity', name: 'B' }];
        // split: {} reveals the split settings (the Can split switch adds it), cursor: {} the cursor's colour
        const r = await page.evaluate(record, { type: 'custom:lcards-chart', chart_type: type, sources, split: {}, cursor: {}, style: REVEAL });
        // on line, area, column, bar and scatter charts, line and marker options show when a series
        // draws lines (or points); here every series draws as the chart type
        const mixed = ['line', 'area', 'bar', 'column', 'scatter'].includes(type);
        // (the Studio's LINE_OPTIONS: curve, dash, end labels and the tracer; a column or
        // scatter chart takes end labels and the tracer only through a line series, 2026-12-14)
        const LINE_ONLY = /^style\.(stroke\.curve|stroke\.dash_array|data_labels\.end|markers\.tracer\.)/;
        const lineish = (path) => !mixed
            || (LINE_ONLY.test(path) ? ['line', 'area'].includes(type)
                : /^style\.(markers|colors\.marker)\./.test(path) ? ['line', 'area', 'scatter'].includes(type) : true);
        // a radial bar's angles, and a pie's (2026-12-18), show for a Custom shape only
        // (the defaults here are the half ring and the full circle)
        const shaped = (path) => !(type === 'radialBar' && ['style.gauge.start_angle', 'style.gauge.end_angle'].includes(path))
            && !(['pie', 'donut', 'polarArea'].includes(type) && ['style.pie.start_angle', 'style.pie.end_angle'].includes(path));
        const expected = Object.entries(OPTION_CHART_TYPES)
            .filter(([path, types]) => types.includes(type) && !OWN_CONTROLS.has(path) && lineish(path) && shaped(path))
            .map(([path]) => path).sort();
        expect.soft(r.shown.filter((p) => !expected.includes(p)), 'shown but does nothing on this type').toEqual([]);
        expect.soft(expected.filter((p) => !r.shown.includes(p)), 'applies but the studio has no field').toEqual([]);

        // controls of their own
        const data = r.tabs.data;
        expect.soft(data.text.includes('Add Y axis'), 'Y axes').toBe(OPTION_CHART_TYPES.yaxis.includes(type));
        expect.soft(data.sections.includes('State bands'), 'state bands').toBe(OPTION_CHART_TYPES.state_bands.includes(type));
        expect.soft(r.tabs.elements.sections.includes('Reference lines'), 'reference lines').toBe(OPTION_CHART_TYPES['style.thresholds'].includes(type));
        // a chart of latest values has a time window only for long-term statistics (none here)
        const timed = !LATEST_VALUE_TYPES.has(type);
        for (const label of ['Time span', 'Align window', 'End window', 'Offset']) expect.soft(data.labels.includes(label), label).toBe(timed);
        expect.soft(data.labels.includes('Sync group'), 'Sync group').toBe(OPTION_CHART_TYPES.sync_group.includes(type));

        // the series editor: two sources, so per-source raw options show on the second only where they apply
        for (const [key, label] of Object.entries(SOURCE_LABELS)) {
            // a sankey series' part_of and feeds are set on the board, step 2 (2026-12-18): the
            // series shows where its box is in one line, not as fields
            if (type === 'sankey' && (key === 'part_of' || key === 'feeds')) continue;
            // a sankey series' name is its box's name
            const shownAs = key === 'name' && type === 'sankey' ? 'Box name' : label;
            // on line, area, column, bar and scatter charts a series shows the fields of what it
            // draws (these series draw as the chart type): line fields on lines and areas, fill on areas and bars
            const mixed = ['line', 'area', 'bar', 'column', 'scatter'].includes(type);
            const drawn = !mixed
                || (['curve', 'stroke_width', 'stroke_dash'].includes(key) ? ['line', 'area'].includes(type)
                    : key === 'opacity' ? ['area', 'bar', 'column'].includes(type) : true);
            expect.soft(data.labels.includes(shownAs), `series field ${key}`).toBe(SOURCE_OPTION_CHART_TYPES[key].includes(type) && drawn);
        }
    });
}
