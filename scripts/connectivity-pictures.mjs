#!/usr/bin/env node
/**
 * connectivity-pictures.mjs - render the pictures the config panel's Connectivity tab
 * shows on its display style and Borg scene tiles.
 *
 *   npm run connectivity:pictures [name ...] [-- --headed]
 *
 * Each picture is the overlay (or a Borg scene) over the Bridge gallery dashboard on the
 * dev Home Assistant: the dashboard is pushed to the hidden `lcards-gallery` dashboard
 * (scripts/dashboard-shots.mjs --keep), opened with the sidebar hidden, the overlay shown
 * through window.lcards.connectionOverlay.showWith() or the scene started with
 * window.lcards.borg.assimilate(), and the viewport below the toolbar saved. The Borg
 * scenes run with reduced motion, which draws each scene's finished picture. Output:
 * src/assets/images/connectivity/<name>.webp (768 x 432; the build copies it to
 * custom_components/lcards/images/, served at /lcards/images/connectivity/; written there
 * too so no rebuild is needed). The tab shows them through connectivityPicture()
 * (src/panels/components/connectivity-tiles.js); tests/core/connectivity-tiles.test.js
 * fails when one is missing.
 *
 * Needs the dev Home Assistant (HA_URL, default http://localhost:8123) with a token in
 * $HA_TOKEN or .ha-token, a current `npm run build` and `magick`.
 */
import { mkdirSync, copyFileSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { launchChromium, newHAContext } from './lib/ha-browser.mjs';
import { CONNECTIVITY_PICTURES } from '../src/panels/components/connectivity-tiles.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'src/assets/images/connectivity');
const SERVED = join(ROOT, 'custom_components/lcards/images/connectivity');
const WIDTH = 1280, HEIGHT = 720;

const args = process.argv.slice(2);
const headed = args.includes('--headed');
const only = args.filter((a) => !a.startsWith('--'));

const borg = (canvas) => ({ borg: { intro: { canvas }, sound: 'none', fontSwap: true } });

/** How each picture is made: an overlay preview config, or the Borg intro's canvas settings */
const SOURCES = {
    // the default message, larger so it reads on a tile
    'mode-text': { overlay: { message: { mode: 'text', text: 'Connection Lost', size: 96 } } },
    'mode-card': {
        overlay: {
            message: { mode: 'card' },
            // a card large enough to read on a tile
            width: '880px',
            height: '200px',
            content: {
                type: 'custom:lcards-button',
                preset: 'lozenge',
                text: { name: { content: 'SUBSPACE LINK LOST', show: true, font_size: 64 } },
                style: { card: { color: { background: { default: 'var(--lcars-red)' } } } },
            },
        },
    },
    'mode-borg': borg({ scene: 'tendrils' }),
    'scene-tendrils': borg({ scene: 'tendrils' }),
    // part of the dashboard taken: the settled frame of the whole screen is the ending
    'scene-assault': borg({ scene: 'assault', extent: 'part', portion: 70, backdrop: 'mixed' }),
    'scene-queen': borg({ scene: 'queen' }),
};

const missing = CONNECTIVITY_PICTURES.filter((n) => !SOURCES[n]);
if (missing.length) throw new Error(`no source for ${missing.join(', ')}`);

const token = (process.env.HA_TOKEN ?? readFileSync(join(ROOT, '.ha-token'), 'utf8')).trim();

// The Bridge dashboard on the hidden gallery dashboard, kept there for the shots
execFileSync('node', ['scripts/dashboard-shots.mjs', 'doc/gallery/dashboards/bridge.yaml', '--keep', `--out=${join(tmpdir(), 'lcards-connectivity-shots')}`], { cwd: ROOT, stdio: 'inherit' });

mkdirSync(OUT, { recursive: true });
mkdirSync(SERVED, { recursive: true });
const browser = await launchChromium({ headless: !headed });
try {
    for (const name of CONNECTIVITY_PICTURES) {
        if (only.length && !only.includes(name)) continue;
        const source = SOURCES[name];
        const ctx = await newHAContext(browser, token, { width: WIDTH, height: HEIGHT + 80 });
        const page = await ctx.newPage();
        if (source.borg) await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto('/lcards-gallery/0');
        await page.waitForFunction(() => !!window.lcards?.core?.themeManager, null, { timeout: 30_000 });
        await page.waitForTimeout(4000);
        // the toolbar's height: the picture starts under it
        const top = await page.evaluate(() => {
            const find = (root, tag) => { for (const el of root.querySelectorAll('*')) { if (el.localName === tag) return el; if (el.shadowRoot) { const f = find(el.shadowRoot, tag); if (f) return f; } } return null; };
            const bar = find(document, 'hui-root')?.shadowRoot?.querySelector('.toolbar, .header, app-header');
            return Math.ceil(bar?.getBoundingClientRect().bottom ?? 56);
        });
        if (source.overlay) {
            await page.evaluate((cfg) => window.lcards.connectionOverlay.showWith(cfg), source.overlay);
            await page.waitForTimeout(2500);
        } else {
            // not awaited: assimilate() resolves only once the intro is dismissed
            await page.evaluate((opts) => { window.lcards.borg.assimilate(opts); }, source.borg);
            await page.waitForTimeout(9000);
        }
        const png = join(tmpdir(), `lcards-connectivity-${name}.png`);
        await page.screenshot({ path: png, clip: { x: 0, y: top, width: WIDTH, height: HEIGHT } });
        const webp = join(OUT, `${name}.webp`);
        execFileSync('magick', [png, '-resize', '768x432!', '-quality', '82', webp]);
        copyFileSync(webp, join(SERVED, `${name}.webp`));
        rmSync(png);
        // put the page back: hide the overlay, end the assimilation
        await page.evaluate(async () => {
            window.lcards.connectionOverlay?.hide?.();
            const bam = window.lcards.core.borgAssimilationManager;
            if (bam?.isAssimilated) await bam.deassimilate({ withOutro: false, sound: 'none' });
        }).catch(() => {});
        await ctx.close();
        console.log(`wrote ${webp}`);
    }
} finally {
    await browser.close();
}
