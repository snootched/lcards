/**
 * The weather console: a globe with live weather layers, a column of layer
 * controls, local readouts and a timeline, as one layout of ordinary cards. With an area
 * feed it also draws alert areas on the globe and the regional map, with an ALERTS button
 * and a panel for the tapped one (`alert.*`, kept on the display); with geo_location
 * sources, lightning or other events as dots, with a LIGHTNING button.
 *
 * Everything it emits is plain config the user owns afterwards. Controls and
 * the globe meet through a console (`console: <id>`): a field button writes
 * the key `field`, an overlay button toggles `layer.<id>.on`, a slider writes
 * `layer.<id>.opacity`, the timeline writes `time.offset_h`, and the globe's
 * layers and clock follow those keys. Each place has a reticle on the globe:
 * a tap on one writes `place`, `place.weather` and `place.name` (and `place.point`, the
 * point the maps centre on), and the local
 * panel's cards take their entity from `place.weather` (`entity_key`). The same defaults go into the console's
 * declaration and into every binding, so the console also works on a page
 * with no integration.
 *
 * Pure: the catalogue comes in as a parameter (the Studio reads it from the
 * weather layer service), so node tests build and check every arrangement.
 *
 * @module core/layout-starters/console-weather
 */

/** The Earth's radius in scene units */
const R = 20;
/** A play step, ms: an hour of the timeline */
const PLAY_INTERVAL = 250;
const ON = 'theme:colors.card.buttonOn';
const OFF = 'theme:colors.card.buttonOff';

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
 * @returns {{ id: string, name: string, kind: 'field' | 'overlay', opacity: number, back: number, ahead: number }[]}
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
      ahead: time.mode === 'forecast' ? hours(time.future) : 0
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

/** An entity id @param {any} v @returns {string} */
const entityId = (v) => (typeof v === 'string' && /^[a-z0-9_]+\.[a-z0-9_]+$/.test(v.trim()) ? v.trim() : '');

/**
 * The places a console is built for: each an entity with a latitude and longitude
 * or typed coordinates, with a name and, when it has one, a weather entity. A row
 * with neither an entity nor coordinates is left out. Ids come from the names and
 * are unique.
 * @param {any} list - a list of `{ entity?, latitude?, longitude?, name?, weather? }`, or the same as JSON text
 * @returns {{ id: string, name: string, entity: string, latitude: number | null, longitude: number | null, weather: string }[]}
 */
