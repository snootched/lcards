/**
 * The font manager's rules (custom_components/lcards/fonts.py): file names, font
 * formats, metadata from font files, the fonts record and the user fonts stylesheet.
 * Pure Python run in python3 like palette.test.js. The Fonts tab checks the same
 * record rules in JS before it saves (src/utils/font-settings.js); the parity cases
 * run both and expect the same answer.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { checkFonts, safeFileName, slugKey, filesUsed, placeFace } from '../../src/utils/font-settings.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const MODULE = join(ROOT, 'custom_components/lcards/fonts.py');
const FONTS = join(ROOT, 'src/assets/fonts');
const MANIFEST = JSON.parse(readFileSync(join(FONTS, 'fonts.json'), 'utf8')).fonts;
const python = spawnSync('python3', ['--version']);
const skip = python.status !== 0 && 'python3 not available';
const hasBrotli = !skip && spawnSync('python3', ['-I', '-c', 'import brotli']).status === 0;

/** Run `expr` (with `m` the module and `a` each case) over the cases in python3. */
function run(expr, cases) {
    const script = [
        'import importlib.util, json, sys',
        'spec = importlib.util.spec_from_file_location("fonts", sys.argv[1])',
        'm = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)',
        'cases = json.loads(sys.stdin.read())',
        'def call(f):',
        '    try: return f()',
        '    except m.RecordError as e: return {"error": str(e)}',
        `print(json.dumps([call(lambda: ${expr}) for a in cases]))`,
    ].join('\n');
    const r = spawnSync('python3', ['-I', '-c', script, MODULE], { input: JSON.stringify(cases), encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout);
}

const jsCheck = (fonts) => { try { return { fonts: checkFonts(fonts, MANIFEST) }; } catch (e) { return { error: e.message }; } };

test('file kinds by their first bytes; collections and other files are refused', { skip }, () => {
    const heads = ['00010000', '74727565', '4f54544f', '774f4646', '774f4632', '74746366', '3c68746d'];
    assert.deepEqual(run('m.font_kind(bytes.fromhex(a))', heads), ['truetype', 'truetype', 'opentype', 'woff', 'woff2', null, null]);
});

test('file names: base name only, safe characters, a font extension (Python and JS agree)', { skip }, () => {
    const names = ['Okuda.otf', '../../etc/x.ttf', 'C:\\fonts\\Swiss 911.TTF', '.hidden.woff2', 'a<b>"c.woff', 'notes.txt', 'x'.repeat(96) + '.otf', 'x'.repeat(97) + '.woff2', '', 'Tungsten-Medium.woff2'];
    const py = run('m.safe_file_name(a)', names);
    assert.deepEqual(py, ['Okuda.otf', 'x.ttf', 'Swiss 911.TTF', 'hidden.woff2', 'abc.woff', null, 'x'.repeat(96) + '.otf', null, null, 'Tungsten-Medium.woff2']);
    assert.deepEqual(names.map(safeFileName), py);
});

test('a path that leaves the fonts folder is refused', { skip }, () => {
    const dir = mkdtempSync(join(tmpdir(), 'lcards-fonts-'));
    const [ok, up, abs] = run('m.inside(a[0], a[1])', [[dir, 'a.ttf'], [dir, '../a.ttf'], [dir, '/etc/passwd']]);
    assert.equal(ok, join(dir, 'a.ttf'));
    assert.equal(up, null);
    assert.equal(abs, null);
});

test('metadata from the shipped fonts: TTF, OTF, WOFF (and WOFF2 with brotli)', { skip }, () => {
    const files = ['antonio-variablefont_wght.ttf', 'antonio-variablefont_wght-webfont.woff', 'michroma-regular.ttf', 'tellarite.otf', 'trekarrowcaps.otf'];
    if (hasBrotli) files.push('antonio-variablefont_wght-webfont.woff2', 'michroma-regular.woff2');
    const metas = run('m.read_font_meta(open(a, "rb").read())', files.map((f) => join(FONTS, f)));
    const families = metas.map((x) => x.family);
    assert.deepEqual(families.slice(0, 5), ['Antonio', 'Antonio', 'Michroma', 'Tellarite', 'Trek Arrowcaps']);
    for (const meta of metas) assert.deepEqual([meta.weight, meta.style], [400, 'normal']);
    if (hasBrotli) assert.deepEqual(families.slice(5), ['Antonio', 'Michroma']);
    // a damaged file gives no metadata and never raises
    assert.deepEqual(run('m.read_font_meta(bytes.fromhex(a))', ['4f54544f0005']), [{ family: null, subfamily: null, weight: null, style: null }]);
});

test('describe_file: a valid font, a renamed text file, a collection, a too-large file', { skip }, () => {
    const dir = mkdtempSync(join(tmpdir(), 'lcards-fonts-'));
    writeFileSync(join(dir, 'Antonio.ttf'), readFileSync(join(FONTS, 'antonio-variablefont_wght.ttf')));
    writeFileSync(join(dir, 'fake.otf'), 'hello');
    writeFileSync(join(dir, 'set.ttf'), Buffer.concat([Buffer.from('ttcf'), Buffer.alloc(20)]));
    writeFileSync(join(dir, 'big.woff2'), Buffer.alloc(10 * 1024 * 1024 + 1));
    const [ok, fake, ttc, big] = run('m.describe_file(a)', ['Antonio.ttf', 'fake.otf', 'set.ttf', 'big.woff2'].map((f) => join(dir, f)));
    assert.equal(ok.valid, true);
    assert.equal(ok.family, 'Antonio');
    assert.equal(ok.native, true);
    assert.deepEqual([fake.valid, fake.error], [false, 'not_a_font']);
    assert.deepEqual([ttc.valid, ttc.error], [false, 'collection']);
    assert.deepEqual([big.valid, big.error], [false, 'too_large']);
});

test('user keys: a slug of the name, unique with a suffix (Python and JS agree)', { skip }, () => {
    const cases = [['Okuda', []], ['Okuda', ['lcards_user_okuda']], ['Okuda', ['lcards_user_okuda', 'lcards_user_okuda_2']], ['Swiss 911 Ultra-Compressed!', []], ['!!!', []], ['Ä'.repeat(3) + 'x'.repeat(60), []]];
    const py = run('m.slug_key(a[0], set(a[1]))', cases);
    assert.deepEqual(py.slice(0, 5), ['lcards_user_okuda', 'lcards_user_okuda_2', 'lcards_user_okuda_3', 'lcards_user_swiss_911_ultra_compressed', 'lcards_user_font']);
    assert.ok(/^lcards_user_[a-z0-9_]{1,40}$/.test(py[5]));
    assert.deepEqual(cases.map(([n, t]) => slugKey(n, t)), py);
});

// One case per rule; each is run by fonts.py and font-settings.js.
const RECORD_CASES = [
    { lcards_tungsten: { aliases: ['Tungsten'], faces: [{ file: 'Tungsten-Medium.woff2', weight: 400 }, { file: 'Tungsten-Bold.woff2', weight: 700, style: 'normal' }], metrics: { size_adjust: 120, ascent: 96, descent: 12.5, line_gap: null } } },
    { lcards_user_okuda: { name: ' Okuda ', faces: [{ file: 'Okuda.otf', weight: 400, style: 'italic' }] } },
    { lcards_antonio_fake: { faces: [] } },
    { Antonio: { faces: [] } },
    { 'lcards_user_okuda\n': { name: 'x' } },
    { lcards_user_okuda: { faces: [] } },
    { lcards_swiss_911: { aliases: ['Antonio'] } },
    { lcards_swiss_911: { aliases: ['michroma'] } },
    { lcards_swiss_911: { aliases: ['sans-serif'] } },
    { lcards_swiss_911: { aliases: ['lcards_x'] } },
    { lcards_swiss_911: { aliases: ['Bad;name'] } },
    { lcards_swiss_911: { aliases: ['Swiss'] }, lcards_jeffries: { aliases: ['swiss'] } },
    { lcards_swiss_911: { faces: [{ file: '../x.ttf' }] } },
    { lcards_swiss_911: { faces: [{ file: 'a.ttf' }, { file: 'b.ttf' }] } },
    { lcards_swiss_911: { faces: [{ file: 'a.ttf', weight: 1200 }] } },
    { lcards_swiss_911: { faces: [{ file: 'a.ttf', style: 'oblique' }] } },
    { lcards_swiss_911: { metrics: { size_adjust: 300 } } },
    { lcards_swiss_911: { metrics: { zoom: 1 } } },
    { lcards_swiss_911: { metrics: { ascent: '96' } } },
    { lcards_user_mono: { name: 'Mono', faces: [{ file: 'm.ttf' }], stands_in_for: ['lcards_changeling', 'lcards_swiss_911'] } },
    { lcards_user_mono: { name: 'Mono', stands_in_for: ['lcards_michroma'] } },
    { lcards_user_a: { name: 'A', stands_in_for: ['lcards_galaxy'] }, lcards_user_b: { name: 'B', stands_in_for: ['lcards_galaxy'] } },
    { lcards_galaxy: { faces: [{ file: 'g.ttf' }] }, lcards_user_a: { name: 'A', stands_in_for: ['lcards_galaxy'] } },
    { lcards_user_mono: { name: 'Mono', stands_in_for: 'lcards_galaxy' } },
];

test('the record rules: Python and JS give the same result for every case', { skip }, () => {
    const script = (cases) => {
        const r = spawnSync('python3', ['-I', '-c', [
            'import importlib.util, json, sys',
            'spec = importlib.util.spec_from_file_location("fonts", sys.argv[1])',
            'm = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)',
            'manifest = json.loads(sys.argv[2])',
            'out = []',
            'for a in json.loads(sys.stdin.read()):',
            '    try: out.append({"fonts": m.clean_record(a, manifest)["fonts"]})',
            '    except m.RecordError as e: out.append({"error": str(e)})',
            'print(json.dumps(out))',
        ].join('\n'), MODULE, JSON.stringify(MANIFEST)], { input: JSON.stringify(cases), encoding: 'utf8' });
        assert.equal(r.status, 0, r.stderr);
        return JSON.parse(r.stdout);
    };
    const py = script(RECORD_CASES);
    const js = RECORD_CASES.map(jsCheck);
    for (let i = 0; i < RECORD_CASES.length; i++) assert.deepEqual(js[i], py[i], `case ${i}: ${JSON.stringify(RECORD_CASES[i])}`);
    // the outcomes themselves
    assert.deepEqual(py[0].fonts.lcards_tungsten, {
        aliases: ['Tungsten'],
        faces: [{ file: 'Tungsten-Medium.woff2', weight: 400, style: 'normal' }, { file: 'Tungsten-Bold.woff2', weight: 700, style: 'normal' }],
        metrics: { size_adjust: 120, ascent: 96, descent: 12.5 },
    });
    assert.equal(py[1].fonts.lcards_user_okuda.name, 'Okuda');
    const errors = py.slice(2, 19).map((r) => r.error);
    assert.ok(errors.every(Boolean), JSON.stringify(py.slice(2, 19)));
    assert.match(errors[4], /a font LCARdS includes/);
    assert.match(errors[5], /a font LCARdS includes/);
    assert.match(errors[6], /CSS keyword/);
    assert.match(errors[9], /already used by lcards_swiss_911/);
    assert.match(errors[11], /two files for weight 400 normal/);
    // stands_in_for (a user font drawing bring-your-own fonts too)
    assert.deepEqual(py[19].fonts.lcards_user_mono.stands_in_for, ['lcards_changeling', 'lcards_swiss_911']);
    assert.match(py[20].error, /lcards_michroma is not a bring-your-own font/);
    assert.match(py[21].error, /lcards_galaxy already uses lcards_user_a/);
    assert.match(py[22].error, /lcards_galaxy has files of its own/);
    assert.match(py[23].error, /must be a list/);
});

test('a stored record of another version, or one broken by hand, reads as empty', { skip }, () => {
    const r = spawnSync('python3', ['-I', '-c', [
        'import importlib.util, json, sys',
        'spec = importlib.util.spec_from_file_location("fonts", sys.argv[1])',
        'm = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)',
        'man = json.loads(sys.argv[2])',
        'print(json.dumps([m.read_record(a, man) for a in json.loads(sys.stdin.read())]))',
    ].join('\n'), MODULE, JSON.stringify(MANIFEST)], {
        input: JSON.stringify([
            { version: 2, revision: 3, fonts: {} },
            { version: 1, revision: 3, fonts: { lcards_user_x: { faces: [{ file: '/etc/passwd' }] } } },
            { version: 1, revision: 3, fonts: { lcards_user_x: { name: 'X', faces: [{ file: 'x.ttf' }] } } },
        ]), encoding: 'utf8',
    });
    assert.equal(r.status, 0, r.stderr);
    const [v2, bad, ok] = JSON.parse(r.stdout);
    assert.deepEqual(v2, { version: 1, revision: 0, fonts: {} });
    assert.deepEqual(bad, { version: 1, revision: 0, fonts: {} });
    assert.equal(ok.revision, 3);
    assert.equal(ok.fonts.lcards_user_x.faces[0].file, 'x.ttf');
});

test('the stylesheet: a face per file under the key and each alias, metrics, cache-busting mtime, missing files', { skip }, () => {
    const record = {
        version: 1, revision: 4, fonts: {
            lcards_tungsten: { aliases: ['Tungsten'], faces: [{ file: 'Tungsten Medium.woff2', weight: 400, style: 'normal' }, { file: 'gone.woff2', weight: 700, style: 'normal' }], metrics: { size_adjust: 120, descent: 12.5 } },
            lcards_user_okuda: { name: 'Okuda', aliases: ['Okuda'], faces: [{ file: 'missing.otf', weight: 400, style: 'normal' }] },
            lcards_swiss_911: { aliases: [], faces: [{ file: 'missing.ttf', weight: 400, style: 'normal' }] },
            lcards_jeffries: { aliases: ['Jeffries'], faces: [], metrics: { line_gap: 9.5 } },
            lcards_federation: { aliases: ['Fed'], faces: [], metrics: { size_adjust: 90 } },
        },
    };
    const files = { 'Tungsten Medium.woff2': { size: 1, mtime: 1700000000 }, 'lcards_jeffries.otf': { size: 1, mtime: 5 } };
    const byof = ['lcards_tungsten', 'lcards_swiss_911', 'lcards_jeffries', 'lcards_federation'];
    const [css] = run('m.fonts_css(a[0], a[1], "/lcards-user/fonts", "/lcards/fonts/antonio.woff2?v=1", set(a[2]))', [[record, files, byof]]);
    const blocks = css.split('@font-face').slice(1);
    const fam = (b) => b.match(/font-family: '([^']+)'/)[1];
    const of = (key) => blocks.filter((b) => fam(b) === key);
    // Tungsten: one existing face, under its key and its alias, with the metrics
    const tungsten = blocks.filter((b) => b.includes('Tungsten%20Medium.woff2?m=1700000000'));
    assert.deepEqual(tungsten.map(fam), ['lcards_tungsten', 'Tungsten']);
    for (const b of tungsten) {
        assert.match(b, /size-adjust: 120%;/);
        assert.match(b, /descent-override: 12\.5%;/);
        assert.match(b, /font-weight: 400;/);
    }
    assert.ok(!css.includes('gone.woff2'));
    // a user font with no file left: its key draws as Antonio; its other names are left alone
    assert.equal(of('lcards_user_okuda').length, 1);
    assert.match(of('lcards_user_okuda')[0], /antonio\.woff2\?v=1/);
    assert.equal(of('Okuda').length, 0);
    // every bring-your-own key is declared once: its files, else the file named after it, else Antonio
    assert.equal(of('lcards_swiss_911').length, 1);
    assert.match(of('lcards_swiss_911')[0], /src: url\('\/lcards\/fonts\/antonio\.woff2\?v=1'\) format\('woff2'\);/);
    assert.match(of('lcards_jeffries')[0], /\/lcards-user\/fonts\/lcards_jeffries\.otf\?m=5'\) format\('opentype'\),\s+url\('\/lcards\/fonts\/antonio\.woff2/);
    // a file named after the key takes the font's size, spacing and other names too (the Fonts tab edits them)
    assert.match(of('lcards_jeffries')[0], /line-gap-override: 9\.5%;/);
    assert.equal(of('Jeffries').length, 1);
    // with no file at all it's plain Antonio: no size or spacing, no other names
    assert.equal(of('lcards_federation').length, 1);
    assert.match(of('lcards_federation')[0], /font-weight: 100 700;/);
    assert.doesNotMatch(of('lcards_federation')[0], /size-adjust/);
    assert.equal(of('Fed').length, 0);
    assert.match(css, /revision 4/);
});

