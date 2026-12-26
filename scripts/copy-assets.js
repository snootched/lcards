#!/usr/bin/env node
/**
 * copy-assets.js — Copy src/assets/* into custom_components/lcards/
 *
 * Mirrors the three asset directories (fonts, msd, sounds) alongside lcards.js
 * so that the /lcards/* static path served by frontend.py can resolve all font,
 * SVG, and sound URLs that are hardcoded in the JS bundle.
 *
 * Run automatically as part of build:integration:
 *   npm run build:integration
 *
 * Can also be run standalone:
 *   node scripts/copy-assets.js
 */

import { cpSync, existsSync, mkdirSync, rmSync, readFileSync, writeFileSync } from 'fs';
import { gzipSync, brotliCompressSync } from 'zlib';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root      = resolve(__dirname, '..');

const SRC  = resolve(root, 'src/assets');
const DEST = resolve(root, 'custom_components/lcards');

const ASSET_DIRS = ['fonts', 'msd', 'sounds', 'images', 'models'];
// Mirrored exactly (emptied first): a font removed from src/assets/fonts must not
// stay servable from an old build (fonts whose licence can't be confirmed, 2026-12).
const MIRROR_DIRS = new Set(['fonts']);

console.log('\n📁 Copying assets → custom_components/lcards/\n');

for (const dir of ASSET_DIRS) {
    const src  = resolve(SRC,  dir);
    const dest = resolve(DEST, dir);

    if (!existsSync(src)) {
        console.warn(`  ⚠️  Source not found, skipping: src/assets/${dir}`);
        continue;
    }

    if (MIRROR_DIRS.has(dir)) rmSync(dest, { recursive: true, force: true });
    mkdirSync(dest, { recursive: true });
    cpSync(src, dest, { recursive: true });

    console.log(`  ✅ src/assets/${dir}/ → custom_components/lcards/${dir}/`);
}

// MapLibre's worker (the street map, `render: streets` on a map object): a file of its own
// beside the chunks, started by address (src/core/astrometrics/map/street/street-map.js).
// Named .js so every server sends it as JavaScript, which a module worker needs.
{
    const worker = resolve(root, 'node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs');
    const dest = resolve(DEST, 'chunks/maplibre-gl-worker.js');
    if (existsSync(worker)) {
        mkdirSync(dirname(dest), { recursive: true });
        // (without the last line, which points at a source map that is not copied)
        writeFileSync(dest, readFileSync(worker, 'utf8').replace(/\n\/\/# sourceMappingURL=.*\s*$/, '\n'));
        for (const [ext, pack] of /** @type {const} */ ([['.br', brotliCompressSync], ['.gz', gzipSync]])) writeFileSync(dest + ext, pack(readFileSync(dest)));
        console.log('  ✅ maplibre-gl worker → custom_components/lcards/chunks/maplibre-gl-worker.js');
    } else {
        console.warn('  ⚠️  maplibre-gl is not installed: the street map will not start');
    }
}

console.log('\n🚀 Assets copied.\n');
