/**
 * The schema side of dynamic values (src/cards/schemas/dynamic-values-schema.js):
 * number settings also accept { map_range }, nothing that validated stops
 * validating, and an editor field sees each setting as it was.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Ajv from 'ajv';
import { withDynamicValues, withoutDynamicBranch, mapRangeValueSchema, takesMapRange, settingAt as settingOf } from '../../src/cards/schemas/dynamic-values-schema.js';
import { getSchemaEntries } from '../../scripts/lib/card-schemas.js';
import { getButtonSchema } from '../../src/cards/schemas/button-schema.js';

const MR = { map_range: { entity: 'sensor.a', input: [0, 100], output: [1, 9] } };
const base = () => ({
    type: 'object',
    properties: {
        size: { type: 'number', minimum: 0, description: 'Size', 'x-ui-hints': { selector: { number: { min: 0, max: 9 } } } },
        count: { type: 'integer' },
        length: { oneOf: [{ type: 'number' }, { type: 'string', pattern: '^\\d+px$' }] },
        show: { type: 'boolean' },
        name: { type: 'string' },
        colour: { oneOf: [{ type: 'string' }, { type: 'object', properties: { default: { type: 'string' } } }] },
        sides: { oneOf: [{ type: 'number' }, { type: 'object', properties: { top: { type: 'number' } }, additionalProperties: false }] },
        by_state: { oneOf: [{ type: 'number' }, { type: 'object', additionalProperties: { type: 'number' } }] },
        open_sides: { oneOf: [{ type: 'number' }, { type: 'string' }, { type: 'object', properties: { top: { type: 'number' } } }] },
        list: { type: 'array', items: { type: 'object', properties: { n: { type: 'number' } } } },
        animations: { type: 'array', items: { type: 'object', properties: { duration: { type: 'number' } } } },
        tap_action: { type: 'object', properties: { delay: { type: 'number' } } },
        shape_texture: { type: 'object', properties: { opacity: { type: 'number' }, config: { type: 'object', properties: { fill_pct: { type: 'number' } } } } },
        text: { type: 'object', additionalProperties: { type: 'object', properties: { font_size: { type: 'number' } } } },
        nested: { type: 'object', properties: { deep: { type: 'object', properties: { width: { type: 'number' } } } } },
    },
});

test('number settings gain the map_range form; everything else is as it was', () => {
    const before = base();
    const snapshot = JSON.stringify(before);
    const wide = withDynamicValues(before);
    assert.equal(JSON.stringify(before), snapshot, 'the input schema is not changed');
    const p = wide.properties;
    assert.deepEqual(p.size.type, ['number', 'string', 'object']);
    assert.equal(p.size.minimum, 0);
    assert.equal(p.size.properties.map_range, mapRangeValueSchema);
    assert.deepEqual(p.count.type, ['integer', 'string', 'object']);
    assert.equal(p.length.oneOf.length, 3, 'alternatives gain one');
    assert.deepEqual(p.nested.properties.deep.properties.width.type, ['number', 'string', 'object']);
    assert.deepEqual(p.text.additionalProperties.properties.font_size.type, ['number', 'string', 'object'], 'named parts (text fields)');
    assert.deepEqual(p.shape_texture.properties.opacity.type, ['number', 'string', 'object']);
    // untouched: not numbers, already objects, lists, and what resolves map_range itself
    assert.equal(p.sides.oneOf.length, 4, 'a closed object form (per side) takes the alternative too, and the template string');
    assert.equal(p.open_sides.oneOf.length, 3, 'an open object form keeps its alternatives');
    assert.equal(p.open_sides.oneOf[2].properties.map_range, mapRangeValueSchema, 'and map_range becomes one of its keys');
    assert.equal(before.properties.open_sides.oneOf[2].properties.map_range, undefined);
    for (const key of ['name', 'colour', 'by_state', 'list', 'animations', 'tap_action']) assert.equal(p[key], before.properties[key], key);
    assert.deepEqual(p.show.type, ['boolean', 'string', 'object'], 'an on/off setting that shows something takes when and a template');
    assert.equal(p.shape_texture.properties.config, before.properties.shape_texture.properties.config);
});

test('what validated before still validates, and map_range validates where a number did', () => {
    const ajv = new Ajv({ strict: false, allowUnionTypes: true });
    const narrow = ajv.compile(base());
    const wide = ajv.compile(withDynamicValues(base()));
    const good = [{ size: 4 }, { count: 3, length: '12px', show: true }, { length: 5 }, { sides: 4 }, { sides: { top: 2 } }, { open_sides: { top: 2 } }, { open_sides: '2px' }, { by_state: { default: 1, active: 2 } }, { text: { name: { font_size: 20 } } }, { nested: { deep: { width: 2 } } }, {}];
    for (const config of good) {
        assert.equal(narrow(config), true, JSON.stringify(config));
        assert.equal(wide(config), true, JSON.stringify(config));
    }
    for (const config of [{ size: MR }, { length: MR }, { sides: MR }, { text: { name: { font_size: MR } } }, { nested: { deep: { width: MR } } }]) {
        assert.equal(narrow(config), false, 'not before');
        assert.equal(wide(config), true, JSON.stringify(wide.errors));
    }
    // still wrong: a bad value, a bad descriptor, map_range where it is not taken
    for (const config of [{ size: 'big' }, { size: -1 }, { size: { map_range: { input: [0, 1], output: 'big' } } }, { size: { map_range: MR.map_range, extra: 1 } }, { show: MR }, { name: MR }]) {
        assert.equal(wide(config), false, JSON.stringify(config));
    }
});

test('an editor field sees the setting as it was', () => {
    const before = base();
    const wide = withDynamicValues(before).properties;
    assert.deepEqual(withoutDynamicBranch(wide.size), before.properties.size);
    assert.deepEqual(withoutDynamicBranch(wide.count), before.properties.count);
    assert.deepEqual(withoutDynamicBranch(wide.length), before.properties.length);
    assert.equal(withoutDynamicBranch(wide.name), wide.name);
    assert.equal(withoutDynamicBranch(undefined), undefined);
    // the added alternative itself is not a widened setting (publishing once took it for one and dropped its type)
    const branch = wide.length.oneOf[2];
    assert.equal(withoutDynamicBranch(branch), branch);
    assert.equal(branch.type, 'object');
});

test('the real card schemas: the cards that take dynamic values have widened settings, the others none', () => {
    const count = (schema) => { let n = 0; const seen = new Set(); const walk = (x) => { if (!x || typeof x !== 'object' || seen.has(x)) return; seen.add(x); if (x['x-ui-hints']?.dynamic) n++; Object.values(x).forEach(walk); }; walk(schema); return n; };
    const by = Object.fromEntries(getSchemaEntries().map((e) => [e.tag, count(e.schema)]));
    for (const tag of ['lcards-button', 'lcards-elbow', 'lcards-slider', 'lcards-chart', 'lcards-data-grid', 'lcards-select-menu']) assert.ok(by[tag] > 0, `${tag}: ${by[tag]}`);
    for (const tag of ['lcards-msd-card', 'lcards-astrometrics-card', 'lcards-layout-card', 'lcards-alert-overlay']) assert.equal(by[tag], 0, tag);
});

test('an editor field sees a per-side setting without map_range among its sides', () => {
    const radius = getButtonSchema().properties.style.properties.border.properties.radius;
    const sides = (/** @type {any} */ s) => Object.keys(s.oneOf.find((/** @type {any} */ b) => b.type === 'object').properties);
    assert.ok(sides(radius).includes('map_range'));
    assert.deepEqual(sides(withoutDynamicBranch(radius)), ['top_left', 'top_right', 'bottom_right', 'bottom_left']);
});

