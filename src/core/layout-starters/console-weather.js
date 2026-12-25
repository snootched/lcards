/**
 * The weather console: a globe with live weather layers, a column of layer
 * controls, local readouts and a timeline, as one layout of ordinary cards.
 *
 * Everything it emits is plain config the user owns afterwards. Controls and
 * the globe meet through a console (`console: <id>`): a field button writes
 * the key `field`, an overlay button toggles `layer.<id>.on`, a slider writes
 * `layer.<id>.opacity`, the timeline writes `time.offset_h`, and the globe's
 * layers and clock follow those keys. The same defaults go into the console's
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
 * The console's declaration: every key with its type, default and whether it is saved.
 * @param {ReturnType<typeof consoleLayers>} layers
 * @param {string} scope - device, user or shared
 * @returns {{ scope: string, keys: Record<string, { type: string, default: any, saved?: boolean }> }}
 */
export function consoleDeclaration(layers, scope) {
  /** @type {Record<string, { type: string, default: any, saved?: boolean }>} */
  const keys = { field: { type: 'string', default: null } };
  for (const l of layers) {
    if (l.kind === 'overlay') keys[`layer.${l.id}.on`] = { type: 'boolean', default: l.id === 'clouds' };
    keys[`layer.${l.id}.opacity`] = { type: 'number', default: l.opacity };
  }
  // the time offset is never saved: a display left in the past starts at now again
  keys['time.offset_h'] = { type: 'number', default: 0, saved: false };
  return { scope: ['device', 'user', 'shared'].includes(scope) ? scope : 'device', keys };
}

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
  description: 'A whole weather console as one layout of ordinary cards: the Earth with real day and night and the weather layers you choose, a button and an opacity slider for each layer, readouts from a weather entity, and a timeline that moves everything in time. The cards are yours to edit afterwards. Enable the layers in LCARdS Config > Weather sources first.',
  icon: 'mdi:weather-partly-cloudy',
  params: [
    { key: 'console_id', label: 'Console id', type: 'text', default: 'weather', helper: 'The name the controls and the globe share. Lowercase letters, digits, - and _' },
    { key: 'scope', label: 'Where control values are kept', type: 'text', default: 'device', options: [{ value: 'device', label: 'Per device: each display has its own' }, { value: 'user', label: 'Per user: they follow you' }, { value: 'shared', label: 'Shared: every display shows the same' }] },
    { key: 'longitude', label: 'Longitude to face', type: 'number', default: 0, helper: 'Your home\'s longitude, degrees east (west is negative): the middle of the globe\'s view' },
    { key: 'latitude', label: 'Latitude to look from', type: 'number', default: 25, helper: 'Degrees north of the equator the view looks down from' },
    { key: 'home', label: 'Home entity', type: 'entity', default: 'zone.home', helper: 'An entity with a latitude and longitude: a reticle stands there. Leave empty for none' },
    { key: 'weather', label: 'Weather entity', type: 'entity', domain: 'weather', default: '', helper: 'A weather entity for the local readouts. Leave empty for none' },
    { key: 'layers', label: 'Weather layers', type: 'layers', default: 'clouds, precipitation, radar_north_america, air_temperature', helper: 'The layers the console gets a row and a globe layer for. Only layers that are enabled show a picture' },
    { key: 'arrangement', label: 'Arrangement', type: 'text', default: 'tablet', options: [{ value: 'tablet', label: 'Tablet: controls left, readouts right' }, { value: 'desktop', label: 'Desktop: wider side columns' }, { value: 'phone', label: 'Phone: one column' }] }
  ],
  /**
   * Answers the installation gives: the home's longitude, the first weather entity, the enabled layers.
   * @param {{ hass?: any, catalogue?: any }} context
   * @returns {Record<string, any>}
   */
  defaults({ hass, catalogue } = {}) {
    /** @type {Record<string, any>} */
    const out = {};
    const lon = Number(hass?.config?.longitude);
    if (Number.isFinite(lon) && lon !== 0) out.longitude = Math.round(lon * 10) / 10;
    const weather = Object.keys(hass?.states ?? {}).find((id) => id.startsWith('weather.'));
    if (weather) out.weather = weather;
    if (catalogue?.layers) out.layers = Object.entries(catalogue.layers).filter(([, l]) => /** @type {any} */ (l).enabled).map(([id]) => id);
    return out;
  },
  /**
   * @param {Record<string, any>} params
   * @param {{ catalogue?: any }} [context] - the weather catalogue, for each layer's kind, name, opacity and reach
   * @returns {{ view: Record<string, any>, card: Record<string, any>, console: string, declaration: ReturnType<typeof consoleDeclaration>, layers: ReturnType<typeof consoleLayers> }}
   */
  build(params, context = {}) {
    const id = /^[a-z0-9_-]{1,32}$/.test(String(params.console_id ?? '')) ? String(params.console_id) : 'weather';
    const layers = consoleLayers(params.layers, context.catalogue ?? null);
    const declaration = consoleDeclaration(layers, String(params.scope ?? 'device'));
    const arrangement = /** @type {keyof typeof GRIDS} */ (Object.prototype.hasOwnProperty.call(GRIDS, params.arrangement) ? params.arrangement : 'tablet');
    const lon = Math.min(180, Math.max(-180, Number(params.longitude) || 0));
    const lat = Math.min(80, Math.max(-80, Number.isFinite(Number(params.latitude)) ? Number(params.latitude) : 25));
    const home = typeof params.home === 'string' ? params.home.trim() : '';
    const weather = typeof params.weather === 'string' ? params.weather.trim() : '';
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
    const layerColumn = {
      type: 'custom:lcards-layout-card', id: `${id}_layers`, ...place('layers'),
      layout: {
        'grid-gap': '6px',
        'grid-template-columns': 'minmax(0, 1fr)',
        'grid-template-rows': `${[...rows, ...none].map((_, i) => (i < rows.length && i % 2 ? '18px' : '36px')).join(' ')} minmax(0, 1fr)`
      },
      cards: [...rows, ...none]
    };

    // ── The globe ──
    const globe = {
      type: 'custom:lcards-astrometrics-card', id: `${id}_globe`, console: id, height: '100%', ...place('globe'),
      // (the date glides to each new offset in the time a play step takes: an even sweep, not hourly frames)
      clock: { date: 'now', rate: 'live', offset: { map_range: { key: 'time.offset_h', default: 0, smooth: PLAY_INTERVAL } } },
      camera: {
        view: 'orbit',
        // the D-pad stays; the timeline below is the time control
        buttons: { time: false },
        views: {
          orbit: { target: [0, 0, 0], yaw: lon, tilt: lat, distance: Math.round(R * 3.1) },
          close: { target: [0, 0, 0], yaw: lon, tilt: lat, distance: Math.round(R * 1.9) }
        }
      },
      backdrop: { stars: { count: 1000 } },
      ...(home ? { points: [{ id: `${id}_home`, entity: home, latlon: { entity: home }, object: `${id}_earth`, alt: 0.3, marker: 'reticle', label: 'HOME', overlap: true }] } : {}),
      objects: [{
        type: 'sphere', id: `${id}_earth`, radius: R, line_width: 0,
        // the real Earth's Sun on a globe that holds still over home
        body: 'earth', turn: false,
        image: 'builtin:earth_blue_marble',
        lighting: 'sun',
        night: { image: 'builtin:earth_night_lights' },
        atmosphere: { color: 'theme:colors.ui.tertiary' },
        // fields first (they cover the planet), overlays over them, clouds on top
        layers: [...fields, ...layers.filter((l) => l.kind === 'overlay' && l.id !== 'clouds'), ...layers.filter((l) => l.id === 'clouds')].map((l) => ({
          id: l.id,
          layer: l.id,
          ...(l.id === 'clouds' ? { blend: 'screen', lit: true } : {}),
          opacity: { map_range: { key: `layer.${l.id}.opacity`, default: l.opacity } },
          visible: l.kind === 'field'
            ? { when: { key: 'field', state: l.id } }
            : { when: { key: `layer.${l.id}.on`, state: true, default: l.id === 'clouds' } }
        }))
      }]
    };

    // ── Header, local readouts, timeline ──
    const header = {
      type: 'custom:lcards-button', id: `${id}_title`, preset: 'bar-label-left', ...place('header'),
      text: { label: { content: 'WEATHER', show: true } }
    };
    const reading = (/** @type {string} */ name, /** @type {string} */ text, /** @type {string} */ template) => ({
      type: 'custom:lcards-button', id: `${id}_${name}`, entity: weather, preset: 'text-only', min_height: 0,
      text: { label: { content: text, show: true, position: 'top-left' }, value: { content: template, show: true, position: 'bottom-right' } }
    });
    // (an attribute in a template comes formatted, with its unit)
    const local = {
      type: 'custom:lcards-layout-card', id: `${id}_local`, ...place('local'),
      layout: { 'grid-gap': '6px', 'grid-template-columns': 'minmax(0, 1fr)', 'grid-template-rows': weather ? 'repeat(4, 56px) minmax(0, 1fr)' : 'minmax(0, 1fr)' },
      cards: weather ? [
        reading('temperature', 'TEMPERATURE', '{entity.attributes.temperature}'),
        reading('humidity', 'HUMIDITY', '{entity.attributes.humidity}'),
        reading('pressure', 'PRESSURE', '{entity.attributes.pressure}'),
        reading('wind', 'WIND', '{entity.attributes.wind_speed}')
      ] : []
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

    const cards = [header, layerColumn, globe, local, time];
    const layout = { padding: '8px', 'grid-gap': '8px', ...GRIDS[arrangement] };
    return {
      console: id,
      declaration,
      layers,
      view: { type: 'custom:lcards-layout-view', title: 'Weather', path: id, layout: { height: 'calc(100dvh - var(--header-height, 56px))', ...layout }, cards },
      card: { type: 'custom:lcards-layout-card', id: `${id}_console`, layout: { height: '720px', ...layout }, cards }
    };
  }
};
