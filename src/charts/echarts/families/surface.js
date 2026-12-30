/**
 * Surface (chart_type: surface): the 3D skyline's grid as one smooth sheet,
 * hour of the day across, the rows back into the scene (each day, or with
 * style.grid3d.rows: weekday the days of the week), the height that hour's
 * value, shaded low to high. One source; hours without a value leave a hole.
 * style.surface.wireframe draws the grid lines on it (on by default). Drawn
 * with echarts-gl (WebGL). Pure.
 *
 * @module charts/echarts/families/surface
 */

import { textBasics, palette, seriesColor, tooltipBox, animationOption } from '../style.js';
import { tooltipHeader, tooltipRow } from '../tooltip.js';
import { formatValue } from '../../chart-format.js';
import { ColorUtils } from '../../../core/themes/ColorUtils.js';
import { hourGrid, fullGrid, gridNames, gridRows, scene3d, heatRamp, opacityOf } from './grid3d.js';

/**
 * @param {import('../style.js').BuildContext} ctx
 * @returns {Record<string, any>}
 */
export function buildSurface(ctx) {
  const { style, series, points, hass, color } = ctx;
  const text = textBasics(ctx);
  const anim = animationOption(ctx);
  const s = series[0] ?? {};
  const zone = ctx.timeZone;
  const { rows: rowMode, weekStart } = gridRows(ctx);
  const grid = hourGrid([points[0]], zone, [s.group_by?.func], rowMode, weekStart);
  const names = gridNames(hass, zone, grid.rows);
  const values = grid.cells[0].map((c) => c[2]);
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 1;
  const lastRow = Math.max(0, grid.rows.length - 1);
  const decimals = s.float_precision ?? style.yaxis?.decimals ?? null;
  const scene = scene3d(ctx, { depth: Math.max(40, Math.min(160, grid.rows.length * 14)) });
  const opacity = opacityOf(ctx, s);
  const whole = (/** @type {number} */ v) => Number.isInteger(v);

  return {
    ...anim.option,
    backgroundColor: color(style.colors?.background, 'transparent'),
    textStyle: { fontFamily: text.fontFamily, fontSize: text.fontSize, color: text.foreground },
    tooltip: {
      ...tooltipBox(ctx),
      // not on click: a tap's click finds no 2D element under it (the 3D scene is
      // drawn in WebGL) and would hide the tooltip the touch just showed
      triggerOn: 'mousemove',
      formatter: (/** @type {any} */ p) => {
        const [hour, row, value] = p.value ?? [];
        return tooltipHeader(`${names.row(row)} ${names.hourTitle(hour)}`)
          + tooltipRow('', s.name, formatValue(hass, value, { decimals, unit: s.unit }));
      }
    },
    visualMap: { type: 'continuous', show: false, dimension: 2, min, max: max > min ? max : min + 1, inRange: { color: heatRamp(ctx, seriesColor(ctx, palette(ctx, 1), 0)) } },
    // value axes (a surface can't sit on categories), named like the skyline's
    xAxis3D: { type: 'value', name: '', min: 0, max: 23, interval: 3, axisLabel: { ...scene.axisText, formatter: (/** @type {number} */ v) => (whole(v) ? names.hour(v) : '') }, axisLine: scene.axisLine },
    yAxis3D: { type: 'value', name: '', min: 0, max: lastRow || 1, ...(grid.rows.length <= 10 && { interval: 1 }), axisLabel: { ...scene.axisText, formatter: (/** @type {number} */ v) => (whole(v) ? names.row(v) : '') }, axisLine: scene.axisLine },
    zAxis3D: { type: 'value', name: '', scale: true, axisLabel: { ...scene.axisText, formatter: (/** @type {number} */ v) => formatValue(hass, v, { decimals: 0 }) }, axisLine: scene.axisLine },
    grid3D: scene.grid3D,
    series: [{
      id: 's0',
      name: s.name ?? '',
      type: 'surface',
      shading: 'lambert',
      // rows of 24 hours, a hole ('-') where an hour has no value
      // (with nothing in yet a row of holes: a sheet of no rows is an error in echarts-gl)
      dataShape: [Math.max(1, grid.rows.length), 24],
      data: fullGrid(grid.cells[0], Math.max(1, grid.rows.length), '-'),
      wireframe: { show: style.surface?.wireframe ?? true, lineStyle: { color: ColorUtils.alpha(text.foreground, 0.35), width: 1 } },
      ...(opacity !== undefined && { itemStyle: { opacity } }),
      animationDurationUpdate: 0
    }]
  };
}
