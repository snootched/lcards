/**
 * Published schema set (scripts/lib/schema-publish.js, scripts/generate-llm-schema.js):
 * the split files and the full bundle are lossless (every $ref resolves back to exactly
 * the stripped source schema), the files compile in ajv with their shared refs, real
 * fixture configs validate against them, and the size budgets hold.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import yaml from 'js-yaml';
import { getSchemaEntries } from '../../scripts/lib/card-schemas.js';
import { buildSchemaSet, stripSchema, SHARED_MODULES } from '../../scripts/lib/schema-publish.js';
import { isTemplateString } from '../../src/utils/template-string.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const SECTION = { card: 'cards', view: 'views', strategy: 'strategies' };
const HEADER_KEYS = ['$schema', '$comment', '$defs'];

const entries = getSchemaEntries();
const { files, bundle, index } = buildSchemaSet(entries, { version: '0.0.0-test', generatedAt: 'now' });

const withoutHeader = (doc) => Object.fromEntries(Object.entries(doc).filter(([k]) => !HEADER_KEYS.includes(k)));

/** Inline every $ref of a split file: local #/$defs, and shared files (relative paths). */
function resolveSplit(node, doc, dir) {
    if (Array.isArray(node)) return node.map(v => resolveSplit(v, doc, dir));
    if (!node || typeof node !== 'object') return node;
    if (typeof node.$ref === 'string') {
        assert.equal(Object.keys(node).length, 1, 'a $ref node has no siblings');
        if (node.$ref.startsWith('#/$defs/')) {
            const def = doc.$defs?.[node.$ref.slice('#/$defs/'.length)];
            assert.ok(def, `dangling ${node.$ref}`);
            return resolveSplit(def, doc, dir);
        }
        const rel = join(dir, node.$ref).replace(/\\/g, '/');
        const target = files.get(rel);
        assert.ok(target, `dangling file ref ${node.$ref} (from ${dir})`);
        return resolveSplit(withoutHeader(target), target, 'shared');
    }
    return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, resolveSplit(v, doc, dir)]));
}

function resolveBundle(node) {
    if (Array.isArray(node)) return node.map(resolveBundle);
    if (!node || typeof node !== 'object') return node;
    if (typeof node.$ref === 'string') {
        const def = bundle.$defs[node.$ref.slice('#/$defs/'.length)];
        assert.ok(def, `dangling ${node.$ref}`);
        return resolveBundle(def);
    }
    return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, resolveBundle(v)]));
}

test('split files are lossless: resolving every $ref gives back the stripped source schema', () => {
    for (const { kind, tag, schema } of entries) {
        const rel = `${SECTION[kind]}/${tag}.json`;
        const doc = files.get(rel);
        assert.ok(doc, `${rel} missing`);
        assert.deepEqual(resolveSplit(withoutHeader(doc), doc, SECTION[kind]), stripSchema(schema), rel);
    }
    for (const [name, schema] of SHARED_MODULES) {
        const doc = files.get(`shared/${name}.json`);
        assert.deepEqual(resolveSplit(withoutHeader(doc), doc, 'shared'), stripSchema(schema), name);
    }
});

test('the full bundle is lossless and holds every card (MSD included), view and strategy', () => {
    for (const { kind, tag, schema } of entries) {
        const doc = bundle[SECTION[kind]][tag];
        assert.ok(doc, `${kind} ${tag} missing from the bundle`);
        assert.deepEqual(resolveBundle(doc), stripSchema(schema), tag);
    }
    assert.ok(bundle.cards['lcards-msd-card']);
});

test('stripping drops editor metadata, functions, $id and $schema but keeps descriptions', () => {
    const out = stripSchema({
        $id: 'https://example.invalid/x', $schema: 'http://json-schema.org/draft-07/schema#',
        type: 'object',
        'x-ui': { a: 1 }, 'x-ui-hints': { b: 1 }, validators: [() => true],
        properties: { kept: { type: 'string', description: 'd', examples: [1, 2, 3] }, old: { type: 'string', deprecated: true } },
        additionalProperties: 'warn',
    });
    assert.deepEqual(out, { type: 'object', properties: { kept: { type: 'string', description: 'd', examples: [1] } } });
});

