/**
 * LCARdS ships only fonts whose licence allows redistribution, confirmed from the
 * rights holder's current download (2026-12). Every other key is bring your own
 * (BYOF): its CSS tries the user's copy in /config/www/lcards/fonts/, then a shipped
 * fallback. src/assets/fonts/fonts.json is the licence record for every key.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const fontsDir = join(root, 'src/assets/fonts');
const manifest = JSON.parse(readFileSync(join(fontsDir, 'fonts.json'), 'utf8')).fonts;
const pack = JSON.parse(readFileSync(join(root, 'src/core/packs/core_fonts.json'), 'utf8')).fonts;
const shipped = Object.entries(manifest).filter(([, f]) => f.status === 'shipped');
const byof = Object.entries(manifest).filter(([, f]) => f.status === 'byof');

test('every font file in src/assets/fonts belongs to a shipped fonts.json entry', () => {
    const listed = new Set(shipped.flatMap(([, f]) => f.files));
    const files = readdirSync(fontsDir).filter((f) => statSync(join(fontsDir, f)).isFile() && !/\.(css|json)$/.test(f));
    for (const file of files) assert.ok(listed.has(file), `${file} has no shipped entry in fonts.json`);
    for (const file of listed) assert.ok(existsSync(join(fontsDir, file)), `fonts.json lists missing ${file}`);
});

test('every shipped font has a licence and a licence file that exists', () => {
    for (const [key, f] of shipped) {
        assert.ok(f.licence, `${key}: no licence`);
        assert.ok(f.licence_file && existsSync(join(fontsDir, f.licence_file)), `${key}: licence file ${f.licence_file} missing`);
        assert.ok(f.files?.length, `${key}: no files`);
        if (f.readme_file) assert.ok(existsSync(join(fontsDir, f.readme_file)), `${key}: readme ${f.readme_file} missing`);
    }
});

test('the Pixel Sagas fonts link their exact download and keep the readme it comes with', () => {
    for (const key of ['lcards_tellarite', 'lcards_trekarrowcaps']) {
        assert.match(manifest[key].source, /^https:\/\/www\.pixelsagas\.com\/\?download=[a-z-]+$/, key);
        assert.equal(manifest[key].readme_file, 'LICENSES/PixelSagas-README.txt', key);
    }
});

test('fonts.json and the font pack name the same keys and agree on BYOF', () => {
    assert.deepEqual(Object.keys(manifest).sort(), Object.keys(pack).sort());
    for (const [key, f] of Object.entries(manifest)) {
        assert.equal(!!pack[key].byof, f.status === 'byof', `${key}: byof differs`);
        if (f.status === 'byof') {
            assert.equal(pack[key].fallback, f.fallback, `${key}: fallback differs`);
            assert.equal(manifest[f.fallback]?.status, 'shipped', `${key}: fallback ${f.fallback} is not shipped`);
        }
    }
});

test('a BYOF key tries the user copy, then ends on a shipped file, with no size-adjust', () => {
    for (const [key] of byof) {
        const css = readFileSync(join(fontsDir, pack[key].cssFile), 'utf8');
        const urls = [...css.matchAll(/url\('([^']+)'\)/g)].map((m) => m[1]);
        assert.deepEqual(urls.slice(0, 3), ['woff2', 'otf', 'ttf'].map((x) => `/lcards-user/fonts/${key}.${x}`), key);
        assert.ok(existsSync(join(fontsDir, urls.at(-1))), `${key}: fallback ${urls.at(-1)} missing`);
        assert.doesNotMatch(css, /size-adjust/, `${key}: size-adjust would scale the fallback too`);
    }
});

test('the BYOF CSS is what scripts/generate-font-css.js writes', () => {
    execFileSync(process.execPath, [join(root, 'scripts/generate-font-css.js'), '--check'], { stdio: 'pipe' });
});

test('Core is Antonio alone: no built-in default or component depends on a BYOF font', () => {
    assert.deepEqual(Object.entries(pack).filter(([, f]) => f.category === 'Core').map(([k]) => k), ['Antonio']);
});

test('the Fonts docs page lists every shipped font and every BYOF key with its fallback', () => {
    const page = readFileSync(join(root, 'doc/configuration/fonts.md'), 'utf8');
    const section = (title) => page.split(`## ${title}`)[1].split('\n## ')[0];
    const rows = (text) => Object.fromEntries([...text.matchAll(/^\| [^|]+ \| `([^`]+)` \|([^\n]*)$/gm)].map((m) => [m[1], m[2]]));
    const included = rows(section('Included Fonts'));
    const own = rows(section('Bring Your Own Fonts'));
    assert.deepEqual(Object.keys(included).sort(), shipped.map(([k]) => k).sort());
    assert.deepEqual(Object.keys(own).sort(), byof.map(([k]) => k).sort());
    for (const [key, f] of byof) assert.match(own[key], new RegExp(`^ ${f.fallback} \\|$`), key);
});
