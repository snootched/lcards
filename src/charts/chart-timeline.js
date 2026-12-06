/**
 * rangeBar timeline: each source is a row, each run of one state a bar in that
 * state's colour, labelled with the state. Colours: the source's `color` (one
 * colour, or a state colour map: exact state, active / inactive /
 * unavailable / unknown, default), else Home Assistant's timeline colours
 * (theme state colours, then graph colours; utils/ha-state-color.js). Pure:
 * entity states, CSS variables, colour resolution and state text come in
 * through the context.
 *
 * @module charts/chart-timeline
 */

import { visibleRuns, rangeLabel } from './chart-state-runs.js';
import { createTimelineColorer, stateClass } from '../utils/ha-state-color.js';
import { stateKeyFor } from '../utils/state-color-resolver.js';

/**
 * @typedef {Object} TimelineContext
 * @property {(entityId: string) => (import('../utils/ha-state-color.js').StateObj|null)} stateObjFor - An entity's state object now
 * @property {(state: string, stateObj?: import('../utils/ha-state-color.js').StateObj|null) => string} colorer - Home Assistant's timeline colours
 * @property {(value: string) => string} resolve - A configured colour made concrete (SVG fill)
 * @property {(stateObj: any, state: string) => string} formatState - State text for labels and the tooltip
 */

/**
 * A context for docs demos and tests: CSS variables from the document root,
 * colours as written, raw state text.
 * @param {Partial<TimelineContext> & { readVar?: (name: string) => string }} [overrides]
 * @returns {TimelineContext}
 */
export function defaultTimelineContext(overrides = {}) {
  const readVar = overrides.readVar ?? ((name) => (typeof document !== 'undefined' && typeof getComputedStyle === 'function'
    ? getComputedStyle(document.documentElement).getPropertyValue(name)
    : ''));
  return {
    stateObjFor: () => null,
    colorer: createTimelineColorer(readVar),
    resolve: (value) => value,
    formatState: (_stateObj, state) => state,
    ...overrides
  };
}

/**
 * An entity's state object from the context, or a bare one (its domain still
 * picks Home Assistant's colours) when the entity is not loaded.
 * @param {string|undefined} entityId
 * @param {TimelineContext} ctx
 * @returns {import('../utils/ha-state-color.js').StateObj|null}
 */
function entityStateObj(entityId, ctx) {
  if (!entityId) return null;
  return ctx.stateObjFor(entityId) ?? { entity_id: entityId, attributes: {} };
}

/**
 * The bar colour for one state of a source.
 * @param {Object} series - Normalised series (its `color`: a colour or a state map)
 * @param {string} state
 * @param {import('../utils/ha-state-color.js').StateObj|null} stateObj
 * @param {TimelineContext} ctx
 * @returns {string}
 */
export function timelineColor(series, state, stateObj, ctx) {
  const configured = series.color;
  if (typeof configured === 'string' && configured) return ctx.resolve(configured);
  if (configured && typeof configured === 'object') {
    const key = stateKeyFor({ actualState: state, classifiedState: stateClass(stateObj, state), colorConfig: configured });
    if (key !== null) return ctx.resolve(configured[key]);
  }
  // a range of a number (above:50) has no state colour of its own: the active one (the
  // dark default was hard to see behind a line, walkthrough 3)
  if (rangeLabel(state) !== null) return ctx.resolve('var(--state-active-color, var(--lcars-orange, #ff9900))');
  return ctx.colorer(state, stateObj);
}

/**
 * rangeBar rows: one per source, its runs (bars) named after the source. Each
 * run carries the state and its text for the label and tooltip.
 * @param {Object} args
 * @param {Array<Object>} args.series - Normalised series, `name` resolved
 * @param {Array<Array<{t: number, v: any}>|undefined>} args.points - Points per series (text states)
 * @param {TimelineContext} args.ctx
 * @returns {Array<{name: string, runs: Array<{start: number, end: number, color: string, state: string, label: string}>}>}
 */
export function buildTimelineSeries({ series, points, ctx }) {
  return series.map((s, index) => {
    const stateObj = entityStateObj(s.entity, ctx);
    const runs = visibleRuns(points[index] ?? [], s, stateObj);
    return {
      name: s.name,
      runs: runs.map((run) => ({
        start: run.start,
        end: run.end,
        color: timelineColor(s, run.state, stateObj, ctx),
        state: run.state,
        label: rangeLabel(run.state) ?? (ctx.formatState(stateObj, run.state) || run.state)
      }))
    };
  });
}

/**
 * A duration as Home Assistant's timeline tooltip writes it, largest units
 * first: "2 h 5 min", "45 s".
 * @param {number} ms
 * @returns {string}
 */
export function formatRunDuration(ms) {
  const total = Math.max(0, Math.round(ms / 1000));
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const parts = [];
  if (d) parts.push(`${d} d`);
  if (h) parts.push(`${h} h`);
  if (m && !d) parts.push(`${m} min`);
  if (s && !d && !h) parts.push(`${s} s`);
  return parts.join(' ') || '0 s';
}

/** Band opacity when a band sets none. */
export const STATE_BAND_OPACITY = 0.2;

/**
 * State bands: each band's runs (active ones by default) as x ranges behind
 * every series, coloured as timeline bars are, optionally labelled with the
 * state. Fully transparent states draw nothing. Engine-neutral: the chart
 * family turns runs into shaded areas.
 * @param {Object} args
 * @param {Array<Object>} args.bands - From normalizeStateBands()
 * @param {Array<Array<{t: number, v: any}>|undefined>} args.points - Text points per band (wall clock already applied)
 * @param {TimelineContext} args.ctx
 * @returns {Array<{start: number, end: number, color: string, opacity: number, label?: string}>}
 */
export function buildBandRuns({ bands, points, ctx }) {
  return bands.flatMap((band, index) => {
    const stateObj = entityStateObj(band.entity, ctx);
    return visibleRuns(points[index] ?? [], band, stateObj).flatMap((run) => {
      const color = timelineColor(band, run.state, stateObj, ctx);
      if (!color || color === 'transparent') return [];
      return [{
        start: run.start,
        end: run.end,
        color,
        opacity: band.opacity ?? STATE_BAND_OPACITY,
        ...(band.label && { label: rangeLabel(run.state) ?? (ctx.formatState(stateObj, run.state) || run.state) })
      }];
    });
  });
}
