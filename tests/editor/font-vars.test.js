/**
 * Editor, studio, panel and view chrome sets text in Home Assistant's font vars
 * (--ha-font-size-*, --ha-font-weight-*), so it follows Home Assistant's font scale
 * and the HA-LCARS text size helper (studio font audit, 2026-12-13; the Chart Studio
 * was the baseline). Raw pixel sizes stay only for icon glyphs (24px and up, or an
 * icon in a box of its own size) and in the diagrams, which are drawings with fixed
 * geometry. Relative em/rem sizes are fine.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const files = [...new Set(execSync("git ls-files 'src/editor/**.js' 'src/panels/**.js' 'src/views/**.js'", { encoding: 'utf8' })
    .trim().split('\n'))].filter((f) => !/-diagram\.js$/.test(f));

/** Icon glyphs smaller than 24px, in a box of their own size. */
const ICON_BOXES = new Set([
    'src/editor/components/shared/lcards-collapsible-section.js',
    'src/editor/components/editors/lcards-icon-area-picker.js'
]);

test('editor chrome uses Home Assistant font size vars, not raw pixels', () => {
    const found = [];
    for (const f of files) {
        readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
            for (const m of line.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)) {
                const px = Number(m[1]);
                if (px >= 24 || (ICON_BOXES.has(f) && px <= 20)) continue;
                found.push(`${f}:${i + 1} ${m[0]}`);
            }
        });
    }
    assert.deepEqual(found, [], 'use var(--ha-font-size-xs|s|m|l|xl) (10/12/14/16/20)');
});

test('editor chrome uses Home Assistant font weight vars, not numbers', () => {
    const found = [];
    for (const f of files) {
        readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
            for (const m of line.matchAll(/font-weight:\s*(\d{3}|bold|normal)\b/g)) found.push(`${f}:${i + 1} ${m[0]}`);
        });
    }
    assert.deepEqual(found, [], 'use var(--ha-font-weight-light|normal|medium|bold)');
});
