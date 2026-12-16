#!/usr/bin/env node
/**
 * docs-deploy.mjs - merge one docs channel's build into the published site tree.
 *
 * The docs site holds three kinds of channel (see reports/ai-readiness-plan.md, step 3):
 *   latest   the site root: the stable line, rebuilt on every push to main
 *   dev      /dev/: the dev branch, rebuilt on every push to dev
 *   archive  /v/<version>/: a stable release, built once and then frozen
 *
 * The tree lives on the `gh-pages` branch; .github/workflows/docs.yml checks it out,
 * runs this, commits, and publishes the whole tree to GitHub Pages. Each channel
 * replaces only its own part:
 *   latest   everything at the root except v/, dev/ and versions.json
 *   dev      dev/
 *   archive  v/<version>/ (refuses to overwrite one that exists), then prunes v/ to
 *            the newest --keep versions
 *
 * Shared files at the root, kept as the union of every channel's (a deploy adds what's
 * missing and never deletes):
 *   - card assets: the LCARdS bundle loads MSD SVGs, built-in drawings, sounds, fonts and images from the
 *     root-absolute /lcards/ path (where HA serves them), so every channel's demos read
 *     the root's lcards/{msd,svg,sounds,fonts,images};
 *   - release pictures: a GitHub release body links /releases/<version>/<picture> at
 *     the site root, also for a dev pre-release whose docs live under /dev/.
 *
 * Retired and refreshed files (RETIRED_FILES, REFRESHED_FILES): the shared union never
 * deletes or replaces, so files LCARdS stopped shipping would stay published and files
 * changed in place would keep their old copy at the root. Every deploy deletes the
 * retired ones from every channel (the root, dev/ and each v/<version>/, archives
 * included), and copies the refreshed ones from the build over the root's.
 *
 * /versions.json (read by the docs' VersionSwitcher/VersionBanner):
 *   { "latest": "<root version>", "dev": "<dev version>", "versions": [newest first] }
 *
 * Usage:
 *   node scripts/docs-deploy.mjs --site=<gh-pages checkout> --build=<vitepress dist> \
 *        --channel=latest|dev|archive --version=<package.json version> [--keep=3] [--force]
 */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, mkdtempSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { compareVersions } from './release-lib.mjs';

/** Root entries a `latest` deploy leaves alone. */
const KEEP_AT_ROOT = new Set(['v', 'dev', 'versions.json', '.git']);
/** Asset folders under lcards/ that are kept as a union across channels. */
export const SHARED_ASSET_DIRS = ['msd', 'sounds', 'fonts', 'images', 'svg'];

/** Root-relative folders kept as a union: card assets, and each release's picture folder. */
export function sharedDirs(root) {
  const dirs = SHARED_ASSET_DIRS.map(d => join('lcards', d));
  const releases = join(root, 'releases');
  if (existsSync(releases)) {
    for (const ent of readdirSync(releases, { withFileTypes: true })) {
      if (ent.isDirectory()) dirs.push(join('releases', ent.name));
    }
  }
  return dirs;
}
/**
 * Files no longer published, relative to a channel's root (2026-12: fonts whose
 * licence LCARdS can't confirm, and the old file names of the two Pixel Sagas fonts).
 * Keep the list: an older build (a stable root deployed from main before the release)
 * would otherwise bring them back.
 */
export const RETIRED_FILES = [
  'microgramma_d_extended_bold.otf', 'microgramma_regular.ttf', 'jeffries.ttf',
  'swiss_911_compressed_regular.otf', 'square_721_extended_bold.otf',
  'eurostile_regular.ttf', 'eurostile_oblique.otf',
  'galaxy_regular.otf', 'millenium_extended_bold.otf', 'sonic_extra_bold.otf',
  'crilleetee_regular.ttf', 'handel_gothic_d_regular.ttf',
  'changeling_light_regular.ttf', 'context_ultra_condensed.ttf',
  'stellar_regular.ttf', 'rain_tungsten_medium.ttf',
  'federation_regular.ttf', 'klingontng_regular.ttf', 'romulan_regular.ttf', 'tholian_regular.ttf',
  'fabrini_bold.ttf', 'tellarite-opad.ttf', 'trekarrowcaps-eyx9.ttf',
].map(f => `lcards/fonts/${f}`);

