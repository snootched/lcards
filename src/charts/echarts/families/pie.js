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
import { arcExtent } from './gauge.js';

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
  // style.pie (2026-12-18): corners, gaps, part of a circle, the donut's hole.
  // Angles as the gauge's: degrees clockwise from the top (ECharts': counterclockwise from three o'clock)
  const look = style.pie ?? {};
  const start = Number.isFinite(Number(look.start_angle)) ? Number(look.start_angle) : 0;
  const end = Number.isFinite(Number(look.end_angle)) ? Number(look.end_angle) : start + 360;
  const whole = Math.abs(end - start) >= 360;
  // part of a circle (a half ring): the centre and radius fitted to the arc, as the gauge does
  const extent = whole ? { minX: -1, maxX: 1, minY: -1, maxY: 1 } : arcExtent(start, end);
  const radius = Math.max(10, Math.min((box.width - 16) / (extent.maxX - extent.minX), (box.height - 16) / (extent.maxY - extent.minY)));
  const center = whole
    ? [box.x + box.width / 2, box.y + box.height / 2]
    : [box.x + box.width / 2 - ((extent.maxX + extent.minX) / 2) * radius, box.y + box.height / 2 - ((extent.maxY + extent.minY) / 2) * radius];
  const hollow = Math.min(95, Math.max(0, Number(look.hollow ?? 60))) / 100;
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
      center,
      radius: chartType === 'donut' ? [radius * hollow, radius] : [0, radius],
      ...(polar && { roseType: 'area' }),
      startAngle: 90 - start,
      ...(!whole && { endAngle: 90 - end }),
      ...(Number(look.gap) > 0 && { padAngle: Math.min(20, Number(look.gap)) }),
      avoidLabelOverlap: true,
      itemStyle: { borderColor: stroke, borderWidth: Number(style.stroke?.width ?? 2), ...(Number(look.border_radius) > 0 && { borderRadius: Math.min(50, Number(look.border_radius)) }) },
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
