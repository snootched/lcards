/**
 * The street map chunk: MapLibre and the style it draws (`render: streets` on a map
 * object). Loaded by the map object the first time such a map is shown, so MapLibre
 * (about 380 KB compressed, and a worker file) reaches only a page that looks at a
 * street map.
 *
 * @module core/astrometrics/map/street
 */
export { acquireStreetMap, streetMapHeld, clearStreetMap, STREET_PIXELS, STREET_TILES } from './street-map.js';
export { streetStyle, streetView, streetPlaces, ROAD_CLASSES, PLACE_KINDS, STREET_MAX_ZOOM } from './street-style.js';
