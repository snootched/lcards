/**
 * One vocabulary across the card schemas (the user, 2026-11-01): the same
 * idea gets the same key names on every card. Mapping an entity's value onto
 * a setting is `entity`, `attribute`, `input`, `output` (and `clamp`) as in
 * map_range (animations, background animations), the rules' map_range_cond
 * and astrometrics settings; R4b had shipped `range` / `to` for the same thing
 * before this test. A new key should be checked against the other cards'
 * schemas first (doc/development/adding-a-card-option.md, step 1).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getSchemaEntries } from '../../scripts/lib/card-schemas.js';

/** Names that mean input / output (or entity) elsewhere, in an object that takes an entity */
const SYNONYMS = { range: 'input', to: 'output', map_to: 'output', map_from: 'input', from_range: 'input', to_range: 'output', entity_id: 'entity' };

/**
 * Every object schema (properties) under a node, with its path.
 * @param {any} node @param {string} path @param {(props: Record<string, any>, path: string) => void} found @param {Set<any>} seen
 */
function walk(node, path, found, seen = new Set()) {
  if (!node || typeof node !== 'object' || seen.has(node)) return;
  seen.add(node);
  if (node.properties && typeof node.properties === 'object') found(node.properties, path);
  for (const [k, v] of Object.entries(node)) walk(v, `${path}/${k}`, found, seen);
}

/**
 * Keys in a schema that name a mapping differently from map_range.
 * @param {any} schema @param {string} name
 * @returns {string[]}
 */
function synonymIssues(schema, name) {
  /** @type {string[]} */
  const bad = [];
  walk(schema, name, (props, path) => {
    const keys = Object.keys(props);
    // a mapping: an entity with a [low, high] pair beside it
    const pairs = keys.filter((k) => props[k]?.type === 'array' && props[k]?.minItems === 2 && props[k]?.maxItems === 2);
    if (!keys.includes('entity') || !pairs.length) return;
    for (const k of keys) if (/** @type {any} */ (SYNONYMS)[k]) bad.push(`${path}: ${k} (say ${/** @type {any} */ (SYNONYMS)[k]})`);
  });
  return bad;
}

test('an object that maps an entity onto a setting uses map_range\'s words (input, output, entity), on every card', () => {
  // the check finds the R4b shape (so it would have caught it)
  const pair = { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 };
  assert.equal(synonymIssues({ properties: { size: { anyOf: [{ type: 'number' }, { type: 'object', properties: { entity: { type: 'string' }, range: pair, to: pair } }] } } }, 'r4b').length, 2);
  assert.deepEqual(getSchemaEntries().flatMap((e) => synonymIssues(e.schema, e.name ?? e.type ?? '?')), []);
});

test('the astrometrics setting binding is the map_range shape', () => {
  const entries = getSchemaEntries();
  const astro = entries.find((e) => JSON.stringify(e.schema).includes('"title":"belt"'));
  assert.ok(astro, 'the astrometrics schema is registered');
  let binding = null;
  walk(astro.schema, '', (props) => { if (props.entity && props.input && props.output && props.smooth) binding = props; });
  assert.ok(binding, 'a binding with entity, input, output (and smooth)');
  // default: the value while the entity has no number (the button card's { template, default } word, 2026-11-13);
  // a value per state: the state colour keys, with numbers (2026-11-13)
  assert.deepEqual(Object.keys(/** @type {any} */ (binding)).sort(), ['active', 'attribute', 'clamp', 'default', 'entity', 'inactive', 'input', 'non_zero', 'output', 'smooth', 'unavailable', 'zero']);
});

/**
 * NB2a (the user, 2026-11-03): a setting of a sub-part lives under that part
 * (`coma: { size, color }`), colours are only ever `color` or `colors`, and
 * `style` is never a name (a named bundle of defaults is a `preset`; what is
 * drawn is `shape`, `type`, `render` or `mode`). Held on astrometrics (the
 * card that was retrofitted); `fill.effect` keeps the released background
 * presets' names (fill_color, color_a, color_b, blend_colors), and a point's
 * `style` names one of its label styles.
 */
