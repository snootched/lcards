/**
 * Pie, donut and polar area charts: each source's latest value as a slice.
 * Polar area slices share the angle and differ in radius (a rose). Pure.
 *
 * @module charts/echarts/families/pie
 */

import {
  textBasics, palette, seriesColor, legendOption, tooltipBox, animationOption,
  fillStyle, asArray, latestValues, plotBox
} from '../style.js';
import { tooltipRow } from '../tooltip.js';
import { formatValue } from '../../chart-format.js';

/**
 * @param {import('../style.js').BuildContext} ctx
 * @returns {Record<string, any>}
 */
export function buildPie(ctx) {
  const { chartType, style, series, points, hass, color } = ctx;
  const text = textBasics(ctx);
  const colors = palette(ctx, series.length);
  const anim = animationOption(ctx);
  const values = latestValues(points, series.length);
  const polar = chartType === 'polarArea';
  const legend = legendOption(ctx, series.map((s) => s.name), true);
  const box = plotBox(ctx, legend);
  const radius = Math.max(10, Math.min(box.width, box.height) / 2 - 8);
  const strokeColors = asArray(style.colors?.stroke)?.map((c) => color(c, c));
  const stroke = strokeColors?.[0] ?? color(style.colors?.background && style.colors.background !== 'transparent' ? style.colors.background : undefined, color('theme:colors.chart.background', '#000000'));
  const opacity = Number(style.fill?.opacity ?? (polar ? 0.8 : 0.7));
  const labelColors = asArray(style.colors?.data_labels)?.map((c) => color(c, c)) ?? [text.foreground];
  const decimals = style.yaxis?.decimals ?? null;
  const value = (/** @type {number} */ index, /** @type {number} */ v) => formatValue(hass, v, { decimals: series[index]?.float_precision ?? decimals, unit: series[index]?.unit });

  return {
    ...anim.option,
    backgroundColor: color(style.colors?.background, 'transparent'),
    textStyle: { fontFamily: text.fontFamily, fontSize: text.fontSize, color: text.foreground },
    legend,
    tooltip: {
      ...tooltipBox(ctx),
      trigger: 'item',
      formatter: (/** @type {any} */ p) => tooltipRow(p.marker, p.name, `${value(p.dataIndex, p.value)} (${Math.round(p.percent ?? 0)}%)`)
    },
    series: [{
      id: 's0',
      name: 'lcards-pie',
      type: 'pie',
      center: [box.x + box.width / 2, box.y + box.height / 2],
      radius: chartType === 'donut' ? [radius * 0.6, radius] : [0, radius],
      ...(polar && { roseType: 'area' }),
      startAngle: 90,
      avoidLabelOverlap: true,
      itemStyle: { borderColor: stroke, borderWidth: Number(style.stroke?.width ?? 2) },
      label: {
        show: style.data_labels?.show ?? false,
        position: chartType === 'pie' || polar ? 'inside' : 'outside',
        color: labelColors[0],
        fontFamily: text.fontFamily,
        fontSize: Number(style.data_labels?.font_size ?? text.fontSize),
        fontWeight: 600,
        formatter: (/** @type {any} */ p) => `${Math.round(p.percent ?? 0)}%`
      },
      labelLine: { show: chartType === 'donut' },
      data: series.map((s, i) => {
        const fill = fillStyle(ctx, seriesColor(ctx, colors, i), Number(s.opacity ?? opacity));
        return { name: s.name, value: values[i], itemStyle: { color: fill.color, opacity: fill.opacity, ...(fill.decal && { decal: fill.decal }) } };
      }),
      animationDelay: (/** @type {number} */ i) => anim.seriesDelay(i)
    }]
  };
}
