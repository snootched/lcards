/**
 * Ranking (chart_type: barRace): one horizontal bar per source, longest first,
 * re-sorting as the values change, each bar in its source's colour with its
 * value at the end. Pairs well with a target source (every entity with a
 * label). Pure.
 *
 * @module charts/echarts/families/bar-race
 */

import { textBasics, palette, seriesColor, tooltipBox, animationOption, seriesAmounts, lineType } from '../style.js';
import { tooltipRow } from '../tooltip.js';
import { formatValue } from '../../chart-format.js';

/**
 * @param {import('../style.js').BuildContext} ctx
 * @returns {Record<string, any>}
 */
export function buildBarRace(ctx) {
  const { style, series, hass, color } = ctx;
  const text = textBasics(ctx);
  const anim = animationOption(ctx);
  const colors = palette(ctx, series.length);
  const values = seriesAmounts(ctx);
  const decimals = style.yaxis?.decimals ?? null;
  const format = (/** @type {number} */ v, /** @type {number} */ i) => formatValue(hass, v, { decimals: series[i]?.float_precision ?? decimals, unit: series[i]?.unit });
  const max = Number(style.bar_race?.max_items ?? series.length);

  return {
    ...anim.option,
    // re-sorting reads as motion: give updates time to slide
    animationDurationUpdate: anim.option.animation ? 900 : 0,
    animationEasingUpdate: 'linear',
    backgroundColor: color(style.colors?.background, 'transparent'),
    textStyle: { fontFamily: text.fontFamily, fontSize: text.fontSize, color: text.foreground },
    grid: { left: 8, right: 72, top: 8, bottom: 8, outerBoundsMode: 'same', outerBoundsContain: 'axisLabel' },
    tooltip: { ...tooltipBox(ctx), trigger: 'item', formatter: (/** @type {any} */ p) => tooltipRow(p.marker, p.name, format(p.value, p.dataIndex)) },
    xAxis: {
      type: 'value',
      max: 'dataMax',
      axisLabel: { show: style.xaxis?.labels?.show ?? false, color: text.axisColor },
      splitLine: { show: style.grid?.show ?? true, lineStyle: { color: text.gridColor, type: lineType(style.grid?.stroke_dash_array ?? 4) } }
    },
    yAxis: {
      type: 'category',
      inverse: true,
      max: Math.max(0, max - 1),
      data: series.map((s) => s.name ?? ''),
      animationDuration: 300,
      animationDurationUpdate: 300,
      axisLabel: { color: text.axisColor, fontFamily: text.fontFamily, fontSize: text.fontSize },
      axisLine: { show: false },
      axisTick: { show: false }
    },
    series: [{
      id: 's0',
      name: 'lcards-bar-race',
      type: 'bar',
      realtimeSort: true,
      barMaxWidth: 36,
      itemStyle: { borderRadius: Number(style.bar?.border_radius ?? 0) },
      label: {
        show: true,
        position: 'right',
        valueAnimation: anim.option.animation,
        color: text.foreground,
        fontFamily: text.fontFamily,
        fontSize: text.fontSize,
        formatter: (/** @type {any} */ p) => format(p.value, p.dataIndex)
      },
      data: series.map((s, i) => ({ value: values[i], itemStyle: { color: seriesColor(ctx, colors, i), opacity: Number(style.fill?.opacity ?? 1) } }))
    }]
  };
}
