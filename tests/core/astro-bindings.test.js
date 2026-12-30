/**
 * Astrometrics settings from entities (R4b, src/core/astrometrics/bindings.js):
 * which keys bind (any depth, positions and text left out), the mapping
 * (range default from min / max, clamp, raw without to, missing values),
 * dates, object colours (state maps and templates), values set into a config,
 * the tour's stops, and the ease.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  collectBindings, bindingKey, roundedSetting, settingConfig, mapEntity, mapNumber, stateValues, dateValue, entityColor, templateColor, SKIP, withValues, isTourView, tourStop, easeStep, isBinding, isTemplateValue,
  DEFAULT_SMOOTH_MS, whenValue
} from '../../src/core/astrometrics/bindings.js';

import { WHOLE_NUMBER_KEYS, LIVE_TYPE_KEYS } from '../../src/core/astrometrics/names.js';
import { astrometricsSchema } from '../../src/cards/schemas/astrometrics-schema.js';

const shields = (state, attrs = { min: 0, max: 100 }) => ({ entity_id: 'input_number.shields', state: String(state), attributes: attrs });

test('collectBindings: object and point keys at any depth; live keys; card time_scale and clock; positions and text left out', () => {
  const config = {
    time_scale: { entity: 'input_number.speed', output: [0, 4] },
    clock: { rate: { entity: 'input_number.rate' }, date: { entity: 'input_datetime.date' } },
    points: [
      { id: 'ship', xyz: { entity: 'device_tracker.ship' }, alt: { entity: 'sensor.alt' }, label: '{entity.state}', text: { label: { content: '[[[ return 1 ]]]' } } },
      { id: 'plain', xyz: [0, 0, 0] }
    ],
    objects: [
      { type: 'sphere', id: 'bubble', opacity: { entity: 'input_number.shields', output: [0, 0.6], smooth: 1000 }, radius: { entity: 'sensor.r' } },
      { type: 'grid', id: 'well', shape: 'well', deform: [{ type: 'wobble', amplitude: "[[[ return states['input_number.power'].state / 100 ]]]" }] },
      { type: 'ring', id: 'r', tap_action: { action: 'more-info', entity: 'light.x' } },
      { type: 'system', id: 'sys', units: 'km' }
    ]
  };
  const list = collectBindings(config);
  const keys = list.map(bindingKey).sort();
  assert.deepEqual(keys, [
    'card::clock.date', 'card::clock.rate', 'card::time_scale',
    'object:bubble:opacity', 'object:bubble:radius', 'object:well:deform.0.amplitude',
    'point:ship:alt'
  ]);
  const by = Object.fromEntries(list.map((b) => [bindingKey(b), b]));
  assert.equal(by['object:bubble:opacity'].live, true);
  assert.equal(by['object:bubble:opacity'].smooth, 1000);
  assert.equal(by['object:bubble:radius'].smooth, DEFAULT_SMOOTH_MS);
  assert.equal(by['object:well:deform.0.amplitude'].live, false, 'a deform step rebuilds');
  assert.deepEqual(by['object:well:deform.0.amplitude'].entities, ['input_number.power'], 'a template\'s entities');
  assert.equal(by['card::time_scale'].live, true);
  assert.equal(by['card::clock.date'].kind, 'date');
  assert.equal(by['point:ship:alt'].live, false);
});

test('isBinding and isTemplateValue', () => {
  assert.equal(isBinding({ entity: 'sensor.x' }), true);
  assert.equal(isBinding({ entity: '' }), false);
  assert.equal(isBinding([1, 2]), false);
  assert.equal(isTemplateValue('{{ 1 }}'), true);
  assert.equal(isTemplateValue('tilted'), false);
});

test('mapping (map_range words): input from min / max, else 0 to 100; clamped unless clamp: false; no output is the raw number; missing values are null', () => {
  const spec = { entity: 'input_number.shields', output: [0, 0.6] };
  assert.equal(mapEntity(spec, shields(50)), 0.3);
  assert.equal(mapEntity(spec, shields(120)), 0.6, 'clamped high');
  assert.equal(mapEntity(spec, shields(-5)), 0, 'clamped low');
  assert.ok(Math.abs(mapEntity(spec, shields(15, { min: 10, max: 35 })) - 0.12) < 1e-12, 'the entity\'s own min and max');
  assert.equal(mapEntity({ ...spec, input: [0, 200] }, shields(100)), 0.3, 'input wins');
  assert.ok(Math.abs(mapEntity({ ...spec, clamp: false }, shields(120)) - 0.72) < 1e-12, 'clamp: false carries on past the end');
  assert.equal(mapEntity({ entity: 'sensor.x' }, shields(42)), 42, 'no output: the number as it is');
  assert.equal(mapEntity({ entity: 'sensor.x', attribute: 'level', output: [0, 1] }, { state: 'on', attributes: { level: 25 } }), 0.25, 'an attribute');
  assert.equal(mapEntity(spec, shields('unavailable')), null);
  assert.equal(mapEntity(spec, undefined), null);
  assert.equal(mapNumber(null, ' 7 '), 7, 'a template result');
  assert.equal(mapNumber(null, true), null);
  assert.equal(mapNumber({ output: [10, 20] }, 50), 15, 'output with the default 0 to 100 input');
  // default: the setting's value while the entity has no number (a light that is off has no brightness)
  const lamp = { entity: 'light.desk', attribute: 'brightness', input: [0, 255], output: [2, 40], default: 2 };
  assert.equal(mapEntity(lamp, { state: 'off', attributes: {} }), 2, 'off: no brightness');
  assert.equal(mapEntity(lamp, { state: 'on', attributes: { brightness: 255 } }), 40);
  // no attribute: off and on are the ends of input
  assert.equal(mapEntity({ ...lamp, attribute: undefined }, { state: 'on', attributes: {} }), 40, 'on: the high end');
  assert.equal(mapEntity({ ...lamp, attribute: undefined }, { state: 'off', attributes: {} }), 2, 'off: the low end');
  assert.equal(mapEntity({ entity: 'input_boolean.x' }, { state: 'on', attributes: {} }), 100, 'no output: the high end of input as it is');
  assert.equal(mapEntity({ entity: 'input_boolean.x', output: [0, 1] }, { state: 'on', attributes: { min: 0, max: 100 } }), 1);
  assert.equal(mapEntity({ ...lamp, attribute: undefined }, { state: 'playing', attributes: {} }), 2, 'another word: default');
  assert.equal(mapEntity({ ...lamp, attribute: undefined }, { state: 'unavailable', attributes: {} }), 2, 'unavailable: default');
  assert.equal(mapEntity(lamp, undefined), 2, 'no entity');
  assert.equal(mapEntity({ ...lamp, default: 'x' }, { state: 'off', attributes: {} }), null, 'a default that is not a number is none');
  // the old R4b words (never released) are not read: the setting gets the entity's number as it is
  assert.equal(mapNumber({ to: [10, 20], range: [0, 200] }, 50), 50);
});

test('a value per state (the state colour keys, with numbers): a matching state wins, then the range, then default', () => {
  const tv = { entity: 'media_player.tv', playing: 1, paused: 0.4, default: 0.1 };
  const st = (state, attributes = {}) => ({ state, attributes });
  assert.equal(mapEntity(tv, st('playing'), 'active'), 1, 'the exact state');
  assert.equal(mapEntity(tv, st('paused'), 'active'), 0.4);
  assert.equal(mapEntity(tv, st('idle'), 'inactive'), 0.1, 'no match, no number: default (not the range ends)');
  assert.equal(mapEntity({ ...tv, inactive: 0.2 }, st('idle'), 'inactive'), 0.2, 'the classified state');
  assert.equal(mapEntity({ ...tv, unavailable: 0 }, st('unavailable'), 'unavailable'), 0);
  // ranges and zero on the state, a number otherwise mapped
  const cpu = { entity: 'sensor.cpu', 'above:80': 60, zero: 0, output: [5, 20] };
  assert.equal(mapEntity(cpu, st('90'), 'inactive'), 60, 'a range key');
  assert.equal(mapEntity(cpu, st('0'), 'inactive'), 0, 'zero');
  assert.equal(mapEntity(cpu, st('50'), 'inactive'), 12.5, 'no key matches: the range mapping');
  // against an attribute
  const lamp = { entity: 'light.desk', attribute: 'brightness', 'below:50': 1, output: [0, 10], input: [0, 255] };
  assert.equal(mapEntity(lamp, st('on', { brightness: 20 }), 'active'), 1);
  assert.equal(mapEntity(lamp, st('on', { brightness: 255 }), 'active'), 10);
  // no state keys, read by the state: the classified state picks the end of input
  const range = { entity: 'media_player.tv', output: [2, 40], default: 2 };
  assert.equal(mapEntity(range, st('playing'), 'active'), 40, 'playing is active');
  assert.equal(mapEntity(range, st('idle'), 'inactive'), 2);
  assert.equal(mapEntity({ entity: 'person.jay', output: [5, 20] }, st('home'), 'active'), 20, 'home is active');
  assert.equal(mapEntity(range, st('unavailable'), 'unavailable'), 2, 'unavailable: default');
  // brightness_pct, the other cards' virtual attribute: 0 to 100 %, 0 while off
  const pct = { entity: 'light.desk', attribute: 'brightness_pct', output: [0, 10] };
  assert.equal(mapEntity(pct, st('on', { brightness: 255 }), 'active'), 10);
  assert.equal(mapEntity(pct, st('on', { brightness: 128 }), 'active'), 5);
  assert.equal(mapEntity(pct, st('off', { brightness: null }), 'inactive'), 0, 'off: 0 %');
  assert.equal(mapEntity({ ...pct, output: undefined, 'below:30': 1 }, st('on', { brightness: 51 }), 'active'), 1, 'a range against the percentage');
  // the state keys a binding has, and only numbers
  assert.deepEqual(stateValues({ entity: 'x', output: [0, 1], smooth: 4, playing: 1, home: 'x', 'above:80': 2 }), { playing: 1, 'above:80': 2 });
});

test('dates: an input_datetime state or attribute, a template result; unknown is none', () => {
  assert.equal(dateValue({ entity: 'input_datetime.d' }, { state: '2026-10-30 12:00:00', attributes: {} }), '2026-10-30 12:00:00');
  assert.equal(dateValue({ entity: 'sensor.d', attribute: 'when' }, { state: 'x', attributes: { when: '2000-01-01' } }), '2000-01-01');
  assert.equal(dateValue({ entity: 'input_datetime.d' }, { state: 'unknown' }), null);
  assert.equal(dateValue(null, '1969-07-20'), '1969-07-20');
  assert.equal(dateValue(null, ''), null);
});

test('withValues: sets numbers at paths (copies along them), null removes the key', () => {
  const obj = { id: 'w', deform: [{ type: 'wobble', amplitude: { entity: 'x' } }], opacity: { entity: 'y' }, keep: { a: 1 } };
  const out = withValues(obj, [[['deform', 0, 'amplitude'], 0.3], [['opacity'], null]]);
  assert.equal(out.deform[0].amplitude, 0.3);
  assert.equal(out.deform[0].type, 'wobble');
  assert.equal('opacity' in out, false);
  assert.equal(out.keep, obj.keep, 'untouched parts are shared');
  assert.deepEqual(obj.deform[0].amplitude, { entity: 'x' }, 'the original is not changed');
});

test('tour: a number picks views[n] (rounded, clamped), text names a view, a stop may set the clock', () => {
  const tour = { entity: 'input_number.stage', views: ['galaxy', { view: 'earth', date: 'now', rate: 0 }, 'sol'] };
  assert.equal(isTourView(tour), true);
  assert.equal(isTourView('galaxy'), false);
  assert.deepEqual(tourStop(tour, { state: '0' }), { view: 'galaxy' });
  assert.deepEqual(tourStop(tour, { state: '1.2' }), { view: 'earth', date: 'now', rate: 0 });
  assert.deepEqual(tourStop(tour, { state: '9' }), { view: 'sol' }, 'clamped');
  assert.deepEqual(tourStop(tour, { state: 'sol' }), { view: 'sol' }, 'a name');
  assert.deepEqual(tourStop({ entity: 'input_select.v' }, { state: 'mars' }), { view: 'mars' }, 'no list: the state names the view');
  assert.equal(tourStop(tour, { state: 'unavailable' }), null);
  assert.equal(tourStop(tour, undefined), null);
  // default: the value while the entity or the key has none
  assert.deepEqual(tourStop({ ...tour, default: 2 }, undefined), { view: 'sol' });
  assert.deepEqual(tourStop({ ...tour, default: 'sol' }, { state: 'unavailable' }), { view: 'sol' });
  assert.deepEqual(tourStop({ ...tour, default: 2 }, { state: '0' }), { view: 'galaxy' }, 'a value of its own wins');
});

test('easeStep: smoothstep from to, done at the end, 0 ms steps', () => {
  assert.deepEqual(easeStep(0, 1, 0, 600, 0), { value: 0, done: false });
  assert.equal(easeStep(0, 1, 0, 600, 300).value, 0.5);
  assert.deepEqual(easeStep(0, 1, 0, 600, 600), { value: 1, done: true });
  assert.deepEqual(easeStep(0, 1, 0, 0, 0), { value: 1, done: true });
});

test('whole-number settings: count, arms, lobes ... bind (any depth), their values rounded; seeds and card keys are not whole', () => {
  const list = collectBindings({
    time_scale: { entity: 'input_number.speed' },
    objects: [
      { type: 'belt', id: 'belt', count: { entity: 'input_number.rocks', output: [100, 500] }, seed: 2 },
      { type: 'galaxy', id: 'g', arms: { count: "[[[ return 3 ]]]" }, stars: { count: { entity: 'sensor.s' } } },
      { type: 'grid', id: 'well', deform: [{ type: 'wobble', lobes: { entity: 'input_number.lobes' }, amplitude: { entity: 'input_number.a' } }] }
    ]
  });
  const by = Object.fromEntries(list.map((b) => [bindingKey(b), b]));
  for (const k of ['object:belt:count', 'object:g:arms.count', 'object:g:stars.count', 'object:well:deform.0.lobes']) {
    assert.equal(by[k]?.kind, 'whole', k);
    assert.equal(by[k].live, k === 'object:belt:count', k === 'object:belt:count' ? 'a belt draws fewer in place' : `${k} rebuilds its object`);
  }
  assert.equal(by['object:well:deform.0.amplitude'].kind, 'number');
  assert.equal(by['card::time_scale'].kind, 'number');
  assert.equal(roundedSetting(by['object:belt:count'], mapNumber(by['object:belt:count'].spec, '33.3')), 233);
  assert.equal(roundedSetting(by['object:belt:count'], null), null);
  assert.equal(roundedSetting(by['object:well:deform.0.amplitude'], 0.37), 0.37, 'a decimal key as it is');
});

test('whole-number settings: the schema\'s integer settings (an integer, a binding or a template) are exactly WHOLE_NUMBER_KEYS', () => {
  /** @type {Set<string>} */
  const found = new Set();
  const seen = new Set();
  /** @param {any} node */
  const visit = (node) => {
    if (!node || typeof node !== 'object' || seen.has(node)) return;
    seen.add(node);
    for (const [k, v] of Object.entries(node.properties ?? {})) {
      const alts = /** @type {any} */ (v)?.anyOf;
      if (Array.isArray(alts) && alts[0]?.type === 'integer' && alts.some((/** @type {any} */ a) => a?.properties?.entity)) found.add(k);
    }
    for (const v of Object.values(node)) if (v && typeof v === 'object') visit(v);
  };
  visit(astrometricsSchema);
  assert.deepEqual([...found].sort(), [...WHOLE_NUMBER_KEYS].sort());
});

