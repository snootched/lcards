/**
 * @fileoverview Validate LCARdS YAML config: the one checker behind the docs
 * example validator (scripts/validate-doc-examples.js) and the user-facing CLI
 * (scripts/lcards-validate.mjs).
 *
 * For every LCARdS node in a parsed config (a card, a layout view, the shell
 * strategy; nested anywhere: views, sections, stacks, MSD control overlays):
 *   - JSON Schema (ajv) against the real schemas (scripts/lib/card-schemas.js)
 *   - keys no schema branch declares (most schemas are open, so ajv alone misses
 *     typos such as `text_fields` or `style.colr`)
 *   - MSD: a base_svg.source or a view_box
 *   - charts and data grids: the legacy (pre-sources[]) format
 *   - names that pass the schema but don't exist: presets, components, animation
 *     and background presets, filters, sound assets, MSD backgrounds, theme tokens,
 *     near-miss `var(--lcars-*)` (HA-LCARS) and `var(--lcards-*)` (LCARdS palette) names
 *     (scripts/lib/registries.js). User packs can add names, so these are warnings.
 *   - astrometrics: one placement form per point, and every point, object and view id
 *     a reference names exists in the card (errors: nothing outside the card adds them)
 *   - animations without the params their built-in preset needs (color-shift without
 *     color_from / color_to does nothing), values a ` #` comment cut short
 *     (`color: var(--x, #cc0000)` unquoted reads as `var(--x,`), and actions with
 *     Home Assistant's older names (call-service, service, service_data): warnings
 */

import Ajv from 'ajv';
import { isTemplateString, isJsTemplate } from '../../src/utils/template-string.js';
import { isFollowedNumber } from '../../src/cards/schemas/dynamic-values-schema.js';
import { migrateChartConfig } from '../../src/charts/chart-config-migration.js';
import { CHART_TYPE_VARIANTS } from '../../src/charts/chart-types.js';
import { normalizeChartSources, longHistoryHint } from '../../src/charts/chart-sources.js';
import { plainJinjaStateHint, TOKEN_TEXT_CARDS } from '../../src/core/templates/plain-jinja-state.js';
import { consoleTokenKeys } from '../../src/core/templates/console-tokens.js';
import { migrateDataGridConfig } from '../../src/data-grid/data-grid-config-migration.js';
import { classifyThemePath } from './theme-token-rules.js';
import { parseAreasString } from '../../src/views/layout-grid-utils.js';
import { CARD_PLUMBING_KEYS as PLUMBING_KEYS } from '../../src/cards/schemas/card-plumbing.js';
import { PLACEMENT_FORMS, LABEL_STYLE_NAMES, UNIT_NAMES, SATELLITE_NAMES, SETTING_WORDS } from '../../src/core/astrometrics/names.js';
import { upgradeFollowValues } from '../../src/core/astrometrics/follow-walk.js';

/**
 * Astrometrics: a followed value written as `{ map_range: { ... } }` (the shape every editor
 * writes since 2026-12-21) holds the keys of the flat form, which the schema checks in full;
 * the schema's `map_range` branch only says it is there. Validated as the flat form.
 * @param {any} v
 * @returns {any}
 */
function unwrapMapRange(v) {
  if (Array.isArray(v)) return v.map(unwrapMapRange);
  if (!v || typeof v !== 'object') return v;
  const keys = Object.keys(v);
  if (keys.length === 1 && keys[0] === 'map_range' && v.map_range && typeof v.map_range === 'object' && !Array.isArray(v.map_range)) return unwrapMapRange(v.map_range);
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, unwrapMapRange(x)]));
}

/** The words of a followed value (core/bindings/follow-value.js FOLLOW_WORDS) */
const FOLLOW_WORDS = ['entity', 'attribute', 'input', 'output', 'clamp', 'smooth', 'default'];

/**
 * A `map_range` takes any state as a key (`playing: 1`), so a misspelt word (`smoth: 800`)
 * reads as a state: say so. Astrometrics' flat form has its own check (bindingTypos).
 * @param {any} node
 * @param {string} tag
 * @returns {Array<{ path: string, message: string }>}
 */
function mapRangeTypos(node, tag) {
  const out = [];
  const STATE_WORDS = new Set(['active', 'inactive', 'unavailable', 'zero', 'non_zero']);
  const walk = (/** @type {any} */ v, /** @type {string} */ at) => {
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v)) { v.forEach((x, i) => walk(x, `${at}[${i}]`)); return; }
    for (const [k, x] of Object.entries(v)) {
      const here = at ? `${at}.${k}` : k;
      if (k === 'map_range' && x && typeof x === 'object' && !Array.isArray(x)) {
        for (const key of Object.keys(x)) {
          if (FOLLOW_WORDS.includes(key) || key === 'entity_id' || STATE_WORDS.has(key) || /^(above|at_least|below|at_most|between|between_exclusive):/.test(key)) continue;
          const best = closest(key, FOLLOW_WORDS);
          if (best) out.push({ path: `${here}.${key}`, message: `"${key}" is read as a state named ${key}: did you mean ${best}?` });
        }
        continue;
      }
      walk(x, here);
    }
  };
  if (tag !== 'lcards-astrometrics-card') walk(node, '');
  else walk({ ...node, points: undefined, objects: undefined }, '');
  return out;
}
import { withNebulaPreset } from '../../src/core/astrometrics/nebula-presets.js';
import { missingPresetParams } from '../../src/cards/schemas/animation-preset-params-schemas.js';
import { actionSchema } from '../../src/cards/schemas/common-schemas.js';

/** Keys every card accepts that card schemas don't list (src/cards/schemas/card-plumbing.js). */
const CARD_PLUMBING_KEYS = new Set(PLUMBING_KEYS);

// ── Schema preparation ─────────────────────────────────────────────────────────
// Strip `additionalProperties: false` / 'warn' (partial examples would fail it;
// unknown keys are reported separately below), any `$ref` left in a source
// schema, and empty `enum: []`. When stripping leaves an empty `{}` branch in a
// oneOf/anyOf/allOf, drop it: `{}` matches everything and would make `oneOf` fail
// for values that also satisfy a sibling branch.
export function stripSchemaRestrictions(node) {
  if (Array.isArray(node)) return node.map(stripSchemaRestrictions);
  if (node && typeof node === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(node)) {
      if (k === 'additionalProperties' && (v === false || v === 'warn')) continue;
      if (k === '$ref') continue;
      if (typeof v === 'function') continue;
      if (k === 'enum' && Array.isArray(v) && v.length === 0) continue;
      // CoreValidationService's per-property `required: true` becomes the parent's `required` list
      if (k === 'required' && !Array.isArray(v)) continue;
      if (k === 'properties' && v && typeof v === 'object') {
        const own = Object.keys(v).filter(p => v[p]?.required === true);
        if (own.length) out.required = [...new Set([...(Array.isArray(node.required) ? node.required : []), ...own, ...(out.required ?? [])])];
      }
      if ((k === 'oneOf' || k === 'anyOf' || k === 'allOf') && Array.isArray(v)) {
        const stripped = v
          .map(stripSchemaRestrictions)
          .filter(item => !(item && typeof item === 'object' && !Array.isArray(item) && Object.keys(item).length === 0));
        if (stripped.length > 0) out[k] = stripped;
        continue;
      }
      out[k] = stripSchemaRestrictions(v);
    }
    return out;
  }
  return node;
}

/**
 * A bindable setting: anyOf a number, an `{ entity }` binding and a template
 * (astrometrics-schema.js `setting()`).
 * @param {any} schema
 */
function isSettingSchema(schema) {
  const alts = schema?.anyOf;
  return Array.isArray(alts) && alts.some(b => b?.type === 'number') && alts.some(b => b?.properties?.entity && (b?.required?.includes('entity') || b?.anyOf?.some((/** @type {any} */ a) => a?.required?.includes('entity'))));
}

/** `oneOf` read as `anyOf` (CoreValidationService tolerates a value matching several branches). */
function oneOfAsAnyOf(node) {
  if (Array.isArray(node)) return node.map(oneOfAsAnyOf);
  if (!node || typeof node !== 'object') return node;
  return Object.fromEntries(Object.entries(node).map(([k, v]) => [k === 'oneOf' ? 'anyOf' : k, oneOfAsAnyOf(v)]));
}

// ── Unknown keys ─────────────────────────────────────────────────────────────
/** Sub-schema for `key` in `schema`, `undefined` if open/unconstrained, or `false` if unknown. */
function schemaForKey(schema, key) {
  if (!schema || typeof schema !== 'object') return undefined;
  const branches = [schema, ...(schema.anyOf ?? []), ...(schema.oneOf ?? []), ...(schema.allOf ?? [])]
    .filter(b => b && typeof b === 'object');
  let declaresProperties = false;
  for (const b of branches) {
    if (b !== schema && (b.anyOf || b.oneOf || b.allOf)) {
      const nested = schemaForKey(b, key);
      if (nested !== false) return nested;
      declaresProperties = true;
      continue;
    }
    if (b.properties && Object.prototype.hasOwnProperty.call(b.properties, key)) return b.properties[key];
    for (const [pattern, sub] of Object.entries(b.patternProperties ?? {})) {
      if (new RegExp(pattern).test(key)) return sub;
    }
    if (b.additionalProperties === true) return undefined;
    if (b.additionalProperties && typeof b.additionalProperties === 'object') return b.additionalProperties;
    if (b.properties || b.patternProperties) declaresProperties = true;
  }
  return declaresProperties ? false : undefined;
}

/**
 * A `discriminatedBy` property's schema for this value, picked by the sibling field in
 * `parent` (e.g. a background effect's `config` by its `preset`), so its keys are checked
 * too. An unknown name gets the spec's open `default` (registryIssues reports the name).
 * Other schemas come back unchanged.
 */
function discriminatedSchema(sub, parent) {
  const spec = sub?.discriminatedBy;
  if (!spec) return sub;
  const name = parent?.[spec.field];
  if (typeof name === 'string' && Object.prototype.hasOwnProperty.call(spec.schemas ?? {}, name)) return spec.schemas[name];
  return spec.default;
}

