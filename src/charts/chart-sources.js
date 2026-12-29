/**
 * Turn a chart config's `sources[]` into series descriptors the fetcher and
 * the option builders use. Legacy configs are migrated first, so there is
 * a single code path. Pure.
 *
 * @module charts/chart-sources
 */

import { migrateChartConfig, isTargetSource } from './chart-config-migration.js';
import { ARRAY_FUNCS } from './chart-group-by.js';
import { parseDuration, DEFAULT_GRAPH_SPAN } from './chart-span.js';
import { LATEST_VALUE_TYPES } from './chart-type-options.js';

/** A history series over a window longer than this (ms) gets the long history hint. */
export const LONG_HISTORY_MS = 24 * 3_600_000;
/** Bytes of one minimal history row on the wire (measured 36-40, 2026-12-17). */
const HISTORY_ROW_BYTES = 36;

/** Chart types state bands draw on: a time x-axis (not horizontal bars, heatmaps or one-value charts). */
export const STATE_BAND_CHART_TYPES = new Set(['line', 'area', 'column', 'scatter', 'rangeArea', 'rangeBar', 'candlestick', 'boxPlot']);

/** Chart types whose points are arrays rather than single values. */
export const ARRAY_CHART_TYPES = new Set(['rangeArea', 'rangeBar', 'boxPlot', 'candlestick']);

/**
 * @typedef {Object} ChartSeries
 * @property {'history'|'statistics'|'datasource'|'forecast'} kind
 * @property {string} [entity]
 * @property {string} [place] - a place of LCARdS Config whose reading (`attribute`) is plotted, from every source it links
 * @property {string} [attribute]
 * @property {{type: string, period: string}} [statistics]
 * @property {string} [datasource]
 * @property {string} [buffer]
 * @property {{func?: string, duration: string, fill?: string}} [group_by]
 * @property {boolean} [latestOnly] - history for a chart of latest values (pie, gauge ...):
 *   only the newest values are loaded and kept
 * @property {string} [name]
 * @property {string} [unit]
 * @property {number} [float_precision]
 * @property {string} [type]
 * @property {string} [curve]
 * @property {number} [stroke_width]
 * @property {number} [stroke_dash]
 * @property {string|Object} [color] - a colour, or for rangeBar a state colour map
 * @property {number} [opacity]
 * @property {string} [yaxis_id]
 * @property {boolean} [fetchMinMax] - statistics: fetch [min, max] per period (rangeArea)
 * @property {boolean} [keepState] - history as text states, not numbers (rangeBar timeline)
 * @property {string[]} [states] - rangeBar: the states to draw (exact states or active, inactive, unavailable)
 * @property {string} [min_duration] - rangeBar: runs shorter than this merge into the run before
 * @property {boolean} [fromTarget] - one of the series a Home Assistant target source expanded to
 */

/**
 * A chart's sources with each `entity_key` source's entity resolved: the entity id
 * the console key holds, else the source's own `entity`. A key that holds something
 * that is not an entity id (a place with no weather entity) leaves the source out,
 * as does a key with no value on a source with no entity of its own: no series.
 *
 * A source with `place` (or `place_key`) plots that place's weather when the place is in the
 * list of LCARdS Config; its `entity` is then the place's weather as one entity. A place that
 * is not in the list leaves the source to its own `entity` or `entity_key`.
 * @param {any} config - the card config
 * @param {(key: string) => unknown} read - a key's value in the card's console
 * @param {(id: string) => boolean} [hasPlace]
 * @returns {any} the config, or a copy with the sources resolved
 */
