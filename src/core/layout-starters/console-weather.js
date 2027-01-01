/**
 * The weather console: a globe with live weather layers as the main viewer, a rail of
 * controls beside it, a timeline under it, and three drawers that open as tracks of the
 * layout (the layers, the selected place's readings and chart on the timeline's hours, the
 * tapped alert), as one layout of ordinary cards. At rest every drawer is closed and the
 * selected place's name and temperature stand over the map, read from across a room. With an
 * area feed it also draws alert areas on the globe and the regional map, with an ALERTS button
 * and a drawer for the tapped one (`alert.*`, kept on the display); with geo_location
 * sources, lightning or other events as dots, with a LIGHTNING button.
 *
 * Everything it emits is plain config the user owns afterwards. Controls and
 * the globe meet through a console (`console: <id>`): a layer's button toggles
 * `layer.<id>.on` (fields and overlays alike), a slider writes
 * `layer.<id>.opacity`, the timeline writes `time.offset_h`, and the globe's
 * layers and clock follow those keys. Each place has a reticle on the globe:
 * a tap on one writes `place`, `place.weather` and `place.name` (and `place.point`, the
 * point the maps centre on), and the local
 * panel's cards take their entity from `place.weather` (`entity_key`). The same defaults go into the console's
 * declaration and into every binding, so the console also works on a page
 * with no integration.
 *
 * Pure: the catalogue comes in as a parameter (the Studio reads it from the
 * weather layer service), so node tests build and check every console.
 *
 * @module core/layout-starters/console-weather
 */

import { AREA_COLORS } from '../astrometrics/names.js';
import { ENTRANCE_LABELS } from '../../views/layout-entrance-labels.js';

/** The Earth's radius in scene units */
const R = 20;
/** A play step, ms: an hour of the timeline */
const PLAY_INTERVAL = 250;
/** PLAY's speed on a fresh display, hours a second (an hour every PLAY_INTERVAL) */
const PLAY_RATE = 4;
// The console's colours are the theme's own roles, so it changes with the theme as the rest of the dashboard does
// (the maintainer, 2026-12-29): the main structure, the second tone, the accent, and the dark structure
const ON = 'theme:colors.card.buttonOn';
/** The rail's blocks, a block at rest, and small words on the page (bright enough for them in every HA-LCARS theme) */
const OFF = 'var(--lcars-ui-secondary, var(--lcards-gray-medium-light))';
/** The frame: the sweep and the header's bars */
const SWEEP = 'var(--lcars-ui-primary, var(--lcards-gray))';
/** The other tone of the structure: what was observed on the timeline */
const MID = 'var(--lcars-ui-primary, var(--lcards-gray))';
/** A count's cell beside a block's name, and a dark control (a step, a switch that is off) */
const DARK = 'theme:colors.card.topColor';
/** A map's sea, land and names are its ground, as the black behind a tile is, and grey in every theme; its borders and roads are in the theme's accent */
const GROUND = 'var(--lcards-gray-medium-light)';
const MAP_GREYS = {
  land: { color: `color-mix(in srgb, ${GROUND} 10%, black)` },
  water: { color: GROUND, fill: `color-mix(in srgb, ${GROUND} 25%, black)` },
  rivers: { color: GROUND }, states: { color: 'var(--lcards-gray)' }, names: { color: GROUND }
};
/** What asks for attention: an alert in force. This, the severities and the selected place's orange stay as they are in an alert mode (`base()`): they say something of their own */
const ALERT = 'base(colors.status.error)';
/**
 * An alert's colour by its severity, as the map draws its area: the yellow, orange and red a weather
 * service names it with (the maintainer, 2026-12-28), and the resting colour for one without a level.
 * @param {string} key - the console key that holds the severity (0 to 3) @param {string} [none] - the colour while there is no alert
 */
const bySeverity = (key, none = AREA_COLORS[0]) => ({ map_range: { key, 'above:2.5': AREA_COLORS[3], 'between:1.5:2.5': AREA_COLORS[2], 'between:0.5:1.5': AREA_COLORS[1], 'below:0.5': AREA_COLORS[0], default: none } });
/** How wide the bar on a place's tile is while an alert is over the place, px */
const ALERT_BAR = 6;
/** A button inside the content area that is not the chosen one (a view, a span, a switch that is off): nearly the page's own background. What only shows data has none: it stands on the page (the maintainer, 2026-12-30) */
const DEEP = 'color-mix(in srgb, var(--lcards-gray-medium-dark) 38%, var(--primary-background-color, black))';
/** The ways the Place deck shows the selected place, in the order of their buttons: the first is the one a display opens on */
const VIEWS = ['forecast', 'charts', 'history', 'compare', 'sky'];
/** The effects a piece of the console can come on with: the layout entrance's presets, by the names the Layout Studio's own Entrance section has for them */
const ENTRANCE_EFFECTS = /** @type {[string, string][]} */ (Object.entries(ENTRANCE_LABELS));
/**
 * The pieces of the console that can come on with an effect of their own, as the Starter lists them.
 * `whole`: it comes on in one piece (its cells together); the others one cell after another.
 * `at`: the cards (ids without the console's) that show where the piece is; `plays`: the layout cards whose
 * entrance is the piece's, or `within` a layout the cards it is played `on`; `opens`: the key that opens its drawer.
 * @type {{ id: string, label: string, group: 'open' | 'drawer' | 'deck', whole?: boolean, at: string[], plays?: string[], within?: string, on?: string[], opens?: Record<string, any> }[]}
 */
export const CONSOLE_PIECES = [
  { id: 'header', label: 'Header', group: 'open', whole: true, at: ['header'], plays: ['header'] },
  { id: 'rail', label: 'Rail', group: 'open', at: ['rail'], plays: ['rail', 'corner'] },
  { id: 'map', label: 'Map', group: 'open', whole: true, at: ['globe'], within: '', on: ['globe'] },
  { id: 'timeline', label: 'Timeline', group: 'open', whole: true, at: ['timeline'], within: 'time', on: ['timeline'] },
  { id: 'timeline_buttons', label: 'Timeline buttons', group: 'open', at: ['transport'], plays: ['transport'] },
  { id: 'layers', label: 'LAYERS rows', group: 'drawer', at: ['layers'], plays: ['layers'], opens: { 'drawer.layers': true } },
  { id: 'marks', label: 'MARKS rows', group: 'drawer', at: ['marks'], plays: ['marks'], opens: { 'drawer.marks': true } },
  { id: 'alerts', label: 'ALERTS rows', group: 'drawer', at: ['alert_list'], plays: ['alert_list'], opens: { 'drawer.alert': true } },
  { id: 'deck_top', label: 'Places and views', group: 'deck', at: ['deck_top'], plays: ['strip', 'views'], opens: { 'drawer.place': true } },
  { id: 'deck_tiles', label: 'Tiles of a view', group: 'deck', at: ['reading_views'], plays: ['readings', 'day_tiles', 'picks', 'sky_tiles'], opens: { 'drawer.place': true } },
  { id: 'deck_large', label: 'Large part of a view', group: 'deck', at: ['charts'], plays: ['charts'], opens: { 'drawer.place': true } }
];
/** What the Starter's list calls its three groups of pieces */
export const PIECE_GROUPS = { open: 'When the console opens', drawer: 'When a drawer opens', deck: 'The place deck' };
/** The sets of effects the Starter offers in one answer: what each piece comes on with (a piece not named: none) @type {Record<string, Record<string, string>>} */
const ENTRANCE_SETS = {
  none: {},
  // (everything fades, each piece in one)
  quiet: { header: 'fade', rail: 'fade', map: 'fade', timeline: 'fade', timeline_buttons: 'fade', deck_top: 'fade', deck_tiles: 'fade', deck_large: 'fade' },
  // (the large parts fade up, the buttons come on one after another: a console powering up. A drawer slides open and
  // its rows switch on then: the user's pick, 2027-01-01)
  powering_up: { header: 'fade', rail: 'crt', map: 'fade', timeline: 'fade', timeline_buttons: 'crt', layers: 'crt', marks: 'crt', alerts: 'crt', deck_top: 'crt', deck_tiles: 'crt', deck_large: 'fade' }
};
const ENTRANCE_SET = 'powering_up';
/** How long a piece takes to have all its cells started, ms, and the most between two of them */
const PIECE_MS = 450, PIECE_STEP = 30;
/**
 * What each piece comes on with, from the answers: the set, or the answers piece by piece.
 * @param {Record<string, any>} params
 * @returns {Record<string, { preset: string, together: boolean } | null>} null: the piece is simply there
 */
export function consoleEntrances(params) {
  const set = params?.entrances === 'own' || ENTRANCE_SETS[params?.entrances] ? String(params.entrances) : ENTRANCE_SET;
  const chosen = set === 'own' ? (params.entrance_pieces && typeof params.entrance_pieces === 'object' ? params.entrance_pieces : {}) : ENTRANCE_SETS[set];
  return Object.fromEntries(CONSOLE_PIECES.map((piece) => {
    const preset = ENTRANCE_EFFECTS.some(([value]) => value === chosen[piece.id]) ? String(chosen[piece.id]) : '';
    return [piece.id, preset ? { preset, together: set === 'quiet' || piece.whole === true } : null];
  }));
}
/** What a set fills the pieces in with (the Starter shows them when the answer goes to "Your own") @param {unknown} set @returns {Record<string, string>} */
export const entranceSet = (set) => Object.fromEntries(CONSOLE_PIECES.map((piece) => [piece.id, (ENTRANCE_SETS[String(set)] ?? ENTRANCE_SETS[ENTRANCE_SET])[piece.id] ?? 'none']));
/**
 * The console's cards and grid with the pieces' entrances.
 * Every piece is a layout of its own, or the one card of its layout, so a layout's one effect is enough: a piece's
 * layout gets `layout.entrance`, and the layout above gives its cell a turn (or leaves it out, `skip`). When the
 * console opens the view's own entrance plays the pieces in turn, the large parts first; a layout with an entrance
 * of its own comes on with that one at its turn (LayoutEntrance).
 * @param {any[]} cards @param {Record<string, any>} layout - the view's @param {string} id - the console
 * @param {ReturnType<typeof consoleEntrances>} come
 * @returns {{ cards: any[], layout: Record<string, any> }}
 */
function withEntrances(cards, layout, id, come) {
  const cells = (/** @type {any} */ c) => new Set((c.cards ?? []).map((/** @type {any} */ k, /** @type {number} */ i) => k.view_layout?.['grid-area'] ?? `#${i}`)).size;
  /** A layout card with its piece's entrance @param {any} c @param {{ preset: string, together: boolean } | null} how @param {Record<string, any>} [more] */
  const on = (c, how, more = {}) => (how ? { ...c, layout: { ...c.layout, entrance: { preset: how.preset, order: 'reading', step: how.together ? 0 : Math.max(4, Math.min(PIECE_STEP, Math.round(PIECE_MS / Math.max(1, cells(c))))), ...more } } } : c);
  const cell = (/** @type {any} */ c, /** @type {Record<string, any>} */ entrance) => ({ ...c, view_layout: { ...c.view_layout, entrance } });
  const views = come.deck_tiles || come.deck_large;
  /** @type {Record<string, (c: any) => any>} */
  const edits = {
    header: (c) => on(c, come.header), rail: (c) => on(c, come.rail), corner: (c) => on(c, come.rail && { ...come.rail, together: true }),
    // (the line and its buttons are the two cells of one layout: each has its turn there, or is simply there)
    transport: (c) => (come.timeline || come.timeline_buttons ? cell(on(c, come.timeline_buttons), come.timeline_buttons ? { order: 2 } : { skip: true }) : c),
    timeline: (c) => (come.timeline || come.timeline_buttons ? cell(c, come.timeline ? { order: 1 } : { skip: true }) : c),
    // (the line first, then its buttons; the effect is the line's, the only card of this layout that is not a layout)
    time: (c) => (come.timeline || come.timeline_buttons ? { ...c, layout: { ...c.layout, entrance: { preset: come.timeline?.preset ?? 'fade', order: 'reading', step: 150 } } } : c),
    layers: (c) => on(c, come.layers), marks: (c) => on(c, come.marks), alert_list: (c) => on(c, come.alerts),
    strip: (c) => on(c, come.deck_top), views: (c) => on(c, come.deck_top),
    readings: (c) => on(c, come.deck_tiles), day_tiles: (c) => on(c, come.deck_tiles), picks: (c) => on(c, come.deck_tiles), sky_tiles: (c) => on(c, come.deck_tiles),
    // A view that comes on with an effect is there at once (no glide), its tiles in turn and its large part in one piece
    // (a layout that does not glide plays its entrance for an area of its own that opens)
    reading_views: (c) => (views ? { ...c, layout: { ...c.layout, glide_changes: false } } : c),
    charts: (c) => (views ? { ...c, layout: { ...c.layout, glide_changes: false, ...(come.deck_large ? { entrance: { preset: come.deck_large.preset, order: 'reading', step: 0 } } : {}) } } : c)
  };
  const edit = (/** @type {any[]} */ list) => list.map((c) => {
    const own = typeof c?.id === 'string' && c.id.startsWith(`${id}_`) ? edits[c.id.slice(id.length + 1)] : null;
    const next = Array.isArray(c?.cards) ? { ...c, cards: edit(c.cards) } : c;
    return own ? own(next) : next;
  });
  let made = edit(cards);
  // The console opening: the large parts first, then the buttons. Everything else is simply there (a drawer's own
  // cells come on when it opens, told by the layout above)
  const opening = { header: come.header ? 1 : 0, globe: come.map ? 2 : 0, time: come.timeline || come.timeline_buttons ? 3 : 0, rail: come.rail ? 4 : 0 };
  if (!Object.values(opening).some(Boolean)) return { cards: made, layout };
  const named = new Set(String(layout['grid-template-areas'] ?? '').match(/[A-Za-z_][\w-]*/g) ?? []);
  const areas = { ...(layout.areas ?? {}) };
  for (const name of named) areas[name] = { ...(areas[name] ?? {}), entrance: opening[/** @type {keyof typeof opening} */ (name)] ? { order: opening[/** @type {keyof typeof opening} */ (name)] } : { skip: true } };
  made = made.map((c) => (c?.view_layout?.['grid-area'] ? c : cell(c, { skip: true })));
  return { cards: made, layout: { ...layout, areas, entrance: { preset: come.map?.preset ?? 'fade', order: 'reading', step: 90 } } };
}
/** The views' names, as the Starter's question offers them */
const VIEW_LABELS = /** @type {Record<string, string>} */ ({ forecast: 'Forecast: the days ahead', charts: 'Charts: readings on the timeline\'s hours', history: 'History: a reading over the week behind', compare: 'Compare: a reading at every place', sky: 'Sky: the sun, the moon and the night' });
/** How many days FORECAST has a column for: as far as a weather service's daily forecast goes */
const FORECAST_DAYS = 8;

/**
 * The views of the Place deck asked for, in their order: names of VIEWS from a list or a comma list
 * (unknown names are left out). None: all of them, a deck has a view.
 * @param {any} typed
 * @returns {string[]}
 */
export function consoleViews(typed) {
  const list = Array.isArray(typed) ? typed : String(typed ?? '').split(/[,\s]+/);
  const names = [...new Set(list.map((n) => String(n).trim().toLowerCase()).filter((n) => VIEWS.includes(n)))];
  return names.length ? names : [...VIEWS];
}

/** How many days FORECAST shows: the number asked for, 1 to 14 @param {any} typed @returns {number} */
export function consoleDays(typed) {
  const n = Math.round(Number(typed));
  return typed !== '' && typed !== null && typed !== undefined && Number.isFinite(n) && n >= 1 ? Math.min(14, n) : FORECAST_DAYS;
}
/** The readings FORECAST always shows, whatever is switched on: the high and the low, and the rain */
const IN_FORECAST = new Set(['temperature', 'precipitation_chance', 'precipitation']);
/** The bar at the left of what shows data (a reading, a place, an instrument), lit while it is chosen, px */
const SIDE_BAR = 5;
/** Where the words beside that bar start: the padding of a field at the left, px */
const BESIDE = { left: SIDE_BAR + 8 };
/** A darker tone of the lit colour: the source's cell of a layer that is on */
const LIT_CELL = 'color-mix(in srgb, var(--lcars-ui-tertiary, var(--lcards-gray-medium-light)) 55%, var(--primary-background-color, black))';
/** Text on a dark block or tile */
const LIGHT = 'var(--primary-text-color)';
/** A selected place's reticle: an orange that stands off a map drawn in the lit colour (the maintainer, 2026-12-27) */
const MARK = 'base(var(--lcars-orange, var(--lcards-orange-medium)))';
/** The console's one title, the selected place in the header: the theme's own text colour (the maintainer, 2027-01-01: the place is the title, as the references have one; a yellow was tried and taken back the same day) */
const TITLE = LIGHT;
/** How thick the line from a point to its card is, px */
const LEAD = 5;
/** The page's own background: a name's plate on the map, and the text on a selected (orange) one */
// (with black beside it, as the pointers at the map's edge have: under HA-LCARS the variable alone is not
// usable inside the map's labels, and a plate without it is see-through)
const PAGE = 'var(--primary-background-color, black)';
/** What a card on the map stands on: a dark smoke, the map faintly through it (the maintainer, 2026-12-30) */
const SMOKE = 'alpha(var(--primary-background-color, black), 0.8)';
/** How many late layers and feeds the header has room for */
const LATE = 3;
/** What shows data: its values on the page itself, with a bar at its left @param {any} color - the bar's */
const onPage = (color) => ({ card: { color: { background: PAGE } }, border: { width: { top: 0, right: 0, bottom: 0, left: SIDE_BAR }, radius: 0, color } });
/** The text on each block: the partner a theme gives with the role's colour, dark on a light block and light on a dark one */
const INKS = new Map([
  [ON, 'var(--lcars-ui-tertiary-text, black)'], [OFF, 'var(--lcars-ui-secondary-text, black)'], [DARK, `var(--lcars-card-top-text, ${LIGHT})`],
  [LIT_CELL, LIGHT], [ALERT, 'black']
]);
/**
 * The text colour for a background: a colour, or a map of them by a key or a state.
 * @param {any} background @returns {any} undefined where a colour in it is none of the console's blocks
 */
function inkOn(background) {
  if (typeof background === 'string') return INKS.get(background);
  if (!background || typeof background !== 'object') return undefined;
  /** @type {Record<string, any>} */
  const ink = {};
  for (const [k, v] of Object.entries(background)) {
    ink[k] = k === 'key' ? v : inkOn(v);
    if (ink[k] === undefined) return undefined;
  }
  return ink;
}
/** The words on the console's blocks in the colour that goes with each block; a word with a colour that says something keeps it @param {any[]} cards @returns {any[]} */
function inked(cards) {
  const plain = (/** @type {any} */ c) => c === undefined || c === LIGHT || c === PAGE || (!!c && typeof c === 'object' && Object.entries(c).every(([k, v]) => k === 'key' || plain(v)));
  return cards.map((card) => {
    const on = inkOn(card.style?.card?.color?.background);
    const text = card.text && Object.fromEntries(Object.entries(card.text).map(([name, field]) => {
      const color = field?.background !== undefined ? inkOn(field.background) : on;
      return [name, color !== undefined && field.show !== false && plain(field.color) ? { ...field, color } : field];
    }));
    return { ...card, ...(text ? { text } : {}), ...(Array.isArray(card.cards) ? { cards: inked(card.cards) } : {}) };
  });
}
/** What a plate's icon says: this is the spot (a place), this is where they are now (a person, a device) */
const PLACE_ICON = 'mdi:map-marker', TRACKER_ICON = 'mdi:crosshairs-gps';
/**
 * A name on the map (a place's, a tracker's): on a plate, so it reads over any map. Dark with light
 * text; the selected one in the selected orange with dark text, the bar label of the rest of the console
 * (the maintainer picked this from sheet 15, 2026-12-28).
 * @param {string} position @param {string} icon @returns {Record<string, any>}
 */
// (`icon`: in a cell of its own at the plate's left, the icon area of the console's buttons: light on a dark plate, dark on the selected one's)
const plate = (position, icon) => ({ label: { position, icon, background: { default: PAGE, selected: MARK }, background_padding: 5, background_radius: 0, color: { default: LIGHT, selected: PAGE } } });
/**
 * The spans the console's timeline offers, in hours from now [back, ahead], and the ruler's
 * marks for each (hours between the named marks, and between the small ones). The buttons write
 * the span's name to `time.span`; the timeline's range, the chart's window and PLAY follow it.
 */
export const SPANS = /** @type {const} */ ({
  '24h': { label: '24 H', from: -6, to: 18, major: 3, minor: 1 },
  '3d': { label: '3 D', from: -24, to: 48, major: 24, minor: 6 },
  '10d': { label: '10 D', from: -48, to: 192, major: 24, minor: 12 }
});
/** The span a console opens on */
export const SPAN = '3d';
/**
 * The readings the place deck can offer, by name (the starter's `readings` picks some,
 * in its own order): the weather entity's attribute, whether its chart is on to begin with, and how
 * it is drawn. Each is a switch that shows its value at the timeline's time and puts its chart on
 * the timeline's axis. `recorded: false`: Home Assistant keeps no record of it, only a forecast.
 * `chart`: its name over its chart, where the tile's is short. `scale`: its lowest and highest value.
 */
export const READINGS = /** @type {const} */ ({
  temperature: { label: 'Temperature', attribute: 'temperature', on: true },
  precipitation_chance: { label: 'Precip chance', chart: 'Chance of precipitation', attribute: 'precipitation_probability', on: true, type: 'column', recorded: false, scale: [0, 100] },
  precipitation: { label: 'Precipitation', attribute: 'precipitation', type: 'column', recorded: false },
  wind: { label: 'Wind', attribute: 'wind_speed', on: true, direction: 'wind_bearing' },
  humidity: { label: 'Humidity', attribute: 'humidity' },
  pressure: { label: 'Pressure', attribute: 'pressure' },
  cloud: { label: 'Cloud', attribute: 'cloud_coverage' },
  feels_like: { label: 'Feels like', attribute: 'apparent_temperature' },
  uv: { label: 'UV index', attribute: 'uv_index', type: 'blocks', scale: [0, 11] },
  dew_point: { label: 'Dew point', attribute: 'dew_point' },
  gusts: { label: 'Gusts', attribute: 'wind_gust_speed' },
  visibility: { label: 'Visibility', attribute: 'visibility' },
  air_quality: { label: 'Air quality', attribute: 'air_quality', type: 'blocks' },
  rain_rate: { label: 'Rain rate', attribute: 'rain_rate' },
  snow_rate: { label: 'Snow rate', attribute: 'snow_rate' }
});
/** What a tap on a reading writes where one is shown at a time: a week of a smooth one is a landscape, of a jumpy one a skyline @param {keyof typeof READINGS} name */
const readingShown = (name) => ({
  'deck.reading': READINGS[name].attribute, 'deck.reading.name': String(/** @type {any} */ (READINGS[name]).chart ?? READINGS[name].label).toUpperCase(),
  'deck.reading.form': JUMPY.has(name) ? 'skyline' : 'landscape',
  // (what HISTORY says of each day beside it: its low to its high, or for what falls the most it was)
  'deck.reading.days': FALLS.has(name) ? 'highest' : 'range',
});
/** Readings of what falls: most days have none, so a day's lowest value says nothing */
const FALLS = new Set(['precipitation_chance', 'precipitation', 'rain_rate', 'snow_rate']);
/** Readings that jump from hour to hour */
const JUMPY = new Set(['precipitation_chance', 'precipitation', 'wind', 'gusts', 'rain_rate', 'snow_rate', 'uv', 'air_quality']);
/** How a reading is written: the places after the point, and its unit (one of the weather entity's unit attributes, or the unit itself) */
const READING_FORMAT = /** @type {Record<string, [number, string]>} */ ({
  temperature: [1, 'temperature_unit'], apparent_temperature: [1, 'temperature_unit'], dew_point: [1, 'temperature_unit'],
  wind_speed: [0, 'wind_speed_unit'], wind_gust_speed: [0, 'wind_speed_unit'], pressure: [0, 'pressure_unit'],
  precipitation: [1, 'precipitation_unit'], humidity: [0, '%'], cloud_coverage: [0, '%'], uv_index: [0, ''], precipitation_probability: [0, '%'],
  visibility: [0, 'visibility_unit'], air_quality: [1, ''], rain_rate: [1, 'precipitation_rate_unit'], snow_rate: [1, 'precipitation_rate_unit']
});
/** The way the wind blows from, as a compass point (nothing where the entity does not say) */
const WIND_FROM = "[[[ const b = entity && entity.attributes ? entity.attributes.wind_bearing : null; if (b === undefined || b === null || b === '') return ''; return Number.isFinite(Number(b)) ? ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round((((Number(b) % 360) + 360) % 360) / 45) % 8] : String(b); ]]]";
/** The readings a deck has unless the starter is told otherwise */
const READINGS_DEFAULT = 'temperature, feels_like, precipitation_chance, precipitation, wind, humidity, pressure, cloud';
/** px of the frame round a place's card where it has the forecast in words */
const FRAME = 4;
/** How many entities of a place's own the column at LOCAL has a tile for (what `state_key` names) */
const OWN_TILES = 8;
/** What the tile of a place's own entity says: its name, and its state as Home Assistant writes it (nothing while the place has none for the slot) */
const OWN_NAME = "[[[ return entity ? String(entity.attributes.friendly_name || entity.entity_id).toUpperCase() : ''; ]]]";
const OWN_STATE = "[[[ if (!entity) return ''; return hass && hass.formatEntityState ? hass.formatEntityState(entity) : String(entity.state); ]]]";
/** The readings that have an instrument at LOCAL @type {Set<string>} */
const AT_LOCAL = new Set(['wind', 'pressure', 'air_quality']);
/** The time to the next sunrise or sunset, from the timeline's time */
const SUN_IN = "[[[ const a = entity && entity.attributes ? entity.attributes : {}; const t = Date.now() + (config.forecast ? Number(config.forecast.offset) || 0 : 0) * 3600000; const up = Date.parse(a.next_rising) || Infinity, down = Date.parse(a.next_setting) || Infinity; const next = Math.min(up, down); if (next === Infinity) return ''; const mins = Math.max(0, Math.round((next - t) / 60000)); return (up < down ? 'RISES' : 'SETS') + ' IN ' + (mins >= 60 ? Math.floor(mins / 60) + ' h ' : '') + (mins % 60) + (mins >= 60 ? '' : ' min'); ]]]";
/** Which way the pressure goes, where the place says (falling, rising, steady) */
const TENDENCY = "[[[ const t = String(entity && entity.attributes ? entity.attributes.pressure_tendency || '' : '').toLowerCase(); return t.startsWith('fall') ? '▼' : t.startsWith('ris') ? '▲' : t.startsWith('stead') ? '▸' : ''; ]]]";

/**
 * The readings asked for, in their order: names of READINGS from a list or a comma list
 * (hyphens and spaces read as underscores; unknown names are left out).
 * @param {any} typed
 * @returns {(keyof typeof READINGS)[]}
 */
export function consoleReadings(typed) {
  const list = Array.isArray(typed) ? typed : String(typed ?? '').split(',');
  const names = list.map((n) => String(n).trim().toLowerCase().replace(/[\s-]+/g, '_')).filter((n) => Object.prototype.hasOwnProperty.call(READINGS, n));
  return /** @type {(keyof typeof READINGS)[]} */ ([...new Set(names)]);
}

/** A source's short name on a layer's row (the built-in sources; another one's id, in words) */
const SOURCE_SHORT = /** @type {Record<string, string>} */ ({ nasa_gibs: 'NASA', eccc: 'ECCC', live_cloud_maps: 'EUMETSAT', cloudy_marble: 'MARBLE', alerts_canada: 'ECCC' });
/** @param {string} id - a source or feed id @returns {string} */
export const sourceShort = (id) => SOURCE_SHORT[id] ?? String(id ?? '').replace(/_/g, ' ').toUpperCase();
/** A layer's name on its row and in LAYER TIMES: without the detail or the area at its end (`Radar, North America` is Radar, `Radar, snow, North America` is Radar, snow) @param {string} name */
export const layerShort = (name) => { const parts = String(name ?? '').split(','); return parts.slice(0, Math.max(1, parts.length - 1)).join(','); };

/**
 * The people and devices a console follows, from a list or a comma list of entity ids (person and
 * device tracker entities): each with an id and a name from the entity's own id.
 * @param {any} typed
 * @returns {{ id: string, entity: string, name: string }[]}
 */
export function consoleTrackers(typed) {
  const list = Array.isArray(typed) ? typed : String(typed ?? '').split(/[,\s]+/);
  const out = [];
  const seen = new Set();
  for (const written of list) {
    const entity = String(written ?? '').trim().toLowerCase();
    if (!/^(person|device_tracker)\.[a-z0-9_]+$/.test(entity) || seen.has(entity)) continue;
    seen.add(entity);
    const object = entity.split('.')[1];
    out.push({ id: object.slice(0, 32), entity, name: object.replace(/_/g, ' ').toUpperCase() });
  }
  return out;
}

/**
 * The zones the street map marks beside the places: `zone.*` entity ids from a list or a comma
 * list, each once, without the ones named in `not` (the places' own entities).
 * @param {any} typed @param {string[]} [not]
 * @returns {{ id: string, entity: string, name: string }[]}
 */
export function consoleZones(typed, not = []) {
  const list = Array.isArray(typed) ? typed : String(typed ?? '').split(/[,\s]+/);
  const out = [];
  const seen = new Set(not);
  for (const written of list) {
    const entity = String(written ?? '').trim().toLowerCase();
    if (!/^zone\.[a-z0-9_]+$/.test(entity) || seen.has(entity)) continue;
    seen.add(entity);
    const object = entity.split('.')[1];
    out.push({ id: object.slice(0, 32), entity, name: object.replace(/_/g, ' ').toUpperCase() });
  }
  return out;
}

/**
 * A place's own instruments beside its street map: entity ids from a list or a comma list, each once.
 * @param {any} typed
 * @returns {{ id: string, entity: string, name: string }[]}
 */
export function consoleInstruments(typed) {
  const list = Array.isArray(typed) ? typed : String(typed ?? '').split(/[,\s]+/);
  const out = [];
  const seen = new Set();
  for (const written of list) {
    const entity = String(written ?? '').trim().toLowerCase();
    if (!/^[a-z0-9_]+\.[a-z0-9_]+$/.test(entity) || seen.has(entity)) continue;
    seen.add(entity);
    out.push({ id: entity.replace('.', '_').slice(0, 48), entity, name: entity.split('.')[1].replace(/_/g, ' ').toUpperCase() });
  }
  return out;
}

/** How wide the street map of the local level is, km */
const LOCAL_SPAN = 8;
/** How far the rings round the place reach on the street map, km (a ring each kilometre) */
const LOCAL_RINGS = 3;
/** A mile, in kilometres */
const MILE = 1.609344;
/**
 * The range rings of the local level: two distances from the selected place, in kilometres or
 * miles. Fewer than two typed, or nothing that is a distance: 1 and 3 km, 1 and 2 miles. A ring
 * stays inside the street map (LOCAL_SPAN across), and its name says the distance it is drawn at.
 * @param {any} typed - two numbers ("1, 3")
 * @param {any} unit - 'km' or 'mi'
 * @returns {{ near: number, far: number, words: [string, string] }} the distances in kilometres, and each ring's name
 */
export function consoleRings(typed, unit) {
  const miles = unit === 'mi';
  const most = (LOCAL_SPAN * 0.45) / (miles ? MILE : 1);
  const given = (Array.isArray(typed) ? typed : String(typed ?? '').split(/[,;\s]+/)).map(Number).filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b);
  const [near, far] = (given.length >= 2 && given[0] !== given[1] ? [given[0], given[given.length - 1]] : miles ? [1, 2] : [1, LOCAL_RINGS]).map((n) => Math.round(Math.min(n, most) * 100) / 100);
  const word = (/** @type {number} */ n) => `${n} ${miles ? 'mi' : 'km'}`;
  return { near: near * (miles ? MILE : 1), far: far * (miles ? MILE : 1), words: [word(near), word(far)] };
}
/** The most event dots a map draws (the object's own limit): the rail's count says no more than this */
const EVENTS_MAX = 1000;
/** The colours of the sources of events, in the order the sources are given: theme colours, the first the map's orange */
const EVENT_COLORS = [MARK, 'var(--lcars-yellow, var(--lcards-yellow-medium))', 'var(--lcars-violet, var(--lcards-blue-medium))', 'var(--lcars-green, var(--lcards-blue-light))', 'var(--lcars-peach, var(--lcards-orange-light))'];
/** What the known sources of events are, whose they are, and the glyph that marks one: [name, short name, shape] */
const EVENT_SOURCES = /** @type {Record<string, [string, string, string]>} */ ({
  blitzortung: ['LIGHTNING', 'BLITZ', 'bolt'], usgs_earthquakes_feed: ['EARTHQUAKES', 'USGS', 'rings'], gdacs: ['DISASTERS', 'GDACS', 'triangle'], geonetnz_quakes: ['EARTHQUAKES', 'GEONET', 'rings'],
  nsw_rural_fire_service_feed: ['FIRES', 'NSW RFS', 'flame'], qld_bushfire: ['FIRES', 'QLD', 'flame'], ign_sismologia: ['EARTHQUAKES', 'IGN', 'rings']
});
/** The icon that stands for a glyph on a source's row of the marks drawer */
const SHAPE_ICONS = /** @type {Record<string, string>} */ ({ dot: 'mdi:circle', bolt: 'mdi:flash', rings: 'mdi:record-circle-outline', flame: 'mdi:fire', diamond: 'mdi:rhombus', triangle: 'mdi:triangle', square: 'mdi:square' });
/**
 * A source of events in words and its mark: a known one by what it is; another by its id, with a
 * glyph when the id says what it is (lightning, a quake, a fire) and a dot when it does not.
 * @param {string} source - the geo_location entities' source
 * @returns {{ name: string, short: string, shape: string }}
 */
export function eventLook(source) {
  const known = EVENT_SOURCES[source];
  const words = String(source ?? '').replace(/_/g, ' ').toUpperCase();
  if (known) return { name: known[0], short: known[1], shape: known[2] };
  const shape = /lightning|blitz/.test(source) ? 'bolt' : /quake|seism/.test(source) ? 'rings' : /fire/.test(source) ? 'flame' : 'dot';
  return { name: words, short: words.split(' ')[0] ?? '', shape };
}

/** A catalogue layer id as written: lowercase, hyphens as underscores @param {any} id @returns {string} */
const clean = (id) => (typeof id === 'string' ? id.trim().toLowerCase().replace(/-/g, '_') : '');
/** Hours in an ISO 8601 duration (days and hours), 0 when there is none @param {any} text */
const hours = (text) => {
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/.exec(typeof text === 'string' ? text : '');
  return m ? (Number(m[1]) || 0) * 24 + (Number(m[2]) || 0) + (Number(m[3]) || 0) / 60 : 0;
};

/**
 * The layers a console is built for, from the ids asked for and the catalogue: each with its
 * kind, name and default opacity, and how far its source reaches back and ahead (hours).
 * An id the catalogue does not have is left out; with no catalogue every id is an overlay.
 * @param {any} ids - a list, or a comma list as text
 * @param {any} catalogue - the weather catalogue (`layers.<id>`), or null
 * @returns {{ id: string, name: string, kind: 'field' | 'overlay', opacity: number, back: number, ahead: number, source: string, enabled: boolean }[]}
 */
