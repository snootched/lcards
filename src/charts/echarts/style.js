/**
 * The chart card's `style.*` turned into ECharts option pieces shared by every
 * chart family: palette, text, legend, tooltip box, animation, markers, fills,
 * thresholds and state bands. Pure: colours are made concrete through the
 * context's `color()` (canvas can't read CSS variables), no ECharts import.
 *
 * @module charts/echarts/style
 */

import { ColorUtils } from '../../core/themes/ColorUtils.js';
import { formatValue } from '../chart-format.js';
import { BUILTIN_THEMES_PACK } from '../../core/packs/builtin-themes.js';
import { STATE_BAND_OPACITY } from '../chart-timeline.js';

/** Series colours when neither the config nor the theme gives a palette. */
export const DEFAULT_SERIES_COLORS = Object.freeze([
  'var(--lcars-orange, #FF9900)',
  'var(--lcars-blue, #9999FF)',
  'var(--lcars-yellow, #FFCC66)',
  'var(--lcars-green, #33CC99)',
  'var(--lcars-red, #CC6666)',
  'var(--lcars-lilac, #CC99CC)'
]);

/** Id of the series that carries thresholds, the zero line and state bands. */
export const MARKS_SERIES_ID = 'lcards-marks';

/** State band fill opacity when the band doesn't set one. */
export { STATE_BAND_OPACITY };

const DEFAULT_FONT = 'Antonio, Helvetica Neue, sans-serif';

/**
 * @typedef {Object} BuildContext
 * @property {string} chartType
 * @property {string} [variant] - chart_variant on a type with variants (chart-types.js CHART_TYPE_VARIANTS), its default when unset
 * @property {Record<string, any>} config - card config
 * @property {Record<string, any>} style - style with theme tokens resolved
 * @property {Array<Record<string, any>>} series - display series (name, unit, color, ...)
 * @property {Array<Array<{t: number, v: any}>|undefined>} points - per series, wall clock on a time axis
 * @property {{start: number, end: number}|null} span
 * @property {{min?: number, max?: number}} axis - x window (wall clock)
 * @property {boolean} wallClock - x values are Home Assistant wall-clock times read as UTC
 * @property {string|undefined} timeZone - zone x values are read in ('UTC' on the wall clock)
 * @property {any} hass
 * @property {(value: any, fallback?: any) => any} color - a colour made concrete
 * @property {[number, number]} size - card size in px
 * @property {boolean} reducedMotion
 * @property {Array<any>} [bands] - state bands as display series
 * @property {Array<Array<{t: number, v: any}>|undefined>} [bandPoints]
 * @property {number|null} [cursorBearing] - where the wind blows from at the cursor's time (a wind rose)
 * @property {any} [timeline] - TimelineContext (chart-timeline.js)
 */

/** @param {any} value @returns {any[]|null} */
export const asArray = (value) => (value === null || value === undefined ? null : Array.isArray(value) ? value : [value]);

/**
 * Fonts and the basic text colours.
 * @param {BuildContext} ctx
 */
export function textBasics(ctx) {
  const { style, color } = ctx;
  const fontFamily = style.typography?.font_family ?? DEFAULT_FONT;
  const fontSize = Number(style.typography?.font_size ?? 12);
  // theme.mode light: dark text by default (a chart on a light card)
  const foreground = color(style.colors?.foreground, style.theme?.mode === 'light' ? 'var(--lcars-text-dark, #000000)' : 'var(--lcars-text-light, #FFFFFF)');
  const axisColor = color(style.colors?.axis?.x ?? style.colors?.axis?.y ?? style.colors?.foreground, foreground);
  const gridColor = color(style.colors?.grid, 'var(--lcars-gray, #999999)');
  return { fontFamily, fontSize, foreground, axisColor, gridColor };
}

/**
 * The series colour palette: style.colors.series, shades of one colour for
 * theme.monochrome, or the LCARS default.
 * @param {BuildContext} ctx
 * @param {number} count - how many colours are needed
 * @returns {string[]}
 */
