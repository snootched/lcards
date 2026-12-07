#!/usr/bin/env node
/**
 * sync-voice-skin.js - snapshot the LCARdS Voice Skin's drawing kit for the docs preview
 * (doc/.vitepress/theme/VoiceSkinPreview.vue).
 *
 * The Kiosk Satellite voice skin plugin lives in its own repository
 * (lcards-ks-voice-skin). Its preview/ folder draws every frame, module and preset on a
 * canvas with the same sizes and rules as the Android plugin, so the docs run those
 * files as they are. This copies them into doc/.vitepress/theme/voice-skin/ with a
 * header naming the source commit; the copies are committed so docs builds stay
 * offline. Run it after changing the plugin's preview (`npm run sync:voice-skin`);
 * `--check` exits 1 when the committed copies differ from the source instead of writing.
 *
 * Reads a local checkout: ../lcards-ks-voice-skin, or --repo=<dir>.
 *
 * @third-party lcards-voice-skin: the plugin is Apache-2.0 (its LICENSE and NOTICE are
 * copied beside the snapshot); registered in scripts/data/third-party-material.json.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'doc/.vitepress/theme/voice-skin');
const FILES = ['kit.js', 'modules.js', 'frames.js', 'presets.js'];
const HEADER = '// Snapshot of lcards-ks-voice-skin/preview/';

const args = process.argv.slice(2);
const check = args.includes('--check');
const repo = resolve(ROOT, args.find((a) => a.startsWith('--repo='))?.slice(7) ?? '../lcards-ks-voice-skin');

/** The body of a snapshot file, without its header. */
const NOTE = '// Do not edit: change the plugin, then run npm run sync:voice-skin.\n' +
    '// @third-party lcards-voice-skin: from lcards-ks-voice-skin by Jason Weyermars (Apache-2.0); LICENSE and NOTICE beside this file.';
const body = (text) => text.replace(/^\/\/ Snapshot of lcards-ks-voice-skin\/preview\/.*\n/, '').replace(NOTE + '\n', '');

if (!existsSync(join(repo, 'preview', 'kit.js'))) {
    if (check) {
        console.log(`sync-voice-skin: no checkout at ${repo}; nothing to compare.`);
        process.exit(0);
    }
    console.error(`sync-voice-skin: no lcards-ks-voice-skin checkout at ${repo} (use --repo=<dir>).`);
    process.exit(1);
}

let commit = 'unknown';
try {
    commit = execFileSync('git', ['-C', repo, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
    const dirty = execFileSync('git', ['-C', repo, 'status', '--porcelain', 'preview'], { encoding: 'utf8' }).trim();
    if (dirty) commit += ' (with uncommitted changes)';
} catch { /* not a git checkout */ }

const stale = [];
mkdirSync(OUT_DIR, { recursive: true });
// The plugin's licence and notice, verbatim, next to the snapshot (.claude/rules/licensing.md).
for (const file of ['LICENSE', 'NOTICE']) {
    const source = readFileSync(join(repo, file), 'utf8');
    const out = join(OUT_DIR, file);
    if (existsSync(out) && readFileSync(out, 'utf8') === source) continue;
    stale.push(file);
    if (!check) writeFileSync(out, source);
}
for (const file of FILES) {
    const source = readFileSync(join(repo, 'preview', file), 'utf8');
    const out = join(OUT_DIR, file);
    const current = existsSync(out) ? readFileSync(out, 'utf8') : null;
    const next = `${HEADER}${file} at ${commit}.\n${NOTE}\n${source}`;
    // --check compares the code only; a write also refreshes the commit in the header.
    if (current !== null && (check ? body(current) === source : current === next)) continue;
    stale.push(file);
    if (!check) writeFileSync(out, next);
}

if (check) {
    if (stale.length) {
        console.error(`sync-voice-skin: out of date: ${stale.join(', ')}. Run npm run sync:voice-skin.`);
        process.exit(1);
    }
    console.log('sync-voice-skin: up to date.');
} else {
    console.log(stale.length ? `sync-voice-skin: wrote ${stale.join(', ')} from ${commit}.` : 'sync-voice-skin: already up to date.');
}
