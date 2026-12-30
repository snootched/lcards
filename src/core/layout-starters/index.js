/**
 * @fileoverview Layout starters: whole layouts the Layout Studio (on a layout
 * card or a layout view) copies into a dashboard. A starter asks a few
 * questions once and emits a layout of ordinary cards that the user owns from
 * then on; nothing refers back to the starter.
 *
 * Two kinds. A `view` starter is a frame: a grid with its bars and elbows
 * placed and its content areas named and empty. A `console` starter is a
 * whole working screen: the cards, and the console keys they meet on.
 *
 * A starter is `{ id, kind, title, summary, description, icon, params, defaults?, build(params, context) }`.
 * - `params`: the questions, each `{ key, label, type, default, helper?, options?, domain? }`.
 *   `type` is `text`, `number`, `entity` (with `domain`) or `layers` (weather
 *   catalogue layer ids: a list, or a comma list as text); `options` makes a dropdown.
 * - `defaults({ hass, catalogue, areas, consoleId, places })`: answers read from the installation (the
 *   home's longitude, the enabled layers, a console id nobody uses), over each param's `default`.
 * - `build` returns `{ view, card, console?, declaration? }`: a complete
 *   `custom:lcards-layout-view` entry, the same composition as one
 *   `custom:lcards-layout-card`, and for a console its id and the declaration
 *   to send with `lcards/console/declare` (scope, and every key with its type
 *   and default).
 *
 * Lazy: imported by the Layout Studio only.
 *
 * @module core/layout-starters
 */
/**
 * A place of LCARdS Config as a starter's questions read it: its name, its first weather entity ('' for none)
 * how many sources it links, and the name of the place whose weather it shows when it has none of its own.
 * @typedef {{ id: string, name: string, weather: string, sources: number, near?: string }} KnownPlace
 */
import weatherConsole from './console-weather.js';
import { FRAME_STARTERS } from './frames.js';

export const LAYOUT_STARTERS = [...FRAME_STARTERS, weatherConsole];

/**
 * The places of LCARdS Config, as a starter reads them.
 * @param {{ places: { id: string, name: string }[], resolve: (id: string) => any, near?: (id: string) => any } | null | undefined} service - the places service
 * @returns {KnownPlace[]}
 */
export const knownPlaces = (service) => (service?.places ?? []).map((p) => {
  const sources = service?.resolve(p.id)?.sources ?? [];
  const from = service?.near?.(p.id)?.name;
  return { id: p.id, name: p.name, weather: sources.find((/** @type {any} */ s) => s.weather)?.weather ?? '', sources: sources.length, ...(from ? { near: from } : {}) };
});

/** @param {string} id */
export const layoutStarterById = (id) => LAYOUT_STARTERS.find((s) => s.id === id) ?? null;

/** The gallery's groups, in order */
export const LAYOUT_STARTER_KINDS = /** @type {const} */ ([
  { kind: 'console', header: 'Consoles', icon: 'mdi:monitor-dashboard', hint: 'A whole working screen: its cards, and the wiring between them.' },
  { kind: 'view', header: 'Frames', icon: 'mdi:view-dashboard-outline', hint: 'An empty LCARS frame: bars and elbows placed, content areas named and ready for your cards.' }
]);

/**
 * A starter's parameters with the defaults filled in: each param's own, then
 * what the installation says (`context`), then what was typed.
 * @param {{ params: { key: string, default: any }[], defaults?: (context: any) => Record<string, any> }} starter
 * @param {Record<string, any>} [typed]
 * @param {{ hass?: any, catalogue?: any, places?: KnownPlace[] }} [context]
 * @returns {Record<string, any>}
 */
export function layoutStarterParams(starter, typed = {}, context) {
  const found = context && starter.defaults ? starter.defaults(context) : {};
  // (an emptied text field is an answer: no home entity, no layers)
  return Object.fromEntries(starter.params.map((p) => [p.key, typed[p.key] !== undefined ? typed[p.key] : found[p.key] !== undefined ? found[p.key] : p.default]));
}

/**
 * A starter's result as the config of what is being edited: the starter's grid
 * and cards in place of the current ones, with the console its grid's own
 * settings read; everything else the card or view holds (its place in a view,
 * its title and path, its theme) stays.
 * @param {Record<string, any>} current - the layout card or layout view config
 * @param {{ view: Record<string, any>, card: Record<string, any> }} built
 * @param {'card' | 'view'} target
 * @returns {Record<string, any>}
 */
export function applyLayoutStarter(current, built, target) {
  const from = target === 'view' ? built.view : built.card;
  // (the console the starter's own layout reads, for areas that follow a key, and its return to rest come and go with its grid)
  const { layout: _layout, cards: _cards, console: _console, reset_after: _reset, reset_keys: _keys, ...own } = current ?? {};
  return {
    ...(target === 'card' && from.id && !own.id ? { id: from.id } : {}), ...own, type: own.type ?? from.type,
    ...(from.console ? { console: from.console } : {}), ...(from.reset_after ? { reset_after: from.reset_after } : {}),
    // (and the keys that return: without them every key the layout's areas follow would, one key of a selection alone)
    ...(from.reset_after && from.reset_keys ? { reset_keys: from.reset_keys } : {}),
    layout: from.layout, cards: from.cards
  };
}
