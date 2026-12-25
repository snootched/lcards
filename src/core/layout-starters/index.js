/**
 * @fileoverview Layout starters: whole consoles the layout view and the layout
 * card editor copy into a dashboard. A starter asks a few questions once and
 * emits a layout of ordinary cards that the user owns from then on; nothing
 * refers back to the starter.
 *
 * A starter is `{ id, kind: 'console', title, summary, description, icon, params, build(params, context) }`.
 * `build` returns `{ view, card, console?, declaration? }`: a complete
 * `custom:lcards-layout-view` entry, the same composition as one
 * `custom:lcards-layout-card`, and for a console its id and the declaration
 * to send with `lcards/console/declare` (scope, and every key with its type
 * and default).
 *
 * Lazy: imported by the editors only.
 *
 * @module core/layout-starters
 */
import weatherConsole from './console-weather.js';

export const LAYOUT_STARTERS = [weatherConsole];

/** @param {string} id */
export const layoutStarterById = (id) => LAYOUT_STARTERS.find((s) => s.id === id) ?? null;

/**
 * A starter's parameters with the defaults filled in.
 * @param {{ params: { key: string, default: any }[] }} starter
 * @param {Record<string, any>} [typed]
 * @returns {Record<string, any>}
 */
export function layoutStarterParams(starter, typed = {}) {
  // (an emptied text field is an answer: no home entity, no layers)
  return Object.fromEntries(starter.params.map((p) => [p.key, typed[p.key] !== undefined ? typed[p.key] : p.default]));
}
