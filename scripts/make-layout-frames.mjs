#!/usr/bin/env node
/**
 * make-layout-frames.mjs: writes src/core/layout-starters/frames-data.js, the
 * frame starters of the Layout Studio, from the dashboard gallery's screens
 * (doc/gallery/dashboards/*.yaml), so a frame is the gallery screen with its
 * content taken out.
 *
 * Of each screen's top-level cards: an elbow, a button, and a layout card that
 * holds mostly bars and blocks (panel and text buttons, elbows) stay, without
 * their entities and actions (what else such a card held leaves a gap); every other card (a display, a chart, a list,
 * gauges, a group of controls) becomes a named, empty area of the grid. FRAMES
 * below names those areas and gives each frame its gallery text.
 *
 *   node scripts/make-layout-frames.mjs          # write the file
 *   node scripts/make-layout-frames.mjs --check  # exit 1 when the file is stale
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

const OUT = fileURLToPath(new URL('../src/core/layout-starters/frames-data.js', import.meta.url));
const GALLERY = new URL('../doc/gallery/dashboards/', import.meta.url);

/**
 * The frames: gallery file, the starter's text, and the names of its content areas in the
 * order the content cards come in the file (a name used twice joins cards stacked in one place;
 * `{ name, column, row }` places an area by hand where the card's own box is not free, and
 * `extra` adds areas no card stood in).
 */
const FRAMES = [
  { file: 'classic-bracket', title: 'Classic: bracket', icon: 'mdi:code-brackets', summary: 'A top and a lower sweep around a display, a sidebar, a lower strip', areas: ['display', 'readings', 'gauges', 'controls'] },
  { file: 'classic-console', title: 'Classic: sweep console', icon: 'mdi:console', summary: 'Two sweeps meeting in the middle: controls left, a display right', areas: ['controls', 'display'] },
  { file: 'classic-data', title: 'Classic: data screen', icon: 'mdi:table-large', summary: 'A code block and buttons over a double sweep, a wide display below', areas: ['codes', 'upper', 'upper', { name: 'display', column: '2 / 6', row: '6' }], extra: [{ name: 'band', column: '3 / 6', row: '5' }] },
  { file: 'classic-list', title: 'Classic: list', icon: 'mdi:format-list-bulleted', summary: 'A double sweep over a long list, a control strip at the bottom', areas: ['numbers', 'list', 'controls'] },
  { file: 'classic-wings', title: 'Classic: wings', icon: 'mdi:arrow-expand-horizontal', summary: 'Mirrored sweeps left and right, a wing of controls each side of the centre', areas: ['lwing', 'rwing'] },
  { file: 'picard-console', title: 'Picard: display over controls', icon: 'mdi:monitor-dashboard', summary: 'A pill column, a block column, a display with a control strip under it', areas: ['pills', 'strip'] },
  { file: 'picard-display', title: 'Picard: display with side columns', icon: 'mdi:monitor', summary: 'A wide display on top, gauges, tabs and flags below, a pill column', areas: ['gauges', 'centre', 'pills'] },
  { file: 'picard-operations', title: 'Picard: operations', icon: 'mdi:chart-timeline-variant', summary: 'Thin sweeps around a display, readings right, tabs and a lower row', areas: ['display', 'display', 'display', 'tabs', 'pills'] },
  { file: 'picard-portrait', title: 'Picard: portrait panel', icon: 'mdi:cellphone', summary: 'A tall panel for a phone or a narrow wall display', areas: ['display', 'list', 'pills', 'tabs'] },
  { file: 'picard-split', title: 'Picard: split screen', icon: 'mdi:view-split-horizontal', summary: 'Two screens, one over the other, joined by a double sweep', areas: ['pills', 'display', 'tabs'] }
];

