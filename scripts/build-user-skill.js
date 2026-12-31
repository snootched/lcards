#!/usr/bin/env node
/**
 * @third-party-ok: packages registered material (HA-LCARS, UIX) with its credits and licences
 * from scripts/data/third-party-material.json; no material of its own.
 * build-user-skill.js - package the user-facing LCARdS skill (skills/lcards/) as
 * lcards-skill.zip: SKILL.md plus generated references for this LCARdS version.
 *
 *   lcards/SKILL.md                       from skills/lcards/SKILL.md
 *   lcards/references/features.md         hand-written, from skills/lcards/references/ (the
 *                                         feature catalogue the skill proposes designs from)
 *   lcards/references/schema/             index.json, cards/, views/, strategies/, shared/,
 *                                         registries.json (scripts/lib/schema-publish.js,
 *                                         scripts/lib/registries.js)
 *   lcards/references/docs/<section>/     the user docs as markdown (getting-started,
 *                                         configuration, cards, core), cleaned like llms-full.txt
 *   lcards/references/gallery/*.yaml      the dashboard gallery
 *   lcards/references/ha-lcars/           HA-LCARS variables, themes and guide
 *                                         (scripts/data/ha-lcars/, scripts/sync-ha-lcars.js)
 *   lcards/references/uix/                the UIX styling docs pages
 *                                         (scripts/data/uix/, scripts/sync-uix-docs.js)
 *   lcards/scripts/lcards-validate.mjs    the standalone config checker
 *   lcards/scripts/lcards-starter.mjs     astrometrics starters as card YAML (the Studio's Starters tab)
 *   lcards/scripts/lcards-preview-link.mjs  a link to the docs' preview page with the YAML in its hash
 *
 * The same tree is also packaged as a Claude Code plugin, with a marketplace file that
 * points at it (install: /plugin marketplace add <site>/marketplace.json, then
 * /plugin install lcards@lcards):
 *
 *   lcards-plugin.zip    .claude-plugin/plugin.json (version = package.json) + skills/lcards/,
 *                        plus hooks/ (run the checker on LCARdS YAML Claude writes) and
 *                        commands/ (/lcards:check, /lcards:dashboard, /lcards:issue) from skills/lcards/plugin/
 *                        plus icon.png (the integration's brand icon) and a README
 *   marketplace.json     one plugin entry with an `archive` source: <site><DOCS_BASE>tools/lcards-plugin.zip.
 *                        Named per docs channel (DOCS_BASE / -> lcards, /dev/ -> lcards-dev,
 *                        /v/<version>/ -> lcards-<version>), so channels can sit side by side.
 *
 *   node scripts/build-user-skill.js [--out=<file.zip>] [--plugin-out=<file.zip>] [--marketplace-out=<file.json>]
 *     defaults: doc/public/tools/lcards-skill.zip, doc/public/tools/lcards-plugin.zip,
 *               doc/public/marketplace.json
 *   node scripts/build-user-skill.js --plugin-dir=plugins/lcards     (npm run plugin:tree)
 *     writes only the unpacked plugin, the same files as the plugin zip, for the git
 *     marketplace at the repo root (.claude-plugin/marketplace.json, source ./plugins/lcards:
 *     claude.ai and Claude Code add it as snootched/lcards). Built for the stable docs
 *     channel; rebuilt in the release steps after the stable bump, checked on stable versions by
 *     tests/docs/user-skill.test.js.
 *
 * Published on the docs site (docs:build) and attached to each GitHub release.
 * Zipped with Python's zipfile module (no zip binary needed).
 */
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync, readFileSync, readdirSync, copyFileSync, cpSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { materialById, materialEntries, skillNoticesMarkdown } from './lib/third-party-material.js';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { getSchemaEntries } from './lib/card-schemas.js';
import { buildSchemaSet } from './lib/schema-publish.js';
import { buildRegistries } from './lib/registries.js';
import { SECTIONS, cleanMarkdown, isRedirectStub } from './generate-llms-txt.js';
import { SITE_URL } from './release-lib.mjs';
import { loadHaLcars, renderVariables, renderThemes, renderGuide } from './lib/ha-lcars-reference.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name, fallback) => {
  const a = process.argv.slice(2).find(x => x.startsWith(`--${name}=`));
  return a ? resolve(a.slice(name.length + 3)) : join(ROOT, fallback);
};
const OUT = arg('out', 'doc/public/tools/lcards-skill.zip');
const PLUGIN_OUT = arg('plugin-out', 'doc/public/tools/lcards-plugin.zip');
const MARKETPLACE_OUT = arg('marketplace-out', 'doc/public/marketplace.json');
const PLUGIN_DIR = process.argv.some(a => a.startsWith('--plugin-dir=')) ? arg('plugin-dir', '') : null;
if (PLUGIN_DIR && (process.env.DOCS_BASE ?? '/') !== '/') {
  console.error('❌ --plugin-dir builds the stable channel: unset DOCS_BASE');
  process.exit(1);
}
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const { version } = pkg;

