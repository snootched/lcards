#!/usr/bin/env node
/**
 * Convert downloaded Sketchfab GLBs (their 1K texture download) into the
 * built-in models under src/assets/models/sketchfab/, smaller for the web:
 *
 *   - textures re-encoded as WebP (EXT_texture_webp, required: three.js's
 *     GLTFLoader reads it); colour and emissive maps lossy, normal maps at a
 *     higher quality
 *   - normals and tangents as normalized bytes (KHR_mesh_quantization,
 *     required); the tangents stay: without them three.js derives its own and
 *     this cube's relief came out flatter
 *   - 32-bit indices as 16-bit where a primitive has fewer than 65536 vertices
 *
 * The meshes, materials, node tree and the file's credit (asset.extras: author,
 * licence, source) are kept as they are. Needs ImageMagick (`magick`) with WebP.
 *
 * A model listed with `reduce` is far too dense for a tablet (a generated mesh
 * of several hundred thousand triangles): its parts are joined into one mesh
 * and reduced to that many triangles first (meshoptimizer's simplifier, the
 * copy three.js ships), keeping the texture coordinates its maps use.
 *
 *   node scripts/convert-sketchfab-models.mjs <download folder>
 *
 * Downloads that are not in the folder are skipped, so one model can be
 * converted without the others.
 *
 * The register (scripts/data/third-party-material.json) records each model's
 * author, licence and these changes.
 *
 * @third-party-ok: converts third-party files; the files themselves are registered
 */
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'src/assets/models/sketchfab');

/**
 * Download file name -> built-in file name, or `{ out, reduce }` to reduce the
 * mesh to about `reduce` triangles first.
 * @type {Record<string, string | { out: string, reduce: number }>}
 */
export const MODELS = {
    'star_trek_tng_borg_cube-1k.glb': 'borg-cube.glb',
    'borg_sphere_variant_1-1k.glb': 'borg-sphere.glb',
    'borg_queen-1k.glb': 'borg-queen.glb',
    'locutus_of_borg.glb': { out: 'borg-locutus.glb', reduce: 70000 },
};

const GL = { BYTE: 5120, UNSIGNED_SHORT: 5123, UNSIGNED_INT: 5125, FLOAT: 5126, ARRAY_BUFFER: 34962, ELEMENT_ARRAY_BUFFER: 34963 };

/** @param {Buffer} buf */
function readGlb(buf) {
    if (buf.toString('latin1', 0, 4) !== 'glTF') throw new Error('not a GLB');
    const jsonLen = buf.readUInt32LE(12);
    const json = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen));
    const binLen = buf.readUInt32LE(20 + jsonLen);
    const bin = buf.subarray(28 + jsonLen, 28 + jsonLen + binLen);
    return { json, bin };
}

/** @param {any} json @param {Buffer} bin */
function writeGlb(json, bin) {
    const pad = (b, fill) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4, fill)]);
    const jsonBuf = pad(Buffer.from(JSON.stringify(json)), 0x20);
    const binBuf = pad(bin, 0);
    const head = Buffer.alloc(12);
    head.write('glTF', 0, 'latin1');
    head.writeUInt32LE(2, 4);
    head.writeUInt32LE(12 + 8 + jsonBuf.length + 8 + binBuf.length, 8);
    const chunk = (len, type) => { const c = Buffer.alloc(8); c.writeUInt32LE(len, 0); c.write(type, 4, 'latin1'); return c; };
    return Buffer.concat([head, chunk(jsonBuf.length, 'JSON'), jsonBuf, chunk(binBuf.length, 'BIN\0'), binBuf]);
}

/**
 * Join a single-material model's parts into one mesh and reduce it. The node
 * tree goes (Sketchfab's two root turns cancel out), the textures and the
 * file's credit stay; each map keeps its own texture coordinates, renumbered
 * 0 (colour), 1 (normal) and 2 (metal and roughness).
 * @param {Buffer} input - the downloaded GLB
 * @param {number} triangles - how many to keep, about
 * @returns {Promise<Buffer>}
 */
