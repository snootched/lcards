/**
 * Needle gauge (chart_type: gauge): a dial with ticks and a needle per source,
 * the value large in the middle. The dial's track is banded in the colours of a
 * source's colour by value (`above:N`, `between:N:M`, ...), else one colour.
 * Range from style.gauge.min to style.gauge.max (0 to 100), arc from
 * style.gauge.start_angle to style.gauge.end_angle (-135 to 135). Pure.
 *
 * @module charts/echarts/families/dial
 */

import { textBasics, palette, seriesColor, tooltipBox, animationOption, seriesAmounts, valuePieces, legendOption, plotBox } from '../style.js';
import { tooltipRow } from '../tooltip.js';
import { formatValue } from '../../chart-format.js';
import { ColorUtils } from '../../../core/themes/ColorUtils.js';
import { arcExtent } from './gauge.js';

/**
 * The dial's colour bands as ECharts axisLine stops ([fraction, colour], ascending).
 * @param {{pieces: Array<Record<string, any>>, fallback: string|undefined}|null} pieces
 * @param {number} min
 * @param {number} max
 * @param {string} base - colour where no band applies
 * @returns {Array<[number, string]>}
 */
export function dialBands(pieces, min, max, base) {
  if (!pieces) return [[1, base]];
  const span = max - min || 1;
  const colorAt = (/** @type {number} */ v) => {
    const hit = pieces.pieces.find((p) => (p.gt === undefined || v > p.gt) && (p.gte === undefined || v >= p.gte)
      && (p.lt === undefined || v < p.lt) && (p.lte === undefined || v <= p.lte));
    return hit?.color ?? pieces.fallback ?? base;
  };
  // every band edge inside the range, then the colour just below each edge
  const edges = [...new Set(pieces.pieces.flatMap((p) => [p.gt, p.gte, p.lt, p.lte]).filter((v) => typeof v === 'number' && v > min && v < max))].sort((a, b) => a - b);
  const stops = [...edges, max];
  /** @type {Array<[number, string]>} */
  const out = [];
  let from = min;
  for (const edge of stops) {
    out.push([(edge - min) / span, colorAt((from + edge) / 2)]);
    from = edge;
  }
  return out;
}

/**
 * @param {import('../style.js').BuildContext} ctx
 * @returns {Record<string, any>}
 */
export function buildDial(ctx) {
  const { style, series, hass, color } = ctx;
  const text = textBasics(ctx);
  const anim = animationOption(ctx);
  const colors = palette(ctx, series.length);
  const values = seriesAmounts(ctx);
  const min = Number(style.gauge?.min ?? 0);
  const max = Number(style.gauge?.max ?? 100);
  const start = Number(style.gauge?.start_angle ?? -135);
  const end = Number(style.gauge?.end_angle ?? 135);
  const single = series.length === 1;
  const legend = { ...legendOption(ctx, series.map((s) => s.name), !single), selectedMode: false };
  const box = plotBox(ctx, legend);
  const extent = arcExtent(start, end);
  const below = Math.max(extent.maxY, 0.35);
  const radius = Math.max(20, Math.min((box.width - 16) / (extent.maxX - extent.minX), (box.height - 16) / (below - extent.minY)));
  const cx = box.x + box.width / 2 - ((extent.maxX + extent.minX) / 2) * radius;
  const cy = box.y + 8 + (-extent.minY) * radius;
  const first = valuePieces(ctx, series[0]?.color);
  const track = dialBands(first, min, max, ColorUtils.alpha(text.gridColor, 0.5));
  const decimals = style.yaxis?.decimals ?? null;
  const format = (/** @type {number} */ v, /** @type {number} */ i) => formatValue(hass, v, { decimals: series[i]?.float_precision ?? decimals ?? 1, unit: series[i]?.unit });
  const width = Math.max(6, radius * 0.08);

  return {
    ...anim.option,
    backgroundColor: color(style.colors?.background, 'transparent'),
    textStyle: { fontFamily: text.fontFamily, fontSize: text.fontSize, color: text.foreground },
    legend,
    tooltip: { ...tooltipBox(ctx), trigger: 'item', formatter: (/** @type {any} */ p) => tooltipRow(p.marker, p.name, format(p.value, p.dataIndex)) },
    series: [{
      id: 's0',
      name: 'lcards-dial',
      type: 'gauge',
      center: [cx, cy],
      radius,
      startAngle: 90 - start,
      endAngle: 90 - end,
      min,
      max,
      splitNumber: 5,
      axisLine: { lineStyle: { width, color: track } },
      axisTick: { distance: -width, length: width * 0.6, lineStyle: { color: text.axisColor, width: 1 } },
      splitLine: { distance: -width, length: width * 1.4, lineStyle: { color: text.axisColor, width: 2 } },
      axisLabel: { distance: width + 6, color: text.axisColor, fontFamily: text.fontFamily, fontSize: Math.max(9, text.fontSize - 1), formatter: (/** @type {number} */ v) => formatValue(hass, v, { decimals: 0 }) },
      pointer: { length: '72%', width: Math.max(3, radius * 0.04), itemStyle: { color: 'auto' } },
      anchor: { show: true, size: Math.max(8, radius * 0.1), itemStyle: { color: text.axisColor } },
      title: { show: single, offsetCenter: [0, '35%'], color: text.axisColor, fontFamily: text.fontFamily, fontSize: text.fontSize },
      detail: {
        show: single,
        offsetCenter: [0, '62%'],
        valueAnimation: anim.option.animation,
        color: color('var(--lcars-orange, #FF9900)'),
        fontFamily: text.fontFamily,
        fontSize: Math.round(text.fontSize * 2),
        formatter: (/** @type {number} */ v) => format(v, 0)
      },
      data: series.map((s, i) => ({
        name: s.name,
        value: Math.max(min, Math.min(max, values[i])),
        // a colour by value: the needle takes the band it points at ('auto')
        ...(!(s.color && typeof s.color === 'object') && { itemStyle: { color: seriesColor(ctx, colors, i) } })
      }))
    }, {
      // a gauge gives the legend nothing to list: a pie of no size carries the names
      id: 'lcards-gauge-legend', name: 'lcards-gauge-legend', type: 'pie', radius: [0, 0], silent: true,
      label: { show: false }, labelLine: { show: false }, tooltip: { show: false },
      data: series.map((s, i) => ({ name: s.name, value: 1, itemStyle: { color: seriesColor(ctx, colors, i) } }))
    }]
  };
}