/** Keys a schema node declares by name (all branches), for "did you mean" hints. */
function declaredKeys(schema, out = new Set()) {
  if (!schema || typeof schema !== 'object') return out;
  for (const k of Object.keys(schema.properties ?? {})) out.add(k);
  for (const b of [...(schema.anyOf ?? []), ...(schema.oneOf ?? []), ...(schema.allOf ?? [])]) declaredKeys(b, out);
  return out;
}

/**
 * Collect `path` strings of keys the schema does not declare. With `hints` (a Map),
 * also records path -> the closest declared key, when one is close. With
 * `deprecated` (an array), also collects the keys the schema marks `deprecated`,
 * with their `x-replacement`.
 * @param {any} value
 * @param {any} schema
 * @param {string} [pathPrefix]
 * @param {string[]} [out]
 * @param {boolean} [isCardRoot]
 * @param {Map<string, string>|null} [hints]
 * @param {Array<{ path: string, replacement?: string }>|null} [deprecated]
 * @returns {string[]}
 */
export function unknownKeys(value, schema, pathPrefix = '', out = [], isCardRoot = false, hints = null, deprecated = null) {
  if (!value || typeof value !== 'object' || !schema) return out;
  if (Array.isArray(value)) {
    const items = schema.items ?? [schema, ...(schema.anyOf ?? []), ...(schema.oneOf ?? [])].find(b => b?.items)?.items;
    value.forEach((v, i) => unknownKeys(v, items, `${pathPrefix}[${i}]`, out, false, hints, deprecated));
    return out;
  }
  // A oneOf/anyOf keyed by `type` (one branch per type: astrometrics objects): check
  // against the branch for this value's type, so keys of other types are reported.
  if (!isCardRoot && typeof value.type === 'string') {
    const branch = [...(schema.oneOf ?? []), ...(schema.anyOf ?? [])].filter(b => b?.properties?.type?.const === value.type);
    if (branch.length === 1) schema = branch[0];
  }
  // An anyOf of whole objects (a chart's sources): the branch that knows every key here, so a key both a
  // place and an entity have (forecast) is checked as this one's
  if (!isCardRoot && !schema.properties && Array.isArray(schema.anyOf)) {
    const whole = schema.anyOf.find((/** @type {any} */ b) => b?.properties && Object.keys(value).every((k) => k in b.properties));
    if (whole) schema = whole;
  }
  // `openWhen: { field: value }`: an object that takes any extra keys when a sibling
  // field has that value (a fire-dom-event action's integration payload, #407).
  const open = !!schema.openWhen && Object.entries(schema.openWhen).every(([k, want]) => value[k] === want);
  for (const [key, v] of Object.entries(value)) {
    if (isCardRoot && CARD_PLUMBING_KEYS.has(key)) continue;
    const sub = discriminatedSchema(schemaForKey(schema, key), value);
    const p = pathPrefix ? `${pathPrefix}.${key}` : key;
    if (sub === false && open) continue;
    if (sub === false) {
      out.push(p);
      if (hints) {
        const hint = closest(key, [...declaredKeys(schema)]);
        if (hint) hints.set(p, hint);
      }
      continue;
    }
    if (sub?.deprecated && deprecated) deprecated.push({ path: p, replacement: sub['x-replacement'] });
    if (sub) unknownKeys(v, sub, p, out, false, hints, deprecated);
  }
  return out;
}

// ── Finding LCARdS nodes ───────────────────────────────────────────────────────
/** `custom:<tag>` of an LCARdS card/view (custom:lcards-*) or strategy (custom:lcars-shell, custom:lcars-shell-picard, the custom:lcars-* sections). */
export function lcardsTag(type) {
  if (typeof type !== 'string') return null;
  const m = /^custom:(lcards-[a-z0-9-]+|lcars-shell(?:-picard)?|lcars-(?:readings|gauges|controls|blocks))$/.exec(type.trim());
  return m ? m[1] : null;
}

/**
 * Every LCARdS node in a parsed config, with its path: cards at any depth (views,
 * sections, stacks, conditional cards, MSD control overlays), views, strategies.
 * @returns {{node: object, path: string, tag: string}[]}
 */
export function collectLcardsNodes(root, path = '', out = []) {
  if (Array.isArray(root)) {
    root.forEach((item, i) => collectLcardsNodes(item, `${path}[${i}]`, out));
  } else if (root && typeof root === 'object') {
    const tag = lcardsTag(root.type);
    if (tag) out.push({ node: root, path, tag });
    for (const [k, v] of Object.entries(root)) collectLcardsNodes(v, path ? `${path}.${k}` : k, out);
  }
  return out;
}

// ── Registry checks ────────────────────────────────────────────────────────────
const isLiteral = (v) => typeof v === 'string' && v.trim() !== '' && !isTemplateString(v);

/** Walk every value under a node, with its dotted path (stops at nested LCARdS nodes). */
function walk(value, path, visit, isRoot = true) {
  if (!isRoot && value && typeof value === 'object' && !Array.isArray(value) && lcardsTag(value.type)) return;
  visit(value, path);
  if (Array.isArray(value)) value.forEach((v, i) => walk(v, `${path}[${i}]`, visit, false));
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) walk(v, path ? `${path}.${k}` : k, visit, false);
  }
}

/**
 * Names used in one LCARdS node that the built-in registries don't have.
 * @returns {{path: string, message: string}[]}
 */
