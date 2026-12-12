// Temp (perf item 14): time spent in style reads from colour resolution, per phase, dev HA.
import { readFileSync } from 'node:fs';
import { launchChromium, newHAContext, openDashboardView } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const token = process.env.HA_TOKEN || readFileSync('.ha-token', 'utf8').trim();
const views = (process.argv[2] || 'dashboard-bridge').split(',');
const dash = process.env.DASH || 'lcards-demo-public';
async function call(domain, service, data) {
  await fetch(`${HA_URL}/api/services/${domain}/${service}`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
}
const b = await launchChromium();
const ctx = await newHAContext(b, token, { width: 1600, height: 1000 });
await ctx.addInitScript(() => {
  const S = (window.__cs = { gcs: 0, gpv: 0, gpvMs: 0, probe: 0, probeMs: 0, colourGpv: 0, colourMs: 0, sample: {} });
  const ogcs = window.getComputedStyle;
  window.getComputedStyle = function (...a) { S.gcs++; return ogcs.apply(this, a); };
  const ogpv = CSSStyleDeclaration.prototype.getPropertyValue;
  CSSStyleDeclaration.prototype.getPropertyValue = function (name) {
    const t = performance.now();
    const r = ogpv.call(this, name);
    const dt = performance.now() - t;
    S.gpv++; S.gpvMs += dt;
    if (String(name).startsWith('--')) {
      S.colourGpv++; S.colourMs += dt;
      if (S.colourGpv % 10 === 0) {
        const st = (new Error().stack || '').split('\n').slice(2, 9).map(l => (l.trim().match(/at (?:async )?([\w$.<>\[\] ]+?) \(/) || [])[1]).filter(Boolean);
        const key = st.find(n => !/getPropertyValue|_resolveSingleVar|resolveCssVariable|String\.replace|replace/.test(n)) || st[0] || '?';
        const own = st.some(n => /_resolveSingleVar/.test(n)) ? 'ColorUtils' : 'other';
        const k = own + ' <- ' + key; S.sample[k] = (S.sample[k] || 0) + 1;
      }
    }
    return r;
  };
  const ocolor = Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype, 'color');
  // probe divs: computed .color reads on a detached-soon div
  const oget = ocolor?.get;
  if (oget) Object.defineProperty(CSSStyleDeclaration.prototype, 'color', { ...ocolor, get() { const t = performance.now(); const r = oget.call(this); const dt = performance.now() - t; if (dt > 0.02) { S.probe++; S.probeMs += dt; } return r; } });
});
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
await cdp.send('Performance.enable');
const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
const snap = () => page.evaluate(() => ({ ...window.__cs }));
const reset = () => page.evaluate(() => { for (const k of Object.keys(window.__cs)) if (typeof window.__cs[k] === 'number') window.__cs[k] = 0; window.__cs.sample = {}; });
const d = (a, z) => ({ style: +(1000 * (z.RecalcStyleDuration - a.RecalcStyleDuration)).toFixed(0), task: +(1000 * (z.TaskDuration - a.TaskDuration)).toFixed(0) });
for (const v of views) {
  let a = await m();
  await openDashboardView(page, dash, v, 5000);
  let z = await m(); const load = await snap(); const loadM = d(a, z);
  await reset(); a = await m();
  await call('lcards', 'red_alert', {}); await page.waitForTimeout(3000);
  await call('lcards', 'clear_alert', {}); await page.waitForTimeout(3000);
  z = await m(); const alert = await snap(); const alertM = d(a, z);
  await reset(); a = await m();
  for (let i = 0; i < 20; i++) { await call('input_number', 'set_value', { entity_id: 'input_number.lcards_test_value', value: (i * 13) % 100 }); if (i % 4 === 0) await call('input_boolean', 'toggle', { entity_id: 'input_boolean.lcards_test_lights' }); await page.waitForTimeout(250); }
  z = await m(); const churn = await snap(); const churnM = d(a, z);
  const f = (s, M) => `varReads ${s.colourGpv} ${s.colourMs.toFixed(0)}ms, probe ${s.probe} ${s.probeMs.toFixed(0)}ms, allGPV ${s.gpvMs.toFixed(0)}ms | recalcStyle ${M.style}ms task ${M.task}ms`;
  const top = (s) => Object.entries(s.sample).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k, n]) => `${n * 10} ${k}`).join('; ');
  console.log('  load callers:', top(load));
  console.log('  alert callers:', top(alert));
  console.log(`${v}\n  load:  ${f(load, loadM)}\n  alert: ${f(alert, alertM)}\n  churn: ${f(churn, churnM)}`);
}
await b.close();
