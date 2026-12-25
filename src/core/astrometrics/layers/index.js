/**
 * The layers chunk: pictures wrapped round a sphere over its map (`layers` on a
 * sphere), and the planet look (day and night shading, a night map, the
 * atmosphere rim). Loaded by the scene runtime only when a config has one
 * (`usesLayers`, names.js), as the effects and model chunks are, so nothing
 * here reaches the runtime or the main chunk.
 *
 * @module core/astrometrics/layers
 */
export { sphereLayers, layerBudget } from './sphere-layers.js';
export { atmosphereShell } from './atmosphere.js';
