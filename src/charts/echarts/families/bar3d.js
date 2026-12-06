/**
 * Skyline (chart_type: bar3D): a 3D block of bars, hour of the day across, the
 * rows back into the scene (each day, or with style.grid3d.rows: weekday the
 * days of the week: a punch card), each bar as tall as that hour's value
 * (averaged unless the source's group_by.func says sum, max, min or last).
 * One source is shaded low to high; several stack, each in its own colour.
 * A source's opacity (or style.fill.opacity) makes the bars see-through.
 * Drag to turn it; style.grid3d.rotate turns it slowly by itself. Drawn with
 * echarts-gl (WebGL). Pure.
 *
 * @module charts/echarts/families/bar3d
 */

import { textBasics, palette, seriesColor, tooltipBox, animationOption, legendOption } from '../style.js';
import { tooltipHeader, tooltipRow } from '../tooltip.js';
import { formatValue } from '../../chart-format.js';
import { hourGrid, fullGrid, gridNames, gridRows, scene3d, heatRamp, opacityOf } from './grid3d.js';

/**
 * One series' values as [hour, day, value] cells (day 0 is the oldest day).
 * @param {Array<{t: number, v: any}>} points
 * @param {string|undefined} timeZone
 * @param {string|undefined} func
 * @returns {{cells: Array<[number, number, number]>, days: number[]}} days: a time in each day, oldest first
 */
export function hourByDay(points, timeZone, func) {
  const grid = hourGrid([points], timeZone, [func]);
  return { cells: grid.cells[0], days: grid.rows.map((r) => ('time' in r ? r.time : 0)) };
}

/**
 * @param {import('../style.js').BuildContext} ctx
 * @returns {Record<string, any>}
 */
export function buildBar3D(ctx) {
  const { style, series, points, hass, color } = ctx;
  const text = textBasics(ctx);
  const anim = animationOption(ctx);
  const list = series.length ? series : [{}];
  const stacked = list.length > 1;
  const colors = palette(ctx, list.length);
  const zone = ctx.timeZone;
  const { rows: rowMode, weekStart } = gridRows(ctx);
  const grid = hourGrid(list.map((_, i) => points[i]), zone, list.map((s) => s.group_by?.func), rowMode, weekStart);
  const names = gridNames(hass, zone, grid.rows);
  const values = grid.cells[0].map((c) => c[2]);
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 1;
  const decimals = style.yaxis?.decimals ?? null;
  const scene = scene3d(ctx, { depth: Math.max(40, Math.min(160, grid.rows.length * 14)) });
  const legend = { ...legendOption(ctx, list.map((s) => s.name ?? ''), stacked), selectedMode: false };

  return {
    ...anim.option,
    backgroundColor: color(style.colors?.background, 'transparent'),
    textStyle: { fontFamily: text.fontFamily, fontSize: text.fontSize, color: text.foreground },
    legend,
    tooltip: {
      ...tooltipBox(ctx),
      // not on click: a tap's click finds no 2D element under it (the 3D scene is
      // drawn in WebGL) and would hide the tooltip the touch just showed
      triggerOn: 'mousemove',
      formatter: (/** @type {any} */ p) => {
        const [hour, row, value] = p.value ?? [];
        const s = list[p.seriesIndex] ?? {};
        return tooltipHeader(`${names.row(row)} ${names.hourTitle(hour)}`)
          + tooltipRow(stacked ? p.marker : '', s.name, formatValue(hass, value, { decimals: s.float_precision ?? decimals, unit: s.unit }));
      }
    },
    // one source: shaded low to high (several keep their own colours)
    ...(!stacked && {
      visualMap: { type: 'continuous', show: false, min, max: max > min ? max : min + 1, inRange: { color: heatRamp(ctx, seriesColor(ctx, colors, 0)) } }
    }),
    xAxis3D: { type: 'category', name: '', data: Array.from({ length: 24 }, (_, h) => names.hour(h)), axisLabel: { ...scene.axisText, interval: 2 }, axisLine: scene.axisLine },
    yAxis3D: { type: 'category', name: '', data: grid.rows.map((_, r) => names.row(r)), axisLabel: scene.axisText, axisLine: scene.axisLine },
    zAxis3D: { type: 'value', name: '', scale: !stacked, axisLabel: { ...scene.axisText, formatter: (/** @type {number} */ v) => formatValue(hass, v, { decimals: 0 }) }, axisLine: scene.axisLine },
    grid3D: scene.grid3D,
    series: list.map((s, i) => {
      const opacity = opacityOf(ctx, s);
      return {
        id: `s${i}`,
        name: s.name ?? '',
        type: 'bar3D',
        shading: 'lambert',
        bevelSize: 0.3,
        barSize: 180 / 24 * 0.75,
        // a stack lines its bars up by index: every cell, 0 where a source has none
        ...(stacked && { stack: 'skyline' }),
        data: (stacked ? fullGrid(grid.cells[i], grid.rows.length, 0) : grid.cells[i]).map((c) => ({ value: c })),
        ...((stacked || opacity !== undefined) && { itemStyle: { ...(stacked && { color: seriesColor(ctx, colors, i) }), ...(opacity !== undefined && { opacity }) } }),
        emphasis: { label: { show: false }, itemStyle: { color: text.foreground } },
        animationDurationUpdate: 0
      };
    })
  };
}