const work = mkdtempSync(join(tmpdir(), 'lcards-skill-'));
const skill = join(work, 'lcards');
const write = (rel, text) => {
  const file = join(skill, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
};

// SKILL.md, stamped with the version it was built for.
const skillMd = readFileSync(join(ROOT, 'skills/lcards/SKILL.md'), 'utf8');
// This docs channel's site (gallery pictures) and its preview page (Preview Your YAML).
const docsUrl = `${SITE_URL}${process.env.DOCS_BASE ?? '/'}`;
const previewUrl = `${docsUrl}getting-started/preview.html`;
write('SKILL.md', skillMd.replace(/\n# LCARdS\n/, `\n# LCARdS\n\n<!-- Built for LCARdS ${version} -->\n`)
  .replaceAll('__PREVIEW_URL__', previewUrl).replaceAll('__DOCS_URL__', docsUrl));

// Hand-written references (the feature catalogue), next to the generated ones.
const handRefs = join(ROOT, 'skills/lcards/references');
for (const name of readdirSync(handRefs).filter(f => f.endsWith('.md'))) {
  write(`references/${name}`, readFileSync(join(handRefs, name), 'utf8'));
}

// Schemas and registries.
const { files, index } = buildSchemaSet(getSchemaEntries(), { version });
index.registries = { file: 'registries.json' };
// Schema files are written indented (one key per line), so Claude can grep a key and read
// just that range; one compact line per file was cut off or loaded whole (2026-12-02). Each
// entry's `bytes` is the size of the file written here, and `docs` its user docs page.
const schemaText = new Map([...files].map(([rel, doc]) => [rel, JSON.stringify(doc, null, 1)]));
/** The docs page for a card, view or strategy, relative to references/. */
function docsPageFor(group, tag) {
  const tries = group === 'strategies'
    ? [['lcars-shell', 'lcars-shell-picard'].includes(tag) ? 'getting-started/dashboard-strategies.md' : 'getting-started/section-strategies.md']
    : [tag.replace(/^lcards-/, '').replace(/-card$/, ''), tag.replace(/^lcards-/, ''), `${tag.replace(/^lcards-/, '').replace(/-card$/, '')}-card`]
        .map((name) => `cards/${name}/index.md`)
        // (a card of the weather console has its page in that section, not a folder of its own)
        .concat([`cards/weather-console/${tag.replace(/^lcards-/, '')}.md`]);
  const hit = tries.find((t) => existsSync(join(ROOT, 'doc', t)));
  if (!hit) throw new Error(`build-user-skill: no docs page for ${tag} (tried ${tries.join(', ')})`);
  return `docs/${hit}`;
}
for (const group of ['cards', 'views', 'strategies']) {
  for (const [tag, entry] of Object.entries(index[group] ?? {})) {
    entry.docs = docsPageFor(group, tag);
    if (schemaText.has(entry.file)) entry.bytes = Buffer.byteLength(schemaText.get(entry.file));
  }
}
for (const entry of Object.values(index.shared ?? {})) {
  if (schemaText.has(entry.file)) entry.bytes = Buffer.byteLength(schemaText.get(entry.file));
}
// The committed plugin tree keeps its old date when the schemas haven't changed, so a
// rebuild with nothing new leaves the folder as it is.
const indexFile = PLUGIN_DIR && join(PLUGIN_DIR, 'skills/lcards/references/schema/index.json');
if (indexFile && existsSync(indexFile)) {
  const old = JSON.parse(readFileSync(indexFile, 'utf8'));
  if (JSON.stringify({ ...old, generated_at: null }) === JSON.stringify({ ...index, generated_at: null })) index.generated_at = old.generated_at;
}
write('references/schema/index.json', JSON.stringify(index, null, 1));
for (const [rel, text] of schemaText) write(`references/schema/${rel}`, text);
write('references/schema/registries.json', JSON.stringify(await buildRegistries(), null, 1));

// User docs, cleaned (frontmatter, Vue components and anchors removed; file includes inlined).
let pages = 0;
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.md') ? [join(dir, e.name)] : []);
for (const [folder, , inFull] of SECTIONS) {
  if (!inFull) continue;
  for (const file of walk(join(ROOT, 'doc', folder))) {
    if (isRedirectStub(readFileSync(file, 'utf8'))) continue;
    write(`references/docs/${relative(join(ROOT, 'doc'), file)}`, cleanMarkdown(readFileSync(file, 'utf8')) + '\n');
    pages++;
  }
}

// Gallery dashboards.
const galleryDir = join(ROOT, 'doc/gallery/dashboards');
for (const name of readdirSync(galleryDir).filter(f => f.endsWith('.yaml'))) {
  write(`references/gallery/${name}`, readFileSync(join(galleryDir, name), 'utf8'));
}

// HA-LCARS: rendered from the committed snapshot.
const haLcars = loadHaLcars();
write('references/ha-lcars/variables.md', renderVariables(haLcars.snapshot));
write('references/ha-lcars/themes.md', renderThemes(haLcars.snapshot));
write('references/ha-lcars/guide.md', renderGuide(haLcars.snapshot, haLcars.guide));

// UIX docs pages, each with a visible credit (CC BY 4.0 section 3(a): the creator, the
// copyright notice, the licence link, and what was changed), and UIX's licence files
// next to them, verbatim.
const uixDir = join(ROOT, 'scripts/data/uix');
const uix = JSON.parse(readFileSync(join(uixDir, 'meta.json'), 'utf8'));
const uixMaterial = materialById('uix-docs');
for (const page of uix.pages) {
  const { site, commit, date } = uix.source;
  const url = `${site}${page.replace(/(index)?\.md$/, '')}`;
  const depth = '../'.repeat(page.split('/').length - 1);
  write(`references/uix/${page}`,
    `> **From the [UI eXtension (UIX) documentation](${url})** by ${uixMaterial.authors} (commit \`${commit.slice(0, 7)}\`, ${date}).\n` +
    `> The prose is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); the code examples under the [MIT License](${uix.source.repo}/blob/master/LICENSE.txt), ${uixMaterial.copyright.join(', ')}.\n` +
    `> Changed for the LCARdS skill: ${uixMaterial.changes.replace(/^./, c => c.toLowerCase())} Licence texts: [${depth}LICENSE.txt](${depth}LICENSE.txt), [${depth}docs-LICENSE.md](${depth}docs-LICENSE.md) and THIRD_PARTY_NOTICES.md at the top of the skill.\n\n` +
    readFileSync(join(uixDir, page), 'utf8'));
}
for (const name of ['LICENSE.txt', 'docs-LICENSE.md']) write(`references/uix/${name}`, readFileSync(join(uixDir, name), 'utf8'));
write('references/ha-lcars/LICENSE', readFileSync(join(ROOT, 'scripts/data/ha-lcars/LICENSE'), 'utf8'));

// Every third-party entry the skill ships, with its licence texts.
write('THIRD_PARTY_NOTICES.md', skillNoticesMarkdown());

// The checker.
mkdirSync(join(skill, 'scripts'), { recursive: true });
execFileSync(process.execPath, [join(ROOT, 'scripts/build-validator.js'), `--out=${join(skill, 'scripts/lcards-validate.mjs')}`], { stdio: 'ignore' });
// The starter tool: astrometrics starters as card YAML, settings linked to entities included.
execFileSync(process.execPath, [join(ROOT, 'scripts/build-validator.js'), `--entry=${join(ROOT, 'scripts/lcards-starter.mjs')}`, `--out=${join(skill, 'scripts/lcards-starter.mjs')}`], { stdio: 'ignore' });
// The preview link maker, pointed at this docs channel's preview page.
for (const name of ['lcards-preview-link.mjs', 'lcards-preview-link.py']) {
  writeFileSync(join(skill, 'scripts', name), readFileSync(join(ROOT, 'skills/lcards/scripts', name), 'utf8')
    .replaceAll('__PREVIEW_URL__', previewUrl));
}

const zipDir = (cwd, out, ...entries) => {
  mkdirSync(dirname(out), { recursive: true });
  rmSync(out, { force: true });
  execFileSync('python3', ['-m', 'zipfile', '-c', out, ...entries], { cwd });
};
const shown = (file) => file.startsWith(ROOT) ? relative(ROOT, file) : file;

// The skill zip: lcards/SKILL.md at the top (claude.ai upload, ~/.claude/skills/).
if (!PLUGIN_DIR) zipDir(work, OUT, 'lcards');

// The Claude Code plugin: plugin root at the top of the zip, the skill under skills/.
const description = 'Writes, fixes and explains LCARdS configuration for Home Assistant: every card option, built-in name and docs page for this LCARdS version, the HA-LCARS theme and UIX references, and the config checker (run automatically on LCARdS YAML Claude writes).';
const plugin = join(work, 'plugin');
mkdirSync(join(plugin, '.claude-plugin'), { recursive: true });
mkdirSync(join(plugin, 'skills'), { recursive: true });
cpSync(skill, join(plugin, 'skills/lcards'), { recursive: true });
// Plugin-only parts: the hook that runs the checker, and the slash commands.
for (const part of ['hooks', 'commands']) cpSync(join(ROOT, 'skills/lcards/plugin', part), join(plugin, part), { recursive: true });
writeFileSync(join(plugin, '.claude-plugin/plugin.json'), JSON.stringify({
  name: 'lcards',
  displayName: 'LCARdS',
  version,
  description,
  author: { name: pkg.author },
  homepage: SITE_URL,
  repository: 'https://github.com/snootched/lcards',
  license: pkg.license,
  keywords: ['home-assistant', 'lcars', 'ha-lcars', 'lovelace', 'dashboard', 'star-trek', 'uix'],
  // shown by Anthropic's plugin directory (Claude Code ignores it)
  icon: './icon.png',
}, null, 2) + '\n');
copyFileSync(join(ROOT, 'custom_components/lcards/brand/icon@2x.png'), join(plugin, 'icon.png'));
writeFileSync(join(plugin, 'README.md'), `# LCARdS for Claude

The LCARdS skill as a Claude plugin, built for LCARdS ${version}. Claude uses it to write, fix and explain
[LCARdS](${SITE_URL}/) configuration for Home Assistant: LCARS-style cards, views and dashboards. It carries
every card option and built-in name for this version, the user docs, the dashboard gallery, the HA-LCARS
theme and UIX styling references, and the config checker.

- \`skills/lcards/\`: the skill (SKILL.md, references, scripts)
- \`hooks/\`: in Claude Code, runs the checker on any LCARdS YAML file Claude writes
- \`commands/\`: \`/lcards:check\`, \`/lcards:dashboard\` and \`/lcards:issue\`

## Credits

The skill includes documentation from other projects, with thanks to their authors:

${materialEntries('skill').map(m => `- **${m.name}** by ${m.authors} (${m.url}): ${m.license} (${m.license_url}).`).join('\n')}

Their licence texts, and what was changed, are in \`skills/lcards/THIRD_PARTY_NOTICES.md\`.

## What runs on your computer

The plugin is mostly text Claude reads. These parts run code, all with Node.js 20 or newer (Python for one), all offline.
Without Node.js the hook stays quiet and Claude checks keys against the references instead:

- **The hook** (Claude Code only): after Claude writes or edits a file, \`hooks/check-lcards-yaml.mjs\` looks at it. If it is a YAML
  file with LCARdS config, it runs the config checker on it and hands the result back to Claude: errors must be fixed, warnings are
  hints. Any other file is left alone. It reads only that file.
- **The config checker,** \`skills/lcards/scripts/lcards-validate.mjs\`: checks a YAML file against this version's schemas and
  built-in names. Claude runs it on each draft (and \`/lcards:check\` on a file you name). It reads the file and prints a report.
- **The starter tool,** \`skills/lcards/scripts/lcards-starter.mjs\`: prints the YAML of an astrometrics starter with your settings.
- **The preview link,** \`skills/lcards/scripts/lcards-preview-link.mjs\` (or \`.py\`): builds a link to the docs site's preview
  page with your YAML packed into the part after \`#\`, which browsers never send to a server; it can also write a small HTML file
  that opens the link.

None of them connect to the internet, install anything, or read files you didn't point them at. The checker and starter tool are
built from the LCARdS sources in one file each (they include the YAML and JSON Schema libraries they use; their licences are at
the top of each file). In claude.ai these run in Claude's code execution sandbox, not on your computer. The only network use is
Claude itself opening links to the LCARdS docs site (gallery pictures, docs pages) when your settings allow it. No data about you
or your setup is sent anywhere.

## Install

- **claude.ai:** **Plugins**, then **Add**, **Marketplace**, **Repository**: \`snootched/lcards\`. Install **lcards** from it.
- **Claude Code:**

  \`\`\`
  /plugin install lcards --marketplace snootched/lcards
  \`\`\`

  On an older Claude Code: \`/plugin marketplace add snootched/lcards\`, then \`/plugin install lcards@lcards\`.
- **claude.ai without the marketplace:** upload \`lcards-plugin.zip\` under **Plugins** (**Add**, then **Upload plugin**), or \`lcards-skill.zip\` as a custom skill (no slash commands). Both are on the docs site and each release.

More, including updates and the dev channel: ${SITE_URL}/getting-started/ai-assistance

This folder is generated by \`scripts/build-user-skill.js\` in https://github.com/snootched/lcards; don't edit it by hand.
`);
const PLUGIN_ENTRIES = ['.claude-plugin', 'skills', 'hooks', 'commands', 'icon.png', 'README.md'];
if (PLUGIN_DIR) {
  // it replaces the folder: only ever one that holds a plugin (or nothing yet)
  if (relative(PLUGIN_DIR, ROOT) === '' || !relative(PLUGIN_DIR, ROOT).startsWith('..') ||
      (existsSync(PLUGIN_DIR) && readdirSync(PLUGIN_DIR).length && !existsSync(join(PLUGIN_DIR, '.claude-plugin/plugin.json')))) {
    console.error(`❌ --plugin-dir=${shown(PLUGIN_DIR)} is not a plugin folder; refusing to replace it`);
    process.exit(1);
  }
  rmSync(PLUGIN_DIR, { recursive: true, force: true });
  mkdirSync(PLUGIN_DIR, { recursive: true });
  for (const e of PLUGIN_ENTRIES) cpSync(join(plugin, e), join(PLUGIN_DIR, e), { recursive: true });
  rmSync(work, { recursive: true, force: true });
  console.log(`✅ Wrote ${shown(PLUGIN_DIR)} (the plugin for LCARdS ${version}, unpacked)`);
  process.exit(0);
}
zipDir(plugin, PLUGIN_OUT, ...PLUGIN_ENTRIES);

// The marketplace for this docs channel, pointing at the channel's own plugin zip.
// No entry version: plugin.json owns it (users update when the LCARdS version changes).
const base = process.env.DOCS_BASE ?? '/';
const channel = base === '/' ? '' : base === '/dev/' ? '-dev' : `-${base.split('/')[2]}`;
mkdirSync(dirname(MARKETPLACE_OUT), { recursive: true });
writeFileSync(MARKETPLACE_OUT, JSON.stringify({
  name: `lcards${channel}`,
  description: `LCARdS for Claude Code${channel ? ` (${channel.slice(1)} channel)` : ''}: the LCARdS skill for writing and checking LCARS-style Home Assistant dashboards.`,
  owner: { name: pkg.author, url: SITE_URL },
  plugins: [{
    name: 'lcards',
    description,
    source: { source: 'archive', url: `${SITE_URL}${base}tools/lcards-plugin.zip` },
  }],
}, null, 2) + '\n');

rmSync(work, { recursive: true, force: true });
console.log(`✅ Wrote ${shown(OUT)} (${(statSync(OUT).size / 1024).toFixed(0)} KB: ${files.size} schema files, ${pages} docs pages, LCARdS ${version})`);
console.log(`✅ Wrote ${shown(PLUGIN_OUT)} and ${shown(MARKETPLACE_OUT)} (marketplace lcards${channel})`);
