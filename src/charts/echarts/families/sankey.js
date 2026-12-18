/**
 * Sankey (energy flow), built the way Home Assistant's energy sankey is: each
 * source is a box (its name) as big as its amount (the latest value, or with
 * statistics the total over the window).
 *
 * - `part_of: <box>` puts it inside another box: a flow from that box to this
 *   one (an outlet part of the living room). A name no source has makes a
 *   box of its own, as big as what flows through it.
 * - `feeds: <box>` makes it a supply: a flow from this one into that box
 *   (grid and solar feed the house). Supplies stand on the left.
 * - Several boxes at the top (no part_of, nothing feeding them) are drawn
 *   under one total box (style.sankey.total_name); a supply with feeds: <that name>
 *   feeds the total, so everything at the top.
 * - A box with an amount of its own (a source, or one with supplies feeding
 *   it) whose parts add up to less shows the rest as untracked
 *   (style.sankey.untracked, style.sankey.untracked_name).
 * - style.sankey.levels (floor, area) puts top boxes under their area and
 *   floor in Home Assistant, without any part_of.
 * - style.sankey.orient, nodes (align, width, gap, color_by) and links (color,
 *   curveness) set the look: ECharts' orient, nodeAlign, nodeWidth, nodeGap, levels
 *   (colour by depth) and lineStyle.
 * - style.sankey.boxes names boxes without a source, for their own part_of
 *   or feeds (a room inside a floor).
 *
 * Flows that would close a loop are left out with a warning. Pure.
 *
 * @module charts/echarts/families/sankey
 */

import { textBasics, palette, tooltipBox, animationOption, seriesAmounts } from '../style.js';
import { tooltipRow } from '../tooltip.js';
import { formatValue } from '../../chart-format.js';
import { entityPlace } from './sunburst.js';

/** A part this much smaller than its box (or less) isn't worth an untracked box. */
const UNTRACKED_SHARE = 0.01;

/**
 * @typedef {{name: string, value: number, kind: 'source'|'box'|'total'|'untracked', index?: number}} SankeyBox
 * @typedef {{from: number, to: number, value: number, kind: 'part'|'feed'|'total'|'untracked', index?: number}} SankeyFlow
 */

/** @param {any} v */
const nameOf = (v) => (typeof v === 'string' ? v.trim() : '');

/**
 * The boxes and flows a sankey draws, and what is wrong with the setup.
 * @param {{series: Array<Record<string, any>>, amounts: number[], style?: Record<string, any>, hass?: any}} input
 * @returns {{boxes: SankeyBox[], flows: SankeyFlow[], warnings: string[], parentOf: Map<number, number>, feedsInto: Map<number, number[]>}}
 *   parentOf (child box -> the box it is part of) and feedsInto (box -> its supplies) give
 *   the studio's board its shape, empty boxes included
 */
