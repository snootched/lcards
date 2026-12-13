/**
 * A sample chart for each chart type: what the Chart Studio's type tiles show
 * (src/assets/images/chart-types/<type>.webp, rendered by scripts/chart-type-pictures.mjs
 * on the browser harness's sample history). Pictures at tile size: no legend,
 * axis labels, data labels or toolbar, which can't be read that small.
 * tests/editor/chart-type-pictures.test.js fails when a type has no sample or picture.
 *
 * @module charts/chart-type-samples
 */

import { VALID_CHART_TYPES, CHART_TYPE_VARIANTS } from './chart-types.js';

const temperatures = [
  { entity: 'sensor.demo_temperature', name: 'Inside' },
  { entity: 'sensor.demo_outdoor_temperature', name: 'Outside' }
];
const three = [
  { entity: 'sensor.demo_temperature', name: 'Inside' },
  { entity: 'sensor.demo_humidity', name: 'Humidity' },
  { entity: 'sensor.demo_outdoor_temperature', name: 'Outside' }
];
// four of the same kind (the harness gives each battery its own level): shares that read
const batteries = ['Phone', 'Tablet', 'Watch', 'Remote'].map((name) => ({ entity: `sensor.demo_battery_${name.toLowerCase()}`, name }));
const grouped = (/** @type {string} */ func, duration = '1h') => [{ entity: 'sensor.demo_temperature', name: 'Inside', group_by: { func, duration } }];

/** The keys every picture shares: nothing to read at tile size. */
export const SAMPLE_STYLE = {
  legend: { show: false },
  data_labels: { show: false },
  xaxis: { labels: { show: false } },
  yaxis: { labels: { show: false } },
  display: { toolbar: false }
};

/**
 * Per chart type: the config (without type and chart_type) the picture is drawn from.
 * @type {Record<string, Record<string, any>>}
 */
export const CHART_TYPE_SAMPLES = {
  line: { graph_span: '24h', sources: temperatures, style: { stroke: { width: 3 } } },
  area: { graph_span: '24h', sources: temperatures },
  bar: { graph_span: '6h', sources: grouped('avg') },
  column: { graph_span: '24h', sources: temperatures.map((s) => ({ ...s, group_by: { func: 'avg', duration: '3h' } })) },
  scatter: { graph_span: '12h', sources: temperatures },
  heatmap: { graph_span: '12h', sources: [...three.map((s) => ({ ...s, group_by: { duration: '30min' } }))] },
  pie: { sources: batteries },
  donut: { sources: batteries },
  radar: { sources: batteries },
  polarArea: { sources: batteries },
  radialBar: { sources: batteries, style: { gauge: { start_angle: -135, end_angle: 135 } } },
  treemap: { sources: batteries },
  rangeBar: {
    graph_span: '12h',
    sources: [
      { entity: 'climate.demo_hall', name: 'Hall' },
      { entity: 'media_player.demo_tv', name: 'TV' },
      { entity: 'cover.demo_blinds', name: 'Blinds' }
    ]
  },
  rangeArea: { graph_span: '24h', sources: grouped('minmax') },
  candlestick: { graph_span: '24h', sources: grouped('ohlc', '2h') },
  boxPlot: { graph_span: '24h', sources: grouped('box', '2h') },
  calendar: { graph_span: '60d', sources: [{ entity: 'sensor.demo_power', name: 'Power', statistics: { type: 'mean', period: 'day' } }] },
  sankey: {
    sources: [
      { entity: 'sensor.demo_power', name: 'Grid', feeds: 'Total' },
      { entity: 'sensor.demo_battery', name: 'Solar', feeds: 'Total' },
      { entity: 'sensor.demo_humidity', name: 'Kitchen', part_of: 'House' },
      { entity: 'sensor.demo_temperature', name: 'Office', part_of: 'House' },
      { entity: 'sensor.demo_outdoor_temperature', name: 'Garage' }
    ]
  },
  gauge: { sources: [{ entity: 'sensor.demo_humidity', name: 'Humidity', color: { 'below:40': 'var(--lcards-blue)', 'above:70': 'var(--lcars-red)', default: 'var(--lcards-orange)' } }] },
  barRace: { sources: batteries },
  polarBar: { graph_span: '7d', sources: [{ entity: 'sensor.demo_temperature', name: 'Inside' }] },
  sunburst: {
    sources: [
      { entity: 'sensor.demo_power', name: 'Kitchen', path: ['Ground', 'Kitchen'] },
      { entity: 'sensor.demo_humidity', name: 'Living', path: ['Ground', 'Living'] },
      { entity: 'sensor.demo_battery', name: 'Office', path: ['Upstairs', 'Office'] },
      { entity: 'sensor.demo_temperature', name: 'Bedroom', path: ['Upstairs', 'Bedroom'] }
    ]
  },
  themeRiver: { graph_span: '12h', sources: three.map((s) => ({ ...s, group_by: { duration: '30min' } })) },
  bar3D: { graph_span: '7d', sources: [{ entity: 'sensor.demo_temperature', name: 'Inside' }] },
  surface: { graph_span: '7d', sources: [{ entity: 'sensor.demo_temperature', name: 'Inside' }] },
  scatter3D: { graph_span: '12h', sources: three }
};

/**
 * Samples of the variants other than a type's default (CHART_TYPE_VARIANTS):
 * what they change on the type's sample. Each has its own picture,
 * `<type>--<variant>.webp`; the default variant keeps `<type>.webp`.
 * @type {Record<string, Record<string, Record<string, any>>>}
 */
export const CHART_VARIANT_SAMPLES = {
  polarBar: {
    wind_rose: {
      graph_span: '7d',
      sources: [
        { entity: 'sensor.demo_wind_direction', name: 'Direction' },
        { entity: 'sensor.demo_wind_speed', name: 'Speed' }
      ],
      style: { wind_rose: { directions: 16, speeds: [5, 10, 15, 20] } }
    }
  },
  sankey: { chord: {} }
};

/**
 * The full card config for a chart type's picture (a variant's, when given and
 * not the type's default).
 * @param {string} type
 * @param {string} [variant]
 * @returns {Record<string, any>}
 */
export function chartTypeSampleConfig(type, variant) {
  const base = CHART_TYPE_SAMPLES[type] ?? {};
  const own = variant ? CHART_VARIANT_SAMPLES[type]?.[variant] : undefined;
  const sample = own ? { ...base, ...own } : base;
  return {
    type: 'custom:lcards-chart',
    chart_type: type,
    ...(own && { chart_variant: variant }),
    ...sample,
    style: { ...SAMPLE_STYLE, ...(base.style ?? {}), ...(own?.style ?? {}) }
  };
}

/**
 * The picture file of a chart type or one of its variants (no folder).
 * @param {string} type
 * @param {string} [variant] - left out, or the default: the type's own picture
 */
export function chartPictureName(type, variant) {
  return variant && variant !== CHART_TYPE_VARIANTS[type]?.[0] ? `${type}--${variant}.webp` : `${type}.webp`;
}

/**
 * Every picture the studio shows: each type, and each variant of a type that has them.
 * @returns {Array<{type: string, variant?: string, file: string}>}
 */
export function chartPictures() {
  return VALID_CHART_TYPES.flatMap((type) => (CHART_TYPE_VARIANTS[type] ?? [undefined])
    .map((variant) => ({ type, ...(variant !== undefined && { variant }), file: chartPictureName(type, variant) })));
}