export function palette(ctx, count) {
  const { style, color } = ctx;
  const base = (asArray(style.colors?.series) ?? DEFAULT_SERIES_COLORS).map((c) => color(c, c));
  const mono = style.theme?.monochrome;
  if (mono?.enabled) {
    const seed = color(mono.color ?? base[0], base[0]);
    const intensity = Number(mono.shade_intensity ?? 0.65);
    const n = Math.max(1, count);
    return Array.from({ length: n }, (_, i) => {
      const step = n === 1 ? 0 : (i / (n - 1)) * intensity;
      return mono.shade_to === 'light' ? ColorUtils.lighten(seed, step) : ColorUtils.darken(seed, step);
    });
  }
  return base.length ? base : [...DEFAULT_SERIES_COLORS].map((c) => color(c, c));
}

/**
 * Per-series colour: the series' own colour (a plain string), else the palette.
 * @param {BuildContext} ctx
 * @param {string[]} colors
 * @param {number} index
 */
export function seriesColor(ctx, colors, index) {
  const own = ctx.series[index]?.color;
  // (lines that compare a place's sources: a colour for each source, whatever stands before them)
  index = ctx.series[index]?.colorIndex ?? index;
  if (typeof own === 'string' && own) return ctx.color(own, colors[index % colors.length]);
  return colors[index % colors.length];
}

/**
 * A name in the case a `text_transform` asks for. A chart draws its text on a canvas, where CSS has no say.
 * @param {string} text
 * @param {string | undefined} transform - none, uppercase, lowercase or capitalize
 * @param {string} [locale] - the language whose letters are meant
 * @returns {string}
 */