export function consoleLayers(ids, catalogue) {
  const asked = [...new Set((Array.isArray(ids) ? ids : String(ids ?? '').split(/[,\s]+/)).map(clean).filter(Boolean))];
  const known = catalogue?.layers ?? null;
  const aliases = /** @type {Record<string, string>} */ ({});
  for (const [id, l] of Object.entries(known ?? {})) for (const a of /** @type {any} */ (l).aliases ?? []) aliases[a] ??= id;
  const out = [];
  const seen = new Set();
  for (const written of asked) {
    const id = known ? (known[written] ? written : aliases[written]) : written;
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const layer = known?.[id];
    const feed = layer?.sources?.find((/** @type {any} */ f) => f.source === layer.source) ?? layer?.sources?.[0] ?? layer ?? {};
    const time = feed.time ?? {};
    out.push({
      id,
      name: String(layer?.name ?? id.replace(/_/g, ' ')),
      kind: layer?.kind === 'field' ? /** @type {const} */ ('field') : /** @type {const} */ ('overlay'),
      opacity: typeof layer?.default_opacity === 'number' ? layer.default_opacity : 1,
      // what a display can scroll back to is what the cache keeps; ahead is the forecast's reach
      back: hours(feed.history),
      ahead: time.mode === 'forecast' ? hours(time.future) : 0,
      // the source it is built for (the one selected, else the first): its short name stands on the layer's row
      source: String(feed.source ?? layer?.source ?? ''),
      // whether the integration has it switched on (as the catalogue said when the console was built)
      enabled: layer?.enabled === true
    });
  }
  return out;
}

/**
 * What `place.weather` holds for a place with no weather entity. Not an entity id, so the
 * panel's cards have no entity; and not "no value", which would return the key to its
 * declared default (the first place's weather).
 */
export const NO_WEATHER = 'none';
/** What `place.weather` holds for a place of LCARdS Config without a weather entity: its cards read the place, not this */
export const PLACE_WEATHER = 'place';
/** What `place.weather` holds for a place @param {{ central?: boolean, weather: string }} p @returns {string} */
const weatherKey = (p) => p.weather || (p.central ? PLACE_WEATHER : NO_WEATHER);
/** A name in a JavaScript template of a card or a point of a place: as LCARdS Config has it now, else as it was @param {{ id: string, name: string, central?: boolean }} p @param {string} [before] */
const placeName = (p, before = '') => (p.central
  ? `[[[ return ${JSON.stringify(before)} + (entity && entity.entity_id === 'weather.place_${p.id}' ? String(entity.attributes.friendly_name) : ${JSON.stringify(p.name)}).toUpperCase(); ]]]`
  : `${before}${p.name.toUpperCase()}`);
/**
 * (JavaScript, a template) the name beside a mark of the map. A place's or a tracker's card says the name itself, so the mark
 * does not while its card shows; on the globe places near each other are one spot and their names piled up, so there only the
 * selected one has its name, or every one of them while PLACE NAMES is on.
 * @param {string} name - what the name is: a text, or a template of its own ([[[ ]]])
 * @param {{ selected: string, card: string, names?: string | null }} when - scripts: the mark is the selected one, its card shows; and on the globe every name shows
 */
const markName = (name, { selected, card, names = null }) => {
  const own = /^\[\[\[([\s\S]*)\]\]\]$/.exec(name);
  const says = own ? own[1] : ` return ${JSON.stringify(name)}; `;
  return `[[[ const sel = ${selected}, card = sel && ${card}; if (${names ? `!(${names}) && (!sel || card)` : 'card'}) return '';${says}]]]`;
};
/** The selected place's name, on a card that follows the place's key: a place of LCARdS Config as it is called now, another one as its reticle wrote it */
const SELECTED_NAME = "(entity && String(entity.entity_id).startsWith('weather.place_') ? String(entity.attributes.friendly_name).toUpperCase() : '{console:place.name}')";
/**
 * (JavaScript) a console key's value as text, for a script that works with it: the tokens of a text are filled in
 * after its scripts have run. The token in the comment is what the card follows the key by.
 * @param {string} key
 */
const keyText = (key) => `String(window.lcards?.core?.consoleStateService?.get(config.console, '${key}') ?? '' /* {console:${key}} */)`;
/**
 * (JavaScript) a count as text: `-` while it is not known (an alert feed that never answered, a time before now,
 * of which no alerts are recorded, and a display whose map has not counted yet). A 0 is a count.
 * @param {string} key
 */
const countText = (key) => `(${keyText(key)} || '-')`;
/** The display's time zone at the timeline's time, as people write it (EST, CET), else as an offset */
const ZONE = `[[[ const at = new Date(Date.now() + (Number(${keyText('time.offset_h')}) || 0) * 3600000); const names = ['en-US', 'en-GB', 'en-AU'].map((l) => new Intl.DateTimeFormat(l, { timeZoneName: 'short' }).formatToParts(at).find((p) => p.type === 'timeZoneName')?.value ?? ''); return names.find((n) => /^[A-Z]{2,5}$/.test(n)) ?? names[0]; ]]]`;
/** (JavaScript) the timeline stands before now, by more than a clock's few minutes */
const BEFORE_NOW = `(Number(${keyText('time.offset_h')}) < -0.1)`;
/**
 * (JavaScript) a weather entity's condition in words. On some page loads Home Assistant's own state words never
 * arrive (two of its translation answers land together, seen with 2026.12) and it gives the bare state back:
 * partlycloudy, clear-night. Those are then written as words here.
 */
const SKY = "((w) => w === entity.state ? w.replace('partlycloudy', 'partly cloudy').replace(/[-_]/g, ' ') : w)(hass && hass.formatEntityState ? hass.formatEntityState(entity) : String(entity.state))";
/** The sky at a place of LCARdS Config, and whose weather it is when the place borrows it from the nearest one */
const PLACE_SKY = "[[[ if (!entity) return ''; const a = entity.attributes || {}; const near = a.nearest_place ? String(a.nearest_place).toUpperCase() + ', ' + a.nearest_distance + ' ' + a.distance_unit : ''; const sky = entity.state === 'unavailable' ? (near || a.source || (config.forecast && config.forecast.offset) ? 'NO VALUE FOR THIS TIME' : 'NOTHING LINKED') : entity.state === 'unknown' ? '' : (" + SKY + ").toUpperCase(); return [sky, near].filter(Boolean).join(' · '); ]]]";
/** What the readings are: observed when and by whom, recorded, or forecast by whom; and whose weather a place that moves shows */
const PLACE_STATUS = "[[[ if (!entity || !String(entity.entity_id).startsWith('weather.place_')) return ''; const a = entity.attributes || {}; const offset = config.forecast ? Number(config.forecast.offset) || 0 : 0; const near = a.nearest_place ? String(a.nearest_place).toUpperCase() + ', ' + a.nearest_distance + ' ' + a.distance_unit : ''; if (entity.state === 'unavailable') return offset > 0 ? 'NO FORECAST FOR THIS TIME' : offset < 0 ? 'NOTHING RECORDED AT THIS TIME' : 'NOTHING LINKED TO THIS PLACE'; const at = a.observed && !Number.isNaN(Date.parse(a.observed)) ? new Date(a.observed).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) : ''; const by = near ? '' : (offset === 0 && a.station) || a.source || ''; return [(offset > 0 ? 'FORECAST' : offset < 0 ? 'RECORDED' : at ? 'OBSERVED ' + at : 'NOW'), by].filter(Boolean).join(' · ').toUpperCase() + (near ? ' · ' + near : ''); ]]]";

/**
 * A reading as a card writes it: the weather entity's attribute, rounded as a display reads it
 * (a temperature to a tenth, a wind or a pressure to a whole number) with its unit, the wind with
 * the way it blows from (9 km/h NW); or `-` where there is none: no weather entity for the place,
 * no forecast for the timeline's time, or an attribute the entity does not report.
 * @param {string} attribute @param {boolean} [from] - with the way the wind blows from @param {string} [none] - what it says without a value @returns {string} a JavaScript template
 */
export const readingText = (attribute, from = true, none = '-') => {
  const [digits, unit] = READING_FORMAT[attribute] ?? [1, ''];
  // (a unit is one of the entity's own unit attributes, or written here; inches of mercury keep two places)
  return `[[[ const at = entity && entity.attributes ? entity.attributes : null; const a = at ? at['${attribute}'] : undefined; if (a === undefined || a === null || a === '') return '${none}'; const n = Number(a); if (!Number.isFinite(n)) return String(a); const unit = ${unit.endsWith('_unit') ? `at['${unit}'] || ''` : `'${unit}'`}; const places = unit === 'inHg' ? 2 : ${digits}; const lang = hass && hass.locale && hass.locale.language ? hass.locale.language : undefined; let text = n.toLocaleString(lang, { maximumFractionDigits: places }) + (unit === '%' ? '%' : unit ? ' ' + unit : '');${attribute === 'wind_speed' && from ? " const b = at.wind_bearing; if (b !== undefined && b !== null && b !== '') text += ' ' + (Number.isFinite(Number(b)) ? ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round((((Number(b) % 360) + 360) % 360) / 45) % 8] : String(b));" : ''} return text; ]]]`;
};

/** An entity id @param {any} v @returns {string} */
const entityId = (v) => (typeof v === 'string' && /^[a-z0-9_]+\.[a-z0-9_]+$/.test(v.trim()) ? v.trim() : '');

/**
 * The places a console is built for: each an entity with a latitude and longitude
 * or typed coordinates, with a name and, when it has one, a weather entity. A row
 * with neither an entity nor coordinates is left out. Ids come from the names and
 * are unique.
 * A row that is `{ place: <id> }` is a place of LCARdS Config (`central`): the cards read it by its id, so they
 * follow whatever is changed there. `known` says its name and first weather entity now; without it (a tool that
 * has no Home Assistant) the id stands in for the name.
 * @param {any} list - a list of `{ entity?, latitude?, longitude?, name?, weather?, instruments? }` or `{ place }`, or the same as JSON text
 * @param {import('./index.js').KnownPlace[]} [known] - the places of LCARdS Config
 * @returns {{ id: string, name: string, central?: boolean, entity: string, latitude: number | null, longitude: number | null, weather: string, instruments: ReturnType<typeof consoleInstruments> }[]}
 */
