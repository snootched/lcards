/**
 * `type: auto` on a chart's source: how an entity is drawn, by the kind of data it has.
 * A number that moves is a line, an amount in a time columns, a counter columns of what each
 * hour added, a direction arrows, an index with levels or a word blocks. Pure.
 *
 * @module charts/chart-auto-type
 */

/** An amount that fell or a rate it falls at */
const AMOUNTS = new Set(['precipitation', 'precipitation_intensity']);
/** Counters that go up (and start again) */
const COUNTERS = new Set(['total', 'total_increasing']);
/** The readings of a weather entity or a place that are not a line */
const READING_TYPES = /** @type {Record<string, 'column'|'blocks'|'arrows'>} */ ({
  wind_bearing: 'arrows', air_quality: 'blocks', uv_index: 'blocks', precipitation: 'column', rain_rate: 'column', snow_rate: 'column'
});
const isNumber = (/** @type {any} */ v) => v !== '' && v !== null && v !== undefined && Number.isFinite(Number(v));

/**
 * @param {any} state - the entity's state object
 * @returns {{ type: 'line'|'column'|'blocks'|'arrows', words?: boolean, group_by?: { func: string, duration: string } }}
 *   words: its states are text, kept as they are
 */
export function autoSeriesType(state) {
  const a = state?.attributes ?? {}, unit = a.unit_of_measurement, kind = a.device_class;
  // (a sensor that has no value just now is a number still when it says it measures one)
  const measures = !!unit || !!a.state_class;
  if (!state) return { type: 'line' };
  if (!measures && !isNumber(state.state)) return { type: 'blocks', words: true };
  if (kind === 'wind_direction' || unit === '°') return { type: 'arrows' };
  if (kind === 'aqi' || unit === 'UV index') return { type: 'blocks' };
  if (COUNTERS.has(a.state_class)) return { type: 'column', group_by: { func: 'diff', duration: '1h' } };
  if (AMOUNTS.has(kind)) return { type: 'column', group_by: { func: 'max', duration: '1h' } };
  return { type: 'line' };
}

/**
 * A chart's sources with every `type: auto` settled. An attribute is told by its name.
 * @param {any[]} series - normalizeChartSources() output
 * @param {(entityId: string) => any} getState
 * @returns {any[]}
 */
export function settleAutoTypes(series, getState) {
  if (!series.some((s) => s?.type === 'auto')) return series;
  return series.map((s) => {
    if (s?.type !== 'auto') return s;
    if (s.attribute === 'condition' && s.kind === 'history') return { ...s, type: 'blocks', keepState: true };
    if (s.attribute || s.kind !== 'history') return { ...s, type: READING_TYPES[s.attribute] ?? 'line' };
    const { words, group_by, type } = autoSeriesType(getState(s.entity));
    return { ...s, type, ...(words && { keepState: true }), ...(group_by && !s.group_by && { group_by }) };
  });
}
