/**
 * SVG groups (src/cards/svg-groups.js): groups and part colours read from a drawing's
 * data-lcards-* markup, svg.groups over them, and the layers and pulse they make
 * (reports/schematic-plan.md). The built-in warp core (src/assets/svg/warp-core.svg,
 * made by scripts/make-schematic-warp-core.mjs) is the drawing under test.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { JSDOM } from 'jsdom';
import { groupsFromMarkup, resolveGroups, groupLayers } from '../../src/cards/svg-groups.js';
import { stateKeyFor } from '../../src/utils/state-color-resolver.js';

const FILE = new URL('../../src/assets/svg/warp-core.svg', import.meta.url);
const WARP = readFileSync(FILE, 'utf8');
const parse = (svg) => new JSDOM(svg, { contentType: 'image/svg+xml' }).window.document.documentElement;
const MATTER = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `matter_constrictor_${n}`);

/** Which parts of a level group are lit at a value (the state key the button would pick). */
const lit = (bindings, ids, value) => ids.filter((id) => stateKeyFor({ actualState: String(value), classifiedState: 'active', colorConfig: bindings[id].style.fill }) !== 'default');

test('the warp core declares its groups and part colours in its markup', () => {
    const { groups, fills } = groupsFromMarkup(parse(WARP));
    assert.deepEqual(Object.keys(groups).sort(), ['antimatter', 'hatch', 'matter', 'pulse']);
    assert.equal(groups.matter.type, 'level');
    assert.deepEqual(groups.matter.ids, MATTER, 'ordered from the chamber out, not in drawing order');
    assert.equal(groups.matter.dim, 'var(--lcards-blue-darkest)');
    assert.deepEqual(groups.hatch, { type: 'state', ids: ['dilithium_hatch'], selector: '#dilithium_hatch' });
    assert.equal(groups.pulse.type, 'pulse');
    assert.deepEqual(groups.pulse.ids, [], 'the glow pills are not parts');
    assert.equal(groups.pulse.selector, '[data-lcards-group~="pulse"] > *');
    assert.equal(fills.matter_constrictor_1, 'var(--lcards-blue-light)');
    assert.equal(Object.keys(fills).length, 29, 'every part has a colour');
});

test('a level group lights its parts in order by the share of input the value reached', () => {
    const markup = groupsFromMarkup(parse(WARP));
    const groups = resolveGroups(markup.groups, { matter: { entity: 'sensor.out', input: [0, 80] } });
    const { bindings, defaults } = groupLayers(groups, markup.fills);
    assert.deepEqual(lit(bindings, MATTER, 0), []);
    assert.deepEqual(lit(bindings, MATTER, 5), ['matter_constrictor_1']);
    assert.deepEqual(lit(bindings, MATTER, 40), MATTER.slice(0, 4));
    assert.deepEqual(lit(bindings, MATTER, 500), MATTER);
    assert.deepEqual(lit(bindings, MATTER, -3), []);
    assert.equal(bindings.matter_constrictor_3.entity, 'sensor.out');
    assert.equal(bindings.matter_constrictor_3.style.fill.default, 'var(--lcards-blue-darkest)');
    assert.ok(Object.values(bindings.matter_constrictor_3.style.fill).includes('var(--lcards-blue-light)'), 'lit in the part\'s own colour');
    assert.equal(bindings.antimatter_constrictor_1, undefined, 'an unbound group changes nothing');
    assert.deepEqual(defaults.reaction_chamber, { style: { fill: 'var(--lcards-gray-dark)' } });
});

test('a level group follows an attribute and a high-to-low input', () => {
    const markup = groupsFromMarkup(parse(WARP));
    const ids = markup.groups.antimatter.ids;
    const { bindings } = groupLayers(resolveGroups(markup.groups, { antimatter: { entity: 'light.x', attribute: 'brightness', input: [255, 0] } }), markup.fills);
    assert.equal(bindings.antimatter_constrictor_1.attribute, 'brightness');
    assert.deepEqual(lit(bindings, ids, 250), ['antimatter_constrictor_1']);
    assert.deepEqual(lit(bindings, ids, 0), ids);
});

