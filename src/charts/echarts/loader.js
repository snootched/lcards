/**
 * Loads Apache ECharts on first use, in pieces: the base chunk (core, line, bar,
 * scatter, custom, canvas) for every chart, plus the series module a chart type
 * needs and the SVG renderer when asked for. Pages without a chart download none
 * of it; a line chart never downloads the gauge or treemap code.
 *
 * Adding an ECharts series type: a module in ./modules, an entry here, a family
 * builder (../chart-options-builder.js).
 *
 * @module charts/echarts/loader
 */
import { loadChunk } from '../../utils/update-notice.js';

/** @type {Promise<any>|null} */
let basePromise = null;

/**
 * Series modules beyond the base, by chart type, or `<type>:<variant>` for a
 * variant that draws with other modules (looked up first: a chord loads the
 * chord module and not the sankey's).
 */
const TYPE_MODULES = /** @type {Record<string, () => Promise<unknown>>} */ ({
  pie: () => import('./modules/pie.js'),
  donut: () => import('./modules/pie.js'),
  polarArea: () => import('./modules/pie.js'),
  // the gauge's legend rides on an empty pie (families/gauge.js)
  radialBar: () => Promise.all([import('./modules/gauge.js'), import('./modules/pie.js')]),
  radar: () => import('./modules/radar.js'),
  treemap: () => import('./modules/treemap.js'),
  calendar: () => import('./modules/calendar.js'),
  sankey: () => import('./modules/sankey.js'),
  sunburst: () => import('./modules/sunburst.js'),
  themeRiver: () => import('./modules/themeRiver.js'),
  polarBar: () => import('./modules/polarBar.js'),
  'sankey:chord': () => import('./modules/chord.js'),
  gauge: () => Promise.all([import('./modules/gauge.js'), import('./modules/pie.js')]),
  bar3D: () => import('./modules/bar3D.js'),
  surface: () => import('./modules/surface.js'),
  scatter3D: () => import('./modules/scatter3D.js'),
  candlestick: () => import('./modules/candlestick.js'),
  boxPlot: () => import('./modules/boxplot.js')
});

/**
 * Retry on the next call when a chunk fails to load (offline, new build); a chunk
 * that is gone (LCARdS updated under the page) also asks for a refresh.
 * @template T
 * @param {Promise<T>} promise
 * @param {() => void} reset
 * @returns {Promise<T>}
 */
function uncachedOnFailure(promise, reset) {
  return loadChunk(() => promise).catch((/** @type {any} */ error) => {
    reset();
    throw error;
  });
}

/** @type {Map<string, Promise<unknown>>} */
const modulePromises = new Map();

/** @param {string} key @param {() => Promise<unknown>} load */
function loadModule(key, load) {
  const cached = modulePromises.get(key);
  if (cached) return cached;
  const promise = uncachedOnFailure(load(), () => { modulePromises.delete(key); });
  modulePromises.set(key, promise);
  return promise;
}

/**
 * The module key a chart type (and variant) loads, or undefined for the base alone.
 * @param {string} [chartType]
 * @param {string} [variant]
 * @returns {string|undefined}
 */
export function chartModuleKey(chartType, variant) {
  if (!chartType) return undefined;
  if (variant && TYPE_MODULES[`${chartType}:${variant}`]) return `${chartType}:${variant}`;
  if (!TYPE_MODULES[chartType]) return undefined;
  return chartType === 'donut' || chartType === 'polarArea' ? 'pie' : chartType;
}

/**
 * The ECharts namespace (echarts/core) with everything a chart type needs registered.
 * @param {string} [chartType]
 * @param {{ renderer?: 'canvas'|'svg', variant?: string }} [options] - variant: the config's chart_variant
 * @returns {Promise<any>}
 */
export async function loadECharts(chartType, { renderer = 'canvas', variant } = {}) {
  basePromise ??= uncachedOnFailure(import('./modules/base.js').then((m) => m.echarts), () => { basePromise = null; });
  const echarts = await basePromise;
  const extra = [];
  const key = chartModuleKey(chartType, variant);
  if (key) extra.push(loadModule(key, TYPE_MODULES[key]));
  if (renderer === 'svg') extra.push(loadModule('svg', () => import('./modules/svg.js')));
  await Promise.all(extra);
  return echarts;
}