export function sankeyFlows({ series, amounts, style = {}, hass }) {
  const opts = style.sankey ?? {};
  /** @type {string[]} */
  const levels = (Array.isArray(opts.levels) ? opts.levels : []).filter((/** @type {any} */ l) => l === 'floor' || l === 'area');
  const warnings = [];
  /** @type {SankeyBox[]} */
  const boxes = [];
  /** @type {Map<string, number>} box name (case kept) -> index */
  const byName = new Map();
  const boxAt = (/** @type {string} */ name, /** @type {SankeyBox['kind']} */ kind = 'box') => {
    if (!byName.has(name)) {
      byName.set(name, boxes.length);
      boxes.push({ name, value: 0, kind });
    }
    return /** @type {number} */ (byName.get(name));
  };
  /** @type {Map<number, number>} child box -> the box it is part of */
  const parentOf = new Map();
  /** @type {Map<number, number[]>} box -> the supplies feeding it */
  const feedsInto = new Map();
  /** Where each box's part_of / feeds came from (a source, a named box), for its flow */
  const partOrigin = new Map();

  // 1. every source with an amount is a box
  series.forEach((s, index) => {
    const name = nameOf(s.name);
    const value = amounts[index];
    if (!name || !(value > 0)) return;
    if (byName.has(name) && boxes[/** @type {number} */ (byName.get(name))].kind === 'source') {
      warnings.push(`Two series are both named "${name}": the second is left out. Give each series its own name.`);
      return;
    }
    const b = boxAt(name, 'source');
    boxes[b].kind = 'source';
    boxes[b].value = value;
    boxes[b].index = index;
  });

  /** Is `to` already above `from` (following part_of up)? Then from part_of to closes a loop. */
  const isAbove = (/** @type {number} */ box, /** @type {number} */ other) => {
    for (let b = parentOf.get(other), n = 0; b !== undefined && n < boxes.length; b = parentOf.get(b), n++) {
      if (b === box) return true;
    }
    return box === other;
  };
  const setPart = (/** @type {number} */ child, /** @type {string} */ parentName, /** @type {any} */ origin) => {
    const parent = boxAt(parentName);
    if (isAbove(child, parent)) {
      warnings.push(`"${boxes[child].name}" can't be part of "${parentName}": "${parentName}" is already part of it.`);
      return;
    }
    parentOf.set(child, parent);
    partOrigin.set(child, origin);
  };
  const setFeed = (/** @type {number} */ supply, /** @type {string} */ targetName) => {
    const target = boxAt(targetName);
    if (target === supply || isAbove(supply, target)) {
      warnings.push(`"${boxes[supply].name}" can't feed "${targetName}".`);
      return;
    }
    if (!feedsInto.has(target)) feedsInto.set(target, []);
    feedsInto.get(target)?.push(supply);
  };

  // 2. named boxes first (a room inside a floor), then the sources' own part_of / feeds
  for (const box of Array.isArray(opts.boxes) ? opts.boxes : []) {
    const name = nameOf(box?.name);
    if (!name) continue;
    const b = boxAt(name);
    if (nameOf(box.part_of)) setPart(b, nameOf(box.part_of), 'box');
    if (nameOf(box.feeds)) setFeed(b, nameOf(box.feeds));
  }
  series.forEach((s, index) => {
    const b = byName.get(nameOf(s.name));
    if (b === undefined || boxes[b].index !== index) return;
    if (nameOf(s.feeds)) setFeed(b, nameOf(s.feeds));
    else if (nameOf(s.part_of)) setPart(b, nameOf(s.part_of), index);
    else if (levels.length) {
      // its area and floor in Home Assistant, as boxes above it
      const place = /** @type {Record<string, string|undefined>} */ (entityPlace(hass, s.entity));
      let below = b;
      for (const level of ['area', 'floor'].filter((l) => levels.includes(l))) {
        const name = place[level];
        if (!name || parentOf.has(below)) break;
        setPart(below, name, 'level');
        below = /** @type {number} */ (byName.get(name));
      }
    }
  });

  // near-duplicate names (case or spaces) make two boxes where one was meant
  const seen = new Map();
  for (const box of boxes) {
    const key = box.name.toLowerCase().replace(/\s+/g, ' ');
    if (seen.has(key) && seen.get(key) !== box.name) warnings.push(`"${box.name}" and "${seen.get(key)}" are two different boxes: use one spelling.`);
    else seen.set(key, box.name);
  }

  // 3. several boxes at the top go under one total
  const supplies = new Set([...feedsInto.values()].flat());
  const tops = boxes.map((_, i) => i).filter((i) => !parentOf.has(i) && !feedsInto.has(i) && !supplies.has(i));
  let total = -1;
  // a supply that feeds the total (feeds: Total) feeds everything at the top: the total is
  // drawn even over one box
  const totalName = nameOf(opts.total_name) || 'Total';
  const totalFed = byName.has(totalName) && feedsInto.has(/** @type {number} */ (byName.get(totalName)));
  if (tops.length > 1 || (totalFed && tops.length > 0)) {
    total = boxAt(totalName, 'total');
    boxes[total].kind = 'total';
    for (const t of tops) parentOf.set(t, total);
  }

  // 4. what each box holds: its own amount, else what feeds it, else its parts
  const childrenOf = (/** @type {number} */ b) => [...parentOf.entries()].filter(([, p]) => p === b).map(([c]) => c);
  /** @type {Map<number, number>} */
  const held = new Map();
  const amountOf = (/** @type {number} */ b, depth = 0) => {
    if (held.has(b)) return /** @type {number} */ (held.get(b));
    let value = 0;
    if (boxes[b].kind === 'source') value = boxes[b].value;
    else if (depth < boxes.length) {
      const fed = (feedsInto.get(b) ?? []).reduce((sum, s) => sum + amountOf(s, depth + 1), 0);
      const parts = childrenOf(b).reduce((sum, c) => sum + amountOf(c, depth + 1), 0);
      value = Math.max(fed, parts);
    }
    held.set(b, value);
    boxes[b].value = value;
    return value;
  };
  boxes.forEach((_, b) => amountOf(b));

  /** @type {SankeyFlow[]} */
  const flows = [];
  for (const [target, list] of feedsInto) {
    for (const s of list) {
      if (boxes[s].value > 0) flows.push({ from: s, to: target, value: boxes[s].value, kind: 'feed', ...(boxes[s].index !== undefined && { index: boxes[s].index }) });
    }
  }
  for (const [child, parent] of parentOf) {
    if (boxes[child].value > 0) flows.push({ from: parent, to: child, value: boxes[child].value, kind: parent === total ? 'total' : 'part', ...(boxes[child].index !== undefined && { index: boxes[child].index }) });
  }

  // 5. the rest of a box its parts don't cover, and parts that add up to more
  const untracked = opts.untracked !== false;
  const untrackedName = nameOf(opts.untracked_name) || 'Untracked';
  for (let b = 0; b < boxes.length; b++) {
    const kids = childrenOf(b);
    // a total only adds up its parts, unless a supply feeds it
    if (!kids.length || (boxes[b].kind === 'total' && !feedsInto.has(b)) || boxes[b].kind === 'untracked') continue;
    const own = boxes[b].kind === 'source' ? boxes[b].value : (feedsInto.get(b) ?? []).reduce((sum, s) => sum + boxes[s].value, 0);
    if (!(own > 0)) continue;
    const parts = kids.reduce((sum, c) => sum + boxes[c].value, 0);
    const rest = own - parts;
    if (rest < 0 && -rest > own * UNTRACKED_SHARE) warnings.push(`The parts of "${boxes[b].name}" add up to more than it, so it has no untracked box.`);
    if (untracked && rest > own * UNTRACKED_SHARE) {
      const u = boxes.length;
      boxes.push({ name: untrackedName, value: rest, kind: 'untracked' });
      flows.push({ from: b, to: u, value: rest, kind: 'untracked' });
    }
  }

  return { boxes, flows, warnings, parentOf, feedsInto };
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
  const { boxes, flows } = sankeyFlows({ series, amounts, style, hass });
  // boxes no flow touches (a single source with nothing above or below) still show
  const shown = boxes.map((b, i) => ({ ...b, i })).filter((b) => b.value > 0 && (flows.some((f) => f.from === b.i || f.to === b.i) || b.kind === 'source'));
  const place = new Map(shown.map((b, n) => [b.i, n]));
  const colors = palette(ctx, Math.max(1, shown.length));
  const muted = color('var(--lcars-gray, #999999)');
  const unitOf = (/** @type {number|undefined} */ i) => (i === undefined ? undefined : series[i]?.unit);
  /** The unit of a box: its source's, else one of the sources under or feeding it */
  const boxUnit = (/** @type {number} */ b) => {
    if (boxes[b].index !== undefined) return unitOf(boxes[b].index);
    const flow = flows.find((f) => (f.from === b || f.to === b) && f.index !== undefined);
    return unitOf(flow?.index);
  };
  const decimals = style.yaxis?.decimals ?? null;
  // the last column's labels sit right of their boxes: keep room for the longest
  // (a box name such as "Kitchen Fridge Power" ran off the card), up to 40% of the width
  const labelSize = Number(style.data_labels?.font_size ?? text.fontSize);
  const labelText = (/** @type {{name: string, value: number}} */ b) => `${b.name}  ${formatValue(hass, b.value, { decimals: decimals ?? 0 })}`;
  const leaves = shown.filter((b) => !flows.some((f) => f.from === b.i && place.has(f.to)));
  const width = Number(ctx.size?.[0]) || 600;
  const longest = Math.max(0, ...leaves.map((b) => labelText(b).length));
  const right = Math.round(Math.min(width * 0.4, Math.max(48, longest * labelSize * 0.55 + 16)));
  // the look (style.sankey.orient, nodes, links; 2026-12-18)
  const look = style.sankey ?? {};
  const vertical = look.orient === 'vertical';
  const nodes = look.nodes ?? {};
  const links = look.links ?? {};
  const byDepth = nodes.color_by === 'depth';
  const clamp = (/** @type {any} */ v, /** @type {number} */ lo, /** @type {number} */ hi, /** @type {number} */ d) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
  };
  const linkColor = ['gradient', 'source', 'target'].includes(links.color) ? links.color : color(links.color, 'gradient');
  /** A box's own colour; by depth only a series' own colour and the untracked grey (the column's comes from levels) */
  const boxColor = (/** @type {any} */ b, /** @type {number} */ n) => {
    if (b.kind === 'untracked') return muted;
    const own = b.index !== undefined ? series[b.index]?.color : undefined;
    if (byDepth) return typeof own === 'string' ? color(own, undefined) : undefined;
    return typeof own === 'string' ? color(own, colors[n % colors.length]) : colors[n % colors.length];
  };
  // by depth: the palette in order from the first column
  const depthColors = byDepth ? palette(ctx, Math.max(1, shown.length)) : [];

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
        return tooltipRow(p.marker, p.name, formatValue(hass, p.value, { decimals, unit: boxUnit(p.data.box) }));
      }
    },
    series: [{
      id: 's0',
      name: 'lcards-sankey',
      type: 'sankey',
      // vertical: the labels sit under the boxes, so the room goes to the bottom
      ...(vertical
        ? { orient: 'vertical', left: 8, right: 8, top: 12, bottom: Math.round(labelSize * 1.6 + 12) }
        : { left: 8, right, top: 12, bottom: 12 }),
      nodeAlign: ['left', 'right', 'justify'].includes(nodes.align) ? nodes.align : 'justify',
      // vertical: a label that would run into its neighbour is left out (the box keeps its tooltip)
      ...(vertical && { labelLayout: { hideOverlap: true } }),
      nodeGap: clamp(nodes.gap, 0, 80, 12),
      nodeWidth: clamp(nodes.width, 2, 80, 18),
      draggable: false,
      layoutIterations: 32,
      emphasis: { focus: 'adjacency' },
      itemStyle: { borderWidth: 0, borderRadius: 4 },
      lineStyle: { color: linkColor, opacity: Number(style.fill?.opacity ?? 0.45), curveness: clamp(links.curveness, 0, 1, 0.5) },
      ...(byDepth && { levels: depthColors.map((c, depth) => ({ depth, itemStyle: { color: c } })) }),
      label: {
        show: style.data_labels?.show ?? true,
        color: text.foreground,
        fontFamily: text.fontFamily,
        fontSize: Number(style.data_labels?.font_size ?? text.fontSize),
        formatter: (/** @type {any} */ p) => labelText({ name: p.name, value: p.value }),
        // a label longer than the room left is cut short with an ellipsis (vertical: under its box)
        // vertical: each label gets its share of the width, by the boxes of the last row
        // (a fixed 140 px ran the small rooms' labels into each other)
        ...(vertical ? { position: 'bottom', width: Math.max(36, Math.floor((width - 16) / Math.max(1, leaves.length)) - 6) } : { width: right - 8 }),
        overflow: 'truncate'
      },
      // boxes by place (an untracked box shares its name with others), named for their label
      data: shown.map((b, n) => {
        const c = boxColor(b, n);
        return { id: `box-${b.i}`, name: b.name, value: b.value, box: b.i, ...(c !== undefined && { itemStyle: { color: c } }) };
      }),
      links: flows
        .filter((f) => place.has(f.from) && place.has(f.to))
        .map((f) => ({ source: place.get(f.from), target: place.get(f.to), value: f.value, flow: f }))
    }]
  };
}