const BLOCK_PRESETS = new Set(['panel-light', 'panel-dark', 'panel-flagged', 'text-only', 'capped', 'bar-label-left', 'bar-label-right', 'bar-label-center']);
const kind = (c) => String(c.type).replace('custom:lcards-', '');
/** A bar or a block: an elbow, or a panel or text button (one that followed a helper in the gallery is a plain block here) */
const isBlock = (c) => kind(c) === 'elbow' || (kind(c) === 'button' && BLOCK_PRESETS.has(c.preset ?? ''));
/**
 * Part of the frame: a block, or a layout card that is mostly blocks (a block column with a
 * reading or a control in it: the blocks stay, the rest leaves a gap in its own grid). A card
 * shown only in some state is content.
 */
const isFrame = (c) => !c.visibility && (isBlock(c) || (kind(c) === 'layout-card' && (c.cards ?? []).length > 0 && c.cards.filter(isFrame).length / c.cards.length >= 0.6));
const dynamic = (v) => typeof v === 'string' && /\{|\[\[\[/.test(v);

/** A frame card without what tied it to the gallery's entities: no entity, no actions, no text or colour that follows a state */
function plain(card) {
  const out = {};
  for (const [k, v] of Object.entries(card)) {
    if (k === 'entity' || k === 'triggers_update' || k === 'rules' || k === 'data_sources' || k === 'animations' || /_action$/.test(k)) continue;
    if (k === 'text' && v && typeof v === 'object') {
      const text = Object.fromEntries(Object.entries(v).filter(([, f]) => !(f && typeof f === 'object' && dynamic(f.content))));
      if (Object.keys(text).length) out.text = text;
    } else out[k] = v;
  }
  // a block column that held a reading or a control: the blocks stay, the gap is a named area of its own grid
  if (kind(card) === 'layout-card') Object.assign(out, emptied(card, [], 'slot').node);
  return out;
}

/** "2 / 4" or "3" or "1 / -1" as [first track, last track], 1-based, inclusive */
function span(value, count) {
  const [a, b] = String(value).split('/').map((s) => Number(s.trim()));
  const end = (n) => (n < 0 ? count + 2 + n : n);
  return [end(a), (b === undefined || Number.isNaN(b) ? end(a) + 1 : end(b)) - 1];
}
/** Track count of a template: repeat(n, x) counts n */
const tracks = (tpl) => String(tpl).replace(/minmax\([^()]*\)/g, 'M').replace(/repeat\(\s*(\d+)\s*,\s*([^()]*)\)/g, (_, n, x) => Array(Number(n)).fill(x.trim()).join(' ')).trim().split(/\s+/).length;

/**
 * A layout (a view, or a nested layout card) with its content cards taken out: each becomes a
 * named area of the grid, where its place can be worked out.
 * @param {any} node - holds `layout` and `cards`
 * @param {string[]} names - area names for the content cards, in order
 * @param {string} fallback - the name where `names` runs out (numbered from the second)
 */
function emptied(node, names, fallback, strict = false) {
  const layout = { ...node.layout };
  const cols = tracks(layout['grid-template-columns'] ?? '1fr'), rows = tracks(layout['grid-template-rows'] ?? '1fr');
  const had = typeof layout['grid-template-areas'] === 'string';
  const matrix = had
    ? [...layout['grid-template-areas'].matchAll(/"([^"]*)"/g)].map((m) => m[1].trim().split(/\s+/))
    : Array.from({ length: rows }, () => Array(cols).fill('.'));
  const cards = [];
  const areas = [];
  let n = 0;
  for (const card of node.cards ?? []) {
    if (isFrame(card)) { cards.push(plain(card)); continue; }
    const given = names[n];
    const vl = typeof given === 'object' ? { 'grid-column': given.column, 'grid-row': given.row } : card.view_layout ?? {};
    const name = (typeof given === 'object' ? given.name : given) ?? (n - names.length ? `${fallback}_${n - names.length + 1}` : fallback);
    n++;
    if (vl['grid-area'] && had && typeof given !== 'object') {
      // the screen already names this place: the frame calls it what FRAMES says
      for (const row of matrix) for (let i = 0; i < row.length; i++) if (row[i] === vl['grid-area']) row[i] = name;
    } else if (vl['grid-column'] && vl['grid-row']) {
      const [c0, c1] = span(vl['grid-column'], cols), [r0, r1] = span(vl['grid-row'], rows);
      // only free cells: a card that overlapped a named place in the gallery gets what is left of its box
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (matrix[r - 1]?.[c - 1] === '.' || matrix[r - 1]?.[c - 1] === name) matrix[r - 1][c - 1] = name;
      const at = matrix.flatMap((row, r) => row.map((v, c) => (v === name ? [r, c] : null)).filter(Boolean));
      const rs = at.map(([r]) => r), cs = at.map(([, c]) => c);
      const box = at.length && (Math.max(...rs) - Math.min(...rs) + 1) * (Math.max(...cs) - Math.min(...cs) + 1) === at.length;
      if (!box) {
        // the view's areas are named by hand, so say so; in a block column the gap simply stays unnamed
        if (strict) throw new Error(`${name}: not a rectangle of free cells (${JSON.stringify(matrix)})`);
        for (const [r, c] of at) if (!areas.includes(name)) matrix[r][c] = '.';
        continue;
      }
    } else continue;
    if (!areas.includes(name)) areas.push(name);
  }
  if (areas.length || had) layout['grid-template-areas'] = matrix.map((row) => `"${row.join(' ')}"`).join('\n');
  return { node: { layout, cards }, areas, count: n };
}

function frame(def) {
  const view = yaml.load(readFileSync(new URL(`${def.file}.yaml`, GALLERY), 'utf8')).views[0];
  // (areas no card stood in are placed as cards that are not part of the frame)
  const extra = (def.extra ?? []).map((e) => ({ type: 'extra', view_layout: { 'grid-column': e.column, 'grid-row': e.row } }));
  const { node, areas, count } = emptied({ ...view, cards: [...view.cards, ...extra] }, [...def.areas, ...(def.extra ?? []).map((e) => e.name)], 'content', true);
  if (process.argv.includes('--list')) console.log(def.file, view.cards.filter((c) => !isFrame(c)).map((c) => `${kind(c)}@${c.view_layout?.['grid-area'] ?? `${c.view_layout?.['grid-column']}|${c.view_layout?.['grid-row']}`}`).join('  '));
  else if (count !== def.areas.length + extra.length) throw new Error(`${def.file}: ${count} content cards, ${def.areas.length} names in FRAMES`);
  // the screen's title: its largest text, which the starter asks for
  let heading = { size: 0, text: '' };
  const walk = (cards) => cards.forEach((c) => {
    for (const f of Object.values(c.text ?? {})) if (f && typeof f.content === 'string' && (f.font_size ?? 0) > heading.size) heading = { size: f.font_size, text: f.content };
    if (c.cards) walk(c.cards);
  });
  walk(node.cards);
  return { id: `frame_${def.file.replace(/-/g, '_')}`, heading: heading.text, title: def.title, icon: def.icon, summary: def.summary, gallery: def.file, areas, layout: node.layout, cards: node.cards };
}

const text = `/**
 * The frame starters' grids and cards. Generated by scripts/make-layout-frames.mjs from the
 * dashboard gallery (doc/gallery/dashboards/): do not edit by hand, run the script.
 */
/* eslint-disable */
export const FRAMES = [
${FRAMES.map((f) => JSON.stringify(frame(f))).join(',\n')}
];
`;

if (process.argv.includes('--check')) {
  if (!existsSync(OUT) || readFileSync(OUT, 'utf8') !== text) { console.error('src/core/layout-starters/frames-data.js is stale: run node scripts/make-layout-frames.mjs'); process.exit(1); }
  console.log('frames-data.js is current');
} else {
  writeFileSync(OUT, text);
  console.log(`wrote ${OUT} (${Math.round(text.length / 1024)} KB)`);
}