test('astrometrics: part colours are color / colors under the part, never <part>_color; style is never a picked name', () => {
  const astro = getSchemaEntries().find((e) => JSON.stringify(e.schema).includes('"title":"belt"'));
  assert.ok(astro, 'the astrometrics schema is registered');
  const FILL_PRESET_NAMES = ['fill_color', 'color_a', 'color_b', 'blend_colors'];
  /** @type {string[]} */
  const bad = [];
  walk(astro.schema, 'astrometrics', (props, path) => {
    // the card's own keys: shared card-level pieces (background animations, rules' animations)
    // are the released presets' params, with their own flat names
    if (path !== 'astrometrics' && !/^astrometrics\/properties\/(objects|backdrop|camera|labels|points|clock)\//.test(path)) return;
    const fillEffect = 'num_octaves' in props && 'color_a' in props;
    for (const [k, s] of Object.entries(props)) {
      if (/_colou?rs?$|^colou?rs?_/.test(k) && !(fillEffect && FILL_PRESET_NAMES.includes(k))) bad.push(`${path}: ${k} (a part: { color })`);
      // a string style is a picked name: only a label style may be one
      if (k === 'style' && s?.type === 'string' && !(Array.isArray(s.examples) && s.examples.includes('minor'))) bad.push(`${path}: style is a name (preset, shape or mode)`);
    }
  });
  assert.deepEqual(bad, []);
});

/**
 * Home Assistant labels (reports/ha-labels-plan.md, the user 2026-11-21): our own
 * keys say `ha_label` (a bare `label` is a text field across LCARdS), and a set of
 * entities picked in Home Assistant's terms is Home Assistant's own target object,
 * so `label_id` only appears beside `entity_id`, `device_id` and `area_id`.
 */
test('Home Assistant labels: ha_label for our keys, label_id only inside a Home Assistant target', () => {
  const SYNONYMS_HA_LABEL = ['ha_labels', 'hass_label', 'ha_label_id', 'homeassistant_label', 'label_ids'];
  /** @type {string[]} */
  const bad = [];
  let animationTarget = false;
  for (const e of getSchemaEntries()) {
    walk(e.schema, e.name ?? e.type ?? '?', (props, path) => {
      const keys = Object.keys(props);
      for (const k of keys) if (SYNONYMS_HA_LABEL.includes(k)) bad.push(`${path}: ${k} (say ha_label, or target.label_id)`);
      if (keys.includes('label_id') && !['entity_id', 'device_id', 'area_id'].every((k) => keys.includes(k))) {
        bad.push(`${path}: label_id outside a Home Assistant target object`);
      }
      if (keys.includes('preset') && keys.includes('tag') && keys.includes('pattern')) {
        animationTarget = true;
        if (!keys.includes('ha_label')) bad.push(`${path}: a rule animation target without ha_label`);
      }
    });
  }
  assert.ok(animationTarget, 'the rule animation target schema was found');
  assert.deepEqual(bad, []);
});

// the target filter (2026-12-05): wherever a Home Assistant target sits, the key that
// narrows it is filter, with Home Assistant's filter words plus unit_of_measurement
test('a Home Assistant target is narrowed by filter (domain, device_class, unit_of_measurement, integration), never another name', () => {
  const WORDS = ['domain', 'device_class', 'unit_of_measurement', 'integration'];
  const ODD = ['target_filter', 'entity_filter', 'filters', 'include', 'only'];
  /** @type {string[]} */
  const bad = [];
  let found = 0;
  for (const e of getSchemaEntries()) {
    walk(e.schema, e.name ?? e.type ?? '?', (props, path) => {
      if (!props.target?.properties?.area_id) return;
      for (const k of ODD) if (k in props) bad.push(`${path}: ${k} beside target (say filter)`);
      if (props.filter) {
        found++;
        assert.deepEqual(Object.keys(props.filter.properties ?? {}).sort(), [...WORDS].sort(), `${path}: filter keys`);
      }
    });
  }
  assert.ok(found >= 2, 'chart sources and data grid rows take filter');
  assert.deepEqual(bad, []);
});