test('colours: a colour setting and each state of a state map take map_range; the real button schema agrees', () => {
    const ajv = new Ajv({ strict: false, allowUnionTypes: true });
    // (the setting's own schema: the whole card schema has lists filled in at run time)
    const validate = ajv.compile({ type: 'object', properties: { style: { type: 'object', properties: { card: getButtonSchema().properties.style.properties.card } } } });
    const C = { map_range: { entity: 'sensor.a', input: [0, 100], output: ['#000000', 'var(--lcars-orange)'] } };
    const ok = (/** @type {any} */ style) => validate({ type: 'custom:lcards-button', style });
    assert.ok(ok({ card: { color: { background: C } } }), JSON.stringify(validate.errors));
    assert.ok(ok({ card: { color: { background: { default: C, active: '#ff9900', 'above:50': C } } } }), JSON.stringify(validate.errors));
    assert.ok(ok({ card: { color: { background: '#ff9900' } } }));
    assert.ok(ok({ card: { color: { background: { default: '#ff9900' } } } }));
    assert.equal(ok({ card: { color: { background: { default: 12 } } } }), false, 'a state colour is still a colour');
    // since 2026-12-21 output, input and the rest are optional (a value per state, default, the entity's own colour)
    assert.equal(ok({ card: { color: { background: { map_range: { input: [0, 1] } } } } }), true, 'map_range with no output: the entity\'s own colour');
    assert.equal(ok({ card: { color: { background: { map_range: { output: 'red' } } } } }), false, 'output is a pair');
    // an editor field sees the state map as it was
    const bg = getButtonSchema().properties.style.properties.card.properties.color.properties.background;
    const plain = withoutDynamicBranch(bg);
    const form = plain.oneOf.find((/** @type {any} */ b) => b.type === 'object');
    assert.equal(form.properties.map_range, undefined);
    assert.equal(form.properties.default.type, 'string');
    assert.equal(form.additionalProperties.type, 'string');
});

