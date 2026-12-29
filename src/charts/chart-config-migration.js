/**
 * Chart config migration: rewrites legacy lcards-chart configs into the
 * canonical `sources[]` series format, and ApexCharts-era style keys into the
 * ECharts card's keys (migrateChartStyle). Pure and idempotent (canonical input is
 * returned unchanged with `changed: false`). No imports, so node:test suites
 * can load it directly.
 *
 * Canonical series (each `sources[]` item):
 *   { entity, attribute?, statistics?, group_by?, ...display }
 *   { datasource, buffer?, group_by?, ...display }
 * where display = name, unit, float_precision, type, curve, stroke_width,
 * stroke_dash, color, opacity, yaxis_id.
 *
 * Used by the card at render time (in memory, never written back) and by the
 * editor when it opens a card (persisted when the user saves).
 *
 * @module charts/chart-config-migration
 */

const ENTITY_ID = /^[a-z_]+\.[a-z0-9_]+$/;
/** Names the old series editor generated; they belong to the card alone. */
const EDITOR_SERIES = /^series_\d+$/;
const EDITOR_PLACEHOLDER = /^series_\d+_placeholder$/;
/** DataSource keys a `series_N` may carry and still be inlined into the series. */
const INLINE_KEYS = new Set(['entity', 'attribute', 'history', 'name', 'type', 'yaxis']);

const clone = (value) => JSON.parse(JSON.stringify(value));

/**
 * @param {string|null|undefined} attribute
 * @returns {string|undefined}
 */
function cleanAttribute(attribute) {
  if (typeof attribute !== 'string') return undefined;
  const trimmed = attribute.trim();
  return trimmed === '' || trimmed === 'state' ? undefined : trimmed;
}

/** Drop undefined keys so migrated YAML stays tidy. */
function compact(obj) {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== ''));
}

/**
 * Normalise the old buffer selectors (`buffer`, `key`, `buffer.key`,
 * `transformation.smoothed`) to a processor key, or undefined for the main buffer.
 * @param {Object} item
 * @returns {string|undefined}
 */
function legacyBuffer(item) {
  const raw = item.buffer && item.key && !String(item.buffer).includes('.')
    ? `${item.buffer}.${item.key}`
    : (item.buffer ?? item.key);
  if (!raw) return undefined;
  const key = String(raw).split('.').pop();
  return key === 'main' ? undefined : key;
}

/**
 * Whether a source picks its entities with a Home Assistant target (no `entity`).
 * @param {*} item
 * @returns {boolean}
 */
export function isTargetSource(item) {
  return !!item && typeof item === 'object' && !Array.isArray(item) && item.entity === undefined
    && item.datasource === undefined && !!item.target && typeof item.target === 'object' && !Array.isArray(item.target);
}

/**
 * Whether a sources[] item is already in canonical form.
 * @param {*} item
 * @returns {boolean}
 */
function isCanonicalItem(item) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
  if ('key' in item || 'id' in item || 'yaxis' in item) return false;
  // an entity, or a console key that holds one (entity_key, with or without an entity of its own)
  if (typeof item.entity === 'string' || (typeof item.entity_key === 'string' && item.entity_key)) return cleanAttribute(item.attribute) === item.attribute;
  // a place of LCARdS Config, or a console key that names one
  if ((typeof item.place === 'string' && item.place) || (typeof item.place_key === 'string' && item.place_key)) return true;
  // a Home Assistant target: one series per entity (resolved by the card)
  if (isTargetSource(item)) return cleanAttribute(item.attribute) === item.attribute;
  if (typeof item.datasource === 'string') {
    return !EDITOR_SERIES.test(item.datasource) && !EDITOR_PLACEHOLDER.test(item.datasource)
      && (item.buffer === undefined || (!String(item.buffer).includes('.') && item.buffer !== 'main'));
  }
  return false;
}

/**
 * Whether the whole config is already canonical (fast path, keeps identity).
 * @param {Object} config
 * @returns {boolean}
 */
