/**
 * Built-in fonts are files LCARdS serves itself (2026-11-30): Antonio, the
 * default, used to come from Google Fonts, so dashboards without internet fell
 * back to another font, and native clients (a Kiosk Satellite plugin, Android
 * Typeface) had no file they could load (WOFF/WOFF2 only).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const fontsDir = resolve(root, 'src/assets/fonts');
const pack = JSON.parse(readFileSync(resolve(root, 'src/core/packs/core_fonts.json'), 'utf8'));

test('every built-in font is a bundled CSS file whose font files exist; none is external', () => {
    for (const [key, font] of Object.entries(pack.fonts)) {
        assert.ok(!font.external && !font.url, `${key}: external`);
        assert.ok(font.cssFile, `${key}: no cssFile`);
        const css = readFileSync(resolve(fontsDir, font.cssFile), 'utf8');
        assert.ok(!/https?:/.test(css), `${key}: the CSS reaches the network`);
        for (const [, file] of css.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) {
            // A bring-your-own font tries the user's copy first (served by Home Assistant)
            if (file.startsWith('/lcards-user/fonts/')) continue;
            assert.ok(existsSync(resolve(fontsDir, file)), `${key}: ${file} missing`);
        }
    }
});

test('Antonio, the default, loads at startup under its own family name and has a TrueType file for native clients', () => {
    const antonio = pack.fonts.Antonio;
    assert.equal(antonio.autoLoad, true);
    const css = readFileSync(resolve(fontsDir, antonio.cssFile), 'utf8');
    assert.match(css, /font-family:\s*'Antonio'/);
    assert.match(css, /url\('antonio-variablefont_wght\.ttf'\) format\('truetype'\)/);
    assert.match(css, /font-weight:\s*100 700/);
});
