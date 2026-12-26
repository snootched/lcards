/**
 * The overlays chunk: what is drawn over a globe or a map from live sets of things, a
 * `geo_locations` object (a dot for every geo_location entity of a source) and an `areas`
 * object (the outlines of an area feed). Loaded by the scene runtime only when a config
 * has one (`usesOverlays`, names.js), so none of it is in the runtime chunk.
 *
 * @module core/astrometrics/overlays
 */
export { buildGeoLocations } from './geo-locations.js';
export { buildAreas } from './areas.js';
export { createGeoFeed } from './geo-feed.js';
