/**
 * Spike runner: open an experiment page in headless Chromium (SwiftShader,
 * so frame costs are a pessimistic CPU bound), print window.__results and
 * save a screenshot.  node tools/astrometrics-spike/measure.mjs grid [query]
 */
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const [page = 'grid', query = '', shot = page] = process.argv.slice(2);
const outDir = new URL('../../reports/astrometrics-shots/', import.meta.url).pathname;
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: (process.env.GPU_ARGS ?? '--enable-unsafe-swiftshader --ignore-gpu-blocklist').split(' '), headless: process.env.HEADED !== '1' });
const p = await browser.newPage({ viewport: { width: 1300, height: 900 } });
p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log(m.type(), m.text().slice(0, 400)); });
p.on('pageerror', (e) => console.log('pageerror', e.message));
await p.goto(`http://localhost:4890/${page}.html${query ? `?${query}` : ''}`);
console.log('GL:', await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); const e = g?.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'n/a'; }));
await p.waitForFunction(() => window.__results !== undefined, null, { timeout: 120_000 });
console.log(JSON.stringify(await p.evaluate(() => window.__results), null, 1));
await p.screenshot({ path: `${outDir}${shot}.png`, fullPage: true });
await browser.close();
