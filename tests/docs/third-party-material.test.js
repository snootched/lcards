/**
 * The register of non-npm third-party material (scripts/data/third-party-material.json):
 * everything LCARdS ships that it did not write must be in it, credited and licensed,
 * before it can ship (issue #433: UIX docs pages shipped in the skill without a proper
 * credit). npm packages are tests/docs/third-party.test.js; fonts are fonts-manifest.test.js.
 *
 * - The register is well formed: unique ids, every field, licence files that exist, and
 *   globs that each match a file.
 * - Every shipped asset under src/assets/ (fonts aside) and every data snapshot under
 *   scripts/data/ is either third-party material in the register or LCARdS's own work
 *   (the register's `own` list), never neither and never both.
 * - Source lint: a comment saying code or text was ported, transcribed, vendored, copied or
 *   adapted from another project (a URL, the Home Assistant frontend, HA-LCARS, UIX, ...)
 *   needs `@third-party <id>` in that file, and that file in the entry's paths; or a
 *   `@third-party-ok: <reason>` when it only talks about material. Every code file in an
 *   entry's paths carries its tag.
 * - Third-party SVGs carry their credit inside the file and in the MSD pack metadata.
 * - THIRD_PARTY_LICENSES is generated from the register and current.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
    ROOT, SHIPS, loadRegister, filesUnder, matchesAny, thirdPartyLicensesText,
} from '../../scripts/lib/third-party-material.js';
import { BUILTIN_MSD_SVG_PACK } from '../../src/core/packs/builtin-msd.js';
import { LCARDS_IMAGES_PACK } from '../../src/core/packs/lcards-images-pack.js';

const { material, own } = loadRegister();
const allFiles = (dirs) => dirs.flatMap(d => filesUnder(d));

test('the register is well formed', () => {
    const ids = new Set();
    for (const m of material) {
        assert.ok(/^[a-z0-9-]+$/.test(m.id) && !ids.has(m.id), `${m.id}: unique kebab-case id`);
        ids.add(m.id);
        for (const k of ['name', 'url', 'authors', 'license', 'license_url', 'uses', 'summary']) {
            assert.ok(typeof m[k] === 'string' && m[k].trim(), `${m.id}: ${k}`);
        }
        assert.ok(/^https?:\/\//.test(m.url) && /^https?:\/\//.test(m.license_url), `${m.id}: url and license_url are links`);
        assert.ok(m.changes === null || (typeof m.changes === 'string' && m.changes.trim()), `${m.id}: changes is text or null`);
        assert.ok(Array.isArray(m.copyright) && Array.isArray(m.license_files) && Array.isArray(m.paths) && m.paths.length, `${m.id}: lists`);
        assert.ok(m.ships.length && m.ships.every(s => SHIPS.includes(s)), `${m.id}: ships in ${SHIPS.join('/')}`);
        for (const f of m.license_files) assert.ok(existsSync(join(ROOT, f)), `${m.id}: ${f} exists`);
        if (/\b(MIT|Apache|BSD|CC-BY)/.test(m.license)) {
            assert.ok(m.license_files.length, `${m.id}: ${m.license} needs its licence text shipped (license_files)`);
        }
        if (/\bMIT\b/.test(m.license)) assert.ok(m.copyright.length, `${m.id}: MIT asks to keep the copyright notice`);
        if (/CC-BY/.test(m.license)) assert.ok(m.changes, `${m.id}: CC BY asks to say what was changed`);
    }
    const repoFiles = allFiles(['src', 'scripts', 'yaml', 'doc', 'skills', 'custom_components/lcards'].filter(d => existsSync(join(ROOT, d))));
    for (const m of material) {
        for (const g of m.paths) assert.ok(repoFiles.some(f => matchesAny(f, [g])), `${m.id}: ${g} matches a file`);
    }
    for (const g of own.paths) assert.ok(repoFiles.some(f => matchesAny(f, [g])), `own: ${g} matches a file`);
});

test('every shipped asset and data snapshot is registered third-party material or our own work', () => {
    const files = [
        ...allFiles(['src/assets/sounds', 'src/assets/images', 'src/assets/models', 'src/assets/msd']),
        ...allFiles(['scripts/data']).filter(f => !f.startsWith('scripts/data/licenses/')),
        'src/core/astrometrics/satellite-data.json',
        ...allFiles(['doc/.vitepress/theme/voice-skin']),
    ];
    const problems = [];
    for (const f of files) {
        const entries = material.filter(m => matchesAny(f, m.paths));
        const mine = matchesAny(f, own.paths);
        if (entries.length + (mine ? 1 : 0) !== 1) {
            problems.push(`${f}: ${entries.length ? entries.map(m => m.id).join(' + ') : 'no entry'}${mine ? ' + own' : ''}`);
        }
    }
    assert.deepEqual(problems, [], 'Add each file to an entry in scripts/data/third-party-material.json (who made it, licence, licence text) or, if LCARdS made it, to `own.paths`');
});

const CODE_DIRS = ['src', 'scripts', 'doc/.vitepress/theme', 'skills/lcards', 'custom_components/lcards'];
const SKIP = /(^|\/)(node_modules|chunks|data|dist|cache|images|fonts|models|msd|sounds)(\/|$)|^custom_components\/lcards\/lcards\.js$/;
const CODE = /\.(js|mjs|cjs|ts|mts|vue|py)$/;
const PORT = /\b(ported|transcribed|vendored|copied|adapted|lifted|borrowed|taken)\b[^\n]{0,80}?\bfrom\b|\bverbatim\b/i;
const EXTERNAL = /https?:\/\/|github\.com|frontend\/src|Home Assistant'?s? (frontend|source|code)|\bHA's (frontend|source|code)\b|\bthe frontend\b|upstream|card-mod|button-card|\bha-lcars\b|HA-LCARS|\bUIX\b|stack ?overflow|\.ts\b|lovelace-|three\.js examples?|\bMDN\b/i;
const ids = new Set(material.map(m => m.id));

function codeFiles() {
    const out = [];
    const walk = (d) => {
        for (const n of readdirSync(join(ROOT, d)).sort()) {
            const p = `${d}/${n}`;
            if (SKIP.test(p)) continue;
            if (statSync(join(ROOT, p)).isDirectory()) walk(p);
            else if (CODE.test(n)) out.push(p);
        }
    };
    CODE_DIRS.filter(d => existsSync(join(ROOT, d))).forEach(walk);
    return out;
}

test('source lint: code or text taken from another project names its register entry', () => {
    const problems = [];
    for (const f of codeFiles()) {
        const text = readFileSync(join(ROOT, f), 'utf8');
        const lines = text.split('\n');
        const tags = [...text.matchAll(/@third-party ([a-z0-9-]+)/g)].map(m => m[1]);
        const ok = /@third-party-ok: \S/.test(text);
        for (const id of tags) {
            if (!ids.has(id)) problems.push(`${f}: @third-party ${id} is not in the register`);
            else if (!matchesAny(f, material.find(m => m.id === id).paths)) problems.push(`${f}: tagged ${id} but not in that entry's paths`);
        }
        const hits = lines.map((l, i) => (PORT.test(l) && EXTERNAL.test(`${l} ${lines[i + 1] ?? ''}`)) ? i + 1 : 0).filter(Boolean);
        if (hits.length && !tags.length && !ok) {
            problems.push(`${f}:${hits[0]}: says it takes code or text from another project; tag it @third-party <id> (scripts/data/third-party-material.json) or @third-party-ok: <reason>`);
        }
    }
    for (const m of material) {
        for (const f of codeFiles().filter(f => matchesAny(f, m.paths))) {
            if (!readFileSync(join(ROOT, f), 'utf8').includes(`@third-party ${m.id}`)) problems.push(`${f}: in ${m.id}'s paths but has no @third-party ${m.id} tag`);
        }
    }
    assert.deepEqual(problems, []);
});

test('third-party SVGs carry their credit inside the file and in the MSD pack metadata', () => {
    const svgs = allFiles(['src/assets/msd', 'src/core/packs/components']).filter(f => f.endsWith('.svg'));
    for (const f of svgs) {
        const entry = material.find(m => matchesAny(f, m.paths));
        if (!entry) continue;
        const head = readFileSync(join(ROOT, f), 'utf8').slice(0, 2000);
        const comment = /<!--([\s\S]*?)-->/.exec(head)?.[1] ?? '';
        assert.ok(comment.includes(entry.url) || comment.includes(entry.license_url), `${f}: comment links ${entry.id}`);
        assert.ok(/licen[cs]e|public domain/i.test(comment), `${f}: comment names the licence`);
    }
    for (const [key, asset] of Object.entries(BUILTIN_MSD_SVG_PACK.svg_assets)) {
        const file = `src/assets/msd/${asset.url.split('/').pop()}`;
        const entry = material.find(m => matchesAny(file, m.paths));
        const meta = asset.metadata;
        if (!entry) {
            assert.ok(matchesAny(file, own.paths), `${key}: our own or registered`);
            continue;
        }
        assert.ok(meta.author && meta.author !== 'TBD', `${key}: author named`);
        assert.ok(/^https?:\/\//.test(meta.source ?? ''), `${key}: source link`);
        assert.ok(/^https?:\/\//.test(meta.license_url ?? ''), `${key}: licence link`);
        assert.equal(meta.license.toLowerCase(), entry.license.toLowerCase(), `${key}: licence matches the register`);
    }
});

test('third-party models carry their credit in the pack metadata', () => {
    for (const [key, asset] of Object.entries(LCARDS_IMAGES_PACK.model_assets)) {
        const file = `src/assets/${asset.url.replace(/^\/lcards\//, '')}`;
        assert.ok(existsSync(join(ROOT, file)), `${key}: ${file} exists`);
        const entry = material.find(m => matchesAny(file, m.paths));
        if (!entry) {
            assert.ok(matchesAny(file, own.paths), `${key}: our own or registered`);
            continue;
        }
        const meta = asset.metadata ?? {};
        assert.ok(meta.author && entry.authors.includes(meta.author), `${key}: author named as in the register`);
        assert.ok(/^https?:\/\//.test(meta.source ?? '') && entry.copyright.some(c => c.includes(meta.source)), `${key}: source link, as in the register`);
        assert.ok(/^https?:\/\//.test(meta.license_url ?? ''), `${key}: licence link`);
        assert.equal(meta.license.toLowerCase(), entry.license.toLowerCase(), `${key}: licence matches the register`);
        // CC BY: the credit shows where the picker shows the model
        assert.ok(asset.label.includes(meta.author) && asset.description.includes(meta.author), `${key}: label and description credit the author`);
    }
});

test('THIRD_PARTY_LICENSES is current (npm run build:licenses)', () => {
    assert.equal(readFileSync(join(ROOT, 'THIRD_PARTY_LICENSES'), 'utf8'), thirdPartyLicensesText());
});