test('fixed settings are not widened in any card schema', async () => {
    const { takesMapRange } = await import('../../src/cards/schemas/dynamic-values-schema.js');
    const fixed = /(^|\.)(grid_options\..+|z_index|cap_height_ratio|control\.step|value_tween\..+|release\.duration|tracer\.(duration|repeat)|decimals|dash_array|stroke_dash_array|max_items|split\.columns|grid\.(columns|rows)|wind_rose\.(directions|calm)|refresh_interval|refresh_cells)$/;
    const entries = await getSchemaEntries();
    let widened = 0;
    for (const e of (Array.isArray(entries) ? entries : Object.values(entries))) {
        const seen = new Set();
        const walk = (n, path) => {
            if (!n || typeof n !== 'object' || seen.has(n)) return;
            seen.add(n);
            if (path && takesMapRange(n)) { widened++; assert.ok(!fixed.test(path), `${path} takes map_range`); }
            for (const [k, v] of Object.entries(n.properties ?? {})) if (k !== 'map_range') walk(v, path ? `${path}.${k}` : k);
            for (const b of [...(n.oneOf ?? []), ...(n.anyOf ?? [])]) walk(b, path);
        };
        walk(e.schema ?? e, '');
    }
    assert.ok(widened > 100);
});

test('a number-only setting also takes a JavaScript template; the editor view and other strings do not', async () => {
    const { isFollowedNumber, settingAt } = await import('../../src/cards/schemas/dynamic-values-schema.js');
    const schema = withDynamicValues({ type: 'object', properties: {
        size: { type: 'number', minimum: 0, description: 'Size' },
        width: { oneOf: [{ type: 'number' }, { type: 'object', additionalProperties: false, properties: { top: { type: 'number' } } }] },
        length: { type: ['number', 'string'], description: 'Length' },
        name: { type: 'string' },
        parts: { type: 'object', additionalProperties: { type: 'object', properties: { size: { type: 'number' } } } },
    } });
    const ajv = new Ajv({ strict: false, allowUnionTypes: true });
    const valid = ajv.compile(schema);
    assert.equal(valid({ size: '[[[ return 3 ]]]' }), true);
    assert.equal(valid({ size: 'big' }), false);
    assert.equal(valid({ size: 3 }), true);
    assert.equal(valid({ width: '[[[ return 3 ]]]' }), true);
    assert.equal(valid({ width: 'wide' }), false);
    assert.equal(valid({ width: { top: 1 } }), true);
    // the editor sees the number it was
    assert.deepEqual(withoutDynamicBranch(schema.properties.size), { type: 'number', minimum: 0, description: 'Size' });
    assert.equal(withoutDynamicBranch(schema.properties.width).oneOf.length, 2);
    // which settings a template is lifted from
    assert.equal(isFollowedNumber(schema, ['size']), true);
    assert.equal(isFollowedNumber(schema, ['width']), true);
    assert.equal(isFollowedNumber(schema, ['length']), true);
    assert.equal(isFollowedNumber(schema, ['name']), false);
    assert.equal(isFollowedNumber(schema, ['parts', 'anything', 'size']), true);
    assert.equal(settingAt(schema, ['nope', 'x']), null);
});

