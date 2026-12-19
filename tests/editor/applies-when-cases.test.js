/**
 * The x-ui-hints.when cases of the editor audit (reports/editor-applies-audit.md,
 * rounds 1 and 2), each read from the real schema: for a config, does the field
 * apply? (src/editor/utils/applies-when.js; checked in the dev Home Assistant
 * editors 2026-12-18.)
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getSchemaEntries } from '../../scripts/lib/card-schemas.js';
import { ANIMATION_PRESET_PARAMS_SCHEMAS } from '../../src/cards/schemas/animation-preset-params-schemas.js';
import { screenEffectPresetRegistry } from '../../src/core/screen-effects/ScreenEffectPresetRegistry.js';
import { appliesAlong, whenHolds } from '../../src/editor/utils/applies-when.js';

const SCHEMAS = Object.fromEntries(getSchemaEntries().map((e) => [e.tag, e.schema]));

/** The schema at a config path: properties down, the first oneOf/anyOf branch with properties, array items. */
function schemaAt(root, path) {
    let node = root;
    for (const part of path.split('.')) {
        if (!node) return undefined;
        const props = node.properties ?? (node.oneOf ?? node.anyOf ?? []).find((b) => b?.properties)?.properties;
        node = props?.[part] ?? (/^\d+$/.test(part) ? node.items : undefined);
    }
    return node;
}

/** Does the field at `path` apply for `config` (values from it, else schema defaults)? */
function applies(tag, path, config) {
    const root = SCHEMAS[tag];
    const read = (p) => p.split('.').reduce((o, k) => o?.[k], config) ?? schemaAt(root, p)?.default;
    return appliesAlong(path, (p) => schemaAt(root, p), read);
}

test('chart: legend, data label, tick, border and marker settings follow their switches', () => {
    const c = 'lcards-chart';
    assert.equal(applies(c, 'style.legend.position', { style: { legend: { show: false } } }), false);
    assert.equal(applies(c, 'style.legend.position', { style: { legend: { show: true } } }), true);
    assert.equal(applies(c, 'style.legend.align', { style: { legend: { show: true, position: 'left' } } }), false);
    assert.equal(applies(c, 'style.colors.legend.default', { style: { legend: { show: true } } }), true);
    assert.equal(applies(c, 'style.data_labels.font_size', { style: { data_labels: { show: true } } }), true);
    assert.equal(applies(c, 'style.colors.data_labels', {}), false);
    assert.equal(applies(c, 'style.colors.axis.ticks', { style: { yaxis: { ticks: { show: true } } } }), true);
    assert.equal(applies(c, 'style.colors.axis.ticks', {}), false);
    assert.equal(applies(c, 'style.colors.axis.border', { style: { xaxis: { border: { show: true } } } }), true);
    assert.equal(applies(c, 'style.markers.shape', { style: { markers: { size: 0 } } }), false);
    assert.equal(applies(c, 'style.markers.stroke.width', { style: { markers: { size: 3 } } }), true);
    assert.equal(applies(c, 'style.colors.marker.fill', { style: { markers: { size: 3 } } }), true);
});

test('data grid: refresh_cells with an interval; highlight_changes in data mode or with an interval', () => {
    const g = 'lcards-data-grid';
    assert.equal(applies(g, 'refresh_cells', {}), false);
    assert.equal(applies(g, 'refresh_cells', { refresh_interval: 2000 }), true);
    assert.equal(applies(g, 'highlight_changes', { data_mode: 'decorative' }), false);
    assert.equal(applies(g, 'highlight_changes', { data_mode: 'data' }), true);
    assert.equal(applies(g, 'highlight_changes', { data_mode: 'decorative', refresh_interval: 500 }), true);
});

test('alert band: direction with sweep, grow with an animation, phase with both, symbol size with the symbol', () => {
    const a = 'lcards-alert-overlay';
    assert.equal(applies(a, 'band.direction', { band: { animation: 'flash' } }), false);
    assert.equal(applies(a, 'band.direction', { band: {} }), true, 'sweep by default');
    assert.equal(applies(a, 'band.grow', { band: { animation: 'none' } }), false);
    assert.equal(applies(a, 'band.phase', { band: { emblem: false } }), false);
    assert.equal(applies(a, 'band.emblem_scale', { band: { emblem: false } }), false);
    assert.equal(applies(a, 'band.speed', { band: { animation: 'none' } }), true, 'the symbol bars follow it');
    assert.equal(applies(a, 'band.speed', { band: { animation: 'none', emblem: false } }), false);
});

