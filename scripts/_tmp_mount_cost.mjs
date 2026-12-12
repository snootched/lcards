// Cost of creating N cards at once on the bare harness (no Home Assistant, no UIX). node scripts/_tmp_mount_cost.mjs [rate]
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
const RATE = Number(process.argv[2] || 4); const PORT = 4873;
const server = spawn('node', ['tests/browser/serve.mjs', String(PORT)], { stdio: 'ignore' });
process.on('exit', () => server.kill());
await new Promise((r) => setTimeout(r, 800));
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
const button = (i) => ({ type: 'custom:lcards-button', entity: `light.b${i % 20 + 1}`, preset: 'lozenge', tap_action: { action: 'toggle' }, text: { name: { content: `ROOM ${i}`, show: true }, label: { content: '{entity.state}', show: true, position: 'top-right' } } });
const plain = (i) => ({ type: 'custom:lcards-button', preset: 'lozenge', text: { name: { content: `ROOM ${i}`, show: true } } });
async function run(name, make, n, css = 'width:230px;height:64px') {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(`http://127.0.0.1:${PORT}/harness.html`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
  await page.addStyleTag({ content: `#mount{display:none} body{display:flex;flex-wrap:wrap;gap:6px;align-content:flex-start} body>div{position:relative;${css}}` });
  await page.evaluate(() => { for (let i = 1; i <= 20; i++) window.__setState(`light.b${i}`, { state: 'on', attributes: { friendly_name: `B${i}`, brightness: 200 } }); });
  // warm-up: one card, so shared one-off work (fonts, presets) is not counted
  await page.evaluate((c) => window.__mountExtra(c), make(0));
  await page.waitForTimeout(1500);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable'); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
  const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  await page.evaluate(() => { window.__u = 0; for (const tag of ['lcards-button', 'lcards-elbow', 'lcards-slider']) { const C = customElements.get(tag); const u = C.prototype.update; if (!C.prototype.__w) { C.prototype.__w = 1; C.prototype.update = function (...a) { window.__u++; return u.apply(this, a); }; } } });
  const m0 = await metrics();
  await page.evaluate(async (cards) => { await Promise.all(cards.map((c) => window.__mountExtra(c))); }, Array.from({ length: n }, (_, i) => make(i + 1)));
  await page.waitForTimeout(4000);
  const m1 = await metrics(); const d = (k) => Math.round((m1[k] - m0[k]) * 1000);
  const u = await page.evaluate(() => window.__u);
  console.log(`${name.padEnd(34)} ${n} cards: tasks ${d('TaskDuration')} ms (script ${d('ScriptDuration')}, style ${d('RecalcStyleDuration')}, layout ${d('LayoutDuration')}) = ${(d('TaskDuration') / n).toFixed(1)} ms/card, ${(u / n).toFixed(1)} updates/card`);
  await page.close();
}
await run('button + entity + template', button, 107);
await run('button + entity + template', button, 107);
await run('plain button (no entity)', plain, 107);
await run('plain button, 20 cards', plain, 20);
await browser.close(); server.kill();