test('an alias or file name with a quote cannot break out of the stylesheet', { skip }, () => {
    const record = { version: 1, revision: 1, fonts: { lcards_user_x: { name: 'X', aliases: [], faces: [{ file: "it's.ttf", weight: 400, style: 'normal' }] } } };
    const [css] = run('m.fonts_css(a[0], a[1], "/u", "/a")', [[record, { "it's.ttf": { size: 1, mtime: 1 } }]]);
    assert.match(css, /url\('\/u\/it%27s\.ttf\?m=1'\)/);
});

test('filesUsed lists the fonts that use each file (Python and JS agree)', { skip }, () => {
    const record = { fonts: { lcards_swiss_911: { faces: [{ file: 'a.ttf' }] }, lcards_user_x: { faces: [{ file: 'a.ttf' }, { file: 'b.ttf' }] } } };
    const [py] = run('m.files_used(a)', [record]);
    assert.deepEqual(py, { 'a.ttf': ['lcards_swiss_911', 'lcards_user_x'], 'b.ttf': ['lcards_user_x'] });
    assert.deepEqual(filesUsed(record), py);
});

test('the BYOF keys the backend accepts are the bring-your-own fonts in fonts.json', { skip }, () => {
    const [keys] = run('sorted(m.byof_keys(a))', [MANIFEST]);
    assert.deepEqual(keys, Object.entries(MANIFEST).filter(([, f]) => f.status === 'byof').map(([k]) => k).sort());
    assert.equal(keys.length, 21);
});