export async function reduce(input, triangles) {
    const { MeshoptSimplifier } = await import('three/examples/jsm/libs/meshopt_simplifier.module.js');
    await MeshoptSimplifier.ready;
    const { json, bin } = readGlb(input);
    if (json.materials.length !== 1) throw new Error('reduce: one material expected');
    const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
    const dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
    const read = (/** @type {number} */ i) => {
        const a = json.accessors[i], v = json.bufferViews[a.bufferView];
        const n = SIZE[a.type];
        const Type = { [GL.FLOAT]: Float32Array, [GL.UNSIGNED_INT]: Uint32Array, [GL.UNSIGNED_SHORT]: Uint16Array }[a.componentType];
        if (!Type) throw new Error(`componentType ${a.componentType} not handled`);
        const get = a.componentType === GL.FLOAT ? (o) => dv.getFloat32(o, true) : a.componentType === GL.UNSIGNED_INT ? (o) => dv.getUint32(o, true) : (o) => dv.getUint16(o, true);
        const step = v.byteStride ?? n * Type.BYTES_PER_ELEMENT;
        const base = (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
        const out = new Type(a.count * n);
        for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = get(base + k * step + c * Type.BYTES_PER_ELEMENT);
        return out;
    };
    const mat = json.materials[0];
    const pbr = mat.pbrMetallicRoughness ?? {};
    const sets = [pbr.baseColorTexture?.texCoord ?? 0, mat.normalTexture?.texCoord ?? 0, pbr.metallicRoughnessTexture?.texCoord ?? 0];
    const names = ['POSITION', 'NORMAL', 'TANGENT', ...sets.map((n) => `TEXCOORD_${n}`)];
    /** @type {Float32Array[][]} */
    const parts = names.map(() => []);
    /** @type {Uint32Array[]} */
    const indexParts = [];
    let base = 0;
    for (const m of json.meshes) for (const p of m.primitives) {
        names.forEach((name, i) => parts[i].push(/** @type {Float32Array} */ (read(p.attributes[name]))));
        indexParts.push(Uint32Array.from(read(p.indices), (v) => v + base));
        base += json.accessors[p.attributes.POSITION].count;
    }
    const cat = (arrs, Type) => { const o = new Type(arrs.reduce((n, a) => n + a.length, 0)); let at = 0; for (const a of arrs) { o.set(a, at); at += a.length; } return o; };
    const data = parts.map((a) => cat(a, Float32Array));
    const [simple] = MeshoptSimplifier.simplify(cat(indexParts, Uint32Array), data[0], 3, triangles * 3, 0.02, []);
    // Only the vertices still used, in the order the triangles meet them
    const remap = new Int32Array(base).fill(-1);
    let count = 0;
    for (const v of simple) if (remap[v] < 0) remap[v] = count++;
    const widths = [3, 3, 4, 2, 2, 2];
    const kept = data.map((d, i) => {
        const w = widths[i], o = new Float32Array(count * w);
        for (let v = 0; v < base; v++) if (remap[v] >= 0) o.set(d.subarray(v * w, v * w + w), remap[v] * w);
        return o;
    });
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let k = 0; k < kept[0].length; k++) { min[k % 3] = Math.min(min[k % 3], kept[0][k]); max[k % 3] = Math.max(max[k % 3], kept[0][k]); }

    /** @type {Buffer[]} */
    const chunks = [];
    const views = [];
    let length = 0;
    const add = (u8, target) => {
        const pad = (4 - (length % 4)) % 4;
        if (pad) { chunks.push(Buffer.alloc(pad)); length += pad; }
        views.push({ buffer: 0, byteOffset: length, byteLength: u8.byteLength, ...(target ? { target } : {}) });
        chunks.push(Buffer.from(u8.buffer, u8.byteOffset, u8.byteLength));
        length += u8.byteLength;
        return views.length - 1;
    };
    const accessors = kept.map((d, i) => ({ bufferView: add(d, GL.ARRAY_BUFFER), componentType: GL.FLOAT, count, type: ['VEC3', 'VEC3', 'VEC4', 'VEC2', 'VEC2', 'VEC2'][i], ...(i === 0 ? { min, max } : {}) }));
    accessors.push({ bufferView: add(Uint32Array.from(simple, (v) => remap[v]), GL.ELEMENT_ARRAY_BUFFER), componentType: GL.UNSIGNED_INT, count: simple.length, type: 'SCALAR' });
    const images = json.images.map((im) => { const v = json.bufferViews[im.bufferView]; return { mimeType: im.mimeType, bufferView: add(bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)) }; });
    const tex = (t, texCoord) => (t ? { ...t, texCoord } : undefined);
    const name = String(json.asset?.extras?.title ?? 'model');
    return writeGlb({
        asset: json.asset, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name, mesh: 0 }],
        meshes: [{ name, primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TANGENT: 2, TEXCOORD_0: 3, TEXCOORD_1: 4, TEXCOORD_2: 5 }, indices: 6, material: 0 }] }],
        materials: [{ ...mat, pbrMetallicRoughness: { ...pbr, baseColorTexture: tex(pbr.baseColorTexture, 0), metallicRoughnessTexture: tex(pbr.metallicRoughnessTexture, 2) }, normalTexture: tex(mat.normalTexture, 1) }],
        textures: json.textures, samplers: json.samplers, images, accessors, bufferViews: views, buffers: [{ byteLength: length + ((4 - (length % 4)) % 4) }],
    }, Buffer.concat(chunks));
}

