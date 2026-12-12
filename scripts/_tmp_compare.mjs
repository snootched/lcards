// Temp: compare bundles per gallery dashboard on the dev HA (2026.09.0 vs now).
// Per view: load (navigation to cards drawn), LCARdS bytes transferred, cards, error
// cards, console warnings/errors, idle and churn main-thread ms/s, heap growth under
// churn, websocket messages and KB per minute under churn.
import { readFileSync, writeFileSync } from 'node:fs';
import { launchChromium, newHAContext } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const token = process.env.HA_TOKEN || readFileSync('.ha-token', 'utf8').trim();
const views = (process.argv[2] || '').split(',').filter(Boolean);
const out = process.argv[3] || 'compare.json';
const dash = process.env.DASH || 'lcards-demo-public';
const IDLE = Number(process.env.IDLE || 8000), CHURN = Number(process.env.CHURN || 10000);
async function call(domain, service, data) {
  await fetch(`${HA_URL}/api/services/${domain}/${service}`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
}
const b = await launchChromium();
const rows = [];
for (const v of views) {
  // a fresh context per view: cold cache, like a reload after an update
  const ctx = await newHAContext(b, token, { width: 1600, height: 1000 });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  await cdp.send('Network.enable');
  const logs = { warning: 0, error: 0 };
  page.on('console', (m) => { const t = m.type(); if ((t === 'warning' || t === 'error') && /lcards/i.test(m.text())) logs[t]++; });
  let lcardsBytes = 0;
  const urls = new Map();
  cdp.on('Network.requestWillBeSent', ({ requestId, request }) => urls.set(requestId, request.url));
  cdp.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => { if (/\/lcards\//.test(urls.get(requestId) || '')) lcardsBytes += encodedDataLength; });
  const ws = { n: 0, bytes: 0 };
  let counting = false;
  cdp.on('Network.webSocketFrameReceived', ({ response }) => { if (counting) { ws.n += (response.payloadData.match(/"type":"(event|result)"/g) || []).length || 1; ws.bytes += Buffer.byteLength(response.payloadData); } });
  const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  const gcHeap = async () => { await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(300); await cdp.send('HeapProfiler.collectGarbage'); return (await metrics()).JSHeapUsedSize / 1e6; };
  const t0 = Date.now();
  await page.goto(`${HA_URL}/${dash}/${v}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const load = await page.evaluate(async () => {
    await customElements.whenDefined('lcards-button');
    const defined = performance.now();
    const count = () => { let n = 0, drawn = 0, errs = 0; const w = (r) => { for (const e of r.querySelectorAll('*')) { if (e.tagName === 'HUI-ERROR-CARD') errs++; if (e.tagName.startsWith('LCARDS-') && e.config) { n++; if (e.shadowRoot?.querySelector('svg, canvas, div')) drawn++; } if (e.shadowRoot) w(e.shadowRoot); } }; w(document); return { n, drawn, errs }; };
    let last = -1, stable = 0, c = count();
    const until = Date.now() + 30000;
    while (Date.now() < until) {
      c = count();
      if (c.drawn > 0 && c.drawn === last) { if (++stable >= 4) break; } else stable = 0;
      last = c.drawn;
      await new Promise(r => setTimeout(r, 250));
    }
    return { definedMs: Math.round(defined), drawnMs: Math.round(performance.now() - 1000), ...c };
  });
  await page.waitForTimeout(3000);
  const h0 = await gcHeap();
  let a = await metrics(); await page.waitForTimeout(IDLE); let z = await metrics();
  const idle = Math.round(1000 * (z.TaskDuration - a.TaskDuration) / (IDLE / 1000));
  a = await metrics(); counting = true;
  const tc = Date.now(); let i = 0;
  while (Date.now() - tc < CHURN) {
    i++;
    await call('input_number', 'set_value', { entity_id: 'input_number.lcards_test_value', value: (i * 13) % 100 });
    await call('input_number', 'set_value', { entity_id: 'input_number.lcards_test_power', value: (i * 29) % 100 });
    if (i % 4 === 0) await call('input_boolean', 'toggle', { entity_id: 'input_boolean.lcards_test_lights' });
    await page.waitForTimeout(250);
  }
  z = await metrics(); counting = false;
  const churn = Math.round(1000 * (z.TaskDuration - a.TaskDuration) / (CHURN / 1000));
  const h1 = await gcHeap();
  const row = { view: v, cards: load.n, errorCards: load.errs, definedMs: load.definedMs, drawnMs: load.drawnMs, lcardsKB: Math.round(lcardsBytes / 1024), idle, churn, heapMB: +h0.toFixed(1), heapGrowthMB: +(h1 - h0).toFixed(1), wsMsgsMin: Math.round(ws.n * 60000 / CHURN), wsKBMin: Math.round(ws.bytes * 60000 / CHURN / 1024), warnings: logs.warning, errors: logs.error, wall: Math.round((Date.now() - t0) / 1000) };
  rows.push(row);
  console.log(JSON.stringify(row));
  await ctx.close();
}
writeFileSync(out, JSON.stringify(rows, null, 1));
await b.close();
