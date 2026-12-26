/**
 * A made-up vector map tile for the browser test harness (tests/browser/serve.mjs answers
 * /api/map_tiles/vector/... with it): the same small country in every tile, so a map of
 * any centre has something of each kind to draw. No real map data. Node only (it writes
 * the tile with pbf).
 *
 * In each tile (4096 across): sea over the west third with an island in it, a lake with
 * an island, a pond too small for the medium detail, a country border and a state border,
 * a river and a stream, a motorway, a trunk road and a street, and four places.
 */
import { encodeTile } from './mvt.js';

const square = (x, y, s) => [x, y, x + s, y, x + s, y + s, x, y + s];
const hole = (x, y, s) => [x, y, x, y + s, x + s, y + s, x + s, y];

/**
 * @param {number} z @param {number} x @param {number} y
 * @returns {Uint8Array}
 */
export function sampleMapTile(z, x, y) {
    const tag = `${z}-${x}-${y}`;
    return encodeTile({
        ocean: { features: [{ type: 3, properties: {}, rings: [[0, 0, 1300, 0, 1500, 2000, 1300, 4096, 0, 4096], hole(400, 1800, 300)] }] },
        water_polygons: { extent: 2048, features: [
            { type: 3, properties: {}, rings: [square(1100, 300, 500), hole(1250, 450, 150)] },
            { type: 3, properties: {}, rings: [square(1700, 1700, 12)] }
        ] },
        boundaries: { features: [
            { type: 2, properties: { admin_level: 2 }, rings: [[1500, 0, 2600, 2000, 2400, 4096]] },
            { type: 2, properties: { admin_level: 2, maritime: true }, rings: [[0, 2000, 1300, 2000]] },
            { type: 2, properties: { admin_level: 4 }, rings: [[2500, 2000, 4096, 2200]] }
        ] },
        water_lines: { features: [
            { type: 2, properties: { kind: 'river' }, rings: [[3000, 0, 3100, 1200, 2700, 2400, 3000, 4096]] },
            { type: 2, properties: { kind: 'stream' }, rings: [[3500, 0, 3600, 4096]] }
        ] },
        streets: { extent: 2048, features: [
            { type: 2, properties: { kind: 'motorway' }, rings: [[700, 0, 900, 1000, 800, 2048]] },
            { type: 2, properties: { kind: 'trunk' }, rings: [[0, 1500, 2048, 1600]] },
            { type: 2, properties: { kind: 'residential' }, rings: [[1000, 1000, 1010, 1010]] }
        ] },
        place_labels: { features: [
            { type: 1, properties: { name: `Capital ${tag}`, kind: 'capital', population: 3_000_000 }, rings: [[2000, 1000]] },
            { type: 1, properties: { name: `City ${tag}`, kind: 'city', population: 400_000 }, rings: [[3300, 3000]] },
            { type: 1, properties: { name: `Town ${tag}`, kind: 'town', population: 20_000 }, rings: [[3000, 500]] },
            // (a name every tile has: the map shows it once)
            { type: 1, properties: { name: 'Everywhere', kind: 'city', population: 900_000 }, rings: [[2800, 3500]] }
        ] }
    });
}