test('slider: locked, gauge labels, tween, indicator, shaped track', () => {
    const s = 'lcards-slider';
    assert.equal(applies(s, 'control.step', { control: { locked: true } }), false);
    assert.equal(applies(s, 'drag_badge.enabled', { control: { locked: true } }), false);
    assert.equal(applies(s, 'style.gauge.scale.labels.font_size', { style: { gauge: { scale: { tick_marks: { major: { enabled: false } } } } } }), false);
    assert.equal(applies(s, 'value_tween.duration', { value_tween: { enabled: false } }), false);
    assert.equal(applies(s, 'value_tween.targets.track', { value_tween: { enabled: false } }), false, 'inside a hidden object');
    assert.equal(applies(s, 'style.gauge.indicator.size.width', { style: { gauge: { indicator: { enabled: false } } } }), false);
    assert.equal(applies(s, 'style.shaped.radius', { style: { shaped: { type: 'diamond' } } }), false);
    assert.equal(applies(s, 'style.shaped.radius', {}), true, 'lozenge by default');
    assert.equal(applies(s, 'style.shaped.polygon.points', { style: { shaped: { type: 'polygon' } } }), true);
    assert.equal(applies(s, 'style.shaped.path.d', { style: { shaped: { type: 'polygon' } } }), false);
});

test('button: attribute keys need the card entity; select menu: columns give way to grid-template-columns', () => {
    assert.equal(applies('lcards-button', 'state_attribute', {}), false);
    assert.equal(applies('lcards-button', 'ranges_attribute', { entity: 'light.a' }), true);
    assert.equal(applies('lcards-select-menu', 'grid.columns', { grid: { 'grid-template-columns': '1fr 1fr' } }), false);
    assert.equal(applies('lcards-select-menu', 'grid.columns', {}), true);
});

test('MSD lines: no corners on a direct route; route hints on the pathfinding routes', () => {
    const props = SCHEMAS['lcards-msd-card'].properties.msd.properties.overlays.items.properties;
    const ok = (key, l) => whenHolds(props[key]['x-ui-hints']?.when, (k) => l[k] ?? props[k]?.default);
    assert.equal(ok('corner_style', { route: 'direct' }), false);
    assert.equal(ok('corner_radius', { route: 'auto', corner_style: 'miter' }), false);
    assert.equal(ok('corner_angle', { route: 'auto', corner_style: 'bevel' }), true);
    assert.equal(ok('smoothing_iterations', { smoothing_mode: 'chaikin' }), true);
    assert.equal(ok('route_hint', { route: 'manhattan' }), true);
    assert.equal(ok('route_hint', { route: 'direct' }), false);
});

test('animation presets and screen effects', () => {
    const p = (preset, key, params) => {
        const props = ANIMATION_PRESET_PARAMS_SCHEMAS[preset].properties;
        return whenHolds(props[key]['x-ui-hints']?.when, (k) => params[k] ?? props[k]?.default);
    };
    assert.equal(p('bounce', 'ease', {}), false, '3 bounces by default: the preset sets its ease');
    assert.equal(p('bounce', 'ease', { bounces: 1 }), true);
    assert.equal(p('boot-sequence', 'from', { fill: 'sweep' }), true);
    assert.equal(p('boot-sequence', 'from', {}), false);
    assert.equal(p('cascade-color', 'axis', {}), false);
    assert.equal(p('cascade-color', 'timing', { pattern: 'custom' }), true);
    assert.equal(p('draw', 'reverse', { draw: ['0 1', '0 0'] }), false);
    const spec = (preset, key, params) => {
        const def = screenEffectPresetRegistry.get(preset);
        return whenHolds(def.params_schema.find((s) => s.key === key).when, (k) => params[k] ?? def.defaults?.[k]);
    };
    assert.equal(spec('static', 'color', {}), false, 'tint 0 by default');
    assert.equal(spec('static', 'color', { tintStrength: 0.4 }), true);
    assert.equal(spec('borg-assimilation', 'cubeStyle', { cube: false }), false);
    assert.equal(spec('borg-assimilation', 'corruption', { renderer: 'canvas' }), false);
    assert.equal(spec('borg-assimilation', 'src', { cubeStyle: 'model' }), true);
});

test('astrometrics: body turns spheres and rings; satellites take no placement; an original model in the realistic look no hologram', () => {
    const branch = (type) => SCHEMAS['lcards-astrometrics-card'].properties.objects.items.oneOf.find((b) => b?.properties?.type?.const === type);
    const ok = (type, key, value) => {
        const b = branch(type);
        const props = { ...Object.assign({}, ...(b.allOf ?? []).map((x) => x.properties ?? {})), ...b.properties };
        return whenHolds(props[key]['x-ui-hints']?.when, (k) => value[k] ?? props[k]?.default);
    };
    assert.equal(ok('sphere', 'spin', { body: 'earth' }), false);
    assert.equal(ok('ring', 'rotation', { body: 'saturn' }), false);
    assert.equal(ok('sphere', 'spin', {}), true);
    for (const k of ['at', 'rotation', 'spin', 'face']) assert.equal(ok('satellites', k, { type: 'satellites' }), false, k);
    assert.equal(ok('model', 'scanlines', { material: 'original', look: 'realistic' }), false);
    assert.equal(ok('model', 'scanlines', { material: 'original' }), true, 'its hologram twin draws in the diagram look');
});
