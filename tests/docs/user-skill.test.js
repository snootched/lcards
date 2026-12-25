/**
 * The user-facing skill (skills/lcards/SKILL.md, scripts/build-user-skill.js): the zip
 * has valid skill frontmatter, every path SKILL.md points at exists in the package, the
 * schemas cover every card, and the bundled checker runs. The Claude Code plugin zip
 * carries the same skill with a plugin.json for this version, and the marketplace file
 * points each docs channel at its own plugin zip. The HA-LCARS and UIX references come
 * from their committed snapshots, and the plugin's hook runs the checker on LCARdS YAML.
 */
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, statSync, readFileSync, existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { getSchemaEntries } from '../../scripts/lib/card-schemas.js';
import { loadHaLcars } from '../../scripts/lib/ha-lcars-reference.js';
import { materialEntries } from '../../scripts/lib/third-party-material.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const { version } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
let dir;
let skill;
let plugin;

/** Run the build for one docs channel into `out`; returns the marketplace file. */
function build(out, docsBase) {
    const env = { ...process.env };
    if (docsBase) env.DOCS_BASE = docsBase; else delete env.DOCS_BASE;
    const r = spawnSync(process.execPath, [join(ROOT, 'scripts/build-user-skill.js'),
        `--out=${join(out, 'lcards-skill.zip')}`, `--plugin-out=${join(out, 'lcards-plugin.zip')}`,
        `--marketplace-out=${join(out, 'marketplace.json')}`], { encoding: 'utf8', env });
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(readFileSync(join(out, 'marketplace.json'), 'utf8'));
}

/** Every file under `root`, relative, sorted. */
const listFiles = (root, sub = '') => readdirSync(join(root, sub), { withFileTypes: true })
    .flatMap(e => e.isDirectory() ? listFiles(root, join(sub, e.name)) : [join(sub, e.name)]).sort();

before(() => {
    dir = mkdtempSync(join(tmpdir(), 'lcards-skill-test-'));
    build(dir);
    execFileSync('python3', ['-m', 'zipfile', '-e', join(dir, 'lcards-skill.zip'), dir]);
    skill = join(dir, 'lcards');
    plugin = join(dir, 'plugin');
    execFileSync('python3', ['-m', 'zipfile', '-e', join(dir, 'lcards-plugin.zip'), plugin]);
});

test('SKILL.md has the frontmatter a skill needs and names the version it was built for', () => {
    const md = readFileSync(join(skill, 'SKILL.md'), 'utf8');
    const fm = /^---\n([\s\S]*?)\n---/.exec(md)?.[1] ?? '';
    assert.match(fm, /^name: lcards$/m);
    const description = /^description: (.+)$/m.exec(fm)?.[1] ?? '';
    assert.ok(description.length > 100 && description.length < 1024, 'description sized for triggering');
    assert.ok(md.includes(`Built for LCARdS ${version}`));
    assert.ok(!/—/.test(md));
});