/** Which texture indices are normal maps */
function normalTextures(json) {
    const set = new Set();
    for (const m of json.materials ?? []) if (m.normalTexture) set.add(m.normalTexture.index);
    return set;
}

/**
 * @param {Buffer} input - the downloaded GLB
 * @param {string} work - a scratch folder for ImageMagick
 * @returns {Buffer}
 */
export function convert(input, work) {
    const { json, bin } = readGlb(input);
    const views = json.bufferViews;
    const accessors = json.accessors;
    /** Accessor data as a typed copy */
    const read = (ai) => {
        const a = accessors[ai];
        const v = views[a.bufferView];
        const comps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
        const Type = { [GL.FLOAT]: Float32Array, [GL.UNSIGNED_INT]: Uint32Array, [GL.UNSIGNED_SHORT]: Uint16Array }[a.componentType];
        if (!Type) throw new Error(`componentType ${a.componentType} not handled`);
        const stride = v.byteStride ?? comps * Type.BYTES_PER_ELEMENT;
        const out = new Type(a.count * comps);
        const base = (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
        for (let i = 0; i < a.count; i++) {
            const row = new Type(bin.buffer.slice(bin.byteOffset + base + i * stride, bin.byteOffset + base + i * stride + comps * Type.BYTES_PER_ELEMENT));
            out.set(row, i * comps);
        }
        return out;
    };

    // New buffer: every accessor and image gets its own tightly packed view
    /** @type {Buffer[]} */
    const parts = [];
    let length = 0;
    const newViews = [];
    const addView = (data, target) => {
        const b = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
        const pad = (4 - (length % 4)) % 4;
        if (pad) { parts.push(Buffer.alloc(pad)); length += pad; }
        newViews.push({ buffer: 0, byteOffset: length, byteLength: b.length, ...(target ? { target } : {}) });
        parts.push(b);
        length += b.length;
        return newViews.length - 1;
    };

    const newAccessors = [];
    /** old accessor index -> new, per role, so shared accessors are written once */
    const done = new Map();
    const copyAccessor = (ai, role, vertexCount) => {
        const key = `${ai}:${role}`;
        if (done.has(key)) return done.get(key);
        const a = accessors[ai];
        const data = read(ai);
        let acc = { ...a };
        delete acc.byteOffset;
        if (role === 'NORMAL' || role === 'TANGENT') {
            // normalized bytes, 4 per vertex (a normal's 4th is padding, a tangent's its handedness)
            const n = role === 'NORMAL' ? 3 : 4;
            const q = new Int8Array(a.count * 4);
            for (let i = 0; i < a.count; i++) {
                for (let c = 0; c < n; c++) q[i * 4 + c] = Math.round(Math.max(-1, Math.min(1, data[i * n + c])) * 127);
            }
            const view = addView(q, GL.ARRAY_BUFFER);
            newViews[view].byteStride = 4;
            acc = { bufferView: view, componentType: GL.BYTE, normalized: true, count: a.count, type: role === 'NORMAL' ? 'VEC3' : 'VEC4' };
        } else if (role === 'INDICES' && vertexCount < 65536 && a.componentType === GL.UNSIGNED_INT) {
            acc = { ...acc, bufferView: addView(Uint16Array.from(data), GL.ELEMENT_ARRAY_BUFFER), componentType: GL.UNSIGNED_SHORT };
        } else {
            acc.bufferView = addView(data, role === 'INDICES' ? GL.ELEMENT_ARRAY_BUFFER : GL.ARRAY_BUFFER);
        }
        newAccessors.push(acc);
        done.set(key, newAccessors.length - 1);
        return newAccessors.length - 1;
    };

    for (const mesh of json.meshes) {
        for (const p of mesh.primitives) {
            const vertexCount = accessors[p.attributes.POSITION].count;
            for (const [name, ai] of Object.entries(p.attributes)) p.attributes[name] = copyAccessor(ai, name === 'NORMAL' || name === 'TANGENT' ? name : 'ATTR', vertexCount);
            if (p.indices !== undefined) p.indices = copyAccessor(p.indices, 'INDICES', vertexCount);
        }
    }

    // Textures to WebP
    const normals = new Set([...normalTextures(json)].map((t) => json.textures[t].source));
    json.images.forEach((img, i) => {
        const v = views[img.bufferView];
        const src = join(work, `in-${i}.png`);
        const dst = join(work, `out-${i}.webp`);
        writeFileSync(src, bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength));
        execFileSync('magick', [src, '-quality', normals.has(i) ? '92' : '82', '-define', 'webp:method=6', dst]);
        img.bufferView = addView(readFileSync(dst));
        img.mimeType = 'image/webp';
    });
    for (const t of json.textures) {
        t.extensions = { ...(t.extensions ?? {}), EXT_texture_webp: { source: t.source } };
        delete t.source;
    }

    json.bufferViews = newViews;
    json.accessors = newAccessors;
    json.buffers = [{ byteLength: length }];
    const added = ['EXT_texture_webp', 'KHR_mesh_quantization'];
    json.extensionsUsed = [...new Set([...(json.extensionsUsed ?? []), ...added])];
    json.extensionsRequired = [...new Set([...(json.extensionsRequired ?? []), ...added])];
    json.asset.generator = `${json.asset.generator ?? ''} + LCARdS scripts/convert-sketchfab-models.mjs`.trim();
    return writeGlb(json, Buffer.concat(parts));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const from = process.argv[2];
    if (!from) {
        console.error('usage: node scripts/convert-sketchfab-models.mjs <download folder>');
        process.exit(1);
    }
    mkdirSync(OUT, { recursive: true });
    for (const [name, entry] of Object.entries(MODELS)) {
        const { out, reduce: triangles } = typeof entry === 'string' ? { out: entry, reduce: 0 } : entry;
        if (!existsSync(join(from, name))) { console.log(`${name}: not in ${from}, skipped`); continue; }
        const work = mkdtempSync(join(tmpdir(), 'lcards-glb-'));
        try {
            const input = readFileSync(join(from, name));
            const result = convert(triangles ? await reduce(input, triangles) : input, work);
            writeFileSync(join(OUT, out), result);
            console.log(`${name} -> src/assets/models/sketchfab/${out}: ${(input.length / 1048576).toFixed(1)} MB -> ${(result.length / 1048576).toFixed(2)} MB`);
        } finally {
            rmSync(work, { recursive: true, force: true });
        }
    }
}