test('a pair setting: each side can follow its own entity, the values go back into the pair', () => {
  const config = {
    objects: [{ type: 'belt', id: 'belt', radius: [{ entity: 'input_number.a', output: [40, 60] }, { entity: 'input_number.b', output: [100, 120] }] }]
  };
  const list = collectBindings(config);
  assert.deepEqual(list.map(bindingKey).sort(), ['object:belt:radius.0', 'object:belt:radius.1']);
  for (const b of list) assert.equal(b.live, true, 'a belt takes each side in place (LIVE_TYPE_KEYS)');
  // another type's pair side rebuilds
  const image = collectBindings({ objects: [{ type: 'image', id: 'pic', size: [{ entity: 'input_number.w' }, 100] }] });
  assert.equal(image[0].live, false);
  const values = new Map([['object:belt:radius.0', 50], ['object:belt:radius.1', 110]]);
  assert.deepEqual(settingConfig(config, list, values).objects[0].radius, [50, 110]);
  // before a side has a value: undefined there, so the builder's default for that side
  assert.deepEqual(settingConfig(config, list, new Map([['object:belt:radius.1', 110]])).objects[0].radius, [undefined, 110]);
});

test('per-type live keys (LIVE_TYPE_KEYS): a belt\'s thickness and count ease; count builds for the top of output (or the most)', () => {
  const config = {
    objects: [
      { type: 'belt', id: 'belt', thickness: { entity: 'input_number.t' }, count: { entity: 'input_number.n', output: [100, 2400.4] } },
      { type: 'belt', id: 'tpl', count: "[[[ return 10 ]]]" },
      { type: 'galaxy', id: 'g', thickness: { entity: 'input_number.t' } }
    ]
  };
  const list = collectBindings(config);
  const by = Object.fromEntries(list.map((b) => [bindingKey(b), b]));
  assert.equal(by['object:belt:thickness'].live, true);
  assert.equal(by['object:belt:thickness'].most, undefined);
  assert.equal(by['object:belt:count'].live, true);
  assert.equal(by['object:belt:count'].most, 2401, 'the top of output, up');
  assert.equal(by['object:tpl:count'].most, LIVE_TYPE_KEYS.belt.most?.count, 'a template: the most a belt draws');
  assert.equal(by['object:g:thickness'].live, false, 'not a galaxy\'s');
  const built = settingConfig(config, list, new Map([['object:belt:count', 300]])).objects[0];
  assert.equal(built.count, 300);
  assert.deepEqual(built._most, { count: 2401 });
});