// The Agent Skills open standard (agentskills.io/specification): any tool that supports
// it can load the zip, so the frontmatter must keep to its rules.
test('SKILL.md follows the Agent Skills specification', () => {
    const md = readFileSync(join(skill, 'SKILL.md'), 'utf8');
    const fm = /^---\n([\s\S]*?)\n---/.exec(md)?.[1] ?? '';
    const fields = Object.fromEntries(fm.split('\n').map(l => /^([a-z-]+): (.*)$/.exec(l)).filter(Boolean).map(m => [m[1], m[2]]));
    const allowed = ['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools'];
    assert.deepEqual(Object.keys(fields).filter(k => !allowed.includes(k)), [], 'only spec fields');
    assert.match(fields.name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(fields.name.length <= 64);
    assert.equal(fields.name, 'lcards', 'name matches the folder in the zip');
    assert.ok(existsSync(join(dir, fields.name, 'SKILL.md')));
    assert.ok(fields.description.length >= 1 && fields.description.length <= 1024);
    if (fields.compatibility) assert.ok(fields.compatibility.length <= 500);
    assert.ok(md.split('\n').length < 500, 'SKILL.md under 500 lines');
});

test('every path SKILL.md mentions exists in the package', () => {
    const md = readFileSync(join(skill, 'SKILL.md'), 'utf8');
    const paths = [...md.matchAll(/`((?:references|scripts)\/[^`<>*\s]+)`/g)].map(m => m[1].replace(/\/$/, ''));
    assert.ok(paths.length >= 6);
    for (const p of paths) assert.ok(existsSync(join(skill, p)), `${p} missing from the package`);
});

// The feature catalogue the skill proposes designs from: every page it points at ships,
// and it covers every card and every kind of built-in name, so a new card or a new name
// type can't be left out of what the skill suggests.
test('features.md points at real files and covers every card and built-in name type', () => {
    const md = readFileSync(join(skill, 'references/features.md'), 'utf8');
    const paths = [...md.matchAll(/`((?:docs|schema|ha-lcars|gallery)\/[^`<>*\s]*)`/g)].map(m => m[1].replace(/\/$/, ''));
    assert.ok(paths.length >= 40);
    for (const p of paths) assert.ok(existsSync(join(skill, 'references', p)), `${p} missing from the package`);
    const cards = readdirSync(join(skill, 'references/docs/cards'), { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name);
    for (const card of cards) assert.ok(md.includes(`docs/cards/${card}/`), `features.md never mentions the ${card} card`);
    const registries = JSON.parse(readFileSync(join(skill, 'references/schema/registries.json'), 'utf8'));
    // Name types the catalogue doesn't need to offer: positions, theme internals, version stamps.
    const plumbing = ['$comment', 'lcards_version', 'text_positions', 'theme_token_open_prefixes', 'ha_lcars_commit', 'ha_lcars_vars', 'lcards_palette_vars', 'theme_tokens', 'component_presets', 'sound_events', 'sound_schemes', 'sound_assets', 'astrometrics'];
    for (const key of Object.keys(registries).filter(k => !plumbing.includes(k))) {
        assert.ok(md.includes(`\`${key}\``), `features.md never names the registries list ${key}`);
    }
    assert.ok(!/—/.test(md));
    assert.ok(!/\bHA\b/.test(md.replace(/HA-LCARS/g, '')), 'Home Assistant in full');
});

test("the preview link points at this docs channel's preview page", () => {
    const md = readFileSync(join(skill, 'SKILL.md'), 'utf8');
    const script = readFileSync(join(skill, 'scripts/lcards-preview-link.mjs'), 'utf8');
    const py = readFileSync(join(skill, 'scripts/lcards-preview-link.py'), 'utf8');
    for (const text of [md, script, py]) {
        assert.ok(!text.includes('__PREVIEW_URL__'), 'placeholder filled in');
        assert.ok(text.includes('https://lcards.unimatrix01.ca/getting-started/preview.html'));
    }
    assert.ok(existsSync(join(ROOT, 'doc/getting-started/preview.md')));
});

test('SKILL.md links a gallery picture for every gallery dashboard it names', () => {
    const md = readFileSync(join(skill, 'SKILL.md'), 'utf8');
    assert.ok(!md.includes('__DOCS_URL__'), 'placeholder filled in');
    assert.ok(md.includes('https://lcards.unimatrix01.ca/gallery/<name>.webp'));
    for (const f of readdirSync(join(skill, 'references/gallery')).filter(f => f.endsWith('.yaml'))) {
        assert.ok(existsSync(join(ROOT, 'doc/public/gallery', f.replace(/\.yaml$/, '.webp'))), `no picture for ${f}`);
    }
    const step2 = md.slice(md.indexOf('To show a look or a style'), md.indexOf('Keep each concept short'));
    for (const [, name] of step2.matchAll(/`([a-z-]+)`/g)) {
        assert.ok(existsSync(join(ROOT, 'doc/public/gallery', `${name}.webp`)), `SKILL.md names ${name}, which has no picture`);
    }
});

test('schemas for every card, view and strategy; docs for every card', () => {
    const index = JSON.parse(readFileSync(join(skill, 'references/schema/index.json'), 'utf8'));
    for (const { tag } of getSchemaEntries()) {
        const entry = index.cards[tag] ?? index.views[tag] ?? index.strategies[tag];
        assert.ok(entry && existsSync(join(skill, 'references/schema', entry.file)), tag);
        // its docs page, and a size that is the file's (SKILL.md tells Claude to trust it)
        assert.ok(entry.docs && existsSync(join(skill, 'references', entry.docs)), `${tag}: docs ${entry.docs}`);
        assert.equal(entry.bytes, statSync(join(skill, 'references/schema', entry.file)).size, `${tag}: bytes`);
    }
    // Schemas are indented (2026-12-02): no line long enough for the Read tool to cut
    for (const dir of ['cards', 'shared']) {
        for (const f of readdirSync(join(skill, 'references/schema', dir))) {
            const longest = Math.max(...readFileSync(join(skill, 'references/schema', dir, f), 'utf8').split('\n').map(l => l.length));
            assert.ok(longest < 2000, `${dir}/${f}: a ${longest}-character line`);
        }
    }
    const cards = readdirSync(join(skill, 'references/docs/cards'));
    for (const card of ['button', 'elbow', 'slider-card', 'chart', 'data-grid', 'select-menu', 'msd', 'layout-view']) assert.ok(cards.includes(card), card);
});

test('the bundled checker runs on the bundled gallery', () => {
    const gallery = readdirSync(join(skill, 'references/gallery')).map(f => join(skill, 'references/gallery', f));
    const r = spawnSync(process.execPath, [join(skill, 'scripts/lcards-validate.mjs'), '--strict', ...gallery], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('the bundled starter tool lists every starter and links a setting to an entity, in YAML the checker accepts', () => {
    const tool = join(skill, 'scripts/lcards-starter.mjs');
    const list = spawnSync(process.execPath, [tool, 'list', '--json'], { encoding: 'utf8' });
    assert.equal(list.status, 0, list.stderr);
    const ids = JSON.parse(list.stdout).map((s) => s.id);
    assert.ok(ids.length >= 25 && ids.includes('bajoran_wormhole') && ids.includes('wormhole'), ids.join(', '));
    // the user's light opens the wormhole by its brightness: the entity reaches every part power drives
    const built = spawnSync(process.execPath, [tool, 'build', 'bajoran_wormhole', 'power={entity: light.floor_lamp, attribute: brightness_pct}'], { encoding: 'utf8' });
    assert.equal(built.status, 0, built.stderr);
    assert.ok((built.stdout.match(/light\.floor_lamp/g) ?? []).length > 10);
    const dir = mkdtempSync(join(tmpdir(), 'lcards-starter-test-'));
    const file = join(dir, 'wormhole.yaml');
    writeFileSync(file, built.stdout);
    const check = spawnSync(process.execPath, [join(skill, 'scripts/lcards-validate.mjs'), '--strict', file], { encoding: 'utf8' });
    assert.equal(check.status, 0, check.stdout + check.stderr);
    // a part added into that card keeps the card and prefixes its ids
    const part = spawnSync(process.execPath, [tool, 'build', 'planet', 'prefix=bajor', '--into', file], { encoding: 'utf8' });
    assert.equal(part.status, 0, part.stderr);
    assert.ok(part.stdout.includes('light.floor_lamp') && /id: bajor_/.test(part.stdout));
    // layout starters: a frame and the weather console, as a view or a layout card the checker accepts
    assert.ok(ids.includes('frame_classic_bracket') && ids.includes('weather_console'));
    const frame = spawnSync(process.execPath, [tool, 'build', 'frame_classic_bracket', 'heading=Deck four', '--as', 'card'], { encoding: 'utf8' });
    assert.equal(frame.status, 0, frame.stderr);
    assert.ok(/^type: custom:lcards-layout-card$/m.test(frame.stdout) && frame.stdout.includes('DECK FOUR') && /display/.test(frame.stdout));
    const consoleView = spawnSync(process.execPath, [tool, 'build', 'weather_console', 'layers=[clouds, air-temperature]', 'arrangement=phone'], { encoding: 'utf8' });
    assert.equal(consoleView.status, 0, consoleView.stderr);
    // (the tool carries the catalogue: the temperature is a field, so it writes the one field key)
    assert.ok(/^type: custom:lcards-layout-view$/m.test(consoleView.stdout) && /key: field\n\s+value: air_temperature/.test(consoleView.stdout), consoleView.stdout.slice(0, 400));
    for (const [name, text] of [['frame.yaml', frame.stdout], ['console.yaml', `views:\n  - ${consoleView.stdout.trimEnd().replace(/\n/g, '\n    ')}\n`]]) {
        writeFileSync(join(dir, name), text);
        const ok = spawnSync(process.execPath, [join(skill, 'scripts/lcards-validate.mjs'), '--strict', join(dir, name)], { encoding: 'utf8' });
        assert.equal(ok.status, 0, `${name}: ${ok.stdout}${ok.stderr}`);
    }
    const noInto = spawnSync(process.execPath, [tool, 'build', 'weather_console', '--into', file], { encoding: 'utf8' });
    assert.equal(noInto.status, 1);
    assert.match(noInto.stderr, /layout starter/);
    // mistakes are named, not built
    const bad = spawnSync(process.execPath, [tool, 'build', 'wormhole', 'power=banana'], { encoding: 'utf8' });
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /not an entity id/);
    // a missing --into file is one plain line, not a stack trace
    const missing = spawnSync(process.execPath, [tool, 'build', 'planet', '--into', join(dir, 'nope.yaml')], { encoding: 'utf8' });
    assert.equal(missing.status, 2);
    assert.match(missing.stderr, /^--into: no file .*nope\.yaml\n$/);
});

test('the plugin zip is the same skill with a plugin.json for this version', () => {
    const manifest = JSON.parse(readFileSync(join(plugin, '.claude-plugin/plugin.json'), 'utf8'));
    assert.equal(manifest.name, 'lcards');
    assert.equal(manifest.version, version, 'plugin.json version drives Claude Code updates');
    assert.ok(manifest.description && !/—/.test(manifest.description));
    const skillFiles = listFiles(skill);
    assert.deepEqual(listFiles(join(plugin, 'skills/lcards')), skillFiles);
    for (const f of ['SKILL.md', 'scripts/lcards-validate.mjs', 'references/schema/index.json']) {
        assert.equal(readFileSync(join(plugin, 'skills/lcards', f), 'utf8'), readFileSync(join(skill, f), 'utf8'), f);
    }
});

test('each docs channel gets its own marketplace pointing at its own plugin zip', () => {
    const channels = [['', 'lcards', '/'], ['/dev/', 'lcards-dev', '/dev/'], [`/v/${version}/`, `lcards-${version}`, `/v/${version}/`]];
    for (const [docsBase, name, base] of channels) {
        const out = mkdtempSync(join(tmpdir(), 'lcards-marketplace-test-'));
        const m = docsBase ? build(out, docsBase) : JSON.parse(readFileSync(join(dir, 'marketplace.json'), 'utf8'));
        assert.equal(m.name, name);
        assert.match(m.name, /^[A-Za-z0-9][A-Za-z0-9._-]*$/, 'valid marketplace name');
        assert.ok(m.owner?.name && m.description && !/—/.test(m.description));
        assert.equal(m.plugins.length, 1);
        const [entry] = m.plugins;
        assert.equal(entry.name, 'lcards', 'entry name = plugin.json name');
        assert.equal(entry.version, undefined, 'plugin.json owns the version');
        assert.deepEqual(entry.source, { source: 'archive', url: `https://lcards.unimatrix01.ca${base}tools/lcards-plugin.zip` });
    }
});

// The git marketplace at the repo root (claude.ai and Claude Code add it as
// snootched/lcards): one plugin, a relative folder holding the unpacked plugin.
test('the repo-root marketplace lists the committed plugin folder', () => {
    const m = JSON.parse(readFileSync(join(ROOT, '.claude-plugin/marketplace.json'), 'utf8'));
    assert.equal(m.name, 'lcards');
    assert.ok(m.owner?.name && m.description && !/—/.test(m.description));
    assert.deepEqual(m.plugins.map(p => [p.name, p.source, p.version]), [['lcards', './plugins/lcards', undefined]],
        'a ./ relative source (what claude.ai accepts), no entry version (plugin.json owns it)');
    const manifest = JSON.parse(readFileSync(join(ROOT, 'plugins/lcards/.claude-plugin/plugin.json'), 'utf8'));
    assert.equal(manifest.name, 'lcards');
    assert.ok(existsSync(join(ROOT, 'plugins/lcards', manifest.icon)), 'icon file');
    assert.ok(readFileSync(join(ROOT, 'plugins/lcards/README.md'), 'utf8').split(/\s+/).length >= 40, 'directory README of 40+ words');
});

// The committed tree is what main serves, so a stable version (main, the release pull
// request) must carry a fresh build; dev versions keep the last stable one.
test('the committed plugin folder matches a fresh build on a stable version', { skip: /-/.test(version) && 'dev version: the tree holds the last stable build' }, () => {
    const tree = join(ROOT, 'plugins/lcards');
    const stale = 'plugins/lcards is out of date: run npm run plugin:tree and commit it';
    assert.deepEqual(listFiles(tree), listFiles(plugin), stale);
    const noDate = (s) => s.replace(/"generated_at": "[^"]*"/, '');
    for (const f of listFiles(plugin)) {
        const a = readFileSync(join(tree, f)), b = readFileSync(join(plugin, f));
        if (!a.equals(b)) assert.equal(noDate(a.toString()), noDate(b.toString()), `${f}: ${stale}`);
    }
});

test('HA-LCARS references: every --lcars-* name, every theme, every helper, attributed to a commit', () => {
    const { snapshot } = loadHaLcars();
    const read = (f) => readFileSync(join(skill, 'references/ha-lcars', f), 'utf8');
    const variables = read('variables.md');
    const themes = read('themes.md');
    const guide = read('guide.md');
    for (const md of [variables, themes, guide]) {
        assert.ok(md.includes(snapshot.source.commit.slice(0, 7)) && md.includes('MIT'), 'names the HA-LCARS commit and licence');
        assert.ok(!/\u2014/.test(md), 'no em dashes');
    }
    for (const v of snapshot.vars) assert.ok(variables.includes(`\`--${v}\``), `--${v} in variables.md`);
    for (const t of snapshot.themes) assert.ok(themes.includes(`| ${t.name.replace(/\|/g, '\\|')} |`), `${t.name} in themes.md`);
    for (const h of snapshot.helpers) assert.ok(themes.includes(h.entity_id), h.entity_id);
    for (const cls of ['header-left', 'middle-right', 'footer-contained', 'button-lozenge-left', 'bar-large-right']) assert.ok(guide.includes(cls), cls);
    assert.ok(!/<img|<td|<table/i.test(guide), 'README layout HTML stripped');
});

test('UIX references: the snapshot pages, each attributed (CC BY 4.0), no MkDocs syntax left', () => {
    const meta = JSON.parse(readFileSync(join(ROOT, 'scripts/data/uix/meta.json'), 'utf8'));
    for (const page of meta.pages) {
        const md = readFileSync(join(skill, 'references/uix', page), 'utf8');
        // CC BY 4.0 section 3(a), visible where the page renders: the creator, the copyright
        // notice, the licence link, and what was changed (issue #433).
        const head = md.split('\n\n')[0];
        assert.match(head, /^> \*\*From the \[UI eXtension \(UIX\) documentation\]\(https:\/\/uix\.lf\.technology\/\S*\)\*\* by Darryn Capes-Davis/, page);
        for (const must of ['(commit `', 'https://creativecommons.org/licenses/by/4.0/', 'MIT License', 'Thomas Lovén', 'Darryn Capes-Davis', 'Changed for the LCARdS skill', 'LICENSE.txt', 'docs-LICENSE.md']) {
            assert.ok(head.includes(must), `${page}: credit names ${must}`);
        }
        assert.ok(!/^\s*(!!!|\?\?\?|=== ")/m.test(md) && !/<img/i.test(md) && !/\u2014/.test(md), page);
        for (const [, href] of md.matchAll(/\]\(((?!https?:|#)[^)\s#]+)/g)) {
            assert.ok(existsSync(join(skill, 'references/uix', page, '..', href)), `${page}: link ${href} resolves in the package`);
        }
    }
});

test('third-party material: licence files beside the pages, THIRD_PARTY_NOTICES.md with every skill entry and its texts, credits in the plugin README', () => {
    const verbatim = [
        ['references/uix/LICENSE.txt', 'scripts/data/uix/LICENSE.txt'],
        ['references/uix/docs-LICENSE.md', 'scripts/data/uix/docs-LICENSE.md'],
        ['references/ha-lcars/LICENSE', 'scripts/data/ha-lcars/LICENSE'],
    ];
    for (const [shipped, source] of verbatim) {
        assert.equal(readFileSync(join(skill, shipped), 'utf8'), readFileSync(join(ROOT, source), 'utf8'), `${shipped} is the upstream licence, verbatim`);
    }
    const notices = readFileSync(join(skill, 'THIRD_PARTY_NOTICES.md'), 'utf8');
    for (const m of materialEntries('skill')) {
        assert.ok(notices.includes(`## ${m.name}`) && notices.includes(m.authors) && notices.includes(m.license_url), `${m.id} credited`);
        for (const f of m.license_files) assert.ok(notices.includes(readFileSync(join(ROOT, f), 'utf8').trim()), `${m.id}: ${f} text included`);
    }
    for (const f of ['THIRD_PARTY_NOTICES.md', 'references/uix/LICENSE.txt', 'references/ha-lcars/LICENSE']) {
        assert.ok(existsSync(join(plugin, 'skills/lcards', f)), `plugin carries ${f}`);
    }
    const readme = readFileSync(join(plugin, 'README.md'), 'utf8');
    assert.ok(readme.includes('## Credits') && readme.includes('Darryn Capes-Davis') && readme.includes('THIRD_PARTY_NOTICES.md'));
    const guide = readFileSync(join(skill, 'references/ha-lcars/guide.md'), 'utf8');
    assert.ok(guide.includes('Jesse Wisener') && guide.includes('/blob/master/LICENSE') && guide.includes('[LICENSE](LICENSE)'));
});

test('the plugin hook runs the checker on LCARdS YAML only: errors block, warnings inform', () => {
    assert.ok(!existsSync(join(plugin, 'evals')), 'the eval suite stays out of the shipped plugin');
    const hooks = JSON.parse(readFileSync(join(plugin, 'hooks/hooks.json'), 'utf8'));
    const [entry] = hooks.hooks.PostToolUse;
    assert.equal(entry.matcher, 'Write|Edit|MultiEdit');
    assert.match(entry.hooks[0].command, /\$\{CLAUDE_PLUGIN_ROOT\}\/hooks\/check-lcards-yaml\.mjs/);
    for (const c of ['check.md', 'dashboard.md', 'issue.md']) {
        const md = readFileSync(join(plugin, 'commands', c), 'utf8');
        assert.match(md, /^---\ndescription: .+\n/, `${c} frontmatter`);
        assert.ok(!/\u2014/.test(md));
    }
    const work = mkdtempSync(join(tmpdir(), 'lcards-hook-test-'));
    const runHook = (name, yaml, tool = 'Write') => {
        const file = join(work, name);
        writeFileSync(file, yaml);
        const r = spawnSync(process.execPath, [join(plugin, 'hooks/check-lcards-yaml.mjs')], {
            input: JSON.stringify({ tool_name: tool, tool_input: { file_path: file } }),
            encoding: 'utf8', env: { ...process.env, CLAUDE_PLUGIN_ROOT: plugin },
        });
        assert.equal(r.status, 0, r.stderr);
        return r.stdout ? JSON.parse(r.stdout) : null;
    };
    const bad = runHook('bad.yaml', 'type: custom:lcards-button\ntext:\n  name:\n    colour: red\n');
    assert.equal(bad.decision, 'block');
    assert.match(bad.reason, /text\.name\.colour .*did you mean "color"/);
    const warn = runHook('warn.yaml', 'type: custom:lcards-button\nstyle:\n  card:\n    color:\n      background:\n        default: var(--lcars-ui-primery)\n', 'Edit');
    assert.equal(warn.decision, undefined);
    assert.match(warn.hookSpecificOutput.additionalContext, /did you mean "--lcars-ui-primary"/);
    // A clean pass is reported too, so Claude knows a fixed file was rechecked (2026-12-03)
    const clean = runHook('clean.yaml', 'type: custom:lcards-button\npreset: lozenge\n');
    assert.equal(clean.decision, undefined);
    assert.match(clean.hookSpecificOutput.additionalContext, /passed \(no errors, no warnings\)/);
    // A bring-your-own font is a note to pass on, not a mistake (font manager, 2026-12-03)
    const byof = runHook('byof.yaml', 'type: custom:lcards-button\ntext:\n  name:\n    content: X\n    font_family: lcards_swiss_911\n');
    assert.equal(byof.decision, undefined);
    assert.match(byof.hookSpecificOutput.additionalContext, /- info text\.name\.font_family .*bring-your-own font/);
    assert.match(byof.hookSpecificOutput.additionalContext, /info note is advice, not a fault: tell the user/);
    // A Jinja2 state read: a suggestion to pass on, applied only if the user agrees (2026-12-17)
    const jinja = runHook('jinja.yaml', "type: custom:lcards-button\nentity: sensor.t\ntext:\n  name:\n    content: \"{{ states('sensor.t') }}\"\n");
    assert.equal(jinja.decision, undefined);
    assert.match(jinja.hookSpecificOutput.additionalContext, /- info text\.name\.content .*\{entity\.state\}/);
    assert.match(jinja.hookSpecificOutput.additionalContext, /only if they agree/);
    assert.doesNotMatch(byof.hookSpecificOutput.additionalContext, /Check each warning/);
    assert.equal(runHook('stock.yaml', 'type: markdown\ncontent: hi\n'), null, 'non-LCARdS YAML is left alone');
    assert.equal(runHook('notes.md', 'type: custom:lcards-button\nbogus: 1\n'), null, 'only .yaml/.yml files');

    // A checker that crashes without output is reported, not taken for a pass (2026-12-02)
    const broken = mkdtempSync(join(tmpdir(), 'lcards-hook-broken-'));
    mkdirSync(join(broken, 'skills/lcards/scripts'), { recursive: true });
    writeFileSync(join(broken, 'skills/lcards/scripts/lcards-validate.mjs'), "console.error('boom'); process.exit(3);\n");
    const yamlFile = join(work, 'crash.yaml');
    writeFileSync(yamlFile, 'type: custom:lcards-button\n');
    const r = spawnSync(process.execPath, [join(plugin, 'hooks/check-lcards-yaml.mjs')], {
        input: JSON.stringify({ tool_name: 'Write', tool_input: { file_path: yamlFile } }),
        encoding: 'utf8', env: { ...process.env, CLAUDE_PLUGIN_ROOT: broken },
    });
    assert.equal(r.status, 0, r.stderr);
    assert.match(JSON.parse(r.stdout).hookSpecificOutput.additionalContext, /did not run .*exit 3: boom/);
    // the commands pre-approve only the plugin's own scripts
    for (const c of ['check.md', 'dashboard.md', 'issue.md']) {
        assert.match(readFileSync(join(plugin, 'commands', c), 'utf8'), /^allowed-tools: Bash\(node "\$\{CLAUDE_PLUGIN_ROOT\}\/skills\/lcards\/scripts\/\*\)/m, c);
    }
});
