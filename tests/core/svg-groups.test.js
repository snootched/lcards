/**
 * SVG groups (src/cards/svg-groups.js): groups and part colours read from a drawing's
 * data-lcards-* markup, svg.groups over them, and the layers they make
 * (reports/schematic-plan.md). The warp core component's drawing
 * (src/core/packs/components/warp_core/warp-core-svg.js, made by scripts/make-warp-core.mjs)
 * is the drawing under test.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { JSDOM } from 'jsdom';
import { groupsFromMarkup, resolveGroups, groupLayers } from '../../src/cards/svg-groups.js';

import { warpCoreSvg as WARP } from '../../src/core/packs/components/warp_core/warp-core-svg.js';

const FILE = new URL('../../src/core/packs/components/warp_core/warp-core-svg.js', import.meta.url);
const FILE_TEXT = readFileSync(FILE, 'utf8');
const parse = (svg) => new JSDOM(svg, { contentType: 'image/svg+xml' }).window.document.documentElement;
const MATTER = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `matter_constrictor_${n}`);

/** Which parts of a level group are lit at a value (as LCARdSButton._resolveSegmentStyleForState decides). */
const lit = (bindings, ids, value) => ids.filter((id) => {
    const { at, rising } = bindings[id].level;
    return rising ? value > at : value < at;
});

test('the warp core declares its groups and part colours in its markup', () => {
    const { groups, fills } = groupsFromMarkup(parse(WARP));
    assert.deepEqual(Object.keys(groups).sort(), ['antimatter', 'hatch', 'matter']);
    assert.equal(groups.matter.type, 'level');
    assert.deepEqual(groups.matter.ids, MATTER, 'ordered from the chamber out, not in drawing order');
    assert.equal(groups.matter.dim, 'var(--lcards-blue-darkest)');
    assert.deepEqual(groups.hatch, { type: 'state', ids: ['dilithium_hatch'], selector: '#dilithium_hatch' });
    assert.equal(fills.matter_constrictor_1, 'var(--lcards-blue-light)');
    assert.equal(Object.keys(fills).length, 29, 'every part has a colour');
    assert.equal(parse(WARP).querySelectorAll('[id]').length, 29, 'only the parts have ids (decoration has none, or it would list as segments)');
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
    assert.deepEqual(bindings.matter_constrictor_3.style.fill, { active: 'var(--lcards-blue-light)', inactive: 'var(--lcards-blue-darkest)' },
        'lit in the part\'s own colour, unlit in the drawing\'s dim colour');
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

test('a group is a segment config shared by its parts: style and actions, with or without an entity', () => {
    const plain = groupsFromMarkup(parse('<svg xmlns="http://www.w3.org/2000/svg"><rect id="a"/><rect id="b"/></svg>'));
    const of = (cfg) => groupLayers(resolveGroups(plain.groups, { lamps: { segments: ['a', 'b'], ...cfg } }), {}).bindings;
    const style = { fill: { active: '#ff0', inactive: '#333' } };
    const tap = { action: 'toggle' };
    assert.deepEqual(of({ entity: 'light.x', attribute: 'effect', style, tap_action: tap }).b,
        { entity: 'light.x', attribute: 'effect', tap_action: tap, style }, 'the group\'s tap action replaces more-info');
    assert.deepEqual(of({ style }).a, { style }, 'no entity: the parts follow the card\'s, with the group\'s colours');
    assert.deepEqual(of({}), {}, 'a group with only parts changes nothing (an animation target)');
    // level without an entity is not gated: the parts keep their look
    assert.equal(of({ type: 'level', style }).a.level, undefined);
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
    // the group's own state colours: a plain colour is the lit one; a map keeps its number keys
    const tank = (style) => groupLayers(resolveGroups(markup.groups, { tank: { type: 'level', segments: ['a'], entity: 'sensor.tank', style } }), {}).bindings.a.style;
    assert.deepEqual(tank({ fill: 'var(--lcars-orange)' }).fill, { inactive: 'var(--lcards-gray-darkest)', active: 'var(--lcars-orange)' });
    assert.deepEqual(tank({ fill: { default: '#111', inactive: '#222', 'above:80': '#f00' }, stroke: '#fff' }),
        { fill: { inactive: '#222', default: '#111', 'above:80': '#f00' }, stroke: '#fff' });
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
    execFileSync(process.execPath, ['scripts/make-warp-core.mjs'], { cwd: new URL('../..', import.meta.url) });
    assert.equal(readFileSync(FILE, 'utf8'), FILE_TEXT, 'run node scripts/make-warp-core.mjs');
    assert.match(WARP, /Star Trek is owned by CBS Studios Inc\./);
});
