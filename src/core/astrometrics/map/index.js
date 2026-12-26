/**
 * The map chunk: the regional map object, its tile decoder and the adapter for Home
 * Assistant's map tiles. Loaded by the scene runtime only when a config has a `map`
 * object (`usesMap`, names.js), so none of it is in the runtime chunk.
 *
 * @module core/astrometrics/map
 */
export { buildMap, clearMapTiles } from './map-object.js';
export { createMapTiles, MAP_CREDIT, MAP_CREDIT_URL, MAP_TAG } from './map-tiles.js';
