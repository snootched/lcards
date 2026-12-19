/**
 * Background animation editor (C3): the fields built from the params schemas
 * cover every key of the WebGL presets the editor has no hand-written
 * section for, map schema types onto the editor's field types, and give the
 * grid view keys their view-dependent defaults.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BACKGROUND_ANIMATION_PARAMS_SCHEMAS } from '../../src/cards/schemas/background-animation-params-schemas.js';
import { SCHEMA_SECTIONS, GRID_PRESETS, GRID_VIEW_KEYS, schemaFields, schemaField, withViewDefault, fieldApplies, fieldDefault } from '../../src/editor/components/background-animation-fields.js';

/** Keys edited elsewhere in the form: speed (Timing section, every preset); warp's colours (colour list) */
// speed has its own row on every effect; colour lists have their own colour list editor
const ELSEWHERE = { 'warp-starfield': ['speed', 'colors', 'color'], 'holo-sphere': ['speed'], 'matrix-scan': ['speed'], helix: ['speed', 'accent_colors'] };

for (const [preset, sections] of Object.entries(SCHEMA_SECTIONS)) {
  test(`${preset}: the editor offers every schema key`, () => {
    const offered = new Set(sections.flatMap((s) => schemaFields(preset, s.keys).map((f) => f.key)));
    const keys = Object.keys(BACKGROUND_ANIMATION_PARAMS_SCHEMAS[preset].properties);
    assert.deepEqual(keys.filter((k) => !offered.has(k) && !ELSEWHERE[preset].includes(k)), []);
  });
}

test('every grid preset offers the view, camera and scan keys', () => {
  for (const preset of GRID_PRESETS) {
    assert.deepEqual(schemaFields(preset, GRID_VIEW_KEYS).map((f) => f.key), GRID_VIEW_KEYS, preset);
  }
});

test('schema types map onto editor fields', () => {
  const props = BACKGROUND_ANIMATION_PARAMS_SCHEMAS.grid.properties;
  assert.deepEqual(schemaField('view', props.view), { key: 'view', label: 'View', default: 'flat', helper: schemaField('view', props.view).helper, type: 'select', options: ['flat', 'floor'], when: [{ key: '../renderer', not_in: ['canvas'] }, { key: 'surface', equals: 'plane' }] });
  assert.equal(schemaField('scan_color', props.scan_color).type, 'color');
  const tilt = schemaField('camera_tilt', props.camera_tilt);
  assert.deepEqual([tilt.type, tilt.min, tilt.max, tilt.step, tilt.label], ['number', 0, 90, 1, 'Camera tilt']);
  assert.equal(schemaField('volumetric', BACKGROUND_ANIMATION_PARAMS_SCHEMAS.nebula.properties.volumetric).type, 'boolean');
  assert.ok(!/\. /.test(tilt.helper ?? ''), 'helper is the first sentence');
});

test('camera_tilt and scan_period defaults follow the view', () => {
  const [tilt, scan] = schemaFields('grid', ['camera_tilt', 'scan_period']);
  assert.equal(withViewDefault(tilt, {}).default, 90);
  assert.equal(withViewDefault(tilt, { view: 'floor' }).default, 10);
  assert.equal(withViewDefault(scan, {}).default, 0);
  assert.equal(withViewDefault(scan, { view: 'floor' }).default, 7);
  // A curved surface: above the equator outside, level inside
  assert.equal(withViewDefault(tilt, { surface: 'cylinder' }).default, 15);
  assert.equal(withViewDefault(tilt, { surface: 'dome', surface_side: 'inside' }).default, 0);
  assert.equal(withViewDefault(tilt, { surface: 'plane', view: 'floor' }).default, 10);
});

test('x-ui-hints.when: schema fields carry it, fieldApplies reads the config, else the preset default', () => {
  const field = schemaField('scan_color', { type: 'string', 'x-ui-hints': { when: { key: 'view', equals: 'floor' } } });
  assert.deepEqual(field.when, { key: 'view', equals: 'floor' });
  assert.equal('when' in schemaField('x', { type: 'number' }), false, 'no when, no key');
  assert.equal(fieldApplies(field, {}, 'grid'), false, 'grid view defaults to flat');
  assert.equal(fieldApplies(field, { view: 'floor' }, 'grid'), true);
  assert.equal(fieldApplies({ key: 'a', label: 'A', type: 'number' }, {}, 'grid'), true, 'a field without when always applies');
});