test('a state group follows the entity and taps through to more-info', () => {
    const markup = groupsFromMarkup(parse(WARP));
    const { bindings } = groupLayers(resolveGroups(markup.groups, { hatch: { entity: 'sensor.dilithium' } }), markup.fills);
    assert.deepEqual(bindings.dilithium_hatch, { entity: 'sensor.dilithium', tap_action: { action: 'more-info' } });
});

test('a pulse group runs by default, follows its entity\'s value, or stops', () => {
    const markup = groupsFromMarkup(parse(WARP));
    const own = groupLayers(markup.groups, markup.fills).animations;
    assert.equal(own.length, 1);
    assert.equal(own[0].target, '[data-lcards-group~="pulse"] > *');
    assert.equal(own[0].params.duration, 2400);
    const bound = groupLayers(resolveGroups(markup.groups, { pulse: { entity: 'sensor.warp', input: [0, 9] } }), markup.fills).animations;
    assert.deepEqual(bound[0].params.duration, { map_range: { entity: 'sensor.warp', input: [0, 9], output: [2400, 600], clamp: true } });
    assert.deepEqual(groupLayers(resolveGroups(markup.groups, { pulse: { enabled: false } }), markup.fills).animations, []);
});

test('svg.groups makes a group of its own on any drawing, or changes one', () => {
    const plain = '<svg xmlns="http://www.w3.org/2000/svg"><rect id="a"/><rect id="b"/><rect id="c"/></svg>';
    const markup = groupsFromMarkup(parse(plain));
    assert.deepEqual(markup.groups, {});
    const groups = resolveGroups(markup.groups, { tank: { type: 'level', segments: ['c', 'b', 'a'], entity: 'sensor.tank' } });
    assert.deepEqual(groups.tank.ids, ['c', 'b', 'a']);
    assert.equal(groups.tank.selector, '#c, #b, #a');
    const { bindings } = groupLayers(groups, {});
    assert.deepEqual(lit(bindings, ['c', 'b', 'a'], 50), ['c', 'b']);
    // a group colour for the lit parts
    const coloured = groupLayers(resolveGroups(markup.groups, { tank: { type: 'level', segments: ['a'], entity: 'sensor.tank', color: 'var(--lcars-orange)' } }), {});
    assert.ok(Object.values(coloured.bindings.a.style.fill).includes('var(--lcars-orange)'));
    // a markup group, re-typed and narrowed in YAML
    const warp = groupsFromMarkup(parse(WARP));
    const narrowed = resolveGroups(warp.groups, { matter: { segments: ['matter_constrictor_1'], type: 'state' } });
    assert.deepEqual([narrowed.matter.type, narrowed.matter.ids], ['state', ['matter_constrictor_1']]);
});

test('markup: a part joins several groups; order and a default entity', () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg">
        <rect id="x2" data-lcards-group="row all" data-lcards-order="2" data-lcards-type="level" data-lcards-entity="sensor.row"/>
        <rect id="x1" data-lcards-group="row all" data-lcards-order="1"/>
        <rect id="x3" data-lcards-group="all"/></svg>`;
    const { groups } = groupsFromMarkup(parse(svg));
    assert.deepEqual(groups.row.ids, ['x1', 'x2']);
    assert.equal(groups.row.entity, 'sensor.row');
    assert.deepEqual(groups.all.ids, ['x1', 'x2', 'x3']);
    // a data-lcards-type applies to every group its element names
    assert.equal(groups.all.type, 'level');
});

test('the drawing is the script\'s output and credits the design', () => {
    execFileSync(process.execPath, ['scripts/make-schematic-warp-core.mjs'], { cwd: new URL('../..', import.meta.url) });
    assert.equal(readFileSync(FILE, 'utf8'), WARP, 'run node scripts/make-schematic-warp-core.mjs');
    assert.match(WARP, /Star Trek is owned by CBS Studios Inc\./);
});
