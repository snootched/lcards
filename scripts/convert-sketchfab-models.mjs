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
 *   node scripts/convert-sketchfab-models.mjs <download folder>
 *
 * The register (scripts/data/third-party-material.json) records each model's
 * author, licence and these changes.
 *
 * @third-party-ok: converts third-party files; the files themselves are registered
 */
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'src/assets/models/sketchfab');

/** Download file name -> built-in file name */
export const MODELS = {
    'star_trek_tng_borg_cube-1k.glb': 'borg-cube.glb',
    'borg_sphere_variant_1-1k.glb': 'borg-sphere.glb',
    'borg_queen-1k.glb': 'borg-queen.glb',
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
    for (const [name, out] of Object.entries(MODELS)) {
        const work = mkdtempSync(join(tmpdir(), 'lcards-glb-'));
        try {
            const input = readFileSync(join(from, name));
            const result = convert(input, work);
            writeFileSync(join(OUT, out), result);
            console.log(`${name} -> src/assets/models/sketchfab/${out}: ${(input.length / 1048576).toFixed(1)} MB -> ${(result.length / 1048576).toFixed(2)} MB`);
        } finally {
            rmSync(work, { recursive: true, force: true });
        }
    }
}