function isCanonical(config) {
  const legacyRootKeys = ['source', 'data_source', 'series_names', 'history_hours', 'show_legend', 'max_points', 'attribute'];
  if (legacyRootKeys.some(k => k in config)) return false;
  if (config.sources !== undefined && !Array.isArray(config.sources)) return false;
  if (!(config.sources ?? []).every(isCanonicalItem)) return false;
  const dataSources = config.data_sources ?? {};
  return Object.entries(dataSources).every(([name, ds]) =>
    !EDITOR_SERIES.test(name) && !EDITOR_PLACEHOLDER.test(name)
    && !(ds && typeof ds === 'object' && ('name' in ds || 'type' in ds || ds.attribute === 'state' || ds.attribute === '')));
}

/**
 * Migrate a chart config: legacy series to the canonical sources[] format,
 * then ApexCharts-era style keys (migrateChartStyle).
 *
 * @param {Object} config - Card config (not mutated)
 * @returns {{ config: Object, changed: boolean, notes: string[] }}
 */
export function migrateChartConfig(config) {
  if (!config || typeof config !== 'object') {
    return { config, changed: false, notes: [] };
  }
  const sources = isCanonical(config) ? { config, changed: false, notes: [] } : migrateChartSources(config);
  const style = migrateChartStyle(sources.config);
  if (!style.changed) return sources;
  return { config: style.config, changed: true, notes: [...sources.notes, ...style.notes] };
}

/**
 * ApexCharts-era style keys renamed in the ECharts card (old path, new key).
 * @type {Array<[string[], string]>}
 */
const STYLE_RENAMES = [
  [['legend', 'horizontalAlign'], 'align'],
  [['data_labels', 'offsetY'], 'offset_y'],
  [['fill', 'gradient', 'shadeIntensity'], 'shade_intensity'],
  [['fill', 'gradient', 'opacityFrom'], 'opacity_from'],
  [['fill', 'gradient', 'opacityTo'], 'opacity_to']
];

/**
 * Chart-type keys moved into one block per chart type in 2026.12.1 (old path,
 * new path, and how the value changes on the way, if it does).
 * @type {Array<[string[], string[], ((v: any) => any)?]>}
 */
const STYLE_MOVES = [
  [['gauge_start_angle'], ['gauge', 'start_angle']],
  [['gauge_end_angle'], ['gauge', 'end_angle']],
  [['gauge_total'], ['gauge', 'total']],
  [['value_format'], ['gauge', 'percent'], (v) => (v === 'percent' ? true : undefined)],
  [['group_rows'], ['timeline', 'group_rows']],
  [['show_labels'], ['timeline', 'show_labels']],
  [['color'], ['box_plot', 'color']]
];

/** @param {any} value */
const isPlainObject = (value) => !!value && typeof value === 'object' && !Array.isArray(value);

/**
 * Whether a style needs the ApexCharts-to-ECharts step.
 * @param {any} style
 */
function styleNeedsMigration(style) {
  if (!isPlainObject(style)) return false;
  if ('chart_options' in style) return true;
  if (STYLE_MOVES.some(([[key]]) => key in style)) return true;
  return STYLE_RENAMES.some(([path]) => {
    const parent = path.slice(0, -1).reduce((node, key) => (isPlainObject(node) ? node[key] : undefined), style);
    return isPlainObject(parent) && path[path.length - 1] in parent;
  });
}

/**
 * Every leaf path in an object, for the notes on dropped options.
 * @param {any} value
 * @param {string} prefix
 * @returns {string[]}
 */
function leafPaths(value, prefix) {
  if (!isPlainObject(value)) return [prefix];
  const entries = Object.entries(value);
  if (!entries.length) return [];
  return entries.flatMap(([key, child]) => leafPaths(child, `${prefix}.${key}`));
}

/**
 * Delete a path and prune the objects it leaves empty.
 * @param {any} root
 * @param {string[]} path
 */
function deletePath(root, path) {
  const parents = [];
  let node = root;
  for (const key of path.slice(0, -1)) {
    if (!isPlainObject(node?.[key])) return;
    parents.push([node, key]);
    node = node[key];
  }
  delete node[path[path.length - 1]];
  for (let i = parents.length - 1; i >= 0; i--) {
    const [parent, key] = parents[i];
    if (isPlainObject(parent[key]) && !Object.keys(parent[key]).length) delete parent[key];
  }
}

