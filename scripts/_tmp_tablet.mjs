// Temp: measure a dashboard on the Android tablet's WebView over ADB + CDP (adb forward tcp:9223).
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const token = process.env.HA_TOKEN || readFileSync('.ha-token', 'utf8').trim();
const path = process.argv[2] || '/lcards-demo-public/dashboard-bridge';
const label = process.argv[3] || 'run';
const IDLE = Number(process.env.IDLE || 30), CHURN = Number(process.env.CHURN || 30);
async function call(domain, service, data) {
  await fetch(`${HA_URL}/api/services/${domain}/${service}`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
}
const browser = await chromium.connectOverCDP('http://127.0.0.1:9223');
const page = browser.contexts()[0].pages().find((p) => p.url().includes(':8123')) ?? browser.contexts()[0].pages()[0];
const base = new URL(page.url()).origin;
const cdp = await page.context().newCDPSession(page);
await cdp.send('Performance.enable');
await cdp.send('Network.enable');
await cdp.send('Network.clearBrowserCache');
const logs = { warning: {}, error: {} };
page.on('console', (m) => { const t = m.type(); if (t === 'warning' || t === 'error') { const k = m.text().slice(0, 90); logs[t][k] = (logs[t][k] || 0) + 1; } });
const ws = { state_changed: [0, 0], entities: [0, 0], render_template: [0, 0], other: [0, 0] };
let counting = false;
cdp.on('Network.webSocketFrameReceived', ({ response }) => {
  if (!counting) return;
  const text = response.payloadData || '';
  let msgs; try { const j = JSON.parse(text); msgs = Array.isArray(j) ? j : [j]; } catch { return; }
  for (const m of msgs) {
    const n = Buffer.byteLength(JSON.stringify(m));
    const k = m?.event?.event_type === 'state_changed' ? 'state_changed' : (m?.event && (m.event.a || m.event.c || m.event.r)) ? 'entities' : (m?.event && 'result' in (m.event || {}) && 'listeners' in (m.event || {})) ? 'render_template' : 'other';
    ws[k][0]++; ws[k][1] += n;
  }
});
const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
// load: navigate, then time until LCARdS has defined its elements and the cards drew
const t0 = Date.now();
await page.goto(base + path, { waitUntil: 'domcontentloaded', timeout: 60000 });
const load = await page.evaluate(async () => {
  const start = performance.now();
  await customElements.whenDefined('lcards-button');
  const defined = performance.now();
  const until = Date.now() + 30000;
  let cards = 0;
  while (Date.now() < until) {
    let n = 0; const walk = (r) => r.querySelectorAll('*').forEach((el) => { if (el.localName?.startsWith('lcards-') && el.shadowRoot?.querySelector('svg, canvas')) n++; if (el.shadowRoot) walk(el.shadowRoot); });
    walk(document); cards = n;
    if (n > 20) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  return { definedMs: Math.round(defined), drawnMs: Math.round(performance.now()), cards, navStart: Math.round(start) };
});
await page.waitForTimeout(5000);
let a = await metrics(); counting = true;
await page.waitForTimeout(IDLE * 1000);
let z = await metrics(); const idleWs = JSON.parse(JSON.stringify(ws));
for (const k in ws) ws[k] = [0, 0];
const idle = { task: Math.round((z.TaskDuration - a.TaskDuration) * 1000 / IDLE), script: Math.round((z.ScriptDuration - a.ScriptDuration) * 1000 / IDLE) };
a = await metrics();
const tc = Date.now(); let i = 0;
while (Date.now() - tc < CHURN * 1000) { i++; await call('input_number', 'set_value', { entity_id: 'input_number.lcards_test_value', value: (i * 13) % 100 }); if (i % 4 === 0) await call('input_boolean', 'toggle', { entity_id: 'input_boolean.lcards_test_lights' }); await page.waitForTimeout(250); }
z = await metrics(); counting = false;
const churn = { task: Math.round((z.TaskDuration - a.TaskDuration) * 1000 / CHURN), script: Math.round((z.ScriptDuration - a.ScriptDuration) * 1000 / CHURN), updates: i };
const perMin = (w, s) => Object.fromEntries(Object.entries(w).map(([k, [n, b]]) => [k, { msgs_min: Math.round(n * 60 / s), kb_min: +(b * 60 / s / 1024).toFixed(1) }]));
const out = { label, path, load, heapMB: +(z.JSHeapUsedSize / 1e6).toFixed(1), idle_ms_per_s: idle, churn_ms_per_s: churn, ws_idle: perMin(idleWs, IDLE), ws_churn: perMin(ws, CHURN), warnings: logs.warning, errors: logs.error, wallSeconds: Math.round((Date.now() - t0) / 1000) };
console.log(JSON.stringify(out, null, 1));
writeFileSync(`/tmp/claude-1000/-home-jweyermars-code-lcards/5ee16160-0f43-4759-a4e5-8a9078c1f318/scratchpad/tablet-${label}.json`, JSON.stringify(out, null, 1));
await browser.close().catch(() => {});
