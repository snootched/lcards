/**
 * @fileoverview A vector tile's bytes (Mapbox Vector Tile) as the plain shape the map's
 * detail rules read (map-features.js): each layer's extent, and each feature's
 * properties and rings as flat coordinate lists. Only the layers the map draws are
 * decoded.
 *
 * The decoder is third-party code: @mapbox/vector-tile and pbf (BSD-3-Clause), with
 * @mapbox/point-geometry (ISC).
 *
 * @module core/astrometrics/map/map-decode
 */
import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';

/** The Shortbread layers the regional map reads */
export const MAP_LAYERS = ['ocean', 'water_polygons', 'boundaries', 'water_lines', 'streets', 'place_labels'];

/**
 * @param {ArrayBuffer | Uint8Array} bytes
 * @param {string[]} [layers] - the layers to decode
 * @returns {Record<string, { extent: number, features: { properties: Record<string, any>, rings: number[][] }[] }>}
 */
export function decodeTile(bytes, layers = MAP_LAYERS) {
    const tile = new VectorTile(new PbfReader(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)));
    /** @type {Record<string, { extent: number, features: { properties: Record<string, any>, rings: number[][] }[] }>} */
    const out = {};
    for (const name of layers) {
        const layer = tile.layers[name];
        if (!layer) continue;
        const features = [];
        for (let i = 0; i < layer.length; i++) {
            const feature = layer.feature(i);
            features.push({
                properties: feature.properties,
                rings: feature.loadGeometry().map((ring) => { const flat = new Array(ring.length * 2); for (let p = 0; p < ring.length; p++) { flat[p * 2] = ring[p].x; flat[p * 2 + 1] = ring[p].y; } return flat; })
            });
        }
        out[name] = { extent: layer.extent, features };
    }
    return out;
}