/**
 * The chart card moved from ApexCharts to Apache ECharts (2026.12.1): rename the
 * ApexCharts-spelled style keys, turn the documented `style.chart_options` uses
 * into card keys and drop the rest of `style.chart_options` (raw ApexCharts
 * options mean nothing to ECharts; `style.echarts_options` replaces it).
 * Pure and idempotent.
 *
 * @param {Object} config - Card config (not mutated)
 * @returns {{ config: Object, changed: boolean, notes: string[] }}
 */
export function migrateChartStyle(config) {
  if (!config || typeof config !== 'object' || !styleNeedsMigration(/** @type {any} */ (config).style)) {
    return { config, changed: false, notes: [] };
  }
  const out = clone(config);
  const style = out.style;
  const notes = [];
  /** Set style.<path> unless the config already has it. */
  const setIfUnset = (/** @type {string[]} */ path, /** @type {any} */ value) => {
    let node = style;
    for (const key of path.slice(0, -1)) {
      if (!isPlainObject(node[key])) node[key] = {};
      node = node[key];
    }
    const last = path[path.length - 1];
    if (node[last] === undefined) node[last] = value;
  };

  for (const [path, newKey] of STYLE_RENAMES) {
    const parent = path.slice(0, -1).reduce((node, key) => (isPlainObject(node) ? node[key] : undefined), style);
    const oldKey = path[path.length - 1];
    if (!isPlainObject(parent) || !(oldKey in parent)) continue;
    if (parent[newKey] === undefined) parent[newKey] = parent[oldKey];
    delete parent[oldKey];
    notes.push(`style.${path.join('.')} renamed to style.${[...path.slice(0, -1), newKey].join('.')}`);
  }

  for (const [[oldKey], to, change] of STYLE_MOVES) {
    if (!(oldKey in style)) continue;
    const value = change ? change(style[oldKey]) : style[oldKey];
    delete style[oldKey];
    if (value !== undefined) setIfUnset(to, value);
    notes.push(`style.${oldKey} moved to style.${to.join('.')}`);
  }

  const raw = style.chart_options;
  delete style.chart_options;
  if (isPlainObject(raw)) {
    const options = clone(raw);
    /** Take a value out of the raw options (it is then not reported as dropped). */
    const take = (/** @type {string[]} */ path) => {
      const value = path.reduce((node, key) => (isPlainObject(node) ? node[key] : undefined), options);
      if (value !== undefined) deletePath(options, path);
      return value;
    };
    const kept = [];
    const borderRadius = take(['plotOptions', 'bar', 'borderRadius']);
    if (typeof borderRadius === 'number') { setIfUnset(['bar', 'border_radius'], borderRadius); kept.push('style.bar.border_radius'); }
    const yaxisOptions = Array.isArray(options.yaxis) ? options.yaxis[0] : options.yaxis;
    const minWidth = yaxisOptions?.labels?.minWidth;
    if (typeof minWidth === 'number') {
      if (Array.isArray(options.yaxis)) {
        deletePath(options.yaxis[0], ['labels', 'minWidth']);
        if (options.yaxis.every((/** @type {any} */ axis) => isPlainObject(axis) && !Object.keys(axis).length)) delete options.yaxis;
      } else {
        take(['yaxis', 'labels', 'minWidth']);
      }
      setIfUnset(['yaxis', 'labels', 'width'], minWidth);
      kept.push('style.yaxis.labels.width');
    }
    const upward = take(['plotOptions', 'candlestick', 'colors', 'upward']);
    const downward = take(['plotOptions', 'candlestick', 'colors', 'downward']);
    if (typeof upward === 'string') { setIfUnset(['colors', 'candlestick', 'up'], upward); kept.push('style.colors.candlestick.up'); }
    if (typeof downward === 'string') { setIfUnset(['colors', 'candlestick', 'down'], downward); kept.push('style.colors.candlestick.down'); }
    const image = take(['fill', 'image', 'src']);
    const imageSrc = Array.isArray(image) ? image[0] : image;
    if (typeof imageSrc === 'string') { setIfUnset(['fill', 'image'], imageSrc); kept.push('style.fill.image'); }
    const startAngle = take(['plotOptions', 'radialBar', 'startAngle']);
    const endAngle = take(['plotOptions', 'radialBar', 'endAngle']);
    if (typeof startAngle === 'number') { setIfUnset(['gauge', 'start_angle'], startAngle); kept.push('style.gauge.start_angle'); }
    if (typeof endAngle === 'number') { setIfUnset(['gauge', 'end_angle'], endAngle); kept.push('style.gauge.end_angle'); }
    const stacked = take(['chart', 'stacked']);
    if (stacked === true && Array.isArray(out.sources)) {
      out.sources = out.sources.map((/** @type {any} */ source) => (isPlainObject(source) && source.stack === undefined ? { ...source, stack: 'total' } : source));
      kept.push('stack: total on every source');
    }
    const hollow = take(['plotOptions', 'radialBar', 'hollow', 'size']);
    const hollowPercent = typeof hollow === 'string' ? parseFloat(hollow) : hollow;
    if (typeof hollowPercent === 'number' && Number.isFinite(hollowPercent)) { setIfUnset(['gauge', 'hollow'], hollowPercent); kept.push('style.gauge.hollow'); }
    if (kept.length) notes.push(`style.chart_options converted to ${kept.join(', ')}`);
    const dropped = leafPaths(options, 'style.chart_options');
    if (dropped.length) {
      notes.push(`ApexCharts options removed (the chart now uses Apache ECharts; use style.echarts_options): ${dropped.join(', ')}`);
    }
  }
  if (!Object.keys(style).length) delete out.style;
  return { config: out, changed: true, notes };
}

