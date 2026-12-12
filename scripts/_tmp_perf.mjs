// Temporary perf probe (scratch): idle and churn cost per dashboard view in the dev HA.
import { readFileSync } from 'node:fs';
import { launchChromium, newHAContext, openDashboardView } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const token = process.env.HA_TOKEN || readFileSync('.ha-token', 'utf8').trim();
const views = (process.argv[2] || '').split(',').filter(Boolean);
const dash = process.env.DASH || 'lcards-demo-public';
const IDLE = Number(process.env.IDLE || 10000), CHURN = Number(process.env.CHURN || 10000);
async function call(domain, service, data) {
  await fetch(`${HA_URL}/api/services/${domain}/${service}`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
}
const b = await launchChromium();
const ctx = await newHAContext(b, token, { width: 1600, height: 1000 });
const page = await ctx.newPage();
if (process.env.RM) await page.emulateMedia({ reducedMotion: 'reduce' });
const cdp = await ctx.newCDPSession(page);
await cdp.send('Performance.enable');
const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
const gcHeap = async () => { await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(300); await cdp.send('HeapProfiler.collectGarbage'); const m = await metrics(); return m.JSHeapUsedSize / 1e6; };
const delta = (a, z, ms) => ({ script: +(1000 * (z.ScriptDuration - a.ScriptDuration) / (ms / 1000)).toFixed(0), layout: +(1000 * (z.LayoutDuration - a.LayoutDuration) / (ms / 1000)).toFixed(0), style: +(1000 * (z.RecalcStyleDuration - a.RecalcStyleDuration) / (ms / 1000)).toFixed(0), task: +(1000 * (z.TaskDuration - a.TaskDuration) / (ms / 1000)).toFixed(0) });
const rows = [];
for (const v of (process.env.LONG ? [] : views)) {
  await openDashboardView(page, dash, v, 3000);
  const nCards = await page.evaluate(() => { let n = 0; const w = (r) => { for (const e of r.querySelectorAll('*')) { if (e.tagName.startsWith('LCARDS-') && e.config) n++; if (e.shadowRoot) w(e.shadowRoot); } }; w(document); return n; });
  const h0 = await gcHeap();
  let a = await metrics(); await page.waitForTimeout(IDLE); let z = await metrics();
  const idle = delta(a, z, IDLE);
  const h1 = await gcHeap();
  a = await metrics();
  const t0 = Date.now(); let i = 0;
  while (Date.now() - t0 < CHURN) {
    i++;
    await call('input_number', 'set_value', { entity_id: 'input_number.lcards_test_power', value: (i * 7) % 100 });
    await call('input_number', 'set_value', { entity_id: 'input_number.lcards_test_value', value: (i * 13) % 100 });
    if (i % 4 === 0) await call('input_boolean', 'toggle', { entity_id: 'input_boolean.lcards_test_lights' });
    await page.waitForTimeout(250);
  }
  z = await metrics();
  const churn = delta(a, z, CHURN);
  const h2 = await gcHeap();
  rows.push({ view: v, cards: nCards, heapMB: +h0.toFixed(1), idleHeapDelta: +(h1 - h0).toFixed(2), churnHeapDelta: +(h2 - h1).toFixed(2), updates: i, idle_ms_per_s: idle, churn_ms_per_s: churn });
  console.error(JSON.stringify(rows.at(-1)));
}
if (process.env.LONG) {
  for (const v of views) {
    await openDashboardView(page, dash, v, 3000);
    const series = [await gcHeap()];
    let i = 0;
    for (let k = 0; k < Number(process.env.LONG); k++) {
      const t0 = Date.now();
      while (Date.now() - t0 < 15000) { i++; await call('input_number', 'set_value', { entity_id: 'input_number.lcards_test_power', value: (i * 7) % 100 }); await call('input_number', 'set_value', { entity_id: 'input_number.lcards_test_value', value: (i * 13) % 100 }); if (i % 4 === 0) await call('input_boolean', 'toggle', { entity_id: 'input_boolean.lcards_test_lights' }); await page.waitForTimeout(250); }
      series.push(+(await gcHeap()).toFixed(1));
    }
    console.log(v, 'updates', i, 'heap MB every 15 s:', series.map(x => +(+x).toFixed(1)).join(' '));
  }
} else console.log(JSON.stringify(rows));
await b.close();
