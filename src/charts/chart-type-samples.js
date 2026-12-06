/**
 * A sample chart for each chart type: what the Chart Studio's type tiles show
 * (src/assets/images/chart-types/<type>.webp, rendered by scripts/chart-type-pictures.mjs
 * on the browser harness's sample history). Pictures at tile size: no legend,
 * axis labels, data labels or toolbar, which can't be read that small.
 * tests/editor/chart-type-pictures.test.js fails when a type has no sample or picture.
 *
 * @module charts/chart-type-samples
 */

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
 * The full card config for a chart type's picture.
 * @param {string} type
 * @returns {Record<string, any>}
 */
export function chartTypeSampleConfig(type) {
  const sample = CHART_TYPE_SAMPLES[type] ?? {};
  return {
    type: 'custom:lcards-chart',
    chart_type: type,
    ...sample,
    style: { ...SAMPLE_STYLE, ...(sample.style ?? {}) }
  };
}