test('object colours (NB2b): color at any depth, colors items and fill.effect colours bind as colours, never live; a point\'s colour is its label\'s', () => {
  const config = {
    points: [{ id: 'p', entity: 'light.x', color: { active: 'red', default: 'blue' } }],
    objects: [
      { type: 'nebula', id: 'neb', colors: ['var(--lcars-blue)', { entity: 'input_select.alert', red: 'var(--lcars-red)' }], core: { color: '{{ states("sensor.c") }}' } },
      { type: 'grid', id: 'g', color: { entity: 'input_boolean.on', active: 'orange' }, fill: { effect: { preset: 'plasma', color_a: '[[[ return "red" ]]]' } } },
      { type: 'comet', id: 'c', ion_tail: { color: { entity: 'sensor.t', 'above:50': 'red' } }, opacity: { entity: 'input_number.o' } }
    ]
  };
  const list = collectBindings(config);
  const colors = list.filter((b) => b.kind === 'color').map(bindingKey).sort();
  assert.deepEqual(colors, ['object:c:ion_tail.color', 'object:g:color', 'object:g:fill.effect.color_a', 'object:neb:colors.1', 'object:neb:core.color']);
  assert.ok(list.filter((b) => b.kind === 'color').every((b) => !b.live));
  assert.ok(!list.some((b) => b.scope === 'point'), 'a point\'s state colour is not a setting');
  assert.deepEqual(list.find((b) => bindingKey(b) === 'object:neb:colors.1')?.entities, ['input_select.alert']);
  assert.deepEqual(list.find((b) => bindingKey(b) === 'object:neb:core.color')?.entities, ['sensor.c']);
  // a plain colour is not a binding
  assert.equal(collectBindings({ objects: [{ type: 'grid', id: 'g', color: 'red', colors: ['red', 'blue'] }] }).length, 0);
});