export function consolePlaces(list, known = []) {
  let rows = list;
  if (typeof rows === 'string') {
    try { rows = JSON.parse(rows); } catch { rows = []; }
  }
  if (!Array.isArray(rows)) return [];
  const out = [];
  const central = (/** @type {any} */ row) => (typeof row?.place === 'string' && /^[a-z0-9_]{1,64}$/.test(row.place.trim()) ? row.place.trim() : '');
  // (the places of LCARdS Config keep their own ids; beside them the others' begin with own_, so that a place
  // made there later never answers for one of these)
  const used = new Set(rows.map(central).filter(Boolean));
  const own = used.size ? 'own_' : '';
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const at = central(row);
    if (at) {
      if (out.some((p) => p.central && p.id === at)) continue;
      const now = known.find((p) => p.id === at);
      out.push({ id: at, name: now?.name ?? at.replace(/_/g, ' ').replace(/\b[a-z]/g, (c) => c.toUpperCase()), central: true, entity: '', latitude: null, longitude: null, weather: now?.weather ?? '', instruments: [] });
      continue;
    }
    const entity = entityId(row.entity);
    const num = (/** @type {any} */ v) => (v !== '' && v !== null && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
    const lat = num(row.latitude), lon = num(row.longitude);
    const typed = lat !== null && lon !== null && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
    if (!entity && !typed) continue;
    const given = typeof row.name === 'string' ? row.name.trim() : '';
    const name = (given || (entity ? entity.split('.')[1].replace(/_/g, ' ') : `Place ${out.length + 1}`)).slice(0, 40);
    const base = own + (name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24) || `place_${out.length + 1}`);
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}_${n}`;
    used.add(id);
    // an entity places the reticle (it follows the entity); typed coordinates only without one
    out.push({ id, name, entity, latitude: entity ? null : lat, longitude: entity ? null : lon, weather: entityId(row.weather).startsWith('weather.') ? entityId(row.weather) : '', instruments: consoleInstruments(row.instruments) });
  }
  return out;
}

/**
 * The place an answer names, by its id or its name as written (any case); null when none does.
 * @param {ReturnType<typeof consolePlaces>} places @param {any} answer
 * @returns {ReturnType<typeof consolePlaces>[number] | null}
 */
export function restingPlace(places, answer) {
  const asked = typeof answer === 'string' ? answer.trim().toLowerCase() : '';
  if (!asked) return null;
  return places.find((p) => p.id === asked) ?? places.find((p) => p.name.toLowerCase() === asked) ?? null;
}

/** An area feed's id as written (`alerts_canada`, `user_my_alerts`), or '' @param {any} v @returns {string} */
export const consoleFeed = (v) => (typeof v === 'string' && /^[a-z0-9]+(_[a-z0-9]+)*$/.test(v.trim()) && v.trim() !== 'none' ? v.trim() : '');

/** How many alerts over the place the timeline's lane shows, a bar each (the areas objects write as many) */
const PLACE_BARS = 8;

/**
 * The area feeds a console draws, from its answer: every feed the integration lists (`enabled`: a feed
 * that is switched off there has no row and draws nothing until it is on), or the one named.
 * @param {any} answer - `enabled`, a feed's id, or none
 * @param {Record<string, any> | null | undefined} [listed] - the feeds of `lcards/weather/areas`; without them, Canada's
 * @returns {{ id: string, name: string, short: string, enabled: boolean, exclude?: string[] }[]} name: the country or your own name for it, in capitals
 */
export function consoleFeeds(answer, listed) {
  const known = listed && Object.keys(listed).length ? listed : { alerts_canada: { name: 'Weather alerts, Canada', enabled: true } };
  const one = consoleFeed(answer);
  if (!one) return [];
  return (one === 'enabled' ? Object.keys(known) : [one]).filter((id) => consoleFeed(id)).map((id) => {
    const info = known[id] ?? {};
    return { id, name: String(info.name || id.replace(/^(user|entity)_/, '').replace(/_/g, ' ')).replace(/^Weather alerts, /, '').toUpperCase(), short: SOURCE_SHORT[id] ?? String(info.entity || id.startsWith('entity_') ? 'ENTITY' : info.credit?.acronym || info.credit?.credit_short || (id.startsWith('user_') ? 'OWN' : sourceShort(id))).toUpperCase(), enabled: info.enabled === true };
  });
}

/**
 * The sources of a `geo_locations` object, from a list or a comma list as text
 * (`blitzortung`, `usgs_earthquakes_feed`): lowercase, none twice.
 * @param {any} v @returns {string[]}
 */
export function consoleSources(v) {
  const list = (Array.isArray(v) ? v : String(v ?? '').split(/[,\n]+/)).map((x) => String(x).trim().toLowerCase()).filter((x) => /^[a-z0-9_]{1,64}$/.test(x));
  return [...new Set(list)];
}

/**
 * The area feed that covers a place, of the feeds the integration lists: the first whose
 * coverage box holds it. '' when none does, or the place is not known.
 * @param {Record<string, any> | null | undefined} feeds - `lcards/weather/areas` feeds, each with `coverage: [west, south, east, north]`
 * @param {any} latitude @param {any} longitude
 * @returns {string}
 */
export function feedCovering(feeds, latitude, longitude) {
  const lat = Number(latitude), lon = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || (lat === 0 && lon === 0)) return '';
  for (const [id, feed] of Object.entries(feeds ?? {})) {
    const box = /** @type {any} */ (feed)?.coverage;
    if (Array.isArray(box) && box.length === 4 && lon >= box[0] && lat >= box[1] && lon <= box[2] && lat <= box[3]) return id;
  }
  return '';
}

/**
 * The console's declaration: every key with its type, default and whether it is saved.
 * @param {ReturnType<typeof consoleLayers>} layers
 * @param {string} scope - device, user or shared
 * @param {ReturnType<typeof consolePlaces>} [places] - the first one is selected on a fresh display, unless `extras.place` names another
 * @param {{ point: (place: any) => string } | null} [zoom] - with zoom levels: the level key
 * @param {{ alertPoint?: boolean, feeds?: string[], events?: string[], layersOn?: boolean, placeList?: boolean, trackers?: boolean, cards?: boolean, names?: boolean, marks?: boolean, level?: number, place?: any, drawers?: string[], span?: boolean, readings?: (keyof typeof READINGS)[], views?: string[] | null, own?: boolean, compared?: (keyof typeof READINGS)[], point?: (place: any) => string }} [extras] - point: the point of a place (the selected one's is a key); feeds: a toggle for each feed of alert areas; alertPoint: alerts can be selected; the drawers (all start closed)
 * @returns {{ scope: string, keys: Record<string, { type: string, default: any, saved?: boolean }> }}
 */
export function consoleDeclaration(layers, scope, places = [], zoom = null, extras = {}) {
  const point = extras.point ?? zoom?.point ?? null;
  /** @type {Record<string, { type: string, default: any, saved?: boolean }>} */
  const keys = {};
  if (zoom) {
    // the level is never saved: a display opens on its resting level (the globe unless another is asked for)
    keys['view.level'] = { type: 'number', default: extras.level ?? 0, saved: false };
  }
  // the place a fresh display has selected, and the one a selection returns to: the resting place, else the first
  const home = extras.place && places.includes(extras.place) ? extras.place : places[0];
  // the selected place's point: the maps centre on it, and the alert areas report on it
  if (places.length && point) keys['place.point'] = { type: 'string', default: point(home) };
  if (places.length) {
    keys.place = { type: 'string', default: home.id };
    keys['place.weather'] = { type: 'string', default: weatherKey(home) };
    keys['place.name'] = { type: 'string', default: home.name.toUpperCase() };
  }
  for (const l of layers) {
    // (a switch for every layer, fields too: several can show, each at its own level)
    keys[`layer.${l.id}.on`] = { type: 'boolean', default: l.id === 'clouds' };
    keys[`layer.${l.id}.opacity`] = { type: 'number', default: l.opacity };
  }
  // (what is tapped on an alert area, `alert.*`, is not declared: it belongs to the display it was tapped on;
  // so does `alert.index`, which BACK and NEXT step: the globe marks it this display's own before they can)
  // (a switch for each feed of alert areas, in the marks drawer)
  for (const feed of extras.feeds ?? []) keys[`alerts.${feed}.on`] = { type: 'boolean', default: true };
  // (the selected alert's point, which the camera goes to: a tap on a place or a tracker lets go of it; never saved)
  // (how the alert list is ordered: a choice of this display that stays)
  if (extras.alertPoint) keys['alert.order'] = { type: 'string', default: 'severity' };
  // (the feed the alert list is kept to: a tap on its row in the rail; never saved)
  if (extras.alertPoint) keys['alert.feed'] = { type: 'string', default: null, saved: false };
  if (extras.alertPoint) keys['alert.point'] = { type: 'string', default: null, saved: false };
  // (a switch for each source of events, in the marks drawer)
  for (const source of extras.events ?? []) keys[`events.${source}.on`] = { type: 'boolean', default: true };
  // (and one over every layer: off, the map or the globe is plain; on, each layer is as its own switch says)
  if (extras.layersOn) keys['layers.on'] = { type: 'boolean', default: true };
  // (the places' cards on the map: a switch on the rail takes them off for a clear map)
  if (extras.cards) keys['cards.on'] = { type: 'boolean', default: true };
  // (every place's and tracker's name on the globe: off, only the selected one has its name there)
  if (extras.names) keys['names.on'] = { type: 'boolean', default: false };
  // (the places' reticles, and the master switch over every mark of the map: off, the map is bare; on, each is as its own switch says)
  if (extras.marks) {
    if (places.length) keys['places.on'] = { type: 'boolean', default: true };
    keys['marks.on'] = { type: 'boolean', default: true };
  }
  // people and devices: a switch for their marks, and the one whose card is open (never saved)
  if (extras.trackers) {
    keys['trackers.on'] = { type: 'boolean', default: true };
    keys.tracker = { type: 'string', default: null, saved: false };
    // (the point of the one whose card is open: the camera goes to it)
    keys['tracker.point'] = { type: 'string', default: null, saved: false };
  }
  // the drawers are never saved: a display opens at rest, the map alone
  for (const drawer of extras.drawers ?? []) keys[`drawer.${drawer}`] = { type: 'boolean', default: false, saved: false };
  // (nor is the list of places that drops from the header's place)
  if (extras.placeList) keys['list.places'] = { type: 'boolean', default: false, saved: false };
  // the time offset is never saved: a display left in the past starts at now again
  keys['time.offset_h'] = { type: 'number', default: 0, saved: false };
  // how PLAY runs: hours a second, and whether it starts over at the end
  keys['time.offset_h.rate'] = { type: 'number', default: PLAY_RATE };
  keys['time.offset_h.loop'] = { type: 'boolean', default: false };
  // the timeline's span (the span buttons): never saved, a display opens on the default
  if (extras.span) keys['time.span'] = { type: 'string', default: SPAN, saved: false };
  // which readings are on the deck's chart: kept, as the layers' switches are
  for (const name of extras.readings ?? []) keys[`deck.${name}`] = { type: 'boolean', default: READINGS[name].on === true };
  // how the deck shows its readings: the days ahead, charts on the timeline's hours, the week behind, every place; and in the last two, which one
  // (its attribute, its name, and how it moves: a landscape or a skyline). A display opens on the days
  if (extras.views) {
    const first = extras.readings?.[0] ?? 'temperature';
    keys['deck.view'] = { type: 'string', default: extras.views[0] ?? VIEWS[0], saved: false };
    for (const [key, value] of Object.entries(readingShown(first))) keys[key] = { type: 'string', default: value, saved: false };
  }
  // (which of a place's own entities have a pane in the deck: by their number at the place)
  // the reading or the entity whose tile at LOCAL was tapped last: its tile and its pane come into view
  if (extras.own) keys['deck.focus'] = { type: 'string', default: '', saved: false };
  if (extras.own) for (let n = 1; n <= OWN_TILES; n++) keys[`deck.own.${n}`] = { type: 'boolean', default: false, saved: false };
  // (whether a reading's sources are compared, a line for each; kept on this page alone)
  for (const name of extras.compared ?? []) keys[`deck.compare.${name}`] = { type: 'boolean', default: false, saved: false };
  // (and, compared, whether each source has a row of its own)
  for (const name of extras.compared ?? []) keys[`deck.split.sources.${name}`] = { type: 'boolean', default: false };
  // (and whether a group of readings of one unit is split into a pane each)
  for (const unit of UNIT_GROUPS) { const members = unit.filter((n) => (extras.readings ?? []).includes(/** @type {any} */ (n))); if (members.length > 1) keys[`deck.split.${members[0]}`] = { type: 'boolean', default: false }; }
  return { scope: ['device', 'user', 'shared'].includes(scope) ? scope : 'device', keys };
}

/**
 * The zoom levels a console has (`zoom`): the globe alone, or a regional map of the
 * selected place under it, or a street map under that. The maps need Home Assistant's
 * Map tiles integration.
 */
// The maps under the globe by the answer to "Zoom levels", the widest first: a level each, counted from 1
// (the globe is 0)
const ZOOMS = /** @type {Record<string, ('region' | 'area' | 'local')[]>} */ ({ none: [], region: ['region'], local: ['region', 'local'], area: ['region', 'area', 'local'] });
/** How wide the map of the area level is, km: the radar shows a cell of rain and which side of the town it is on */
/** The Earth's air, seen from outside: a blue every HA-LCARS theme has as it is */
const AIR = 'var(--lcars-sky-blue, var(--lcards-blue-light))';
const AREA_SPAN = 150;

/**
 * Text sizes by use, px (the starter's `text_size`): what is read from across a room, what is
 * read standing at the console, and the fine print. `row` is the height of a row of controls
 * (a finger needs 48 px), `reticle` a place's mark.
 */
const TEXT = /** @type {const} */ ({
  // (name: a place's or a tracker's name on the map; card: the reading on a place's card; tcard: where a tracker is,
  // on its card. Where Home Assistant has a text step of that size the number is the step's: 16 l, 20 xl, 24 2xl, 32 4xl, 40 5xl)
  standard: { glance: 96, place: 40, value: 28, control: 20, fine: 16, row: 48, reticle: 40, name: 24, card: 56, tcard: 32 },
  // (a place's card stays under a sixth of the map of a wall tablet)
  large: { glance: 120, place: 48, value: 34, control: 24, fine: 18, row: 56, reticle: 48, name: 28, card: 60, tcard: 40 }
});

/**
 * The console's grid: a rail of controls at the left, the map as the main viewer, and three
 * drawers that open as tracks of the grid (the layers beside the rail, the selected place's deck
 * below as wide as the timeline, the alerts at the right), so the map is resized and never covered.
 * A band for an alert over the selected place stands over the map and pushes it down. Every track is
 * sized by the room there is (clamp and fr), not for one screen. Without an alert feed there is no
 * alert column and no band.
 * @param {{ row: number, fine: number }} text @param {boolean} alert @param {boolean} deck - a place to show (without one there is no deck)
 * @param {boolean} [inst] - a column for the selected place's own instruments, beside the map
 * @param {boolean} [marks] - a column for the marks drawer, beside the layers'
 */
const consoleGrid = (text, alert, deck, inst = false, marks = false) => {
  const across = (/** @type {string} */ name) => `"rail ${Array((alert ? 3 : 2) + (inst ? 1 : 0) + (marks ? 1 : 0)).fill(name).join(' ')}"`;
  const side = `layers${marks ? ' marks' : ''}`;
  return {
    // (the rail's blocks come in pairs, a count or a switch and a name: wide enough for a finger on the first.
    // The marks drawer is a column of its own beside the layers', one open at a time. The instruments' column
    // stands between the drawers and the map, and is open at the local level only: wide enough for the wind, its way and its gusts in a line)
    'grid-template-columns': `clamp(110px, 10.25%, 140px) clamp(190px, 19%, 300px)${marks ? ' clamp(190px, 19%, 300px)' : ''}${inst ? ` clamp(${Math.round(text.fine * 10.6)}px, 15%, 220px)` : ''} minmax(0, 1fr)${alert ? ' clamp(260px, 26%, 420px)' : ''}`,
    'grid-template-rows': `${text.row + 8}px${alert ? ` ${text.row}px` : ''} minmax(0, 1fr)${deck ? ' clamp(240px, 44%, 450px)' : ''} clamp(${text.row * 2 + 26}px, 14.4%, ${text.row * 2 + 38}px)`,
    // (the deck is as wide as the timeline under it: its chart lies over the timeline's own hours)
    'grid-template-areas': [across('header'), ...(alert ? [`"rail ${side} ${inst ? 'band ' : ''}band alert"`] : []), `"rail ${side} ${inst ? 'inst ' : ''}globe${alert ? ' alert' : ''}"`, ...(deck ? [across('deck')] : []), across('time')].join('\n')
  };
};

/**
 * What is wrong with a typed console id, in words for the person who typed it; '' for an id that can be used
 * (and for none, which is `weather`).
 * @param {unknown} typed @returns {string}
 */
export function consoleIdProblem(typed) {
  const id = String(typed ?? '').trim();
  return !id || /^[a-z0-9_-]{1,32}$/.test(id) ? '' : `"${id}" cannot be a console id. Use lowercase letters, digits, - and _, at most 32 of them`;
}

/** The widths of the chrome font's capitals, in parts of its size (Antonio; a letter that is not here counts 0.47) */
const LETTERS = /** @type {Record<string, number>} */ ({
  ...Object.fromEntries([...'0123456789'].map((d) => [d, 0.417])), ' ': 0.241, '·': 0.234, ':': 0.239, '-': 0.34,
  A: 0.443, B: 0.448, C: 0.448, D: 0.466, E: 0.369, F: 0.365, G: 0.458, H: 0.48, I: 0.242, J: 0.428, K: 0.444, L: 0.339, M: 0.633,
  N: 0.495, O: 0.461, P: 0.437, Q: 0.461, R: 0.458, S: 0.404, T: 0.307, U: 0.466, V: 0.431, W: 0.654, X: 0.389, Y: 0.404, Z: 0.337
});

/**
 * The column the timeline's NOW and PLAY stand in, and the deck's readings above them: the deck's chart then lies over the timeline's own hours.
 * As wide as a drawer beside the map: 19 % of the view is 21.2 % of what the rail leaves of it
 */
const TIME_SIDE = 'clamp(190px, 21.2%, 300px)';
/** px the deck and timeline keep from the rail besides the grid's gap, so they start where the instruments at LOCAL do: the rail is a frame, nothing leans on it (the maintainer, 2026-12-30) */
const OFF_RAIL = 16;

/** Room for the y-axis labels of the deck's chart, px: with the chart's own edges, where its plot starts */
const CHART_AXIS = 44;
/** The tab at a pane's left (a group's split and join), px: it comes out of the axis room, so the plots keep their edge */
const PANE_TAB = 22;
/** The least a pane of the deck is high, px: with more panes than fit the block scrolls */
const PANE_MIN = 72;
/** The curve of the rail's head, px: HA-LCARS turns the dashboard's frame with 40 px, and the rail stands 8 px inside it */
const FRAME_CURVE = 32;
/** px of the block in a tile's corner that says how many sources its reading has */
const SOURCES_BLOCK = 24;
/** A text that shrinks to its room and never breaks into a second line */
const ONE_LINE = { max_lines: 1 };
/** Readings that share a unit: one pane of several lines, or split, a pane each */
const UNIT_GROUPS = [['temperature', 'feels_like', 'dew_point'], ['wind', 'gusts'], ['humidity', 'cloud'], ['rain_rate', 'snow_rate']];
/** The colours of a group's lines, in the readings' order: the lit colour, the light text, the structure's grey */
const GROUP_COLORS = [ON, LIGHT, OFF];



export default {
  id: 'weather_console',
  kind: 'console',
  title: 'Weather console',
  summary: 'A globe and maps with live weather layers, your places with their forecast, alerts and a timeline',
  description: 'A whole weather console as one layout of ordinary cards, for a tablet or a larger screen: the Earth with real day and night and your weather layers as the main viewer, with a mark and a card for each of your places. The rail at the left opens drawers that make room for themselves: the layers, the marks on the map, the selected place and the alerts in force. The place opens on its days ahead, with charts, the past week, every place side by side and the sky one tap away. The rail\'s levels go from orbit down to a regional map, an area map and a street map with the place\'s own instruments, and a timeline moves everything in time. The cards are yours to edit afterwards. Set up your places and switch the layers on in LCARdS Config > Weather first.',
  icon: 'mdi:weather-partly-cloudy',
  // (of its questions: kept with the answers in the layout's `starter`)
  version: 1,
  // The questions come in groups (the Studio draws a section for each, in this order)
  // The questions in sections. One is open at a time, and a closed one says what was answered (`summary`), so the
  // whole console is read in a few lines. The places are open first: every other answer starts at what the
  // installation suggests, so the console can be tried after that one section.
  groups: [
    { id: 'places', title: 'Places', icon: 'mdi:map-marker-outline', expanded: true, summary: (/** @type {Record<string, any>} */ v, /** @type {any} */ context) => { const n = consolePlaces(v.places, context?.places).length; return `${n} ${n === 1 ? 'place' : 'places'}`; } },
    {
      id: 'map', title: 'The map', icon: 'mdi:earth',
      summary: (/** @type {Record<string, any>} */ v) => [({ none: 'orbit', region: 'orbit, region', local: 'orbit, region, local', area: 'orbit, region, area, local' })[String(v.zoom)] ?? 'orbit, region, area, local', ...(v.zoom === 'none' ? [] : [`${v.region_width} km`])].join(' · ')
    },
    {
      id: 'layers', title: 'Weather layers', icon: 'mdi:layers-outline',
      summary: (/** @type {Record<string, any>} */ v, /** @type {any} */ context) => {
        const on = Object.values(context?.catalogue?.layers ?? {}).filter((/** @type {any} */ l) => l?.enabled).length;
        return v.layer_set === 'chosen' ? `${consoleLayers(v.layers, context?.catalogue ?? null).length} chosen` : `follows LCARdS Config${context?.catalogue ? ` · ${on} on` : ''}`;
      }
    },
    {
      id: 'marks', title: 'Alerts, events and trackers', icon: 'mdi:map-marker-alert-outline',
      summary: (/** @type {Record<string, any>} */ v) => {
        const feed = consoleFeed(v.alerts), sources = consoleSources(v.lightning).length, trackers = consoleTrackers(v.trackers).length;
        return [feed === 'enabled' ? 'alerts follow LCARdS Config' : feed ? 'alert areas' : 'no alert areas', `${sources} event ${sources === 1 ? 'source' : 'sources'}`, `${trackers} ${trackers === 1 ? 'tracker' : 'trackers'}`].join(' · ');
      }
    },
    { id: 'deck', title: 'The place deck', icon: 'mdi:chart-line', note: 'FORECAST and SKY have more settings of their own (the lines of a day, the facts, the strips, the colours): edit their cards in the layout once the console is there. Using the starter again builds them anew.', summary: (/** @type {Record<string, any>} */ v) => { const n = consoleReadings(v.readings).length, views = consoleViews(v.views); return `${views.length} ${views.length === 1 ? 'view' : 'views'} · ${consoleDays(v.forecast_days)} days ahead · ${n} ${n === 1 ? 'reading' : 'readings'}`; } },
    { id: 'movement', title: 'How it comes on', icon: 'mdi:motion-play-outline', summary: (/** @type {Record<string, any>} */ v) => ({ none: 'nothing moves in', quiet: 'quiet', own: 'your own' })[String(v.entrances)] ?? 'powering up' },
    {
      id: 'rest', title: 'When it is left alone', icon: 'mdi:timer-outline',
      summary: (/** @type {Record<string, any>} */ v) => (v.rest === 'none' ? 'nothing returns' : `${v.rest === 'view' ? 'the drawers and the map return' : 'the drawers close'} after ${Number(v.rest_after) > 0 ? Number(v.rest_after) : 5} min`)
    },
    {
      id: 'advanced', title: 'Advanced', icon: 'mdi:tune',
      summary: (/** @type {Record<string, any>} */ v) => [`id ${v.console_id}`, ({ device: 'per device', user: 'per user', shared: 'shared' })[String(v.scope)] ?? 'per device', `${v.text_size === 'large' ? 'large' : 'standard'} text`].join(' · ')
    }
  ],
  params: [
    { key: 'console_id', group: 'advanced', label: 'Console id', type: 'text', default: 'weather', problem: consoleIdProblem, helper: 'The name the controls and the globe share. Lowercase letters, digits, - and _' },
    { key: 'scope', group: 'advanced', label: 'Where control values are kept', type: 'text', default: 'device', options: [{ value: 'device', label: 'Per device' }, { value: 'user', label: 'Per user' }, { value: 'shared', label: 'Shared' }], helper: 'Per device: each display has its own. Per user: they follow you. Shared: every display shows the same' },
    { key: 'rest_level', group: 'rest', label: 'Resting level', type: 'text', default: 'orbit', options: [{ value: 'orbit', label: 'Orbit' }, { value: 'region', label: 'Region' }, { value: 'area', label: 'Area' }, { value: 'local', label: 'Local' }], helper: 'The level a display opens on, and returns to when it is left alone (if you ask for that below). A level the console does not have is the globe' },
    { key: 'rest_place', group: 'rest', when: { key: 'rest_level', not: 'orbit' }, label: 'Resting place', type: 'text', default: '', choicesOf: (/** @type {Record<string, any>} */ values, /** @type {any} */ context) => consolePlaces(values.places, context?.places).map((p) => ({ value: p.id, label: p.name })), helper: 'The place the resting level shows: the one selected on a fresh display, and the one the map returns to when it is left alone (if you ask for that below). One of the names under Places. Empty: the first place' },
    { key: 'rest', group: 'rest', label: 'When it is left alone', type: 'text', default: 'drawers', options: [{ value: 'none', label: 'Nothing returns' }, { value: 'drawers', label: 'The drawers close' }, { value: 'view', label: 'The drawers close and the map returns' }], helper: 'What happens once nobody has touched the console for a while. The drawers close: and the timeline goes back to now. The map returns: also the resting level with its resting place (from orbit, the first place), and no tracker or alert selected' },
    { key: 'rest_after', group: 'rest', when: { key: 'rest', not: 'none' }, label: 'After how many minutes', type: 'number', default: 5, helper: 'Minutes without a touch before it returns' },
    { key: 'text_size', group: 'advanced', label: 'Text size', type: 'text', default: 'standard', options: [{ value: 'standard', label: 'Standard' }, { value: 'large', label: 'Large' }], helper: 'Standard is read from about two metres; large from further away, with taller rows. The sizes are written into the cards: change any of them afterwards' },
    { key: 'text_scale', group: 'advanced', label: 'Text scale', type: 'number', default: 1, helper: 'Every text size, and the rows that hold them, times this number. 1 is the normal size. Filled in from the HA-LCARS font scale helper when there is one; apply the starter again after changing it' },
    { key: 'zoom', group: 'map', label: 'Zoom levels', type: 'text', default: 'area', options: [{ value: 'area', label: 'Orbit, region, area and local' }, { value: 'local', label: 'Orbit, region and local' }, { value: 'region', label: 'Orbit and region' }, { value: 'none', label: 'Orbit only' }], helper: 'Orbit is the globe. Region adds a regional map, local also a street map of the selected place, and area a map of about 150 km between the two (where a radar shows what is coming). The maps are drawn from Home Assistant\'s own map tiles (its Map tiles integration, part of a default installation). Without it, choose the globe only' },
    { key: 'region_width', group: 'map', label: 'Region width', type: 'text', default: '1500', options: [{ value: '500', label: '500 km' }, { value: '1000', label: '1,000 km' }, { value: '1500', label: '1,500 km' }, { value: '2500', label: '2,500 km' }], helper: 'How wide the regional map is: the frame the map shows of the selected place and returns to. 500 km: a city and its surroundings. 1,000 km: a province or a small country. 1,500 km: a region, a weather system across it. 2,500 km: most of a continent' },
    { key: 'detail', group: 'map', label: 'Regional map detail', type: 'text', default: 'medium', options: [{ value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' }], helper: 'Low: coast, large lakes, borders, a few names. Medium: also rivers, state borders, motorways. High: smaller lakes, finer lines, trunk roads, more names' },
    { key: 'longitude', group: 'map', label: 'Longitude to face', type: 'number', default: 0, helper: 'Your home\'s longitude, degrees east (west is negative): the middle of the globe\'s view' },
    { key: 'latitude', group: 'map', label: 'Latitude to look from', type: 'number', default: 25, helper: 'Degrees north of the equator the view looks down from' },
    { key: 'zones', group: 'map', when: (/** @type {Record<string, any>} */ values) => { const list = consolePlaces(values.places); return !list.length || list.some((p) => !p.central); }, label: 'Zones on the street map', type: 'entities', domain: ['zone'], default: '', helper: 'Zones to mark at the local level, each with its radius and its name (work, school). A place that is a zone is marked already, and a place of LCARdS Config brings its own zones. Empty: none' },
    { key: 'rings', group: 'map', when: { key: 'zoom', in: ['area', 'local'] }, label: 'Ring distances', type: 'text', default: '1, 3', helper: 'Two distances for the range rings round the selected place at the local level, in the unit below. The street map is 8 km across, so a ring past 3.6 km (2.2 miles) is drawn there' },
    { key: 'ring_unit', group: 'map', when: { key: 'zoom', in: ['area', 'local'] }, label: 'Ring unit', type: 'text', default: 'km', options: [{ value: 'km', label: 'Kilometres' }, { value: 'mi', label: 'Miles' }], helper: 'Filled in from the unit system of your Home Assistant' },
    { key: 'places', group: 'places', label: 'Places', type: 'places', default: [{ entity: 'zone.home', name: 'Home', weather: '' }], helper: 'The places this console shows. Each gets a reticle on the globe. Tap one and the readouts show that place\'s weather; hold one to go a level closer. The first place is the one selected to begin with, unless a resting level below orbit names another. ' },
    { key: 'layer_set', group: 'layers', label: 'Which weather layers', type: 'text', default: 'enabled', options: [{ value: 'enabled', label: 'Follow LCARdS Config' }, { value: 'chosen', label: 'Only the layers below' }], helper: 'Follow LCARdS Config: every layer has a row while it is switched on in LCARdS Config > Weather, with no change to the dashboard (switch a layer on there and it is on the console). Only the layers below: the console keeps to your list, whatever is switched on later' },
    { key: 'layers', group: 'layers', when: { key: 'layer_set', equals: 'chosen' }, label: 'Layers', type: 'layers', default: 'clouds, precipitation, radar_north_america, air_temperature', helper: 'The layers the console gets a row and a globe layer for. Only layers that are switched on show a picture' },
    { key: 'alerts', group: 'marks', label: 'Alert areas', type: 'area_feed', default: '', helper: 'Outlines of weather alerts on the globe and the maps, with an ALERTS button and one list of them all. Follow LCARdS Config: every area feed that is switched on in LCARdS Config > Weather, each with its own switch in the MARKS drawer. Or one feed' },
    { key: 'lightning', group: 'marks', label: 'Lightning and other events', type: 'sources', default: '', helper: 'A mark for every geo_location entity of these sources, each source in its own colour with its own switch: blitzortung (lightning), usgs_earthquakes_feed and others. Tick the sources your Home Assistant has now, or type their names, comma separated (a source that has no event at the moment is not listed). Empty: none. LCARdS only draws what your Home Assistant already has' },
    { key: 'trackers', group: 'marks', label: 'People and devices', type: 'entities', domain: ['person', 'device_tracker'], default: '', helper: 'People and device trackers to mark on the maps. Each is a dot with its name; a tap opens a card that says where it is, how far from home and how old the position is. A TRACKERS switch on the rail hides them' },
    { key: 'views', group: 'deck', label: 'Views', type: 'choices', choices: VIEWS.map((value) => ({ value, label: VIEW_LABELS[value] })), default: [...VIEWS], helper: 'The ways the place deck shows the selected place, each with a button, in this order. The first is the one a display opens on' },
    { key: 'forecast_days', group: 'deck', label: 'Days ahead', type: 'number', default: FORECAST_DAYS, helper: 'How many days FORECAST has a column for, 1 to 14. The columns stay that many from place to place; a day a place\'s forecast does not reach says so' },
    { key: 'entrances', group: 'movement', label: 'Movement', type: 'text', default: ENTRANCE_SET, options: [{ value: 'none', label: 'None' }, { value: 'quiet', label: 'Quiet' }, { value: 'powering_up', label: 'Powering up' }, { value: 'own', label: 'Your own' }], helper: 'What the pieces of the console do when they come on. None: nothing moves in, for a display that is short of power (the drawers still slide). Quiet: everything fades, each piece in one. Powering up: the large parts fade and the buttons come on one after another, a drawer\'s rows once it has slid open. Your own: choose for each piece' },
    { key: 'entrance_pieces', group: 'movement', when: { key: 'entrances', equals: 'own' }, label: 'Pieces', type: 'entrances', default: {}, effects: [{ value: 'none', label: 'None' }, ...ENTRANCE_EFFECTS.map(([value, label]) => ({ value, label }))], helper: 'None: the piece is simply there. A large piece comes on in one; buttons come on one after another, all within half a second. A large surface costs more than a button: on a display that is short of power, fade the large pieces or leave them out' },
    { key: 'readings', group: 'deck', label: 'Readings', type: 'choices', choices: Object.entries(READINGS).map(([value, r]) => ({ value, label: r.label })), default: READINGS_DEFAULT, helper: 'The readings the place deck lists, in this order: each shows its value and switches its chart on the timeline. A reading the place\'s weather entity does not report stays empty' }
  ],
  /**
   * Answers the installation gives: the home's longitude, home with the first weather entity as the one place, the enabled layers.
   * @param {{ hass?: any, catalogue?: any, areas?: Record<string, any> | null, consoleId?: string, places?: import('./index.js').KnownPlace[] }} context - `places`: the places of LCARdS Config (those with something linked are ticked, else home as before); `areas`: the area feeds the integration lists; `consoleId`: a console id no other view uses
   * @returns {Record<string, any>}
   */
  defaults({ hass, catalogue, areas, consoleId, places } = {}) {
    /** @type {Record<string, any>} */
    const out = {};
    // (the layout's own console, or the next id no console has yet: two consoles of one id share their values)
    if (consoleId) out.console_id = consoleId;
    const lon = Number(hass?.config?.longitude);
    if (Number.isFinite(lon) && lon !== 0) out.longitude = Math.round(lon * 10) / 10;
    // (the HA-LCARS font scale helper, when it is set: the console's text and rows are built at that scale)
    const fontScale = Number(hass?.states?.['input_number.lcars_font_scale']?.state);
    if (Number.isFinite(fontScale) && fontScale > 0 && fontScale !== 1) out.text_scale = Math.min(2, Math.max(0.5, fontScale));
    // (miles where Home Assistant measures in miles: the rings of the local level at 1 and 2)
    if (hass?.config?.unit_system?.length === 'mi') { out.ring_unit = 'mi'; out.rings = '1, 2'; }
    const weather = Object.keys(hass?.states ?? {}).find((id) => id.startsWith('weather.'));
    const home = hass?.states?.['zone.home'];
    if (home || weather) out.places = [{ entity: home ? 'zone.home' : '', ...(home ? {} : { latitude: Number(hass?.config?.latitude) || 0, longitude: Number(hass?.config?.longitude) || 0 }), name: home?.attributes?.friendly_name || 'Home', weather: weather ?? '' }];
    const linked = (places ?? []).filter((p) => p.sources > 0);
    if (linked.length) out.places = linked.map((p) => ({ place: p.id }));
    // the maps come from Home Assistant's map tiles: without the integration, the globe alone
    if (Array.isArray(hass?.config?.components) && !hass.config.components.includes('map_tiles')) out.zoom = 'none';
    if (catalogue?.layers) out.layers = Object.entries(catalogue.layers).filter(([, l]) => /** @type {any} */ (l).enabled).map(([id]) => id);
    // alert areas: on where a feed covers home, or one is switched on; the console follows LCARdS Config
    const covering = feedCovering(areas, home?.attributes?.latitude ?? hass?.config?.latitude, home?.attributes?.longitude ?? hass?.config?.longitude);
    if (covering || Object.values(areas ?? {}).some((f) => /** @type {any} */ (f)?.enabled)) out.alerts = 'enabled';
    // lightning: the sources of the geo_location entities this Home Assistant has that are lightning (an editor's look, once)
    const sources = [...new Set(Object.entries(hass?.states ?? {}).filter(([id]) => id.startsWith('geo_location.')).map(([, st]) => String(/** @type {any} */ (st)?.attributes?.source ?? '')).filter((src) => /lightning|blitz/.test(src)))];
    if (sources.length) out.lightning = sources.join(', ');
    return out;
  },
  /** What the list of pieces calls its groups */
  pieceGroups: PIECE_GROUPS,
  /**
   * Answers that follow from one: "Your own" starts from the set the console had, so the list opens on what is there.
   * @param {string} key @param {any} value @param {Record<string, any>} before - the answers until now
   * @returns {Record<string, any>}
   */
  answered(key, value, before) {
    if (key !== 'entrances' || value !== 'own') return {};
    const had = before?.entrance_pieces;
    return had && typeof had === 'object' && Object.keys(had).length ? {} : { entrance_pieces: entranceSet(before?.entrances) };
  },
  /**
   * The pieces a console has, of those that can come on with an effect (a console without places has no deck).
   * @param {Record<string, any> | null | undefined} config - a layout this starter built (its view or card)
   * @returns {typeof CONSOLE_PIECES}
   */
  pieces(config) {
    const id = typeof config?.console === 'string' ? config.console : '', ids = new Set();
    const walk = (/** @type {any[]} */ cards) => { for (const c of cards ?? []) { if (typeof c?.id === 'string') ids.add(c.id); if (Array.isArray(c?.cards)) walk(c.cards); } };
    walk(config?.cards ?? []);
    return CONSOLE_PIECES.filter((piece) => piece.at.some((suffix) => ids.has(`${id}_${suffix}`)));
  },
  /**
   * @param {Record<string, any>} params
   * @param {{ catalogue?: any, areas?: Record<string, any> | null, places?: import('./index.js').KnownPlace[] }} [context] - the weather catalogue, for each layer's kind, name, opacity and reach; the places of LCARdS Config; and the area feeds the integration lists
   * @returns {{ view: Record<string, any>, card: Record<string, any>, console: string, declaration: ReturnType<typeof consoleDeclaration>, layers: ReturnType<typeof consoleLayers>, places: ReturnType<typeof consolePlaces> }}
   */
  build(params, context = {}) {
    // (an id that is not one builds nothing: falling back to another id would put this console on a console that exists)
    const wrongId = consoleIdProblem(params.console_id);
    if (wrongId) throw new Error(wrongId);
    const id = String(params.console_id ?? '').trim() || 'weather';
    // The deck's views, the first of them the one a display opens on, and the view a tap on a reading's tile opens
    const views = consoleViews(params.views), chartsView = views.includes('charts') ? 'charts' : views[0];
    // Which layers: every layer the catalogue has, each with a row only while the integration has it switched
    // on (the globe says which: `layer.<id>.enabled`), or the chosen ones. Without a catalogue, the chosen ones.
    const follows = params.layer_set !== 'chosen' && !!context.catalogue?.layers && Object.keys(context.catalogue.layers).length > 0;
    const layers = consoleLayers(follows ? Object.keys(context.catalogue.layers) : params.layers, context.catalogue ?? null);
    /** Shown while its layer is on; following LCARdS Config, also only while the layer is switched on there */
    const whileOn = (/** @type {typeof layers[number]} */ l) => {
      const on = { key: `layer.${l.id}.on`, state: true, default: l.id === 'clouds' };
      return follows ? [{ key: `layer.${l.id}.enabled`, state: true, default: l.enabled }, on] : on;
    };
    const byId = (/** @type {string} */ lid) => /** @type {typeof layers[number]} */ (layers.find((l) => l.id === lid));
    const places = consolePlaces(params.places, context.places);
    /** Whether any is a place of LCARdS Config: then the cards also follow the key that names the place */
    const anyCentral = places.some((p) => p.central);
    /** What a card that shows one place's weather reads: the place, or its weather entity (which the place's cards keep for their actions); nothing without either */
    const readsOf = (/** @type {any} */ p) => ({ ...(p?.central ? { place: p.id } : {}), ...(p?.weather ? { entity: p.weather } : {}) });
    /** Whether a place can have weather to show */
    const hasOwn = (/** @type {any} */ p) => !!(p?.central || p?.weather);
    const maps = ZOOMS[Object.prototype.hasOwnProperty.call(ZOOMS, params.zoom) ? params.zoom : 'area'];
    /** How many levels there are under the globe */
    const levels = maps.length;
    /** The level each map shows at (0: the console has none) */
    const LV = { region: maps.indexOf('region') + 1, area: maps.indexOf('area') + 1, local: maps.indexOf('local') + 1 };
    const hasLocal = LV.local > 0, hasArea = LV.area > 0;
    /** The resting level: the one a display opens on, and the one it returns to when it is left alone and asked to
     * (the globe unless another is asked for and the console has it). It is the default of the level's key everywhere */
    const rest = /** @type {number} */ (/** @type {Record<string, number>} */ ({ orbit: 0, ...LV })[String(params.rest_level ?? 'orbit')] ?? 0);
    // The resting place: the one a fresh display has selected, and the one the map returns to. Asked with a resting
    // level below orbit (from orbit there is no place to go to: the first of the list stays the selected one)
    const resting = (rest > 0 ? restingPlace(places, params.rest_place) : null) ?? places[0] ?? null;
    /** While the level is n: the globe below a half, the nearest level above its own half, one between from half under to half over */
    const atLevel = (/** @type {number} */ n) => (n === 0 ? { key: 'view.level', below: 0.5, default: rest === 0 }
      : n === levels && n > 1 ? { key: 'view.level', above: n - 0.5, default: rest === n }
        : { key: 'view.level', above: n - 0.5, below: n + 0.5, default: rest === n });
    /** How much a map's own things show by the level (`full` at its own, nothing at the others) */
    const shownAt = (/** @type {number} */ n, full = 1) => (n === levels ? { key: 'view.level', input: [n - 1, n], output: [0, full], default: rest === n ? full : 0 }
      : n === 1 ? { key: 'view.level', input: [1, 2], output: [full, 0], zero: 0, default: rest === n ? full : 0 }
        // (a level between: a range of its own, as a setting by state reads a number; every other level is
        // mapped to nothing, since a number that matches no state is otherwise used as it is)
        : { key: 'view.level', [`between:${n - 0.5}:${n + 0.5}`]: full, input: [0, 1], output: [0, 0], default: rest === n ? full : 0 });
    /** How much the globe's own things show: there at the globe's level, gone on the maps */
    const globeShown = { key: 'view.level', input: [0, 1], output: [1, 0], default: rest === 0 ? 1 : 0 };
    const detail = ['low', 'medium', 'high'].includes(params.detail) ? params.detail : 'medium';
    /** While the level is one that shows weather layers (the street map shows none): a condition for a layer's lane.
     * (Not for its level and state in the drawer: with every level closed their column would close, and the rows' names with it) */
    const notLocal = hasLocal ? [{ key: 'view.level', below: LV.local - 0.5, default: rest !== LV.local }] : [];
    /** Several conditions as one `when`: the one itself, or the list of them @param {...any} conds */
    const allOf = (...conds) => { const list = conds.flat(); return list.length === 1 ? list[0] : list; };
    /** How wide the regional map is, km (`region_width`: the frame it shows of the selected place) */
    const regionWidth = [500, 1000, 1500, 2500].includes(Number(params.region_width)) ? Number(params.region_width) : 1500;
    /** The point the maps centre on for a place: its reticle on the globe (a point keeps its latitude and longitude wherever it stands) */
    const pointOf = (/** @type {any} */ p) => `${id}_place_${p.id}`;
    /** The feeds of alert areas: every one the integration lists, a row each only while it is switched on there, or the one chosen */
    const feeds = consoleFeeds(params.alerts, context.areas);
    // (following LCARdS Config, a feed added there after this console was made draws, counts and lists
    // too: one object for every feed that is on and has none of its own, with one row in the marks drawer)
    if (consoleFeed(params.alerts) === 'enabled') feeds.push({ id: 'enabled', name: 'OTHER FEEDS', short: 'MORE', enabled: false, exclude: feeds.map((f) => f.id) });
    const feed = feeds.length > 0;
    const followsFeeds = consoleFeed(params.alerts) === 'enabled';
    /** A feed's switch: the marks drawer has a row for each */
    const feedOn = (/** @type {{ id: string }} */ f) => `alerts.${f.id}.on`;
    const sources = consoleSources(params.lightning);
    /** Each source of events as the marks drawer and the map show it: a name, a short name, a colour */
    const events = sources.map((source, n) => ({ id: source, ...eventLook(source), color: EVENT_COLORS[n % EVENT_COLORS.length] }));
    const trackers = consoleTrackers(params.trackers);
    // (every size, and the rows worked out from them, times the text scale: 1 unless the starter was told otherwise)
    const textScale = Math.min(2, Math.max(0.5, Number(params.text_scale) > 0 ? Number(params.text_scale) : 1));
    const T = /** @type {{ [K in keyof typeof TEXT.standard]: number }} */ (Object.fromEntries(Object.entries(TEXT[params.text_size === 'large' ? 'large' : 'standard']).map(([k, v]) => [k, Math.round(v * textScale)])));
    /** A console with anything that stands on the map has a marks drawer, and a master switch over the marks */
    const hasMarks = places.length > 0 || feed || sources.length > 0 || trackers.length > 0;
    /** The drawers: each an area of the layout that follows `drawer.<name>` */
    const drawers = ['layers', ...(hasMarks ? ['marks'] : []), ...(places.length ? ['place'] : []), ...(feed ? ['alert'] : [])];
    /** Seconds the console is left alone before it returns to rest (0: it never does) */
    const restSeconds = params.rest === 'none' ? 0 : Math.round(Math.max(1, Number.isFinite(Number(params.rest_after)) && Number(params.rest_after) > 0 ? Number(params.rest_after) : 5) * 60);
    // ── What stands on the map shows while its own switch and the rail's master switch are on. The master hides
    // everything at once and brings back what was on ──
    const MASTER = { key: 'marks.on', state: true, default: true };
    /** The drawers that take the map's room at its left and foot: one open at a time */
    const SIDE_DRAWERS = ['layers', 'marks', 'place'];
    /** What shuts when the place's deck opens: the drawers beside the map, and the pane of the layers' times over its lower part */
    const shutForDeck = Object.fromEntries([...SIDE_DRAWERS.filter((d) => d !== 'place' && drawers.includes(d)), ...(layers.length ? ['times'] : [])].map((d) => [`drawer.${d}`, false]));
    const marked = (/** @type {string} */ key) => (hasMarks ? [{ key, state: true, default: true }, MASTER] : [{ key, state: true, default: true }]);
    /** While the places' marks show (their reticles, their cards, the rings and the zones) */
    const placesShown = places.length ? marked('places.on') : [];
    /** While the cards on the map show: a place's, and a tracker's open one */
    const cardsShown = places.length ? [{ key: 'cards.on', state: true, default: true }] : [];
    /** There are names to show or to leave out on the globe: beside the selected place's own */
    const hasNames = places.length > 1 || (places.length > 0 && trackers.length > 0);
    const namesOn = hasNames ? `${keyText('names.on')} === 'true'` : null;
    /** (JavaScript) the rail's PLACE CARDS switch is on */
    const CARDS_ON = `${keyText('cards.on')} !== 'false'`;
    const declaration = consoleDeclaration(layers, String(params.scope ?? 'device'), places, levels ? { point: pointOf } : null, { alertPoint: feed, feeds: feeds.map((f) => f.id), events: sources, layersOn: layers.length > 0, trackers: trackers.length > 0, cards: places.length > 0, names: hasNames, marks: hasMarks, placeList: places.length > 1, level: rest, place: resting ?? undefined, drawers: [...drawers, ...(layers.length ? ['times'] : [])], span: true, readings: places.some((p) => p.weather) ? consoleReadings(params.readings) : [], views: places.some((p) => p.weather || p.central) && consoleReadings(params.readings).length > 0 ? views : null, own: places.some((p) => p.central) && consoleReadings(params.readings).length > 0, compared: places.some((p) => p.central) ? consoleReadings(params.readings).filter((name) => /** @type {any} */ (READINGS[name]).type !== 'blocks') : [], point: pointOf });
    const lon = Math.min(180, Math.max(-180, Number(params.longitude) || 0));
    const lat = Math.min(80, Math.max(-80, Number.isFinite(Number(params.latitude)) ? Number(params.latitude) : 25));
    const first = places[0] ?? null;
    // the timeline reaches as far as any chosen layer does, in whole days, at least a day back
    const back = Math.max(24, Math.ceil(Math.max(0, ...layers.map((l) => l.back)) / 24) * 24);
    const ahead = Math.max(0, Math.ceil(Math.min(240, Math.max(0, ...layers.map((l) => l.ahead))) / 24) * 24);
    const place = (/** @type {string} */ area) => ({ view_layout: { 'grid-area': area } });
    const fields = layers.filter((l) => l.kind === 'field');

    // ── The layers drawer: a row for each layer, a block with its name (lit while it is on)
    // and its source's short name in a cell at its end; under a layer that is on, its level and what its
    // source tag says (the time of its picture and its state). Fields, overlays and marks are groups ──
    const heading = (/** @type {string} */ name, /** @type {string} */ text) => ({
      type: 'custom:lcards-button', id: `${id}_layers_${name}`, preset: 'text-only', min_height: 0, view_layout: { 'grid-area': `h_${name}` },
      text: { name: { show: false }, label: { content: text, show: true, position: 'bottom-left', font_size: T.fine, color: OFF } }
    });
    // A layer's row is one of two, of which the layer's switch shows one: off, a block with its name and its
    // source's cell; on, a taller lit block with the time of its picture (and its state) under the name, and
    // under the block its level, as wide as the row.
    /** A lit row's height, and that of the strip at its foot, px */
    const LIT_ROW = T.row + 24, STRIP = 8;
    /**
     * The strip at a lit row's foot: whether the layer has pictures up to now (solid) and a forecast (hatched; a
     * faint half has none), with now in white at its middle. Only yes or no: how far is in LAYER TIMES
     */
    const hasStrip = (/** @type {typeof layers[number]} */ l) => {
      const y = LIT_ROW - STRIP - 6, dark = 'var(--primary-background-color)';
      const slash = (/** @type {number} */ x) => `<path d="M${x} ${y + STRIP}l2 -${STRIP}h1.6l-2 ${STRIP}z" style="fill:${dark}"/>`;
      return {
        viewBox: `0 0 100 ${LIT_ROW}`, preserveAspectRatio: 'none',
        // (a button with a drawing has no block of its own: the lit block is a card under it)
        content: `<svg viewBox="0 0 100 ${LIT_ROW}" preserveAspectRatio="none"><rect x="4" y="${y}" width="92" height="${STRIP}" style="fill:${dark};opacity:0.25"/>${l.back ? `<rect x="4" y="${y}" width="46" height="${STRIP}" style="fill:${dark}"/>` : ''}${l.ahead ? Array.from({ length: 11 }, (_, n) => slash(51 + n * 4)).join('') : ''}<rect x="49.5" y="${y - 3}" width="1.2" height="${STRIP + 6}" style="fill:${LIGHT}"/></svg>`
      };
    };
    const layerRow = (/** @type {typeof layers[number]} */ l) => {
      const short = layerShort(l.name);
      const lit = l.id === 'clouds';
      // (a switch each, fields too: a tap on its own row switches a layer on and off)
      const action = { key: `layer.${l.id}.on`, toggle: true, default: lit };
      /** The row's two cards in one state: the layer's block and its source's cell */
      const pair = (/** @type {boolean} */ isOn) => {
        const area = isOn ? 'B' : 'b';
        // (a layer that is on and has no picture for the timeline's time is lit by half: its switch is on, and nothing of it shows)
        const lit = { map_range: { key: `layer.${l.id}.state`, held: LIT_CELL, nodata: LIT_CELL, default: ON } };
        return [
          ...(isOn ? [{ type: 'custom:lcards-button', id: `${id}_layer_lit_${l.id}`, console: id, preset: 'filled', min_height: 0, view_layout: { 'grid-area': `${area}_${l.id}` }, text: { name: { show: false } }, style: { card: { color: { background: lit } } }, tap_action: { action: 'none' } }] : []),
          {
            type: 'custom:lcards-button', id: `${id}_layer_${isOn ? 'on_' : ''}${l.id}`, console: id, preset: 'filled', min_height: 0, view_layout: { 'grid-area': `${area}_${l.id}` },
            text: {
              name: { show: false },
              // (a long name, SEA SURFACE TEMPERATURE, shrinks to its block)
              label: { content: short.toUpperCase(), show: true, position: isOn ? 'top-left' : 'center-left', font_size: T.control, fit: true, ...(isOn ? { color: inkOn(lit) } : {}) },
              // (what its source says: the time of its picture, a forecast's run, or that it could not be had)
              ...(isOn ? { status: { content: `{console:layer.${l.id}.status}`, show: true, position: 'bottom-left', font_size: T.fine, padding: { bottom: STRIP + 12 }, fit: { min_font_size: 11 }, color: inkOn(lit) } } : {})
            },
            ...(isOn ? { svg: hasStrip(l) } : {}),
            style: { card: { color: { background: isOn ? 'transparent' : OFF } } },
            tap_action: { action: 'set-state', ...action }
          },
          {
            // the source's cell: its short name, or (at the local level) that the street map shows no layers
            type: 'custom:lcards-button', id: `${id}_source_${isOn ? 'on_' : ''}${l.id}`, console: id, preset: 'filled', min_height: 0, view_layout: { 'grid-area': `${area === 'B' ? 'C' : 'c'}_${l.id}` },
            text: {
              name: { show: false },
              // (the source chosen for the layer now, which the map card says; on a fresh display the one it was when this was made)
              label: { content: `[[[ const s = ${keyText(`layer.${l.id}.source`)} || ${JSON.stringify(l.source)}; return (${JSON.stringify(SOURCE_SHORT)})[s] ?? s.replace(/_/g, ' ').toUpperCase(); ]]]`, position: 'center', font_size: T.fine, color: LIGHT, fit: true, show: hasLocal ? { when: { key: 'view.level', below: LV.local - 0.5, default: rest !== LV.local } } : true },
              ...(hasLocal ? { local: { content: 'NOT AT LOCAL', position: 'center', font_size: T.fine, fit: true, color: OFF, show: { when: { key: 'view.level', above: LV.local - 0.5, default: rest === LV.local } } } } : {})
            },
            style: { card: { color: { background: isOn ? LIT_CELL : DARK } } },
            tap_action: { action: 'set-state', ...action }
          }
        ];
      };
      return {
        id: l.id,
        cards: [
          ...pair(false), ...pair(true),
          {
            type: 'custom:lcards-slider', id: `${id}_opacity_${l.id}`, console: id, preset: 'pills-basic', min_height: 0, view_layout: { 'grid-area': `o_${l.id}` },
            control: { key: `layer.${l.id}.opacity`, min: 0, max: 1, step: 0.05, default: l.opacity },
            // (pills in the structure's light grey, not the preset's run from green to red and not the block's own
            // lit colour: a level beside a lit block, read as a control)
            style: { track: { segments: { gradient: { start: OFF, end: OFF } } } }
          }
        ]
      };
    };
    const overlays = layers.filter((l) => l.kind === 'overlay');
    const layerRows = [...fields, ...overlays].map(layerRow);
    /** A layer's rows in the drawer: the off row, the on row, and the level */
    const layerTracks = (/** @type {typeof layers[number]} */ l) => [
      [`b_${l.id} b_${l.id} c_${l.id}`, `${T.row}px`],
      [`B_${l.id} B_${l.id} C_${l.id}`, `${LIT_ROW}px`],
      [`o_${l.id} o_${l.id} o_${l.id}`, `${Math.round(T.row * 0.42)}px`]
    ];
    /** The drawer's rows: [areas of the three columns, the row's height] */
    const drawerRows = [
      ...(fields.length ? [['h_fields h_fields h_fields', `${T.fine + 10}px`]] : []),
      ...fields.flatMap(layerTracks),
      ...(overlays.length ? [['h_overlays h_overlays h_overlays', `${T.fine + 10}px`]] : []),
      ...overlays.flatMap(layerTracks),
      ['. . .', 'minmax(0, 1fr)']
    ];
    const layerColumn = {
      type: 'custom:lcards-layout-card', id: `${id}_layers`, console: id, view_layout: { 'grid-area': 'layers', overflow: 'hidden' },
      layout: {
        scroll: true,
        'grid-gap': '3px',
        'grid-template-columns': 'minmax(0, 5fr) minmax(0, 3fr) minmax(0, 3fr)',
        'grid-template-rows': drawerRows.map(([, size]) => size).join(' '),
        'grid-template-areas': drawerRows.map(([areas]) => `"${areas}"`).join('\n'),
        // (of a layer's two rows its switch shows one; the level is there while the layer is on)
        areas: Object.fromEntries(layerRows.flatMap((r) => {
          const l = byId(r.id);
          const off = { visible: { when: allOf(follows ? [{ key: `layer.${l.id}.enabled`, state: true, default: l.enabled }] : [], { key: `layer.${l.id}.on`, state: false, default: l.id !== 'clouds' }) } };
          const on = { visible: { when: whileOn(l) } };
          return [[`b_${r.id}`, off], [`c_${r.id}`, off], [`B_${r.id}`, on], [`C_${r.id}`, on], [`o_${r.id}`, on]];
        }))
      },
      cards: [
        ...(fields.length ? [heading('fields', 'FIELDS')] : []),
        ...(overlays.length ? [heading('overlays', 'OVERLAYS')] : []),
        ...layerRows.flatMap((r) => r.cards)
      ]
    };
    // An object that stands on the globe or on the regional map shows with it: the same opacity on the level
    const onGlobe = levels ? { opacity: { map_range: globeShown } } : {};
    const onRegion = { opacity: { map_range: shownAt(1) } };
    const onArea = { opacity: { map_range: shownAt(LV.area) } };
    const hasRegion = !!levels && places.length > 0;
    // The map goes to what is marked. The camera looks at the alert being read, else the tracker whose
    // card is open, else the selected place (the focus chain below): each of them shows on the map. A tap
    // on a place lets go of the other two, a tap on a tracker lets go of the alert, and closing a
    // tracker's card or the alert returns the camera to the selected place.
    const letGoOfAlert = feed ? { 'alert.point': null } : {};
    const selectPlace = (/** @type {any} */ p) => ({ action: 'set-state', values: { place: p.id, 'place.weather': weatherKey(p), 'place.name': p.name.toUpperCase(), 'place.point': pointOf(p), ...(trackers.length ? { tracker: null, 'tracker.point': null } : {}), ...letGoOfAlert } });
    const selectTracker = (/** @type {any} */ t) => ({ action: 'set-state', values: { tracker: t.id, 'tracker.point': `${id}_tracker_0_${t.id}`, ...letGoOfAlert } });
    // Alert areas: every feed on the globe and on the maps, one list and one selection (the objects share
    // `alert`: a tap on any of them writes `alert.*`, on this display only), each feed shown while its switch is on
    // (and count the alerts over each place, `alert.places.<place>.count` and `.severity`: the mark on a place's tile)
    // (each also reports on the selected place: which alerts cover it, for the band)
    const areasOn = (/** @type {string} */ host, /** @type {Record<string, any>} */ shows) => feeds.map((f, n) => ({
      type: 'areas', id: `${id}_alerts_${host}${n ? `_${f.id}` : ''}`, object: `${id}_${host}`, feed: f.id, ...(f.exclude ? { exclude: f.exclude } : {}), select_key: 'alert', ...(host === 'earth' ? {} : { list: 'in_view' }), ...shows,
      ...(places.length ? { places: Object.fromEntries(places.map((p) => [p.id, pointOf(p)])) } : {}),
      visible: { when: allOf(marked(feedOn(f))) },
      ...(resting ? { place: { point_key: 'place.point', point: pointOf(resting) } } : {})
    }));
    // Events: each source is drawn on its own, in its own colour, with its own switch and count
    // (the globe's object counts, for the source's row in the marks drawer; as many as the object takes: the
    // count is honest up to there).
    const dotsOn = (/** @type {string} */ host, /** @type {Record<string, any>} */ shows) => events.map((e) => ({
      type: 'geo_locations', id: `${id}_events_${e.id}_${host}`, object: `${id}_${host}`, source: e.id, shape: e.shape, color: e.color, max: EVENTS_MAX, ...shows, ...(host === 'earth' ? { count_key: `events.${e.id}.count` } : {}),
      visible: { when: allOf(marked(`events.${e.id}.on`)) }
    }));
    const overEarth = [...areasOn('earth', onGlobe), ...dotsOn('earth', onGlobe)];
    const overRegion = hasRegion ? [...areasOn('region', onRegion), ...dotsOn('region', onRegion)] : [];

    // ── The local level: what stands on the street map round the selected place ──
    const hasStreets = hasLocal && places.length > 0;
    const onStreets = { opacity: { map_range: shownAt(LV.local) } };
    /** A kilometre on the street map, scene units */
    const KM = (R * 3) / LOCAL_SPAN;
    /** The selected place on the street map: the rings stand round it, wherever the map is centred */
    const streetSelected = `${id}_street_selected`;
    /** The rings show with the street map, fainter than it */
    const ringsShown = { map_range: shownAt(LV.local, 0.8) };
    /** (and with the places' marks: they are part of what stands round the place) */
    /** The two rings' distances, as asked, in kilometres (a ring is held inside the street map), and their names */
    const rings = consoleRings(params.rings, params.ring_unit);
    const ringsVisible = placesShown.length ? { visible: { when: allOf(placesShown) } } : {};
    const zones = hasStreets ? consoleZones(params.zones, places.map((p) => p.entity).filter(Boolean)) : [];
    const overStreets = hasStreets ? [
      // the alert areas: at this scale the frame lies inside an area, so it is a tint in the alert's colour, with the
      // band over the map. Not selectable here: a tap anywhere would select it and take the map to its middle
      ...feeds.map((f, n) => ({ type: 'areas', id: `${id}_alerts_streets${n ? `_${f.id}` : ''}`, object: `${id}_streets`, feed: f.id, ...(f.exclude ? { exclude: f.exclude } : {}), ...onStreets, visible: { when: allOf(marked(feedOn(f))) } })),
      ...dotsOn('streets', onStreets),
      // range rings round the place: a street map has no scale of its own. A solid ring at the nearer distance and
      // a dashed one at the farther, each named, with the compass points outside the outer one. Each lies on a
      // wider dark ring (a casing, as a road has on a map), so it reads over the busiest streets
      ...[['near', rings.near, undefined], ['far', rings.far, [3, 6]]].flatMap(([name, km, dash]) => [
        { type: 'ring', id: `${id}_ring_${name}_case`, at: streetSelected, radius: Math.round(Number(km) * KM * 100) / 100, width: 5, color: PAGE, opacity: ringsShown, ...ringsVisible },
        { type: 'ring', id: `${id}_ring_${name}`, at: streetSelected, radius: Math.round(Number(km) * KM * 100) / 100, width: 2, ...(dash ? { dash } : {}), color: LIGHT, opacity: ringsShown, ...ringsVisible }
      ])
    ] : [];
    /** A word on the rings: it stands at a distance and a bearing from the selected place (on the ring it names) */
    const ringWord = (/** @type {string} */ name, /** @type {string} */ text, /** @type {number} */ km, /** @type {number} */ bearing, /** @type {string} */ ring) => ({
      // (on a plate of the page's own colour, in the controls' size: read at a glance over the map's lines)
      id: `${id}_ring_word_${name}`, object: `${id}_ring_${ring}`, polar: [Math.round(km * KM * 100) / 100, bearing], marker: 'none', label: text, style: 'tiny', overlap: true,
      text: { label: { position: 'center', font_size: T.control, background: PAGE, background_padding: 4, background_radius: 0 } }, color: LIGHT, visible: { when: allOf(atLevel(LV.local), placesShown) }
    });
    const streetPoints = hasStreets ? [
      { id: streetSelected, object: `${id}_streets`, latlon: { point_key: 'place.point', point: pointOf(resting) }, marker: 'none' },
      // (north, east, south and west just outside the outer ring; each ring's distance on it, to the north-east)
      ringWord('n', 'N', rings.far + 0.4, 0, 'far'), ringWord('e', 'E', rings.far + 0.4, 90, 'far'), ringWord('s', 'S', rings.far + 0.4, 180, 'far'), ringWord('w', 'W', rings.far + 0.4, 270, 'far'),
      ringWord('near', rings.words[0], rings.near, 45, 'near'), ringWord('far', rings.words[1], rings.far, 45, 'far'),
      // the other zones, each with its radius and its name
      ...zones.map((z) => ({
        id: `${id}_zone_${z.id}`, entity: z.entity, latlon: { entity: z.entity }, object: `${id}_streets`, marker: { shape: 'dot', size: Math.round(T.reticle / 4), border: true }, label: z.name, style: 'place',
        text: { label: { position: 'bottom-right' } }, color: LIGHT, zone_radius: true, visible: { when: allOf(atLevel(LV.local), placesShown) }
      }))
    ] : [];

    // (the area's map has the alert areas and the events as the regional map has them)
    const overArea = hasArea && places.length ? [...areasOn('area', onArea), ...dotsOn('area', onArea)] : [];

    /** The weather layers as an object takes them, on the console's keys: fields first (they cover the ground), overlays over them, clouds on top @param {boolean} lit - clouds darken with the night side (a globe) */
    const weatherLayers = (lit) => [...fields, ...layers.filter((l) => l.kind === 'overlay' && l.id !== 'clouds'), ...layers.filter((l) => l.id === 'clouds')].map((l) => ({
      id: l.id,
      layer: l.id,
      ...(l.id === 'clouds' ? { blend: 'screen', ...(lit ? { lit: true } : {}) } : {}),
      opacity: { map_range: { key: `layer.${l.id}.opacity`, default: l.opacity } },
      // (and while the rail's switch over every layer is on)
      visible: { when: allOf({ key: `layer.${l.id}.on`, state: true, default: l.id === 'clouds' }, { key: 'layers.on', state: true, default: true }) }
    }));

    // ── People and devices: a dot with its name on each level's map, while TRACKERS is on. A tap opens a
    // card on a line from the dot: who, where (its zone, or AWAY), how far from home and how old the
    // position is; a tap on the card puts it away. The selected place stays the selected place ──
    const trackersShown = marked('trackers.on');
    /** A place's conditions in a line: the sky, the wind rounded with the way it blows from, the humidity */
    const CONDITIONS = "[[[ if (!entity) return ''; const a = entity.attributes || {}; const parts = [(" + SKY + ").toUpperCase()]; const w = Number(a.wind_speed); if (a.wind_speed !== undefined && a.wind_speed !== null && Number.isFinite(w)) { let t = 'WIND ' + Math.round(w) + (a.wind_speed_unit ? ' ' + a.wind_speed_unit : ''); const b = a.wind_bearing; if (b !== undefined && b !== null && b !== '') t += ' ' + (Number.isFinite(Number(b)) ? ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round((((Number(b) % 360) + 360) % 360) / 45) % 8] : String(b)); parts.push(t); } const h = Number(a.humidity); if (a.humidity !== undefined && a.humidity !== null && Number.isFinite(h)) parts.push(Math.round(h) + '%'); return parts.join(' · '); ]]]";
    /** The same for a place of LCARdS Config: words where nothing is known, and whose weather a place that moves shows */
    const PLACE_CONDITIONS = CONDITIONS.replace("const parts = [", "if (entity.state === 'unavailable') return config.forecast && config.forecast.offset ? 'NO VALUE FOR THIS TIME' : 'NOTHING LINKED TO THIS PLACE'; const parts = entity.state === 'unknown' ? [] : [").replace("return parts.join", "if (a.nearest_place) parts.push('AT ' + String(a.nearest_place).toUpperCase() + ', ' + a.nearest_distance + ' ' + a.distance_unit); return parts.join");
    /** How far from home and how old the position is, in words (the zone home; nothing while either place is unknown) */
    const FAR = "[[[ const home = hass && hass.states && hass.states['zone.home']; const a = entity && entity.attributes; if (!entity) return ''; const mins = Math.max(0, Math.round((Date.now() - new Date(entity.last_updated).getTime()) / 60000)); const age = mins < 60 ? mins + ' min AGO' : mins < 2880 ? Math.round(mins / 60) + ' h AGO' : Math.round(mins / 1440) + ' d AGO'; if (!home || !a || typeof a.latitude !== 'number' || typeof a.longitude !== 'number') return age; const rad = Math.PI / 180, dLat = (a.latitude - home.attributes.latitude) * rad, dLon = (a.longitude - home.attributes.longitude) * rad; const x = Math.sin(dLat / 2) ** 2 + Math.cos(home.attributes.latitude * rad) * Math.cos(a.latitude * rad) * Math.sin(dLon / 2) ** 2; const km = 12742 * Math.asin(Math.sqrt(x)); return (km < 10 ? km.toFixed(1) : Math.round(km)) + ' km FROM HOME · ' + age; ]]]";
    /** A hold on a tile or a card that has an entity opens Home Assistant's own dialog for it (the card's entity, the key's while it follows one) */
    const MORE = { hold_action: { action: 'more-info' } };
    /** Where it is: its zone's name, or AWAY */
    const WHERE = "[[[ if (!entity) return 'ENTITY NOT FOUND'; return entity.state === 'not_home' ? 'AWAY' : entity.state === 'home' ? 'HOME' : String(entity.state).toUpperCase(); ]]]";
    /** Its own name in Home Assistant, or (an entity that is not there) the name from its id */
    const whoIs = (/** @type {{ name: string }} */ t) => `[[[ return '● ' + (entity && entity.attributes && entity.attributes.friendly_name ? entity.attributes.friendly_name : '${t.name}'); ]]]`;
    /** The same on the map, in capitals as the places' names are */
    const whoOnMap = (/** @type {{ name: string }} */ t) => `[[[ return String(entity && entity.attributes && entity.attributes.friendly_name ? entity.attributes.friendly_name : '${t.name}').toUpperCase(); ]]]`;
    const trackerPoints = trackers.flatMap((t) => {
      const at = { entity: t.entity, latlon: { entity: t.entity } };
      const on = (/** @type {number} */ level, /** @type {string} */ object, /** @type {Record<string, any>} */ extra = {}) => [
        {
          id: `${id}_tracker_${level}_${t.id}`, ...at, object, ...extra, marker: { shape: 'dot', size: Math.round(T.reticle / 2.4), border: true },
          label: markName(whoOnMap(t), { selected: `${keyText('tracker')} === '${t.id}'`, card: cardsShown.length ? CARDS_ON : 'true', names: level === 0 ? namesOn : null }), style: 'place', text: plate('bottom-right', TRACKER_ICON), overlap: 'spread',
          // (on a map, a pointer at the frame's edge while it is outside the frame)
          ...(level > 0 ? { pointer: { label: whoOnMap(t) } } : {}),
          // (the one whose card is open in the orange of a selected place: the lit colour is the map's own)
          color: { default: LIGHT, selected: MARK },
          selected: { when: { key: 'tracker', state: t.id, default: false } },
          visible: { when: allOf(trackersShown, levels ? [atLevel(level)] : []) },
          // (and its point, which the camera goes to)
          tap_action: selectTracker(t)
        },
        {
          id: `${id}_tcard_${level}_${t.id}`, ...at, object, ...extra, marker: 'none', overlap: true, color: ON,
          // (its card: while it is the open one, the trackers show and the rail's CARDS switch is on)
          visible: { when: [{ key: 'tracker', state: t.id, default: false }, ...trackersShown, ...cardsShown, ...(levels ? [atLevel(level)] : [])] },
          card: {
            show: 'always', position: 'top-right', offset: [Math.round(T.reticle * 1.6), -Math.round(T.reticle)], width: Math.round(T.tcard * 6.25), leader: { width: LEAD }, outward: true,
            card: {
              type: 'custom:lcards-button', id: `${id}_tcard_card_${level}_${t.id}`, console: id, entity: t.entity, preset: 'outline', min_height: 0, height: Math.round(T.control * 1.6 + T.tcard * 1.3 + T.fine * 1.9),
              text: {
                name: { show: false },
                // (its own name in Home Assistant, as the dot's label on the map)
                label: { content: whoIs(t), show: true, position: 'top-left', font_size: T.control, color: ON },
                close: { content: '✕', show: true, position: 'top-right', font_size: T.control, color: ON },
                value: { content: WHERE, show: true, position: 'center-left', font_size: T.tcard, color: LIGHT, fit: true },
                more: { content: FAR, show: true, text_transform: 'none', position: 'bottom-left', font_size: T.fine, color: OFF }
              },
              style: { card: { color: { background: SMOKE } }, border: { color: ON } },
              // (the card goes and the camera lets go of the tracker: it looks at what is marked, the selected place)
              tap_action: { action: 'set-state', values: { tracker: null, 'tracker.point': null } },
              ...MORE
            }
          }
        }
      ];
      return [...on(0, `${id}_earth`, { alt: 0.3 }), ...(levels && places.length ? on(1, `${id}_region`) : []), ...(hasArea && places.length ? on(LV.area, `${id}_area`) : []), ...(hasLocal && places.length ? on(LV.local, `${id}_streets`) : [])];
    });

    // ── Where the camera looks: the alert being read, else the tracker whose card is open, else the
    // selected place. One point stands where that one stands (a chain of stand-ins, each with the next
    // beside it for when its key is empty); the map views target it, so selecting anything pans the
    // map to it, and the globe view stands over it, so the globe turns to it. The regional map keeps
    // its centre: a place change is a flight across it, not a new map. ──
    const focusOn = hasRegion ? `${id}_region` : `${id}_earth`;
    const focusChain = places.length ? [
      { id: `${id}_focus_place`, latlon: { point_key: 'place.point', point: pointOf(resting) } },
      ...(trackers.length ? [{ id: `${id}_focus_tracker`, latlon: { point_key: 'tracker.point', point: `${id}_focus_place` } }] : []),
      ...(feed ? [{ id: `${id}_focus_alert`, latlon: { point_key: 'alert.point', point: trackers.length ? `${id}_focus_tracker` : `${id}_focus_place` } }] : [])
    ] : [];
    /** The last of the chain: what the camera looks at */
    const focusId = focusChain.length ? focusChain[focusChain.length - 1].id : null;
    const focusPoints = focusId ? [
      ...focusChain.map((f) => ({ ...f, object: focusOn, marker: 'none' })),
      // (the same place on the globe, for the globe view to stand over)
      ...(hasRegion ? [{ id: `${id}_focus_earth`, latlon: { point: focusId }, object: `${id}_earth`, marker: 'none' }] : [])
    ] : [];
    const overId = focusId ? (hasRegion ? `${id}_focus_earth` : focusId) : null;

    // (the camera stays outside the globe and near it: the wheel or a pinch would else take it inside, or out among the stars)
    // (the globe turns and is not moved aside: with its target off the centre every turn to a place or an alert swung
    // the globe across the card, and two fingers that pinch, or a sideways swipe on a touchpad, moved it there unasked)
    const globeLimits = { distance: [Math.round(R * 1.6), R * 10], target: { center: [0, 0, 0], radius: 0 } };

    // ── The globe ──
    const globe = {
      type: 'custom:lcards-astrometrics-card', id: `${id}_globe`, console: id, height: '100%', ...place('globe'),
      // (the date glides to each new offset in the time a play step takes: an even sweep, not hourly frames)
      clock: { date: 'now', rate: 'live', offset: { map_range: { key: 'time.offset_h', default: 0, smooth: PLAY_INTERVAL } } },
      camera: {
        // (a pan moves across the ground)
        ...(levels ? { pan: 'ground' } : {}),
        // (left alone, a globe that was turned or zoomed goes back over the selected place)
        ...(restSeconds ? { reset_after: restSeconds } : {}),
        // with zoom levels the view follows the level the buttons write
        // (a console that is not registered has no value for the level: the camera then stands where the rest of the cards do)
        view: levels ? { key: 'view.level', default: rest, views: ['orbit', ...maps] } : 'orbit',
        views: {
          // (over the selected place, and home's angle until that place is known)
          orbit: { target: [0, 0, 0], yaw: lon, tilt: lat, ...(overId ? { over: overId } : {}), distance: Math.round(R * 3.1), limits: globeLimits },
          // (the maps lie flat where the globe is, north away from the camera)
          // (on a map a drag moves across it, as on a touch-screen map: two fingers pinch, twist to turn and move together to tilt)
          ...(levels ? { region: { target: hasRegion && focusId ? focusId : [0, 0, 0], yaw: 0, tilt: 65, distance: Math.round(R * 3.6), drag: 'pan' } } : {}),
          ...(hasArea ? { area: { target: hasRegion && focusId ? focusId : [0, 0, 0], yaw: 0, tilt: 65, distance: Math.round(R * 3.4), drag: 'pan' } } : {}),
          ...(hasLocal ? { local: { target: hasRegion && focusId ? focusId : [0, 0, 0], yaw: 0, tilt: 60, distance: Math.round(R * 3), drag: 'pan' } } : {}),
          // (a map turned by a twist goes back to north up from the rail: the heading alone, the rest stays as it is)
          ...(levels ? { north: { yaw: 0, drag: 'pan' } } : {}),
          close: { target: [0, 0, 0], yaw: lon, tilt: lat, ...(overId ? { over: overId } : {}), distance: Math.round(R * 1.9), limits: globeLimits }
        }
      },
      backdrop: { stars: { count: 1000 } },
      // the credits: one line of the sources' own words with a mark, and a panel in the size of a control;
      // each layer's time and state go to `layer.<id>.status`, which the layers drawer shows on the layer's row
      // (a field's colour scale: the source's own picture, twice as high as a card draws it, clear of LAYER TIMES at the foot)
      ...(fields.length ? { legend: { position: 'center-right', height: 240 } } : {}),
      source_tags: { mode: 'sources', font_size: T.fine, credits: { font_size: T.control }, state_key: 'layer' },
      // the selected place: its reticle larger, in its selected colour, with hairlines through it;
      // the places' names in the size of a control
      // (the selected one's brackets half as large again, which thickens their strokes with them)
      labels: { selected: { scale: 1.5, hairlines: true }, pointer: { shape: 'block', color: OFF, font_size: T.control }, styles: { place: { font_size: T.name } } },
      // a reticle for each place: a tap selects it (its id, its weather entity and its name in one
      // write) and a hold goes one level down (back to orbit from the last)
      ...(places.length || trackerPoints.length ? {
        points: [...places.flatMap((p) => {
          const at = p.central ? { place: p.id } : p.entity ? { entity: p.entity, latlon: { entity: p.entity } } : { latlon: [p.latitude, p.longitude] };
          const select = places.length > 1 ? {
            // the place the key names is the selected one, on every level and every display that shares the console
            selected: { when: { key: 'place', state: p.id, default: p === resting } },
            // (the others are at full strength too: dimmed, they sank into the map)
            tap_action: selectPlace(p)
          } : { selected: true };
          // (the selected one in an orange that stands off the map's lines; its card and the line to it stay in the lit colour)
          const colours = { color: { default: LIGHT, selected: MARK } };
          // corner brackets with the name up and to the right on a line
          // (its name on a plate against the brackets: no thin line between them)
          const reticle = (/** @type {number} */ level) => ({
            marker: { shape: 'corners', size: T.reticle, border: true }, style: 'place', text: plate('top-right', PLACE_ICON), overlap: 'spread', ...colours,
            label: markName(placeName(p), { selected: places.length > 1 ? `(${keyText('place')} || '${resting?.id ?? ''}') === '${p.id}'` : 'true', card: `(${CARDS_ON} && ${keyText('drawer.place')} === 'false')`, names: level === 0 ? namesOn : null })
          });
          // (its name at the frame's edge too, whether it shows beside the reticle or not)
          const pointer = places.length > 1 ? { pointer: { label: placeName(p) } } : {};
          // (a hold goes one level closer, at this place: it selects it too, so the map never goes to what was tapped before)
          const hold = (/** @type {number} */ level) => (levels ? { hold_action: { action: 'set-state', ...(places.length > 1 ? { values: { ...selectPlace(p).values, 'view.level': level < levels ? level + 1 : 0 } } : { key: 'view.level', value: level < levels ? level + 1 : 0 }) } } : {});
          // The place's card: the selected place's name, its reading in large text and a
          // line of conditions, on a line from its reticle; a tap opens the place deck. It stands on a
          // point of its own at the place, shown while that place is the selected one, the deck is
          // closed and its level shows (a `when` with a list), so the reticle itself never hides.
          /** The head of a place's card: its name's row */
          const HEAD_ROW = T.control + 8;
          const openDeck = { action: 'set-state', values: { 'drawer.place': true, ...shutForDeck } };
          const cardOn = (/** @type {number} */ level, /** @type {string} */ object, /** @type {Record<string, any>} */ extra = {}) => {
            // (at LOCAL the map has room for the forecast in words, as the place's source wrote it)
            const inWords = !!p.central && hasLocal && level === LV.local && consoleReadings(params.readings).length > 0;
            const BODY_ROW = hasOwn(p) ? Math.round(T.card * 1.05 + T.fine * (inWords ? 2.3 : 1.9)) : Math.round(T.fine * 2.4);
            const cell = (/** @type {string} */ area) => (inWords ? { view_layout: { 'grid-area': area } } : {});
            return [{
            // (its colour is the line's: the lit colour, as the selected reticle's)
            id: `${id}_card_${level}_${p.id}`, ...at, object, ...extra, marker: 'none', overlap: true, color: ON,
            visible: { when: [
              ...(places.length > 1 ? [{ key: 'place', state: p.id, default: p === resting }] : []),
              { key: 'drawer.place', state: false, default: true },
              // (and the rail's CARDS and PLACES switches are on)
              ...cardsShown, ...placesShown,
              ...(levels ? [atLevel(level)] : [])
            ] },
            card: {
              show: 'always', position: 'bottom-right', offset: [Math.round(T.reticle * 1.6), Math.round(T.reticle)], width: Math.round(T.card * (inWords ? 5.9 : 3.6)), leader: { width: LEAD }, outward: true,
              // A panel of the console: the place's name on a lit bar, and under it the reading and a line of
              // conditions in a frame of the same colour. A tap on either opens the place deck
              card: {
                type: 'custom:lcards-layout-card', id: `${id}_pcard_${level}_${p.id}`, console: id,
                layout: {
                  ...(inWords ? { height: 'auto' } : { height: `${HEAD_ROW + BODY_ROW}px` }),
                  'grid-gap': '0px', 'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': `${HEAD_ROW}px ${inWords ? `${BODY_ROW}px auto` : 'minmax(0, 1fr)'}`,
                  // (it speaks of today: gone while the timeline is moved, and at a place no source of which writes one)
                  ...(inWords ? { 'grid-template-areas': '"head"\n"body"\n"words"', areas: { words: { visible: { when: [{ key: 'local.summary', state: true, default: false }, { key: 'time.offset_h', state: 0, default: true }] } } } } : {})
                },
                cards: [
                  {
                    type: 'custom:lcards-button', id: `${id}_pcard_head_${level}_${p.id}`, console: id, ...(p.central ? { place: p.id } : {}), preset: 'filled', min_height: 0, ...cell('head'),
                    text: { name: { show: false }, label: { content: placeName(p), show: true, position: 'center-left', font_size: T.control, fit: true }, open: { content: 'PLACE ▸', show: true, position: 'center-right', font_size: T.fine } },
                    style: { card: { color: { background: ON } }, border: { radius: 0 } },
                    tap_action: openDeck, ...(p.weather ? { hold_action: { action: 'more-info', entity: p.weather } } : {})
                  },
                  {
                    type: 'custom:lcards-button', id: `${id}_pcard_body_${level}_${p.id}`, console: id, ...(hasOwn(p) ? { ...readsOf(p), forecast: { offset: { map_range: { key: 'time.offset_h', default: 0, smooth: 0 } } } } : {}),
                    preset: 'outline', min_height: 0, ...cell('body'),
                    text: {
                      name: { show: false },
                      ...(hasOwn(p) ? {
                        value: { content: readingText('temperature'), show: true, text_transform: 'none', position: 'center-left', font_size: T.card, color: LIGHT },
                        more: { content: p.central ? PLACE_CONDITIONS : CONDITIONS, show: true, text_transform: 'none', position: 'bottom-left', font_size: T.fine, color: OFF, fit: { min_font_size: 11 } }
                      } : {
                        // (a place with no weather entity says so)
                        none: { content: 'NO WEATHER ENTITY', show: true, position: 'center-left', font_size: T.fine, color: OFF }
                      })
                    },
                    // (on a dark smoke of the page's own background: the map shows through a little, and the words read over any of it; framed in the head's colour)
                    style: { card: { color: { background: SMOKE } }, border: { radius: 0, color: ON, ...(inWords ? { width: FRAME } : {}) } },
                    tap_action: openDeck, ...(p.weather ? MORE : {})
                  },
                  ...(inWords ? [{
                    // (over the frame's lower edge, so one frame goes round both, with a thin line between them)
                    type: 'custom:lcards-button', id: `${id}_pcard_words_${level}_${p.id}`, console: id, place: p.id, preset: 'outline', min_height: 0, height: Math.round(T.fine * 5.9), view_layout: { 'grid-area': 'words', margin: `-${FRAME}px 0 0 0`, 'z-index': 1 },
                    text: { name: { show: false }, words: { content: '{entity.attributes.summary}', show: true, text_transform: 'none', position: 'top-left', font_size: T.fine, color: LIGHT, padding: { top: 6, left: 8, right: 8 }, fit: { max_lines: 5, min_font_size: 11 } } },
                    style: { card: { color: { background: SMOKE } }, border: { radius: 0, color: ON, width: { top: 0, right: FRAME, bottom: FRAME, left: FRAME } } },
                    tap_action: openDeck
                  }, {
                    type: 'custom:lcards-button', id: `${id}_pcard_line_${level}_${p.id}`, console: id, preset: 'filled', min_height: 0, height: 1, view_layout: { 'grid-area': 'words', margin: `-${FRAME}px ${FRAME}px 0 ${FRAME}px`, 'align-self': 'start', 'z-index': 2 },
                    text: { name: { show: false } }, style: { card: { color: { background: OFF } }, border: { radius: 0 } }, tap_action: openDeck
                  }] : [])
                ]
              }
            }
          }];
          };
          return [
            // on the globe (with zoom levels: while the globe shows)
            // (the globe turns to the selected place, so another one can leave the frame of a short card: it has a pointer too)
            {
              id: pointOf(p), ...at, object: `${id}_earth`, alt: 0.3, ...reticle(0), ...select, ...hold(0), ...pointer,
              ...(levels || placesShown.length ? { visible: { when: allOf(levels ? [atLevel(0)] : [], placesShown) } } : {})
            },
            // the same place on the regional map and the street map, each while its map shows. On the street map it
            // is a position mark with its zone's radius and no name: the map names the town itself, larger than a
            // reticle's label, and a reticle over streets hides what it marks
            // (outside the frame a place has a pointer at the frame's edge, with how far it is: a tap selects it, and the map goes there)
            ...(levels ? [{ id: `${id}_region_${p.id}`, ...at, object: `${id}_region`, ...reticle(1), ...select, ...hold(1), ...pointer, visible: { when: allOf(atLevel(1), placesShown) } }] : []),
            // (the area's map: a reticle as on the regional map)
            ...(hasArea ? [{ id: `${id}_area_${p.id}`, ...at, object: `${id}_area`, ...reticle(LV.area), ...select, ...hold(LV.area), ...pointer, visible: { when: allOf(atLevel(LV.area), placesShown) } }] : []),
            ...(hasLocal ? [{ id: `${id}_street_${p.id}`, ...at, object: `${id}_streets`, marker: { shape: 'dot', size: Math.round(T.reticle / 3), border: true }, overlap: true, ...colours, ...select, ...hold(LV.local), ...(places.length > 1 ? { pointer: p.central ? true : { label: p.name.toUpperCase() } } : {}), ...(p.central || p.entity.startsWith('zone.') ? { zone_radius: true } : {}), visible: { when: allOf(atLevel(LV.local), placesShown) } }] : []),
            // (the place's card, on each level's own map)
            ...cardOn(0, `${id}_earth`, { alt: 0.3 }),
            ...(levels ? cardOn(1, `${id}_region`) : []),
            ...(hasArea ? cardOn(LV.area, `${id}_area`) : []),
            ...(hasLocal ? cardOn(LV.local, `${id}_streets`) : [])
          ];
        }), ...trackerPoints, ...streetPoints, ...focusPoints]
      } : {}),
      objects: [{
        type: 'sphere', id: `${id}_earth`, radius: R, line_width: 0,
        ...(levels ? { opacity: { map_range: globeShown } } : {}),
        // the real Earth's Sun on a globe that holds still over home
        body: 'earth', turn: false,
        image: 'builtin:earth_blue_marble',
        lighting: 'sun',
        night: { image: 'builtin:earth_night_lights' },
        // (the air's own blue, whatever the theme's accent is)
        atmosphere: { color: AIR },
        // fields first (they cover the planet), overlays over them, clouds on top
        layers: weatherLayers(true)
      },
      ...overEarth,
      // REGION: a map round the resting place where the globe was, with the same weather layers on
      // the same keys. It keeps that centre: the camera flies across it to whatever is selected. It
      // fades in as the level goes from 0 to 1 (and out again toward 2).
      ...(levels && places.length ? [{
        type: 'map', id: `${id}_region`, latlon: { point: pointOf(resting) }, span: regionWidth, size: R * 3, endless: true, detail, ...MAP_GREYS,
        opacity: { map_range: shownAt(1) },
        ...(layers.length ? { layers: weatherLayers(false) } : {})
      }] : []),
      ...overRegion,
      // AREA: a map of the country round what the camera looks at, between the region and the streets, with
      // the same weather layers: at this width the radar shows a cell of rain and which side of the town it is on
      ...(hasArea && places.length ? [{
        type: 'map', id: `${id}_area`, at: /** @type {string} */ (focusId), latlon: { point: /** @type {string} */ (focusId) }, span: AREA_SPAN, size: R * 3, endless: true, detail: 'high', ...MAP_GREYS,
        opacity: { map_range: shownAt(LV.area) },
        ...(layers.length ? { layers: weatherLayers(false) } : {})
      }] : []),
      ...overArea,
      // LOCAL: a street map of a few kilometres round what the camera looks at, standing at that spot of
      // the regional map, so the level changes on one target. It starts the first time it shows.
      ...(hasLocal && places.length ? [{
        type: 'map', id: `${id}_streets`, render: 'streets', at: /** @type {string} */ (focusId), latlon: { point: /** @type {string} */ (focusId) }, span: LOCAL_SPAN, size: R * 3, endless: true, ...MAP_GREYS,
        opacity: { map_range: shownAt(LV.local) }
      }] : []),
      ...overStreets]
    };

    // ── The level: a block for each stop (the highest on top), and a step either side ──
    /** One of several cards in a row of which the key's state shows one: each in a track that closes */
    const oneOf = (/** @type {string} */ key, /** @type {[string | number, Record<string, any>][]} */ byState, /** @type {string | number} */ first) => ({
      'grid-gap': '0px',
      'grid-template-columns': byState.map(() => 'minmax(0, 1fr)').join(' '),
      'grid-template-rows': 'minmax(0, 1fr)',
      'grid-template-areas': `"${byState.map(([state]) => `s_${state}`).join(' ')}"`,
      areas: Object.fromEntries(byState.map(([state]) => [`s_${state}`, { visible: { when: { key, state, default: state === first } } }]))
    });
    const levelNames = ['Orbit', ...maps.map((m) => m[0].toUpperCase() + m.slice(1))];
    /**
     * A block of the console (the references' number blocks): square, its name at the bottom
     * right. `follow` colours it by a key's state; without one it is a dark control.
     */
    const block = (/** @type {string} */ name, /** @type {string} */ text, /** @type {Record<string, any> | null} */ follow, /** @type {Record<string, any>} */ action, /** @type {string} */ area) => ({
      type: 'custom:lcards-button', id: `${id}_${name}`, console: id, preset: 'filled', min_height: 0, view_layout: { 'grid-area': area },
      // (a dark block's text is light)
      // (fitted: in Large text on the narrowest screen a console is for, LAYERS and PLACES ran out of their blocks at the left)
      text: { label: { content: text.toUpperCase(), show: true, position: 'bottom-right', font_size: T.control, fit: ONE_LINE, ...(follow ? {} : { color: LIGHT }) } },
      style: { card: { color: { background: follow ? { map_range: follow } : DARK } } },
      tap_action: { action: 'set-state', ...action }
    });
    /** A number in the middle of its cell: the font's digits stand high in their line, by a fourteenth of its size @param {number} size @param {number} [height] - of the cell, px */
    const centred = (size, height = T.row + 4) => ({ x_percent: 50, y_percent: Math.round(500 + (size * 72) / height) / 10, anchor: 'middle', baseline: 'middle', font_size: size });
    /** A step of the level: one in or one out, held inside the levels there are */
    const step = (/** @type {string} */ name, /** @type {string} */ text, /** @type {number} */ by, /** @type {string} */ area) => ({
      ...block(name, text, null, { key: 'view.level', step: by, min: 0, max: levels, default: rest }, area),
      text: { label: { content: text, show: true, position: 'center', font_size: T.control, color: LIGHT } }
    });
    /** By the level: `lit` on level n, `quiet` on the others (the resting level on a fresh display) */
    const byLevel = (/** @type {number} */ n, /** @type {string} */ lit, /** @type {string} */ quiet) => ({ map_range: n === 0
      ? { key: 'view.level', zero: lit, non_zero: quiet, default: rest === 0 ? lit : quiet }
      : { key: 'view.level', [String(n)]: lit, zero: quiet, non_zero: quiet, default: rest === n ? lit : quiet } });
    /** A level's block on the rail: dark, and the selected one outlined in the lit colour (the references' selected module) */
    const levelBlock = (/** @type {string} */ name, /** @type {number} */ n) => ({
      type: 'custom:lcards-button', id: `${id}_level_${name.toLowerCase()}`, console: id, preset: 'outline', min_height: 0, view_layout: { 'grid-area': `l_${n}` },
      text: { name: { show: false }, label: { content: name.toUpperCase(), show: true, position: 'bottom-right', font_size: T.control, color: byLevel(n, ON, OFF) } },
      style: { card: { color: { background: byLevel(n, 'var(--primary-background-color)', DEEP) } }, border: { color: byLevel(n, ON, DEEP) } },
      tap_action: { action: 'set-state', key: 'view.level', value: n }
    });
    /** A deep block of the rail with light text: a step of the level */
    const deep = (/** @type {Record<string, any>} */ card) => ({ ...card, text: { name: { show: false }, label: { ...card.text.label, color: OFF } }, style: { card: { color: { background: DEEP } } } });
    /** What stands between two groups of the rail, over the grid's own gap, px */
    const GROUP = 10;
    const zoom = levels ? [
      ...levelNames.map((name, n) => levelBlock(name, n)),
      deep(step('zoom_in', '+', 1, 'zin')),
      deep(step('zoom_out', '-', -1, 'zout')),
      // north up again after a twist: the map's heading alone (its row is there on the maps, not over the globe).
      // A small dark pill, as the references' utility pills
      {
        type: 'custom:lcards-button', id: `${id}_north`, preset: 'lozenge', min_height: 0, view_layout: { 'grid-area': 'north', margin: `0 0 ${GROUP}px 0` },
        text: { name: { show: false }, label: { content: 'NORTH UP', show: true, position: 'center', font_size: T.fine, color: OFF } },
        style: { card: { color: { background: DEEP } }, border: { color: ON } },
        tap_action: { action: 'fly-to', card: `${id}_globe`, view: 'north', duration: 600 }
      }
    ] : [];

    // The marks drawer's rows: [the row's cards, its areas, its height]. A row is a block lit while its switch is on
    /** @type {{ cards: any[], areas: string, height: string, when: any, orbit: boolean }[]} */
    const markRows = [];
    const markRow = (/** @type {string} */ name, /** @type {string} */ text, /** @type {string} */ key, /** @type {{ short?: string, color?: string, shape?: string, when?: any, off?: boolean, orbit?: boolean }} */ more = {}) => {
      // (`off`: the switch is off until it is tapped)
      const follow = (/** @type {string} */ lit, /** @type {string} */ quiet) => ({ map_range: { key, active: lit, inactive: quiet, default: more.off ? quiet : lit } });
      const tap_action = { action: 'set-state', key, toggle: true, default: !more.off };
      const cell = (/** @type {string} */ part, /** @type {Record<string, any>} */ text, /** @type {any} */ background) => ({ type: 'custom:lcards-button', id: `${id}_mark_${name}${part}`, console: id, preset: 'filled', min_height: 0, view_layout: { 'grid-area': `m_${name}${part}` }, text: { name: { show: false }, ...text }, style: { card: { color: { background } } }, tap_action });
      markRows.push({
        cards: [
          // (the mark as the map draws it, in its source's colour)
          ...(more.color ? [{ ...cell('_g', {}, DEEP), icon: SHAPE_ICONS[more.shape ?? 'dot'] ?? SHAPE_ICONS.dot, show_icon: true, icon_area: 'none', icon_style: { color: more.color, size: Math.round(T.control * (more.shape && more.shape !== 'dot' ? 1 : 0.6)), position: 'center' } }] : []),
          cell('', { label: { content: text, show: true, position: 'center-left', font_size: T.control, fit: true } }, follow(ON, OFF)),
          ...(more.short ? [cell('_c', { label: { content: more.short, show: true, position: 'center', font_size: T.fine, color: LIGHT, fit: true } }, follow(LIT_CELL, DARK))] : [])
        ],
        areas: `${more.color ? `m_${name}_g` : `m_${name}`} m_${name} ${more.short ? `m_${name}_c` : `m_${name}`}`,
        height: `${T.row}px`,
        when: more.when ?? null,
        orbit: more.orbit === true
      });
    };
    /** @type {{ name: string, text: string, at: number }[]} the drawer's headings, each before the row it was added at */
    const markHeads = [];
    const markHead = (/** @type {string} */ name, /** @type {string} */ text) => markHeads.push({ name, text, at: markRows.length });
    if (hasMarks) {
      if (feed) markHead('areas', 'ALERT AREAS');
      // (a row for each feed, with how many of its alerts are in force; following LCARdS Config, while the feed is switched on there)
      for (const f of feeds) markRow(`areas_${f.id}`, `[[[ return ${JSON.stringify(`${f.name} · `)} + ${countText(`alert.feeds.${f.id}.count`)}; ]]]`, feedOn(f), { short: f.short, ...(followsFeeds ? { when: { key: `alert.feeds.${f.id}.enabled`, state: true, default: f.enabled } } : {}) });
      if (events.length) markHead('events', 'EVENTS');
      for (const e of events) markRow(`events_${e.id}`, `${e.name} · {console:events.${e.id}.count}`, `events.${e.id}.on`, { short: e.short, color: e.color, shape: e.shape });
      if (trackers.length || places.length) markHead('map', 'ON THE MAP');
      if (trackers.length) markRow('trackers', `TRACKERS · ${trackers.length}`, 'trackers.on');
      if (places.length) { markRow('places', `PLACES · ${places.length}`, 'places.on'); if (hasNames) markRow('names', 'PLACE NAMES', 'names.on', { off: true, ...(levels ? { when: atLevel(0), orbit: true } : {}) }); markRow('cards', 'PLACE CARDS', 'cards.on'); }
    }
    /** The drawer's grid rows, the headings in their places */
    const markTracks = markRows.flatMap((r, n) => [...markHeads.filter((h) => h.at === n).map((h) => [`mh_${h.name} mh_${h.name} mh_${h.name}`, `${T.fine + 10}px`]), [r.areas, r.height]]);
    const markCards = [
      ...markHeads.map((h) => ({ ...heading(h.name, h.text), id: `${id}_marks_${h.name}`, view_layout: { 'grid-area': `mh_${h.name}` } })),
      ...markRows.flatMap((r) => r.cards)
    ];

    // ── The rail at the left of the map: a block for each drawer with its count in a cell of its own
    // (lit while the drawer is open), a switch for the events, and the level ──
    // (PLACE NAMES has its row on the globe only: the maps show their names)
    const orbitOnly = markRows.some((r) => r.orbit) ? 1 : 0;
    const marksListed = markRows.filter((r) => !r.orbit && r.when?.default !== false).length;
    const markCount = orbitOnly ? `[[[ return ${marksListed} + (Number(${keyText('view.level')}) < 0.5 ? 1 : 0); ]]]` : String(marksListed);
    /** @type {Record<string, { text: string, count: string }>} */
    const drawerNames = {
      // (how many layers show: the globe counts them, beside each layer's state)
      layers: { text: 'Layers', count: '{console:layer.count}' },
      // (how many kinds of mark the drawer has a switch for)
      marks: { text: 'Marks', count: markCount },
      place: { text: 'Places', count: String(places.length) },
      // (how many alerts are in force: the areas object counts them)
      alert: { text: 'Alerts', count: `[[[ return ${countText('alert.count')}; ]]]` }
    };
    /**
     * The block of an open drawer: outlined on the page's own background with its word lit, as the selected level is.
     * A block that is only filled with the lit colour looks as the ones at rest do in the alert modes of one grey, and to who does not see the blue
     * @param {any} card @param {any} word @param {any} edge
     */
    const opened = (card, word, edge) => ({ ...card, preset: 'outline', text: { name: { show: false }, label: { ...card.text.label, color: word } }, style: { card: { color: { background: PAGE } }, border: { color: edge, radius: 0 } } });
    /** @param {string} name @returns {any[]} a drawer's cards on the rail: its count's cell and its block */
    const drawerBlocks = (name) => {
      const toggle = { key: `drawer.${name}`, toggle: true, default: false };
      const open = { key: `drawer.${name}`, active: ON, inactive: OFF, default: OFF };
      // The alerts: both cells red while any is in force. Closing the drawer also puts the alert being read away (its mark on the map, its
      // band on the timeline), so nothing stays behind. Two blocks, of which the drawer's state shows one
      if (name === 'alert') {
        const shut = { values: { 'drawer.alert': false, 'alert.index': null, 'alert.feed': null } };
        // (every feed: the number on it is of all of them)
        const opens = { values: { 'drawer.alert': true, 'alert.feed': null } };
        const state = (/** @type {boolean} */ isOpen) => ({ visible: { when: { key: 'drawer.alert', state: isOpen, default: !isOpen } } });
        return [
          {
            ...block('drawer_alert_count', '', { key: 'alert.count', non_zero: ALERT, default: DARK }, opens, 'c_alert'),
            text: { label: { content: drawerNames.alert.count, show: true, ...centred(T.value) } }
          },
          {
            type: 'custom:lcards-layout-card', id: `${id}_drawer_alert_states`, console: id, view_layout: { 'grid-area': 'd_alert' },
            layout: { glide_changes: false, 'grid-gap': '0px', 'grid-template-columns': 'minmax(0, 1fr) minmax(0, 1fr)', 'grid-template-rows': 'minmax(0, 1fr)', 'grid-template-areas': '"s_shut s_open"', areas: { s_shut: state(false), s_open: state(true) } },
            cards: [
              block('drawer_alert', drawerNames.alert.text, { key: 'alert.count', non_zero: ALERT, default: OFF }, opens, 's_shut'),
              // (open: the red stays as an outline and in the word, so the open drawer shows on its block)
              opened(block('drawer_alert_close', drawerNames.alert.text, null, shut, 's_open'), { map_range: { key: 'alert.count', non_zero: ALERT, default: ON } }, { map_range: { key: 'alert.count', non_zero: ALERT, default: ON } })
            ]
          }
        ];
      }
      // LAYERS and PLACE are one at a time (both open leave the map no room): opening one closes the
      // other. Two blocks, of which the drawer's state shows one: the shut one opens, the open one closes
      const others = SIDE_DRAWERS.filter((d) => d !== name && drawers.includes(d));
      const opens = others.length ? { values: { [`drawer.${name}`]: true, ...(name === 'place' ? shutForDeck : Object.fromEntries(others.map((d) => [`drawer.${d}`, false]))) } } : { key: `drawer.${name}`, value: true };
      /** @type {string | undefined} the key of the switch over everything the drawer lists (the layers, the marks) */
      const all = { layers: 'layers.on', marks: 'marks.on' }[name];
      const state = (/** @type {boolean} */ isOpen) => ({ visible: { when: { key: `drawer.${name}`, state: isOpen, default: !isOpen } } });
      const dark = 'var(--primary-background-color)';
      return [
        all ? {
          // The drawer's own switch, in the cell of its count: lit with the count while what it lists shows,
          // dark while all of it is hidden (the plain map, the bare map). Each keeps its own switch for when it is on again
          type: 'custom:lcards-button', id: `${id}_${name}_all`, console: id, preset: 'filled', min_height: 0, view_layout: { 'grid-area': `c_${name}` },
          text: {
            name: { show: false },
            label: { content: drawerNames[name].count, show: true, ...centred(T.value), color: { map_range: { key: all, active: dark, inactive: OFF, default: dark } } }
          },
          style: { card: { color: { background: { map_range: { key: all, active: ON, inactive: DEEP, default: ON } } } } },
          tap_action: { action: 'set-state', key: all, toggle: true, default: true }
        } : {
          // the count's cell opens the drawer
          ...block(`drawer_${name}_count`, '', null, opens, `c_${name}`),
          text: { label: { content: drawerNames[name].count, show: true, ...centred(T.value), color: LIGHT } }
        },
        {
          type: 'custom:lcards-layout-card', id: `${id}_drawer_${name}_states`, console: id, view_layout: { 'grid-area': `d_${name}` },
          layout: { glide_changes: false, 'grid-gap': '0px', 'grid-template-columns': 'minmax(0, 1fr) minmax(0, 1fr)', 'grid-template-rows': 'minmax(0, 1fr)', 'grid-template-areas': '"s_shut s_open"', areas: { s_shut: state(false), s_open: state(true) } },
          cards: [
            block(`drawer_${name}`, drawerNames[name].text, open, opens, 's_shut'),
            opened(block(`drawer_${name}_close`, drawerNames[name].text, open, { key: `drawer.${name}`, value: false }, 's_open'), ON, ON)
          ]
        }
      ];
    };
    // (twelve columns: a count or a switch takes five and its name seven; the two steps take six each)
    const twelve = (/** @type {string} */ a, /** @type {string} */ b = a, /** @type {number} */ first = 5) => `${Array(first).fill(a).join(' ')} ${Array(12 - first).fill(b).join(' ')}`;
    /** A block that only fills the rail */
    const fill = (/** @type {string} */ name, /** @type {string} */ colour) => ({
      type: 'custom:lcards-button', id: `${id}_rail_${name}`, preset: 'filled', min_height: 0, view_layout: { 'grid-area': name },
      style: { card: { color: { background: colour } }, border: { radius: 0 } }
    });
    /** A gap between two groups of the rail: the references tell groups apart by a gap, with no caption */
    const gap = [twelve('.'), `${GROUP - 4}px`];
    // (the rail's buttons share the height there is: none is lower than a finger needs, and nothing is left over)
    // (in Large text as well: rows as high as its other controls left the feeds no room on a wall tablet)
    const RAIL_ROW = Math.min(T.row, 48);
    const pairRow = (/** @type {string} */ d) => [twelve(`c_${d}`, `d_${d}`), `minmax(${RAIL_ROW}px, 1fr)`];
    // The rail over ALERTS: a button for each area feed with how many of its alerts are in force (together the number on
    // ALERTS), whose tap opens the list of that feed's alone. (The events' counts stand in the MARKS drawer, with their switches.) (The rail's height is shared by the rows open on a fresh display; a feed that is switched off now has half a share, for when it is on.) They share the height as the rail's other buttons do; a low screen scrolls them
    const COUNT_ROW = T.fine + 12;
    const countRows = [
      ...feeds.map((f) => ({
        area: `n_${f.id}`, name: f.name, feed: f.id, on: f.enabled !== false || f.id === 'enabled', key: `alert.feeds.${f.id}.count`,
        // (following LCARdS Config: while the feed is switched on there; the one for every other feed while any of those is in force)
        when: !followsFeeds ? null : f.id === 'enabled' ? { key: `alert.feeds.${f.id}.count`, above: 0, default: false } : { key: `alert.feeds.${f.id}.enabled`, state: true, default: f.enabled },
        tap_action: { action: 'set-state', values: { 'drawer.alert': true, 'alert.feed': f.id, 'alert.index': null } }
      }))
    ];
    const railRows = [
      [twelve('cap_t'), `${T.row}px`],
      // what is drawn on the map: each drawer with the switch over all it lists
      ...drawers.filter((d) => d === 'layers' || d === 'marks').map(pairRow),
      ...(drawers.includes('place') ? [gap, pairRow('place')] : []),
      ...(levels ? [gap] : []),
      // (the highest level on top, as the view goes down to the ground)
      ...levelNames.map((_, n) => [twelve(`l_${n}`), `minmax(${RAIL_ROW}px, 1fr)`]).reverse(),
      ...(levels ? [[twelve('zin', 'zout', 6), `minmax(${RAIL_ROW}px, 1fr)`], gap, [twelve('north'), `${RAIL_ROW + GROUP}px`]] : []),
      [twelve('fill'), `minmax(0, ${countRows.length ? Math.round(countRows.reduce((sum, r) => sum + (r.on ? 1 : 0.5), 0) * 10) / 10 : 1}fr)`],
      // (the alerts at the foot, where the references keep their alert)
      ...(drawers.includes('alert') ? [gap, pairRow('alert')] : []),
      // (it only fills: on a low screen its height goes to the feeds)
      [twelve('cap_b'), `clamp(12px, 16% - 102px, ${Math.round(T.row * 0.7)}px)`]
    ];
    /** On the feed the list is kept to: `lit`; on the others `quiet` */
    const byFeed = (/** @type {string} */ of, /** @type {string} */ lit, /** @type {string} */ quiet) => ({ map_range: { key: 'alert.feed', [of]: lit, default: quiet } });
    const railBlocks = countRows.length ? {
      type: 'custom:lcards-layout-card', id: `${id}_rail_fill`, console: id, view_layout: { 'grid-area': 'fill', overflow: 'hidden' },
      layout: {
        // (the gap is in each row, so a closed one leaves none)
        scroll: true, glide_changes: false, 'grid-gap': '0px', 'grid-template-columns': 'minmax(0, 1fr)',
        'grid-template-rows': countRows.map((r) => `minmax(${COUNT_ROW + 4}px, 1fr)`).join(' '),
        'grid-template-areas': countRows.map((r) => `"${r.area}"`).join('\n'),
        ...(countRows.some((r) => r.when) ? { areas: Object.fromEntries(countRows.filter((r) => r.when).map((r) => [r.area, { visible: { when: r.when } }])) } : {})
      },
      cards: countRows.map((r) => ({
        type: 'custom:lcards-button', id: `${id}_rail_${r.area}`, console: id, preset: 'outline', min_height: 0, view_layout: { 'grid-area': r.area, margin: '4px 0 0 0' },
        // (the name leaves the number its room, and a long one is cut: nothing here is smaller than the fine size)
        text: {
          name: { show: false },
          label: { content: r.name, show: true, position: 'center-left', font_size: T.fine, color: byFeed(r.feed, ON, OFF), padding: { left: 8, right: Math.round(T.fine * 2.4) }, fit: { ...ONE_LINE, min_font_size: T.fine } },
          // (what is in force counts whether its outlines are drawn or not: while they are hidden in the marks drawer the number is as quiet as the name)
          ...Object.fromEntries([
            ['count', byFeed(r.feed, ON, LIGHT), [{ key: feedOn({ id: r.feed }), state: true, default: true }, { key: 'marks.on', state: true, default: true }]],
            ['count_hidden', OFF, [{ key: feedOn({ id: r.feed }), state: false, default: false }]],
            ['count_unmarked', OFF, [{ key: feedOn({ id: r.feed }), state: true, default: true }, { key: 'marks.on', state: false, default: false }]]
          ].map(([name, color, when]) => [name, { content: `[[[ return ${countText(r.key)}; ]]]`, position: 'center-right', font_size: T.fine, color, padding: { right: 8 }, show: { when } }]))
        },
        // (the feed whose list is open is outlined, as the level on show is)
        style: { card: { color: { background: byFeed(r.feed, PAGE, DEEP) } }, border: { color: byFeed(r.feed, ON, DEEP), radius: 0 } },
        tap_action: r.tap_action
      }))
    } : fill('fill', DEEP);
    const railFills = [railBlocks, fill('cap_b', DARK)];
    const rail = {
      type: 'custom:lcards-layout-card', id: `${id}_rail`, ...(levels ? { console: id } : {}), ...place('rail'),
      layout: {
        'grid-gap': '4px',
        'grid-template-columns': 'repeat(12, minmax(0, 1fr))',
        'grid-template-rows': railRows.map(([, size]) => size).join(' '),
        'grid-template-areas': railRows.map(([areas]) => `"${areas}"`).join('\n'),
        // (north up is asked on a map: over the globe its row is closed)
        ...(levels ? { areas: { north: { visible: { when: { key: 'view.level', above: 0.5, default: rest > 0 } } } } } : {})
      },
      cards: [...drawers.flatMap(drawerBlocks), ...zoom, ...railFills]
    };

    /**
     * The rail's head and the start of the header's bar as one elbow: it stands in the rail's column and reaches
     * over the gap into the header's first cell. An elbow measures a share of the window and not of its card, so
     * it is two: one as high as the row, whose bar grows with the rail and turns round the frame's corner, and one
     * after it (its least bar is 10 px, 2 of them over the first) that holds the bend under the header's bar
     * (an outer curve of 0 would take the inner one with it)
     */
    const reach = 8 + Math.round(T.row * 1.4);
    const elbow = (/** @type {string} */ name, /** @type {Record<string, any>} */ segment, /** @type {Record<string, any>} */ place) => ({
      type: 'custom:lcards-elbow', id: `${id}_corner_${name}`, min_height: 0, elbow: { type: 'header-left', segment: { ...segment, color: SWEEP } }, view_layout: { 'grid-area': name, ...place }
    });
    const corner = {
      type: 'custom:lcards-layout-card', id: `${id}_corner`,
      view_layout: { 'grid-area': 'rail', 'align-self': 'start', margin: `0 -${reach}px 0 0`, 'z-index': 2 },
      layout: { height: `${T.row}px`, 'grid-gap': '0px', 'grid-template-columns': `minmax(0, 1fr) ${reach + 8}px`, 'grid-template-rows': 'minmax(0, 1fr)', 'grid-template-areas': '"arm bend"' },
      cards: [
        elbow('arm', { bar_width: FRAME_CURVE + 8, bar_height: T.row, outer_curve: FRAME_CURVE, inner_curve: 0 }, {}),
        elbow('bend', { bar_width: 10, bar_height: Math.round(T.row * 0.4), outer_curve: 1, inner_curve: Math.round(T.row * 0.4) }, { margin: '0 0 0 -2px' })
      ]
    };

    // ── The marks drawer: a switch for each thing that stands on the map. The alert areas by their feed, the
    // events by their source (each with the colour of its dots and how many there are), then the trackers,
    // the places and the places' cards ──
    const marksColumn = hasMarks ? {
      type: 'custom:lcards-layout-card', id: `${id}_marks`, console: id, view_layout: { 'grid-area': 'marks', overflow: 'hidden' },
      layout: {
        scroll: true,
        'grid-gap': '3px',
        'grid-template-columns': `${Math.round(T.row * 0.62)}px minmax(0, 5fr) minmax(0, 3fr)`,
        'grid-template-rows': [...markTracks.map(([, size]) => size), 'minmax(0, 1fr)'].join(' '),
        'grid-template-areas': [...markTracks.map(([areas]) => `"${areas}"`), '". . ."'].join('\n'),
        ...(markRows.some((r) => r.when) ? { areas: Object.fromEntries(markRows.filter((r) => r.when).flatMap((r) => [...new Set(r.areas.split(' '))].map((a) => [a, { visible: { when: r.when } }]))) } : {})
      },
      cards: markCards
    } : null;

    // ── Header: the title, and what the map shows now (the place, the level, the time) ──
    /** The selected place's name: a card that says it follows the place, so a place renamed in LCARdS Config is renamed here */
    const named = anyCentral ? { place_key: 'place', ...(resting?.central ? { place: resting.id } : {}) } : {};
    const nameNow = anyCentral ? `[[[ return ${SELECTED_NAME}; ]]]` : '{console:place.name}';
    const firstName = (/** @type {string} */ position, /** @type {number} */ size, more = {}) => (resting && !resting.central ? { first: { content: resting.name.toUpperCase(), position, font_size: size, ...more, show: { when: { key: 'place', state: '', default: true } } } } : {});
    // ── The list of places (a console with more than one): it drops over the map's corner under the header's
    // place while `list.places` is on. Each place with its reading now, the selected one outlined; a tap selects
    // it and closes the list. A last row opens the place deck. Every row is an area that closes with the key, so
    // the shut list has no height and the map under it takes every tap ──
    const listShown = { visible: { when: { key: 'list.places', state: true, default: false } } };
    /**
     * How wide a word of the header is, px: by its letters (Antonio's widths; a wider font shrinks to the cell),
     * with a text's own 8 px at either side. The words then stand evenly whatever they say
     */
    const wordWidth = (/** @type {string} */ word) => Math.ceil([...word.toUpperCase()].reduce((sum, ch) => sum + (LETTERS[ch] ?? 0.47), 0) * T.place) + 18;
    const levelWord = (/** @type {string} */ name) => `· ${name.toUpperCase()} ·`;
    const ZONE_ROOM = Math.round(T.fine * 2.6);
    // (moved: the widest day and hour there is, and the zone)
    const HEAD = { level: levels ? wordWidth(levelWord(levelNames[rest])) : 0, now: wordWidth('NOW'), moved: wordWidth('MON 30 00:00') + ZONE_ROOM, end: Math.round(T.row * 0.45), gap: 6 };
    // (the place is the last word, by the end cap: the list's right edge is the word's)
    const listRight = HEAD.end + HEAD.gap;
    const placesList = places.length > 1 ? {
      type: 'custom:lcards-layout-card', id: `${id}_places_list`, console: id,
      // (as wide as LIST_WIDTH, its right edge under the header's place: the margin at its left is the rest of the map's cell)
      view_layout: { 'grid-area': 'globe', 'align-self': 'start', 'z-index': '3', margin: `0 ${listRight}px 0 max(0px, calc(100% - ${Math.round(T.glance * 2.7) + listRight}px))` },
      layout: {
        // (the gap is in each row, over a ground of the page's black: the map does not show between the names)
        height: 'auto', 'grid-gap': '0px', 'grid-template-columns': 'minmax(0, 1fr)',
        'grid-template-rows': Array(places.length + 1).fill(`${T.row + 3}px`).join(' '),
        'grid-template-areas': [...places.map((p) => `"pl_${p.id}"`), '"pl_deck"'].join('\n'),
        // (the ground too, though it lies over all the rows: a button with no room of its own still takes the taps where it stands)
        areas: Object.fromEntries([...places.map((p) => `pl_${p.id}`), 'pl_deck', 'pl_ground'].map((a) => [a, listShown]))
      },
      cards: [
        { type: 'custom:lcards-button', id: `${id}_list_ground`, preset: 'filled', min_height: 0, view_layout: { 'grid-area': 'pl_ground', 'grid-column': '1', 'grid-row': '1 / -1' }, text: { name: { show: false } }, style: { card: { color: { background: PAGE } }, border: { radius: 0 } }, tap_action: { action: 'none' } },
        ...places.map((p) => {
          const bySelected = (/** @type {string} */ lit, /** @type {string} */ quiet) => ({ map_range: { key: 'place', ...Object.fromEntries(places.map((o) => [o.id, o === p ? lit : quiet])), default: p === resting ? lit : quiet } });
          const picks = selectPlace(p);
          return {
            type: 'custom:lcards-button', id: `${id}_list_${p.id}`, console: id, ...readsOf(p), preset: 'outline', min_height: 0, view_layout: { 'grid-area': `pl_${p.id}`, margin: '0 0 3px 0', 'z-index': 1 },
            text: {
              name: { show: false },
              label: { content: placeName(p), show: true, position: 'center-left', font_size: T.control, padding: BESIDE, color: bySelected(ON, LIGHT), fit: true },
              ...(hasOwn(p) ? { value: { content: readingText('temperature'), show: true, text_transform: 'none', position: 'center-right', font_size: T.control, color: bySelected(ON, LIGHT) } } : {})
            },
            style: onPage(bySelected(ON, DARK)),
            tap_action: { ...picks, values: { ...picks.values, 'list.places': false } },
            ...(p.weather ? { hold_action: { action: 'more-info' } } : {})
          };
        }),
        {
          type: 'custom:lcards-button', id: `${id}_list_deck`, console: id, preset: 'filled', min_height: 0, view_layout: { 'grid-area': 'pl_deck', 'z-index': 1 },
          text: { name: { show: false }, label: { content: 'PLACE DECK ▸', show: true, position: 'center-right', font_size: T.fine } },
          style: { card: { color: { background: OFF } }, border: { radius: 0 } },
          tap_action: { action: 'set-state', values: { 'drawer.place': true, 'list.places': false, ...shutForDeck } }
        }
      ]
    } : null;

    // The console's header, as the references' (Titan.DS): a short cap, a long bar with a thin rule under it,
    // small chips under the bar (the console's name, the date, the clock), and where the references have their
    // title, what the map shows in large text: the time, the level and the place, which is the title. Each of the three is a tap: the
    // place opens the list of places (or, with one place, its deck), the level steps to the next and round again,
    // the time returns to now. A square cap ends it.
    /**
     * Under the header's bar: what is late, and nothing while all is well (the maintainer, 2026-12-30). A layer
     * whose last picture is too old, an alert feed that is not received: the map card lists them in `layer.late.<n>`.
     * Each layer's own time stands in the layers drawer
     */
    const lateRows = Array.from({ length: LATE }, (_, n) => n + 1);
    /** What a plate calls a layer or feed: the first part of a layer's name, whose alerts a country's feed has, any other feed in full */
    const lateName = (/** @type {number} */ n, /** @type {string} */ isFeed) => `((name) => /^weather alerts, /i.test(name) ? name.slice(16) + ' alerts' : ${isFeed} ? name : name.split(',').slice(0, Math.max(1, name.split(',').length - 1)).join(','))(${keyText(`layer.late.${n}.name`)}).toUpperCase()`;
    const hasList = places.length > 1;
    /** A word of the header is a tap with no block behind it: none on hover or press either */
    const bare = { style: { card: { color: { background: { default: 'transparent', hover: 'transparent', pressed: 'transparent' } } } } };
    /** The time's word: NOW in a narrow cell, the day and hour in a wide one. The time shows one of the two, and the bar takes what the other leaves */
    const whenWord = (/** @type {string} */ name) => ({
      // (in the map's orange while the timeline is away from now: a tap returns it)
      type: 'custom:lcards-button', id: `${id}_when${name === 'moved' ? '_moved' : ''}`, console: id, preset: 'text-only', min_height: 0, view_layout: { 'grid-area': `when_${name}` },
      // (a time is the display's own, whichever place is selected: its zone stands beside it)
      // (a moved time stands against its zone, at the right of its cell: the cell is as wide as the widest day and hour,
      // and a shorter one left a gap before the zone)
      text: { shown: { content: '{console:time.offset_h:hours_from_now}', show: true, position: name === 'moved' ? 'center-right' : 'center-left', font_size: T.place, fit: ONE_LINE, color: name === 'moved' ? MARK : OFF, ...(name === 'moved' ? { padding: { right: ZONE_ROOM } } : {}) }, ...(name === 'moved' ? { zone: { content: ZONE, show: true, position: 'center-right', font_size: T.fine, color: MARK } } : {}) }, ...bare,
      tap_action: { action: 'set-state', key: 'time.offset_h', value: 0 }
    });
    const beside = `0 ${HEAD.gap}px`;
    const header = {
      type: 'custom:lcards-layout-card', id: `${id}_header`, console: id, ...place('header'),
      layout: {
        // (no gap between the columns: each closed word would leave its own behind. The bar and the end cap have a margin)
        'grid-gap': '6px 0px',
        // (the time first, then the level, then the place by the end cap: the time is the word whose width changes,
        // and before the others it moves nothing but the bar's end. The maintainer's pick, Q184, 2027-01-01)
        'grid-template-columns': `${Math.round(T.row * 1.4)}px minmax(0, 1fr) ${HEAD.now}px ${HEAD.moved}px${levels ? levelNames.map((name) => ` ${wordWidth(levelWord(name))}px`).join('') : ''}${places.map((p) => ` ${wordWidth(p.name)}px`).join('')} ${HEAD.gap + HEAD.end}px`,
        'grid-template-rows': `${Math.round(T.row * 0.4)}px 3px minmax(0, 1fr)`,
        'grid-template-areas': [['cap', 'bar'], ['.', 'rule'], ['.', 'late']].map((left) => `"${[...left, 'when_now', 'when_moved', ...(levels ? levelNames.map((_, n) => `level_${n}`) : []), ...places.map((p) => `showing_${p.id}`), 'end'].join(' ')}"`).join('\n'),
        // (a cell for each word the level and the time can show, each as wide as its word: the one shown is open)
        // (and a cell as wide as each place's name, of which the selected place's is open: the title stands close
        // to the level's word whatever its length; its one card lies across them all)
        areas: { ...Object.fromEntries(places.map((p) => [`showing_${p.id}`, { visible: { when: { key: 'place', state: p.id, default: p === resting } } }])), ...(levels ? Object.fromEntries(levelNames.map((_, n) => [`level_${n}`, { visible: { when: { key: 'view.level', state: n, default: n === rest } } }])) : {}), when_now: { visible: { when: { key: 'time.offset_h', state: 0, default: true } } }, when_moved: { visible: { when: { key: 'time.offset_h', not_state: 0, default: false } } } }
      },
      cards: [
        { type: 'custom:lcards-button', id: `${id}_bar`, preset: 'filled', min_height: 0, view_layout: { 'grid-area': 'bar', margin: beside }, style: { card: { color: { background: SWEEP } }, border: { radius: 0 } } },
        { type: 'custom:lcards-button', id: `${id}_bar_rule`, preset: 'filled', min_height: 0, view_layout: { 'grid-area': 'rule', margin: beside }, style: { card: { color: { background: SWEEP } }, border: { radius: 0 } } },
        { type: 'custom:lcards-button', id: `${id}_bar_end`, preset: 'filled', min_height: 0, view_layout: { 'grid-area': 'end', margin: `0 0 0 ${HEAD.gap}px` }, style: { card: { color: { background: SWEEP } }, border: { radius: 0 } } },
        {
          type: 'custom:lcards-layout-card', id: `${id}_late`, console: id, view_layout: { 'grid-area': 'late', overflow: 'hidden', margin: beside },
          layout: {
            glide_changes: false, 'grid-gap': '0px', 'grid-template-columns': `${lateRows.map(() => 'minmax(0, 1fr)').join(' ')} ${T.fine * 6}px`, 'grid-template-rows': 'minmax(0, 1fr)',
            'grid-template-areas': `"${lateRows.map((n) => `late_${n}`).join(' ')} late_more"`,
            areas: { ...Object.fromEntries(lateRows.map((n) => [`late_${n}`, { visible: { when: { key: `layer.late.${n}.name`, not_state: '', default: false } } }])), late_more: { visible: { when: { key: 'layer.late.count', above: LATE, default: false } } } }
          },
          cards: [...lateRows.map((n) => ({
            type: 'custom:lcards-button', id: `${id}_late_${n}`, console: id, preset: 'text-only', min_height: 0, view_layout: { 'grid-area': `late_${n}` },
            text: {
              name: { show: false },
              // (the time leads the words: `30 DEC 03:00 · STALE`, `RECEIVED 30 DEC 03:10 · UPDATE FAILED`)
              label: {
                content: `[[[ const at = ${keyText(`layer.late.${n}.status`)}.split(' · ')[0], since = at.startsWith('RECEIVED '), none = ['held', 'nodata'].includes(${keyText(`layer.late.${n}.state`)}); return ${lateName(n, 'since')} + ': ' + (none ? 'NO PICTURE FOR THIS TIME' : since ? 'NOT RECEIVED SINCE ' + at.slice(9) : /\\d/.test(at) ? 'LAST PICTURE ' + at : at); ]]]`,
                show: true, position: 'center-left', font_size: T.fine, color: PAGE, background: AREA_COLORS[1], background_padding: 5, background_radius: 0, padding: { left: 5, right: 12 }, fit: ONE_LINE
              }
            },
            tap_action: { action: 'none' }
          })), {
            // (more are late than there are plates: how many)
            type: 'custom:lcards-button', id: `${id}_late_more`, console: id, preset: 'text-only', min_height: 0, view_layout: { 'grid-area': 'late_more' },
            text: { name: { show: false }, label: { content: `[[[ return '+' + (Number(${keyText('layer.late.count')}) - ${LATE}) + ' MORE'; ]]]`, show: true, position: 'center-left', font_size: T.fine, color: PAGE, background: AREA_COLORS[1], background_padding: 5, background_radius: 0, padding: { left: 5, right: 5 }, fit: ONE_LINE } },
            tap_action: { action: 'none' }
          }]
        },
        ...(places.length ? [{
          type: 'custom:lcards-button', id: `${id}_showing`, console: id, ...named, preset: 'text-only', min_height: 0, view_layout: { 'grid-row': '1 / -1', 'grid-column': `${5 + (levels ? levelNames.length : 0)} / ${5 + (levels ? levelNames.length : 0) + places.length}` },
          text: { place: { content: nameNow, show: true, position: 'center-right', font_size: T.place, fit: ONE_LINE, color: TITLE }, ...firstName('center-right', T.place, { color: TITLE }) }, ...bare,
          tap_action: hasList ? { action: 'set-state', key: 'list.places', toggle: true, default: false } : { action: 'set-state', values: { 'drawer.place': true, ...shutForDeck } }
        }] : []),
        // (a word for each level, of which the level shows its own: a tap goes to the next, and from the last to the first)
        ...(levels ? levelNames.map((name, n) => ({
          type: 'custom:lcards-button', id: `${id}_word_level_${n}`, console: id, preset: 'text-only', min_height: 0, view_layout: { 'grid-area': `level_${n}` },
          text: { label: { content: levelWord(name), show: true, position: 'center', font_size: T.place, fit: ONE_LINE, color: OFF } }, ...bare,
          tap_action: { action: 'set-state', key: 'view.level', value: (n + 1) % levelNames.length }
        })) : []),
        whenWord('now'), whenWord('moved')
      ]
    };

    // ── What the readouts read ──
    const anyWeather = places.some(hasOwn);
    // The readouts show the selected place: their cards take their entity from the key the
    // reticles write (entity_key) and have none of their own, so a place without a weather
    // entity leaves the readouts empty. The resting place is the key's declared default.
    // Away from now on the timeline the cards read the forecast for that hour as their entity
    // (`forecast.offset` follows the timeline's key, in whole hours: no glide), so the same
    // templates show it; with no forecast for that time the entity reads as unavailable.
    const forecast = { offset: { map_range: { key: 'time.offset_h', default: 0, smooth: 0 } } };
    // While the key has no value (a console pasted with no declaration, a display that opens it for the
    // first time, the Studio's preview) a card stays on its own entity: the resting place's weather, which is
    // also the key's declared default. A place with no weather entity writes NO_WEATHER, which is not an
    // entity id: the cards then have no entity, and that place's readouts are empty, not the resting place's.
    // (a place of LCARdS Config is read by its id: `place_key`, over the entity, which its actions still use)
    const own = { ...readsOf(resting), entity_key: 'place.weather', ...(anyCentral ? { place_key: 'place' } : {}) };
    // ── The place deck (the drawer under the map): the selected place's readings, and its chart on the
    // timeline's own hours, so the timeline's cursor runs through both ──
    // what the readouts are (a forecast, or nothing: no weather entity, or no forecast for the timeline's time)
    const status = {
      type: 'custom:lcards-button', id: `${id}_place_status`, console: id, ...own, forecast, preset: 'text-only', min_height: 0,
      // (what the selected place has, for the column at LOCAL and its card, and for FORECAST: `local.<reading>`, `local.entity.<n>`, `local.daily.<reading>`)
      ...(anyCentral ? { state_key: 'local' } : {}),
      // only read: with no action of its own a button toggles its entity (weather.turn_off, which no one has)
      tap_action: { action: 'none' },
      text: {
        none: { content: 'NO WEATHER ENTITY FOR THIS PLACE', position: 'center-left', font_size: T.fine, color: OFF, show: { when: { key: 'place.weather', state: NO_WEATHER, default: !hasOwn(resting) } } },
        // (the card's entity is the forecast while the timeline is away from now)
        ...(anyCentral ? { place: { content: PLACE_STATUS, text_transform: 'none', position: 'center-left', font_size: T.fine, color: OFF, show: true, fit: true } } : {}),
        forecast: { content: "[[[ if (!entity || String(entity.entity_id).startsWith('weather.place_') || !config.forecast || !config.forecast.offset) return ''; return entity.attributes.forecast_time ? 'FORECAST' : 'NO FORECAST FOR THIS TIME'; ]]]", position: 'center-left', font_size: T.fine, color: OFF, show: true }
      }
    };
    // (a copy of it that does not write to the console)
    const { state_key: _stateKey, ...statusOnly } = /** @type {any} */ (status);
    // The console has a span control: buttons write the span's name to `time.span`, and the
    // timeline's range, its marks, the chart's window and PLAY follow it. Ten days only where a layer
    // reaches past two.
    const spans = /** @type {(keyof typeof SPANS)[]} */ (['24h', '3d', ...(ahead > 48 ? ['10d'] : [])]);
    /** A setting with a value for each span (it steps: `smooth: 0`) */
    const bySpan = (/** @type {(span: typeof SPANS[keyof typeof SPANS]) => number | string} */ pick, /** @type {boolean} */ glides = false) => (
      { map_range: { key: 'time.span', ...Object.fromEntries(spans.map((n) => [n, pick(SPANS[n])])), default: pick(SPANS[SPAN]), ...(glides ? {} : { smooth: 0 }) } });
    // The deck: a strip of the places (a tap selects one, at any level), the readings as
    // switches that show their value at the timeline's time, and a chart for each reading that is on, all
    // on the timeline's own hours: the cursor runs through the lanes and every chart.
    const picked = anyWeather ? consoleReadings(params.readings) : [];
    /** The slots for the selected place's own entities (at places of LCARdS Config; a typed place has its list) */
    const ownSlots = anyCentral && picked.length ? Array.from({ length: OWN_TILES }, (_, i) => i + 1) : [];
    /** While the tile of a reading (or an own entity) at LOCAL was the last that was tapped @param {string} name */
    const tappedAt = (name) => ({ key: 'deck.focus', state: name, default: false });
    const ownOn = (/** @type {number} */ n) => ({ key: `deck.own.${n}`, state: true, default: false });
    const strip = {
      type: 'custom:lcards-layout-card', id: `${id}_strip`, console: id,
      // (more places than fit: the strip scrolls sideways, with a block at each edge that says how many are off it)
      view_layout: { 'grid-area': 'strip', overflow: 'hidden' },
      // (the places, then a gap and the people and devices)
      layout: { scroll: true, 'grid-gap': '4px', 'grid-template-columns': [...places.map(() => 'clamp(170px, 22%, 260px)'), ...(trackers.length ? ['8px', ...trackers.map(() => 'clamp(140px, 18%, 220px)')] : [])].join(' '), 'grid-template-rows': 'minmax(0, 1fr)' },
      // (every card is placed by its column: a place's alert bar shares its tile's cell)
      cards: [...places.flatMap((p, n) => {
        /** By the selected place: `lit` for this one, `rest` for the others (the resting place is the selected one on a fresh display) */
        const bySelected = (/** @type {string} */ lit, /** @type {string} */ rest) => ({ map_range: { key: 'place', ...Object.fromEntries(places.map((o) => [o.id, o === p ? lit : rest])), default: p === resting ? lit : rest } });
        const cell = { 'grid-column': String(n + 1), 'grid-row': '1' };
        return [{
          // on the page's own background, with a bar at its left: lit, as the line under it, while it is the selected place
          type: 'custom:lcards-button', id: `${id}_strip_${p.id}`, console: id, ...(hasOwn(p) ? { ...readsOf(p), forecast } : {}), preset: 'outline', min_height: 0,
          // (selected on the map: the strip moves to its tile)
          view_layout: { ...cell, scroll_into_view: { when: { key: 'place', state: p.id, default: p === resting } } },
          text: {
            // (the preset's own name field would write the weather entity's name)
            name: { show: false },
            label: { content: placeName(p), show: true, position: 'top-left', font_size: T.control, padding: BESIDE, color: bySelected(ON, LIGHT) },
            ...(hasOwn(p) ? {
              sky: { content: p.central ? PLACE_SKY : `[[[ return entity ? (${SKY}).toUpperCase() : ''; ]]]`, show: true, text_transform: 'none', position: 'bottom-left', font_size: T.fine, padding: BESIDE, color: OFF },
              value: { content: readingText('temperature'), show: true, text_transform: 'none', position: 'center-right', font_size: T.control, color: LIGHT }
            } : {
              // (a place with no weather entity says so)
              sky: { content: 'NO WEATHER ENTITY', show: true, position: 'bottom-left', font_size: T.fine, padding: BESIDE, color: OFF }
            })
          },
          style: onPage(bySelected(ON, DARK)),
          // (a lone place has nothing to choose; with no action of its own a button toggles its entity,
          // and a weather entity cannot be switched: Home Assistant was asked for weather.turn_off)
          tap_action: places.length > 1 ? selectPlace(p) : { action: 'none' },
          ...(p.weather ? MORE : {})
        },
        // (the line under the selected one: a button's sides are all of one colour)
        ...(places.length > 1 ? [{
          type: 'custom:lcards-button', id: `${id}_strip_line_${p.id}`, console: id, preset: 'filled', min_height: 0, height: 3, view_layout: { ...cell, 'align-self': 'end', 'z-index': '1' },
          text: { name: { show: false } }, style: { card: { color: { background: bySelected(ON, 'transparent') } }, border: { radius: 0 } }, tap_action: selectPlace(p)
        }] : []),
        // a bar along the tile's left edge while an alert is in force over the place, in the colour of the
        // most severe one (the tile's own cell, a few px of it; a tap on it is a tap on the tile)
        ...(feed ? [{
          type: 'custom:lcards-button', id: `${id}_strip_alert_${p.id}`, console: id, preset: 'filled', min_height: 0,
          view_layout: { ...cell, margin: `0 calc(100% - ${ALERT_BAR}px) 0 0`, 'z-index': '1' },
          text: { name: { show: false } },
          style: { card: { color: { background: bySeverity(`alert.places.${p.id}.severity`, 'transparent') } }, border: { radius: 0 } },
          ...(places.length > 1 ? { tap_action: selectPlace(p) } : {}),
          // (a hold on the bar is a hold on the tile under it)
          ...(p.weather ? { hold_action: { action: 'more-info', entity: p.weather } } : {})
        }] : [])];
      }),
      // a divider, then a tile for each tracker: where it is; a tap opens its card on the map
      ...(trackers.length ? [{ type: 'custom:lcards-button', id: `${id}_strip_gap`, preset: 'filled', min_height: 0, view_layout: { 'grid-column': String(places.length + 1), 'grid-row': '1' }, style: { card: { color: { background: DARK } } } }] : []),
      ...trackers.map((t, n) => {
        const bySelected = (/** @type {string} */ lit, /** @type {string} */ rest) => ({ map_range: { key: 'tracker', [t.id]: lit, default: rest } });
        const tile = (/** @type {string} */ name, /** @type {string} */ area, /** @type {Record<string, any>} */ tap) => ({
          type: 'custom:lcards-button', id: `${id}_strip_tracker_${name}${t.id}`, console: id, entity: t.entity, preset: 'outline', min_height: 0, view_layout: { 'grid-area': area },
          text: {
            name: { show: false },
            label: { content: whoIs(t), show: true, position: 'top-left', font_size: T.control, padding: BESIDE, color: bySelected(ON, LIGHT), fit: true },
            where: { content: WHERE, show: true, position: 'bottom-left', font_size: T.fine, padding: BESIDE, color: OFF }
          },
          style: onPage(bySelected(ON, DARK)),
          tap_action: tap, ...MORE
        });
        // Two tiles, of which the selection shows one (as the drawers' blocks): a tap on the tracker's tile
        // opens its card on the map, a tap on the selected one's closes it again
        const shown = (/** @type {boolean} */ isSelected) => ({ visible: { when: { key: 'tracker', [isSelected ? 'state' : 'not_state']: t.id, default: !isSelected } } });
        return {
          type: 'custom:lcards-layout-card', id: `${id}_strip_tracker_states_${t.id}`, console: id, view_layout: { 'grid-column': String(places.length + 2 + n), 'grid-row': '1', scroll_into_view: { when: { key: 'tracker', state: t.id, default: false } } },
          layout: { 'grid-gap': '0px', 'grid-template-columns': 'minmax(0, 1fr) minmax(0, 1fr)', 'grid-template-rows': 'minmax(0, 1fr)', 'grid-template-areas': '"t_rest t_open"', areas: { t_rest: shown(false), t_open: shown(true) } },
          cards: [
            tile('', 't_rest', selectTracker(t)),
            tile('close_', 't_open', { action: 'set-state', values: { tracker: null, 'tracker.point': null } })
          ]
        };
      })]
    };
    /** A tile's value: beside three rows of tiles there is room for the size read across the room, more rows are lower */
    const tileValue = picked.length > 6 ? T.control : T.value;
    /** (JavaScript) whether the card's entity has no value for a reading */
    const missing = (/** @type {string} */ attribute) => `[undefined, null, ''].includes(entity && entity.attributes ? entity.attributes['${attribute}'] : null)`;
    /** What a tile says where the place has no value for its reading at the timeline's time @param {string} attribute @param {string} [position] */
    const noValue = (attribute, position = 'bottom-right') => ({ content: `[[[ return ${missing(attribute)} ? ({ '-1': 'NOT RECORDED', 0: 'NOT REPORTED', 1: 'NO FORECAST' })[Math.sign(config.forecast ? Number(config.forecast.offset) || 0 : 0)] : ''; ]]]`, show: true, position, font_size: T.fine, padding: { bottom: 5, ...(position.endsWith('left') ? BESIDE : {}) }, fit: ONE_LINE, color: OFF });
    /** By whether a reading's chart is drawn: its switch is on and the place has data for it (its chart counts its lines) */
    const drawn = (/** @type {keyof typeof READINGS} */ name, /** @type {string} */ yes, /** @type {string} */ no) => ({ map_range: { key: `deck.data.${name}`, 'above:0': yes, zero: no, default: /** @type {any} */ (READINGS[name]).on ? yes : no } });
    const readingSwitch = (/** @type {keyof typeof READINGS} */ name) => {
      const r = /** @type {any} */ (READINGS[name]);
      return {
        type: 'custom:lcards-button', id: `${id}_${name}`, console: id, ...own, forecast, preset: 'toggle-tab', min_height: 0, view_layout: { 'grid-area': `r_${name}` },
        text: {
          name: { show: false },
          label: { content: r.label.toUpperCase(), show: true, position: 'top-left', font_size: T.fine, padding: BESIDE, color: drawn(name, ON, OFF), fit: ONE_LINE },
          // (a long value, a pressure with its unit, shrinks to the tile)
          value: { content: readingText(r.attribute, false, ''), show: true, text_transform: 'none', position: 'bottom-right', font_size: tileValue, padding: { bottom: 7, ...(canCompare(name) ? { left: SOURCES_BLOCK + 4 } : {}) }, fit: ONE_LINE, color: LIGHT },
          // (a reading the place has no value for says so, in the value's place)
          none: noValue(r.attribute),
          ...(name === 'pressure' ? { from: { content: TENDENCY, show: true, position: 'top-right', font_size: T.fine, color: LIGHT } } : {}),
          // (the way the wind blows from, across from the name: beside the number it took the name's room)
          ...(name === 'wind' ? { from: { content: WIND_FROM, show: true, position: 'top-right', font_size: T.fine, color: LIGHT } } : {})
        },
        // (the bar at its left says whether its chart is on)
        style: onPage(drawn(name, ON, DARK)),
        tap_action: { action: 'set-state', key: `deck.${name}`, toggle: true, default: r.on === true },
        ...MORE
      };
    };
    /** Whether a reading's sources can be compared: lines and columns, at places of LCARdS Config (an index is blocks: two would lie on each other) */
    const canCompare = (/** @type {keyof typeof READINGS} */ name) => anyCentral && /** @type {any} */ (READINGS[name]).type !== 'blocks';
    const compared = (/** @type {keyof typeof READINGS} */ name, /** @type {boolean} */ yes) => ({ key: `deck.compare.${name}`, state: yes, default: !yes });
    /**
     * The number in a tile's corner: how many sources the place has for the reading. A tap draws a line for each.
     * It is there with two or more, and with one while they are compared, so it can be let go at a place with one.
     */
    const sourcesBlock = (/** @type {keyof typeof READINGS} */ name) => {
      const block = (/** @type {string} */ as) => ({
        type: 'custom:lcards-button', id: `${id}_sources_${name}${as === 'one' ? '_one' : ''}`, console: id, preset: 'filled', min_height: 0, height: SOURCES_BLOCK, view_layout: { 'grid-area': as },
        text: { name: { show: false }, label: { content: `{console:deck.sources.${name}}`, show: true, ...centred(T.fine, SOURCES_BLOCK), color: { map_range: { key: `deck.compare.${name}`, active: PAGE, inactive: LIGHT, default: LIGHT } } } },
        style: { card: { color: { background: { map_range: { key: `deck.compare.${name}`, active: ON, inactive: DARK, default: DARK } } } }, border: { radius: 0 } },
        // (on: the reading's own chart too, or there would be nothing to compare on)
        tap_action: { action: 'set-state', key: `deck.compare.${name}`, toggle: true, default: false }
      });
      return {
        type: 'custom:lcards-layout-card', id: `${id}_sources_${name}_states`, console: id, view_layout: { 'grid-area': `r_${name}`, 'place-self': 'end start', 'z-index': 1 },
        layout: {
          glide_changes: false, 'grid-gap': '0px', 'grid-template-columns': `${SOURCES_BLOCK}px`, 'grid-template-rows': 'auto auto', 'grid-template-areas': '"many"\n"one"',
          areas: {
            many: { visible: { when: { key: `deck.sources.${name}`, above: 1, default: false } } },
            one: { visible: { when: [{ key: `deck.sources.${name}`, below: 2, default: true }, compared(name, true)] } }
          }
        },
        cards: [block('many'), block('one')]
      };
    };
    /** The readings in pairs: the rows of their block (an odd one out has the row to itself) */
    const pairs = picked.reduce((/** @type {string[][]} */ rows, name, n) => { if (n % 2) rows[rows.length - 1].push(`r_${name}`); else rows.push([`r_${name}`]); return rows; }, []);
    /** The grid of a block of readings; `more`: a row under them, as high as what it holds @param {string} [more] */
    const readingGrid = (more = '') => ({
      scroll: true,
      'grid-gap': '4px', 'grid-template-columns': 'minmax(0, 1fr) minmax(0, 1fr)',
      'grid-template-rows': `${T.fine + 6}px${pairs.map(() => ` minmax(${T.row}px, ${Math.round(T.row * 1.4)}px)`).join('')}${pairs.length ? '' : ' minmax(0, 1fr)'}${more ? ' auto' : ''}`,
      'grid-template-areas': ['"status status"', ...pairs.map((row) => `"${row[0]} ${row[1] ?? row[0]}"`), ...(pairs.length ? [] : ['". ."']), ...(more ? [`"${more} ${more}"`] : [])].join('\n')
    });
    // The selected place's own entities (LCARdS Config > Weather > Places), under its readings and at every level:
    // a tap puts one in the charts or takes it out, as its tile at LOCAL does. A row for two is there while the
    // place has them (a row that closes leaves no gap: each tile has its own ground under it)
    const TILE_GAP = 4, OWN_ROW = Math.round(T.row * 1.2);
    const ownTiles = ownSlots.length ? {
      type: 'custom:lcards-layout-card', id: `${id}_own_tiles`, console: id, view_layout: { 'grid-area': 'own' },
      layout: {
        glide_changes: false, 'grid-gap': `0px ${TILE_GAP}px`, 'grid-template-columns': 'minmax(0, 1fr) minmax(0, 1fr)',
        'grid-template-rows': Array(OWN_TILES / 2).fill(`${OWN_ROW + TILE_GAP}px`).join(' '),
        'grid-template-areas': Array.from({ length: OWN_TILES / 2 }, (_, i) => `"own_${i * 2 + 1} own_${i * 2 + 2}"`).join('\n'),
        areas: Object.fromEntries(ownSlots.map((n) => [`own_${n}`, { visible: { when: { key: 'local.entity.count', above: n - 1, default: false } } }]))
      },
      cards: ownSlots.map((n) => {
        const lit = (/** @type {string} */ yes, /** @type {string} */ no) => ({ map_range: { key: `deck.own.${n}`, active: yes, inactive: no, default: no } });
        return {
          type: 'custom:lcards-button', id: `${id}_own_tile_${n}`, console: id, entity_key: `local.entity.${n}`, preset: 'toggle-tab', min_height: 0, height: OWN_ROW, view_layout: { 'grid-area': `own_${n}`, 'align-self': 'start' },
          text: {
            name: { show: false },
            label: { content: OWN_NAME, show: true, position: 'top-left', font_size: T.fine, padding: BESIDE, color: lit(ON, OFF), fit: ONE_LINE },
            value: { content: OWN_STATE, show: true, text_transform: 'none', position: 'bottom-right', font_size: tileValue, padding: { bottom: 7 }, fit: ONE_LINE, color: LIGHT }
          },
          style: onPage(lit(ON, DARK)),
          tap_action: { action: 'set-state', key: `deck.own.${n}`, toggle: true, default: false },
          ...MORE
        };
      })
    } : null;
    const readingBlock = {
      type: 'custom:lcards-layout-card', id: `${id}_readings`, console: id,
      // (the tiles share the room there is; more than fit at TILE_MIN: the block scrolls)
      view_layout: { 'grid-area': 'readings', overflow: 'hidden' },
      layout: readingGrid(),
      cards: [{ ...status, view_layout: { 'grid-area': 'status' } }, ...picked.map(readingSwitch), ...picked.filter(canCompare).map(sourcesBlock)]
    };
    /** While the selected place has a weather entity */
    const hasWeather = { key: 'place.weather', not_state: NO_WEATHER, default: hasOwn(resting) };
    const window = { graph_span: bySpan((sp) => `${sp.to - sp.from}h`), span: { offset: bySpan((sp) => `+${sp.to}h`) } };
    // A pane of the deck: a chart on the timeline's own hours, with nothing but its lines. Its name stands
    // over the plot in its line's colour (no mark beside it), the scale's range at the other end, and
    // no axis numbers: a tab's width at the pane's left comes out of the room the axis numbers had, so every
    // plot still starts where the timeline's hours start.
    const paneStyle = { typography: { font_size: T.fine }, colors: { grid: 'alpha(var(--lcars-card-top-color, var(--lcards-gray-dark)), 0.4)' }, yaxis: { labels: { show: false, width: CHART_AXIS - PANE_TAB - 4 }, show_range: true }, xaxis: { labels: { show: false } }, legend: { show: true, position: 'top', align: 'left', show_icon: false, font_size: T.fine, text_transform: 'uppercase' } };
    /** A reading's lines: what was recorded and what is forecast, as one name (`group`: the group whose joined pane they are in) */
    const readingSources = (/** @type {keyof typeof READINGS} */ name, /** @type {string} */ colour, /** @type {Record<string, any>} */ more = {}, group = '') => {
      const r = /** @type {any} */ (READINGS[name]);
      const source = { ...own, attribute: r.attribute, name: (r.direction && !(more.compare && !more.compare.when) ? `${r.label} and direction` : r.chart ?? r.label).toUpperCase(), ...more };
      // (an index is blocks, and the wind's line has its direction as arrows under it)
      const drawn = r.type === 'blocks' ? { ...source, type: 'blocks' } : source;
      // (alone in its chart a reading is grey as it was recorded and lit as it is forecast; beside others it has its colour throughout)
      const ownColour = (/** @type {string} */ alone) => (group && colour !== alone ? { map_range: { key: `deck.shown.${group}`, 'below:2': alone, default: colour } } : colour);
      const lines = (/** @type {Record<string, any>} */ as, /** @type {Record<string, any>} */ ahead = {}) => [...(r.recorded === false ? [] : [{ ...as, color: colour === ON ? OFF : ownColour(OFF) }]), { ...as, forecast: { type: 'hourly' }, color: ownColour(ON), ...ahead }];
      return [...lines(drawn, anyCentral && r.type === undefined ? { marks: ['source'] } : {}), ...(r.direction ? lines({ ...own, ...(more.visible ? { visible: more.visible } : {}), attribute: r.direction, name: 'DIRECTION', type: 'arrows' }) : [])];
    };
    // Compared sources in one chart, or each in a row of its own under the others on one scale
    const sourcesSplit = (/** @type {string} */ name, /** @type {boolean} */ yes) => ({ key: `deck.split.sources.${name}`, state: yes, default: !yes });
    const splitBySource = (/** @type {string} */ name) => ({ start: { when: sourcesSplit(name, true) }, chip: false, columns: 1 });
    const atPlace = { place_key: 'place', ...(own.place ? { place: own.place } : {}) };
    const paneChart = (/** @type {string} */ name, /** @type {string} */ area, /** @type {Record<string, any>} */ more) => ({
      // (every chart of the deck is in one sync_group: the same plot edges as the timeline's margins)
      type: 'custom:lcards-chart', id: `${id}_chart_${name}`, console: id, height: '100%', sync_group: `${id}_time`, view_layout: { 'grid-area': area },
      ...window, cursor: { offset: { map_range: { key: 'time.offset_h', default: 0 } } }, style: paneStyle,
      // (the nights where the selected place is, from its position)
      ...(anyCentral ? { state_bands: [{ ...atPlace, opacity: 0.16 }] } : {}), ...more
    });
    /** The day's normal low and high behind the temperatures, where a source of the place reports them */
    const normals = (/** @type {string[]} */ names) => (anyCentral && names.includes('temperature') ? { value_bands: [{ ...atPlace, label: 'NORMAL' }] } : {});
    // (what was recorded in the resting grey, the forecast in the lit colour, as the timeline's lanes)
    const readingChart = (/** @type {keyof typeof READINGS} */ name) => paneChart(name, `p_${name}`, {
      chart_type: /** @type {any} */ (READINGS[name]).type === 'column' ? 'column' : 'line', ...normals([name]),
      ...(/** @type {any} */ (READINGS[name]).scale ? { yaxis: [{ id: name, min: /** @type {any} */ (READINGS[name]).scale[0], max: /** @type {any} */ (READINGS[name]).scale[1] }] } : {}),
      count_key: `deck.data.${name}`,
      // (its place's sources compared: a line for each, while the reading's own block of the tile says so)
      sources: readingSources(name, ON, { visible: { when: isOn(name) }, ...(canCompare(name) && !groupOf(name) ? { compare: { when: compared(name, true), count_key: `deck.sources.${name}` } } : {}) }),
      ...(canCompare(name) && !groupOf(name) ? { style: comparedStyle, split: splitBySource(name) } : {})
    });
    // Readings of one unit are a group: one pane of several lines on one scale (each reading in a colour of its
    // own, there while its tile is on), or, split, a pane each inside one bracket.
    const groups = UNIT_GROUPS.map((unit) => unit.filter((name) => picked.includes(/** @type {any} */ (name)))).filter((members) => members.length > 1).map((members) => ({ id: members[0], members: /** @type {(keyof typeof READINGS)[]} */ (members) }));
    const groupOf = (/** @type {string} */ name) => groups.find((g) => g.members.includes(/** @type {any} */ (name)));
    const comparedStyle = { ...paneStyle, colors: { ...paneStyle.colors, series: GROUP_COLORS } };
    const isOn = (/** @type {keyof typeof READINGS} */ name) => ({ key: `deck.${name}`, state: true, default: /** @type {any} */ (READINGS[name]).on === true });
    /** While a group's joined pane has two readings or more: with one, splitting and joining would change nothing (its chart counts names, not lines) */
    const hasSeveral = (/** @type {string} */ group) => ({ key: `deck.shown.${group}`, above: 1, default: false });
    /** While the place has data for a reading: with none its pane stays closed */
    const hasData = (/** @type {keyof typeof READINGS} */ name) => ({ key: `deck.data.${name}`, above: 0, default: true });
    const groupChart = (/** @type {typeof groups[number]} */ g) => paneChart(`join_${g.id}`, `j_${g.id}`, {
      chart_type: 'line', ...normals(g.members),
      // (how many of its readings are drawn: the pane's row closes while there are none)
      count_key: `deck.shown.${g.id}`,
      // (a reading whose sources are compared leaves the group for a pane of its own)
      sources: g.members.flatMap((name, n) => readingSources(name, GROUP_COLORS[n % GROUP_COLORS.length], { visible: { when: canCompare(name) ? [isOn(name), compared(name, false)] : isOn(name) }, ...(n === 2 ? { stroke_dash: 4 } : {}) }, g.id))
    });
    // The panes, in the order of the readings: a group where its first reading stands, then a row for each of
    // its readings (open while the group is split), and a row for each reading that has a unit to itself
    /** @type {{ areas: string, on: any[], tab?: any[], focus?: string, height?: string }[]} */
    const paneRows = [];
    /** @type {any[]} */
    const paneCards = [];
    /** What takes a split apart or together: a dark tab with three dots, or a lit bracket down the rows' left side */
    const splitTab = (/** @type {string} */ name, /** @type {string} */ key, /** @type {Record<string, any>} */ view_layout) => ({
      type: 'custom:lcards-button', id: `${id}_split_${name}`, console: id, preset: 'filled', min_height: 0, view_layout,
      text: { name: { show: false }, label: { content: '⋮', show: true, position: 'center', font_size: T.control, color: LIGHT } },
      style: { card: { color: { background: DARK } }, border: { radius: 0 } },
      tap_action: { action: 'set-state', key, value: true }
    });
    const splitBracket = (/** @type {string} */ name, /** @type {string} */ key) => ({
      type: 'custom:lcards-button', id: `${id}_join_${name}`, console: id, preset: 'outline', min_height: 0, view_layout: { 'grid-area': 'bracket' },
      text: { name: { show: false }, label: { content: '▸', show: true, position: 'center', font_size: T.fine, color: ON } },
      style: { card: { color: { background: 'var(--primary-background-color)' } }, border: { color: ON, radius: { top_left: 12, bottom_left: 12, top_right: 0, bottom_right: 0 } } },
      tap_action: { action: 'set-state', key, value: false }
    });
    /** One cell of the tabs' column, with the card in it whose conditions hold, or none @param {string} name @param {[any, any[]][]} states - each card with its conditions @param {Record<string, any>} view_layout */
    const oneShown = (name, states, view_layout) => ({
      type: 'custom:lcards-layout-card', id: `${id}_${name}_states`, console: id, view_layout: { margin: '2px 0', ...view_layout },
      layout: {
        glide_changes: false, 'grid-gap': '0px', 'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': states.map(() => 'minmax(0, 1fr)').join(' '),
        'grid-template-areas': states.map(([card]) => `"${card.view_layout['grid-area']}"`).join('\n'), areas: Object.fromEntries(states.map(([card, when]) => [card.view_layout['grid-area'], { visible: { when } }]))
      },
      cards: states.map(([card]) => card)
    });
    /**
     * A pane whose reading's sources can be compared: its row, and two more its chart grows over while the
     * sources stand apart (a row for each, three at the least height). A tab at its left splits them while
     * two or more are compared, a bracket down the rows joins them again.
     * @param {keyof typeof READINGS} name @param {string} area @param {any[]} on
     */
    const comparedPane = (name, area, on) => {
      const side = `s_${name}`, key = `deck.split.sources.${name}`, more = (/** @type {number} */ n) => ({ key: `deck.sources.${name}`, above: n, default: false });
      const apart = [...on, ...(on.some((w) => w.key === `deck.compare.${name}`) ? [] : [compared(name, true)]), sourcesSplit(name, true)];
      paneRows.push({ areas: `${side} ${area}`, on, focus: name }, ...[1, 2].map((n) => ({ areas: `${side}_${n + 1} ${area}`, on: [...apart, more(n)] })));
      // (over the rows it holds together, by their lines: the three areas are one column)
      paneCards.push(oneShown(`sources_${name}_apart`, [
        [splitTab(`sources_${name}`, key, { 'grid-area': 'tab' }), [compared(name, true), sourcesSplit(name, false), more(1)]],
        [splitBracket(`sources_${name}`, key), [compared(name, true), sourcesSplit(name, true), more(1)]]
      ], { 'grid-column': '1', 'grid-row': `${side} / ${side}_3` }));
    };
    // (first the place's own entities whose tile at LOCAL is on: how each is drawn is LCARdS's to pick)
    for (const n of ownSlots) {
      paneRows.push({ areas: `. own_${n}`, on: [ownOn(n), { key: `deck.data.own_${n}`, above: 0, default: false }], focus: `own.${n}` });
      paneCards.push(paneChart(`own_${n}`, `own_${n}`, { chart_type: 'line', count_key: `deck.data.own_${n}`, sources: [{ entity_key: `local.entity.${n}`, type: 'auto', color: ON }] }));
    }
    const placed = new Set();
    for (const name of picked) {
      const g = groupOf(name);
      if (!g) {
        const on = [isOn(name), hasData(name), hasWeather];
        if (canCompare(name)) comparedPane(name, `p_${name}`, on); else paneRows.push({ areas: `. p_${name}`, on, focus: name });
        paneCards.push(readingChart(name));
        continue;
      }
      if (placed.has(g.id)) continue;
      placed.add(g.id);
      const split = (/** @type {boolean} */ yes) => ({ key: `deck.split.${g.id}`, state: yes, default: !yes });
      // compared: a pane of its own over the group's, a line for each source, whether the group is joined or split
      for (const m of g.members.filter(canCompare)) {
        comparedPane(m, `x_${m}`, [compared(m, true), isOn(m), hasData(m), hasWeather]);
        // (it counts the sources for the tile's corner whether or not they are compared)
        paneCards.push(paneChart(`compare_${m}`, `x_${m}`, { chart_type: 'line', ...normals([m]), sources: readingSources(m, ON, { compare: { count_key: `deck.sources.${m}` } }).filter((/** @type {any} */ s) => s.type !== 'arrows'), style: comparedStyle, split: splitBySource(m) }));
      }
      // joined: the group's one pane, with a tab at its left that splits it while there is something to split
      paneRows.push({ areas: `t_${g.id} j_${g.id}`, on: [split(false), { key: `deck.shown.${g.id}`, above: 0, default: g.members.some((m) => /** @type {any} */ (READINGS[m]).on === true) }, hasWeather], tab: [split(false), hasSeveral(g.id), hasWeather], focus: g.members.find((m) => AT_LOCAL.has(m)) });
      paneCards.push(groupChart(g), splitTab(g.id, `deck.split.${g.id}`, { 'grid-area': `t_${g.id}`, margin: '2px 0' }));
      // split: a pane a reading, and a lit bracket down their left side that joins them again
      for (const m of g.members) { paneRows.push({ areas: `b_${g.id} p_${m}`, on: [split(true), isOn(m), ...(canCompare(m) ? [compared(m, false)] : []), hasData(m), hasWeather], focus: m }); paneCards.push(readingChart(m)); }
      // (it spans the group's rows: as high as the panes that are open. A named area with no condition of its own, so
      // its column stays open when every group is split. A layout of its own, whose one
      // area is there while the group is split, so nothing of it is drawn while the group is joined)
      paneCards.push(oneShown(`join_${g.id}`, [[splitBracket(g.id, `deck.split.${g.id}`), [split(true), hasSeveral(g.id)]]], { 'grid-area': `b_${g.id}` }));
    }
    // (every tile off: a line that says what to do, in place of a black block)
    paneRows.push({ areas: '. none', on: [...picked.map((name) => ({ ...isOn(name), state: false, default: !isOn(name).default })), ...ownSlots.map((n) => ({ ...ownOn(n), state: false, default: true }))] });
    paneCards.push({ type: 'custom:lcards-button', id: `${id}_panes_none`, console: id, preset: 'text-only', min_height: 0, view_layout: { 'grid-area': 'none' }, tap_action: { action: 'none' }, text: { name: { show: false }, label: { content: 'PICK A READING', show: true, position: 'center', font_size: T.control, color: LIGHT } } });
    // (with no group to hold it open the tabs' column closed with the last tab, and the plots left the timeline's hours)
    if (!groups.length && paneRows.some((r) => r.areas.startsWith('s_'))) {
      paneRows.push({ areas: 'edge edge_2', on: [], height: '0px' });
      paneCards.push({ type: 'custom:lcards-button', id: `${id}_panes_edge`, preset: 'text-only', min_height: 0, view_layout: { 'grid-area': 'edge' }, text: { name: { show: false } } });
    }
    // the chart a tile at LOCAL turned on comes into view: with four or more open its pane can be past the block's foot
    if (ownSlots.length) for (const r of paneRows) {
      const chart = paneCards.find((c) => c.view_layout['grid-area'] === r.areas.split(' ')[1]);
      if (chart && r.focus && (r.focus.startsWith('own.') || AT_LOCAL.has(r.focus))) chart.view_layout = { ...chart.view_layout, scroll_into_view: { when: [tappedAt(r.focus), ...r.on] } };
    }
    const panes = {
      // (more panes than fit: none is lower than PANE_MIN, and the block scrolls under the days' lane)
      type: 'custom:lcards-layout-card', id: `${id}_panes`, console: id, view_layout: { 'grid-area': 'panes', overflow: 'hidden' },
      layout: {
        scroll: true,
        // (no gap between the rows: each closed one would leave its gap behind. A chart has its own edges, the tabs a margin)
        'grid-gap': '0px 4px', 'grid-template-columns': `${PANE_TAB}px minmax(0, 1fr)`,
        'grid-template-rows': paneRows.map((r) => r.height ?? `minmax(${PANE_MIN}px, 1fr)`).join(' '),
        'grid-template-areas': paneRows.map((r) => `"${r.areas}"`).join('\n'),
        // a pane's row is open while its reading is switched on (a group's: while one of its readings is)
        // (and while the place has a weather entity: without one a line over the readings says so)
        // (a chart over several rows has the condition of its first)
        areas: Object.fromEntries(paneRows.flatMap((r) => r.areas.split(' ').filter((a) => a !== '.' && !a.startsWith('b_') && r.on.length).map((a) => [a, { visible: { when: a.startsWith('t_') && r.tab ? r.tab : r.on } }])).reverse())
      },
      cards: paneCards
    };
    const inView = (/** @type {string} */ view, yes = true) => ({ key: 'deck.view', [yes ? 'state' : 'not_state']: view, default: (view === views[0]) === yes });
    /** While a view of one reading at a time is open (HISTORY, COMPARE) */
    const oneReading = [inView('forecast', false), inView('charts', false), inView('sky', false)];
    // The ways to look at the place, at the end of the row of places
    const viewTabs = {
      type: 'custom:lcards-layout-card', id: `${id}_views`, console: id, view_layout: { 'grid-area': 'views' },
      layout: { 'grid-gap': '4px', 'grid-template-columns': `repeat(${views.length}, minmax(0, 1fr))`, 'grid-template-rows': 'minmax(0, 1fr)' },
      cards: views.map((view) => {
        const lit = (/** @type {string} */ on, /** @type {string} */ off) => ({ map_range: { key: 'deck.view', ...Object.fromEntries(views.map((v) => [v, v === view ? on : off])), default: view === views[0] ? on : off } });
        return {
          // (as the span and the level: dark blocks, the chosen one outlined)
          type: 'custom:lcards-button', id: `${id}_view_${view}`, console: id, preset: 'outline', min_height: 0,
          // (a whole word before a large one: FORECAST was cut to FORECA... in Large text at 1024 wide)
          text: { name: { show: false }, label: { content: view.toUpperCase(), show: true, position: 'center', font_size: T.fine + 2, fit: { ...ONE_LINE, min_font_size: 8 }, color: lit(ON, OFF) } },
          style: { card: { color: { background: lit(PAGE, DEEP) } }, border: { color: lit(ON, DEEP) } },
          tap_action: { action: 'set-state', key: 'deck.view', value: view }
        };
      })
    };
    /** The name of the one reading that is shown, over its chart */
    const readingName = (/** @type {string} */ area) => ({
      type: 'custom:lcards-button', id: `${id}_${area}`, console: id, preset: 'text-only', min_height: 0, view_layout: { 'grid-area': area, margin: `0 0 0 ${CHART_AXIS + 4}px` },
      text: { name: { show: false }, label: { content: '{console:deck.reading.name}', show: true, position: 'center-left', font_size: T.fine, color: ON } }
    });
    /** A row's name in the narrow room left of the plot: two lines, broken near its middle @param {string} name */
    const rowName = (name) => {
      const words = name.toUpperCase().split(/\s+/), whole = words.join(' ').length;
      if (words.length < 2 || places.length > 5) return words.join(' ');
      let at = 1, best = Infinity;
      for (let i = 1; i < words.length; i++) { const off = Math.abs(words.slice(0, i).join(' ').length - whole / 2); if (off < best) { best = off; at = i; } }
      return `${words.slice(0, at).join(' ')}\n${words.slice(at).join(' ')}`;
    };
    // (its names take the gap beside the tiles as well: the plot still starts where the timeline's hours do)
    // COMPARE: one reading at every place, a row each on one scale, on the timeline's own hours
    const placesChart = {
      type: 'custom:lcards-chart', id: `${id}_chart_places`, console: id, height: '100%', sync_group: `${id}_time`, view_layout: { 'grid-area': 'compare', margin: '0 0 0 -8px' },
      chart_type: 'heatmap', ...window, cursor: { offset: { map_range: { key: 'time.offset_h', default: 0 } } },
      style: { typography: { font_size: Math.round(T.fine * 0.74) }, heatmap: { same_scale: true }, yaxis: { labels: { width: CHART_AXIS + 8 } }, xaxis: { labels: { show: false } } },
      // (a place of LCARdS Config runs on into its forecast; one typed here has its record alone)
      sources: places.filter(hasOwn).map((p) => ({ ...readsOf(p), attribute: picked[0] ? READINGS[picked[0]].attribute : 'temperature', attribute_key: 'deck.reading', name: rowName(p.name), color: ON, group_by: { func: 'avg', duration: '1h' }, ...(p.central ? { forecast: { type: 'hourly', record: true } } : {}) }))
    };
    // HISTORY: the selected place's last seven days in 3D, the hours across and the days going back.
    // (it reads a week of history only while it is looked at)
    const historyChart = (/** @type {string} */ form) => ({
      type: 'custom:lcards-chart', id: `${id}_chart_history_${form}`, console: id, height: '100%', view_layout: { 'grid-area': form },
      chart_type: form === 'landscape' ? 'surface' : 'bar3D', graph_span: { map_range: { key: 'deck.view', history: '168h', default: '1h', smooth: 0 } },
      style: { typography: { font_size: Math.round(T.fine * 0.85) }, grid3d: { colors: [DARK, ON, MARK], camera_distance: 0.88 } },
      sources: [{ ...own, attribute: picked[0] ? READINGS[picked[0]].attribute : 'temperature', attribute_key: 'deck.reading', name: 'HISTORY', color: ON, group_by: { func: 'avg', duration: '1h', fill: 'null' } }]
    });
    const formNow = picked[0] && JUMPY.has(picked[0]) ? 'skyline' : 'landscape', daysNow = picked[0] && FALLS.has(picked[0]) ? 'highest' : 'range';
    // Beside it each of those days: a candle from its low to its high (its body from how the day began to how it
    // ended: warm where it rose, cold where it fell) with the week's average across; for what falls, a column
    const dayChart = (/** @type {'range' | 'highest'} */ kind) => ({
      type: 'custom:lcards-chart', id: `${id}_chart_days_${kind}`, console: id, height: '100%', view_layout: { 'grid-area': kind },
      chart_type: kind === 'range' ? 'candlestick' : 'column',
      // (seven whole days, today the last; a minute less, or tomorrow's name stands at the end)
      graph_span: { map_range: { key: 'deck.view', history: '10079min', default: '1439min', smooth: 0 } }, span: { end: 'day', offset: '-1min' },
      ...(kind === 'highest' ? { count_key: 'deck.data.days' } : {}),
      style: {
        typography: { font_size: T.fine }, colors: { grid: 'alpha(var(--lcars-card-top-color, var(--lcards-gray-dark)), 0.4)', candlestick: { up: MARK, down: ON } },
        data_labels: { show: true }, yaxis: { decimals: 0, labels: { show: false } }, formatters: { xaxis_label: 'ddd D' }, legend: { show: false }
      },
      sources: [{ ...own, attribute: picked[0] ? READINGS[picked[0]].attribute : 'temperature', attribute_key: 'deck.reading', name: 'DAY', color: kind === 'range' ? OFF : ON, group_by: { func: kind === 'range' ? 'ohlc' : 'max', duration: '1d', fill: 'null' }, ...(kind === 'range' ? { marks: ['average'] } : {}) }]
    });
    /** A line of words over a picture of HISTORY @param {string} area @param {Record<string, any>} text */
    const over = (area, text) => ({ type: 'custom:lcards-button', id: `${id}_${area}`, console: id, preset: 'text-only', min_height: 0, view_layout: { 'grid-area': area }, tap_action: { action: 'none' }, text: { name: { show: false }, ...text } });
    const words = (/** @type {string} */ content, /** @type {string} */ position, /** @type {any} */ color, /** @type {any} */ more = {}) => ({ content, show: true, position, font_size: T.fine, color, ...more });
    /** Whether the place has a record of the reading: the chart of its days counts what it draws */
    const recorded = (/** @type {boolean} */ yes) => ({ key: 'deck.data.days', [yes ? 'above' : 'below']: 0.5, default: yes });
    /** Whether the record is three days long: a landscape of fewer is axes and a strip (`.from_h`: when the first day with a value began) */
    const longEnough = (/** @type {boolean} */ yes) => ({ key: 'deck.data.days.from_h', ...(yes ? { below: -48 } : { at_least: -48 }), default: yes });
    const RECORD_BEGAN = `[[[ const d = new Date(Date.now() + Number(${keyText('deck.data.days.from_h')}) * 3600000); return 'RECORD BEGAN ' + ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][d.getDay()] + ' ' + d.getDate() + ': A WEEK NEEDS THREE DAYS'; ]]]`;
    const whichDays = (/** @type {string} */ kind) => ({ key: 'deck.reading.days', state: kind, default: kind === daysNow });
    const history = {
      type: 'custom:lcards-layout-card', id: `${id}_history`, console: id, view_layout: { 'grid-area': 'history', margin: `0 16px 0 ${CHART_AXIS + 8}px` },
      layout: {
        'grid-gap': '0px 24px', 'grid-template-columns': 'minmax(0, 1fr) minmax(0, 1fr)', 'grid-template-rows': `${T.fine + 6}px minmax(0, 1fr)`,
        'grid-template-areas': '"history_head days_head"\n"forms days"'
      },
      cards: [
        over('history_head', { label: words('{console:deck.reading.name} · LAST SEVEN DAYS', 'center-left', ON) }),
        over('days_head', {
          label: words('HIGH AND LOW OF EACH DAY', 'center-left', OFF, { show: { when: whichDays('range') } }), most: words('THE MOST OF EACH DAY', 'center-left', OFF, { show: { when: whichDays('highest') } }),
          // (what the two colours of the days say)
          rose: words('ROSE', 'center-right', MARK, { padding: { right: 44 }, show: { when: whichDays('range') } }), fell: words('FELL', 'center-right', ON, { show: { when: whichDays('range') } })
        }),
        {
          type: 'custom:lcards-layout-card', id: `${id}_history_forms`, console: id, view_layout: { 'grid-area': 'forms' },
          layout: {
            'grid-gap': '0px', 'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': Array(4).fill('minmax(0, 1fr)').join(' '), 'grid-template-areas': '"landscape"\n"skyline"\n"unrecorded"\n"short"',
            areas: { ...Object.fromEntries(['landscape', 'skyline'].map((form) => [form, { visible: { when: [inView('history'), recorded(true), longEnough(true), { key: 'deck.reading.form', state: form, default: form === formNow }] } }])), unrecorded: { visible: { when: recorded(false) } }, short: { visible: { when: [recorded(true), longEnough(false)] } } }
          },
          cards: [...['landscape', 'skyline'].map(historyChart), over('unrecorded', { label: words('NOT RECORDED FOR THIS PLACE', 'top-left', LIGHT, { padding: { top: 12 } }) }), over('short', { label: words(RECORD_BEGAN, 'top-left', LIGHT, { padding: { top: 12 } }) })]
        },
        {
          type: 'custom:lcards-layout-card', id: `${id}_history_days`, console: id, view_layout: { 'grid-area': 'days' },
          layout: {
            'grid-gap': '0px', 'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': 'minmax(0, 1fr) minmax(0, 1fr)', 'grid-template-areas': '"range"\n"highest"',
            areas: Object.fromEntries(['range', 'highest'].map((kind) => [kind, { visible: { when: [inView('history'), recorded(true), whichDays(kind)] } }]))
          },
          cards: [dayChart('range'), dayChart('highest')]
        }
      ]
    };
    // the tiles of COMPARE and HISTORY choose the one reading that is shown
    const pickTile = (/** @type {keyof typeof READINGS} */ name) => {
      const tile = readingSwitch(name), attribute = READINGS[name].attribute;
      const lit = (/** @type {string} */ on, /** @type {string} */ off) => ({ map_range: { key: 'deck.reading', [attribute]: on, default: name === picked[0] ? on : off } });
      const chosen = (/** @type {string} */ on, /** @type {string} */ off) => { const m = lit(on, off); for (const other of picked) if (other !== name) m.map_range[READINGS[other].attribute] = off; return m; };
      return {
        ...tile, id: `${id}_pick_${name}`,
        text: { ...tile.text, label: { ...tile.text.label, color: chosen(ON, OFF) } }, style: onPage(chosen(ON, DARK)),
        tap_action: { action: 'set-state', values: readingShown(name) }
      };
    };
    /** A tile that only shows its reading, and whose tap opens the reading's chart @param {keyof typeof READINGS} name @param {string} view */
    const showTile = (name, view, lit = false) => {
      const tile = readingSwitch(name);
      return {
        ...tile, id: `${id}_${view}_${name}`,
        text: { ...tile.text, label: { ...tile.text.label, color: lit ? ON : OFF } }, style: onPage(lit ? ON : DARK),
        tap_action: { action: 'set-state', values: { [`deck.${name}`]: true, 'deck.view': chartsView } }
      };
    };
    // the tiles of FORECAST: the same switches as CHARTS has, each a line under every day. What every day shows
    // anyway is lit, and a tap on it opens its chart; so does a tap on a reading the place's daily forecast does
    // not have, which is not lit whatever its switch says: it has a value now, and no line to add
    const dayTile = (/** @type {keyof typeof READINGS} */ name) => {
      if (IN_FORECAST.has(name)) return showTile(name, 'day', true);
      const tile = { ...readingSwitch(name), id: `${id}_day_${name}` };
      // (only a place of LCARdS Config says what its days have, and what they do not have has no key: the default)
      if (!places.every((p) => p.central)) return tile;
      const has = (/** @type {boolean} */ yes) => ({ visible: { when: { key: `local.daily.${READINGS[name].attribute}`, [yes ? 'state' : 'not_state']: true, default: !yes } } });
      return {
        type: 'custom:lcards-layout-card', id: `${id}_day_${name}_states`, console: id, view_layout: { 'grid-area': `r_${name}` },
        layout: {
          glide_changes: false, 'grid-gap': '0px', 'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': 'minmax(0, 1fr) minmax(0, 1fr)', 'grid-template-areas': '"line"\n"now"',
          areas: { line: has(true), now: has(false) }
        },
        cards: [{ ...tile, view_layout: { 'grid-area': 'line' } }, { ...showTile(name, 'now'), view_layout: { 'grid-area': 'now' } }]
      };
    };
    // FORECAST: a column for each day, over the timeline's own hours. A tap on a day moves the timeline there
    const daysAhead = {
      type: 'custom:lcards-forecast', id: `${id}_days`, console: id, ...own, height: '100%', view_layout: { 'grid-area': 'forecast', margin: `0 16px 0 ${CHART_AXIS + 8}px` },
      days: consoleDays(params.forecast_days),
      readings: picked.filter((name) => !IN_FORECAST.has(name)).map((name) => { const r = /** @type {any} */ (READINGS[name]); return { attribute: r.attribute, name: r.label, visible: { when: { key: `deck.${name}`, state: true, default: r.on === true } } }; }),
      control: { key: 'time.offset_h', ...(spans.includes('10d') ? { values: { 'time.span': '10d' } } : {}) },
      style: { font_size: T.fine, gap: 6, colors: { day: DARK, selected: ON, rain: ON, low: ON } },
      hold_action: { action: 'more-info' }
    };
    // SKY: the day the timeline stands on, over the place. Its tiles only show what they read; a tap opens the reading's chart
    const sky = {
      type: 'custom:lcards-sky', id: `${id}_sky`, console: id, ...own, height: '100%', view_layout: { 'grid-area': 'sky', margin: `0 16px 0 ${CHART_AXIS + 8}px` },
      cursor: { offset: { map_range: { key: 'time.offset_h', default: 0, smooth: 0 } }, color: LIGHT },
      style: { font_size: T.fine, colors: { sun: MARK, moon: OFF, night: ON, twilight: ON, fact: DARK, selected: ON, hours: ON, label: OFF } }
    };
    const readingViews = {
      type: 'custom:lcards-layout-card', id: `${id}_reading_views`, console: id, view_layout: { 'grid-area': 'readings', overflow: 'hidden' },
      layout: {
        'grid-gap': '0px', 'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': 'repeat(4, minmax(0, 1fr))', 'grid-template-areas': '"days"\n"switches"\n"picks"\n"sky"',
        areas: { days: { visible: { when: inView('forecast') } }, switches: { visible: { when: inView('charts') } }, picks: { visible: { when: oneReading } }, sky: { visible: { when: inView('sky') } } }
      },
      cards: [
        { ...readingBlock, view_layout: { ...readingBlock.view_layout, 'grid-area': 'switches' }, ...(ownTiles ? { layout: readingGrid('own'), cards: [...readingBlock.cards, ownTiles] } : {}) },
        { ...readingBlock, id: `${id}_day_tiles`, view_layout: { ...readingBlock.view_layout, 'grid-area': 'days' }, cards: [{ ...statusOnly, id: `${id}_days_status`, view_layout: { 'grid-area': 'status' } }, ...picked.map(dayTile)] },
        { ...readingBlock, id: `${id}_picks`, view_layout: { ...readingBlock.view_layout, 'grid-area': 'picks' }, cards: [{ ...statusOnly, id: `${id}_picks_status`, view_layout: { 'grid-area': 'status' } }, ...picked.map(pickTile)] },
        { ...readingBlock, id: `${id}_sky_tiles`, view_layout: { ...readingBlock.view_layout, 'grid-area': 'sky' }, cards: [{ ...statusOnly, id: `${id}_sky_status`, view_layout: { 'grid-area': 'status' } }, ...picked.map((name) => showTile(name, 'sky'))] }
      ]
    };
    const charts = {
      type: 'custom:lcards-layout-card', id: `${id}_charts`, console: id, view_layout: { 'grid-area': 'charts' },
      layout: {
        'grid-gap': '4px', 'grid-template-columns': 'minmax(0, 1fr)',
        // (one of the views is open: the rows of the others are closed)
        'grid-template-rows': `minmax(0, 1fr) minmax(0, 1fr) ${T.fine + 6}px minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr)`,
        'grid-template-areas': '"forecast"\n"panes"\n"shown"\n"compare"\n"history"\n"sky"',
        areas: {
          forecast: { visible: { when: inView('forecast') } }, panes: { visible: { when: inView('charts') } },
          shown: { visible: { when: inView('compare') } }, compare: { visible: { when: inView('compare') } }, history: { visible: { when: inView('history') } }, sky: { visible: { when: inView('sky') } }
        }
      },
      cards: [daysAhead, panes, readingName('shown'), placesChart, history, sky]
    };
    const deck = !places.length ? null : {
      type: 'custom:lcards-layout-card', id: `${id}_deck`, view_layout: { 'grid-area': 'deck', margin: `0 0 0 ${OFF_RAIL}px` },
      layout: {
        'grid-gap': '8px',
        // (the readings in the column the timeline's buttons stand in, the charts over the timeline itself)
        'grid-template-columns': `${TIME_SIDE} minmax(0, 1fr)`,
        'grid-template-rows': `${T.row + 6}px minmax(0, 1fr)`,
        'grid-template-areas': '"top top"\n"readings charts"'
      },
      cards: [
        !picked.length ? { ...strip, view_layout: { ...strip.view_layout, 'grid-area': 'top' } } : {
          type: 'custom:lcards-layout-card', id: `${id}_deck_top`, view_layout: { 'grid-area': 'top' },
          layout: { 'grid-gap': '8px', 'grid-template-columns': `minmax(0, 1fr) clamp(${views.length * 58}px, ${views.length * 6}%, ${views.length * 96}px)`, 'grid-template-rows': 'minmax(0, 1fr)', 'grid-template-areas': '"strip views"' },
          cards: [strip, viewTabs]
        },
        ...(picked.length ? [readingViews, charts] : [readingBlock])
      ]
    };
    // ── The alert drawer, from the keys the areas objects write on this display (`alert.*`). It opens on a list: a row for each alert in force (as the areas
    // objects list them: the most severe first, and of equal ones those over the selected place), with its colour,
    // its title, its area and when it ends. A tap on a row, on an area on the map or on the band shows
    // that alert's own words, with LIST to go back and BACK and NEXT through the same order.
    const ROWS = 24;
    const inWords = { zone: 'words' };
    const alertRow = (/** @type {number} */ n) => ({
      type: 'custom:lcards-button', id: `${id}_alert_row_${n}`, console: id, preset: 'filled', min_height: 0, view_layout: { 'grid-area': `r_${n}` },
      // (the source has a fifth of the row, whatever its name is, and the words the rest)
      // (over the words: the title, and at its right the level)
      zones: { title: { x: 6, y: 0, width_percent: feeds.length > 1 ? 56 : 74, height_percent: 60 }, level: { x_percent: feeds.length > 1 ? 58 : 76, y: 0, width_percent: feeds.length > 1 ? 21 : 24, height_percent: 60 }, words: { x: 6, y: 0, width_percent: feeds.length > 1 ? 77 : 97, height_percent: 100 }, ...(feeds.length > 1 ? { source: { x_percent: 80, y: 0, width_percent: 20, height_percent: 100 } } : {}) },
      text: {
        name: { show: false },
        label: { content: `{console:alert.list.${n}.title}`, show: true, position: 'top-left', font_size: T.control, color: LIGHT, fit: true, zone: 'title' },
        // (its level in the source's own word, in the level's colour: ORANGE in Canada, SEVERE in the United States)
        level: { content: `{console:alert.list.${n}.level}`, show: true, zone: 'level', position: 'top-right', font_size: T.fine, fit: ONE_LINE, color: bySeverity(`alert.list.${n}.severity`) },
        // (lit while the alert covers the selected place)
        where: { content: `{console:alert.list.${n}.where}`, show: true, position: 'bottom-left', font_size: T.fine, fit: { min_font_size: 11 }, ...inWords, color: { map_range: { key: `alert.list.${n}.over`, active: ON, inactive: OFF, default: OFF } } },
        // (whose alert it is, on a plate of its own, where the list can hold several feeds')
        ...(feeds.length > 1 ? { source: { content: `{console:alert.list.${n}.source}`, show: true, zone: 'source', position: 'center', font_size: T.fine, fit: { min_font_size: 9, max_lines: 3 }, color: PAGE, background: { map_range: { key: `alert.list.${n}.first`, active: ON, inactive: OFF, default: OFF } }, background_padding: 4, background_radius: 0, background_width: Math.round(T.control * 3.4) } } : {})
      },
      // its severity's colour along its left edge
      style: {
        card: { color: { background: PAGE } },
        border: { width: { left: 6, top: 0, right: 0, bottom: 0 }, color: bySeverity(`alert.list.${n}.severity`) }
      },
      tap_action: { action: 'set-state', key: 'alert.index', value: n }
    });
    const rowNumbers = Array.from({ length: ROWS }, (_, n) => n + 1);
    const NO_FEED = { key: 'alert.feed', state: '', default: true }, ONE_FEED = { key: 'alert.feed', not_state: '', default: false };
    const several = feeds.length > 1;
    /** A line of the list's head: how many (`text`, an expression), or before now that nothing says what was in force then */
    // (while a feed has alerts whose outlines have not arrived, how many: they are in no count yet)
    const inForce = (/** @type {string} */ text) => `[[[ const waiting = Number(${keyText('alert.waiting')}) || 0; return ${BEFORE_NOW} ? 'NOT RECORDED · THESE HAD BEGUN' : ${text} + (waiting > 0 ? ' · ' + waiting + ' NOT PLACED YET' : ''); ]]]`;
    const alertList = {
      type: 'custom:lcards-layout-card', id: `${id}_alert_list`, console: id, view_layout: { 'grid-area': 'list', overflow: 'hidden' },
      layout: {
        scroll: true,
        'grid-gap': '4px', 'grid-template-columns': 'minmax(0, 1fr)',
        // (a row holds its title and two lines of where and until when: a long area's second line stood on the title)
        'grid-template-rows': `${T.fine + 12}px ${feeds.length > 1 ? `${T.row}px ${T.row}px ` : ''}${rowNumbers.map(() => `${Math.round(T.row * 1.5)}px`).join(' ')} ${T.fine + 12}px minmax(0, 1fr)`,
        'grid-template-areas': ['"head"', ...(feeds.length > 1 ? ['"order"', '"feed"'] : []), ...rowNumbers.map((n) => `"r_${n}"`), '"more"', '"."'].join('\n'),
        areas: {
          // a row is there while the list has that many alerts
          ...Object.fromEntries(rowNumbers.map((n) => [`r_${n}`, { visible: { when: { key: `alert.list.${n}.title`, not_state: '', default: false } } }])),
          // (by severity or by feed; while it is kept to one feed, which one, with the way back to all of them)
          ...(feeds.length > 1 ? { order: { visible: { when: NO_FEED } }, feed: { visible: { when: ONE_FEED } } } : {}),
          // and a line at its foot while more are in force than it holds
          more: { visible: { when: { key: 'alert.list.more', above: 0, default: false } } }
        }
      },
      cards: [
        {
          type: 'custom:lcards-button', id: `${id}_alert_list_head`, console: id, preset: 'text-only', min_height: 0, view_layout: { 'grid-area': 'head' },
          text: {
            name: { show: false },
            label: { content: inForce(first ? `${countText('alert.count')} + ' IN FORCE · ' + ${countText('alert.place.count')} + ' OVER THE PLACE'` : `${countText('alert.count')} + ' IN FORCE · THE MOST SEVERE FIRST'`), position: 'bottom-left', font_size: T.fine, color: OFF, ...(hasRegion || several ? { show: { when: allOf(...(hasRegion ? [{ key: 'view.level', at_most: 0, default: rest === 0 }] : []), ...(several ? [NO_FEED] : [])) } } : { show: true }) },
            // (from the region down the list holds what is on the map)
            ...(hasRegion ? { on_map: { content: inForce(`${countText('alert.list.total')} + ' ON THE MAP · ' + ${countText('alert.count')} + ' IN FORCE'`), position: 'bottom-left', font_size: T.fine, color: OFF, show: { when: allOf({ key: 'view.level', above: 0, default: rest > 0 }, ...(several ? [NO_FEED] : [])) } } } : {}),
            // (one feed's: all it has in force, wherever the map looks)
            ...(several ? { of_feed: { content: inForce(`${countText('alert.list.total')} + ' OF ' + ${countText('alert.count')} + ' IN FORCE'`), position: 'bottom-left', font_size: T.fine, color: OFF, show: { when: ONE_FEED } } } : {})
          }
        },
        // (several feeds can be one list by severity, or feed after feed)
        ...(feeds.length > 1 ? [{
          type: 'custom:lcards-layout-card', id: `${id}_alert_order`, view_layout: { 'grid-area': 'order' },
          layout: { 'grid-gap': '4px', 'grid-template-columns': 'minmax(0, 1fr) minmax(0, 1fr)', 'grid-template-rows': 'minmax(0, 1fr)' },
          cards: [['severity', 'BY SEVERITY'], ['feed', 'BY FEED']].map(([by, text]) => {
            const chosen = (/** @type {string} */ lit, /** @type {string} */ quiet) => ({ map_range: { key: 'alert.order', severity: by === 'severity' ? lit : quiet, feed: by === 'feed' ? lit : quiet, default: by === 'severity' ? lit : quiet } });
            return {
              type: 'custom:lcards-button', id: `${id}_alert_by_${by}`, console: id, preset: 'outline', min_height: 0,
              text: { name: { show: false }, label: { content: text, show: true, position: 'center', font_size: T.control, color: chosen(ON, OFF) } },
              style: { card: { color: { background: chosen(PAGE, DEEP) } }, border: { color: chosen(ON, DEEP) } },
              tap_action: { action: 'set-state', key: 'alert.order', value: by }
            };
          })
        }] : []),
        ...(several ? [{
          type: 'custom:lcards-layout-card', id: `${id}_alert_feed`, view_layout: { 'grid-area': 'feed' },
          layout: { 'grid-gap': '4px', 'grid-template-columns': 'minmax(0, 1fr) minmax(0, 1fr)', 'grid-template-rows': 'minmax(0, 1fr)' },
          cards: [
            {
              type: 'custom:lcards-button', id: `${id}_alert_feed_name`, console: id, preset: 'outline', min_height: 0,
              text: { name: { show: false }, ...Object.fromEntries(feeds.map((f) => [`of_${f.id}`, { content: f.name, position: 'center', font_size: T.control, color: ON, fit: ONE_LINE, show: { when: { key: 'alert.feed', state: f.id, default: false } } }])) },
              style: { card: { color: { background: PAGE } }, border: { color: ON } },
              tap_action: { action: 'none' }
            },
            {
              type: 'custom:lcards-button', id: `${id}_alert_feed_all`, console: id, preset: 'outline', min_height: 0,
              text: { name: { show: false }, label: { content: 'ALL FEEDS', show: true, position: 'center', font_size: T.control, color: OFF } },
              style: { card: { color: { background: DEEP } }, border: { color: DEEP } },
              tap_action: { action: 'set-state', key: 'alert.feed', value: null }
            }
          ]
        }] : []),
        ...rowNumbers.map(alertRow),
        {
          // (the list holds the first of them: the rest are on the map, a tap away)
          type: 'custom:lcards-button', id: `${id}_alert_list_more`, console: id, preset: 'text-only', min_height: 0, view_layout: { 'grid-area': 'more' },
          text: { name: { show: false }, label: { content: '{console:alert.list.more} MORE ON THE MAP', show: true, position: 'center-left', font_size: T.fine, color: OFF } }
        }
      ]
    };
    const alertStepBlock = (/** @type {string} */ name, /** @type {string} */ text, /** @type {Record<string, any>} */ action) => ({
      type: 'custom:lcards-button', id: `${id}_alert_${name}`, console: id, preset: 'filled', min_height: 0,
      text: { name: { show: false }, label: { content: text, show: true, position: 'bottom-right', font_size: T.fine } },
      style: { card: { color: { background: OFF } } },
      tap_action: { action: 'set-state', ...action }
    });
    const alertDetail = {
      type: 'custom:lcards-layout-card', id: `${id}_alert_detail`, console: id, view_layout: { 'grid-area': 'detail' },
      layout: { 'grid-gap': '6px', 'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': `${T.row}px ${Math.round(T.control * 2.5 + T.fine * 1.6)}px minmax(0, 1fr) ${T.row}px` },
      cards: [
        {
          // the alert's title, on its severity's colour
          type: 'custom:lcards-button', id: `${id}_alert_title`, console: id, preset: 'filled', min_height: 0,
          text: { name: { show: false }, label: { content: '{console:alert.title}', show: true, position: 'center-left', font_size: T.control, fit: true } },
          style: { card: { color: { background: bySeverity('alert.severity') } } }
        },
        {
          type: 'custom:lcards-button', id: `${id}_alert_where`, console: id, preset: 'text-only', min_height: 0,
          text: {
            name: { show: false },
            area: { content: '{console:alert.area}', show: true, position: 'top-left', font_size: T.control, color: LIGHT, fit: { max_lines: 2, min_font_size: 12 } },
            // (when it ends, and whose alert it is)
            until: { content: 'UNTIL {console:alert.until} · {console:alert.source}', show: true, position: 'bottom-left', font_size: T.fine, color: ON, fit: ONE_LINE }
          }
        },
        // the alert's own words, as they were received, in the room that is left: a data grid of one cell
        // wraps the text and scrolls it
        {
          type: 'custom:lcards-data-grid', id: `${id}_alert_text`, console: id, data_mode: 'data',
          grid: { 'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': 'minmax(0, 1fr)' },
          rows: [[{ value: '{console:alert.text}', style: { display: 'block', height: '100%', font_size: T.control, line_height: 1.3, white_space: 'pre-wrap', text_align: 'left', color: LIGHT, overflow_y: 'auto' } }]]
        },
        {
          type: 'custom:lcards-layout-card', id: `${id}_alert_steps`,
          layout: { 'grid-gap': '4px', 'grid-template-columns': 'minmax(0, 3fr) minmax(0, 3fr) minmax(0, 3fr) minmax(0, 3fr)', 'grid-template-rows': 'minmax(0, 1fr)' },
          cards: [
            // back to the list: no alert is being read any more
            alertStepBlock('to_list', '◂ LIST', { key: 'alert.index', value: null }),
            alertStepBlock('back', 'BACK', { key: 'alert.index', step: -1, min: 0, default: 0 }),
            {
              type: 'custom:lcards-button', id: `${id}_alert_which`, console: id, preset: 'text-only', min_height: 0,
              text: { name: { show: false }, value: { content: '{console:alert.index} / {console:alert.list.total}', show: true, position: 'center', font_size: T.control, color: ON } }
            },
            alertStepBlock('next', 'NEXT', { key: 'alert.index', step: 1, min: 0, default: 0 })
          ]
        }
      ]
    };
    const alertDrawer = feed ? {
      type: 'custom:lcards-layout-card', id: `${id}_alert`, console: id, ...place('alert'),
      layout: {
        'grid-gap': '0px', 'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': 'minmax(0, 1fr) minmax(0, 1fr)', 'grid-template-areas': '"list"\n"detail"',
        // the list while no alert is being read (`alert.id` has no value), else that alert
        areas: { list: { visible: { when: { key: 'alert.id', state: '', default: true } } }, detail: { visible: { when: { key: 'alert.id', not_state: '', default: false } } } }
      },
      cards: [alertList, alertDetail]
    } : null;

    // ── The timeline: NOW, PLAY, LOOP, the span and the rate in one cluster, then the hours, with a
    // named lane for what was recorded, one for the forecast and one for an alert ──
    const play = (/** @type {number} */ low, /** @type {number} */ high) => ({ key: 'time.offset_h', play: 'toggle', step: 1, interval: PLAY_INTERVAL, min: low, max: ahead ? high : 0, default: 0 });
    /** A block of the timeline's cluster: its word in the middle, and no wider than the block @param {any} card */
    const centredWord = (card) => ({ ...card, text: { ...card.text, label: { ...card.text.label, position: 'center', padding: { left: 4, right: 4 }, fit: ONE_LINE } } });
    // the rate steps on a tap: 1, 4 and 12 hours a second, a block for each of which the one in use shows
    const RATES = [1, 4, 12];
    const rateButton = {
      type: 'custom:lcards-layout-card', id: `${id}_rates`, console: id,
      layout: oneOf('time.offset_h.rate', RATES.map((r) => [r, {}]), PLAY_RATE),
      cards: RATES.map((r, n) => centredWord(block(`rate_${r}`, `${r} H/S`, null, { key: 'time.offset_h.rate', value: RATES[(n + 1) % RATES.length] }, `s_${r}`)))
    };
    const PLAYING = 'time.offset_h.playing', LOOPS = 'time.offset_h.loop';
    /** A block with an icon in its middle and no words @param {string} name @param {string} icon @param {any} colour @param {any} background @param {Record<string, any>} action @param {string} area */
    const iconBlock = (name, icon, colour, background, action, area) => ({
      type: 'custom:lcards-button', id: `${id}_${name}`, console: id, preset: 'filled', min_height: 0, view_layout: { 'grid-area': area },
      show_icon: true, icon, icon_area: 'none', icon_style: { position: 'center', size: Math.round(T.control * 1.5), color: colour },
      text: { name: { show: false } }, style: { card: { color: { background } } },
      tap_action: { action: 'set-state', ...action }
    });
    // (an icon's colour does not follow a key: a block for each state of the switch)
    const loopSwitch = {
      type: 'custom:lcards-layout-card', id: `${id}_loop_states`, console: id, view_layout: { 'grid-area': 'loop' }, layout: { ...oneOf(LOOPS, [['false', {}], ['true', {}]], 'false'), areas: Object.fromEntries([false, true].map((on) => [`s_${on}`, { visible: { when: { key: LOOPS, state: on, default: !on } } }])) },
      cards: [false, true].map((on) => iconBlock(`loop_${on ? 'on' : 'off'}`, 'mdi:repeat', on ? PAGE : OFF, on ? ON : DEEP, { key: LOOPS, toggle: true, default: false }, `s_${on}`))
    };
    // PLAY is one block with its icon, which is a pause while it plays. It runs to the end of the span that is
    // chosen, so there is one for each span and state, of which one shows
    const playBlock = {
      type: 'custom:lcards-layout-card', id: `${id}_play_states`, console: id, view_layout: { 'grid-area': 'play' },
      layout: {
        'grid-gap': '0px', 'grid-template-columns': Array(spans.length * 2).fill('minmax(0, 1fr)').join(' '), 'grid-template-rows': 'minmax(0, 1fr)',
        'grid-template-areas': `"${spans.flatMap((n) => [`go_${n}`, `stop_${n}`]).join(' ')}"`,
        areas: Object.fromEntries(spans.flatMap((n) => [false, true].map((playing) => [`${playing ? 'stop' : 'go'}_${n}`, { visible: { when: [{ key: 'time.span', state: n, default: n === SPAN }, { key: PLAYING, state: playing, default: !playing }] } }])))
      },
      cards: spans.flatMap((n) => {
        const run = play(SPANS[n].from, SPANS[n].to);
        return [iconBlock(`play_${n}`, 'mdi:play', PAGE, OFF, run, `go_${n}`), iconBlock(`pause_${n}`, 'mdi:pause', PAGE, ON, run, `stop_${n}`)];
      })
    };
    // (the span as the level on the rail: dark blocks, the chosen one outlined)
    const spanButtons = spans.map((n) => {
      const chosen = (/** @type {string} */ lit, /** @type {string} */ quiet) => ({ map_range: { key: 'time.span', ...Object.fromEntries(spans.map((o) => [o, o === n ? lit : quiet])), default: n === SPAN ? lit : quiet } });
      return {
        type: 'custom:lcards-button', id: `${id}_span_${n}`, console: id, preset: 'outline', min_height: 0, view_layout: { 'grid-area': `span_${n}` },
        text: { name: { show: false }, label: { content: SPANS[n].label.toUpperCase(), show: true, position: 'center', font_size: T.control, color: chosen(ON, OFF) } },
        style: { card: { color: { background: chosen(PAGE, DEEP) } }, border: { color: chosen(ON, DEEP) } },
        tap_action: { action: 'set-state', key: 'time.span', value: n }
      };
    });
    const transport = {
      type: 'custom:lcards-layout-card', id: `${id}_transport`,
      // Two rows of the rail's blocks: what playing does (PLAY, back to NOW, LOOP, the rate) and the span.
      // Twelve columns: three for each of the first row, four for a span (with three of them)
      layout: {
        'grid-gap': '4px',
        'grid-template-columns': 'repeat(12, minmax(0, 1fr))',
        'grid-template-rows': 'repeat(2, minmax(0, 1fr))',
        'grid-template-areas': [
          ['play', 'now', 'loop', 'rate'].flatMap((n) => Array(3).fill(n)),
          spans.flatMap((n) => Array(12 / spans.length).fill(`span_${n}`))
        ].map((row) => `"${row.join(' ')}"`).join('\n')
      },
      cards: [
        playBlock,
        // (lit while the timeline is away from now)
        centredWord(block('now', 'Now', { key: 'time.offset_h', zero: OFF, non_zero: ON, default: OFF }, { key: 'time.offset_h', value: 0 }, 'now')),
        ...spanButtons,
        loopSwitch,
        { ...rateButton, view_layout: { 'grid-area': 'rate' } }
      ]
    };
    /** The lane the alerts stand in: the forecast goes on where the record ends, in one lane */
    const ALERT_LANE = 2;
    /** The height of a lane of the timeline, px: its name is written in it */
    const LANE = T.fine;
    /** Whose daily forecast the timeline's days carry: the selected place's */
    const forecastOf = anyWeather ? { ...readsOf(resting), entity_key: 'place.weather', ...(anyCentral ? { place_key: 'place' } : {}) } : null;
    const time = {
      type: 'custom:lcards-layout-card', id: `${id}_time`, view_layout: { 'grid-area': 'time', margin: `0 0 0 ${OFF_RAIL}px` },
      layout: { 'grid-gap': '8px', 'grid-template-columns': `${TIME_SIDE} minmax(0, 1fr)`, 'grid-template-rows': 'minmax(0, 1fr)' },
      cards: [
        transport,
        {
          type: 'custom:lcards-slider', id: `${id}_timeline`, console: id, preset: 'timeline', min_height: 0,
          // (the deck's chart plots between these edges: the timeline's hours stand under the chart's)
          // (and over it there is room for the cursor's callout)
          view_layout: { margin: `${T.fine + 18}px ${anyWeather ? 16 : 0}px 0 ${anyWeather ? CHART_AXIS + 8 : 0}px` },
          // (with a span control the ends follow the span, and glide to their new hours)
          control: { key: 'time.offset_h', min: bySpan((sp) => sp.from, true), max: bySpan((sp) => sp.to, true), step: 1, default: 0, detent: 0, ...(restSeconds ? { reset_after: restSeconds } : {}) },
          // the time the cursor is on, written on it: the day and hour and how far from now
          drag_badge: { enabled: true, always: true, position: 'above', font_size: T.fine, border: { color: ON } },
          style: {
            gauge: {
              // (no strip from the start to the cursor: past now it would read as observed. The lanes say what is)
              progress_bar: { color: 'transparent' },
              scale: {
                // (and each day's name carries the sky, the high and the low of the selected place, the deck open or not)
                labels: { font_size: T.fine, color: ON, ...(forecastOf ? { forecast: { ...forecastOf, color: LIGHT } } : {}) },
                // (a mark every three hours on the day's span, a day on the others)
                tick_marks: { major: { interval: bySpan((sp) => sp.major), color: ON }, minor: { interval: bySpan((sp) => sp.minor), color: ON } }
              },
              // thin lanes under the marks, each with its name
              lanes: { height: LANE, gap: 2 }
            },
            // (a band stops at the track's ends, so each lane reaches as far as its data does on any span)
            ranges: [
              { min: -back, max: 0, lane: 1, color: MID, opacity: 0.5, label: { text: 'OBSERVED' } },
              ...(ahead ? [{ min: 0, max: ahead, lane: 1, color: ON, opacity: 0.5, hatch: true, label: { text: 'FORECAST' } }] : []),
              // the alert being read (a tap, a row of the list), wherever it is...
              ...(feed ? [{ min: '{console:alert.from_h}', max: '{console:alert.until_h}', lane: ALERT_LANE, color: bySeverity('alert.severity', ALERT), opacity: 1, label: { text: '{console:alert.title}' } }] : []),
              // ...every alert over the selected place, a bar each from the hour it starts to the hour it ends, in its own
              // colour with its name in it: the most severe drawn last, over the others...
              ...(feed && first ? Array.from({ length: PLACE_BARS }, (_, i) => PLACE_BARS - i).map((n) => ({ min: `{console:alert.place.list.${n}.from_h}`, max: `{console:alert.place.list.${n}.until_h}`, lane: ALERT_LANE, color: bySeverity(`alert.place.list.${n}.severity`, ALERT), opacity: 1, label: { text: `{console:alert.place.list.${n}.title}` } })) : []),
              // ...and round the one being read an outline alone, so that it never covers a more severe one
              ...(feed ? [{ min: '{console:alert.from_h}', max: '{console:alert.until_h}', lane: ALERT_LANE, color: LIGHT, opacity: 0, border: { color: LIGHT, width: 2 } }] : [])
            ]
          }
        }
      ]
    };

    // ── What each layer has, on the timeline's own hours: a pane over the lower map, behind a button at the
    // map's lower right. A lane for each layer that is on: solid as far back as its pictures are kept, hatched
    // as far ahead as its forecast reaches. The timeline under it does not move ──
    const laneRow = LANE + 6;
    /** While a layer is on, away from the street map (which shows none), and nothing else has the room */
    const timesRoom = [{ key: 'layer.count', above: 0, default: true }, { key: 'drawer.place', state: false, default: true }, ...(feed ? [{ key: 'drawer.alert', state: false, default: true }] : []), ...notLocal];
    const timesOpen = { key: 'drawer.times', state: true, default: false };
    /** Over the map's row, on the timeline's columns: the pane's hours are the timeline's */
    const overMap = (/** @type {string} */ z) => ({ 'grid-row': 'globe', 'grid-column': 'time', 'align-self': 'end', 'z-index': z });
    const TIMES = { width: Math.round(T.fine * 7.5), height: T.fine + 14 };
    const timesButton = (/** @type {string} */ name, /** @type {string} */ content, /** @type {boolean} */ isOpen, /** @type {any} */ values) => ({
      type: 'custom:lcards-button', id: `${id}_${name}`, console: id, preset: isOpen ? 'outline' : 'filled', min_height: 0, view_layout: { 'grid-area': name },
      text: { name: { show: false }, label: { content, show: true, position: 'center-right', font_size: T.fine, fit: ONE_LINE, ...(isOpen ? { color: LIGHT } : {}) } },
      style: isOpen ? { card: { color: { background: PAGE } }, border: { color: ON, width: 2, radius: 0 } } : { card: { color: { background: OFF } }, border: { radius: 0 } },
      tap_action: { action: 'set-state', values }
    });
    const timesPane = layers.length ? [
      {
        type: 'custom:lcards-layout-card', id: `${id}_times_button`, console: id,
        view_layout: { ...overMap('2'), margin: `0 0 0 calc(100% - ${TIMES.width}px)` },
        layout: { height: 'auto', glide_changes: false, 'grid-gap': '0px', 'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': `${TIMES.height}px`, 'grid-template-areas': '"times_open"', areas: { times_open: { visible: { when: [...timesRoom, { key: 'drawer.times', state: false, default: true }] } } } },
        cards: [timesButton('times_open', 'LAYER TIMES ▴', false, { 'drawer.times': true })]
      },
      {
        type: 'custom:lcards-layout-card', id: `${id}_times`, console: id,
        view_layout: { ...overMap('3'), margin: `0 0 0 calc(clamp(190px, (100% - ${OFF_RAIL}px) * 0.212, 300px) + ${OFF_RAIL + 8}px)` },
        layout: {
          height: 'auto', 'grid-gap': '0px',
          'grid-template-columns': `minmax(0, 1fr) ${TIMES.width}px`,
          'grid-template-rows': `3px ${TIMES.height + 6}px ${layers.map(() => `${laneRow}px`).join(' ')} 6px`,
          'grid-template-areas': ['"times_rule times_rule"', '"times_head times_close"', ...layers.map((l) => `"n_${l.id} n_${l.id}"`), '"times_end times_end"'].join('\n'),
          areas: {
            ...Object.fromEntries(['ground', 'rule', 'head', 'close', 'end'].map((a) => [`times_${a}`, { visible: { when: [...timesRoom, timesOpen] } }])),
            ...Object.fromEntries(layers.map((l) => [`n_${l.id}`, { visible: { when: allOf(whileOn(l), timesRoom, timesOpen) } }]))
          }
        },
        cards: [
          // (the page's black under it all: the map does not show between the lanes)
          { type: 'custom:lcards-button', id: `${id}_times_ground`, preset: 'filled', min_height: 0, view_layout: { 'grid-area': 'times_ground', 'grid-column': '1 / -1', 'grid-row': '1 / -1' }, text: { name: { show: false } }, style: { card: { color: { background: PAGE } }, border: { radius: 0 } }, tap_action: { action: 'none' } },
          { type: 'custom:lcards-button', id: `${id}_times_rule`, preset: 'filled', min_height: 0, view_layout: { 'grid-area': 'times_rule', 'z-index': 1 }, text: { name: { show: false } }, style: { card: { color: { background: SWEEP } }, border: { radius: 0 } }, tap_action: { action: 'none' } },
          {
            type: 'custom:lcards-button', id: `${id}_times_head`, preset: 'text-only', min_height: 0, view_layout: { 'grid-area': 'times_head', 'z-index': 1 }, tap_action: { action: 'none' },
            text: { name: { show: false }, label: { content: 'WHAT EACH LAYER HAS', show: true, position: 'center-left', font_size: T.fine, color: OFF, fit: ONE_LINE } }
          },
          (() => { const b = timesButton('times_close', 'LAYER TIMES ▾', true, { 'drawer.times': false }); return { ...b, view_layout: { ...b.view_layout, margin: '4px 0 2px 0', 'z-index': 1 } }; })(),
          ...layers.map((l) => ({
            // (a timeline that is only read: the same ends and margins as the one under it, no marks, no names of days)
            type: 'custom:lcards-slider', id: `${id}_lane_${l.id}`, console: id, preset: 'timeline', min_height: 0,
            view_layout: { 'grid-area': `n_${l.id}`, 'z-index': 1, margin: `0 ${anyWeather ? 16 : 0}px 0 ${anyWeather ? CHART_AXIS + 8 : 0}px` },
            control: { key: 'time.offset_h', min: bySpan((sp) => sp.from, true), max: bySpan((sp) => sp.to, true), step: 1, default: 0, locked: true },
            style: {
              gauge: {
                progress_bar: { height: 1, color: 'transparent' },
                scale: { tick_marks: { major: { enabled: false }, minor: { enabled: false } }, labels: { enabled: false } },
                lanes: { height: LANE, gap: 0, offset: 2 }
              },
              ranges: [
                ...(l.back ? [{ min: -l.back, max: 0, lane: 1, color: MID, opacity: 0.6, label: { text: layerShort(l.name).toUpperCase() } }] : []),
                ...(l.ahead ? [{ min: 0, max: l.ahead, lane: 1, color: MID, opacity: 0.6, hatch: true, ...(l.back ? {} : { label: { text: layerShort(l.name).toUpperCase() } }) }] : [])
              ]
            }
          }))
        ]
      }
    ] : null;

    // ── The alert band: the most severe alert in force over the selected place, across the top of the
    // map, which it pushes down. A tap opens the alert drawer ──
    const band = feed ? {
      type: 'custom:lcards-button', id: `${id}_band`, console: id, ...named, preset: 'filled', min_height: 0, ...place('band'),
      text: {
        name: { show: false },
        label: { content: '{console:alert.place.title}', show: true, position: 'center-left', font_size: T.value, fit: true },
        // (how many cover the place, and when the most severe one ends, where its source says so. Before now the title says that alerts are not recorded, and there is no count)
        more: { content: `[[[ const n = ${keyText('alert.place.count')}, until = ${keyText('alert.place.until')}; return (n ? n + ' OVER ' : '') + ${anyCentral ? SELECTED_NAME : "'{console:place.name}'"} + (until ? ' · UNTIL ' + until : '') + ' ▸'; ]]]`, show: true, position: 'center-right', font_size: T.fine }
      },
      style: { card: { color: { background: bySeverity('alert.place.severity', OFF) } } },
      tap_action: { action: 'set-state', values: { 'drawer.alert': true, 'alert.feed': null, 'alert.index': 'place' } }
    } : null;

    // ── Your own instruments: a column beside the street map, at the local level, of the selected place's own
    // (each place has its list: the house's outdoor sensor and rain gauge, a cottage's lake temperature). The
    // place's own readings beside the forecast in its card. One area, in which the selected place's column shows ──
    const withInstruments = hasLocal ? places.filter((p) => p.instruments.length) : [];
    /** A place of LCARdS Config: its instruments, made from the readings it has, and the entities of its own under them */
    const stationColumn = hasLocal && anyCentral ? (() => {
      const TILE = Math.round(T.row * 1.3), GAP = 4;
      /** px of the daylight's chart: a timeline leaves 8 px over and under its bar */
      const BAR = 34;
      const has = (/** @type {string[]} */ ...names) => allOf(names.map((n) => ({ key: `local.${n}`, state: true, default: false })));
      const head = (/** @type {string} */ name, /** @type {string} */ content, more = {}) => ({
        type: 'custom:lcards-button', id: `${id}_station_${name}`, console: id, ...more, preset: 'text-only', min_height: 0, view_layout: { 'grid-area': name }, tap_action: { action: 'none' },
        text: { name: { show: false }, label: { content, show: true, position: 'bottom-left', font_size: T.fine, color: OFF, padding: { left: 0, bottom: 3 }, fit: ONE_LINE } }
      });
      /** Shows the deck's hours with one more chart on, a reading's or an own entity's @param {string} name */
      const chartOn = (name) => ({ action: 'set-state', values: { [`deck.${name}`]: true, 'deck.focus': name, 'drawer.place': true, 'deck.view': chartsView, ...shutForDeck } });
      /** While a chart's pane is on the screen: its key on, the deck open, on its hours @param {any} on */
      const paneShows = (on) => [on, { key: 'drawer.place', state: true, default: false }, inView('charts')];
      /** The lit tile over another, while its pane shows @param {string} area @param {any} on @param {any} card */
      const litOver = (area, on, card) => ({
        type: 'custom:lcards-layout-card', id: `${card.id}_states`, console: id, view_layout: { 'grid-area': area, 'place-self': 'start stretch', 'z-index': 3 },
        layout: { glide_changes: false, 'grid-gap': '0px', 'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': 'auto', 'grid-template-areas': '"on"', areas: { on: { visible: { when: paneShows(on) } } } },
        cards: [{ ...card, view_layout: { 'grid-area': 'on' } }]
      });
      /**
       * An instrument's tile, as cards: its ground, and over it (and over what is drawn on it) its name and its value
       * at the timeline's time, which take the taps. The line on top is lit while the reading's chart shows in the
       * deck, as on the deck's own tiles: a tap puts the chart there or takes it out. With no chart for it the
       * line is the structure's, and a tap does nothing.
       * @param {string} area @param {number} height px @param {string} label @param {Record<string, any>} text @param {keyof typeof READINGS} [reading]
       */
      const tile = (area, height, label, text, reading) => {
        const switches = !!reading && picked.includes(reading);
        const one = (/** @type {boolean} */ lit) => ({
          type: 'custom:lcards-button', id: `${id}_station_${area}${lit ? '_on' : ''}`, console: id, ...own, forecast, preset: 'toggle-tab', min_height: 0, ...(lit ? { height } : {}),
          view_layout: {
            'grid-area': area, margin: `0 0 ${GAP}px 0`, 'z-index': 2,
            // (the deck makes the column shorter: it moves to the tile)
            ...(switches && reading ? { scroll_into_view: { when: [tappedAt(reading), isOn(reading)] } } : {})
          },
          text: { name: { show: false }, label: { content: label, show: !!label, position: 'top-left', font_size: T.fine, padding: BESIDE, color: lit ? ON : OFF }, ...text },
          style: { ...onPage(lit ? ON : DARK), card: { color: { background: 'transparent' } } },
          tap_action: !switches ? { action: 'none' } : lit ? { action: 'set-state', key: `deck.${reading}`, value: false } : chartOn(String(reading)),
          ...MORE
        });
        return [
          one(false), ...(switches && reading ? [litOver(area, isOn(reading), one(true))] : [])
        ];
      };
      const value = (/** @type {string} */ content, size = T.control) => ({ content, show: true, text_transform: 'none', position: 'bottom-right', font_size: Math.round(size), padding: { bottom: 4 }, color: LIGHT, fit: ONE_LINE });
      /** A drawing in a tile, over its ground: it takes no taps of its own */
      const inTile = (/** @type {string} */ area, /** @type {string} */ margin) => ({ 'grid-area': area, margin, 'z-index': 1 });
      const plain = { grid: { show: false }, legend: { show: false }, xaxis: { labels: { show: false }, border: { show: false }, ticks: { show: false } }, yaxis: { labels: { show: false } }, display: { tooltip: { show: false } } };
      // (a week of record is read only while LOCAL shows)
      const atLocal = (/** @type {string} */ span) => ({ map_range: { key: 'view.level', [String(LV.local)]: span, default: '1h', smooth: 0 } });
      const instruments = [
        { area: 'wind_head', height: `${T.fine + 8}px`, when: has('wind_speed', 'wind_bearing'), cards: [head('wind_head', 'WIND · LAST 7 DAYS')] },
        {
          // (as high as the column is wide)
          area: 'rose', height: 'clamp(150px, 12.4vw, 220px)', when: has('wind_speed', 'wind_bearing'), cards: [{
            type: 'custom:lcards-button', id: `${id}_station_rose_line`, preset: 'filled', min_height: 0, view_layout: { 'grid-area': 'rose', margin: `0 calc(100% - ${SIDE_BAR}px) ${GAP}px 0` },
            text: { name: { show: false } }, style: { card: { color: { background: DARK } }, border: { radius: 0 } }, tap_action: { action: 'none' }
          }, {
            type: 'custom:lcards-chart', id: `${id}_station_rose`, console: id, height: '100%', view_layout: { 'grid-area': 'rose', margin: `0 0 ${GAP}px ${SIDE_BAR}px` },
            chart_type: 'polarBar', chart_variant: 'wind_rose', graph_span: atLocal('168h'),
            // where the wind blows from at the timeline's time
            cursor: { offset: { map_range: { key: 'time.offset_h', default: 0, smooth: 0 } }, color: MARK },
            style: {
              typography: { font_size: T.fine - 5 }, legend: { show: false }, yaxis: { labels: { show: false } }, wind_rose: { directions: 16 },
              // (a light wind in the lit colour, paler as it grows, the strongest in yellow)
              colors: { series: [ON, `lighten(${ON}, 0.35)`, OFF, LIGHT, 'var(--lcars-yellow, var(--lcards-yellow-medium))'] }
            },
            sources: [{ ...own, attribute: 'wind_bearing', name: 'Direction' }, { ...own, attribute: 'wind_speed', name: 'Wind' }]
          }]
        },
        {
          area: 'wind', height: `${Math.round(T.row * 0.85) + GAP}px`, when: has('wind_speed'), cards: tile('wind', Math.round(T.row * 0.85), '', {
            none: noValue('wind_speed', 'center-left'),
            speed: { content: readingText('wind_speed', false, ''), show: true, text_transform: 'none', position: 'center-left', font_size: T.control, padding: BESIDE, color: LIGHT },
            // (after the speed, which has room for two digits and its unit: from the tile's middle it ran into it in a narrow column)
            from: { content: WIND_FROM, show: true, position: 'center-left', font_size: T.control, padding: { left: BESIDE.left + Math.round(T.control * 3.3) }, color: MARK },
            gusts: { content: "[[[ const g = entity && entity.attributes ? entity.attributes.wind_gust_speed : null; return g === undefined || g === null || g === '' ? '' : 'GUSTS ' + Math.round(Number(g)); ]]]", show: true, position: 'center-right', font_size: T.fine, color: OFF }
          }, 'wind')
        },
        {
          area: 'pressure', height: `${TILE + GAP}px`, when: has('pressure'), cards: [...tile('pressure', TILE, TENDENCY.replace('[[[ ', "[[[ return 'PRESSURE ' + (() => { ").replace(' ]]]', ' })(); ]]]'), { value: value(readingText('pressure', false, '')), none: noValue('pressure') }, 'pressure'), {
            // its last day
            type: 'custom:lcards-chart', id: `${id}_station_pressure_line`, console: id, height: '100%', view_layout: inTile('pressure', `${T.fine + 12}px 52% ${GAP + 6}px ${SIDE_BAR + 5}px`),
            chart_type: 'line', graph_span: atLocal('24h'), style: { ...plain, stroke: { width: 2 } }, sources: [{ ...own, attribute: 'pressure', color: OFF }]
          }]
        },
        {
          area: 'air', height: `${Math.round(T.row * 1.45) + GAP}px`, when: has('air_quality'), cards: [...tile('air', Math.round(T.row * 1.45), 'AIR QUALITY', { value: value(readingText('air_quality', false, '')), none: noValue('air_quality') }, 'air_quality'), {
            // ten steps of its scale (an index of ten; one that goes past it, to a hundred or to five hundred)
            type: 'custom:lcards-slider', id: `${id}_station_air_scale`, console: id, ...own, forecast, preset: 'pills-basic', min_height: 0, height: 10, view_layout: { ...inTile('air', `${T.fine + 12}px 8px 0 ${SIDE_BAR + 7}px`), 'align-self': 'start' },
            control: { attribute: 'air_quality', min: 0, max: { map_range: { attribute: 'air_quality', 'above:100': 500, 'above:10': 100, 'at_most:10': 10, default: 10, smooth: 0 } } },
            style: { track: { segments: { count: 10, gap: 2, gradient: { start: ON, end: ON } } } }
          }]
        },
        {
          area: 'daylight', height: `${Math.round(T.row * 1.45) + GAP}px`, when: has('sun'), cards: [...tile('daylight', Math.round(T.row * 1.45), 'DAYLIGHT', { value: value(SUN_IN, T.control) }), {
            // the day's lit hours, with a line at the timeline's time
            type: 'custom:lcards-chart', id: `${id}_station_daylight_bar`, console: id, height: BAR, min_height: 0, view_layout: { ...inTile('daylight', `${T.fine + 1}px -8px 0 ${SIDE_BAR}px`), 'align-self': 'start' },
            chart_type: 'rangeBar', graph_span: '24h', span: { start: 'day' }, cursor: { offset: { map_range: { key: 'time.offset_h', default: 0 } }, color: LIGHT },
            style: { ...plain, timeline: { show_labels: false } },
            sources: [{ ...own, attribute: 'sun', name: ' ', color: { above_horizon: ON, below_horizon: DARK } }]
          }]
        }
      ];
      // The place's own entities: a tap puts one in the deck's chart (and opens the deck, which makes the column
      // shorter: it moves to the tile), a tap on one that is there
      // takes it out, a hold opens Home Assistant's dialog
      const any = { key: 'local.entity.count', above: 0, default: false };
      const entityTiles = Array.from({ length: OWN_TILES }, (_, i) => i + 1).map((n) => {
        const one = (/** @type {boolean} */ open) => ({
          type: 'custom:lcards-button', id: `${id}_station_own_${n}${open ? '_on' : ''}`, console: id, entity_key: `local.entity.${n}`, preset: 'toggle-tab', min_height: 0, ...(open ? { height: TILE } : {}), view_layout: { 'grid-area': `own_${n}`, margin: `0 0 ${GAP}px 0`, scroll_into_view: { when: [tappedAt(`own.${n}`), ownOn(n)] } },
          text: {
            name: { show: false },
            label: { content: OWN_NAME, show: true, position: 'top-left', font_size: T.fine, padding: BESIDE, color: open ? ON : OFF, fit: ONE_LINE },
            value: value(OWN_STATE)
          },
          style: onPage(open ? ON : DARK),
          tap_action: !ownSlots.length ? { action: 'more-info' } : open ? { action: 'set-state', key: `deck.own.${n}`, value: false } : chartOn(`own.${n}`),
          ...MORE
        });
        return {
          area: `own_${n}`, height: `${TILE + GAP}px`, when: { key: 'local.entity.count', above: n - 1, default: false }, cards: [one(false), ...(ownSlots.length ? [litOver(`own_${n}`, ownOn(n), one(true))] : [])]
        };
      });
      const rows = /** @type {{ area: string, height: string, when: any, cards: any[] }[]} */ ([...instruments, { area: 'own_head', height: `${T.fine + 12}px`, when: any, cards: [head('own_head', `[[[ return 'AT ' + ${SELECTED_NAME}; ]]]`, own)] }, ...entityTiles]);
      return {
        type: 'custom:lcards-layout-card', id: `${id}_station`, console: id, view_layout: { 'grid-area': 's_station', overflow: 'hidden' },
        layout: {
          scroll: true, 'grid-gap': '0px', 'grid-template-columns': 'minmax(0, 1fr)',
          'grid-template-rows': `${rows.map((r) => r.height).join(' ')} minmax(0, 1fr)`,
          'grid-template-areas': [...rows.map((r) => `"${r.area}"`), '"."'].join('\n'),
          areas: Object.fromEntries(rows.map((r) => [r.area, { visible: { when: r.when } }]))
        },
        // (each instrument leaves a little ground under it: a closed row then takes no room at all)
        cards: rows.flatMap((r) => r.cards)
      };
    })() : null;
    const typed = places.filter((p) => !p.central);
    const listColumns = /** @type {[string, any][]} */ (withInstruments.map((p) => [p.id, { when: { key: 'place', state: p.id, default: p === resting } }]));
    const instColumn = withInstruments.length || stationColumn ? {
      type: 'custom:lcards-layout-card', id: `${id}_inst`, console: id, view_layout: { 'grid-area': 'inst' },
      layout: {
        ...oneOf('place', [...listColumns, ...(stationColumn ? /** @type {[string, any][]} */ ([['station', {}]]) : [])], ''),
        areas: {
          ...Object.fromEntries(listColumns.map(([at, visible]) => [`s_${at}`, { visible }])),
          ...(stationColumn && typed.length ? { s_station: { visible: { when: typed.map((p) => ({ key: 'place', not_state: p.id, default: p !== resting })) } } } : {})
        }
      },
      cards: [...(stationColumn ? [stationColumn] : []), ...withInstruments.map((p) => ({
        type: 'custom:lcards-layout-card', id: `${id}_inst_${p.id}`, view_layout: { 'grid-area': `s_${p.id}`, overflow: 'hidden' },
        layout: {
          scroll: true,
          'grid-gap': '4px', 'grid-template-columns': 'minmax(0, 1fr)',
          'grid-template-rows': `${T.fine + 12}px ${p.instruments.map(() => `${Math.round(T.row * 1.3)}px`).join(' ')} minmax(0, 1fr)`
        },
        cards: [
          { type: 'custom:lcards-button', id: `${id}_inst_${p.id}_head`, preset: 'text-only', min_height: 0, text: { name: { show: false }, label: { content: `AT ${p.name.toUpperCase()}`, show: true, position: 'bottom-left', font_size: T.fine, color: OFF, fit: true } } },
          ...p.instruments.map((e) => ({
              // a deep tile as a reading's: the entity's own name, and its state as Home Assistant writes it; a tap opens the entity
              type: 'custom:lcards-button', id: `${id}_inst_${p.id}_${e.id}`, entity: e.entity, preset: 'toggle-tab', min_height: 0,
              text: {
                name: { show: false },
                label: { content: `[[[ return entity && entity.attributes && entity.attributes.friendly_name ? entity.attributes.friendly_name : '${e.name}'; ]]]`, show: true, position: 'top-left', font_size: T.fine, padding: BESIDE, color: OFF, fit: true },
                value: { content: "[[[ if (!entity) return 'ENTITY NOT FOUND'; return hass && hass.formatEntityState ? hass.formatEntityState(entity) : String(entity.state); ]]]", show: true, text_transform: 'none', position: 'bottom-right', font_size: T.value, fit: true, color: LIGHT }
              },
              style: onPage(DARK),
              tap_action: { action: 'more-info' }
          }))
        ]
      }))]
    } : null;

    const cards = [header, layerColumn, ...(marksColumn ? [marksColumn] : []), ...(instColumn ? [instColumn] : []), ...(band ? [band] : []), globe, ...(placesList ? [placesList] : []), ...(timesPane ?? []), rail, corner, ...(deck ? [deck] : []), ...(alertDrawer ? [alertDrawer] : []), time];
    const open = (/** @type {string} */ name) => ({ visible: { when: { key: `drawer.${name}`, state: true, default: false } } });
    const layout = {
      padding: '8px', 'grid-gap': '8px',
      ...consoleGrid(T, feed, !!deck, !!instColumn, hasMarks),
      // the drawers: each an area that follows its key, opened from the rail
      // (and the band, while an alert is in force over the selected place and the place deck is closed)
      // (and the instruments' column, at the local level while the selected place has instruments of its own)
      areas: { layers: open('layers'), ...(hasMarks ? { marks: open('marks') } : {}), ...(instColumn ? { inst: { visible: { when: [atLevel(LV.local), ...places.filter((p) => !p.central && !p.instruments.length).map((p) => ({ key: 'place', not_state: p.id, default: p !== resting }))] } } } : {}), ...(deck ? { deck: open('place') } : {}), ...(feed ? { alert: open('alert'), band: { visible: { when: [{ key: 'alert.place.title', not_state: '', default: false }, ...(deck ? [{ key: 'drawer.place', state: false, default: true }] : [])] } } } : {}) }
    };
    // Left alone for five minutes the drawers close (the timeline returns to now by its own setting). Only the
    // drawers: the layout's areas also follow the selected place and the level, which stay as they were left
    // (returning one key of a selection and not the others would leave the highlight on one place and the map on another)
    // What returns is asked: nothing; the drawers; or the drawers and the map (the resting level, the resting place,
    // no tracker and no alert). A selection returns whole, never one key of it.
    const atRest = !restSeconds ? {} : {
      reset_after: restSeconds,
      reset_keys: [
        ...drawers.map((d) => `drawer.${d}`),
        ...(timesPane ? ['drawer.times'] : []),
        ...(placesList ? ['list.places'] : []),
        ...(params.rest === 'view' ? [
          ...(levels ? ['view.level'] : []),
          ...(places.length ? ['place', 'place.weather', 'place.name', 'place.point'] : []),
          ...(trackers.length ? ['tracker', 'tracker.point'] : []),
          ...(feed ? ['alert.index'] : [])
        ] : [])
      ]
    };
    // (how the pieces come on: the set, or the answers piece by piece)
    const moving = withEntrances(cards, layout, id, consoleEntrances(params));
    const inkedCards = inked(moving.cards);
    return {
      console: id,
      declaration,
      layers,
      places,
      // (left alone for five minutes the console is at rest again: the drawers close, as the timeline returns to now)
      view: { type: 'custom:lcards-layout-view', title: 'Weather', path: id, console: id, ...atRest, layout: { height: 'calc(100dvh - var(--header-height, 56px))', ...moving.layout }, cards: inkedCards },
      card: { type: 'custom:lcards-layout-card', id: `${id}_console`, console: id, ...atRest, layout: { height: '720px', ...moving.layout }, cards: inkedCards }
    };
  }
};