export function resolveSourceKeys(config, read, hasPlace = () => false) {
  const sources = Array.isArray(config?.sources) ? config.sources : [];
  const text = (/** @type {any} */ v) => typeof v === 'string' && v !== '';
  if (!sources.some((s) => s && typeof s === 'object' && (text(s.entity_key) || text(s.attribute_key) || readsPlace(s)))) return config;
  return {
    ...config,
    sources: sources.map((written) => {
      let s = written;
      // (which reading: the key's value, while it has one)
      if (s && typeof s === 'object' && text(s.attribute_key)) {
        const { attribute_key: attributeKey, ...rest } = s, held = read(attributeKey);
        s = { ...rest, ...(typeof held === 'string' && held ? { attribute: held } : {}) };
      }
      if (readsPlace(s)) {
        const { place: own, place_key: key, statistics: _statistics, ...rest } = s;
        const held = text(key) ? read(key) : null;
        const id = typeof held === 'string' && held ? held : own;
        if (text(id) && hasPlace(id)) {
          const { entity: _entity, entity_key: _entityKey, ...display } = rest;
          return { ...display, entity: placeEntity(id), place: id };
        }
        s = { ...rest, ...(_statistics && { statistics: _statistics }) };
        if (!text(s.entity) && !text(s.entity_key)) return null;
      }
      if (!s || typeof s !== 'object' || typeof s.entity_key !== 'string' || !s.entity_key) return s;
      const { entity_key: _key, entity: own, ...rest } = s;
      const value = read(s.entity_key);
      if (typeof value === 'string' && /^[a-z0-9_]+\.[a-z0-9_]+$/.test(value)) return { ...rest, entity: value };
      // a value that is not an entity id: no entity; no value at all: the source's own
      const entity = value === undefined || value === null || value === '' ? own : undefined;
      // (with no entity the source is left out: what is left of it, a name, must not be read as a data source's)
      return entity ? { ...rest, entity } : null;
    }).filter(Boolean)
  };
}

/** Whether a source plots a place @param {any} s @returns {boolean} */
export const readsPlace = (s) => !!s && typeof s === 'object' && ((typeof s.place === 'string' && s.place !== '') || (typeof s.place_key === 'string' && s.place_key !== ''));

/** The id a place's weather has as one entity (place-weather.js) @param {string} id @returns {string} */
export const placeEntity = (id) => `weather.place_${id}`;

/**
 * The sources that compare what a place's own weather sources say (`compare`): one series for
 * each of them, named by it and in the chart's next colour; what is recorded and what is forecast
 * by one source share both. With `compare` off, or a place that is not there, the source stays one line.
 * @param {any} config - from resolveSourceKeys()
 * @param {(source: any) => boolean} compares - whether a source's `compare` is on now
 * @param {(place: string, reading: string) => { id: string, name: string }[]} sourcesOf
 */
export function compareSources(config, compares, sourcesOf) {
  const sources = Array.isArray(config?.sources) ? config.sources : [];
  if (!sources.some((s) => s?.compare)) return config;
  return {
    ...config,
    sources: sources.flatMap((s) => {
      if (!s?.compare) return [s];
      const { compare: _compare, ...one } = s;
      if (!one.place || !compares(s)) return [one];
      const { name, color, marks: _marks, ...rest } = one;
      const each = sourcesOf(one.place, one.attribute ?? 'temperature');
      if (!each.length) return [one];
      const what = String(name ?? one.attribute ?? 'temperature');
      // (written as the source's own name is: a console writes its names in capitals)
      const say = (/** @type {string} */ text) => (name && what === what.toUpperCase() ? text.toUpperCase() : text);
      const heading = { name: say(`${what} · ${each.length} ${each.length === 1 ? 'source' : 'sources'}`), what: say(what), color };
      // (one source alone has nothing to be told apart from: it keeps the source's own colour)
      const alone = each.length === 1 && color !== undefined ? { color } : {};
      return each.map((source, n) => ({ ...rest, ...alone, name: say(source.name), placeSource: source.id, colorIndex: n, heading }));
    })
  };
}

/** The console keys a chart's sources take their entity or their place from @param {any} config @returns {string[]} */
export function sourceEntityKeys(config) {
  const sources = Array.isArray(config?.sources) ? config.sources : [];
  return [...new Set(sources.flatMap((s) => [s?.entity_key, s?.attribute_key, s?.place_key, ...[s?.compare?.when].flat().map((w) => w?.key)]).filter((k) => typeof k === 'string' && k))];
}

/**
 * The console keys the sources' `visible` reads (`visible: { when: { key } }`, or a list of
 * conditions), on the card's own console.
 * @param {Object} config - Chart card config
 * @returns {string[]}
 */
export function sourceVisibleKeys(config) {
  const sources = Array.isArray(config?.sources) ? config.sources : [];
  const conditions = sources.flatMap((s) => { const when = s?.visible && typeof s.visible === 'object' ? s.visible.when : null; return Array.isArray(when) ? when : when ? [when] : []; });
  return [...new Set(conditions.map((w) => w?.key).filter((k) => typeof k === 'string' && k))];
}