export function consolePlaces(list) {
  let rows = list;
  if (typeof rows === 'string') {
    try { rows = JSON.parse(rows); } catch { rows = []; }
  }
  if (!Array.isArray(rows)) return [];
  const out = [];
  const used = new Set();
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const entity = entityId(row.entity);
    const num = (/** @type {any} */ v) => (v !== '' && v !== null && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
    const lat = num(row.latitude), lon = num(row.longitude);
    const typed = lat !== null && lon !== null && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
    if (!entity && !typed) continue;
    const given = typeof row.name === 'string' ? row.name.trim() : '';
    const name = (given || (entity ? entity.split('.')[1].replace(/_/g, ' ') : `Place ${out.length + 1}`)).slice(0, 40);
    const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24) || `place_${out.length + 1}`;
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}_${n}`;
    used.add(id);
    // an entity places the reticle (it follows the entity); typed coordinates only without one
    out.push({ id, name, entity, latitude: entity ? null : lat, longitude: entity ? null : lon, weather: entityId(row.weather).startsWith('weather.') ? entityId(row.weather) : '' });
  }
  return out;
}

/** An area feed's id as written (`alerts_canada`, `user_my_alerts`), or '' @param {any} v @returns {string} */
export const consoleFeed = (v) => (typeof v === 'string' && /^[a-z0-9]+(_[a-z0-9]+)*$/.test(v.trim()) && v.trim() !== 'none' ? v.trim() : '');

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
 * @param {ReturnType<typeof consolePlaces>} [places] - the first one is selected on a fresh display
 * @param {{ point: (place: any) => string } | null} [zoom] - with zoom levels: the level key, and the point the maps centre on
 * @param {{ alerts?: boolean, lightning?: boolean }} [extras] - an ALERTS and a LIGHTNING toggle (both start on)
 * @returns {{ scope: string, keys: Record<string, { type: string, default: any, saved?: boolean }> }}
 */
export function consoleDeclaration(layers, scope, places = [], zoom = null, extras = {}) {
  /** @type {Record<string, { type: string, default: any, saved?: boolean }>} */
  const keys = { field: { type: 'string', default: null } };
  if (zoom) {
    // the level is never saved: a display opens on the globe
    keys['view.level'] = { type: 'number', default: 0, saved: false };
    if (places.length) keys['place.point'] = { type: 'string', default: zoom.point(places[0]) };
  }
  if (places.length) {
    keys.place = { type: 'string', default: places[0].id };
    keys['place.weather'] = { type: 'string', default: places[0].weather || NO_WEATHER };
    keys['place.name'] = { type: 'string', default: places[0].name.toUpperCase() };
  }
  for (const l of layers) {
    if (l.kind === 'overlay') keys[`layer.${l.id}.on`] = { type: 'boolean', default: l.id === 'clouds' };
    keys[`layer.${l.id}.opacity`] = { type: 'number', default: l.opacity };
  }
  // (what is tapped on an alert area, `alert.*`, is not declared: it belongs to the display it was tapped on)
  if (extras.alerts) keys['alerts.on'] = { type: 'boolean', default: true };
  if (extras.lightning) keys['lightning.on'] = { type: 'boolean', default: true };
  // the time offset is never saved: a display left in the past starts at now again
  keys['time.offset_h'] = { type: 'number', default: 0, saved: false };
  return { scope: ['device', 'user', 'shared'].includes(scope) ? scope : 'device', keys };
}

/**
 * The zoom levels a console has (`zoom`): the globe alone, or a regional map of the
 * selected place under it, or a street map under that. The maps need Home Assistant's
 * Map tiles integration.
 */
const ZOOMS = /** @type {const} */ ({ none: 0, region: 1, local: 2 });

/** An arrangement's grid with a row for the zoom buttons under the globe @param {Record<string, string>} grid @param {boolean} phone */
const withLevels = (grid, phone) => (phone
  ? { ...grid, 'grid-template-rows': '48px minmax(320px, 60vh) 36px 64px auto auto', 'grid-template-areas': '"header"\n"globe"\n"levels"\n"time"\n"layers"\n"local"' }
  : { ...grid, 'grid-template-rows': '48px minmax(0, 1fr) 36px 64px', 'grid-template-areas': '"header header header"\n"layers globe local"\n"layers levels local"\n"time time time"' });

/** The grids of the three arrangements */
const GRIDS = {
  tablet: {
    'grid-template-columns': '190px minmax(0, 1fr) 200px',
    'grid-template-rows': '48px minmax(0, 1fr) 64px',
    'grid-template-areas': '"header header header"\n"layers globe local"\n"time time time"'
  },
  desktop: {
    'grid-template-columns': '240px minmax(0, 1fr) 240px',
    'grid-template-rows': '48px minmax(0, 1fr) 64px',
    'grid-template-areas': '"header header header"\n"layers globe local"\n"time time time"'
  },
  phone: {
    'grid-template-columns': 'minmax(0, 1fr)',
    'grid-template-rows': '48px minmax(320px, 60vh) 64px auto auto',
    'grid-template-areas': '"header"\n"globe"\n"time"\n"layers"\n"local"'
  }
};

export default {
  id: 'weather_console',
  kind: 'console',
  title: 'Weather console',
  summary: 'A globe with live weather layers, layer controls, local readouts and a timeline',
  description: 'A whole weather console as one layout of ordinary cards: the Earth with real day and night and the weather layers you choose, a button and an opacity slider for each layer, a reticle for each of your places with readouts for the one you tap, buttons that take the view from orbit down to a regional map and a street map of that place, and a timeline that moves everything in time. The cards are yours to edit afterwards. Enable the layers in LCARdS Config > Weather sources first.',
  icon: 'mdi:weather-partly-cloudy',
  params: [
    { key: 'console_id', label: 'Console id', type: 'text', default: 'weather', helper: 'The name the controls and the globe share. Lowercase letters, digits, - and _' },
    { key: 'scope', label: 'Where control values are kept', type: 'text', default: 'device', options: [{ value: 'device', label: 'Per device: each display has its own' }, { value: 'user', label: 'Per user: they follow you' }, { value: 'shared', label: 'Shared: every display shows the same' }] },
    { key: 'longitude', label: 'Longitude to face', type: 'number', default: 0, helper: 'Your home\'s longitude, degrees east (west is negative): the middle of the globe\'s view' },
    { key: 'latitude', label: 'Latitude to look from', type: 'number', default: 25, helper: 'Degrees north of the equator the view looks down from' },
    { key: 'places', label: 'Places', type: 'places', default: [{ entity: 'zone.home', name: 'Home', weather: '' }], helper: 'Each place gets a reticle on the globe. Tap one and the readouts on the right show that place\'s weather. The first place is the one selected to begin with' },
    { key: 'zoom', label: 'Zoom levels', type: 'text', default: 'local', options: [{ value: 'local', label: 'Orbit, region and local: a regional map and a street map of the selected place' }, { value: 'region', label: 'Orbit and region: a regional map of the selected place' }, { value: 'none', label: 'Orbit only: the globe' }], helper: 'The maps are drawn from Home Assistant\'s own map tiles (its Map tiles integration, part of a default installation). Without it, choose the globe only' },
    { key: 'detail', label: 'Regional map detail', type: 'text', default: 'medium', options: [{ value: 'low', label: 'Low: coast, large lakes, borders, a few names' }, { value: 'medium', label: 'Medium: also rivers, state borders, motorways' }, { value: 'high', label: 'High: smaller lakes, finer lines, trunk roads, more names' }] },
    { key: 'alerts', label: 'Alert areas', type: 'area_feed', default: '', helper: 'Outlines of weather alerts on the globe and the regional map, from an area feed, with an ALERTS button and a panel for the one you tap. Choose a feed that covers your places. Enable it in LCARdS Config > Weather sources' },
    { key: 'lightning', label: 'Lightning and other events', type: 'text', default: '', helper: 'Dots for the geo_location entities of these sources, such as blitzortung (lightning) or usgs_earthquakes_feed: the source names of the integrations you have, comma separated. Empty: none. LCARdS only draws what your Home Assistant already has' },
    { key: 'layers', label: 'Weather layers', type: 'layers', default: 'clouds, precipitation, radar_north_america, air_temperature', helper: 'The layers the console gets a row and a globe layer for. Only layers that are enabled show a picture' },
    { key: 'arrangement', label: 'Arrangement', type: 'text', default: 'tablet', options: [{ value: 'tablet', label: 'Tablet: controls left, readouts right' }, { value: 'desktop', label: 'Desktop: wider side columns' }, { value: 'phone', label: 'Phone: one column' }] }
  ],
  /**
   * Answers the installation gives: the home's longitude, home with the first weather entity as the one place, the enabled layers.
   * @param {{ hass?: any, catalogue?: any, areas?: Record<string, any> | null }} context - `areas`: the area feeds the integration lists
   * @returns {Record<string, any>}
   */
  defaults({ hass, catalogue, areas } = {}) {
    /** @type {Record<string, any>} */
    const out = {};
    const lon = Number(hass?.config?.longitude);
    if (Number.isFinite(lon) && lon !== 0) out.longitude = Math.round(lon * 10) / 10;
    const weather = Object.keys(hass?.states ?? {}).find((id) => id.startsWith('weather.'));
    const home = hass?.states?.['zone.home'];
    if (home || weather) out.places = [{ entity: home ? 'zone.home' : '', ...(home ? {} : { latitude: Number(hass?.config?.latitude) || 0, longitude: Number(hass?.config?.longitude) || 0 }), name: home?.attributes?.friendly_name || 'Home', weather: weather ?? '' }];
    // the maps come from Home Assistant's map tiles: without the integration, the globe alone
    if (Array.isArray(hass?.config?.components) && !hass.config.components.includes('map_tiles')) out.zoom = 'none';
    if (catalogue?.layers) out.layers = Object.entries(catalogue.layers).filter(([, l]) => /** @type {any} */ (l).enabled).map(([id]) => id);
    // alert areas: on where a feed covers home
    const covering = feedCovering(areas, home?.attributes?.latitude ?? hass?.config?.latitude, home?.attributes?.longitude ?? hass?.config?.longitude);
    if (covering) out.alerts = covering;
    // lightning: the sources of the geo_location entities this Home Assistant has that are lightning (an editor's look, once)
    const sources = [...new Set(Object.entries(hass?.states ?? {}).filter(([id]) => id.startsWith('geo_location.')).map(([, st]) => String(/** @type {any} */ (st)?.attributes?.source ?? '')).filter((src) => /lightning|blitz/.test(src)))];
    if (sources.length) out.lightning = sources.join(', ');
    return out;
  },
  /**
   * @param {Record<string, any>} params
   * @param {{ catalogue?: any }} [context] - the weather catalogue, for each layer's kind, name, opacity and reach
   * @returns {{ view: Record<string, any>, card: Record<string, any>, console: string, declaration: ReturnType<typeof consoleDeclaration>, layers: ReturnType<typeof consoleLayers>, places: ReturnType<typeof consolePlaces> }}
   */
  build(params, context = {}) {
    const id = /^[a-z0-9_-]{1,32}$/.test(String(params.console_id ?? '')) ? String(params.console_id) : 'weather';
    const layers = consoleLayers(params.layers, context.catalogue ?? null);
    const places = consolePlaces(params.places);
    const levels = ZOOMS[/** @type {keyof typeof ZOOMS} */ (Object.prototype.hasOwnProperty.call(ZOOMS, params.zoom) ? params.zoom : 'local')];
    const detail = ['low', 'medium', 'high'].includes(params.detail) ? params.detail : 'medium';
    /** The point the maps centre on for a place: its reticle on the globe (a point keeps its latitude and longitude wherever it stands) */
    const pointOf = (/** @type {any} */ p) => `${id}_place_${p.id}`;
    const feed = consoleFeed(params.alerts);
    const sources = consoleSources(params.lightning);
    const declaration = consoleDeclaration(layers, String(params.scope ?? 'device'), places, levels ? { point: pointOf } : null, { alerts: !!feed, lightning: sources.length > 0 });
    const arrangement = /** @type {keyof typeof GRIDS} */ (Object.prototype.hasOwnProperty.call(GRIDS, params.arrangement) ? params.arrangement : 'tablet');
    const lon = Math.min(180, Math.max(-180, Number(params.longitude) || 0));
    const lat = Math.min(80, Math.max(-80, Number.isFinite(Number(params.latitude)) ? Number(params.latitude) : 25));
    const first = places[0] ?? null;
    // the timeline reaches as far as any chosen layer does, in whole days, at least a day back
    const back = Math.max(24, Math.ceil(Math.max(0, ...layers.map((l) => l.back)) / 24) * 24);
    const ahead = Math.max(0, Math.ceil(Math.min(240, Math.max(0, ...layers.map((l) => l.ahead))) / 24) * 24);
    const place = (/** @type {string} */ area) => ({ view_layout: { 'grid-area': area } });
    const label = (/** @type {string} */ text) => ({ label: { content: text.toUpperCase(), show: true, position: 'center' } });
    /** A button whose colour shows a key's state (`states`: the state words and their colours) */
    const button = (/** @type {string} */ name, /** @type {string} */ text, /** @type {Record<string, any>} */ follow, /** @type {Record<string, any>} */ action) => ({
      type: 'custom:lcards-button', id: `${id}_${name}`, console: id, preset: 'lozenge', min_height: 0,
      text: label(text),
      style: { card: { color: { background: { map_range: follow } } } },
      tap_action: { action: 'set-state', ...action }
    });

    // ── The layers column: a button and a thin opacity slider for each layer ──
    const rows = layers.flatMap((l) => {
      const short = l.name.split(',')[0];
      const toggle = l.kind === 'field'
        // a field covers the planet: they all write the one key, so one shows at a time
        ? button(`layer_${l.id}`, short, { key: 'field', [l.id]: ON, default: OFF }, { key: 'field', value: l.id })
        : button(`layer_${l.id}`, short, { key: `layer.${l.id}.on`, active: ON, inactive: OFF, default: l.id === 'clouds' ? ON : OFF }, { key: `layer.${l.id}.on`, toggle: true, default: l.id === 'clouds' });
      const slider = {
        type: 'custom:lcards-slider', id: `${id}_opacity_${l.id}`, console: id, preset: 'pills-basic', min_height: 0,
        control: { key: `layer.${l.id}.opacity`, min: 0, max: 1, step: 0.05, default: l.opacity }
      };
      return [toggle, slider];
    });
    const fields = layers.filter((l) => l.kind === 'field');
    const none = fields.length ? [button('field_none', 'No field', { key: 'field', ...Object.fromEntries(fields.map((l) => [l.id, OFF])), default: ON }, { key: 'field', value: null })] : [];
    // what is drawn over the layers and has no opacity of its own: alert areas, lightning
    const extras = [
      ...(feed ? [button('alerts', 'Alerts', { key: 'alerts.on', active: ON, inactive: OFF, default: ON }, { key: 'alerts.on', toggle: true, default: true })] : []),
      ...(sources.length ? [button('lightning', 'Lightning', { key: 'lightning.on', active: ON, inactive: OFF, default: ON }, { key: 'lightning.on', toggle: true, default: true })] : [])
    ];
    const layerColumn = {
      type: 'custom:lcards-layout-card', id: `${id}_layers`, ...place('layers'),
      layout: {
        'grid-gap': '6px',
        'grid-template-columns': 'minmax(0, 1fr)',
        'grid-template-rows': `${[...rows, ...none, ...extras].map((_, i) => (i < rows.length && i % 2 ? '18px' : '36px')).join(' ')} minmax(0, 1fr)`
      },
      cards: [...rows, ...none, ...extras]
    };
    // An object that stands on the globe or on the regional map shows with it: the same opacity on the level
    const onGlobe = levels ? { opacity: { map_range: { key: 'view.level', input: [0, 1], output: [1, 0], default: 1 } } } : {};
    const onRegion = { opacity: { map_range: levels > 1 ? { key: 'view.level', input: [1, 2], output: [1, 0], zero: 0, default: 0 } : { key: 'view.level', input: [0, 1], output: [0, 1], default: 0 } } };
    const hasRegion = !!levels && places.length > 0;
    // Alert areas: the same feed on the globe and on the map, sharing one selection (a tap on either
    // writes `alert.*`, on this display only), shown while ALERTS is on
    const areasOn = (/** @type {string} */ host, /** @type {Record<string, any>} */ shows) => ({
      type: 'areas', id: `${id}_alerts_${host}`, object: `${id}_${host}`, feed, select_key: 'alert', ...shows,
      visible: { when: { key: 'alerts.on', state: true, default: true } }
    });
    const dotsOn = (/** @type {string} */ host, /** @type {Record<string, any>} */ shows) => ({
      type: 'geo_locations', id: `${id}_lightning_${host}`, object: `${id}_${host}`, source: sources, ...shows,
      visible: { when: { key: 'lightning.on', state: true, default: true } }
    });
    const overEarth = [...(feed ? [areasOn('earth', onGlobe)] : []), ...(sources.length ? [dotsOn('earth', onGlobe)] : [])];
    const overRegion = hasRegion ? [...(feed ? [areasOn('region', onRegion)] : []), ...(sources.length ? [dotsOn('region', onRegion)] : [])] : [];

    /** The weather layers as an object takes them, on the console's keys: fields first (they cover the ground), overlays over them, clouds on top @param {boolean} lit - clouds darken with the night side (a globe) */
    const weatherLayers = (lit) => [...fields, ...layers.filter((l) => l.kind === 'overlay' && l.id !== 'clouds'), ...layers.filter((l) => l.id === 'clouds')].map((l) => ({
      id: l.id,
      layer: l.id,
      ...(l.id === 'clouds' ? { blend: 'screen', ...(lit ? { lit: true } : {}) } : {}),
      opacity: { map_range: { key: `layer.${l.id}.opacity`, default: l.opacity } },
      visible: l.kind === 'field'
        ? { when: { key: 'field', state: l.id } }
        : { when: { key: `layer.${l.id}.on`, state: true, default: l.id === 'clouds' } }
    }));

    // ── The globe ──
    const globe = {
      type: 'custom:lcards-astrometrics-card', id: `${id}_globe`, console: id, height: '100%', ...place('globe'),
      // (the date glides to each new offset in the time a play step takes: an even sweep, not hourly frames)
      clock: { date: 'now', rate: 'live', offset: { map_range: { key: 'time.offset_h', default: 0, smooth: PLAY_INTERVAL } } },
      camera: {
        // with zoom levels the view follows the level the buttons write
        view: levels ? { key: 'view.level', views: ['orbit', 'region', ...(levels > 1 ? ['local'] : [])] } : 'orbit',
        // the D-pad stays; the timeline below is the time control
        buttons: { time: false },
        views: {
          orbit: { target: [0, 0, 0], yaw: lon, tilt: lat, distance: Math.round(R * 3.1) },
          // (the maps lie flat where the globe is, north away from the camera)
          ...(levels ? { region: { target: [0, 0, 0], yaw: 0, tilt: 65, distance: Math.round(R * 3.6) } } : {}),
          ...(levels > 1 ? { local: { target: [0, 0, 0], yaw: 0, tilt: 60, distance: Math.round(R * 3) } } : {}),
          close: { target: [0, 0, 0], yaw: lon, tilt: lat, distance: Math.round(R * 1.9) }
        }
      },
      backdrop: { stars: { count: 1000 } },
      // a reticle for each place: a tap selects it (its id, its weather entity and its name in one
      // write), and the selected one stands out
      ...(places.length ? {
        points: places.flatMap((p) => {
          const at = p.entity ? { entity: p.entity, latlon: { entity: p.entity } } : { latlon: [p.latitude, p.longitude] };
          const select = places.length > 1 ? {
            // (default is also what a place gets while another one is selected)
            opacity: { map_range: { key: 'place', [p.id]: 1, default: 0.45 } },
            tap_action: { action: 'set-state', values: { place: p.id, 'place.weather': p.weather || NO_WEATHER, 'place.name': p.name.toUpperCase(), ...(levels ? { 'place.point': pointOf(p) } : {}) } }
          } : {};
          const reticle = { marker: 'reticle', label: p.name.toUpperCase(), overlap: true };
          return [
            // on the globe (with zoom levels: while the globe shows)
            { id: pointOf(p), ...at, object: `${id}_earth`, alt: 0.3, ...reticle, ...select, ...(levels ? { visible: { when: { key: 'view.level', below: 0.5, default: true } } } : {}) },
            // the same place on the regional map and the street map, each while its map shows. On the street map it
            // is a position mark with its zone's radius and no name: the map names the town itself, larger than a
            // reticle's label, and a reticle over streets hides what it marks
            ...(levels ? [{ id: `${id}_region_${p.id}`, ...at, object: `${id}_region`, ...reticle, ...select, visible: { when: { key: 'view.level', above: 0.5, below: 1.5, default: false } } }] : []),
            ...(levels > 1 ? [{ id: `${id}_street_${p.id}`, ...at, object: `${id}_streets`, marker: 'dot', overlap: true, ...select, ...(p.entity.startsWith('zone.') ? { zone_radius: true } : {}), visible: { when: { key: 'view.level', above: 1.5, default: false } } }] : [])
          ];
        })
      } : {}),
      objects: [{
        type: 'sphere', id: `${id}_earth`, radius: R, line_width: 0,
        ...(levels ? { opacity: { map_range: { key: 'view.level', input: [0, 1], output: [1, 0], default: 1 } } } : {}),
        // the real Earth's Sun on a globe that holds still over home
        body: 'earth', turn: false,
        image: 'builtin:earth_blue_marble',
        lighting: 'sun',
        night: { image: 'builtin:earth_night_lights' },
        atmosphere: { color: 'theme:colors.ui.tertiary' },
        // fields first (they cover the planet), overlays over them, clouds on top
        layers: weatherLayers(true)
      },
      ...overEarth,
      // REGION: a map of the selected place where the globe was, with the same weather layers on
      // the same keys. It fades in as the level goes from 0 to 1 (and out again toward 2).
      ...(levels && places.length ? [{
        type: 'map', id: `${id}_region`, latlon: { point_key: 'place.point', point: pointOf(places[0]) }, span: 1500, size: R * 3, endless: true, detail,
        opacity: { map_range: levels > 1 ? { key: 'view.level', input: [1, 2], output: [1, 0], zero: 0, default: 0 } : { key: 'view.level', input: [0, 1], output: [0, 1], default: 0 } },
        ...(layers.length ? { layers: weatherLayers(false) } : {})
      }] : []),
      ...overRegion,
      // LOCAL: a street map of a few kilometres round it. It starts the first time it shows.
      ...(levels > 1 && places.length ? [{
        type: 'map', id: `${id}_streets`, render: 'streets', latlon: { point_key: 'place.point', point: pointOf(places[0]) }, span: 8, size: R * 3, endless: true,
        opacity: { map_range: { key: 'view.level', input: [1, 2], output: [0, 1], default: 0 } }
      }] : [])]
    };

    // ── The zoom buttons under the globe ──
    const levelNames = ['Orbit', 'Region', 'Local'].slice(0, levels + 1);
    const levelRow = levels ? {
      type: 'custom:lcards-layout-card', id: `${id}_levels`, ...place('levels'),
      layout: { 'grid-gap': '6px', 'grid-template-columns': `repeat(${levelNames.length}, minmax(0, 1fr))`, 'grid-template-rows': 'minmax(0, 1fr)' },
      cards: levelNames.map((name, n) => button(`level_${name.toLowerCase()}`, name, n === 0 ? { key: 'view.level', zero: ON, default: OFF } : { key: 'view.level', [String(n)]: ON, default: OFF }, { key: 'view.level', value: n }))
    } : null;

    // ── Header, local readouts, timeline ──
    const header = {
      type: 'custom:lcards-button', id: `${id}_title`, preset: 'bar-label-left', ...place('header'),
      text: { label: { content: 'WEATHER', show: true } }
    };
    // The local panel shows the selected place: its cards take their entity from the key the
    // reticles write (entity_key) and have none of their own, so a place without a weather
    // entity leaves the readouts empty. The first place is the key's declared default.
    // Away from now on the timeline the cards read the forecast for that hour as their entity
    // (`forecast.offset` follows the timeline's key, in whole hours: no glide), so the same
    // templates show it; with no forecast for that time the entity reads as unavailable.
    const forecast = { offset: { map_range: { key: 'time.offset_h', default: 0, smooth: 0 } } };
    // While the key has no value (a console pasted with no declaration, before a reticle is tapped) a card
    // stays on its own entity: the first place's weather, which is also the key's declared default. A place
    // with no weather entity writes NO_WEATHER, which is a value, so its readouts are empty.
    const own = first?.weather ? { entity: first.weather } : {};
    const reading = (/** @type {string} */ name, /** @type {string} */ text, /** @type {string} */ template) => ({
      type: 'custom:lcards-button', id: `${id}_${name}`, console: id, ...own, entity_key: 'place.weather', forecast, preset: 'text-only', min_height: 0,
      text: { label: { content: text, show: true, position: 'top-left' }, value: { content: template, show: true, position: 'bottom-right' } }
    });
    const anyWeather = places.some((p) => p.weather);
    // the panel's two lines: whose weather this is, and what the readouts are (a forecast, or
    // nothing: no weather entity, or no forecast for the timeline's time)
    const title = {
      type: 'custom:lcards-button', id: `${id}_place`, console: id, preset: 'text-only', min_height: 0,
      text: {
        label: { content: 'LOCAL', show: true, position: 'top-left' },
        value: { content: `{console:place.name}`, show: true, position: 'bottom-right' },
        // (no place selected yet on a console with no declaration: the first place's name)
        ...(first ? { first: { content: first.name.toUpperCase(), position: 'bottom-right', show: { when: { key: 'place', state: '', default: true } } } } : {})
      }
    };
    const status = {
      type: 'custom:lcards-button', id: `${id}_place_status`, console: id, ...own, entity_key: 'place.weather', forecast, preset: 'text-only', min_height: 0,
      text: {
        none: { content: 'NO WEATHER FOR THIS PLACE', position: 'center', show: { when: { key: 'place.weather', state: NO_WEATHER, default: !first?.weather } } },
        // (the card's entity is the forecast while the timeline is away from now)
        forecast: { content: "[[[ if (!entity || !config.forecast || !config.forecast.offset) return ''; return entity.attributes.forecast_time ? 'FORECAST' : 'NO FORECAST FOR THIS TIME'; ]]]", position: 'center', show: true }
      }
    };
    // the selected place's temperature: the last day as it was recorded, the next two days as forecast,
    // and a line at the timeline's hour (the cursor follows the timeline's key; it moves alone)
    const chart = {
      type: 'custom:lcards-chart', id: `${id}_forecast`, console: id, height: '100%',
      chart_type: 'line', graph_span: '72h', span: { start: 'hour', offset: '-24h' },
      cursor: { offset: { map_range: { key: 'time.offset_h', default: 0 } } },
      sources: [
        { ...own, entity_key: 'place.weather', attribute: 'temperature', name: 'Recorded' },
        { ...own, entity_key: 'place.weather', forecast: { type: 'hourly' }, attribute: 'temperature', name: 'Forecast' }
      ]
    };
    // The alert panel: the alert that was tapped, from the keys the areas objects write on this
    // display (`alert.*`). Plain lines; where the alert's full text shows is not settled yet.
    const alertLine = (/** @type {string} */ name, /** @type {string} */ text, /** @type {string} */ key) => ({
      type: 'custom:lcards-button', id: `${id}_alert_${name}`, console: id, preset: 'text-only', min_height: 0,
      text: { label: { content: text, show: true, position: 'top-left' }, value: { content: `{console:${key}}`, show: true, position: 'bottom-right' } }
    });
    const alertPanel = feed ? [
      {
        type: 'custom:lcards-button', id: `${id}_alert_title`, console: id, preset: 'text-only', min_height: 0,
        text: {
          label: { content: 'ALERT', show: true, position: 'top-left' },
          value: { content: '{console:alert.title}', show: true, position: 'bottom-right' },
          // (nothing tapped: `alert.id` has no value, so the line shows)
          none: { content: 'TAP AN ALERT AREA', position: 'bottom-right', show: { when: { key: 'alert.id', state: '', default: true } } }
        }
      },
      alertLine('area', 'AREA', 'alert.area'),
      alertLine('until', 'UNTIL', 'alert.until')
    ] : [];
    const alertRows = alertPanel.length ? ' 56px 40px 40px' : '';
    // (the chart takes the room that is left; with no readouts the panel stands under the place's lines and the rest is empty)
    // (an attribute in a template comes formatted, with its unit)
    const local = {
      type: 'custom:lcards-layout-card', id: `${id}_local`, ...place('local'),
      layout: { 'grid-gap': '6px', 'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': !places.length ? `${alertRows.trim() ? `${alertRows.trim()} ` : ''}minmax(0, 1fr)` : anyWeather ? `56px 28px repeat(4, 56px) minmax(0, 1fr)${alertRows}` : `56px 28px${alertRows} minmax(0, 1fr)` },
      cards: !places.length ? alertPanel : [
        title,
        status,
        ...(anyWeather ? [
          reading('temperature', 'TEMPERATURE', '{entity.attributes.temperature}'),
          reading('humidity', 'HUMIDITY', '{entity.attributes.humidity}'),
          reading('pressure', 'PRESSURE', '{entity.attributes.pressure}'),
          reading('wind', 'WIND', '{entity.attributes.wind_speed}'),
          chart
        ] : []),
        ...alertPanel
      ]
    };
    const time = {
      type: 'custom:lcards-layout-card', id: `${id}_time`, ...place('time'),
      layout: { 'grid-gap': '6px', 'grid-template-columns': '96px 96px minmax(0, 1fr)', 'grid-template-rows': 'minmax(0, 1fr)' },
      cards: [
        // NOW is lit while the timeline is away from now
        button('now', 'Now', { key: 'time.offset_h', zero: OFF, non_zero: ON, default: OFF }, { key: 'time.offset_h', value: 0 }),
        button('play', 'Play', { key: 'time.offset_h.playing', active: ON, inactive: OFF, default: OFF }, { key: 'time.offset_h', play: 'toggle', step: 1, interval: PLAY_INTERVAL, min: -back, max: Math.max(ahead, 0), default: 0 }),
        {
          type: 'custom:lcards-slider', id: `${id}_timeline`, console: id, preset: 'timeline', min_height: 0,
          control: { key: 'time.offset_h', min: -back, max: Math.max(ahead, 24), step: 1, default: 0, detent: 0, reset_after: 300 }
        }
      ]
    };

    const cards = [header, layerColumn, globe, ...(levelRow ? [levelRow] : []), local, time];
    const layout = { padding: '8px', 'grid-gap': '8px', ...(levelRow ? withLevels(GRIDS[arrangement], arrangement === 'phone') : GRIDS[arrangement]) };
    return {
      console: id,
      declaration,
      layers,
      places,
      view: { type: 'custom:lcards-layout-view', title: 'Weather', path: id, layout: { height: 'calc(100dvh - var(--header-height, 56px))', ...layout }, cards },
      card: { type: 'custom:lcards-layout-card', id: `${id}_console`, layout: { height: '720px', ...layout }, cards }
    };
  }
};
