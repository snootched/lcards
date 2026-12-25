/**
 * Live Earth: the Earth as it is right now. Day and night from the Sun's real
 * direction, city lights on the dark side, an atmosphere, live weather layers
 * from the LCARdS catalogue and a reticle on your home. The globe holds still
 * over the longitude you give (turn: false), so day and night sweep across it.
 *
 * Layer values are plain: it needs no buttons or sliders round it. A weather
 * layer shows once an administrator has enabled it in LCARdS Config > Weather
 * sources; until then its tag reads NOT ENABLED and the lit Earth still draws.
 */

/** The Earth's radius in scene units */
const R = 20;

/** Layer ids as typed: a comma list, any case, hyphens or underscores @param {any} text @returns {string[]} */
const layerList = (text) => [...new Set(String(text ?? '').split(/[,\s]+/).map((s) => s.trim().toLowerCase().replace(/-/g, '_')).filter((s) => /^[a-z0-9]+(_[a-z0-9]+)*$/.test(s)))];

export default /** @type {import('./index.js').Starter} */ ({
  id: 'live_earth',
  kind: 'scene',
  title: 'Live Earth: weather, day and night',
  summary: 'The Earth right now: real day and night, city lights, live clouds and your home',
  description: 'The Earth as it is right now: the line between day and night where it really is, city lights on the dark side, an atmosphere, and live weather layers from the LCARdS catalogue (clouds by default). The globe holds still over your part of the world, so the day sweeps across it. Enable the layers in LCARdS Config > Weather sources first: a layer that is not enabled says so on its tag, and the lit Earth still draws.',
  icon: 'mdi:earth',
  // (the picture: dusk crossing Africa and Europe at the June solstice)
  picture: { clock: { date: '2026-06-21T18:30:00Z', rate: 0 }, camera: { target: [0, 0, 0], yaw: 8, tilt: 25, distance: 62 } },
  params: [
    { key: 'longitude', label: 'Longitude to face', type: 'number', default: 0, helper: 'The longitude in the middle of the view, degrees east (west is negative): your home\'s, or anywhere' },
    { key: 'latitude', label: 'Latitude to look from', type: 'number', default: 25, helper: 'How far north of the equator the view looks down from, degrees (south is negative)' },
    { key: 'home', label: 'Home entity', type: 'text', default: 'zone.home', helper: 'An entity with a latitude and longitude: a reticle stands there. Leave empty for none' },
    { key: 'layers', label: 'Weather layers', type: 'text', default: 'clouds', helper: 'Catalogue layer ids, separated by commas, the lowest first: clouds, precipitation, radar_north_america, air_temperature. Leave empty for none' },
    { key: 'satellites', label: 'Satellites', type: 'text', default: 'no', options: [{ value: 'no', label: 'None' }, { value: 'yes', label: 'The ISS, Tiangong and Hubble where they are now' }] }
  ],
  build: (params) => {
    const lon = Math.min(180, Math.max(-180, Number(params.longitude) || 0));
    const lat = Math.min(80, Math.max(-80, Number.isFinite(Number(params.latitude)) ? Number(params.latitude) : 25));
    const home = typeof params.home === 'string' ? params.home.trim() : '';
    const layers = layerList(params.layers);
    const satellites = params.satellites === 'yes';
    const sat = (/** @type {string} */ id, /** @type {string} */ label) => ({ id, satellite: id, object: 'earth', heights: 'diagram', marker: 'dot', label, style: 'tiny', color: 'var(--lcars-orange)' });
    return {
      clock: { date: 'now', rate: 'live' },
      // (a view's yaw is the longitude it faces, and its tilt the latitude it looks down from)
      views: {
        earth: { target: [0, 0, 0], yaw: lon, tilt: lat, distance: Math.round(R * (satellites ? 3.9 : 3.1)) },
        close: { target: [0, 0, 0], yaw: lon, tilt: lat, distance: Math.round(R * 1.9) }
      },
      camera: { view: 'earth' },
      backdrop: { stars: { count: 1200 } },
      points: [
        ...(home ? [{ id: 'home', entity: home, latlon: { entity: home }, object: 'earth', alt: 0.3, marker: 'reticle', label: 'HOME', overlap: true }] : []),
        ...(satellites ? [sat('iss', 'ISS'), sat('tiangong', 'TIANGONG'), sat('hubble', 'HUBBLE')] : [])
      ],
      objects: [
        {
          type: 'sphere', id: 'earth', radius: R, line_width: 0,
          // the real Earth's Sun, on a globe that holds still
          body: 'earth', turn: false,
          image: 'builtin:earth_blue_marble',
          lighting: 'sun',
          night: { image: 'builtin:earth_night_lights' },
          atmosphere: { color: 'var(--lcars-blue)' },
          // clouds darken with the planet and lighten what is under them; data layers stay bright and readable
          ...(layers.length ? { layers: layers.map((id) => (id === 'clouds' ? { layer: id, blend: 'screen', lit: true } : { layer: id })) } : {})
        },
        ...(satellites ? [{ type: 'ring', id: 'iss_orbit', satellite: 'iss', width: 1.5, color: 'var(--lcars-orange)' }] : [])
      ]
    };
  }
});