/** A series colour that follows a key of the card's console (`color: { map_range: { key } }`): its map_range @param {any} s @returns {any} */
export const followedColor = (s) => (typeof s?.color?.map_range?.key === 'string' && s.color.map_range.key ? s.color.map_range : null);

/** The console keys the sources' colours follow @param {any} config @returns {string[]} */
export function sourceColorKeys(config) {
  const sources = Array.isArray(config?.sources) ? config.sources : [];
  return [...new Set(sources.flatMap((s) => (followedColor(s) ? [followedColor(s).key] : [])))];
}

/**
 * @param {Object} config - Chart card config (legacy or canonical)
 * @param {(item: any) => string[]} [expand] - A target source's entity ids, in order (the
 *   card resolves them against hass). A target source gives one series per entity, with
 *   the source's other keys (not `name`, and `color` only as a state colour map: each series
 *   shows its entity's name and the next palette colour); without `expand` it gives none.
 * @returns {ChartSeries[]}
 */
export function normalizeChartSources(config, expand = undefined) {
  const { config: canonical } = migrateChartConfig(config ?? {});
  const sources = Array.isArray(canonical?.sources) ? canonical.sources : [];

  return sources
    .flatMap(item => {
      if (!isTargetSource(item)) return [item];
      if (!expand) return [];
      // each series is named by its entity and takes the next palette colour; a state
      // colour map (a rangeBar timeline) applies to every one
      const { target, filter, sort, max_items, name, color, ...rest } = item;
      const shared = color && typeof color === 'object' ? { color } : {};
      return expand(item).map(entity => ({ ...rest, ...shared, entity, fromTarget: true }));
    })
    .filter(item => item && typeof item === 'object' && (item.entity || item.datasource))
    .map(item => {
      if (item.datasource) {
        return { ...item, kind: 'datasource' };
      }
      // a weather entity's forecast (ForecastService): one value per entry, ahead of now
      if (item.forecast) {
        const type = ['hourly', 'twice_daily', 'daily'].includes(item.forecast?.type) ? item.forecast.type : 'hourly';
        // (on a timeline, rangeBar, a forecast is drawn entry by entry: a bar for each, with its figures and its sky)
        const record = !!item.place && item.forecast?.record === true && config?.chart_type !== 'rangeBar';
        if (config?.chart_type === 'rangeBar') return { ...item, kind: 'forecast', forecast: { type }, entries: true };
        return { ...item, kind: 'forecast', forecast: { type, ...(record && { record }) }, attribute: item.attribute ?? 'temperature' };
      }
      if (item.statistics) {
        return {
          ...item,
          kind: 'statistics',
          statistics: { type: item.statistics.type ?? 'mean', period: item.statistics.period ?? 'hour' },
          // A range area from statistics plots each period's min..max band.
          fetchMinMax: canonical.chart_type === 'rangeArea' && !item.group_by
        };
      }
      // A timeline draws runs of one state: history kept as text, not numbers. A chart
      // of latest values draws only the newest number: no history over the window
      return {
        ...item,
        // (a place has no state of its own to plot: its temperature, or on a timeline its sky)
        ...(item.place && { attribute: item.attribute ?? (canonical.chart_type === 'rangeBar' ? 'condition' : 'temperature') }),
        kind: 'history',
        ...(canonical.chart_type === 'rangeBar' && { keepState: true }),
        ...(LATEST_VALUE_TYPES.has(canonical.chart_type) && { latestOnly: true })
      };
    });
}

/**
 * Whether a series produces array values (for rangeArea/boxPlot/candlestick).
 * @param {ChartSeries} series
 * @returns {boolean}
 */
export function seriesProducesArrays(series) {
  return ARRAY_FUNCS.has(series.group_by?.func ?? '');
}

/**
 * Attributes Home Assistant leaves out of its history, by domain: the chartable
 * ones of each entity component's `_entity_component_unrecorded_attributes`
 * (core: components/light/entity.py, media_player/entity.py). A chart of one
 * has nothing to draw.
 */