test('helix: each style shows only the settings it draws (item 8)', () => {
  const shown = (/** @type {Record<string, any>} */ config) => SCHEMA_SECTIONS.helix
    .flatMap((s) => schemaFields('helix', s.keys)).filter((f) => fieldApplies(f, config, 'helix')).map((f) => f.key);
  const lens = shown({ style: 'lens' });
  for (const k of ['scroll_speed', 'wavelength', 'mirror', 'scales', 'labels', 'alt_share', 'alt_color', 'frame_color', 'mirror_color']) assert.ok(!lens.includes(k), `lens: ${k}`);
  for (const k of ['amplitude', 'thickness', 'number', 'value', 'color', 'text_color']) assert.ok(lens.includes(k), `lens: ${k}`);
  const ribbon = shown({});
  assert.ok(ribbon.includes('scales') && ribbon.includes('frame_color') && !ribbon.includes('mirror_color') && !ribbon.includes('number'), 'ribbon by default');
  assert.ok(!shown({ scales: false }).includes('frame_color'), 'ribbon without scales draws no frame');
  assert.ok(shown({ mirror: true }).includes('mirror_color'));
  assert.ok(!shown({ style: 'pairs' }).includes('thickness'));
  assert.ok(shown({ style: 'chain' }).includes('alt_color') && shown({ style: 'chain' }).includes('alt_share'));
});

test('grid: surface keys only on a curved surface, well keys only on a well', () => {
  const shown = (/** @type {Record<string, any>} */ config) => schemaFields('grid', GRID_VIEW_KEYS).filter((f) => fieldApplies(f, config, 'grid')).map((f) => f.key);
  const flat = shown({});
  assert.ok(flat.includes('view') && !flat.some((k) => k.startsWith('well_') || (k.startsWith('surface_') && k !== 'surface')), flat.join());
  const sphere = shown({ surface: 'sphere' });
  assert.ok(!sphere.includes('view') && sphere.includes('surface_side') && !sphere.includes('surface_axis') && !sphere.includes('well_shape'));
  const well = shown({ surface: 'well' });
  assert.ok(well.includes('well_shape') && !well.includes('well_morph') && !well.includes('well_ripple_waves') && !well.includes('surface_side'));
  assert.ok(!shown({ surface: 'well', well_profile: [1, 0.2] }).includes('well_shape'), 'a profile replaces the shape');
  assert.ok(shown({ surface: 'well', well_profile_to: [1, 0.5], well_ripple: 0.1 }).includes('well_morph'));
  assert.ok(!shown({ surface: 'sphere', surface_side: 'inside' }).includes('back_opacity'));
});

test('grid view group: WebGL only, so the effect renderer canvas hides it', () => {
  const view = schemaFields('grid', ['view'])[0];
  assert.equal(fieldApplies(view, {}, 'grid', {}), true);
  assert.equal(fieldApplies(view, {}, 'grid', { renderer: 'canvas' }), false);
  const vol = schemaFields('nebula', ['volumetric'])[0];
  assert.equal(fieldApplies(vol, {}, 'nebula', { renderer: 'canvas' }), false);
});

test('an unset hand-written field shows the schema default (what the runtime draws)', () => {
  assert.equal(fieldDefault({ key: 'fill_level', label: 'Fill', type: 'number', default: 0 }, 'contour-field'), 0.45);
  assert.equal(fieldDefault({ key: 'num_bands', label: 'Bands', type: 'number', default: 8 }, 'contour-field'), 5);
  assert.equal(fieldDefault({ key: 'major_row_interval', label: 'Major', type: 'number', default: 0 }, 'grid-hexagonal'), 3);
  assert.equal(fieldDefault({ key: 'not_in_schema', label: 'X', type: 'number', default: 7 }, 'grid'), 7, 'else the field\'s own');
});
