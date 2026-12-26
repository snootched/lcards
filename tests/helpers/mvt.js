/**
 * A vector tile (Mapbox Vector Tile) written from plain data, for tests: no map data
 * from anywhere is kept in the repository. The opposite of
 * src/core/astrometrics/map/map-decode.js.
 *
 *   encodeTile({ ocean: { extent: 4096, features: [{ type: 3, properties: {}, rings: [[0, 0, 100, 0, 100, 100]] }] } })
 *
 * `type`: 1 points, 2 lines, 3 polygons (a ring is closed for you). Coordinates are the
 * tile's own, flat: x0, y0, x1, y1, ...
 */
import { PbfWriter } from 'pbf';

const zigzag = (n) => (n << 1) ^ (n >> 31);

function geometry(type, rings) {
    const out = [];
    let cx = 0, cy = 0;
    for (const ring of rings) {
        const n = ring.length / 2;
        out.push((1 & 0x7) | (1 << 3), zigzag(ring[0] - cx), zigzag(ring[1] - cy));
        cx = ring[0]; cy = ring[1];
        if (type === 1) continue;
        if (n > 1) {
            out.push((2 & 0x7) | ((n - 1) << 3));
            for (let i = 1; i < n; i++) { out.push(zigzag(ring[i * 2] - cx), zigzag(ring[i * 2 + 1] - cy)); cx = ring[i * 2]; cy = ring[i * 2 + 1]; }
        }
        if (type === 3) out.push((7 & 0x7) | (1 << 3));
    }
    return out;
}

/**
 * @param {Record<string, { extent?: number, features: { type: 1 | 2 | 3, properties?: Record<string, any>, rings: number[][] }[] }>} layers
 * @returns {Uint8Array}
 */
export function encodeTile(layers) {
    const pbf = new PbfWriter();
    for (const [name, layer] of Object.entries(layers)) {
        pbf.writeMessage(3, (l, w) => {
            const keys = [], values = [], valueIndex = new Map();
            w.writeVarintField(15, 2);
            w.writeStringField(1, name);
            for (const feature of l.features) {
                const tags = [];
                for (const [key, value] of Object.entries(feature.properties ?? {})) {
                    let k = keys.indexOf(key);
                    if (k < 0) { keys.push(key); k = keys.length - 1; }
                    const id = `${typeof value}:${value}`;
                    if (!valueIndex.has(id)) { values.push(value); valueIndex.set(id, values.length - 1); }
                    tags.push(k, valueIndex.get(id));
                }
                w.writeMessage(2, (f, fw) => {
                    fw.writePackedVarint(2, tags);
                    fw.writeVarintField(3, f.type);
                    fw.writePackedVarint(4, geometry(f.type, f.rings));
                }, feature);
            }
            for (const key of keys) w.writeStringField(3, key);
            for (const value of values) {
                w.writeMessage(4, (v, vw) => {
                    if (typeof v === 'string') vw.writeStringField(1, v);
                    else if (typeof v === 'boolean') vw.writeBooleanField(7, v);
                    else if (Number.isInteger(v)) vw.writeSVarintField(6, v);
                    else vw.writeDoubleField(3, v);
                }, value);
            }
            w.writeVarintField(5, l.extent ?? 4096);
        }, layer);
    }
    return pbf.finish();
}