test('entityColor: the state colour words (a state, active / inactive, unavailable, zero, ranges, default), attribute, the entity\'s own colour', () => {
  const ent = (state, attributes = {}) => ({ entity_id: 'x.y', state, attributes });
  const map = { entity: 'x.y', heat: 'orange', active: 'green', inactive: 'gray', unavailable: 'black', default: 'blue' };
  assert.equal(entityColor(map, ent('heat'), 'active'), 'orange', 'an exact state wins');
  assert.equal(entityColor(map, ent('on'), 'active'), 'green');
  assert.equal(entityColor(map, ent('off'), 'inactive'), 'gray');
  assert.equal(entityColor(map, undefined, 'unavailable'), 'black', 'no entity: unavailable');
  assert.equal(entityColor({ entity: 'x.y', default: 'blue' }, ent('on'), 'active'), 'blue');
  const ranges = { entity: 'sensor.t', zero: 'white', 'above:80': 'red', 'below:20': 'blue', default: 'green' };
  assert.equal(entityColor(ranges, ent('0'), 'active'), 'white');
  assert.equal(entityColor(ranges, ent('90'), 'active'), 'red');
  assert.equal(entityColor(ranges, ent('10'), 'active'), 'blue');
  assert.equal(entityColor(ranges, ent('50'), 'active'), 'green');
  // attribute: matched (and ranged) instead of the state
  assert.equal(entityColor({ entity: 'climate.x', attribute: 'hvac_action', heating: 'red', default: 'blue' }, ent('heat', { hvac_action: 'heating' }), 'active'), 'red');
  assert.equal(entityColor({ entity: 'light.x', attribute: 'brightness', 'above:200': 'white', default: 'gray' }, ent('on', { brightness: 250 }), 'active'), 'white');
  // no key matches: the value itself when it is a colour
  assert.equal(entityColor({ entity: 'light.x', attribute: 'rgb_color' }, ent('on', { rgb_color: [255, 120, 0] }), 'active'), 'rgb(255, 120, 0)');
  assert.equal(entityColor({ entity: 'input_text.c' }, ent('var(--lcars-red)'), 'active'), 'var(--lcars-red)');
  assert.equal(entityColor({ entity: 'input_text.c' }, ent('hello'), 'active'), null, 'not a colour: the default');
  assert.equal(entityColor({ entity: 'light.x', attribute: 'rgb_color' }, ent('off', {}), 'inactive'), null);
});

