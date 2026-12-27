/**
 * @fileoverview Where an astrometrics config holds settings, and the upgrade of
 * followed values to the shape the editors write. Pure: no three.js, no DOM, so
 * the config checker (scripts/lib/config-validator.js, also bundled with the skill)
 * imports it. bindings.js resolves what this finds.
 *
 * @module core/astrometrics/follow-walk
 */
/** A point's position forms whose numbers can follow an entity (placements.js resolves them) */
export const BINDABLE_FORMS = /** @type {const} */ (['xyz', 'polar', 'latlon', 'altaz']);

/** A value in the `map_range` form: an object whose only key is `map_range` @param {any} v */
const isMapRangeValue = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 1 && !!v.map_range && typeof v.map_range === 'object';
/** A value in the `when` form @param {any} v */
const isWhenValue = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 1 && !!v.when && typeof v.when === 'object';
/** One condition of a `when` names what it reads: an entity or a console key @param {any} spec */
const reads = (spec) => !!spec && typeof spec === 'object' && !Array.isArray(spec)
  && ((typeof spec.entity === 'string' && spec.entity !== '') || (typeof spec.key === 'string' && spec.key !== ''));

/** The keys of a followed value: inside `map_range` or `when`, or the flat form as it is @param {any} v */
export const followSpec = (v) => (isMapRangeValue(v) ? v.map_range : isWhenValue(v) ? v.when : v);

/** A followed value (either shape) with an entity, or with a console key in its place @param {any} v */
export const isBinding = (v) => {
  const spec = followSpec(v);
  // (a `when` with a list of conditions: every one names what it reads)
  if (Array.isArray(spec)) return isWhenValue(v) && spec.length > 0 && spec.every(reads);
  return reads(spec);
};

/** The mark of a console key among entity ids: no entity id holds a `!` */
const CONSOLE_MARK = 'console!';

/**
 * What a followed value reads, as one id: its entity, or for a console key
 * `console!<console>!<key>` (the console being the value's own, else the card's).
 * A key with no console to belong to reads nothing (null).
 * @param {Record<string, any>} spec - the keys inside `map_range` or `when`, or the flat form
 * @param {string | null | undefined} [cardConsole]
 * @returns {string | null}
 */
export function followSource(spec, cardConsole) {
  if (typeof spec?.entity === 'string' && spec.entity !== '') return spec.entity;
  if (typeof spec?.key !== 'string' || spec.key === '') return null;
  const id = typeof spec.console === 'string' && spec.console ? spec.console : cardConsole;
  return typeof id === 'string' && id ? `${CONSOLE_MARK}${id}!${spec.key}` : null;
}

/**
 * The console and key of a followSource() id, or null for an entity id.
 * @param {any} id
 * @returns {{ console: string, key: string } | null}
 */
export function consoleSource(id) {
  if (typeof id !== 'string' || !id.startsWith(CONSOLE_MARK)) return null;
  const rest = id.slice(CONSOLE_MARK.length);
  const at = rest.indexOf('!');
  return at > 0 ? { console: rest.slice(0, at), key: rest.slice(at + 1) } : null;
}

/** Keys never walked for bindings: text, actions, references and what is not a setting */
export const SKIP = new Set([
  'id', 'type', 'tags', 'label', 'text', 'tap_action', 'hold_action', 'card', 'entity', 'src', 'frames', 'image', 'at', 'object',
  'part', 'cell', 'sky', 'body', 'center', 'orbit', 'points', 'from', 'to', 'point', 'color', 'colors',
  // fill.effect's colour keys (the background presets' names)
  'fill_color', 'color_a', 'color_b', 'light', 'marker', 'style', 'shape', 'pattern', 'preset', 'axis_labels', 'material',
  // a seed picks a random pattern: a new one would rebuild the object with a jump (the user, 2026-11-08)
  'seed'
]);

/** An object's colour keys (fill.effect's take the background presets' names); `colors` holds a list of them */
export const COLOR_KEYS = new Set(['color', 'colors', 'fill_color', 'color_a', 'color_b']);

/**
 * Bindings inside a point or object config, at any depth (deform steps,
 * fill.effect, pulse), skipping text, actions and references. An object's
 * colours are found as colours; a point's colour is its label's state colour.
 * @param {any} node
 * @param {(string | number)[]} path
 * @param {(path: (string | number)[], v: any, kind?: 'color') => void} found
 * @param {boolean} isPoint
 * @param {(v: any) => boolean} isSetting - what counts as a setting value to report
 */
