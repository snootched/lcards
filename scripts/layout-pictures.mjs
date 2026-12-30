#!/usr/bin/env node
/**
 * layout-pictures.mjs - render the Layout Studio's starter pictures.
 *
 *   npm run layout:pictures [id ...] [-- --headed] [-- --no-theme]
 *
 * Each layout starter (src/core/layout-starters/) is built with its default
 * answers (the weather console with the catalogue's layers, which the harness
 * serves as sample pictures, never from a provider) and rendered as a layout
 * card on the browser harness (tests/browser/serve.mjs, the built bundle: run
 * `npm run build` first), with a pinned date and seed and reduced motion, so a
 * re-run gives the same picture. Output:
 * src/assets/images/layout-studio/starter-<id>.webp (480x270; the build copies
 * it to custom_components/lcards/images/, served at /lcards/images/layout-studio/;
 * written there too so no rebuild is needed). The Studio's Starters tab shows
 * them; tests/docs/layout-starters.test.js fails when one is missing.
 *
 * Rendered in the picture theme (scripts/data/picture-theme.json).
 */
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
import { LAYOUT_STARTERS, layoutStarterParams } from '../src/core/layout-starters/index.js';
import { loadPictureTheme, applyThemeVars } from './lib/picture-render.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'src/assets/images/layout-studio');
const SERVED = join(ROOT, 'custom_components/lcards/images/layout-studio');
const PORT = 4881;
const WIDTH = 1280, HEIGHT = 720;
const NOW = Date.UTC(2026, 9, 31, 17, 0, 0);
const GPU_FLAGS = ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan'];

const args = process.argv.slice(2);
const headed = args.includes('--headed');
const noTheme = args.includes('--no-theme');
const only = args.filter((a) => !a.startsWith('--'));

// the catalogue as the weather layer service gives it
const raw = JSON.parse(readFileSync(join(ROOT, 'custom_components/lcards/weather_layers/catalogue.json'), 'utf8'));
const catalogue = { layers: Object.fromEntries(Object.entries(raw.layers).map(([id, l]) => [id, { ...l, sources: l.sources ?? [l], source: (l.sources ?? [l])[0].source }])) };

/** What a starter is asked for in its picture, where its default answers would show an empty place */
const ANSWERS = {
  weather_console: { places: [{ latitude: 43.7, longitude: -79.4, name: 'Toronto', weather: 'weather.picture' }, { latitude: 49.3, longitude: -123.1, name: 'Vancouver', weather: 'weather.picture' }] }
};
/** The weather of those places */
const STATES = { 'weather.picture': { state: 'partlycloudy', attributes: { friendly_name: 'Toronto', temperature: 12, temperature_unit: '\u00b0C', humidity: 64, wind_speed: 18, wind_bearing: 240, wind_speed_unit: 'km/h', pressure: 1014, pressure_unit: 'hPa', supported_features: 3, sample_days: [['partlycloudy', 13, 6], ['rainy', 11, 5], ['sunny', 14, 4]] } } };

/** A starter's card for its picture: default answers but for ANSWERS, facing North America, filling the frame */
function pictureCard(starter) {
  const { card } = starter.build(layoutStarterParams(starter, { longitude: -95, latitude: 35, ...ANSWERS[starter.id] }), { catalogue });
  return { ...card, layout: { ...card.layout, height: `${HEIGHT}px` } };
}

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
  const server = spawn(process.execPath, [join(ROOT, 'tests/browser/serve.mjs'), String(PORT)], { stdio: 'ignore' });
  const base = `http://127.0.0.1:${PORT}`;
  try {
    await waitForServer(`${base}/harness.html`);
    const browser = await chromium.launch({
      headless: !headed,
      executablePath: existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined,
      args: GPU_FLAGS
    });
    const page = await browser.newPage({ viewport: { width: WIDTH + 40, height: HEIGHT + 40 } });
    const theme = noTheme ? null : loadPictureTheme();
    console.log(theme ? `theme: ${theme.name}` : 'theme: none (the harness default)');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    // the page's own date is the sample data's (its timers run on)
    await page.clock.setFixedTime(NOW);
    for (const starter of LAYOUT_STARTERS.filter((s) => !only.length || only.includes(s.id))) {
      const query = new URLSearchParams({ case: 'layout-card-children', width: String(WIDTH), height: String(HEIGHT), now: String(NOW), seed: '7', freeze: '1', weather: '1' });
      await page.goto(`${base}/harness.html?${query}`);
      await page.waitForFunction(() => window.__ready !== false, null, { timeout: 20_000 });
      if (theme) await applyThemeVars(page, theme.vars);
      await page.evaluate((states) => { for (const [id, st] of Object.entries(states)) window.__setState(id, st); }, STATES);
      await page.evaluate((c) => window.__reconfigure(c), pictureCard(starter));
      // a 3D card in the layout draws on demand: wait until it stops; a frame of plain cards only needs a moment
      const scene = await page.evaluate(() => !!document.querySelector('#mount > *')?.shadowRoot?.querySelector('lcards-astrometrics-card'));
      if (scene) await page.waitForTimeout(8000);
      await page.waitForTimeout(2500);
      const png = await page.locator('#mount').screenshot();
      const webp = await page.evaluate(async ({ b64, w, h }) => {
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        return canvas.toDataURL('image/webp', 0.85).split(',')[1];
      }, { b64: png.toString('base64'), w: 480, h: 270 });
      const name = `starter-${starter.id}.webp`;
      writeFileSync(join(OUT, name), Buffer.from(webp, 'base64'));
      writeFileSync(join(SERVED, name), Buffer.from(webp, 'base64'));
      const errors = (await page.evaluate(() => window.__errors)).filter((e) => !/favicon|SoundManager/.test(e));
      console.log(`${name}: ${Math.round(Buffer.from(webp, 'base64').length / 1024)} KB${errors.length ? `  errors: ${errors.join(' | ')}` : ''}`);
    }
    await browser.close();
  } finally {
    server.kill();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
