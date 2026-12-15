/**
 * The Borg intro's model (cube: model): framing, emergence, the built-in
 * models' presentations against their files, and the default model.
 */
import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { installJsdom } from '../helpers/jsdom-env.js';

// the shared three.js runtime registers anime.js's three adapter, which needs a document
const env = installJsdom();
after(() => env.restore());
const { Box3, Vector3 } = await import('three');
const { fitFrame, emergence, presentationFor } = await import('../../src/core/screen-effects/effects/borg-model-layer.js');
const { DEFAULT_BORG_MODEL } = await import('../../src/core/screen-effects/effects/BorgAssimilationEffect.js');
const { LCARDS_IMAGES_PACK } = await import('../../src/core/packs/lcards-images-pack.js');

/** A GLB's JSON chunk */
function glbJson(file) {
    const buf = readFileSync(file);
    return JSON.parse(buf.toString('utf8', 20, 20 + buf.readUInt32LE(12)));
}

const BORG = ['borg_cube', 'borg_sphere', 'borg_queen'];

describe('fitFrame', () => {
    it('tumble: the largest extent becomes `size` (default 2, the cube edge), centred', () => {
        const box = new Box3(new Vector3(1, 2, 3), new Vector3(5, 4, 4));
        const f = fitFrame(box, {});
        assert.equal(f.scale, 0.5);
        assert.deepEqual([f.x, f.y, f.z], [-1.5, -1.5, -1.75]);
        assert.equal(fitFrame(box, { size: 2.4 }).scale, 0.6);
    });

    it('portrait: the height becomes `size` (default 2.8), moved by offset', () => {
        const box = new Box3(new Vector3(-3, 0, 0), new Vector3(3, 2, 1));
        const f = fitFrame(box, { style: 'portrait', offset: [0.1, -0.2] });
        assert.equal(f.scale, 1.4);
        assert.ok(Math.abs(f.x - 0.1) < 1e-9 && Math.abs(f.y - (-1.4 - 0.2)) < 1e-9);
    });
});

describe('emergence', () => {
    it('follows the worker cube: 0 before cubeAt, 1 three seconds later, smooth in between', () => {
        assert.equal(emergence(900, 1000), 0);
        assert.equal(emergence(4000, 1000), 1);
        assert.equal(emergence(2500, 1000), 0.5);
        assert.ok(emergence(1500, 1000) < 1 / 6);
    });
});

describe('the built-in Borg models', () => {
    it('the default model is a built-in one', () => {
        assert.equal(DEFAULT_BORG_MODEL, 'builtin:borg_cube');
        assert.ok(LCARDS_IMAGES_PACK.model_assets.borg_cube);
    });

    for (const key of BORG) {
        it(`${key}: its presentation names materials the file has, and the file stays small`, () => {
            const asset = LCARDS_IMAGES_PACK.model_assets[key];
            const file = `src/assets/${asset.url.replace(/^\/lcards\//, '')}`;
            assert.ok(statSync(file).size < 5 * 1024 * 1024, `${file} under 5 MB`);
            const json = glbJson(file);
            const materials = new Set(json.materials.map((m) => m.name));
            const pres = asset.presentation ?? {};
            for (const name of pres.frame ?? []) assert.ok(materials.has(name), `frame material ${name} in ${file}`);
            for (const w of pres.wiggle ?? []) {
                for (const name of [w.material].flat()) assert.ok(materials.has(name), `wiggle material ${name} in ${file}`);
                assert.notEqual(w.anchor, w.tip, 'a wiggle needs length');
            }
            // three.js reads these; Draco would be refused
            assert.ok(!(json.extensionsRequired ?? []).includes('KHR_draco_mesh_compression'));
            for (const ext of json.extensionsRequired ?? []) assert.ok(['EXT_texture_webp', 'KHR_mesh_quantization'].includes(ext), `${ext} is read by GLTFLoader`);
        });
    }

    it('presentationFor reads a built-in model presentation from the asset manager, nothing for a file', () => {
        const prev = globalThis.window?.lcards;
        globalThis.window ??= /** @type {any} */ (globalThis);
        window.lcards = { core: { assetManager: { getRegistry: () => ({ getMetadata: (k) => (k === 'borg_queen' ? { presentation: { style: 'portrait' } } : null) }) } } };
        try {
            assert.deepEqual(presentationFor('builtin:borg_queen'), { style: 'portrait' });
            assert.deepEqual(presentationFor('builtin:nope'), {});
            assert.deepEqual(presentationFor('/local/my.glb'), {});
        } finally {
            window.lcards = prev;
        }
    });
});