export function walkSettings(node, path, found, isPoint, isSetting) {
  if (Array.isArray(node)) {
    node.forEach((v, i) => {
      if (isSetting(v)) found([...path, i], v);
      else if (v && typeof v === 'object') walkSettings(v, [...path, i], found, isPoint, isSetting);
    });
    return;
  }
  for (const [k, v] of Object.entries(node ?? {})) {
    if (!isPoint && COLOR_KEYS.has(k)) {
      for (const [at, c] of Array.isArray(v) ? v.map((c, i) => /** @type {const} */ ([[...path, k, i], c])) : [[[...path, k], v]]) {
        if (isSetting(c)) found(/** @type {any} */ (at), c, 'color');
      }
      continue;
    }
    if (SKIP.has(k)) continue;
    // a point's position from an entity is the older position binding
    if (isPoint && path.length === 0 && BINDABLE_FORMS.includes(/** @type {any} */ (k))) continue;
    if (isSetting(v)) found([...path, k], v);
    else if (v && typeof v === 'object') walkSettings(v, [...path, k], found, isPoint, isSetting);
  }
}

/**
 * A config with every followed value in the shape the editors write, `{ map_range: {...} }`
 * (`{ when: {...} }` for the on/off `warp` and `camera.warp`):
 * Astrometrics' flat form (released 2026.11) wrapped. The Studio runs it on its working copy
 * when it opens (as the chart and data grid upgrade older configs), so nothing changes until
 * the user saves. Points, objects (a system's own too) and the card's settings; tours and
 * position bindings are not settings and stay as they are.
 * @param {any} config
 * @param {Array<[any, (string | number)[]]> | null} [found] - collects each flat value found: its point or object (null for the card) and its path in it
 * @returns {{ config: any, changed: number }}
 */
export function upgradeFollowValues(config, found = null) {
  let changed = 0;
  /** @param {any} v */
  const wrap = (v) => (isBinding(v) && !isMapRangeValue(v) && !isWhenValue(v) ? (changed++, { map_range: v }) : v);
  /** @param {any} node @param {boolean} isPoint */
  const upgradeNode = (node, isPoint) => {
    if (!node || typeof node !== 'object') return node;
    /** @type {Array<[(string | number)[], any]>} */
    const entries = [];
    walkSettings(node, [], (path, v) => { const w = wrap(v); if (w !== v) { entries.push([path, w]); found?.push([node, path]); } }, isPoint, (v) => isBinding(v));
    let out = entries.length ? withValues(node, entries) : node;
    // a system's own points and objects
    if (!isPoint && out.type === 'system') out = upgradeScope(out);
    return out;
  };
  /** @param {any} scope */
  const upgradeScope = (scope) => {
    let out = scope;
    if (Array.isArray(scope.points)) {
      const points = scope.points.map((/** @type {any} */ p) => upgradeNode(p, true));
      if (points.some((/** @type {any} */ p, /** @type {number} */ i) => p !== scope.points[i])) out = { ...out, points };
    }
    if (Array.isArray(scope.objects)) {
      const objects = scope.objects.map((/** @type {any} */ o) => upgradeNode(o, false));
      if (objects.some((/** @type {any} */ o, /** @type {number} */ i) => o !== scope.objects[i])) out = { ...out, objects };
    }
    return out;
  };
  let out = upgradeScope(config ?? {});
  for (const path of [['time_scale'], ['warp_factor'], ['clock', 'rate'], ['clock', 'date']]) {
    const v = path.reduce((/** @type {any} */ o, k) => o?.[k], out);
    const w = wrap(v);
    if (w !== v) { out = withValues(out, [[path, w]]); found?.push([null, path]); }
  }
  // warp and camera.warp are on/off: the older { entity, attribute } becomes { when }
  for (const path of [['warp'], ['camera', 'warp']]) {
    const v = path.reduce((/** @type {any} */ o, k) => o?.[k], out);
    if (isBinding(v) && !isMapRangeValue(v) && !isWhenValue(v)) {
      changed++;
      out = withValues(out, [[path, { when: v }]]);
      found?.push([null, path]);
    }
  }
  return { config: out, changed };
}

/**
 * A config with values set at paths (a copy along each path; the rest
 * shared). null removes the key, so the key's default applies.
 * @param {any} obj
 * @param {Iterable<[(string | number)[], any]>} entries
 */
export function withValues(obj, entries) {
  let out = obj;
  for (const [path, value] of entries) out = setAt(out, path, value);
  return out;
}

/**
 * @param {any} node
 * @param {(string | number)[]} path
 * @param {any} value
 * @returns {any}
 */
function setAt(node, path, value) {
  if (!path.length) return value;
  const [k, ...rest] = path;
  const copy = Array.isArray(node) ? [...node] : { ...(node ?? {}) };
  if (rest.length) copy[/** @type {any} */ (k)] = setAt(copy[/** @type {any} */ (k)], rest, value);
  else if (value === null || value === undefined) {
    if (Array.isArray(copy)) copy[/** @type {number} */ (k)] = undefined;
    else delete copy[/** @type {string} */ (k)];
  } else copy[/** @type {any} */ (k)] = value;
  return copy;
}