test('Home Assistant\'s older action names still validate but are not published (call-service, service, service_data)', async () => {
    const { actionSchema } = await import('../../src/cards/schemas/common-schemas.js');
    assert.ok(actionSchema.properties.action.enum.includes('call-service'), 'the source still accepts it');
    const out = stripSchema(actionSchema);
    assert.ok(!out.properties.action.enum.includes('call-service'));
    assert.equal(out.properties.action.enum.length, out.properties.action.enumDescriptions.length, 'descriptions stay aligned');
    assert.equal(out.properties.action.enumDescriptions[out.properties.action.enum.indexOf('perform-action')], 'Perform a Home Assistant action');
    assert.ok(!('service' in out.properties) && !('service_data' in out.properties));
    assert.ok('perform_action' in out.properties && 'data' in out.properties && 'target' in out.properties);
    assert.ok(!JSON.stringify(out).includes('x-legacy'));
});

test('index lists every file with its real size and the shared files it references', () => {
    for (const section of ['cards', 'views', 'strategies', 'shared']) {
        for (const [tag, info] of Object.entries(index[section])) {
            const doc = files.get(info.file);
            assert.ok(doc, `${info.file} listed but not generated`);
            assert.equal(info.bytes, Buffer.byteLength(JSON.stringify(doc)), info.file);
            const refs = new Set([...JSON.stringify(doc).matchAll(/"\$ref":"(?:\.\.\/shared\/)?([a-z-]+)\.json"/g)].map(m => m[1]));
            assert.deepEqual(info.uses, [...refs].filter(r => r !== tag).sort(), `${info.file} uses`);
        }
    }
    assert.equal(files.size, Object.values(index).filter(v => v && typeof v === 'object').reduce((n, s) => n + Object.keys(s).length, 0));
});

function ajvWithFiles() {
    const ajv = new Ajv({ allErrors: true, strict: false, validateFormats: false, discriminator: true });
    // Template strings are evaluated at render time, so `pattern` applies to literals only (as in the app).
    ajv.removeKeyword('pattern');
    ajv.addKeyword({ keyword: 'pattern', type: 'string', schemaType: 'string', validate: (p, d) => isTemplateString(d) || new RegExp(p, 'u').test(d) });
    for (const [rel, doc] of files) ajv.addSchema(doc, `https://schema.test/schema/${rel}`);
    return ajv;
}

test('every split file compiles in ajv with its shared refs, and real fixture configs validate', () => {
    const ajv = ajvWithFiles();
    for (const rel of files.keys()) assert.ok(ajv.getSchema(`https://schema.test/schema/${rel}`), `${rel} does not compile`);

    const fixtures = join(ROOT, 'tests/browser/fixtures');
    let checked = 0;
    for (const name of readdirSync(fixtures)) {
        if (/invalid/.test(name)) continue;
        const config = yaml.load(readFileSync(join(fixtures, name), 'utf8'));
        const tag = String(config?.type ?? '').replace(/^custom:/, '');
        const validate = ajv.getSchema(`https://schema.test/schema/cards/${tag}.json`);
        if (!validate) continue;
        assert.ok(validate(config), `${name}: ${JSON.stringify(validate.errors)}`);
        checked++;
    }
    assert.ok(checked >= 15, `only ${checked} fixtures checked`);

    const msd = ajv.getSchema('https://schema.test/schema/cards/lcards-msd-card.json');
    assert.equal(msd({ type: 'custom:lcards-msd-card', msd: { view_box: [0, 0, 1, 1], overlays: 'nope' } }), false);
});