/**
 * Shared files changed in place: the build's copy replaces the root's (2026-12: the
 * bring-your-own font stylesheets, which now load the user's copy or Antonio, the two
 * Pixel Sagas stylesheets, and Antonio's WOFF2/WOFF rebuilt with the official metrics).
 */
export const REFRESHED_FILES = [
  'lcards_microgramma', 'lcards_microgramma_regular', 'lcards_jeffries', 'lcards_swiss_911',
  'lcards_sqaure_721', 'lcards_eurostile', 'lcards_eurostile_oblique', 'lcards_galaxy',
  'lcards_millenium_extended_bold', 'lcards_sonic', 'lcards_crillee', 'lcards_handel_gothic',
  'lcards_changeling', 'lcards_context_ultra_condensed', 'lcards_stellar', 'lcards_tungsten',
  'lcards_federation', 'lcards_klingon', 'lcards_romulan', 'lcards_tholian', 'lcards_fabrini',
  'lcards_tellarite', 'lcards_trekarrowcaps', 'lcards_antonio',
].map(k => `lcards/fonts/${k}.css`).concat([
  'lcards/fonts/antonio-variablefont_wght-webfont.woff2',
  'lcards/fonts/antonio-variablefont_wght-webfont.woff',
]);

/** Delete RETIRED_FILES from every channel; returns how many were removed. */
export function removeRetired(site) {
  const roots = [site, join(site, 'dev'), ...archivedVersions(site).map(v => join(site, 'v', v))];
  let removed = 0;
  for (const root of roots) {
    for (const file of RETIRED_FILES) {
      const path = join(root, file);
      if (existsSync(path)) { rmSync(path, { force: true }); removed++; }
    }
  }
  return removed;
}

/**
 * A build from after the font change: it ships lcards/fonts/fonts.json. Only such a
 * build refreshes the root; an older one (main before the release) must not put the
 * old stylesheets back.
 */
export const refreshesShared = (build) => existsSync(join(build, 'lcards/fonts/fonts.json'));

/** Copy REFRESHED_FILES from `from` (a newer build or the stashed root) over the root's copies; returns how many. */
export function refreshShared(from, site) {
  if (!refreshesShared(from)) return 0;
  let refreshed = 0;
  for (const file of REFRESHED_FILES) {
    const src = join(from, file);
    if (!existsSync(src)) continue;
    mkdirSync(dirname(join(site, file)), { recursive: true });
    cpSync(src, join(site, file));
    refreshed++;
  }
  return refreshed;
}

// A version is about 157 MB and GitHub Pages serves at most 1 GB: the root (~172 MB),
// /dev/ (~157 MB) and 3 versions leave room for growth. Archives keep their own copies
// of images and the card bundle (they change between versions), so each is a full build.
export const DEFAULT_KEEP = 3;

const isStable = (v) => /^\d{4}\.\d{2}\.\d+$/.test(v) || /^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(v);

/** Copy files from `src` into `dest` that `dest` doesn't have yet (recursive). */
export function copyMissing(src, dest) {
  if (!existsSync(src)) return 0;
  let added = 0;
  for (const ent of readdirSync(src, { withFileTypes: true })) {
    const s = join(src, ent.name);
    const d = join(dest, ent.name);
    if (ent.isDirectory()) {
      added += copyMissing(s, d);
    } else if (!existsSync(d)) {
      mkdirSync(dest, { recursive: true });
      cpSync(s, d);
      added++;
    }
  }
  return added;
}

/** Add a build's shared files (card assets, release pictures) to the root (never removes any). */
function unionShared(build, site) {
  let added = 0;
  for (const dir of sharedDirs(build)) added += copyMissing(join(build, dir), join(site, dir));
  return added;
}

/** Archived versions on the site, newest first. */
export function archivedVersions(site) {
  const v = join(site, 'v');
  if (!existsSync(v)) return [];
  return readdirSync(v, { withFileTypes: true })
    .filter(e => e.isDirectory())
    .map(e => e.name)
    .sort((a, b) => compareVersions(b, a));
}

/**
 * Merge a build into the site tree.
 * @param {{site: string, build: string, channel: 'latest'|'dev'|'archive', version: string, keep?: number, force?: boolean}} opts
 * @returns {{versions: object, pruned: string[], assetsAdded: number, retired: number, refreshed: number}}
 */
