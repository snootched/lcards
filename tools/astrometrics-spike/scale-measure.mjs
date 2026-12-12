/**
 * E10 spike runner: jitter, depth and frame cost per mode, plus a screenshot
 * of every view per mode, on the real GPU.
 *   node tools/astrometrics-spike/scale-measure.mjs [outDir] [modes] [views]
 */
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const [outDir = 'tmp/e10', modes = 'naive,rtc,nested,logdepth', views = 'galaxy,sector,system,earth,station'] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan'] });
const p = await browser.newPage({ viewport: { width: 1280, height: 754 } });
p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log(m.type(), m.text().slice(0, 300)); });
p.on('pageerror', (e) => console.log('pageerror', e.message));
const results = {};
for (const mode of modes.split(',')) {
  await p.goto(`http://localhost:4890/scale.html?mode=${mode}&view=galaxy`);
  await p.waitForFunction(() => window.__scale?.ready(), null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  const r = (results[mode] = { bench: [] });
  if (mode === 'nested') {
    r.jitter = await p.evaluate(() => window.__scale.jitter());
    r.depth = await p.evaluate(() => window.__scale.depth('station'));
    r.rebase = await p.evaluate(() => window.__scale.rebaseJump());
  }
  for (const v of views.split(',')) {
    r.bench.push(await p.evaluate((v) => window.__scale.bench(v), v));
    await p.evaluate((v) => window.__scale.setView(v), v);
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${outDir}/${mode}-${v}.png` });
  }
}
console.log(JSON.stringify(results, null, 1));
await browser.close();
