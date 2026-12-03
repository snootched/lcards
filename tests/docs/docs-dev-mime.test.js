/**
 * The docs dev server serves /lcards/ straight from custom_components/lcards/ with its
 * own MIME table (devBundlePlugin in doc/.vitepress/config.mts). A type missing there
 * goes out as application/octet-stream: Chrome then ignores a stylesheet, so every
 * LCARdS font in a live demo fell back to the browser font on `docs:serve` (the built
 * site was fine). Found 2026-12-03 on the Fonts page.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
// What the dev server never serves to a demo: the integration's own Python and
// manifest files, and the precompressed siblings (the middleware sends the plain file).
const NOT_SERVED = new Set(['.py', '.yaml', '.br', '.gz']);

test('the docs dev server has a MIME type for every asset type in the bundle folder', () => {
    const config = readFileSync(join(ROOT, 'doc/.vitepress/config.mts'), 'utf8');
    const table = config.match(/const MIME[^{]*\{([\s\S]*?)\n\}/)?.[1] ?? '';
    const known = new Set([...table.matchAll(/'(\.[a-z0-9]+)':/g)].map((m) => m[1]));
    assert.ok(known.has('.css'), 'MIME table not found or has no .css');
    const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? (e.name === '__pycache__' ? [] : walk(join(d, e.name))) : [join(d, e.name)]);
    const types = new Set(walk(join(ROOT, 'custom_components/lcards')).map((f) => extname(f).toLowerCase()).filter(Boolean));
    const missing = [...types].filter((t) => !NOT_SERVED.has(t) && !known.has(t)).sort();
    assert.deepEqual(missing, [], 'add these to MIME in doc/.vitepress/config.mts');
});
