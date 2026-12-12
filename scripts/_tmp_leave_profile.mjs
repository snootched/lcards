import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { launchChromium, newHAContext } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const { SourceMapConsumer } = createRequire(import.meta.url)('source-map-js');
const maps = {}; const dir = 'custom_components/lcards/chunks';
for (const f of readdirSync(dir)) if (f.endsWith('.js.map')) maps[f.replace('.map', '')] = new SourceMapConsumer(JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));
const where = (url, line, col) => { const file = url.split('/').pop().split('?')[0]; const m = maps[file]; if (!m) return (/frontend_latest/.test(url) ? '(HA) ' : '') + (file || '(native)') + ':' + line; const o = m.originalPositionFor({ line: line + 1, column: col }); return o.source ? `${o.source.replace(/^.*\/src\//, 'src/').replace(/^.*node_modules\//, 'nm/')}:${o.line}` : `${file}:${line}`; };
const b = await launchChromium();
// 1. cold page load: time until the LCARdS core is up and the first cards are drawn
{
  const ctx = await newHAContext(b, readFileSync('.ha-token', 'utf8').trim(), { width: 1920, height: 1080 });
  for (let i = 0; i < 3; i++) {
    const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.addInitScript(() => { window.__t = {}; const iv = setInterval(() => { if (!window.__t.stub && window.lcards) window.__t.stub = performance.now(); if (!window.__t.core && window.lcards?.core?.themeManager) window.__t.core = performance.now(); if (!window.__t.defined && customElements.get('lcards-button')) window.__t.defined = performance.now(); const n = (function c(r) { let k = 0; for (const e of r.querySelectorAll('*')) { if (e.localName === 'lcards-button' && e.shadowRoot?.querySelector('svg')) k++; if (e.shadowRoot) k += c(e.shadowRoot); } return k; })(document); if (!window.__t.first && n > 0) window.__t.first = performance.now(); if (n >= 100) { window.__t.all = performance.now(); clearInterval(iv); } }, 20); });
    await page.goto(`${HA_URL}/lcards-demo-public/dashboard-bridge`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window.__t?.all, null, { timeout: 90000 }).catch(() => {});
    const t = await page.evaluate(() => { const r = performance.getEntriesByType('resource').filter((e) => /lcards\/(lcards\.js|chunks\/lcards-main)/.test(e.name)).map((e) => ({ f: e.name.split('/').pop().slice(0, 22), start: Math.round(e.startTime), end: Math.round(e.responseEnd), kb: Math.round(e.transferSize / 1024) })); return { ...Object.fromEntries(Object.entries(window.__t).map(([k, v]) => [k, Math.round(v)])), resources: r }; });
    console.log('page load at 4x:', JSON.stringify(t)); await page.close();
  }
  await ctx.close();
}
// 2. leaving Bridge: CPU profile
{
  const ctx = await newHAContext(b, readFileSync('.ha-token', 'utf8').trim(), { width: 1920, height: 1080 });
  const page = await ctx.newPage();
  await page.goto(`${HA_URL}/lcards-demo-public/index`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.lcards?.core?.themeManager, null, { timeout: 60000 }); await page.waitForTimeout(4000);
  const nav = (p) => page.evaluate((p) => { history.pushState(null, '', p); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); }, p);
  await nav('/lcards-demo-public/dashboard-bridge'); await page.waitForTimeout(8000);
  const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
  const self = new Map(), incl = new Map(); let total = 0; const N = 3;
  for (let i = 0; i < N; i++) {
    await cdp.send('Profiler.start'); await nav('/lcards-demo-public/index'); await page.waitForTimeout(3000);
    const { profile: p } = await cdp.send('Profiler.stop');
    const byId = new Map(p.nodes.map((n) => [n.id, n])); const parent = new Map(); for (const n of p.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
    const per = new Map(); p.samples.forEach((id, k) => per.set(id, (per.get(id) ?? 0) + (p.timeDeltas[k] ?? 0)));
    const key = (n) => `${n.callFrame.functionName || '(anon)'} @ ${n.callFrame.url ? where(n.callFrame.url, n.callFrame.lineNumber, n.callFrame.columnNumber) : '(native)'}`;
    for (const [id, us] of per) { const n = byId.get(id); if (['(idle)', '(root)'].includes(n.callFrame.functionName)) continue; total += us; self.set(key(n), (self.get(key(n)) ?? 0) + us); const seen = new Set(); for (let c = id; c != null; c = parent.get(c)) { const k = key(byId.get(c)); if (seen.has(k)) continue; seen.add(k); incl.set(k, (incl.get(k) ?? 0) + us); } }
    await nav('/lcards-demo-public/dashboard-bridge'); await page.waitForTimeout(5000);
  }
  const top = (m, n, f = () => true) => [...m].filter(([k]) => f(k)).sort((a, z) => z[1] - a[1]).slice(0, n).map(([k, us]) => `${(us / 1000 / N).toFixed(0).padStart(6)} ms ${(100 * us / total).toFixed(1).padStart(5)}%  ${k}`).join('\n');
  console.log(`\nleaving Bridge: ${(total / 1000 / N).toFixed(0)} ms sampled per leave at 4x\n-- inclusive (LCARdS src) --\n${top(incl, 22, (k) => /@ src\//.test(k))}\n-- self --\n${top(self, 12)}`);
  await ctx.close();
}
await b.close();
