/**
 * The chart-type table the chart studio reads (src/charts/chart-type-options.js):
 * every chart option in the schema has a row, every row names a real option and
 * real chart types. A new option without a row would show on every chart type.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getChartSchema } from '../../src/cards/schemas/chart-schema.js';
import { VALID_CHART_TYPES, CHART_TYPE_VARIANTS } from '../../src/charts/chart-types.js';

/** A chart type, or `<type>:<variant>` for one of its variants. @param {string} t */
const isKind = (t) => VALID_CHART_TYPES.includes(t) || (t.includes(':') && CHART_TYPE_VARIANTS[t.split(':')[0]]?.includes(t.split(':')[1]));
import { OPTION_CHART_TYPES, SOURCE_OPTION_CHART_TYPES, VARIANT_EXCLUDES, optionApplies, sourceOptionApplies } from '../../src/charts/chart-type-options.js';

const schema = getChartSchema();

/** Options whose whole value is one control (a list of objects, raw options) */
const WHOLE = new Set(['style.thresholds', 'style.echarts_options', 'style.colors.series', 'style.colors.stroke', 'style.colors.fill',
    'style.colors.marker.fill', 'style.colors.marker.stroke', 'style.colors.legend.items', 'style.colors.data_labels',
    'style.grid.row_colors', 'style.grid.column_colors', 'style.sunburst.levels', 'style.sankey.boxes', 'style.sankey.levels']);

/** Every non-deprecated style option, as the table names them */
function styleOptions() {
    const out = [];
    const walk = (node, path) => {
        if (!node || node.deprecated) return;
        // map_range and when are how a setting follows an entity, not options of their own
        const own = Object.entries(node.properties ?? {}).filter(([key]) => key !== 'map_range' && key !== 'when');
        if (WHOLE.has(path) || !own.length) return out.push(path);
        for (const [key, child] of own) walk(child, `${path}.${key}`);
    };
    walk(schema.properties.style, 'style');
    return out;
}

test('every style option in the schema has a row in the chart-type table', () => {
    const missing = styleOptions().filter((p) => !(p in OPTION_CHART_TYPES));
    assert.deepEqual(missing, [], 'add these to OPTION_CHART_TYPES in src/charts/chart-type-options.js');
});

test('every row names an option in the schema and real chart types', () => {
    const style = new Set(styleOptions());
    const card = new Set(['graph_span', 'span.start', 'span.end', 'span.offset', 'sync_group', 'yaxis', 'state_bands', 'value_bands', 'count_key', 'cursor.offset', 'cursor.color', 'split.start', 'split.chip', 'split.columns', 'split.same_scale']);
    for (const [path, types] of Object.entries(OPTION_CHART_TYPES)) {
        assert.ok(style.has(path) || card.has(path), `${path} is not a chart option`);
        for (const t of types) assert.ok(isKind(t), `${path}: ${t} is not a chart type or variant`);
    }
    for (const key of ['span.start', 'span.end', 'span.offset']) assert.ok(schema.properties.span.properties[key.slice(5)], key);
    for (const key of ['start', 'chip', 'columns', 'same_scale']) assert.ok(schema.properties.split.properties[key], `split.${key}`);
    for (const key of ['offset', 'color']) assert.ok(schema.properties.cursor.properties[key], `cursor.${key}`);
});

test('every per-source option has a row, except where the data comes from', () => {
    const sourceKeys = new Set(schema.properties.sources.items.anyOf.flatMap((b) => Object.keys(b.properties ?? {})));
    // the source itself (entity, statistics, data source, target), the same on every chart type
    // (and an entity that comes from a console key, or a weather entity's forecast in place of its history, or the weather at a place)
    const where = new Set(['entity', 'entity_key', 'attribute_key', 'place', 'place_key', 'forecast', 'attribute', 'statistics', 'datasource', 'buffer', 'target', 'filter', 'sort', 'max_items', 'id', 'key', 'source', 'yaxis']);
    const missing = [...sourceKeys].filter((k) => !where.has(k) && !(k in SOURCE_OPTION_CHART_TYPES));
    assert.deepEqual(missing, [], 'add these to SOURCE_OPTION_CHART_TYPES');
    for (const [key, types] of Object.entries(SOURCE_OPTION_CHART_TYPES)) {
        assert.ok(sourceKeys.has(key), `${key} is not a source option`);
        for (const t of types) assert.ok(isKind(t), `${key}: ${t} is not a chart type or variant`);
    }
});