test('size budgets: each card/view/strategy file under 136 KB, the full bundle under 1300 KB', () => {
    for (const [rel, doc] of files) {
        if (rel.startsWith('shared/')) continue;
        const kb = Buffer.byteLength(JSON.stringify(doc)) / 1024;
        // 100 until 2026-12-19: dynamic values (every number setting of the button, elbow,
        // slider, chart, data grid and select menu also takes { map_range }, published as
        // anyOf [the setting, one shared $ref]) took the chart to 101 KB and the slider to
        // 99.9 KB; both were at 97 KB before.
        // 110 until 2026-12-26: the chart's cursor, forecast sources and entity_key (weather console W6) took
        // the chart to 111.8 KB, and the slider's control.options and lanes (W8) took the slider to 110 KB.
        // 1200 until 2026-12-30: places, the forecast card and the sky card took it to 1221.3 KB.
    // Raised on the maintainer's word of 2026-12-26 (budgets are raised as needed, each with its reason here).
        // 116 until 2026-12-29: a chart source that plots a place of LCARdS Config (place, place_key: two
        // branches, each with the series' display keys) took the chart to 122.6 KB.
        // 130 until later that day: bands of a place's nights and normals, value_bands, blocks and arrows: 130.7 KB.
        assert.ok(kb < 136, `${rel} is ${kb.toFixed(1)} KB; move a big shared piece into SHARED_MODULES or trim it`);
    }
    const bundleKb = Buffer.byteLength(JSON.stringify(bundle)) / 1024;
    // 600 until 2026-10-25: the astrometrics card (8 object types, ~150 described keys) added
    // 35 KB (572 to 607 KB) after its colours and common object keys were shared.
    // 650 until 2026-10-27: grid deform + well keys (E5) took it to 654 KB.
    // 700 until 2026-10-30: R4a's bodies and clock, then R4b made ~100 astrometrics numbers
    // bindable (anyOf number, binding, template; the binding itself is shared once) (705 KB).
    // 750 until 2026-11-03: NB1's nebula shapes (749 KB), then NB2a's nested astrometrics parts
    // (each part an object with its own description: 754 KB).
    // 800 until 2026-11-13: F1's Earth satellites (the satellites object, in systems too) took it to 802 KB.
    // 850 until 2026-11-21: Home Assistant targets (data grid rows and chart sources, each with the
    // target object; the chart branch repeats statistics, states and the state colour map) took it to 852 KB.
    // 900 until 2026-12-06: the matrix-scan and helix background presets (two params schemas
    // with about 40 described keys, repeated in every card that takes background_animation) took it to 907 KB.
    // 950 until 2026-12-18: target exclude (in every target), the sankey look keys and the chart
    // shapes (style.pie, bar track, radar shape and bands, calendar orient) took it to 950.5 KB.
    // 1000 until 2026-12-22: the keypad card (the select menu's schema with its keys) took it to 1020.7 KB.
    // 1050 until 2026-12-24: console state (the card-level console key, key and console in map_range
    // and when, when.default, and the set-state action's fields) took it from 1042 to 1052 KB.
    // 1100 until 2026-12-26: the weather console's W8 keys (layout areas' visible, the map's land, the slider's
    // options and lanes, markers as objects, the selected point, leaders) took it to 1101.3 KB.
    // Raised on the maintainer's word of that day (budgets are raised as needed, each with its reason here).
    assert.ok(bundleKb < 1300, `lcards-schema.json is ${bundleKb.toFixed(1)} KB`);
});

test('published text has no em dashes (CLAUDE.md: schema descriptions are user-facing)', () => {
    assert.ok(!JSON.stringify(bundle).includes('—'));
});

test('the CLI writes the bundle, the index and every split file', () => {
    const dir = mkdtempSync(join(tmpdir(), 'lcards-schema-'));
    const r = spawnSync(process.execPath, [join(ROOT, 'scripts/generate-llm-schema.js'), `--out-dir=${dir}`], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const written = JSON.parse(readFileSync(join(dir, 'lcards-schema.json'), 'utf8'));
    assert.ok(written.cards['lcards-msd-card'] && written.views['lcards-layout-view'] && written.strategies['lcars-shell']);
    const idx = JSON.parse(readFileSync(join(dir, 'schema/index.json'), 'utf8'));
    for (const section of ['cards', 'views', 'strategies', 'shared']) {
        for (const info of Object.values(idx[section])) assert.ok(existsSync(join(dir, 'schema', info.file)), info.file);
    }
});
