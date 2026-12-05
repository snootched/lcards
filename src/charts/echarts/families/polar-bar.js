/**
 * The 24-hour clock (chart_type: polarBar): bars around a dial, one per hour
 * of the day, midnight at the top, as long as that hour's value over the whole
 * window (averaged unless a source's group_by.func says sum, max, min or last).
 * Shows the daily pattern: when power is used, when it's warm. Several sources
 * stack. Hours are in Home Assistant's time zone. Pure.
 *
 * @module charts/echarts/families/polar-bar
 */

import { textBasics, palette, seriesColor, legendOption, tooltipBox, animationOption, aggregate, plotBox } from '../style.js';
import { tooltipHeader, tooltipRow } from '../tooltip.js';
import { formatValue } from '../../chart-format.js';
import { zonedParts } from '../../chart-span.js';
import { useAmPm } from '../../chart-time-labels.js';

/**
 * A series' values by hour of the day (0 to 23), aggregated.
 * @param {Array<{t: number, v: any}>} points
 * @param {string|undefined} timeZone
 * @param {string|undefined} func
 * @returns {Array<number|null>}
 */
export function hourOfDay(points, timeZone, func) {
  /** @type {number[][]} */
  const hours = Array.from({ length: 24 }, () => []);
  for (const p of points) {
    if (typeof p.v !== 'number' || !Number.isFinite(p.v)) continue;
    const hour = timeZone ? zonedParts(p.t, timeZone).hour : new Date(p.t).getHours();
    hours[hour].push(p.v);
  }
  return hours.map((values) => aggregate(values, func));
}

/**
 * @param {import('../style.js').BuildContext} ctx
 * @returns {Record<string, any>}
 */
export function buildPolarBar(ctx) {
  const { style, series, points, hass, color } = ctx;
  const text = textBasics(ctx);
  const anim = animationOption(ctx);
  const colors = palette(ctx, series.length);
  const zone = ctx.timeZone;
  const amPm = useAmPm(hass);
  const hourName = (/** @type {number} */ h) => (amPm ? `${h % 12 || 12}${h < 12 ? 'a' : 'p'}` : String(h).padStart(2, '0'));
  const legend = legendOption(ctx, series.map((s) => s.name), series.length > 1);
  const box = plotBox(ctx, legend);
  const radius = Math.max(20, Math.min(box.width, box.height) / 2 - 28);
  const decimals = style.yaxis?.decimals ?? null;

  return {
    ...anim.option,
    backgroundColor: color(style.colors?.background, 'transparent'),
    textStyle: { fontFamily: text.fontFamily, fontSize: text.fontSize, color: text.foreground },
    legend,
    tooltip: {
      ...tooltipBox(ctx),
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (/** @type {any} */ params) => {
        const list = Array.isArray(params) ? params : [params];
        if (!list.length) return '';
        const hour = list[0].dataIndex;
        return tooltipHeader(`${hourName(hour)}${amPm ? '' : ':00'} - ${hourName((hour + 1) % 24)}${amPm ? '' : ':00'}`)
          + list.map((p) => tooltipRow(p.marker, series[p.seriesIndex]?.name, formatValue(hass, p.value, { decimals, unit: series[p.seriesIndex]?.unit }))).join('');
      }
    },
    polar: { center: [box.x + box.width / 2, box.y + box.height / 2], radius: [radius * 0.25, radius] },
    angleAxis: {
      type: 'category',
      data: Array.from({ length: 24 }, (_, h) => hourName(h)),
      startAngle: 90,
      clockwise: true,
      axisLine: { lineStyle: { color: text.gridColor } },
      axisTick: { show: false },
      axisLabel: { color: text.axisColor, fontFamily: text.fontFamily, fontSize: Math.max(9, text.fontSize - 1), interval: 2 },
      splitLine: { show: style.grid?.show ?? true, lineStyle: { color: text.gridColor, opacity: 0.35 } }
    },
    radiusAxis: {
      type: 'value',
      // fit the values (a temperature sits far from 0); amounts that start at 0 keep it
      scale: true,
      // the rings' values: the scale doesn't start at 0, so say where it is
      axisLabel: {
        show: style.yaxis?.labels?.show ?? true,
        color: text.axisColor,
        fontFamily: text.fontFamily,
        fontSize: Math.max(9, text.fontSize - 2),
        formatter: (/** @type {number} */ v) => formatValue(hass, v, { decimals: style.yaxis?.decimals ?? null, unit: series[0]?.unit })
      },
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { show: style.grid?.show ?? true, lineStyle: { color: text.gridColor, type: [4, 4], opacity: 0.5 } }
    },
    series: series.map((s, i) => ({
      id: `s${i}`,
      name: s.name,
      type: 'bar',
      coordinateSystem: 'polar',
      stack: series.length > 1 ? 'hours' : undefined,
      roundCap: series.length === 1,
      itemStyle: { color: seriesColor(ctx, colors, i), opacity: Number(s.opacity ?? style.fill?.opacity ?? 0.9) },
      data: hourOfDay(points[i] ?? [], zone, s.group_by?.func),
      animationDelay: anim.seriesDelay(i)
    }))
  };
}