export const UNRECORDED_ATTRIBUTES = {
  light: ['brightness', 'color_mode', 'color_temp_kelvin', 'effect', 'hs_color', 'rgb_color', 'rgbw_color', 'rgbww_color', 'xy_color',
    'supported_color_modes', 'effect_list', 'min_color_temp_kelvin', 'max_color_temp_kelvin'],
  media_player: ['media_position', 'media_position_updated_at', 'entity_picture', 'entity_picture_local', 'source_list', 'sound_mode_list']
};

/**
 * Why an entity's attribute can't be charted from history, or null when it can.
 * @param {string|undefined} entityId
 * @param {string|undefined} attribute
 * @returns {string|null}
 */
export function unrecordedAttributeProblem(entityId, attribute) {
  if (!entityId || !attribute) return null;
  const domain = String(entityId).split('.')[0];
  if (!UNRECORDED_ATTRIBUTES[domain]?.includes(attribute)) return null;
  const what = domain === 'light' ? 'a light\'s' : 'a media player\'s';
  return `Home Assistant doesn't keep ${what} ${attribute.replace(/_/g, ' ')} in its history, so there is nothing to draw. Make a template sensor of it (Settings > Devices & services > Helpers) and chart that instead: it records from the moment it is made`;
}

/**
 * A hint for an entity history series over a long window, or null. History loads
 * every recorded change in the window (grouping happens after the download), so a
 * busy sensor over days is megabytes in every browser tab that shows the chart;
 * Home Assistant's 5-minute statistics are a few hundred rows a day. Not for
 * series that need the states as they were (timelines, state bands, a wind rose),
 * attributes (no statistics), or chart types that show only the latest value.
 * @param {Record<string, any>} series - normalizeChartSources() output
 * @param {Record<string, any>} config - Chart card config (`chart_type`, `chart_variant`, `graph_span`)
 * @param {(entityId: string) => any} [getState] - an entity's state object: no hint
 *   when it has no state_class (Home Assistant keeps no statistics for it)
 * @returns {string|null}
 */
export function longHistoryHint(series, config, getState) {
  if (series?.kind !== 'history' || !series.entity || series.attribute || series.keepState || series.band) return null;
  const chartType = config?.chart_type || 'line';
  if (LATEST_VALUE_TYPES.has(chartType) || chartType === 'rangeBar') return null;
  if (chartType === 'polarBar' && config?.chart_variant === 'wind_rose') return null;
  const span = Math.abs(parseDuration(config?.graph_span ?? DEFAULT_GRAPH_SPAN) ?? 0);
  if (!(span > LONG_HISTORY_MS)) return null;
  const state = getState?.(series.entity);
  if (state && !state.attributes?.state_class) return null;
  const hours = Math.round(span / 3_600_000);
  const mb = (span / 1000 * HISTORY_ROW_BYTES) / 1e6;
  const size = mb >= 10 ? Math.round(mb) : mb.toFixed(1);
  return `Entity history loads every recorded change over the ${hours} h window${series.group_by ? ' (grouping happens after the download)' : ''}: `
    + `about ${size} MB for a sensor that changes every second, in every tab that shows the chart. `
    + 'For a long window use Entity long-term statistics with Period 5 minutes (sensors with a state class)';
}

/**
 * Explain why a series can't feed an array chart type, or null when it can.
 * @param {ChartSeries} series
 * @param {string} chartType
 * @returns {string|null}
 */
export function arrayChartProblem(series, chartType) {
  if (!ARRAY_CHART_TYPES.has(chartType)) return null;
  if (chartType === 'rangeBar') {
    // (a weather forecast is drawn entry by entry)
    if (series.kind !== 'history' && series.kind !== 'forecast') return 'A timeline draws an entity\'s states over time: use Entity history as the source, not statistics or a data source';
    return series.group_by ? 'A timeline draws each state as it was: set Group points by to (No grouping) (leave out group_by)' : null;
  }
  // from statistics the band is each period's min and max, fetched as they are: no grouping
  if (chartType === 'rangeArea' && series.kind === 'statistics') {
    return series.group_by ? 'With long-term statistics the band is each period\'s minimum and maximum: set Group points by to (No grouping) (leave out group_by)' : null;
  }
  const need = { rangeArea: 'minmax', boxPlot: 'box', candlestick: 'ohlc' }[chartType];
  const what = { rangeArea: 'Min/max band (range area)', boxPlot: 'Box plot values', candlestick: 'Open/high/low/close (candlestick)' }[chartType];
  if (!need) return 'This chart type needs values this card can\'t build yet';
  return series.group_by?.func === need
    ? null
    : `Set Grouping > Group points by to ${what} (group_by func: ${need})`;
}

