/**
 * Chord (chart_type: sankey, chart_variant: chord): the sankey's boxes as arcs
 * round a ring and its flows as ribbons across it. The same sources, part_of,
 * feeds and style.sankey keys as the sankey (sankeyFlows()), so a config draws
 * either way. The total box the sankey draws over several top boxes is left
 * out with its flows when it only groups them: on a ring it would be one arc
 * holding half of it, and says nothing the other arcs don't. A total that a
 * supply feeds (feeds: Total) stays: it is where the supplies go. Untracked
 * boxes stay. Pure.
 *
 * @module charts/echarts/families/chord
 */

import { textBasics, palette, tooltipBox, animationOption, seriesAmounts, plotBox, legendOption } from '../style.js';
import { tooltipRow } from '../tooltip.js';
import { formatValue } from '../../chart-format.js';
import { sankeyFlows } from './sankey.js';

/**
 * The arcs and ribbons a chord draws from sankeyFlows(): no grouping total box
 * and no flows from it (a total a supply feeds stays); a box shows when a ribbon touches it or it is a source.
 * @param {ReturnType<typeof sankeyFlows>} flowsResult
 * @returns {{nodes: Array<import('./sankey.js').SankeyBox & {i: number}>, links: Array<import('./sankey.js').SankeyFlow>}}
 */
export function chordData({ boxes, flows }) {
  // a total only groups the top boxes unless a supply feeds it
  const dropped = new Set(boxes.map((b, i) => i).filter((i) => boxes[i].kind === 'total' && !flows.some((f) => f.to === i && f.kind === 'feed')));
  const links = flows.filter((f) => f.value > 0 && !dropped.has(f.from) && !dropped.has(f.to));
  const nodes = boxes
    .map((b, i) => ({ ...b, i }))
    .filter((b) => !dropped.has(b.i) && b.value > 0 && (b.kind === 'source' || links.some((f) => f.from === b.i || f.to === b.i)));
  return { nodes, links };
}

/**
 * @param {import('../style.js').BuildContext} ctx
 * @returns {Record<string, any>}
 */
export function buildChord(ctx) {
  const { style, series, hass, color } = ctx;
  const text = textBasics(ctx);
  const anim = animationOption(ctx);
  const amounts = seriesAmounts(ctx);
  const result = sankeyFlows({ series, amounts, style, hass });
  const { boxes } = result;
  const { nodes, links } = chordData(result);
  const place = new Map(nodes.map((b, n) => [b.i, n]));
  const colors = palette(ctx, Math.max(1, nodes.length));
  const muted = color('var(--lcars-gray, #999999)');
  const decimals = style.yaxis?.decimals ?? null;
  const unitOf = (/** @type {number|undefined} */ i) => (i === undefined ? undefined : series[i]?.unit);
  /** The unit of a box: its source's, else one of the sources under or feeding it (as the sankey) */
  const boxUnit = (/** @type {number} */ b) => {
    if (boxes[b].index !== undefined) return unitOf(boxes[b].index);
    const flow = result.flows.find((f) => (f.from === b || f.to === b) && f.index !== undefined);
    return unitOf(flow?.index);
  };
  // the same colours as the sankey of this config: a source's own colour, else the palette by place
  const boxColor = (/** @type {any} */ b, /** @type {number} */ n) => {
    if (b.kind === 'untracked') return muted;
    const own = b.index !== undefined ? series[b.index]?.color : undefined;
    return typeof own === 'string' ? color(own, colors[n % colors.length]) : colors[n % colors.length];
  };
  const linkWord = style.sankey?.links?.color;
  const linkColor = ['gradient', 'source', 'target'].includes(linkWord) ? linkWord : color(linkWord, 'gradient');
  const showLabels = style.data_labels?.show ?? true;
  const labelSize = Number(style.data_labels?.font_size ?? text.fontSize);
  // the ring's labels sit outside it: keep room for them round the plot box
  const box = plotBox(ctx, legendOption(ctx, [], false));
  const room = showLabels ? labelSize * 2 + 12 : 8;
  const outer = Math.max(20, Math.min(box.width, box.height) / 2 - room);

  return {
    ...anim.option,
    backgroundColor: color(style.colors?.background, 'transparent'),
    textStyle: { fontFamily: text.fontFamily, fontSize: text.fontSize, color: text.foreground },
    tooltip: {
      ...tooltipBox(ctx),
      trigger: 'item',
      formatter: (/** @type {any} */ p) => {
        if (p.dataType === 'edge') {
          const flow = p.data.flow;
          return tooltipRow('', `${boxes[flow.from].name} → ${boxes[flow.to].name}`, formatValue(hass, p.value, { decimals: (flow.index !== undefined ? series[flow.index]?.float_precision : undefined) ?? decimals, unit: boxUnit(flow.to) }));
        }
        return tooltipRow(p.marker, p.name, formatValue(hass, p.data.amount, { decimals, unit: boxUnit(p.data.box) }));
      }
    },
    series: [{
      id: 's0',
      name: 'lcards-chord',
      type: 'chord',
      center: [box.x + box.width / 2, box.y + box.height / 2],
      radius: [outer * 0.9, outer],
      startAngle: 90,
      clockwise: true,
      padAngle: 3,
      minAngle: 2,
      emphasis: { focus: 'adjacency', lineStyle: { opacity: Math.min(1, Number(style.fill?.opacity ?? 0.45) + 0.3) } },
      itemStyle: { borderWidth: 0, borderRadius: 2 },
      // style.sankey.links.color, as the sankey (2026-12-18): gradient, source, target or one colour
      lineStyle: { color: linkColor, opacity: Number(style.fill?.opacity ?? 0.45), width: 0 },
      label: {
        show: showLabels,
        position: 'outside',
        color: text.foreground,
        fontFamily: text.fontFamily,
        fontSize: labelSize,
        formatter: (/** @type {any} */ p) => p.name
      },
      // boxes by place (an untracked box shares its name with others)
      data: nodes.map((b, n) => ({ id: `box-${b.i}`, name: b.name, value: b.value, amount: b.value, box: b.i, itemStyle: { color: boxColor(b, n) } })),
      links: links
        .filter((f) => place.has(f.from) && place.has(f.to))
        .map((f) => ({ source: place.get(f.from), target: place.get(f.to), value: f.value, flow: f }))
    }]
  };
}