test('when: the on/off settings that change what a card shows take it; the ones that change how it behaves do not', async () => {
    const { isFollowedBoolean, takesWhen, followKind, settingAt } = await import('../../src/cards/schemas/dynamic-values-schema.js');
    const { followsWhen } = await import('../../src/core/bindings/dynamic-skip.js');
    assert.equal(followsWhen(['text', '*', 'show']), true);
    assert.equal(followsWhen(['show_icon']), true);
    assert.equal(followsWhen(['style', 'gauge', 'indicator', 'enabled']), true);
    assert.equal(followsWhen(['elbow', 'frame', 'top', 'enabled']), true);
    for (const no of [['sounds', 'enabled'], ['control', 'live_update'], ['control', 'invert_value'], ['drag_badge', 'enabled'], ['value_tween', 'enabled'], ['style', 'display', 'tooltip', 'show'], ['debug_zones'], ['interactive'], ['text', '*', 'fit'], ['style', 'animation', 'value_tween', 'enabled'], ['animations', 'enabled']]) {
        assert.equal(followsWhen(no), false, no.join('.'));
    }
    const by = Object.fromEntries(getSchemaEntries().map((e) => [e.tag, e.schema]));
    const button = by['lcards-button'];
    assert.equal(isFollowedBoolean(button, ['show_icon']), true);
    assert.equal(isFollowedBoolean(button, ['text', 'name', 'show']), true);
    assert.equal(isFollowedBoolean(button, ['sounds', 'enabled']), false);
    assert.equal(isFollowedBoolean(button, ['interactive']), false);
    assert.equal(isFollowedBoolean(by['lcards-slider'], ['show_grid']), true);
    assert.equal(isFollowedBoolean(by['lcards-slider'], ['style', 'track', 'segments', 'enabled']), false, 'a key the card never reads');
    assert.equal(isFollowedBoolean(by['lcards-slider'], ['control', 'locked']), true, 'read-only while a condition holds');
    assert.equal(isFollowedBoolean(by['lcards-slider'], ['control', 'live_update']), false);
    assert.equal(isFollowedBoolean(by['lcards-chart'], ['style', 'legend', 'show']), true);
    assert.equal(isFollowedBoolean(by['lcards-chart'], ['show_legend']), false, 'a deprecated key is left as it is');
    assert.equal(isFollowedBoolean(by['lcards-msd-card'], ['show_icon']), false);
    const node = settingAt(button, ['show_icon']);
    assert.equal(takesWhen(node), true);
    assert.equal(followKind(node), 'boolean');
    // the editor sees the switch it was
    assert.equal(withoutDynamicBranch(node).type, 'boolean');
    assert.equal(withoutDynamicBranch(node).pattern, undefined);
    const ajv = new Ajv({ strict: false, allowUnionTypes: true });
    const valid = ajv.compile({ type: 'object', properties: { show_icon: node } });
    assert.equal(valid({ show_icon: true }), true);
    assert.equal(valid({ show_icon: { when: { entity: 'sensor.a', above: 5 } } }), true);
    assert.equal(valid({ show_icon: '[[[ return true ]]]' }), true);
    assert.equal(valid({ show_icon: 'yes' }), false);
    assert.equal(valid({ show_icon: { when: {} } }), false);
    assert.equal(valid({ show_icon: { when: { state: 'on', sometimes: 1 } } }), false);
});