test('templateColor: text as it is, [r, g, b] as rgb(), nothing or unknown is the default', () => {
  assert.equal(templateColor(' var(--lcars-red) '), 'var(--lcars-red)');
  assert.equal(templateColor([10, 20, 30]), 'rgb(10, 20, 30)');
  assert.equal(templateColor(''), null);
  assert.equal(templateColor('unknown'), null);
  assert.equal(templateColor(null), null);
  assert.equal(templateColor(42), null);
});

test('object colours into the config: the resolved colour at its path, none yet: the key\'s default (removed)', () => {
  const config = { objects: [{ type: 'grid', id: 'g', color: { entity: 'input_boolean.on', active: 'orange' }, edges: { color: '[[[ return "red" ]]]' } }] };
  const list = collectBindings(config);
  const values = new Map([[bindingKey(list[0]), 'orange']]);
  const out = settingConfig(config, list, values).objects[0];
  assert.equal(out.color, 'orange');
  assert.deepEqual(out.edges, {});
});

test('object colours in the schema: every object colour takes the entity form (one shared definition); backdrop colours do not', () => {
  const found = [];
  const visit = (s, path) => {
    if (!s || typeof s !== 'object') return;
    if (Array.isArray(s.anyOf) && s.anyOf.some((b) => b?.required?.includes?.('entity') && b.properties?.active && b.properties.active.type !== 'number')) found.push(path);
    for (const [k, v] of Object.entries(s)) if (v && typeof v === 'object') visit(v, `${path}/${k}`);
  };
  const objects = astrometricsSchema.properties.objects;
  visit(objects, 'objects');
  assert.ok(found.length >= 40, `object colours that follow an entity: ${found.length}`);
  const bindings = new Set();
  const collect = (s) => {
    if (!s || typeof s !== 'object') return;
    if (Array.isArray(s.anyOf)) s.anyOf.forEach((b) => { if (b?.properties?.active && b.properties.active.type !== 'number') bindings.add(b); });
    for (const v of Object.values(s)) if (v && typeof v === 'object') collect(v);
  };
  collect(objects);
  assert.equal(bindings.size, 1, 'one shared colour binding');
  // every one sits where collectBindings looks (not under a skipped key: axis_labels, light, marker, ...)
  const hidden = found.map((p) => p.split('/').filter((k) => !/^(properties|anyOf|oneOf|allOf|items|\d+)$/.test(k)))
    .filter((keys) => keys.slice(1, -1).some((k) => SKIP.has(k) && k !== 'objects'));
  assert.deepEqual(hidden, [], 'object colours the bindings never reach');
  found.length = 0;
  visit(astrometricsSchema.properties.backdrop, 'backdrop');
  assert.deepEqual(found, [], 'backdrop colours stay plain');
});

