#!/usr/bin/env node
/**
 * chart-type-pictures.mjs - render the Chart Studio's chart type pictures: one small
 * chart per type, drawn from its sample (src/charts/chart-type-samples.js).
 *
 *   npm run chart:pictures [type | type--variant ...] [-- --headed]
 *
 * Each sample is mounted on the browser harness (tests/browser/serve.mjs, the built
 * bundle and its sample history: run `npm run build` first) as the chart fixture at
 * 356 x 200 (the card's least height) at 1.5x,
 * in the LCARS TNG theme's colours (the committed HA-LCARS snapshot), with a pinned seed and reduced motion (no draw-in animation), and screenshotted. The
 * sample history follows the clock, so a re-run draws slightly different lines. Output: src/assets/images/chart-types/<type>.webp, and <type>--<variant>.webp for a
 * variant other than the type's default (chart_variant) (320 x 180; the build
 * copies it to custom_components/lcards/images/, served at /lcards/images/chart-types/;
 * written there too so no rebuild is needed). The studio's type tiles show them;
 * tests/editor/chart-type-pictures.test.js fails when one is missing.
 */
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
import { chartPictures, chartTypeSampleConfig } from '../src/charts/chart-type-samples.js';
import { themeVars } from './lib/picture-render.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'src/assets/images/chart-types');
const SERVED = join(ROOT, 'custom_components/lcards/images/chart-types');
const PORT = 4882;
const WIDTH = 356, HEIGHT = 200, SCALE = 1.5; // the chart card is at least 200px tall
const OUT_W = 320, OUT_H = 180;
const GPU_FLAGS = ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan'];
/** Drawn in WebGL: give them longer to settle */
const GL = new Set(['bar3D', 'surface', 'scatter3D']);

const THEME = themeVars('LCARS TNG');
const args = process.argv.slice(2);
const headed = args.includes('--headed');
const only = args.filter((a) => !a.startsWith('--'));

async function waitForServer(url) {
    for (let i = 0; i < 50; i++) {
        try { if ((await fetch(url)).ok) return; } catch { /* not up yet */ }
        await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error(`server did not start at ${url}`);
}

async function main() {
    if (!existsSync(join(ROOT, 'custom_components/lcards/lcards.js'))) throw new Error('no bundle: run npm run build first');
    mkdirSync(OUT, { recursive: true });
    mkdirSync(SERVED, { recursive: true });
    // a type name picks the type and its variants; type--variant picks one
    const pictures = chartPictures().filter((p) => !only.length || only.includes(p.type) || only.includes(p.file.replace(/\.webp$/, '')));
    const server = spawn(process.execPath, [join(ROOT, 'tests/browser/serve.mjs'), String(PORT)], { stdio: 'ignore' });
    const base = `http://127.0.0.1:${PORT}`;
    try {
        await waitForServer(`${base}/harness.html`);
        const browser = await chromium.launch({
            headless: !headed,
            executablePath: existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined,
            args: GPU_FLAGS,
        });
        const page = await browser.newPage({ viewport: { width: WIDTH + 40, height: HEIGHT + 80 }, deviceScaleFactor: SCALE });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        for (const { type, variant, file } of pictures) {
            // the chart fixture at the picture's size, given the sample's config (the sample
            // history follows the clock: the chart's window ends now)
            await page.goto(`${base}/harness.html?${new URLSearchParams({ case: 'chart-line', seed: '7', freeze: '1', width: String(WIDTH), height: String(HEIGHT) })}`);
            await page.waitForFunction(() => window.__ready === true, null, { timeout: 20_000 });
            await page.evaluate(({ config, vars }) => {
                const mount = /** @type {HTMLElement} */ (document.getElementById('mount'));
                mount.id = 'picture';
                mount.style.background = '#000';
                // the LCARS TNG theme's colours, as on the card picker's chart picture
                for (const [name, value] of Object.entries(vars)) mount.style.setProperty(`--${name}`, value);
                window.__reconfigure(config);
            }, { config: chartTypeSampleConfig(type, variant), vars: THEME });
            await page.waitForTimeout(300);
            // drawn: the card has its data and ECharts has something on screen
            await page.waitForFunction(() => {
                const card = /** @type {any} */ (document.querySelector('#picture lcards-chart'));
                return !!card?._dataArrived && !!card?._chart?.chart;
            }, null, { timeout: 20_000 });
            await page.waitForTimeout(GL.has(type) ? 2500 : 800);
            const png = await page.locator('#picture').screenshot();
            const webp = await page.evaluate(async ({ b64, w, h }) => {
                const img = new Image();
                img.src = `data:image/png;base64,${b64}`;
                await img.decode();
                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
                ctx.imageSmoothingQuality = 'high';
                ctx.drawImage(img, 0, 0, w, h);
                return canvas.toDataURL('image/webp', 0.82).split(',')[1];
            }, { b64: png.toString('base64'), w: OUT_W, h: OUT_H });
            writeFileSync(join(OUT, file), Buffer.from(webp, 'base64'));
            writeFileSync(join(SERVED, file), Buffer.from(webp, 'base64'));
            const errors = (await page.evaluate(() => window.__errors)).filter((e) => !/favicon|SoundManager/.test(e));
            console.log(`${file}: ${Math.round(Buffer.from(webp, 'base64').length / 1024)} KB${errors.length ? `  errors: ${errors.join(' | ')}` : ''}`);
        }
        await browser.close();
    } finally {
        server.kill();
    }
}

main().catch((e) => { console.error(e); process.exit(1); });