/**
 * What stops a chart variant from drawing its sources, or null. A wind rose
 * needs a direction and a speed from entity history: a mean of compass
 * degrees means nothing, so no statistics, data sources or group_by.
 * @param {Array<Record<string, any>>} series - normalizeChartSources() output
 * @param {Record<string, any>} config
 * @param {(entityId: string) => any} [getState] - an entity's state object, to say a direction
 *   given as text (NNW) can't be read
 * @returns {string|null}
 */
export function chartVariantProblem(series, config, getState) {
  if ((config?.chart_type || 'line') !== 'polarBar' || config?.chart_variant !== 'wind_rose') return null;
  if (series.length < 2) return 'A wind rose needs two series: the wind direction first (in degrees), then the wind speed';
  for (const [i, s] of series.slice(0, 2).entries()) {
    const what = i === 0 ? 'direction' : 'speed';
    if (s.kind !== 'history') return `A wind rose reads the wind ${what} as it was: use Entity history as its source, not statistics or a data source`;
    if (s.group_by) return `A wind rose reads the wind ${what} as it was: set Group points by to (No grouping) (leave out group_by)`;
  }
  const direction = series[0];
  const state = direction.entity && getState ? getState(direction.entity) : null;
  const raw = direction.attribute ? state?.attributes?.[direction.attribute] : state?.state;
  if (raw !== undefined && raw !== null && !['unavailable', 'unknown', ''].includes(String(raw)) && !Number.isFinite(Number(raw))) {
    return `The wind direction is "${raw}": a wind rose needs it in degrees (0 is north). Use a sensor or attribute that gives degrees`;
  }
  return null;
}

/** The colour of the nights a place's state band shades */
const NIGHT_COLOR = 'var(--lcars-gray, var(--lcards-gray-medium, #666688))';

/**
 * The bands that shade a place of LCARdS Config: its nights (`state_bands`) or its normals
 * (`value_bands`). The place's id now, from the band's own `place` or its console key.
 * @param {any[]} bands
 * @param {(key: string) => unknown} read - a key's value in the card's console
 * @param {(id: string) => boolean} hasPlace
 * @returns {any[]} each band with `place` as the id; a place that is not in the list leaves its band out
 */
export function placeBands(bands, read, hasPlace) {
  return (Array.isArray(bands) ? bands : []).filter(readsPlace).flatMap((band) => {
    const held = band.place_key ? read(band.place_key) : null;
    const id = typeof held === 'string' && held ? held : band.place;
    return typeof id === 'string' && hasPlace(id) ? [{ ...band, place: id }] : [];
  });
}

/**
 * A place's nights as state bands with their points (sun.sun's words), for the draw.
 * @param {any[]} bands - from placeBands()
 * @param {(id: string) => Array<{t: number, v: any}>} sun
 * @returns {{ bands: any[], points: Array<Array<{t: number, v: any}>> }}
 */
export function nightBands(bands, sun) {
  return {
    bands: bands.map((band) => ({ ...band, color: band.color ?? NIGHT_COLOR, states: band.states ?? ['below_horizon'], band: true, keepState: true })),
    points: bands.map((band) => sun(band.place))
  };
}

/**
 * A chart's `state_bands` as history series the fetcher loads (text states),
 * after the plotted series. Bands draw their active runs unless `states` says
 * otherwise. None on chart types without a time x-axis.
 * @param {Object} config - Chart card config
 * @returns {Array<Object>}
 */
export function normalizeStateBands(config) {
  const bands = Array.isArray(config?.state_bands) ? config.state_bands : [];
  if (!STATE_BAND_CHART_TYPES.has(config?.chart_type || 'line')) return [];
  return bands
    .filter(band => band && typeof band === 'object' && !readsPlace(band) && typeof band.entity === 'string' && band.entity)
    .map(band => ({ ...band, kind: 'history', keepState: true, band: true, states: band.states ?? ['active'] }));
}