/**
 * The sources[] step (legacy series spellings to canonical sources[]).
 * @param {Object} config - Card config (not mutated)
 * @returns {{ config: Object, changed: boolean, notes: string[] }}
 */
function migrateChartSources(config) {

  const out = clone(config);
  const notes = [];
  const dataSources = out.data_sources && typeof out.data_sources === 'object' ? out.data_sources : {};

  // ── Collect the raw series list from every legacy spelling ──────────────
  // Same precedence the old card used: source, then data_source, then sources.
  let rawSources = out.source ?? out.data_source ?? out.sources;
  if (rawSources !== undefined && !Array.isArray(rawSources)) rawSources = [rawSources];
  rawSources = rawSources ?? [];

  const rootAttribute = cleanAttribute(out.attribute);
  const usedSingleSource = out.source !== undefined || out.data_source !== undefined;
  if (usedSingleSource && Array.isArray(out.sources) && out.sources.length) {
    notes.push('sources ignored: source/data_source took precedence (as before)');
  }
  if (out.source !== undefined || out.data_source !== undefined) {
    notes.push('source/data_source moved to sources[]');
  }

  const seriesNames = Array.isArray(out.series_names) ? out.series_names
    : (out.series_names ? [out.series_names] : []);

  // How many series point at each DataSource name (a shared series_N is not inlined).
  const refOf = (item) => (typeof item === 'string' ? item : (item?.datasource ?? item?.id ?? (item?.entity ? undefined : item?.name)));
  const refCounts = new Map();
  for (const item of rawSources) {
    const ref = refOf(item);
    if (ref) refCounts.set(ref, (refCounts.get(ref) ?? 0) + 1);
  }

  let inlinedHours = 0;
  const inlined = new Set();
  const sources = [];

  rawSources.forEach((item, index) => {
    if (isCanonicalItem(item)) {
      const series = { ...item };
      if (seriesNames[index] && series.name === undefined) series.name = seriesNames[index];
      sources.push(series);
      return;
    }

    const isObject = item && typeof item === 'object';
    const ref = refOf(item);
    if (!ref && !(isObject && typeof item.entity === 'string')) {
      notes.push(`sources[${index}] had no source reference and was dropped`);
      return;
    }

    // Display fields: series item > series_names > DataSource entry
    const ds = ref ? dataSources[ref] : undefined;
    const display = compact({
      name: (isObject && (item.datasource || item.id) ? item.name : undefined) ?? seriesNames[index] ?? ds?.name,
      type: (isObject ? item.type : undefined) ?? ds?.type
    });
    if (isObject && 'yaxis' in item) notes.push(`sources[${index}].yaxis removed (it never had an effect; use yaxis_id)`);

    // Entity form written with legacy extras (e.g. attribute: 'state')
    if (isObject && typeof item.entity === 'string') {
      sources.push(compact({ ...item, attribute: cleanAttribute(item.attribute), yaxis: undefined, ...display }));
      return;
    }

    // Never-rendered placeholder from the old editor
    if (EDITOR_PLACEHOLDER.test(ref)) {
      notes.push(`placeholder series ${ref} removed`);
      inlined.add(ref);
      return;
    }

    const buffer = isObject ? legacyBuffer(item) : undefined;

    // Editor-generated series_N that only wraps an entity: inline it.
    const inlineable = ds && EDITOR_SERIES.test(ref) && !buffer && !ds.processing
      && refCounts.get(ref) === 1 && Object.keys(ds).every(k => INLINE_KEYS.has(k));
    if (inlineable) {
      sources.push(compact({ entity: ds.entity, attribute: cleanAttribute(ds.attribute), ...display }));
      if (ds.history?.hours) inlinedHours = Math.max(inlinedHours, ds.history.hours);
      inlined.add(ref);
      notes.push(`${ref} inlined into sources[${sources.length - 1}]`);
      return;
    }

    // Named DataSource (card-local or global)
    if (ds || !ENTITY_ID.test(ref)) {
      // the editor's upgrade notice names every change (2026-12-06 upgrade test: these had none)
      if (typeof item === 'string') notes.push(`sources[${index}] ${ref} written as { datasource: ${ref} }`);
      if (isObject && ('key' in item || /^(transformation|aggregation)(\.|$)/.test(String(item.buffer ?? '')))) {
        notes.push(`sources[${index}] buffer written as ${buffer ? `buffer: ${buffer}` : 'the main buffer'}`);
      }
      sources.push(compact({ datasource: ref, buffer, ...display }));
      return;
    }

    // Bare entity id
    const attribute = usedSingleSource ? rootAttribute : undefined;
    if (typeof item === 'string' && !usedSingleSource) notes.push(`sources[${index}] ${ref} written as { entity: ${ref} }`);
    sources.push(compact({ entity: ref, attribute, ...display }));
  });

  // ── DataSource entries: drop inlined ones, strip series-only keys ────────
  if (out.data_sources) {
    for (const name of inlined) delete dataSources[name];
    // Orphans left behind by the old editor's renumbering
    const stillUsed = new Set(sources.map(s => s.datasource).filter(Boolean));
    for (const name of Object.keys(dataSources)) {
      if ((EDITOR_SERIES.test(name) || EDITOR_PLACEHOLDER.test(name)) && !stillUsed.has(name)) {
        delete dataSources[name];
        notes.push(`unused ${name} removed`);
      }
    }
    for (const ds of Object.values(dataSources)) {
      if (!ds || typeof ds !== 'object') continue;
      delete ds.name;
      delete ds.type;
      delete ds.yaxis;
      if (cleanAttribute(ds.attribute) === undefined) delete ds.attribute;
    }
    if (Object.keys(dataSources).length === 0) delete out.data_sources;
  }

  // ── Root keys ────────────────────────────────────────────────────────────
  if (out.graph_span === undefined) {
    const hours = out.history_hours ?? (inlinedHours || undefined);
    if (hours) {
      out.graph_span = `${hours}h`;
      notes.push(`history hours mapped to graph_span: ${out.graph_span}`);
    }
  }
  if ('show_legend' in out) {
    if (out.style?.legend?.show === undefined) {
      out.style = { ...out.style, legend: { ...out.style?.legend, show: out.show_legend } };
    }
    notes.push('show_legend moved to style.legend.show');
  }
  if ('max_points' in out) notes.push('max_points removed (it never had an effect; use group_by)');
  if ('attribute' in out && !usedSingleSource) notes.push('root attribute removed (it only applied to source)');

  for (const key of ['source', 'data_source', 'series_names', 'history_hours', 'show_legend', 'max_points', 'attribute']) {
    delete out[key];
  }
  if (rawSources.length || sources.length) out.sources = sources;

  const changed = JSON.stringify(out) !== JSON.stringify(config);
  return { config: changed ? out : config, changed, notes };
}