export function registryIssues(node, tag, reg) {
  const out = [];
  const tokenSet = new Set(reg.theme_tokens);
  const lcarsVars = reg.ha_lcars_vars ? new Set(reg.ha_lcars_vars) : null;
  const lcardsVars = reg.lcards_palette_vars ? new Set(reg.lcards_palette_vars) : null;
  const check = (path, value, list, what) => {
    if (isLiteral(value) && !list.includes(value)) out.push({ path, message: `unknown ${what} "${value}"${suggest(value, list)}` });
  };
  // Card-level preset / component. Like CoreConfigManager: a style preset first; with
  // a component set, an unknown style preset is that component's own preset
  // (e.g. alert: condition_red).
  // A component's own presets include the user's `<component>.custom_presets`.
  const componentPresets = isLiteral(node.component) && reg.component_presets?.[node.component]
    ? [...reg.component_presets[node.component], ...Object.keys(node[node.component]?.custom_presets ?? {})]
    : null;
  if (componentPresets) check('preset', node.preset, [...componentPresets, ...reg.button_presets], `${node.component} component preset or button preset`);
  else if (['lcards-button', 'lcards-elbow', 'lcards-select-menu'].includes(tag)) check('preset', node.preset, reg.button_presets, 'button preset');
  // A keypad's preset is its own kind; its keys' button preset is in button_template and roles
  else if (tag === 'lcards-keypad') {
    check('preset', node.preset, reg.keypad_presets, 'keypad preset');
    check('button_template.preset', node.button_template?.preset, reg.button_presets, 'button preset');
    for (const [role, settings] of Object.entries(node.roles && typeof node.roles === 'object' && !Array.isArray(node.roles) ? node.roles : {})) {
      check(`roles.${role}.preset`, settings?.preset, reg.button_presets, 'button preset');
    }
  }
  // Range-driven presets switch between the component's own presets (no style-preset fallback).
  if (componentPresets && Array.isArray(node.ranges)) {
    node.ranges.forEach((range, i) => check(`ranges[${i}].preset`, range?.preset, componentPresets, `${node.component} component preset`));
  }
  if (tag === 'lcards-slider') {
    check('preset', node.preset, reg.slider_presets, 'slider preset');
    check('component', node.component, reg.components.slider ?? [], 'slider component');
  }
  if (tag === 'lcards-button') check('component', node.component, Object.values(reg.components).flat(), 'component');
  if (tag === 'lcards-msd-card') check('msd.base_svg.source', builtinOnly(node.msd?.base_svg?.source), reg.msd_backgrounds, 'built-in MSD background');
  if (tag === 'lcards-astrometrics-card' && reg.astrometrics?.builtin_models) {
    const models = reg.astrometrics.builtin_models;
    const items = astrometricsItems(node);
    items.objects.forEach(({ o, at }) => { if (o?.type === 'model') check(`${at}.src`, builtinOnly(o.src), Object.keys(models), 'built-in model'); });
    const images = reg.astrometrics.builtin_images ?? [];
    items.objects.forEach(({ o, at }) => {
      if (o?.type === 'image') check(`${at}.src`, builtinOnly(o.src), images, 'built-in image');
      if (o?.type === 'sphere' || o?.type === 'ring') check(`${at}.image`, builtinOnly(o.image), images, 'built-in image');
      if (o?.type === 'sphere') check(`${at}.night.image`, builtinOnly(o.night?.image), images, 'built-in image');
    });
    // A layer's `layer:`, on a sphere or a map, names a weather layer of the catalogue (the hyphen form and aliases mean the same)
    if (reg.weather_layers?.ids) {
      const known = [...reg.weather_layers.ids, ...Object.keys(reg.weather_layers.aliases ?? {})];
      items.objects.forEach(({ o, at }) => {
        // An areas object's `feed:` names an alert feed of the catalogue (one an administrator added is known only to their Home Assistant)
        if (o?.type === 'areas' && isLiteral(o.feed) && o.feed !== 'enabled' && !/^(user|entity)_/.test(o.feed)) check(`${at}.feed`, o.feed, reg.weather_layers.area_feeds ?? [], 'alert feed');
        if ((o?.type !== 'sphere' && o?.type !== 'map') || !Array.isArray(o.layers)) return;
        o.layers.forEach((l, i) => {
          if (!isLiteral(l?.layer)) return;
          const id = l.layer.trim().toLowerCase().replace(/-/g, '_');
          // (a layer an administrator added is known only to their Home Assistant)
          if (!id.startsWith('user_')) check(`${at}.layers[${i}].layer`, id, known, 'weather layer');
        });
      });
    }
    const shipped = reg.astrometrics.satellite_ids;
    if (Array.isArray(shipped)) {
      const noOrbit = (path, ref, hint) => {
        if (!(typeof ref === 'number' || (typeof ref === 'string' && /^\d+$/.test(ref.trim())))) return;
        if (!shipped.includes(Number(ref))) out.push({ path, message: `LCARdS ships no orbit for satellite ${ref}${hint}` });
      };
      items.points.forEach(({ p, at }) => {
        if (!(typeof p?.entity === 'string' && p.entity !== '')) noOrbit(`${at}.satellite`, p?.satellite, ': give the point an entity with its latitude and longitude');
      });
      items.objects.forEach(({ o, at }) => { if (o?.type === 'satellites' && Array.isArray(o.satellites)) o.satellites.forEach((r, i) => noOrbit(`${at}.satellites[${i}]`, r, ' (a point with satellite: and an entity can follow it live)')); });
    }
    // A part on a built-in model must be one of its parts
    items.points.forEach(({ p, at }) => {
      if (!isLiteral(p?.part) || !isLiteral(p?.object)) return;
      const host = items.objects.map(({ o }) => o).find((o) => o?.type === 'model' && String(o.id) === p.object);
      const parts = host && typeof host.src === 'string' ? models[host.src] : undefined;
      if (parts) check(`${at}.part`, p.part, parts, `part of ${host.src}`);
    });
  }

  walk(node, '', (value, path) => {
    if (typeof value === 'string' && reg.fonts && path.split('.').pop() === 'font_family') out.push(...fontFamilyIssues(path, value, reg.fonts));
    if (typeof value === 'string') {
      for (const m of value.matchAll(/theme:([a-zA-Z][a-zA-Z0-9._-]*)/g)) {
        if (classifyThemePath(m[1], tokenSet) === 'unknown') out.push({ path, message: `unknown theme token "theme:${m[1]}"${themeSuggestion(m[1], reg.theme_tokens)}` });
      }
      // CSS variables: HA-LCARS `--lcars-*` and the LCARdS palette `--lcards-*`. A user
      // theme can add more, so only near-misses are reported (`--lcars-ui-primery`), and
      // a palette name under the other prefix (`--lcars-moonlight` for `--lcards-moonlight`).
      for (const m of value.matchAll(/var\(\s*--((lcars|lcards)-([a-z0-9-]+))/g)) {
        const [, name, prefix, rest] = m;
        const own = prefix === 'lcars' ? lcarsVars : lcardsVars;
        const other = prefix === 'lcars' ? lcardsVars : lcarsVars;
        if (!own || own.has(name)) continue;
        const swapped = `${prefix === 'lcars' ? 'lcards' : 'lcars'}-${rest}`;
        const best = other?.has(swapped) ? swapped : closest(name, prefix === 'lcars' ? reg.ha_lcars_vars : reg.lcards_palette_vars);
        const what = prefix === 'lcars' ? 'HA-LCARS variable' : 'LCARdS palette variable';
        if (best) out.push({ path, message: `unknown ${what} "--${name}" (did you mean "--${best}"?)` });
      }
      return;
    }
    if (!value || typeof value !== 'object' || Array.isArray(value)) return;
    const key = path.replace(/\[\d+\]$/, '').split('.').pop();
    const inList = /\[\d+\]$/.test(path);
    if (inList && key === 'animations') check(`${path}.preset`, value.preset, reg.animation_presets, 'animation preset');
    if (inList && (key === 'background_animation' || key === 'effects')) check(`${path}.preset`, value.preset, reg.background_presets, 'background animation preset');
    if (inList && key === 'filters') check(`${path}.type`, value.type, reg.filters, 'filter');
    if (key === 'sounds' && !inList) {
      for (const [event, asset] of Object.entries(value)) {
        // a media library id or a file URL plays as is (SoundManager.playSource)
        if (event === 'enabled' || (typeof asset === 'string' && /^(media-source:\/\/|\/|https?:\/\/)/.test(asset))) continue;
        check(`${path}.${event}`, asset, reg.sound_assets, 'sound asset');
      }
    }
  });
  return out;
}

/**
 * A `font_family` value (a CSS font stack): each `lcards_*` name must be a font LCARdS
 * ships, a bring-your-own key (an info note: it shows Antonio until the user adds the
 * file in LCARdS Config > Fonts) or a user font key (`lcards_user_<name>`, made in the
 * Fonts tab; the checker can't know which exist). Any other family (`Antonio`, a theme's
 * own font, `sans-serif`) is the user's business. A legacy CB-LCARS name is mapped.
 * @param {string} path
 * @param {string} value
 * @param {{included: string[], byof: string[], legacy?: Record<string, string>, user_key_pattern: string}} fonts
 * @returns {{path: string, message: string, severity?: 'info'}[]}
 */
export function fontFamilyIssues(path, value, fonts) {
  if (!isLiteral(value)) return [];
  const out = [];
  const known = [...fonts.included, ...fonts.byof];
  const userKey = new RegExp(fonts.user_key_pattern);
  for (const raw of value.split(',')) {
    const name = fonts.legacy?.[raw.trim().replace(/^['"]|['"]$/g, '')] ?? raw.trim().replace(/^['"]|['"]$/g, '');
    if (!name.startsWith('lcards_')) continue;
    if (fonts.included.includes(name)) continue;
    if (fonts.byof.includes(name)) {
      out.push({ path, severity: 'info', message: `"${name}" is a bring-your-own font: LCARdS doesn't include it, and it shows Antonio until its file is added in LCARdS Config > Fonts` });
      continue;
    }
    if (name.startsWith('lcards_user_')) {
      if (!userKey.test(name)) out.push({ path, message: `"${name}" is not a valid user font key (lcards_user_ and 1 to 40 lower-case letters, digits or underscores)` });
      continue;
    }
    out.push({ path, message: `unknown LCARdS font "${name}"${suggest(name, known)}; your own fonts are lcards_user_<name> keys from LCARdS Config > Fonts` });
  }
  return out;
}

/**
 * `action: fly-to` flies an astrometrics card's camera. Outside that card it
 * names the card in `card` and gives a `view` or a `point`; without them it
 * does nothing.
 * @returns {{path: string, message: string}[]}
 */
export function flyToIssues(node, tag) {
  const out = [];
  walk(node, '', (value, path) => {
    if (!value || typeof value !== 'object' || Array.isArray(value) || value.action !== 'fly-to') return;
    const inAstro = tag === 'lcards-astrometrics-card';
    if (!inAstro && typeof value.card !== 'string') out.push({ path, message: 'fly-to needs card: the id of the astrometrics card to fly' });
    else if ((!inAstro || value.card !== undefined) && !value.view && !value.point) out.push({ path, message: 'fly-to to another card needs a view or a point' });
    if (value.point_card !== undefined && !value.point) out.push({ path, message: 'point_card opens a point\'s card: give fly-to a point' });
  });
  // split-chart: the chart's id
  walk(node, '', (value, path) => {
    if (!value || typeof value !== 'object' || Array.isArray(value) || value.action !== 'split-chart') return;
    if (typeof value.card !== 'string' || !value.card) out.push({ path, message: 'split-chart needs card: the id of the chart card to split or join' });
  });
  // point-card: the card (outside it) and the point (except on the astrometrics card's own point)
  walk(node, '', (value, path) => {
    if (!value || typeof value !== 'object' || Array.isArray(value) || value.action !== 'point-card') return;
    const inAstro = tag === 'lcards-astrometrics-card';
    const onPoint = inAstro && /^points\[\d+\]\.(tap|hold)_action$|\.points\[\d+\]\.(tap|hold)_action$/.test(path);
    if (!inAstro && typeof value.card !== 'string') out.push({ path, message: 'point-card needs card: the id of the astrometrics card' });
    else if (!value.point && !(onPoint && value.card === undefined)) out.push({ path, message: 'point-card needs point: the point whose card opens or closes' });
  });
  return out;
}

/**
 * An MSD's own rules: a patch for one of its lines or shapes changes only `style`
 * on the drawn overlay (lcards-msd.js `_applyRulePatches`); other keys (`attach_to`,
 * `route`, `points` ...) are ignored. Controls are not checked: a rule naming a
 * control reaches the card inside it, which takes that card's own options.
 * @returns {{path: string, message: string}[]}
 */
export function msdRulePatchIssues(node, tag) {
  const out = [];
  if (tag !== 'lcards-msd-card' || !Array.isArray(node?.rules)) return out;
  const drawn = new Map((node.msd?.overlays ?? [])
    .filter((o) => o && (o.type === 'line' || o.type === 'shape') && typeof o.id === 'string')
    .map((o) => [o.id, o.type]));
  node.rules.forEach((rule, i) => {
    const overlays = rule?.apply?.overlays;
    if (!overlays || typeof overlays !== 'object') return;
    for (const [id, patch] of Object.entries(overlays)) {
      if (!drawn.has(id) || !patch || typeof patch !== 'object') continue;
      const other = Object.keys(patch).filter((k) => k !== 'style');
      if (other.length) {
        out.push({ path: `rules[${i}].apply.overlays.${id}`, message: `a rule changes only style on an MSD ${drawn.get(id)}; ${other.join(', ')} ${other.length > 1 ? 'are' : 'is'} ignored` });
      }
    }
  });
  return out;
}

/**
 * Animations (card `animations:`, rule `apply.animations`, MSD overlay and
 * segment animations: every list under an `animations` key) whose built-in
 * preset is missing a param it needs. The preset reads params from the entry's
 * top level and `params` alike, so both count (missingPresetParams()).
 * @returns {{path: string, message: string}[]}
 */
export function animationParamIssues(node) {
  const out = [];
  walk(node, '', (value, path) => {
    if (!value || typeof value !== 'object' || Array.isArray(value) || !/(^|\.)animations\[\d+\]$/.test(path)) return;
    if (!isLiteral(value.preset)) return;
    const missing = missingPresetParams(value.preset, value);
    if (!missing.length) return;
    const names = missing.map(n => `params.${n}`);
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
    out.push({ path, message: `the ${value.preset} preset needs ${list}; without ${missing.length > 1 ? 'them' : 'it'} the animation does nothing` });
  });
  return out;
}

/**
 * Text whose only Jinja2 is a plain state read: a token gives it in the browser
 * (src/core/templates/plain-jinja-state.js, shared with the editor's Templates tab).
 * @param {any} node
 * @param {string} tag
 * @returns {{path: string, message: string}[]}
 */
export function plainJinjaStateIssues(node, tag) {
  if (!TOKEN_TEXT_CARDS.has(tag) || !node?.text || typeof node.text !== 'object') return [];
  /** @type {{path: string, message: string}[]} */
  const out = [];
  for (const [field, cfg] of Object.entries(node.text)) {
    const hint = plainJinjaStateHint(/** @type {any} */ (cfg)?.content, node.entity);
    if (hint) out.push({ path: `text.${field}.content`, message: hint.message });
  }
  return out;
}

/**
 * A plain value YAML cut short at a comment: ` #` starts a comment anywhere in an
 * unquoted value, so `color: var(--x, #cc0000)` reads as `var(--x,`. Flags a string
 * that ends in a comma, or that starts as a CSS function (`var(`, `rgba(`,
 * `drop-shadow(`) and never closes it. Templates are left alone.
 * @returns {{path: string, message: string}[]}
 */
export function cutValueIssues(node) {
  const out = [];
  walk(node, '', (value, path) => {
    if (typeof value !== 'string' || isTemplateString(value)) return;
    const text = value.trim();
    const unclosed = /^[a-z][a-z0-9-]*\(/i.test(text) && (text.match(/\(/g) ?? []).length > (text.match(/\)/g) ?? []).length;
    if (!text.endsWith(',') && !unclosed) return;
    out.push({ path, message: `"${text}" looks cut off: in YAML a # after a space starts a comment, so the rest of the value was dropped. Put the whole value in quotes, e.g. "var(--name, #cc0000)"` });
  });
  return out;
}

/**
 * A template on a number setting that is not a JavaScript one: a number setting
 * takes `[[[ ]]]` written as the whole value (and `map_range`); a Jinja2 or
 * token template there passes the schema and is then ignored.
 * @param {any} node @param {any} schema - the card's schema
 * @returns {{path: string, message: string}[]}
 */
export function numberTemplateIssues(node, schema) {
  const out = [];
  if (!schema) return out;
  walk(node, '', (value, path) => {
    if (typeof value !== 'string' || !isTemplateString(value) || isJsTemplate(value) || path.includes('[')) return;
    if (!isFollowedNumber(schema, path.split('.'))) return;
    out.push({ path, message: 'a number setting takes a JavaScript template written as the whole value ("[[[ return 4 ]]]") or map_range; this template is ignored and the default applies' });
  });
  return out;
}

/**
 * `grid-template-areas` (layout view, layout card, data grid `grid`) where a named
 * area is not one filled rectangle (an L shape, or split in two). CSS then drops
 * the whole template and every card lands in the first cell, with no error.
 * @returns {{path: string, message: string}[]}
 */
export function gridAreaIssues(node) {
  const out = [];
  walk(node, '', (value, path) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return;
    const text = value['grid-template-areas'];
    if (typeof text !== 'string' || isTemplateString(text)) return;
    const grid = parseAreasString(text);
    /** @type {Map<string, {r0: number, r1: number, c0: number, c1: number, n: number}>} */
    const boxes = new Map();
    grid.forEach((row, r) => row.forEach((name, c) => {
      if (name === '.' || /^\.+$/.test(name)) return;
      const b = boxes.get(name);
      if (!b) boxes.set(name, { r0: r, r1: r, c0: c, c1: c, n: 1 });
      else Object.assign(b, { r0: Math.min(b.r0, r), r1: Math.max(b.r1, r), c0: Math.min(b.c0, c), c1: Math.max(b.c1, c), n: b.n + 1 });
    }));
    const bad = [...boxes].filter(([, b]) => b.n !== (b.r1 - b.r0 + 1) * (b.c1 - b.c0 + 1)).map(([name]) => name);
    if (!bad.length) return;
    out.push({
      path: `${path ? `${path}.` : ''}grid-template-areas`,
      message: `area${bad.length > 1 ? 's' : ''} ${bad.map(n => `"${n}"`).join(', ')} ${bad.length > 1 ? 'are' : 'is'} not a rectangle: the browser then ignores the whole template and every card lands in the first cell. Make each area one rectangle; to overlap cards, place them with view_layout grid-row / grid-column instead`,
    });
  });
  return out;
}

/** Home Assistant's older action names and what replaces them, from the action schema's `x-legacy` markers */
const LEGACY_ACTION_VALUES = actionSchema.properties.action['x-legacy-values'] ?? {};
const LEGACY_ACTION_KEYS = Object.fromEntries(
  Object.entries(actionSchema.properties).filter(([, p]) => p?.['x-legacy']).map(([k, p]) => [k, p['x-legacy']])
);

/**
 * Actions (any object with an `action` LCARdS knows) written with Home Assistant's
 * older names: `call-service`, `service`, `service_data`. They still run; the
 * warning gives the current name.
 * @returns {{path: string, message: string}[]}
 */
export function legacyActionIssues(node) {
  const out = [];
  const known = new Set(actionSchema.properties.action.enum);
  walk(node, '', (value, path) => {
    if (!value || typeof value !== 'object' || Array.isArray(value) || typeof value.action !== 'string' || !known.has(value.action)) return;
    const now = LEGACY_ACTION_VALUES[value.action];
    if (now) out.push({ path: `${path}.action`, message: `${value.action} is Home Assistant's older name; use action: ${now}` });
    if (value.action !== 'call-service' && value.action !== 'perform-action') return;
    for (const [key, replacement] of Object.entries(LEGACY_ACTION_KEYS)) {
      if (key in value) out.push({ path: `${path}.${key}`, message: `${key} is Home Assistant's older name; use ${replacement}` });
    }
  });
  return out;
}

/**
 * `forecast` on a card whose entity is named and is not a weather entity: only a
 * weather entity has a forecast, so the key does nothing.
 * @param {any} node - one card's config
 * @returns {Array<{ path: string, message: string }>}
 */
export function forecastIssues(node) {
  if (!node || typeof node !== 'object' || !node.forecast || typeof node.entity !== 'string' || !node.entity.includes('.')) return [];
  if (node.entity.startsWith('weather.') || node.entity_key || node.place || node.place_key) return [];
  return [{ path: 'forecast', message: `forecast reads a weather entity's forecast, but this card's entity is ${node.entity}: it does nothing here` }];
}

/**
 * Console keys that belong to no console: a `key` in `map_range` or `when`, a `set-state`
 * action, a slider's `control.key`, a card's `entity_key` or `place_key`, or a `{console:key}` token in a text, on a card that names no `console` and where the
 * value names none either. Such a setting follows nothing and such an action does nothing.
 * @param {any} node - one card's config
 * @returns {Array<{ path: string, message: string }>}
 */
export function consoleKeyIssues(node) {
  const out = [];
  if (!node || typeof node !== 'object' || (typeof node.console === 'string' && node.console)) return out;
  const names = (/** @type {any} */ v) => typeof v?.console === 'string' && v.console !== '';
  const hasKey = (/** @type {any} */ v) => v && typeof v === 'object' && !Array.isArray(v) && typeof v.key === 'string' && v.key !== '';
  // a card's view_layout is read by the layout it sits in, with that layout's console
  (Array.isArray(node.cards) ? node.cards : []).forEach((/** @type {any} */ card, /** @type {number} */ i) => {
    const when = card?.view_layout?.scroll_into_view?.when;
    if ((Array.isArray(when) ? when : [when]).some((w) => hasKey(w) && !names(w))) out.push({ path: `cards[${i}].view_layout.scroll_into_view.when`, message: 'this follows a console key, but the layout names no console: add console: <name> to the layout card (or console inside when)' });
  });
  walk(node, '', (value, path) => {
    if (/(^|\.)view_layout(\.|$)/.test(path)) return;
    for (const key of consoleTokenKeys(value)) out.push({ path, message: `{console:${key}} reads a console key, but the card names no console: add console: <name> to the card (the text stays empty without it)` });
    if (!value || typeof value !== 'object' || Array.isArray(value)) return;
    for (const form of ['map_range', 'when']) {
      if (hasKey(value[form]) && !names(value[form])) out.push({ path: `${path}.${form}.key`, message: `this follows the console key "${value[form].key}", but the card names no console: add console: <name> to the card (or console inside ${form})` });
      // (a list of conditions: each item on its own key)
      if (form === 'when' && Array.isArray(value.when)) value.when.forEach((/** @type {any} */ item, /** @type {number} */ n) => {
        if (hasKey(item) && !names(item)) out.push({ path: `${path}.when[${n}].key`, message: `this follows the console key "${item.key}", but the card names no console: add console: <name> to the card (or to this condition)` });
      });
    }
    if (value.action === 'set-state' && !names(value)) out.push({ path: `${path}.action`, message: 'set-state writes a console key, but the card names no console: add console: <name> to the card (or to the action)' });
  });
  if (hasKey(node.control)) out.push({ path: 'control.key', message: 'control.key needs console: <name> on the card (the card will not load without it)' });
  (Array.isArray(node.sources) ? node.sources : []).forEach((/** @type {any} */ source, /** @type {number} */ i) => {
    if (typeof source?.entity_key === 'string' && source.entity_key !== '') out.push({ path: `sources[${i}].entity_key`, message: `entity_key reads the console key "${source.entity_key}", but the card names no console: add console: <name> to the card` });
    if (typeof source?.attribute_key === 'string' && source.attribute_key !== '') out.push({ path: `sources[${i}].attribute_key`, message: `attribute_key reads the console key "${source.attribute_key}", but the card names no console: add console: <name> to the card` });
    if (typeof source?.place_key === 'string' && source.place_key !== '') out.push({ path: `sources[${i}].place_key`, message: `place_key reads the console key "${source.place_key}", but the card names no console: add console: <name> to the card` });
  });
  for (const list of ['state_bands', 'value_bands']) (Array.isArray(node[list]) ? node[list] : []).forEach((/** @type {any} */ band, /** @type {number} */ i) => {
    if (typeof band?.place_key === 'string' && band.place_key !== '') out.push({ path: `${list}[${i}].place_key`, message: `place_key reads the console key "${band.place_key}", but the card names no console: add console: <name> to the card` });
  });
  if (typeof node.place_key === 'string' && node.place_key !== '') out.push({ path: 'place_key', message: `place_key reads the console key "${node.place_key}", but the card names no console: add console: <name> to the card (the card shows its own place or entity without it)` });
  if (typeof node.entity_key === 'string' && node.entity_key !== '') out.push({ path: 'entity_key', message: `entity_key reads the console key "${node.entity_key}", but the card names no console: add console: <name> to the card (the card stays on its own entity without it)` });
  return out;
}

/**
 * A console key whose starting value is written differently in two places of one config (a
 * card, a view, a whole dashboard). Compared: a slider's `control.default`, a `set-state`
 * action's `default` and the `default` of a binding that passes the key's value straight on
 * (a `map_range` with no `input`, `output` or state values: any other binding's default is a
 * value of the setting, not of the key). While the key has no value each card starts from its
 * own, so a slider can show one opacity and the layer beside it draw another. (A console an
 * administrator declared gives its declared default to all of them; the checker cannot see
 * declarations, which live in Home Assistant.)
 * @param {Array<{ node: any, path: string }>} nodes - every LCARdS node of the config
 * @returns {Array<{ path: string, message: string }>}
 */
export function consoleDefaultIssues(nodes) {
  /** @type {Map<string, { path: string, value: any }[]>} */
  const seen = new Map();
  const plain = new Set(['key', 'console', 'default', 'smooth', 'clamp']);
  const scalar = (/** @type {any} */ v) => typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' && !isTemplateString(v));
  for (const { node, path: at } of nodes) {
    const own = typeof node?.console === 'string' ? node.console : '';
    const put = (/** @type {any} */ holder, /** @type {string} */ path) => {
      const name = typeof holder.console === 'string' && holder.console ? holder.console : own;
      if (!name || typeof holder.key !== 'string' || !holder.key || !scalar(holder.default)) return;
      const id = `${name}\u0000${holder.key}`;
      seen.set(id, [...(seen.get(id) ?? []), { path: [at, path].filter(Boolean).join('.'), value: holder.default }]);
    };
    walk(node, '', (value, path) => {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return;
      const range = value.map_range;
      if (range && typeof range === 'object' && !Array.isArray(range) && Object.keys(range).every((k) => plain.has(k))) put(range, `${path}.map_range.default`.replace(/^\./, ''));
      if (value.action === 'set-state') put(value, `${path}.default`.replace(/^\./, ''));
    });
    if (node?.control && typeof node.control === 'object') put(node.control, 'control.default');
  }
  const out = [];
  for (const [id, list] of seen) {
    const [first, ...rest] = list;
    const key = id.split('\u0000')[1];
    for (const other of rest) {
      if (other.value === first.value) continue;
      out.push({ path: other.path, message: `the console key "${key}" starts at ${other.value} here and at ${first.value} in ${first.path}: while the key has no value the two disagree (a declared console gives every card its declared default)` });
    }
  }
  return out;
}

/**
 * Home Assistant's code editor (card dialogs, the raw dashboard editor) reads
 * YAML 1.1 since Home Assistant 2026.8: unquoted on, off, y, n, yes, no (any
 * case) become true / false. A key `true` or a boolean where text belongs is
 * almost always that.
 */
const YAML11_KEY_HINT = 'Home Assistant\'s code editor reads a bare y, on or yes as true and n, off or no as false: quote the key, as "y": 20';
const YAML11_VALUE_HINT = 'Home Assistant\'s code editor reads a bare N, no, off, on, Y or yes as true or false: quote the value, as label: "N"';

/**
 * The value at an ajv instancePath (/a/0/b).
 * @param {any} node
 * @param {string} path
 */
/**
 * A value that may also be given reactively: anyOf the plain field (branch 0) and only
 * the reactive forms (a template string, { template, default }, { map_range }), as
 * background effect configs (_reactiveAware) and rule animation params (_mapRangeAware) wrap it.
 */
function isReactiveWrapper(schema) {
  const alts = schema?.anyOf;
  return Array.isArray(alts) && alts.length > 1
    && alts.slice(1).every(b => b?.properties?.map_range || b?.properties?.template || (b?.type === 'string' && b?.pattern))
    && alts.slice(1).some(b => b?.properties?.map_range);
}

/**
 * One error per wrong reactive-aware value: only the plain field's errors (the messages
 * the docs checker's friendlyIssues words), not one per reactive form plus the anyOf.
 * @param {any[]} errors - ajv errors (verbose: they carry parentSchema)
 */
export function pruneReactiveErrors(errors) {
  const drop = new Set();
  for (const err of errors) {
    if (err.keyword !== 'anyOf' || !isReactiveWrapper(err.parentSchema)) continue;
    drop.add(err);
    // Inside a discriminatedBy schema, match on the path inside that schema
    const at = err.subSchemaPath ?? err.schemaPath;
    for (const e of errors) {
      const path = err.subSchemaPath ? e.subSchemaPath : e.schemaPath;
      if (e === err || e.instancePath !== err.instancePath || !path?.startsWith(`${at}/`)) continue;
      if (path.slice(at.length + 1).split('/')[0] !== '0') drop.add(e);
    }
  }
  return errors.filter(e => !drop.has(e));
}

function valueAt(node, path) {
  let v = node;
  for (const part of path.split('/').slice(1)) v = v?.[part.replace(/~1/g, '/').replace(/~0/g, '~')];
  return v;
}

/**
 * Astrometrics references (all card-local): each point has exactly one placement
 * form, ids are unique, and every id a reference names exists: points (`at`,
 * `target`, path `points` / `from` / `to`, beam ends, trail `point`, object `at`),
 * objects (`on`, of a kind that carries the form) and views (`camera.view`, an
 * action's `view`). Generated label points (`<object>.ring.<deg>`, `.col.`, `.row.`)
 * count as points. A system's points and objects (`type: system`) are checked
 * with the card's own: ids are card-wide.
 * @returns {{path: string, severity: 'error'|'warning', message: string}[]}
 */
export function astrometricsIssues(node) {
  const out = [];
  const err = (path, message) => out.push({ path, severity: 'error', message });
  const warn = (path, message) => out.push({ path, severity: 'warning', message });
  const info = (/** @type {string} */ path, /** @type {string} */ message) => out.push({ path, severity: 'info', message });
  const { points, objects } = astrometricsItems(node);
  const views = node.camera?.views && typeof node.camera.views === 'object' ? node.camera.views : {};

  /** @type {Map<string, any>} object id -> config (generated ids type#n as the runtime makes them) */
  const objectIds = new Map();
  const counts = {};
  objects.forEach(({ o, at }) => {
    if (!o || typeof o !== 'object') return;
    counts[o.type] = (counts[o.type] ?? 0) + 1;
    const id = o.id === undefined || o.id === null || o.id === '' ? `${o.type}#${counts[o.type]}` : String(o.id);
    if (objectIds.has(id)) warn(`${at}.id`, `two objects with id "${id}": references use the later one`);
    objectIds.set(id, o);
  });
  const pointIds = new Set();
  points.forEach(({ p, at }) => {
    if (!p || typeof p !== 'object' || p.id === undefined) return;
    const id = String(p.id);
    if (pointIds.has(id)) err(`${at}.id`, `two points with id "${id}"`);
    pointIds.add(id);
  });
  // a map centred on a point: the point exists and has a latitude and longitude of its own
  objects.forEach(({ o, at }) => {
    if (o?.type !== 'map' || !o.latlon || Array.isArray(o.latlon) || typeof o.latlon !== 'object' || typeof o.latlon.point !== 'string') return;
    const target = points.find(({ p }) => p && String(p.id) === o.latlon.point)?.p;
    if (!target) err(`${at}.latlon.point`, `no point "${o.latlon.point}"${suggest(o.latlon.point, [...pointIds])}`);
    else if (target.latlon === undefined && !target.place) err(`${at}.latlon.point`, `point "${o.latlon.point}" has no latlon and no place: a map centres on a latitude and longitude`);
  });
  const generated = /^(.+)\.(ring|col|row)\.[\d.]+$/;
  // a satellites group's points: <group id>.<NORAD id>
  const groupPoint = /^(.+)\.(\d+)$/;
  const isGroupPoint = (ref) => groupPoint.test(ref) && objectIds.get(groupPoint.exec(ref)[1])?.type === 'satellites';
  const isPoint = (ref) => pointIds.has(ref) || (generated.test(ref) && objectIds.has(generated.exec(ref)[1])) || isGroupPoint(ref);
  const nearPoint = (ref) => suggest(ref, [...pointIds]);
  /** A point reference: an id that must exist, or [x, y, z] */
  /** hide_in_systems: a list names systems that exist */
  const hideIn = (path, v) => {
    if (!Array.isArray(v)) return;
    const systems = [...objectIds].filter(([, x]) => x.type === 'system').map(([id]) => id);
    v.forEach((id, i) => { if (isLiteral(id) && !systems.includes(id)) err(`${path}[${i}]`, `no system "${id}"${suggest(id, systems)}`); });
  };
  const pointRef = (path, ref) => {
    if (isLiteral(ref) && !isPoint(ref)) err(path, `no point "${ref}"${nearPoint(ref)}`);
  };
  /** A satellite by name: a built-in one, or digits (a NORAD id; registryIssues checks the snapshot has it) */
  const satelliteName = (path, ref) => {
    if (typeof ref !== 'string' || /^\d+$/.test(ref.trim())) return;
    if (!SATELLITE_NAMES.includes(/** @type {any} */ (ref.trim().toLowerCase()))) err(path, `no built-in satellite "${ref}" (built-in: ${SATELLITE_NAMES.join(', ')}; or a NORAD number)${suggest(ref, [...SATELLITE_NAMES])}`);
  };
  const viewRef = (path, ref) => {
    if (isLiteral(ref) && !Object.prototype.hasOwnProperty.call(views, ref)) err(path, `no view "${ref}" in camera.views${suggest(ref, Object.keys(views))}`);
  };
  const actionViews = (path, cfg) => {
    for (const key of ['tap_action', 'hold_action']) {
      if (cfg?.[key]?.view !== undefined) viewRef(`${path}.${key}.view`, cfg[key].view);
    }
  };
  const userStyles = node.labels?.styles && typeof node.labels.styles === 'object' ? Object.keys(node.labels.styles) : [];
  const styleNames = [...LABEL_STYLE_NAMES, ...userStyles];
  const isStyle = (name) => styleNames.includes(name);
  const isDome = (o) => o?.type === 'grid' && (o.shape === 'dome' || o.shape === 'sphere');
  const isGlobe = (o) => o?.type === 'sphere' || (o?.type === 'grid' && o.shape === 'sphere');
  /** A distance range that can never show (points and objects) */
  const rangeIssues = (at, c) => {
    const lo = Number(c.min_distance);
    const hi = Number(c.max_distance);
    if (c.min_distance !== undefined && c.max_distance !== undefined && Number.isFinite(lo) && Number.isFinite(hi) && lo >= hi) {
      warn(`${at}.min_distance`, `min_distance (${lo}) is not below max_distance (${hi}): it never shows`);
    }
    if (Array.isArray(c.fade) && c.fade.length === 2 && Number(c.fade[0]) > Number(c.fade[1])) warn(`${at}.fade`, 'fade is [start, end]: start nearer than end');
  };

  points.forEach(({ p, at }) => {
    if (!p || typeof p !== 'object') return;
    const forms = PLACEMENT_FORMS.filter(f => p[f] !== undefined);
    if (forms.length === 0 && p.part === undefined && !p.place) err(at, `point "${p.id}" has no position (one of ${PLACEMENT_FORMS.join(', ')}, part or place)`);
    if (p.part !== undefined && forms.some((f) => f !== 'xyz')) err(`${at}.part`, `part places the point on a model part (xyz is an offset from it); drop ${forms.filter((f) => f !== 'xyz').join(', ')}`);
    if (forms.length > 1) err(at, `point "${p.id}" has more than one position (${forms.join(', ')}); use one`);
    if (p.at !== undefined) pointRef(`${at}.at`, p.at);
    hideIn(`${at}.hide_in_systems`, p.hide_in_systems);
    for (const f of ['xyz', 'polar', 'latlon', 'altaz']) {
      const b = p[f];
      // (a point that stands where another stands: `latlon: { point }` or `{ point_key }`)
      const standsIn = f === 'latlon' && b && typeof b === 'object' && !Array.isArray(b) && (typeof b.point === 'string' || typeof b.point_key === 'string');
      if (standsIn) {
        if (b.point !== undefined) pointRef(`${at}.latlon.point`, b.point);
        if (b.point === p.id) err(`${at}.latlon.point`, `point "${p.id}" cannot stand where it stands itself`);
        continue;
      }
      if (b && typeof b === 'object' && !Array.isArray(b) && !b.entity && !p.entity && !p.place) {
        err(`${at}.${f}`, `${f} reads an entity: give it entity:, or the point an entity`);
      }
    }
    if (p.zone_radius === true) {
      if (objectIds.get(p.object)?.type !== 'map') warn(`${at}.zone_radius`, 'zone_radius draws on a map: give the point a map as its object');
      else if (!p.entity && !p.latlon?.entity && !p.place) warn(`${at}.zone_radius`, 'zone_radius reads the radius of the point\'s entity: give the point an entity (a zone), or a place');
    }
    if (typeof p.style === 'string' && !isStyle(p.style)) {
      warn(`${at}.style`, `no label style "${p.style}" (built-in: ${LABEL_STYLE_NAMES.join(', ')}; or declare it in labels.styles)${suggest(p.style, styleNames)}`);
    }
    if (p.object !== undefined && isLiteral(p.object)) {
      const host = objectIds.get(p.object);
      if (!host) err(`${at}.object`, `no object "${p.object}"${suggest(p.object, [...objectIds.keys()])}`);
      else if (p.latlon !== undefined && host.type === 'map') { /* a map places latitude and longitude itself */ }
      else if ((p.latlon !== undefined || p.satellite !== undefined) && !isGlobe(host)) warn(`${at}.object`, `${p.satellite !== undefined ? 'satellite' : 'latlon'} stands on a sphere; "${p.object}" is a ${host.type}${host.shape ? ` (${host.shape})` : ''}`);
      else if ((p.altaz !== undefined || p.sky !== undefined) && !isDome(host)) warn(`${at}.object`, `${p.sky !== undefined ? 'sky' : 'altaz'} stands on a dome grid; "${p.object}" is a ${host.type}${host.shape ? ` (${host.shape})` : ''}`);
      else if (p.part !== undefined && host.type !== 'model') err(`${at}.part`, `part needs a model object; "${p.object}" is a ${host.type}`);
      else if (p.cell !== undefined && !(host.type === 'grid' && (host.shape ?? 'plane') === 'plane')) err(`${at}.object`, `cell needs a plane grid; "${p.object}" is a ${host.type}${host.shape ? ` (${host.shape})` : ''}`);
    } else if (p.cell !== undefined || p.latlon !== undefined || p.altaz !== undefined || p.sky !== undefined || p.part !== undefined || p.satellite !== undefined) {
      const form = ['cell', 'latlon', 'altaz', 'sky', 'part', 'satellite'].find(f => p[f] !== undefined);
      err(at, `${form} needs object: (the object it stands on)`);
    }
    satelliteName(`${at}.satellite`, p.satellite);
    if (p.heights !== undefined && p.satellite === undefined) warn(`${at}.heights`, 'heights is for a satellite point (satellite:)');
    rangeIssues(at, p);
    actionViews(at, p);
  });

  objects.forEach(({ o, at, system }) => {
    if (!o || typeof o !== 'object') return;
    if (o.at !== undefined) pointRef(`${at}.at`, o.at);
    hideIn(`${at}.hide_in_systems`, o.hide_in_systems);
    if (typeof o.face === 'string' && o.face !== 'motion') pointRef(`${at}.face`, o.face);
    if (o.face === 'motion' && !(typeof o.at === 'string' && o.at !== '')) warn(`${at}.face`, 'face: motion turns the object along its point\'s travel: give it at: a point id');
    // the shapes and dust are drawn only by the raymarched gas
    if (o.type === 'nebula') {
      // a preset's own keys under the config's (a Badlands preset is volume and layers)
      const n = withNebulaPreset(o);
      if (n.render !== 'volume') {
        const only = ['shape', 'dust', 'lightning'].filter((k) => o[k] !== undefined && !(k === 'shape' && o.shape === 'clouds') && !(k === 'lightning' && o.lightning === false));
        if (Array.isArray(o.clouds) && o.clouds.some((/** @type {any} */ c) => c?.dust === true)) only.push('clouds[].dust');
        for (const k of only) warn(`${at}.${k}`, `${k} applies only with render: volume (this nebula draws puffs)`);
      }
      // the layers' parts
      if (n.render === 'volume' && n.shape !== 'layers') {
        for (const k of ['gap', 'veins', 'band', 'columns']) {
          if (o[k] !== undefined && o[k] !== false) warn(`${at}.${k}`, `${k} applies only with shape: layers`);
        }
      }
      // the whirlpool's parts
      if (n.shape !== 'whirlpool') {
        for (const k of ['arms', 'thickness']) if (o[k] !== undefined) warn(`${at}.${k}`, `${k} applies only with shape: whirlpool`);
      }
      // the wake's parts
      if (n.render === 'volume' && n.shape !== 'wake') {
        for (const k of ['ribbon', 'wake']) {
          if (o[k] !== undefined && o[k] !== false) warn(`${at}.${k}`, `${k} applies only with shape: wake`);
        }
      }
      const lt = n.lightning && typeof n.lightning === 'object' ? n.lightning : null;
      if (lt && o.lightning && typeof o.lightning === 'object') {
        const lmode = lt.mode ?? 'strike';
        if (lmode === 'crawl' && n.shape !== 'wake') warn(`${at}.lightning.mode`, 'crawl runs along the ribbon of shape: wake (this nebula has none; it strikes instead)');
        for (const k of ['count', 'reach', 'speed']) if (o.lightning[k] !== undefined && lmode !== 'crawl') warn(`${at}.lightning.${k}`, `${k} is for mode: crawl (strikes come one at a time, timed by rate and flash)`);
        for (const k of ['rate', 'flash']) if (o.lightning[k] !== undefined && lmode === 'crawl') warn(`${at}.lightning.${k}`, `${k} times strikes (mode: crawl keeps its discharges going)`);
      }
      const cols = n.columns && typeof n.columns === 'object' ? n.columns : null;
      const kind = cols?.kind ?? 'fire';
      if (cols && o.columns && typeof o.columns === 'object') {
        if (o.columns.waist !== undefined && kind !== 'vortex') warn(`${at}.columns.waist`, `waist shapes a vortex (this column kind is ${kind})`);
        if (o.columns.width !== undefined && kind === 'lightning') warn(`${at}.columns.width`, 'width sets fire and vortex columns (lightning columns take the bolt width of their own)');
        if (o.columns.glow !== undefined && kind !== 'lightning') warn(`${at}.columns.glow`, `glow is for lightning columns (this column kind is ${kind})`);
        if (o.columns.speed !== undefined && kind !== 'lightning') warn(`${at}.columns.speed`, `speed is for lightning columns (this column kind is ${kind}; fire and vortex move with drift)`);
      }
    }
    if (o.type === 'lightning') {
      const mode = o.mode ?? 'strike';
      if (mode === 'column') for (const k of ['rate', 'flash']) if (o[k] !== undefined) warn(`${at}.${k}`, `${k} times strikes (mode: column holds its bolts)`);
      if (mode === 'strike' && o.count !== undefined) warn(`${at}.count`, 'count is how many columns (mode: column); strikes come one at a time');
      if (mode === 'strike' && o.speed !== undefined) warn(`${at}.speed`, 'speed sets how fast held columns crawl (mode: column); strikes are timed by rate and flash');
    }
    if (o.type === 'ring' && isLiteral(o.satellite)) {
      const ref = String(o.satellite);
      const sp = points.find(({ p }) => p && String(p.id) === ref)?.p;
      if (!isPoint(ref)) err(`${at}.satellite`, `no point "${ref}"${nearPoint(ref)}`);
      else if (sp && sp.satellite === undefined) err(`${at}.satellite`, `point "${ref}" is not a satellite (give it satellite:)`);
    }
    // day and night shading reads the Sun's direction for a real body
    if (o.type === 'sphere' && o.lighting === 'sun' && !isLiteral(o.body)) warn(`${at}.lighting`, 'lighting: sun needs body: (the real body whose Sun this is, such as earth); without it the sphere is evenly lit');
    if (o.type === 'sphere' && o.night !== undefined && o.lighting !== 'sun') warn(`${at}.night`, 'night is for a sphere with lighting: sun');
    if (o.type === 'satellites') {
      if (o.group === undefined && !(Array.isArray(o.satellites) && o.satellites.length)) err(at, 'satellites draws a group or a list: give it group: or satellites:');
      if (Array.isArray(o.satellites)) o.satellites.forEach((ref, i) => satelliteName(`${at}.satellites[${i}]`, ref));
      if (isLiteral(o.object)) {
        const host = objectIds.get(o.object);
        if (!host) err(`${at}.object`, `no object "${o.object}"${suggest(o.object, [...objectIds.keys()])}`);
        else if (!isGlobe(host)) warn(`${at}.object`, `satellites go round a sphere; "${o.object}" is a ${host.type}${host.shape ? ` (${host.shape})` : ''}`);
      }
    }
    if ((o.type === 'geo_locations' || o.type === 'areas') && isLiteral(o.object)) {
      const host = objectIds.get(o.object);
      if (!host) err(`${at}.object`, `no object "${o.object}"${suggest(o.object, [...objectIds.keys()])}`);
      else if (!isGlobe(host) && host.type !== 'map') warn(`${at}.object`, `${o.type === 'areas' ? 'areas are drawn' : 'geo_locations stand'} on a sphere or a map; "${o.object}" is a ${host.type}${host.shape ? ` (${host.shape})` : ''}`);
    }
    if (o.type === 'system') {
      if (system !== undefined) err(at, `a system cannot hold another system (one level: "${system.id ?? 'system'}" holds "${o.id ?? 'system'}")`);
      else if (o.scale === undefined && typeof o.units === 'string' && UNIT_NAMES.includes(o.units) && node.units === undefined) {
        err(`${at}.units`, `units: ${o.units} needs the card's own units (units: ly at the top of the card), or give the system a scale`);
      }
    }
    // UX1 P6c: a model's real size needs units where it is
    if (o.type === 'model') {
      const units = system ? (system.units ?? (system.scale === undefined ? node.units : undefined)) : node.units;
      for (const key of ['length', 'file_units']) {
        if (o[key] === undefined) continue;
        if (o.size !== undefined) warn(`${at}.${key}`, `${key} sets the real size: size is set, so it does nothing (leave size out for the real size)`);
        else if (key === 'file_units' && o.length !== undefined) warn(`${at}.file_units`, 'file_units sets the real size from what the file measures: length is set, so it does nothing');
        else if (!UNIT_NAMES.includes(units)) warn(`${at}.${key}`, `${key} needs units for a real size: give the ${system ? 'system or the card' : 'card'} units (km, au, ly); without them the model is drawn at 50`);
      }
    }
    // E6 effects: settings that silently do nothing
    if (o.type === 'sphere' && o.fill?.effect && o.image !== undefined) warn(`${at}.image`, 'fill.effect paints the body: image is not shown');
    const dashSpeed = o.dash && typeof o.dash === 'object' && !Array.isArray(o.dash) ? o.dash : null;
    if (['ring', 'path', 'trail'].includes(o.type) && dashSpeed?.speed && !o.pulse && !Array.isArray(dashSpeed.pattern)) {
      warn(`${at}.dash.speed`, 'dash.speed moves dashes or pulses: this line has neither (add dash.pattern or pulse)');
    }
    for (const key of ['ring_labels', 'axis_labels']) {
      const st = o[key]?.style;
      if (typeof st === 'string' && !isStyle(st)) warn(`${at}.${key}.style`, `no label style "${st}" (built-in: ${LABEL_STYLE_NAMES.join(', ')}; or declare it in labels.styles)${suggest(st, styleNames)}`);
    }
    if (o.type === 'path' || o.type === 'beam') {
      for (const key of ['from', 'to']) if (o[key] !== undefined) pointRef(`${at}.${key}`, o[key]);
    }
    if (o.type === 'trail' && o.point !== undefined) pointRef(`${at}.point`, o.point);
    if (o.type === 'path' && Array.isArray(o.points)) o.points.forEach((r, k) => pointRef(`${at}.points[${k}]`, r));
    if (o.type === 'path' && o.object !== undefined && isLiteral(o.object) && !objectIds.has(o.object)) err(`${at}.object`, `no object "${o.object}"${suggest(o.object, [...objectIds.keys()])}`);
    rangeIssues(at, o);
    actionViews(at, o);
  });

  for (const [name, v] of Object.entries(views)) {
    if (v?.target !== undefined) pointRef(`camera.views.${name}.target`, v.target);
    if (v?.over !== undefined) pointRef(`camera.views.${name}.over`, v.over);
  }
  if (node.camera?.view !== undefined) viewRef('camera.view', node.camera.view);
  const warps = node.camera?.warp === true || Object.values(views).some((v) => v?.warp === true)
    || points.some(({ p }) => p?.view?.warp === true) || objects.some(({ o }) => o?.view?.warp === true);
  if (warps && !node.backdrop?.stars && !node.backdrop?.dust) warn('backdrop', 'warp streaks the stars and dust: add backdrop.stars or backdrop.dust');
  // a number that follows an entity takes any state as a key (playing: 1), so a misspelt
  // word (smoth: 800) reads as a state: say so
  const STATE_WORDS = new Set(['active', 'inactive', 'unavailable', 'zero', 'non_zero']);
  const bindingTypos = (/** @type {any} */ v, /** @type {string} */ at, top = false) => {
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v)) { v.forEach((x, i) => bindingTypos(x, `${at}[${i}]`)); return; }
    if (typeof v.entity === 'string' || typeof v.key === 'string') {
      for (const [k, x] of Object.entries(v)) {
        if (typeof x !== 'number' || /** @type {readonly string[]} */ (SETTING_WORDS).includes(k) || STATE_WORDS.has(k) || /^(above|at_least|below|at_most|between|between_exclusive):/.test(k)) continue;
        const best = closest(k, SETTING_WORDS.filter((w) => w !== 'entity' && w !== 'key' && w !== 'console'));
        if (best) warn(`${at}.${k}`, `"${k}" is read as a state named ${k}: did you mean ${best}?`);
      }
      return;
    }
    for (const [k, x] of Object.entries(v)) bindingTypos(x, `${at}.${k}`);
  };
  // the flat form of a followed setting (2026.11): still read; the editors write { map_range: { ... } }
  /** @type {Array<[any, (string | number)[]]>} */
  const flat = [];
  upgradeFollowValues(node, flat);
  for (const [owner, path] of flat) {
    const base = owner === null ? '' : (points.find(({ p }) => p === owner)?.at ?? objects.find(({ o }) => o === owner)?.at ?? '');
    const at = [base, ...path.map((k) => (typeof k === 'number' ? `[${k}]` : k))].filter((x) => x !== '').join('.').replace(/\.\[/g, '[');
    info(at, 'the older form of a setting that follows an entity: it still works; the editors now write it as map_range: { entity: ..., ... } (the Astrometrics Studio rewrites it when you save)');
  }
  points.forEach(({ p, at }) => bindingTypos(p, at, true));
  objects.forEach(({ o, at }) => bindingTypos(o, at, true));
  return out;
}

/**
 * Every point and object of an astrometrics card with its path: the card's
 * own and each system's (`objects[2].points[0]`), and the system holding it.
 * @returns {{ points: { p: any, at: string, system?: any }[], objects: { o: any, at: string, system?: any }[] }}
 */
export function astrometricsItems(node) {
  const points = [];
  const objects = [];
  (Array.isArray(node.points) ? node.points : []).forEach((p, i) => points.push({ p, at: `points[${i}]` }));
  const walkObjects = (list, base, system) => {
    list.forEach((o, i) => {
      const at = `${base}objects[${i}]`;
      objects.push({ o, at, ...(system ? { system } : {}) });
      if (o?.type !== 'system') return;
      (Array.isArray(o.points) ? o.points : []).forEach((p, k) => points.push({ p, at: `${at}.points[${k}]`, system: o }));
      walkObjects(Array.isArray(o.objects) ? o.objects : [], `${at}.`, o);
    });
  };
  walkObjects(Array.isArray(node.objects) ? node.objects : [], '', undefined);
  return { points, objects };
}

/** Only `builtin:` sources are checked against the registry (paths and media IDs are the user's). */
function builtinOnly(source) {
  return typeof source === 'string' && source.startsWith('builtin:') ? source : undefined;
}

/** ` (did you mean "x"?)` for a close match, else ''. */
/** Like suggest(), for a theme token: the suggestion keeps its `theme:` prefix. */
function themeSuggestion(value, list) {
  const best = closest(value, list);
  return best ? ` (did you mean "theme:${best}"?)` : '';
}

function suggest(value, list) {
  const best = closest(value, list);
  return best ? ` (did you mean "${best}"?)` : '';
}

/** The entry of `list` closest to `value`, when it is close enough to be a typo; else null. */
function closest(value, list) {
  let best = null;
  let bestScore = Infinity;
  for (const candidate of list) {
    const d = distance(value.toLowerCase(), candidate.toLowerCase());
    if (d < bestScore) { bestScore = d; best = candidate; }
  }
  return best && bestScore <= Math.max(2, Math.floor(value.length / 4)) ? best : null;
}

function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return row[b.length];
}

// ── The validator ──────────────────────────────────────────────────────────────
/**
 * @typedef {{ path: string, tag: string, severity: 'error'|'warning'|'info', code: string, message: string }} Issue
 *   code: schema | unknown-key | deprecated | msd-canvas | legacy-format | registry | reference | missing-param | cut-value | legacy-action
 */

/**
 * @param {{ entries: {tag: string, schema: object}[], registries?: object }} opts
 * @returns {{ tags: string[], validateConfig: (config: any) => Issue[] }}
 */
export function createConfigValidator({ entries, registries = null }) {
  // validateFormats: false silences HA-specific formats (entity, font-family, color).
  // discriminator: a oneOf keyed by `type` (astrometrics objects) reports only the matching branch.
  const ajv = new Ajv({ allErrors: true, strict: false, validateFormats: false, discriminator: true, verbose: true });
  // Template strings are evaluated at render time, so `pattern` only applies to literal values
  // (the same rule as CoreValidationService).
  ajv.removeKeyword('pattern');
  ajv.addKeyword({
    keyword: 'pattern',
    type: 'string',
    schemaType: 'string',
    validate: (pattern, data) => isTemplateString(data) || new RegExp(pattern, 'u').test(data),
  });
  // `discriminatedBy` (CoreValidationService's own keyword): a value's schema picked by a
  // sibling's value, e.g. an animation's `params` by its `preset`. Unknown names pass
  // (user packs add presets; registryIssues reports them).
  const bySchema = new WeakMap();
  ajv.addKeyword({
    keyword: 'discriminatedBy',
    schemaType: 'object',
    validate: function discriminated(spec, data, _parent, cxt) {
      const name = cxt?.parentData?.[spec.field];
      const sub = typeof name === 'string' && Object.prototype.hasOwnProperty.call(spec.schemas ?? {}, name) ? spec.schemas[name] : null;
      if (!sub) return true;
      let check = bySchema.get(sub);
      // The runtime's oneOf passes when any branch matches (_validateOneOf): the same here
      if (!check) bySchema.set(sub, check = ajv.compile(oneOfAsAnyOf(sub)));
      if (check(data)) return true;
      // ajv points schemaPath at this keyword: keep the path inside `sub` (pruneReactiveErrors)
      discriminated.errors = check.errors.map(e => ({ ...e, instancePath: `${cxt.instancePath}${e.instancePath}`, subSchemaPath: `${cxt.instancePath}:${e.schemaPath}` }));
      return false;
    },
  });
  const raw = new Map();
  const compiled = new Map();
  for (const { tag, schema } of entries) {
    raw.set(tag, schema);
    compiled.set(tag, ajv.compile(stripSchemaRestrictions(schema)));
  }

  /** Issues for one LCARdS node (not its nested LCARdS nodes). */
  function validateNode(node, tag, at) {
    const issues = [];
    const add = (severity, code, path, message) => issues.push({ path: [at, path].filter(Boolean).join('.') || '(root)', tag, severity, code, message });

    if (tag === 'lcards-msd-card' && !node.msd?.base_svg?.source && !Array.isArray(node.msd?.view_box)) {
      add('error', 'msd-canvas', 'msd', 'MSD has neither msd.base_svg.source nor a view_box [x, y, w, h]');
    }
    // A blank canvas has no size of its own: anchors and overlays need a view_box.
    if (tag === 'lcards-msd-card' && node.msd?.base_svg?.source === 'none' && !Array.isArray(node.msd?.view_box)) {
      add('error', 'msd-canvas', 'msd.view_box', 'base_svg.source "none" needs a view_box [x, y, w, h]');
    }
    const validate = compiled.get(tag);
    if (!validate) {
      // A custom:lcards-* type no card, view or strategy registers (e.g. lcards-msd for
      // lcards-msd-card): Home Assistant shows "Custom element doesn't exist"
      const known = [...compiled.keys()];
      const prefixed = known.find(k => k.startsWith(`${tag}-`)); // lcards-msd -> lcards-msd-card
      add('error', 'unknown-type', 'type', `unknown LCARdS type "custom:${tag}"${prefixed ? ` (did you mean "custom:${prefixed}"?)` : suggest(tag, known)}`);
      return issues;
    }

    const migrator = { 'lcards-chart': migrateChartConfig, 'lcards-data-grid': migrateDataGridConfig }[tag];
    // chart_variant: the variants depend on chart_type, so a mismatch is a warning, not a schema error
    if (tag === 'lcards-chart' && node.chart_variant !== undefined) {
      const type = node.chart_type || 'line';
      const variants = CHART_TYPE_VARIANTS[type];
      if (!variants) add('warning', 'chart-variant', 'chart_variant', `chart type "${type}" has no variants: chart_variant is ignored`);
      else if (!variants.includes(node.chart_variant)) add('warning', 'chart-variant', 'chart_variant', `"${node.chart_variant}" is not a variant of ${type} (one of ${variants.join(', ')}): the ${variants[0]} variant is drawn`);
    }
    // split: only line, area, column and scatter charts with one y axis split
    if (tag === 'lcards-chart' && node.split && typeof node.split === 'object') {
      const type = node.chart_type || 'line';
      if (!['line', 'area', 'column', 'scatter'].includes(type)) add('warning', 'chart-split', 'split', `a ${type} chart doesn't split: split works on line, area, column and scatter charts`);
      else if (Array.isArray(node.yaxis) && node.yaxis.length > 1) add('warning', 'chart-split', 'split', 'a chart with several y axes doesn\'t split: leave out yaxis, or split')
      else if (Array.isArray(node.sources) && node.sources.some((/** @type {any} */ s) => s && typeof s.stack === 'string' && s.stack)) add('warning', 'chart-split', 'split', 'stacked series stack only while joined: split draws each series in its own small chart');
    }
    // Entity history over a long window downloads every change: suggest 5-minute statistics
    // (info: advice, not a fault; strict doc checks skip it)
    if (tag === 'lcards-chart' && Array.isArray(node.sources)) {
      node.sources.forEach((/** @type {any} */ source, /** @type {number} */ i) => {
        const [series] = normalizeChartSources({ ...node, sources: [source] });
        const hint = series && longHistoryHint(series, node);
        if (hint) add('info', 'long-history', `sources[${i}]`, hint);
      });
    }
    // style.bar.segments: a stacked bar series keeps plain bars (the blocks of one bar would run into the next)
    if (tag === 'lcards-chart' && node.style?.bar?.segments && Array.isArray(node.sources)) {
      const barTypes = ['bar', 'column'];
      const chartBars = barTypes.includes(node.chart_type);
      const stacked = node.sources.some((/** @type {any} */ s) => s && typeof s.stack === 'string' && s.stack && (s.type ? barTypes.includes(s.type) : chartBars));
      if (stacked) add('warning', 'chart-segments', 'style.bar.segments', 'a bar series stacks (stack:), so the bars stay plain: segments draw only unstacked bars');
    }
    if (migrator) {
      const { changed, notes } = migrator(node);
      if (changed) add('warning', 'legacy-format', '', `legacy ${tag === 'lcards-chart' ? 'chart' : 'data grid'} format (still works; ${notes.join('; ') || 'legacy keys'})`);
    }
    const hints = new Map();
    /** @type {Array<{ path: string, replacement?: string }>} */
    const deprecatedKeys = [];
    for (const key of unknownKeys(node, raw.get(tag), '', [], true, hints, deprecatedKeys)) {
      const last = key.split('.').pop();
      const yaml11 = last === 'true' || last === 'false' ? ` (${YAML11_KEY_HINT})` : '';
      add('error', 'unknown-key', key, `unknown key (not in the schema)${hints.has(key) ? ` (did you mean "${hints.get(key)}"?)` : ''}${yaml11}`);
    }
    for (const { path, replacement } of deprecatedKeys) {
      add('warning', 'deprecated', path, `deprecated (still works)${replacement ? `: use "${replacement}"` : ''}`);
    }
    if (!validate(tag === 'lcards-astrometrics-card' ? unwrapMapRange(node) : node)) {
      // A bindable number (a number, { entity, ... } or a template: astrometrics settings) that is
      // none of them: one message instead of one per branch
      const settingPaths = new Set((validate.errors ?? []).filter(e => e.keyword === 'anyOf' && isSettingSchema(e.parentSchema)).map(e => e.instancePath));
      for (const err of pruneReactiveErrors(validate.errors ?? [])) {
        const p = err.instancePath.replace(/^\//, '').replace(/\/(\d+)(?=\/|$)/g, '[$1]').replace(/\//g, '.');
        if (settingPaths.has(err.instancePath)) {
          if (err.keyword === 'anyOf') add('error', 'schema', p, 'must be a number, { entity, ... } to follow an entity, or a template');
          continue;
        }
        if (err.keyword === 'discriminator' && err.params?.error === 'mapping') {
          // A oneOf keyed by type with no branch for this value: name the choices
          const types = (err.parentSchema?.oneOf ?? []).map(b => b?.properties?.type?.const).filter(Boolean);
          add('error', 'schema', `${p}.type`, `unknown type "${err.params.tagValue}" (one of ${types.join(', ')})${suggest(String(err.params.tagValue), types)}`);
          continue;
        }
        // A bare N, no, off, on, y or yes arrives as true/false from Home Assistant's code editor
        const value = valueAt(node, err.instancePath);
        const wantsBoolean = [err.params?.type].flat().includes('boolean');
        const yaml11 = err.keyword === 'type' && typeof value === 'boolean' && !wantsBoolean ? ` (${YAML11_VALUE_HINT})` : '';
        add('error', 'schema', p, `${err.message ?? 'invalid'}${yaml11}`);
      }
    }
    if (registries) {
      for (const r of registryIssues(node, tag, registries)) add(r.severity ?? 'warning', 'registry', r.path, r.message);
    }
    if (tag === 'lcards-astrometrics-card') {
      for (const r of astrometricsIssues(node)) add(r.severity, 'reference', r.path, r.message);
    }
    for (const r of flyToIssues(node, tag)) add('warning', 'reference', r.path, r.message);
    for (const r of msdRulePatchIssues(node, tag)) add('warning', 'rule-patch', r.path, r.message);
    for (const r of animationParamIssues(node)) add('warning', 'missing-param', r.path, r.message);
    for (const r of cutValueIssues(node)) add('warning', 'cut-value', r.path, r.message);
    for (const r of numberTemplateIssues(node, raw.get(tag))) add('warning', 'number-template', r.path, r.message);
    for (const r of plainJinjaStateIssues(node, tag)) add('info', 'jinja-state', r.path, r.message);
    for (const r of legacyActionIssues(node)) add('warning', 'legacy-action', r.path, r.message);
    for (const r of mapRangeTypos(node, tag)) add('warning', 'map-range-word', r.path, r.message);
    for (const r of consoleKeyIssues(node)) add('warning', 'console-key', r.path, r.message);
    for (const r of forecastIssues(node)) add('warning', 'forecast-entity', r.path, r.message);
    for (const r of gridAreaIssues(node)) add('error', 'grid-areas', r.path, r.message);
    return issues;
  }

  return {
    tags: [...compiled.keys()],
    /** Issues for every LCARdS node in a parsed config (a card, a view, a whole dashboard). */
    validateConfig(config) {
      const nodes = collectLcardsNodes(config);
      const issues = nodes.flatMap(({ node, path, tag }) => validateNode(node, tag, path));
      // (across cards: a console is shared by the cards of a view)
      for (const r of consoleDefaultIssues(nodes)) issues.push({ path: r.path, tag: '', severity: 'warning', code: 'console-default', message: r.message });
      return issues;
    },
    validateNode,
  };
}
