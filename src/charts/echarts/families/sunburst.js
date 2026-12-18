/**
 * Sunburst: rings from the middle out, each source in the rings of where it
 * lives in Home Assistant (style.sunburst.levels: floor, area, device; area by
 * default), its slice as big as its amount. A source's own `path` (a list of
 * ring names) wins, for data sources or entities without an area. Pure.
 *
 * @module charts/echarts/families/sunburst
 */

import { textBasics, palette, seriesColor, tooltipBox, animationOption, seriesAmounts } from '../style.js';
import { tooltipRow } from '../tooltip.js';
import { formatValue } from '../../chart-format.js';
import { ColorUtils } from '../../../core/themes/ColorUtils.js';

const LEVELS = ['floor', 'area', 'device'];

/**
 * Where an entity lives, by level (names), from Home Assistant's registries.
 * @param {any} hass
 * @param {string|undefined} entityId
 * @returns {{floor?: string, area?: string, device?: string}}
 */
export function entityPlace(hass, entityId) {
  if (!hass || !entityId) return {};
  const entity = hass.entities?.[entityId];
  const device = entity?.device_id ? hass.devices?.[entity.device_id] : undefined;
  const areaId = entity?.area_id ?? device?.area_id;
  const area = areaId ? hass.areas?.[areaId] : undefined;
  const floor = area?.floor_id ? hass.floors?.[area.floor_id] : undefined;
  return {
    floor: floor?.name,
    area: area?.name,
    device: device ? (device.name_by_user || device.name) : undefined
  };
}

/**
 * The ring tree: [{ name, children | value }].
 * @param {Array<Record<string, any>>} series
 * @param {number[]} amounts
 * @param {(s: Record<string, any>) => string[]} pathOf
 * @param {(i: number) => any} leafExtra
 */
export function sunburstTree(series, amounts, pathOf, leafExtra = () => ({})) {
  /** @type {Array<any>} */
  const root = [];
  series.forEach((s, i) => {
    const value = amounts[i];
    if (!(value > 0)) return;
    let level = root;
    for (const name of pathOf(s)) {
      let node = level.find((n) => n.name === name && n.children);
      if (!node) {
        node = { name, children: [] };
        level.push(node);
      }
      level = node.children;
    }
    level.push({ name: s.name ?? '', value, index: i, ...leafExtra(i) });
  });
  return root;
}

/**
 * @param {import('../style.js').BuildContext} ctx
 * @returns {Record<string, any>}
 */
export function buildSunburst(ctx) {
  const { style, series, hass, color } = ctx;
  const text = textBasics(ctx);
  const anim = animationOption(ctx);
  const amounts = seriesAmounts(ctx);
  const levels = (Array.isArray(style.sunburst?.levels) ? style.sunburst.levels : ['area']).filter((l) => LEVELS.includes(l));
  const pathOf = (/** @type {any} */ s) => {
    if (Array.isArray(s.path)) return s.path.map(String);
    const place = entityPlace(hass, s.entity);
    return levels.map((l) => /** @type {any} */ (place)[l] ?? 'Other');
  };
  const tree = sunburstTree(series, amounts, pathOf);
  const colors = palette(ctx, Math.max(1, tree.length));
  // each top ring in its own colour, its children shades of it (siblings a little apart);
  // a source's own colour wins on its slice
  tree.forEach((node, i) => { node.itemStyle = { color: colors[i % colors.length] }; });
  const shade = (/** @type {any[]} */ nodes, /** @type {string} */ parent) => nodes.forEach((n, j) => {
    const tint = 0.18 + (nodes.length > 1 ? (0.32 * j) / (nodes.length - 1) : 0);
    n.itemStyle = { color: ColorUtils.mix('#ffffff', parent, tint) };
    if (n.children) shade(n.children, n.itemStyle.color);
    else if (typeof series[n.index]?.color === 'string') n.itemStyle = { color: seriesColor(ctx, colors, n.index) };
  });
  tree.forEach((node) => {
    if (node.children) shade(node.children, node.itemStyle.color);
    else if (typeof series[node.index]?.color === 'string') node.itemStyle = { color: seriesColor(ctx, colors, node.index) };
  });
  const decimals = style.yaxis?.decimals ?? null;
  const unit = series.find((s) => s.unit)?.unit;
  const gap = color(style.colors?.background && style.colors.background !== 'transparent' ? style.colors.background : undefined, '#000000');

  return {
    ...anim.option,
    backgroundColor: color(style.colors?.background, 'transparent'),
    textStyle: { fontFamily: text.fontFamily, fontSize: text.fontSize, color: text.foreground },
    tooltip: {
      ...tooltipBox(ctx),
      trigger: 'item',
      formatter: (/** @type {any} */ p) => tooltipRow(p.marker, (p.treePathInfo ?? []).slice(1).map((n) => n.name).join(' > ') || p.name, formatValue(hass, p.value, { decimals, unit }))
    },
    series: [{
      id: 's0',
      name: 'lcards-sunburst',
      type: 'sunburst',
      radius: ['12%', '92%'],
      sort: undefined,
      nodeClick: 'rootToNode',
      emphasis: { focus: 'ancestor' },
      // style.sunburst.border_radius and labels.rotate (2026-12-18)
      itemStyle: { borderColor: gap, borderWidth: 2, borderRadius: Math.min(30, Math.max(0, Number(style.sunburst?.border_radius ?? 3))) },
      label: {
        show: style.data_labels?.show ?? true,
        rotate: ({ tangential: 'tangential', none: 0 })[style.sunburst?.labels?.rotate] ?? 'radial',
        color: text.foreground,
        fontFamily: text.fontFamily,
        fontSize: Math.max(9, Number(style.data_labels?.font_size ?? text.fontSize) - 1),
        minAngle: 8
      },
      levels: [{}, ...levels.map(() => ({ itemStyle: { opacity: 0.8 } })), { itemStyle: { opacity: 1 } }],
      data: tree
    }]
  };
}