export function deploy({ site, build, channel, version, keep = DEFAULT_KEEP, force = false }) {
  if (!existsSync(join(build, 'index.html'))) throw new Error(`${build} is not a docs build (no index.html)`);
  if (!version) throw new Error('--version is required');
  mkdirSync(site, { recursive: true });
  if (channel !== 'latest' && !existsSync(join(site, 'index.html'))) {
    throw new Error('The site has no root yet: deploy the latest channel (main) first.');
  }

  let assetsAdded = 0;
  let pruned = [];
  if (channel === 'latest') {
    // Keep the other channels' shared files: stash them, replace the root, merge back.
    const stash = mkdtempSync(join(tmpdir(), 'lcards-shared-'));
    const stashed = sharedDirs(site);
    for (const dir of stashed) {
      const from = join(site, dir);
      if (existsSync(from)) cpSync(from, join(stash, dir), { recursive: true });
    }
    for (const name of readdirSync(site)) {
      if (!KEEP_AT_ROOT.has(name)) rmSync(join(site, name), { recursive: true, force: true });
    }
    for (const name of readdirSync(build)) {
      if (KEEP_AT_ROOT.has(name)) throw new Error(`The root build contains reserved path ${name}/`);
      cpSync(join(build, name), join(site, name), { recursive: true });
    }
    for (const dir of stashed) assetsAdded += copyMissing(join(stash, dir), join(site, dir));
    // An older root build put back old copies of files changed in place: keep the newer ones
    if (!refreshesShared(build)) refreshShared(stash, site);
    rmSync(stash, { recursive: true, force: true });
  } else if (channel === 'dev') {
    rmSync(join(site, 'dev'), { recursive: true, force: true });
    cpSync(build, join(site, 'dev'), { recursive: true });
    assetsAdded = unionShared(build, site);
  } else if (channel === 'archive') {
    if (!isStable(version)) throw new Error(`Only stable releases are archived (got ${version})`);
    const dest = join(site, 'v', version);
    if (existsSync(dest) && !force) throw new Error(`v/${version}/ is already published and frozen (pass --force to replace it)`);
    rmSync(dest, { recursive: true, force: true });
    cpSync(build, dest, { recursive: true });
    assetsAdded = unionShared(build, site);
    pruned = archivedVersions(site).slice(keep);
    for (const v of pruned) rmSync(join(site, 'v', v), { recursive: true, force: true });
  } else {
    throw new Error(`Unknown channel ${channel} (latest, dev or archive)`);
  }

  const refreshed = refreshShared(build, site);
  const retired = removeRetired(site);

  const file = join(site, 'versions.json');
  const versions = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  if (channel === 'latest') versions.latest = version;
  if (channel === 'dev') versions.dev = version;
  versions.versions = archivedVersions(site);
  writeFileSync(file, JSON.stringify(versions, null, 2) + '\n');
  return { versions, pruned, assetsAdded, retired, refreshed };
}

function main() {
  const args = Object.fromEntries(process.argv.slice(2).map(a => {
    const [k, ...v] = a.replace(/^--/, '').split('=');
    return [k, v.length ? v.join('=') : true];
  }));
  for (const k of ['site', 'build', 'channel', 'version']) {
    if (!args[k]) {
      console.error(`Missing --${k}. Usage: node scripts/docs-deploy.mjs --site=<dir> --build=<dist> --channel=latest|dev|archive --version=<v> [--keep=3] [--force]`);
      process.exit(2);
    }
  }
  try {
    const { versions, pruned, assetsAdded, retired, refreshed } = deploy({
      site: resolve(args.site), build: resolve(args.build), channel: args.channel, version: args.version,
      keep: args.keep ? Number(args.keep) : DEFAULT_KEEP, force: !!args.force,
    });
    const where = { latest: '/', dev: '/dev/', archive: `/v/${args.version}/` }[args.channel];
    console.log(`Deployed ${args.version} to ${where}; versions.json: ${JSON.stringify(versions)}`);
    if (assetsAdded) console.log(`Root shared files (card assets, release pictures): ${assetsAdded} added for other channels`);
    if (pruned.length) console.log(`Pruned archived versions: ${pruned.join(', ')}`);
    if (refreshed) console.log(`Root shared files refreshed from this build: ${refreshed}`);
    if (retired) console.log(`Retired files removed from the site: ${retired}`);
  } catch (e) {
    console.error(`docs-deploy: ${e.message}`);
    process.exit(1);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