test('adding a file to a font never replaces one: its own weight and style if free, else the next free slot', () => {
    const regular = { file: 'Mono-Regular.ttf', weight: 400, style: 'normal' };
    const other = { file: 'Other.ttf', weight: 400, style: 'normal' };
    assert.deepEqual(placeFace([], regular), [regular]);
    // the 2026-12-03 bug: a second Regular-weight file replaced the first
    assert.deepEqual(placeFace([regular], other), [regular, { ...other, weight: 700 }]);
    const bold = { file: 'Mono-Bold.ttf', weight: 700, style: 'normal' };
    assert.deepEqual(placeFace([regular], bold), [regular, bold]);
    assert.deepEqual(placeFace([regular, bold], other).at(-1), { ...other, weight: 400, style: 'italic' });
    const full = [400, 700, 300, 500, 600, 800, 900, 100, 200].flatMap((w) => [{ file: `${w}.ttf`, weight: w, style: 'normal' }])
        .concat([{ file: 'i4.ttf', weight: 400, style: 'italic' }, { file: 'i7.ttf', weight: 700, style: 'italic' }]);
    assert.equal(placeFace(full, other).length, full.length, 'no free slot: nothing added');
});

test('the stylesheet: a user font standing in for bring-your-own fonts draws them with its files and size', { skip }, () => {
    const record = { version: 1, revision: 2, fonts: {
        lcards_user_mono: { name: 'Mono', aliases: [], faces: [{ file: 'Mono-R.ttf', weight: 400, style: 'normal' }, { file: 'Mono-B.ttf', weight: 700, style: 'normal' }], metrics: { size_adjust: 110 }, stands_in_for: ['lcards_changeling', 'lcards_galaxy'] },
    } };
    const files = { 'Mono-R.ttf': { size: 1, mtime: 1 }, 'Mono-B.ttf': { size: 1, mtime: 1 } };
    const [css] = run('m.fonts_css(a[0], a[1], "/u", "/a.woff2", set(a[2]))', [[record, files, ['lcards_changeling', 'lcards_galaxy', 'lcards_swiss_911']]]);
    const blocks = css.split('@font-face').slice(1);
    const of = (key) => blocks.filter((b) => b.includes(`font-family: '${key}'`));
    for (const key of ['lcards_user_mono', 'lcards_changeling', 'lcards_galaxy']) {
        assert.equal(of(key).length, 2, key);
        assert.match(of(key)[1], /Mono-B\.ttf.*\n.*font-weight: 700;[\s\S]*size-adjust: 110%;/, key);
    }
    assert.match(of('lcards_swiss_911')[0], /\/a\.woff2/, 'not stood in for: Antonio');
});

