/**
 * Treemap: each source's latest value as a rectangle sized by it, coloured by
 * value band (0-25 blue, 25-50 green, 50-75 orange, 75 and up red, as before)
 * unless the source has its own colour (style.colors.series does not apply). Pure.
 *
 * @module charts/echarts/families/treemap
 */

import { textBasics, tooltipBox, animationOption, latestValues } from '../style.js';
import { tooltipRow } from '../tooltip.js';
import { formatValue } from '../../chart-format.js';
import { ColorUtils } from '../../../core/themes/ColorUtils.js';

/**
 * @param {import('../style.js').BuildContext} ctx
 * @returns {Record<string, any>}
 */
export function buildTreemap(ctx) {
  const { style, series, points, hass, color } = ctx;
  const text = textBasics(ctx);
  const anim = animationOption(ctx);
  const values = latestValues(points, series.length);
  const bands = [
    color('var(--lcars-blue, #9999FF)'),
    color('theme:colors.status.success', 'var(--lcars-green, #99CC99)'),
    color('theme:colors.status.warning', 'var(--lcars-orange, #FF9900)'),
    color('theme:colors.status.error', 'var(--lcars-red, #CC6666)')
  ];
  const bandOf = (/** @type {number} */ v) => bands[v < 25 ? 0 : v < 50 ? 1 : v < 75 ? 2 : 3];
  const gap = color(style.colors?.background && style.colors.background !== 'transparent' ? style.colors.background : undefined, '#000000');
  const decimals = style.yaxis?.decimals ?? null;
  /** A tile's value, formatted as its own series wants (tiles carry their series index). */
  const value = (/** @type {any} */ p) => {
    const s = series[p.data?.index ?? -1] ?? {};
    return formatValue(hass, p.data?.raw ?? p.value, { decimals: s.float_precision ?? decimals, unit: s.unit });
  };

  return {
    ...anim.option,
    backgroundColor: color(style.colors?.background, 'transparent'),
    textStyle: { fontFamily: text.fontFamily, fontSize: text.fontSize, color: text.foreground },
    tooltip: {
      ...tooltipBox(ctx),
      trigger: 'item',
      formatter: (/** @type {any} */ p) => tooltipRow(p.marker, p.name, value(p))
    },
    series: [{
      id: 's0',
      name: 'lcards-treemap',
      type: 'treemap',
      left: 0, top: 0, right: 0, bottom: 0,
      roam: false,
      nodeClick: false,
      breadcrumb: { show: false },
      // style.treemap.gap and border_radius (2026-12-18): the rectangles' spacing and corners
      itemStyle: {
        borderColor: gap,
        borderWidth: 2,
        gapWidth: Math.min(30, Math.max(0, Number(style.treemap?.gap ?? 2))),
        borderRadius: Math.min(40, Math.max(0, Number(style.treemap?.border_radius ?? 0)))
      },
      label: {
        show: style.data_labels?.show ?? true,
        fontFamily: text.fontFamily,
        fontSize: Number(style.data_labels?.font_size ?? text.fontSize),
        fontWeight: 'bold',
        overflow: 'truncate',
        formatter: (/** @type {any} */ p) => `${p.name}\n${value(p)}`
      },
      data: series.map((s, i) => {
        const fill = typeof s.color === 'string' ? color(s.color, s.color) : bandOf(values[i]);
        return {
          name: s.name,
          index: i,
          raw: values[i],
          value: Math.max(0, values[i]),
          itemStyle: { color: fill },
          label: { color: ColorUtils.contrastColor(fill) }
        };
      })
    }]
  };
}