test('a span control in the schemas: a slider\'s range takes map_range like any number; a chart\'s window is text that follows', () => {
    const by = Object.fromEntries(getSchemaEntries().map((e) => [e.tag, e.schema]));
    const slider = by['lcards-slider'], chart = by['lcards-chart'];
    assert.equal(takesMapRange(settingOf(slider, ['control', 'min'])), true);
    assert.equal(takesMapRange(settingOf(slider, ['control', 'max'])), true);
    assert.equal(takesMapRange(settingOf(slider, ['control', 'step'])), false, 'the step stays fixed');

    const ajv = new Ajv({ strict: false, allowUnionTypes: true });
    const span = { map_range: { key: 'time.span', '24h': '24h', '3d': '72h', default: '72h' } };
    for (const path of [['graph_span'], ['span', 'offset']]) {
        const node = settingOf(chart, path);
        const valid = ajv.compile(node);
        const plain = path[0] === 'graph_span' ? '24h' : '+48h';
        assert.equal(valid(plain), true, path.join('.'));
        assert.equal(valid(span), true, path.join('.'));
        assert.equal(valid('soon'), false, 'the pattern still holds for text');
        assert.equal(valid({ key: 'time.span' }), false, 'only the map_range form');
        assert.equal(valid({ map_range: span.map_range, other: 1 }), false);
        // the editors get the text field it was, and no link control (that one maps numbers and colours)
        assert.equal(takesMapRange(node), false);
        const field = withoutDynamicBranch(node);
        assert.equal(field.type, 'string');
        assert.equal(field.properties, undefined);
        assert.equal(field['x-ui-hints']?.dynamic, undefined);
        // the map_range inside is the shared one, not widened again
        assert.equal(node.properties.map_range, mapRangeValueSchema);
    }
});

test('when takes one condition or a list of them; a setting that follows one entity only (warp) takes no list', async () => {
    const { whenSettingSchema, whenOneSettingSchema, settingAt, takesWhen } = await import('../../src/cards/schemas/dynamic-values-schema.js');
    const ajv = new Ajv({ strict: false, allowUnionTypes: true });
    const list = { when: [{ key: 'place', state: 'toronto' }, { key: 'drawer.place', state: false, default: true }] };
    const any = ajv.compile(whenSettingSchema);
    assert.equal(any({ when: { key: 'place', state: 'toronto' } }), true);
    assert.equal(any(list), true);
    assert.equal(any({ when: [] }), false);
    assert.equal(any({ when: [{ key: 'place', sometimes: 1 }] }), false, 'each item is a condition');
    assert.equal(ajv.compile(whenOneSettingSchema)(list), false);
    const by = Object.fromEntries(getSchemaEntries().map((e) => [e.tag, e.schema]));
    // a card's on/off setting, a layout area, a point on the map
    const icon = settingAt(by['lcards-button'], ['show_icon']);
    assert.equal(takesWhen(icon), true);
    const valid = ajv.compile({ type: 'object', properties: { show_icon: icon } });
    assert.equal(valid({ show_icon: list }), true);
    assert.equal(valid({ show_icon: { when: {} } }), false);
});
