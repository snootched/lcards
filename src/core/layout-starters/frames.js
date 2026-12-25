/**
 * The frame starters: the dashboard gallery's screens with their content taken
 * out. Bars, elbows and block columns are placed; where a display, a list or a
 * group of controls stood there is a named, empty area for the user's cards.
 * The grids and cards are generated (frames-data.js, from
 * scripts/make-layout-frames.mjs); this file makes a starter of each.
 *
 * @module core/layout-starters/frames
 */
import { FRAMES } from './frames-data.js';

/** "a, b and c" @param {string[]} list */
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : list[0] ?? '');
/**
 * The frame's cards with its heading text replaced.
 * @param {any} frame @param {any} heading
 */
function cardsOf(frame, heading) {
  const text = typeof heading === 'string' && heading.trim() ? heading.trim().toUpperCase() : frame.heading;
  return JSON.parse(JSON.stringify(frame.cards), (key, value) => (key === 'content' && value === frame.heading && frame.heading ? text : value));
}

export const FRAME_STARTERS = FRAMES.map((/** @type {any} */ frame) => ({
  id: frame.id,
  kind: 'view',
  title: frame.title,
  summary: frame.summary,
  description: `${frame.summary}. The bars, elbows and blocks are placed, and the content areas are empty and named: ${words(frame.areas)}. Add your cards to them in the Layout tab or on the dashboard. A block column with a gap in it is a layout card of its own, with an area for a reading or a control. The frame is the Dashboard Gallery screen "${frame.title}" without its content.`,
  icon: frame.icon,
  gallery: frame.gallery,
  areas: frame.areas,
  params: frame.heading ? [{ key: 'heading', label: 'Heading', type: 'text', default: frame.heading, helper: 'The screen\'s title text, written in capitals' }] : [],
  /**
   * @param {Record<string, any>} [params]
   * @returns {{ view: Record<string, any>, card: Record<string, any> }}
   */
  build(params = {}) {
    const { height: _height, ...layout } = JSON.parse(JSON.stringify(frame.layout));
    return {
      view: { type: 'custom:lcards-layout-view', title: frame.title, layout: { height: 'calc(100dvh - var(--header-height, 56px))', ...layout }, cards: cardsOf(frame, params.heading) },
      card: { type: 'custom:lcards-layout-card', layout: { height: '720px', ...layout }, cards: cardsOf(frame, params.heading) }
    };
  }
}));
