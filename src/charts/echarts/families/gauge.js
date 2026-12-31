/**
 * Gauges (radialBar): each source's latest value (0 to 100) as a ring, one
 * inside the other, on a track. The arc runs from style.gauge.start_angle to
 * style.gauge.end_angle (degrees clockwise from the top, -90 to 90 by default:
 * a half gauge) and is fitted to the card. Pure.
 *
 * @module charts/echarts/families/gauge
 */

import { textBasics, palette, seriesColor, legendOption, tooltipBox, animationOption, latestValues, plotBox } from '../style.js';
import { tooltipRow } from '../tooltip.js';
import { formatValue } from '../../chart-format.js';
import { ColorUtils } from '../../../core/themes/ColorUtils.js';

/**
 * The arc's extent on a unit circle (centre at 0,0, y down) with the centre
 * itself: the box the gauge needs, in radii.
 * @param {number} start - degrees clockwise from the top
 * @param {number} end
 */
export function arcExtent(start, end) {
  const xs = [0];
  const ys = [0];
  const from = Math.min(start, end);
  const to = Math.max(start, end);
  for (let a = from; a <= to; a += Math.max(1, (to - from) / 90)) {
    const rad = (a * Math.PI) / 180;
    xs.push(Math.sin(rad));
    ys.push(-Math.cos(rad));
  }
  const rad = (to * Math.PI) / 180;
  xs.push(Math.sin(rad));
  ys.push(-Math.cos(rad));
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

/**
 * @param {import('../style.js').BuildContext} ctx
 * @returns {Record<string, any>}
 */
export function buildGauge(ctx) {
  const { style, series, points, hass, color } = ctx;
  const text = textBasics(ctx);
  const colors = palette(ctx, series.length);
  const anim = animationOption(ctx);
  const values = latestValues(points, series.length);
  const percent = style.gauge?.percent === true;
  const format = (/** @type {number} */ v, /** @type {number} */ index) => (percent
    ? `${Math.round(v)}%`
    : formatValue(hass, v, { decimals: series[index]?.float_precision ?? style.yaxis?.decimals ?? 1, unit: series[index]?.unit }));

  const names = legendOption(ctx, series.map((s) => s.name), true);
  // (the name in the legend's own case, style.legend.text_transform)
  const shown = /** @type {(name: string) => string} */ (names.formatter ?? ((name) => name));
  const legend = {
    ...names,
    // a gauge ring has no label of its own: the legend carries the value
    formatter: (/** @type {string} */ name) => {
      const index = series.findIndex((s) => s.name === name);
      return index < 0 ? shown(name) : `${shown(name)}: ${format(values[index], index)}`;
    }
  };
  const box = plotBox(ctx, legend);
  const start = Number(style.gauge?.start_angle ?? -90);
  const end = Number(style.gauge?.end_angle ?? 90);
  const extent = arcExtent(start, end);
  // the value text sits at the centre: keep a little room under a half gauge
  const below = Math.max(extent.maxY, 0.25);
  const radius = Math.max(10, Math.min(
    (box.width - 16) / (extent.maxX - extent.minX),
    (box.height - 16) / (below - extent.minY)
  ));
  const cx = box.x + box.width / 2 - ((extent.maxX + extent.minX) / 2) * radius;
  const cy = box.y + 8 + (-extent.minY) * radius + ((box.height - 16) - (below - extent.minY) * radius) / 2;
  const hollow = Math.min(95, Math.max(0, Number(style.gauge?.hollow ?? 65))) / 100;
  const band = radius * (1 - hollow);
  const ring = band / Math.max(1, series.length);
  const track = ColorUtils.alpha(color('theme:colors.chart.grid', 'var(--lcars-gray, #999999)'), 0.3);
  const nameColor = color('theme:colors.chart.axis', text.axisColor);
  const valueColor = color('var(--lcars-orange, #FF9900)');
  const single = series.length === 1;
  // a half gauge (or less): the centre sits on the arc's ends, the text above it
  const half = extent.maxY <= 0.05;
  const total = values.reduce((sum, v) => sum + v, 0);

  const totalDecimals = style.yaxis?.decimals ?? series.find((x) => x.float_precision !== undefined)?.float_precision ?? null;
  const units = [...new Set(series.map((x) => x.unit).filter(Boolean))];
  const sharedUnit = units.length === 1 ? units[0] : undefined;
  return {
    ...anim.option,
    backgroundColor: color(style.colors?.background, 'transparent'),
    textStyle: { fontFamily: text.fontFamily, fontSize: text.fontSize, color: text.foreground },
    // a gauge gives the legend nothing to list: a pie of no size carries the names
    legend: { ...legend, show: style.legend?.show ?? !single, selectedMode: false },
    tooltip: {
      ...tooltipBox(ctx),
      trigger: 'item',
      formatter: (/** @type {any} */ p) => tooltipRow(p.marker, p.name, format(p.value, p.dataIndex))
    },
    series: [{
      id: 's0',
      name: 'lcards-gauge',
      type: 'gauge',
      center: [cx, cy],
      radius,
      // ECharts counts degrees anticlockwise from 3 o'clock
      startAngle: 90 - start,
      endAngle: 90 - end,
      min: 0,
      max: 100,
      pointer: { show: false },
      axisTick: { show: false },
      splitLine: { show: false },
      axisLabel: { show: false },
      axisLine: { show: true, lineStyle: { width: band, color: [[1, track]] } },
      progress: { show: true, overlap: false, width: ring * 0.9, clip: true },
      anchor: { show: false },
      title: { show: single, offsetCenter: [0, half ? '-42%' : '-18%'], color: nameColor, fontFamily: text.fontFamily, fontSize: text.fontSize },
      detail: {
        show: single,
        offsetCenter: [0, half ? '-12%' : '12%'],
        valueAnimation: anim.option.animation,
        color: valueColor,
        fontFamily: text.fontFamily,
        fontSize: Math.round(text.fontSize * 2),
        formatter: (/** @type {number} */ v) => format(v, 0)
      },
      data: series.map((s, i) => ({ name: s.name, value: values[i], itemStyle: { color: seriesColor(ctx, colors, i) } }))
    }, {
      id: 'lcards-gauge-legend',
      name: 'lcards-gauge-legend',
      type: 'pie',
      radius: [0, 0],
      silent: true,
      label: { show: false },
      labelLine: { show: false },
      tooltip: { show: false },
      data: series.map((s, i) => ({ name: s.name, value: 1, itemStyle: { color: seriesColor(ctx, colors, i) } }))
    }],
    ...(!single && style.gauge?.total === true && {
      graphic: [{
        type: 'text',
        x: cx,
        y: cy - text.fontSize,
        style: {
          // the sum in the series' decimals and their shared unit (the sum of percents as a plain sum)
          text: `TOTAL\n${percent ? formatValue(hass, total, { decimals: 0 }) : formatValue(hass, total, { decimals: totalDecimals, unit: sharedUnit })}`,
          fill: valueColor,
          align: 'center',
          verticalAlign: 'middle',
          font: `${Math.round(text.fontSize * 1.6)}px ${text.fontFamily}`
        }
      }]
    })
  };
}