test('variant excludes name real variants and options their type has', () => {
    const style = new Set(styleOptions());
    for (const [kind, { style: paths = [], source = [] }] of Object.entries(VARIANT_EXCLUDES)) {
        const [type, variant] = kind.split(':');
        assert.ok(variant && CHART_TYPE_VARIANTS[type]?.slice(1).includes(variant), `${kind} is not a non-default variant`);
        for (const p of paths) assert.ok(style.has(p) && OPTION_CHART_TYPES[p].includes(type), `${kind}: ${p} is not an option of ${type}`);
        for (const k of source) assert.ok(SOURCE_OPTION_CHART_TYPES[k]?.includes(type), `${kind}: ${k} is not a source option of ${type}`);
    }
});

test('options follow what the chart types draw', () => {
    assert.equal(optionApplies('style.stroke.curve', 'pie'), false);
    assert.equal(optionApplies('style.stroke.curve', 'line'), true);
    assert.equal(optionApplies('style.thresholds', 'bar'), false);
    assert.equal(optionApplies('style.bar.border_radius', 'barRace'), true);
    assert.equal(optionApplies('state_bands', 'heatmap'), false);
    assert.equal(optionApplies('style.grid3d.rows', 'scatter3D'), false);
    // an option the table doesn't know shows rather than hides
    assert.equal(optionApplies('style.something_new', 'pie'), true);
    assert.equal(sourceOptionApplies('stack', 'pie'), false);
    assert.equal(sourceOptionApplies('path', 'sunburst'), true);
    // a one-series chart takes raw options from its first source only
    assert.equal(sourceOptionApplies('echarts_options', 'pie', 0), true);
    assert.equal(sourceOptionApplies('echarts_options', 'pie', 1), false);
    assert.equal(sourceOptionApplies('echarts_options', 'line', 1), true);
});

test('the studio shows what an unset option is on each chart type', async () => {
    const { optionDefault } = await import('../../src/charts/chart-type-options.js');
    const two = [{ entity: 'a' }, { entity: 'b' }];
    assert.equal(optionDefault('style.legend.show', { chart_type: 'pie' }), true);
    assert.equal(optionDefault('style.legend.show', { chart_type: 'radialBar', sources: [{ entity: 'a' }] }), false);
    assert.equal(optionDefault('style.legend.show', { chart_type: 'gauge', sources: two }), true);
    // several series name themselves in a legend; one doesn't
    assert.equal(optionDefault('style.legend.show', { chart_type: 'line', sources: two }), true);
    assert.equal(optionDefault('style.legend.show', { chart_type: 'line', sources: [{ entity: 'a' }] }), false);
    assert.equal(optionDefault('style.data_labels.show', { chart_type: 'treemap' }), true);
    assert.equal(optionDefault('style.fill.opacity', { chart_type: 'rangeArea' }), 0.35);
    assert.equal(optionDefault('style.fill.opacity', { chart_type: 'area' }), 0.7);
    assert.equal(optionDefault('style.stroke.width', { chart_type: 'rangeBar' }), 0);
    assert.equal(optionDefault('style.xaxis.labels.show', { chart_type: 'barRace' }), false);
    assert.equal(optionDefault('style.display.tooltip.theme', { style: { theme: { mode: 'light' } } }), 'light');
    assert.equal(optionDefault('style.colors.series', { chart_type: 'line' }), undefined);
});

test('the schema lists the same chart types as charts/chart-types.js', () => {
    // the schema keeps its own order (the editor's list); the set must match
    assert.deepEqual([...schema.properties.chart_type.enum].sort(), [...VALID_CHART_TYPES].sort());
});
