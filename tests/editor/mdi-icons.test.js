/**
 * Every mdi:* icon named in the source exists in the Material Design Icons set.
 * A missing one draws nothing (no error), as the chart studio's candlestick tile
 * did (mdi:chart-candlestick, 2026-12-05).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as mdi from '@mdi/js';
import { mdiExportName } from '../helpers/card-env.js';

const files = (dir) => readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(js|ts)$/.test(f) ? [p] : [];
});

test('every mdi: icon in src/ exists', () => {
    const missing = [];
    for (const file of files('src')) {
        const text = readFileSync(file, 'utf8');
        // a whole icon name in quotes or an attribute (not a prefix built up in code)
        for (const m of text.matchAll(/["'`=]mdi:([a-z0-9]+(?:-[a-z0-9]+)*)(?=["'`\s>])/g)) {
            const icon = `mdi:${m[1]}`;
            if (icon === 'mdi:icon') continue; // the placeholder in docs comments ('mdi:icon', 'si:icon')
            if (!(mdiExportName(icon) in mdi)) missing.push(`${file}: ${icon}`);
        }
    }
    assert.deepEqual([...new Set(missing)], []);
});