test('native fonts (the voice skin): TTF/OTF only, resolved like the stylesheet, My fonts first, Antonio left out', { skip }, () => {
    const record = { version: 1, revision: 5, fonts: {
        lcards_user_mono: { name: 'Mono', aliases: [], faces: [{ file: 'Mono R.ttf', weight: 400, style: 'normal' }, { file: 'Mono-B.woff2', weight: 700, style: 'normal' }], metrics: { size_adjust: 110 }, stands_in_for: ['lcards_galaxy'] },
        lcards_user_web: { name: 'Web Only', aliases: [], faces: [{ file: 'web.woff2', weight: 400, style: 'normal' }] },
        lcards_swiss_911: { aliases: [], faces: [{ file: 'Swiss.otf', weight: 700, style: 'normal' }] },
    } };
    const files = { 'Mono R.ttf': { size: 1, mtime: 7 }, 'Mono-B.woff2': { size: 1, mtime: 7 }, 'web.woff2': { size: 1, mtime: 1 }, 'Swiss.otf': { size: 1, mtime: 2 }, 'lcards_jeffries.otf': { size: 1, mtime: 3 }, 'lcards_klingon.woff2': { size: 1, mtime: 3 } };
    const [out] = run('m.native_fonts(a[0], a[1], a[2], "/lcards-user/fonts", "/lcards/fonts", "2026.12.0")', [[record, files, MANIFEST]]);
    const by = Object.fromEntries(out.map((f) => [f.key, f]));
    assert.equal(out[0].key, 'lcards_user_mono');
    assert.deepEqual(by.lcards_user_mono, { key: 'lcards_user_mono', name: 'Mono', group: 'My fonts', size_adjust: 110,
        faces: [{ url: '/lcards-user/fonts/Mono%20R.ttf?m=7', weight: 400, style: 'normal' }] });
    assert.equal(by.lcards_user_web, undefined, 'WOFF only: browsers only');
    assert.deepEqual(by.lcards_galaxy.faces, by.lcards_user_mono.faces, 'a stand-in draws with the user font');
    assert.equal(by.lcards_galaxy.size_adjust, 110);
    assert.equal(by.lcards_swiss_911.faces[0].weight, 700);
    assert.match(by.lcards_jeffries.faces[0].url, /lcards_jeffries\.otf\?m=3$/, 'a file named after the key');
    assert.equal(by.lcards_klingon, undefined);
    assert.equal(by.Antonio, undefined);
    assert.deepEqual(by.lcards_michroma.faces, [{ url: '/lcards/fonts/michroma-regular.ttf?v=2026.12.0', weight: 400, style: 'normal' }]);
    assert.equal(by.lcards_michroma.group, 'Included');
    const groups = out.map((f) => f.group);
    assert.deepEqual(groups, [...groups].sort((a, b) => ['My fonts', 'Bring your own', 'Included'].indexOf(a) - ['My fonts', 'Bring your own', 'Included'].indexOf(b)));
});
