/**
 * Radar: each source's latest value on its own spoke, all spokes on one scale,
 * the web fitted to the card with room for the spoke names. Pure.
 *
 * @module charts/echarts/families/radar
 */

import { textBasics, palette, legendOption, tooltipBox, animationOption, fillStyle, lineType, latestValues, plotBox, asArray } from '../style.js';
import { tooltipHeader, tooltipRow } from '../tooltip.js';
import { formatValue } from '../../chart-format.js';
import { ColorUtils } from '../../../core/themes/ColorUtils.js';

/**
 * The largest web that fits the box with room for the spoke names, and how far
 * to move it down so a shape with an empty bottom (three spokes) stays centred.
 * @param {{width: number, height: number}} box
 * @param {string[]} names
 * @param {number} fontSize
 * @param {boolean} showLabels
 * @returns {{radius: number, offsetY: number}|null}
 */
export function fitRadar(box, names, fontSize, showLabels) {
  const count = names.length;
  if (!(box.width > 0) || !(box.height > 0) || count < 3) return null;
  const angles = Array.from({ length: count }, (_, i) => (2 * Math.PI * i) / count);
  const below = Math.max(...angles.map((a) => -Math.cos(a)));
  const across = Math.max(...angles.map((a) => Math.abs(Math.sin(a))));
  const labelHeight = showLabels ? fontSize * 1.6 : 4;
  const labelWidth = showLabels ? Math.max(...names.map((n) => String(n).length)) * fontSize * 0.55 + 8 : 4;
  const margin = 8;
  const radius = Math.floor(Math.min(
    (box.height - 2 * labelHeight - 2 * margin) / (1 + below),
    (box.width / 2 - labelWidth - margin) / across
  ));
  if (radius < 20) return null;
  return { radius, offsetY: Math.round((radius * (1 - below)) / 2) };
}

/** A round number at or above the largest value (the shared spoke scale). */
export function niceMax(values) {
  const max = Math.max(0, ...values.filter(Number.isFinite));
  if (max <= 0) return 1;
  // round up in steps a tenth of the magnitude (2s below half of it, 5s above): 100 stays 100,
  // 96 makes 100, 77 makes 80, 23 makes 24 (a 1.05 pad in whole magnitudes sent 100 to 200)
  const magnitude = 10 ** Math.floor(Math.log10(max));
  const step = (magnitude / 10) * (max >= magnitude * 5 ? 5 : 2);
  return Math.round(Math.ceil(max / step - 1e-9) * step * 1e6) / 1e6;
}

/**
 * @param {import('../style.js').BuildContext} ctx
 * @returns {Record<string, any>}
 */
export function buildRadar(ctx) {
  const { style, series, points, hass, color } = ctx;
  const text = textBasics(ctx);
  const colors = palette(ctx, 1);
  const anim = animationOption(ctx);
  const values = latestValues(points, series.length);
  const names = series.map((s) => s.name ?? '');
  const legend = legendOption(ctx, ['Current'], false);
  const box = plotBox(ctx, legend);
  const showLabels = style.xaxis?.labels?.show ?? true;
  const fit = fitRadar(box, names, text.fontSize, showLabels);
  // style.radar.min and max: the scale every spoke shares (0 to just above the highest value by default)
  const min = Number.isFinite(Number(style.radar?.min)) ? Number(style.radar.min) : 0;
  const circle = style.radar?.shape === 'circle';
  const bands = style.radar?.bands === true;
  const max = Number.isFinite(Number(style.radar?.max)) ? Number(style.radar.max) : Math.max(niceMax(values), min + 1);
  const c = colors[0];
  const fill = fillStyle(ctx, asArray(style.colors?.fill)?.map((v) => color(v, v))[0] ?? c, Number(style.fill?.opacity ?? 0.35));
  const stroke = asArray(style.colors?.stroke)?.map((v) => color(v, v))[0] ?? c;
  const decimals = style.yaxis?.decimals ?? null;

  return {
    ...anim.option,
    backgroundColor: color(style.colors?.background, 'transparent'),
    textStyle: { fontFamily: text.fontFamily, fontSize: text.fontSize, color: text.foreground },
    legend,
    tooltip: {
      ...tooltipBox(ctx),
      trigger: 'item',
      formatter: () => tooltipHeader('Current')
        + series.map((s, i) => tooltipRow('', s.name, formatValue(hass, values[i], { decimals: s.float_precision ?? decimals, unit: s.unit }))).join('')
    },
    radar: {
      // style.radar.shape (2026-12-18): a circle is round whatever the spokes, so it needs no offset
      ...(circle && { shape: 'circle' }),
      center: [box.x + box.width / 2, box.y + box.height / 2 + (circle ? 0 : (fit?.offsetY ?? 0))],
      radius: fit?.radius ?? '65%',
      indicator: names.map((name) => ({ name, min, max })),
      axisName: { show: showLabels, color: color(style.colors?.axis?.x, text.axisColor), fontFamily: text.fontFamily, fontSize: text.fontSize },
      splitLine: { lineStyle: { color: text.gridColor, type: lineType(style.grid?.stroke_dash_array ?? 0), opacity: 0.6 } },
      // style.radar.bands: alternating rings, faint, in the grid's colour (a sensor scope)
      splitArea: bands
        ? { show: true, areaStyle: { color: [ColorUtils.alpha(text.gridColor, 0.12), 'transparent'] } }
        : { show: false },
      axisLine: { lineStyle: { color: text.gridColor, opacity: 0.6 } }
    },
    series: [{
      id: 's0',
      name: 'lcards-radar',
      type: 'radar',
      symbolSize: Number(style.markers?.size ?? 0) * 2 || 4,
      lineStyle: { color: stroke, width: Number(style.stroke?.width ?? 2) },
      itemStyle: { color: c },
      areaStyle: { color: fill.color, opacity: fill.opacity },
      data: [{ name: 'Current', value: values }]
    }]
  };
}