test('seeds never follow an entity or a template: a new seed would rebuild the object with a jump (2026-11-08)', () => {
  const config = {
    objects: [
      { type: 'nebula', seed: { entity: 'input_number.x' }, opacity: { entity: 'input_number.y' } },
      { type: 'grid', noise: { seed: "[[[ return 3 ]]]" } }
    ]
  };
  const keys = collectBindings(config).map((b) => JSON.stringify(b.path ?? b));
  assert.ok(!keys.some((k) => k.includes('seed')), keys.join(' '));
  assert.ok(keys.some((k) => k.includes('opacity')));
});

test('when with a list on a point: it reads every condition\'s key, and is on while all hold', () => {
    const visible = { when: [{ key: 'place', state: 'toronto' }, { key: 'drawer.place', state: false, default: true }, { entity: 'binary_sensor.door', state: 'on' }] };
    assert.equal(isBinding(visible), true);
    assert.equal(isBinding({ when: [{ state: 'on' }] }), false, 'a condition that names nothing to read');
    const list = collectBindings({ console: 'wx', points: [{ id: 'p', at: [0, 0, 0], visible }] });
    const b = list.find((x) => x.path.join('.') === 'visible');
    assert.ok(b, 'the point\'s visible is a setting that follows');
    assert.equal(b.kind, 'bool');
    assert.deepEqual(b.entities, ['console!wx!place', 'console!wx!drawer.place', 'binary_sensor.door']);
    const state = (/** @type {any} */ v) => ({ state: String(v), attributes: {} });
    const at = (/** @type {Record<string, any>} */ keys) => whenValue(b.spec, (/** @type {any} */ item) => (item.key ? (item.key in keys ? state(keys[item.key]) : undefined) : state('on')));
    assert.equal(at({ place: 'toronto', 'drawer.place': 'off' }), true);
    assert.equal(at({ place: 'toronto', 'drawer.place': 'on' }), false);
    assert.equal(at({ place: 'halifax', 'drawer.place': 'off' }), false);
    // one condition, as before
    assert.equal(whenValue({ entity: 'light.a', state: 'on' }, state('on')), true);
});