export function textCase(text, transform, locale) {
  const name = String(text ?? '');
  const to = (/** @type {string} */ s, /** @type {'toLocaleUpperCase' | 'toLocaleLowerCase'} */ how) => { try { return s[how](locale); } catch { return s[how](); } };
  if (transform === 'uppercase') return to(name, 'toLocaleUpperCase');
  if (transform === 'lowercase') return to(name, 'toLocaleLowerCase');
  if (transform === 'capitalize') return name.replace(/(^|[\s([{"'-])(\p{L})/gu, (_all, before, letter) => before + to(letter, 'toLocaleUpperCase'));
  return name;
}

/**
 * The legend (style.legend, style.colors.legend).
 * @param {BuildContext} ctx
 * @param {string[]} names - the entries, in order
 * @param {boolean} defaultShow
 */
export function legendOption(ctx, names, defaultShow) {
  const { style, color } = ctx;
  const { fontFamily, fontSize, foreground } = textBasics(ctx);
  const show = style.legend?.show ?? defaultShow;
  // (inside: over the plot's top, where it takes no room; the cartesian charts move it to the plot's own corner)
  const inside = style.legend?.position === 'inside';
  const position = inside ? 'top' : ['top', 'bottom', 'left', 'right'].includes(style.legend?.position) ? style.legend.position : 'bottom';
  const align = ['left', 'center', 'right'].includes(style.legend?.align) ? style.legend.align : 'center';
  const itemColors = asArray(style.colors?.legend?.items)?.map((c) => color(c, foreground));
  const textColor = color(style.colors?.legend?.default, foreground);
  const vertical = position === 'left' || position === 'right';
  return {
    show,
    type: 'scroll',
    orient: vertical ? 'vertical' : 'horizontal',
    ...(vertical
      ? { [position]: 4, top: 'middle' }
      : { [position]: 4, left: align }),
    // (style.legend.show_icon: false leaves the names alone, each in its own colour: a pane's title)
    ...(style.legend?.show_icon === false ? { icon: 'none', itemWidth: 0, itemHeight: 10, itemGap: 14 } : { icon: 'roundRect', itemWidth: 14, itemHeight: 10 }),
    textStyle: { color: textColor, fontFamily, fontSize: Number(style.legend?.font_size ?? fontSize + 2) },
    // (style.legend.text_transform: the names as drawn; a series keeps its own name, which the tooltip and the legend's taps go by)
    ...(['uppercase', 'lowercase', 'capitalize'].includes(style.legend?.text_transform)
      ? { formatter: (/** @type {string} */ name) => textCase(name, style.legend.text_transform, ctx.hass?.locale?.language) }
      : {}),
    pageTextStyle: { color: textColor },
    pageIconColor: textColor,
    data: names.map((name, i) => (itemColors?.length
      ? { name, textStyle: { color: itemColors[i % itemColors.length] } }
      : name))
  };
}

/** Room the legend takes at the grid's edge, px. */
export function legendRoom(ctx, legend) {
  if (!legend.show) return {};
  const position = ctx.style.legend?.position ?? 'bottom';
  const fontSize = legend.textStyle.fontSize;
  if (position === 'left' || position === 'right' || position === 'inside') return {};
  // (names with no mark at the top are a title: one line close over the plot, whose own top margin is 12 px)
  if (position === 'top' && ctx.style.legend?.show_icon === false) return { top: Math.max(0, fontSize - 3) };
  return { [position]: fontSize + 16 };
}

/**
 * The tooltip box (style.display.tooltip); content comes from each family.
 * @param {BuildContext} ctx
 */
export function tooltipBox(ctx) {
  const { style } = ctx;
  const { fontFamily, fontSize, foreground } = textBasics(ctx);
  const light = (style.display?.tooltip?.theme ?? style.theme?.mode) === 'light';
  return {
    show: style.display?.tooltip?.show ?? true,
    confine: true,
    backgroundColor: light ? 'rgba(255, 255, 255, 0.95)' : 'rgba(0, 0, 0, 0.85)',
    borderColor: light ? 'rgba(0, 0, 0, 0.2)' : 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1,
    padding: [4, 8],
    className: 'lcards-chart-tooltip',
    textStyle: { color: light ? '#000000' : foreground, fontFamily, fontSize }
  };
}

/** Animation presets in ECharts terms, from the theme pack (old ApexCharts-shaped presets read too). */
function animationPreset(name) {
  const preset = /** @type {any} */ (BUILTIN_THEMES_PACK).chartAnimationPresets?.[name];
  if (!preset) return null;
  if (preset.speed !== undefined || preset.animateGradually) {
    return {
      enabled: preset.enabled !== false,
      duration: preset.speed ?? 800,
      easing: 'cubicInOut',
      stagger: preset.animateGradually?.enabled ? (preset.animateGradually.delay ?? 150) : 0,
      update_duration: preset.dynamicAnimation?.enabled === false ? 0 : (preset.dynamicAnimation?.speed ?? 350)
    };
  }
  return preset;
}

/**
 * Animation options (style.animation.preset; off under prefers-reduced-motion).
 * The stagger is per series: each family applies `seriesDelay(i)`.
 * @param {BuildContext} ctx
 */
export function animationOption(ctx) {
  const preset = (ctx.style.animation?.preset && animationPreset(ctx.style.animation.preset))
    ?? { enabled: true, duration: 800, easing: 'cubicInOut', stagger: 150, update_duration: 350 };
  const enabled = !ctx.reducedMotion && preset.enabled !== false && ctx.style.animation?.preset !== 'none';
  return {
    option: {
      animation: enabled,
      animationDuration: preset.duration ?? 800,
      animationEasing: preset.easing ?? 'cubicInOut',
      animationDurationUpdate: preset.update_duration ?? 350,
      animationEasingUpdate: 'cubicOut'
    },
    seriesDelay: (/** @type {number} */ index) => (enabled ? index * (preset.stagger ?? 0) : 0)
  };
}

/** Marker shapes ECharts has no name for. */
const SYMBOL_PATHS = {
  star: 'path://M50,0 61,35 98,35 68,57 79,91 50,70 21,91 32,57 2,35 39,35Z',
  cross: 'path://M20,0 50,30 80,0 100,20 70,50 100,80 80,100 50,70 20,100 0,80 30,50 0,20Z',
  plus: 'path://M35,0H65V35H100V65H65V100H35V65H0V35H35Z',
  line: 'path://M0,40H100V60H0Z'
};

/**
 * ECharts symbol for style.markers.shape.
 * @param {string|undefined} shape
 */
export function markerSymbol(shape) {
  switch (shape) {
    case 'square':
    case 'rect': return 'rect';
    case 'diamond':
    case 'rhombus': return 'diamond';
    case 'triangle': return 'triangle';
    case 'star':
    case 'cross':
    case 'plus':
    case 'line': return SYMBOL_PATHS[shape];
    default: return 'circle';
  }
}

/**
 * An area or bar fill (style.fill): a solid colour, a gradient object, an
 * image pattern or a decal. Gradients run from the line down to the axis by default.
 * @param {BuildContext} ctx
 * @param {string} baseColor - concrete
 * @param {number} opacity
 * @returns {{color: any, opacity: number, decal?: any}}
 */
export function fillStyle(ctx, baseColor, opacity) {
  const fill = ctx.style.fill ?? {};
  if (fill.type === 'gradient') {
    const g = fill.gradient ?? {};
    const from = Number(g.opacity_from ?? opacity);
    const to = Number(g.opacity_to ?? (g.opacity_from !== undefined ? 0.1 : opacity * 0.15));
    const intensity = Number(g.shade_intensity ?? 0.5);
    const endColor = g.shade === 'light' ? ColorUtils.lighten(baseColor, intensity * 0.6)
      : g.shade === 'dark' ? ColorUtils.darken(baseColor, intensity * 0.6)
        : baseColor;
    const direction = /** @type {Record<string, number[]>} */ ({
      vertical: [0, 0, 0, 1],
      horizontal: [0, 0, 1, 0],
      diagonal1: [0, 0, 1, 1],
      diagonal2: [0, 1, 1, 0]
    })[g.type] ?? [0, 0, 0, 1];
    return {
      color: {
        type: 'linear',
        x: direction[0], y: direction[1], x2: direction[2], y2: direction[3],
        colorStops: [
          { offset: 0, color: ColorUtils.alpha(baseColor, from) },
          { offset: 1, color: ColorUtils.alpha(endColor, to) }
        ]
      },
      opacity: 1
    };
  }
  if (fill.type === 'image' && typeof fill.image === 'string' && fill.image) {
    return { color: { image: fill.image, repeat: 'repeat' }, opacity };
  }
  if (fill.type === 'pattern') {
    return { color: baseColor, opacity, decal: { symbol: 'rect', dashArrayX: [1, 0], dashArrayY: [2, 5], rotation: Math.PI / 4, color: 'rgba(0, 0, 0, 0.35)' } };
  }
  return { color: baseColor, opacity };
}

/**
 * Dash pattern for style.stroke.dash_array / a series' stroke_dash.
 * @param {number|number[]|undefined} dash
 */
export function lineType(dash) {
  if (Array.isArray(dash)) return dash.length ? dash.map(Number) : 'solid';
  const n = Number(dash ?? 0);
  return n > 0 ? [n, n] : 'solid';
}

/**
 * Threshold and zero lines (style.thresholds, style.zero_line) as markLine data.
 * @param {BuildContext} ctx
 */
export function thresholdLines(ctx) {
  const { style, color } = ctx;
  const { fontFamily, fontSize } = textBasics(ctx);
  const labelText = color('var(--lcars-text-dark, #000000)', '#000000');
  const font = { fontFamily, fontSize: Math.max(8, fontSize - 2) };
  const lines = [];
  if (style.zero_line) {
    const c = color(style.zero_line_color, 'var(--lcars-gray, var(--lcards-gray-medium, #666688))');
    lines.push({
      yAxis: 0,
      lineStyle: { color: c, type: [2, 2], opacity: 0.5, width: 1 },
      label: { show: true, formatter: 'Zero', position: 'insideEndTop', color: labelText, backgroundColor: c, padding: [1, 4], borderRadius: 2, ...font }
    });
  }
  for (const threshold of Array.isArray(style.thresholds) ? style.thresholds : []) {
    if (typeof threshold?.value !== 'number') continue;
    const c = color(threshold.color, 'var(--lcars-red, var(--lcards-orange-dark, #dd4444))');
    lines.push({
      yAxis: threshold.value,
      lineStyle: { color: c, type: threshold.dash ? [4, 4] : 'solid', opacity: threshold.opacity ?? 0.7, width: threshold.width ?? 2 },
      label: threshold.label
        ? { show: true, formatter: String(threshold.label).replace(/[{}]/g, ''), position: 'insideEndTop', color: labelText, backgroundColor: c, padding: [1, 4], borderRadius: 2, ...font }
        : { show: false }
    });
  }
  return lines;
}

/**
 * State bands as markArea data: one shaded x range per run, optional label.
 * @param {BuildContext} ctx
 * @param {Array<{start: number, end: number, color: string, label?: string, opacity?: number}>} runs
 */
export function bandAreas(ctx, runs) {
  const { fontFamily, fontSize } = textBasics(ctx);
  const labelText = ctx.color('var(--lcars-text-dark, #000000)', '#000000');
  const labelSize = Math.max(8, fontSize - 2);
  // each band's width on screen: a label shows only on a band it fits (a label width would
  // stretch its background across the band)
  // (the 2026-12-06 upgrade test: short heating runs wrote "heati he heat" over each other)
  const from = Number(ctx.axis?.min ?? ctx.span?.start);
  const to = Number(ctx.axis?.max ?? ctx.span?.end);
  const plotWidth = Math.max(40, Number(ctx.size?.[0] ?? 0) - 70);
  const pxPerMs = Number.isFinite(from) && Number.isFinite(to) && to > from ? plotWidth / (to - from) : null;
  return runs.map((run) => {
    const text = run.label ? run.label.replace(/[{}]/g, '') : '';
    const width = pxPerMs === null ? Infinity : (Math.min(run.end, to) - Math.max(run.start, from)) * pxPerMs;
    const fits = text && width >= text.length * labelSize * 0.55 + 10;
    return [
      {
        xAxis: run.start,
        itemStyle: { color: run.color, opacity: run.opacity ?? STATE_BAND_OPACITY },
        label: fits
          ? { show: true, formatter: text, position: 'insideTopLeft', color: labelText, backgroundColor: run.color, padding: [1, 4], borderRadius: 2, fontFamily, fontSize: labelSize }
          : { show: false }
      },
      { xAxis: run.end }
    ];
  });
}

/**
 * Value bands as markArea data: one shaded y range each, with its label and range at the right.
 * @param {BuildContext} ctx
 * @param {Array<{min: number, max: number, label?: string, color?: string, opacity?: number, unit?: string}>} bands
 */
export function valueBandAreas(ctx, bands) {
  const { fontFamily, fontSize, axisColor } = textBasics(ctx);
  const number = (/** @type {number} */ v) => formatValue(ctx.hass, Math.round(v * 10) / 10);
  return bands.map((band) => [
    {
      yAxis: band.min,
      itemStyle: { color: ctx.color(band.color, 'var(--lcars-gray, var(--lcards-gray-medium, #666688))'), opacity: band.opacity ?? 0.2 },
      label: band.label
        ? { show: true, formatter: `${band.label} ${number(band.min)} TO ${number(band.max)}`.replace(/[{}]/g, ''), position: 'insideRight', color: axisColor, fontFamily, fontSize: Math.max(8, fontSize - 3) }
        : { show: false }
    },
    { yAxis: band.max }
  ]);
}

/**
 * The series that carries thresholds and bands: no data, no legend entry, no tooltip.
 * @param {BuildContext} ctx
 * @param {{lines?: any[], areas?: any[], yAxisIndex?: number}} marks
 */
export function marksSeries(ctx, { lines = [], areas = [], yAxisIndex = 0 }) {
  return {
    id: MARKS_SERIES_ID,
    name: MARKS_SERIES_ID,
    type: 'line',
    data: [],
    yAxisIndex,
    silent: true,
    tooltip: { show: false },
    legendHoverLink: false,
    markLine: { silent: true, symbol: ['none', 'none'], animation: false, data: lines },
    markArea: { silent: true, animation: false, data: areas }
  };
}

/**
 * Each series' latest finite value (0 without one): what pie, gauge, radar and
 * treemap charts show.
 * @param {Array<Array<{t: number, v: any}>|undefined>} points
 * @param {number} count
 * @returns {number[]}
 */
export function latestValues(points, count) {
  return Array.from({ length: count }, (_, index) => {
    const list = points[index] ?? [];
    for (let i = list.length - 1; i >= 0; i--) {
      if (typeof list[i].v === 'number' && Number.isFinite(list[i].v)) return list[i].v;
    }
    return 0;
  });
}

/**
 * Room (px) the legend leaves for a centred chart: the plot box inside the card.
 * @param {BuildContext} ctx
 * @param {{show: boolean, textStyle: {fontSize: number}}} legend
 * @returns {{x: number, y: number, width: number, height: number}}
 */
export function plotBox(ctx, legend) {
  const [width, height] = ctx.size ?? [400, 200];
  const position = ctx.style.legend?.position ?? 'bottom';
  const band = legend.show ? legend.textStyle.fontSize + 20 : 0;
  const side = legend.show && (position === 'left' || position === 'right') ? Math.min(160, width * 0.3) : 0;
  return {
    x: position === 'left' ? side : 0,
    y: position === 'top' ? band : 0,
    width: Math.max(1, width - side),
    height: Math.max(1, height - (position === 'top' || position === 'bottom' ? band : 0))
  };
}

/**
 * A series colour map by value (`above:N`, `at_least:N`, `below:N`, `at_most:N`,
 * `between:N:M`, `between_exclusive:N:M`, `default`: the card's state-colour
 * words) as ECharts visualMap pieces. Narrow ranges come first, so they win over
 * a wide `above` or `below`. Null when the map has no value keys.
 * @param {BuildContext} ctx
 * @param {any} map
 * @returns {{pieces: Array<Record<string, any>>, fallback: string|undefined}|null}
 */
export function valuePieces(ctx, map) {
  if (!map || typeof map !== 'object' || Array.isArray(map)) return null;
  const ranges = [];
  const wide = [];
  for (const [key, value] of Object.entries(map)) {
    const [word, a, b] = key.split(':');
    const n = Number(a);
    const m = Number(b);
    const color = ctx.color(value, value);
    if (word === 'between' && Number.isFinite(n) && Number.isFinite(m)) ranges.push({ gte: Math.min(n, m), lte: Math.max(n, m), color });
    else if (word === 'between_exclusive' && Number.isFinite(n) && Number.isFinite(m)) ranges.push({ gt: Math.min(n, m), lt: Math.max(n, m), color });
    else if (word === 'above' && Number.isFinite(n)) wide.push({ gt: n, color });
    else if (word === 'at_least' && Number.isFinite(n)) wide.push({ gte: n, color });
    else if (word === 'below' && Number.isFinite(n)) wide.push({ lt: n, color });
    else if (word === 'at_most' && Number.isFinite(n)) wide.push({ lte: n, color });
  }
  if (!ranges.length && !wide.length) return null;
  // an open-ended band gets a far end: with only open bands (below:10 alone) ECharts' line
  // gradient has no colour stops and fails ("Cannot read properties of undefined (reading 'coord')")
  const FAR = 1e15;
  const bounded = wide.map((p) => ('lt' in p || 'lte' in p ? { gte: -FAR, ...p } : { lte: FAR, ...p }));
  return { pieces: [...ranges, ...bounded], fallback: map.default !== undefined ? ctx.color(map.default, map.default) : undefined };
}

/**
 * One number per series for charts that show amounts, not history (sankey,
 * sunburst, gauge, barRace): the latest value, or with long-term statistics
 * the total over the window (energy per day adds up to the window's energy).
 * @param {BuildContext} ctx
 * @returns {number[]}
 */
export function seriesAmounts(ctx) {
  const latest = latestValues(ctx.points, ctx.series.length);
  return ctx.series.map((s, i) => {
    if (s.kind !== 'statistics') return latest[i];
    const values = (ctx.points[i] ?? []).map((p) => p.v).filter((v) => typeof v === 'number' && Number.isFinite(v));
    return values.reduce((sum, v) => sum + v, 0);
  });
}

/**
 * Aggregate numbers (a series' group_by.func words that make sense for one number).
 * @param {number[]} values
 * @param {string|undefined} func
 */
export function aggregate(values, func) {
  if (!values.length) return null;
  switch (func) {
    case 'sum': return values.reduce((a, b) => a + b, 0);
    case 'min': return Math.min(...values);
    case 'max': return Math.max(...values);
    case 'last': return values[values.length - 1];
    case 'first': return values[0];
    default: return values.reduce((a, b) => a + b, 0) / values.length;
  }
}
