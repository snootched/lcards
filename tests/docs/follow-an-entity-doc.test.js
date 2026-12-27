/**
 * doc/core/follow-an-entity.md against the code it describes: the keys and
 * defaults of map_range and when, the comparisons the editor offers, the cards
 * that take followed settings and the settings the page says never follow.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mapRangeValueSchema, whenValueSchema } from '../../src/cards/schemas/dynamic-values-schema.js';
import { DEFAULT_SMOOTH } from '../../src/core/bindings/dynamic-values.js';
import { skipsDynamicValues, followsWhen } from '../../src/core/bindings/dynamic-skip.js';

const page = readFileSync(new URL('../../doc/core/follow-an-entity.md', import.meta.url), 'utf8');
const src = (/** @type {string} */ rel) => readFileSync(new URL(`../../${rel}`, import.meta.url), 'utf8');

/** The rows of the key tables: { key, type, default } by key. */
const rows = Object.fromEntries([...page.matchAll(/^\| `((?:map_range|when)\.[a-z_]+)` \| ([^|]+) \| ([^|]+) \|/gm)].map((m) => [m[1], { type: m[2].trim(), default: m[3].trim() }]));

test('the map_range table lists every key of the schema, and no other', () => {
    const documented = Object.keys(rows).filter((k) => k.startsWith('map_range.')).map((k) => k.slice(10)).sort();
    assert.deepEqual(documented, Object.keys(mapRangeValueSchema.properties).sort());
    // nothing is required: an entity defaults to the card's, a default alone needs none
    assert.equal(/** @type {any} */ (mapRangeValueSchema).required, undefined);
    // the keys the schema leaves open are the states
    assert.ok(page.includes('| `map_range.<state>` |'));
});

test('the when table lists every key of the schema, and no other', () => {
    const documented = Object.keys(rows).filter((k) => k.startsWith('when.')).map((k) => k.slice(5)).sort();
    assert.deepEqual(documented, Object.keys(whenValueSchema.properties).sort());
});

test('the defaults on the page are the code\'s: clamp, smooth, the glide time and the chart\'s redraw rate', () => {
    assert.equal(rows['map_range.clamp'].default, `\`${mapRangeValueSchema.properties.clamp.default}\``);
    assert.ok(rows['map_range.smooth'].default.startsWith(`\`${DEFAULT_SMOOTH}\``), rows['map_range.smooth'].default);
    // the astrometrics card keeps its own, longer glide
    assert.match(src('src/core/astrometrics/bindings.js'), /DEFAULT_SMOOTH_MS = 600;/);
    assert.ok(page.includes('(`600` on an astrometrics card)'));
    assert.equal(mapRangeValueSchema.properties.smooth.default, DEFAULT_SMOOTH);
    assert.ok(page.includes(`glides to its new value over ${DEFAULT_SMOOTH} ms`));
    // "at most four times a second": the chart's interval
    const interval = Number(src('src/cards/lcards-chart.js').match(/static DYNAMIC_VALUES_INTERVAL = (\d+)/)?.[1]);
    assert.equal(interval, 250);
    assert.ok(page.includes('at most four times a second'));
    assert.match(src('src/cards/lcards-chart.js'), /static DYNAMIC_VALUES_SMOOTH = false/, 'the page says a chart changes at once');
});

test('the comparisons the page lists are the ones the editor\'s panel offers', () => {
    const labels = [...src('src/editor/components/shared/follow-entity-field.js').matchAll(/\{ value: '[a-z_]+', label: '(is[a-z ]*)' \}/g)].map((m) => m[1]);
    assert.ok(labels.length >= 7);
    const sentence = page.match(/A switch shows the entity and a comparison: ([^\n]+)/)?.[1] ?? '';
    for (const label of labels) assert.ok(sentence.includes(label), `"${label}" is not in: ${sentence}`);
});

test('the cards the page says do not follow are the ones that opt out, and no other card does; astrometrics follows on its own', () => {
    const optOut = ['src/cards/lcards-msd.js', 'src/cards/lcards-astrometrics-card.js'];
    for (const file of optOut) assert.match(src(file), /static DYNAMIC_VALUES = false/, file);
    for (const file of ['lcards-button.js', 'lcards-elbow.js', 'lcards-slider.js', 'lcards-chart.js', 'lcards-data-grid.js', 'lcards-select-menu.js']) {
        assert.doesNotMatch(src(`src/cards/${file}`), /static DYNAMIC_VALUES = false/, file);
    }
    // the astrometrics card opts out of the shared walk and follows through its own bindings
    assert.ok(page.includes('| The astrometrics card: numbers and colours of points and objects, and the card\'s time settings | Yes: `map_range`'));
    assert.ok(page.includes('| The master systems display card | No'));
});

test('the settings the page says never follow are skipped by the runtime, and the switches it names follow', () => {
    for (const [key, parent] of [['grid_options', null], ['z_index', null], ['step', 'control'], ['duration', 'tracer'], ['decimals', 'format'], ['dash_array', 'stroke'], ['columns', 'grid'], ['rows', 'grid'], ['tap_action', null], ['sources', null], ['value_tween', null]]) {
        assert.equal(skipsDynamicValues(key, parent), true, `${parent ?? ''}.${key}`);
    }
    // a slider's range follows (a timeline whose span is a console key), its step does not
    for (const key of ['min', 'max']) assert.equal(skipsDynamicValues(key, 'control'), false, `control.${key}`);
    assert.ok(page.includes('a slider\'s `control.step`'));
    for (const path of [['show_icon'], ['text', 'name', 'show'], ['control', 'locked'], ['style', 'gauge', 'scale', 'labels', 'enabled'], ['style', 'border', 'left', 'enabled'], ['elbow', 'frame', 'top', 'enabled'], ['style', 'grid', 'show'], ['style', 'zero_line']]) {
        assert.equal(followsWhen(path), true, path.join('.'));
    }
    // the ones that change how a card behaves do not
    for (const path of [['sounds', 'enabled'], ['value_tween', 'enabled'], ['drag_badge', 'enabled']]) assert.equal(followsWhen(path), false, path.join('.'));
});
