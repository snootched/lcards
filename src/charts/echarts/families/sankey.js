/**
 * Sankey (energy flow): each source is one link from its `from` box to its `to`
 * box, as wide as its amount (the latest value, or with statistics the total
 * over the window). Boxes are named by the links; links that would close a loop,
 * and links with nothing flowing, are left out. Pure.
 *
 * @module charts/echarts/families/sankey
 */

import { textBasics, palette, tooltipBox, animationOption, seriesAmounts } from '../style.js';
import { tooltipRow } from '../tooltip.js';
import { formatValue } from '../../chart-format.js';

/**
 * The links that can be drawn: a from and a to, a positive amount, no loop.
 * @param {Array<{from?: string, to?: string}>} series
 * @param {number[]} amounts
 * @returns {Array<{index: number, from: string, to: string, value: number}>}
 */
export function sankeyLinks(series, amounts) {
  /** @type {Map<string, Set<string>>} */
  const next = new Map();
  /** Can `to` already reach `from`? Then from -> to closes a loop. */
  const reaches = (start, goal) => {
    const seen = new Set();
    const stack = [start];
    while (stack.length) {
      const node = /** @type {string} */ (stack.pop());
      if (node === goal) return true;
      if (seen.has(node)) continue;
      seen.add(node);
      for (const n of next.get(node) ?? []) stack.push(n);
    }
    return false;
  };
  const links = [];
  series.forEach((s, index) => {
    const from = typeof s.from === 'string' ? s.from.trim() : '';
    const to = typeof s.to === 'string' ? s.to.trim() : '';
    const value = amounts[index];
    if (!from || !to || from === to || !(value > 0) || reaches(to, from)) return;
    if (!next.has(from)) next.set(from, new Set());
    next.get(from)?.add(to);
    links.push({ index, from, to, value });
  });
  return links;
}

/**
 * @param {import('../style.js').BuildContext} ctx
 * @returns {Record<string, any>}
 */
export function buildSankey(ctx) {
  const { style, series, hass, color } = ctx;
  const text = textBasics(ctx);
  const anim = animationOption(ctx);
  const amounts = seriesAmounts(ctx);
  const links = sankeyLinks(series, amounts);
  const names = [...new Set(links.flatMap((l) => [l.from, l.to]))];
  const colors = palette(ctx, names.length);
  const unitOf = (/** @type {number} */ i) => series[i]?.unit;
  const decimals = style.yaxis?.decimals ?? null;
  /** A box's colour: a source's own colour for its `to` box wins over the palette. */
  const nodeColor = (/** @type {string} */ name, /** @type {number} */ i) => {
    const own = links.find((l) => l.to === name && typeof series[l.index]?.color === 'string');
    return own ? color(series[own.index].color, colors[i % colors.length]) : colors[i % colors.length];
  };

  return {
    ...anim.option,
    backgroundColor: color(style.colors?.background, 'transparent'),
    textStyle: { fontFamily: text.fontFamily, fontSize: text.fontSize, color: text.foreground },
    tooltip: {
      ...tooltipBox(ctx),
      trigger: 'item',
      formatter: (/** @type {any} */ p) => {
        if (p.dataType === 'edge') {
          const link = links[p.dataIndex];
          return tooltipRow('', `${p.data.source} → ${p.data.target}`, formatValue(hass, p.value, { decimals: series[link?.index]?.float_precision ?? decimals, unit: unitOf(link?.index) }));
        }
        return tooltipRow(p.marker, p.name, formatValue(hass, p.value, { decimals, unit: unitOf(links.find((l) => l.to === p.name || l.from === p.name)?.index ?? -1) }));
      }
    },
    series: [{
      id: 's0',
      name: 'lcards-sankey',
      type: 'sankey',
      left: 8,
      right: 96,
      top: 12,
      bottom: 12,
      nodeGap: 12,
      nodeWidth: 18,
      draggable: false,
      layoutIterations: 32,
      emphasis: { focus: 'adjacency' },
      itemStyle: { borderWidth: 0, borderRadius: 4 },
      lineStyle: { color: 'gradient', opacity: Number(style.fill?.opacity ?? 0.45), curveness: 0.5 },
      label: {
        show: style.data_labels?.show ?? true,
        color: text.foreground,
        fontFamily: text.fontFamily,
        fontSize: Number(style.data_labels?.font_size ?? text.fontSize),
        formatter: (/** @type {any} */ p) => `${p.name}  ${formatValue(hass, p.value, { decimals: decimals ?? 0 })}`
      },
      data: names.map((name, i) => ({ name, itemStyle: { color: nodeColor(name, i) } })),
      links: links.map((l) => ({ source: l.from, target: l.to, value: l.value }))
    }]
  };
}
