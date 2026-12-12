// Why cards render several times while a view opens: per update, time, changed properties, requestUpdate callers.
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { launchChromium, newHAContext } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const { SourceMapConsumer } = createRequire(import.meta.url)('source-map-js');
const maps = {}; const dir = 'custom_components/lcards/chunks';
for (const f of readdirSync(dir)) if (f.endsWith('.js.map')) maps[f.replace('.map', '')] = new SourceMapConsumer(JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));
const orig = (w) => { const m = w.match(/([\w.-]+\.js):(\d+):(\d+)/); if (!m || !maps[m[1]]) return w.replace(/https?:\/\/[^/]+\//, '').slice(0, 80); const o = maps[m[1]].originalPositionFor({ line: +m[2], column: +m[3] - 1 }); return o.source ? `${o.source.replace(/^.*\/src\//, 'src/').replace(/^.*node_modules\//, 'nm/')}:${o.line}` : w; };
const target = process.argv[2] || 'lcards-demo-public/dashboard-bridge';
const block = process.argv.includes('--no-uix');
const token = readFileSync('.ha-token', 'utf8').trim();
const b = await launchChromium();
const ctx = await newHAContext(b, token, { width: 1920, height: 1080 });
if (block) await ctx.route(/\/uix\//, (r) => r.abort());
const page = await ctx.newPage();
await page.goto(`${HA_URL}/${target.split('/')[0]}/index`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => !!window.lcards?.core?.themeManager, null, { timeout: 60000 });
await page.waitForTimeout(4000);
await page.evaluate(() => {
  const c = window.__r = { on: false, t0: 0, log: [], reqs: {} };
  const frames = () => (new Error().stack || '').split('\n').slice(2).filter((x) => !/eval at|__r\b/.test(x)).slice(0, 4).map((x) => x.replace(/^\s*at\s+/, ''));
  for (const tag of ['lcards-button', 'lcards-elbow', 'lcards-slider', 'lcards-chart', 'lcards-data-grid', 'lcards-select-menu', 'lcards-layout-card']) {
    const C = customElements.get(tag); if (!C) continue;
    const u = C.prototype.update; const rq = C.prototype.requestUpdate;
    C.prototype.update = function (changed) { if (c.on) c.log.push({ tag, id: this.__id ??= Math.random().toString(36).slice(2, 7), t: Math.round(performance.now() - c.t0), keys: [...(changed?.keys?.() ?? [])].map(String).join(',') }); return u.call(this, changed); };
    C.prototype.requestUpdate = function (name, ...rest) { if (c.on && tag === 'lcards-button') { const f = frames().join(' < '); const k = (name ? `prop ${String(name)}` : 'plain') + ' | ' + f; c.reqs[k] = (c.reqs[k] || 0) + 1; } return rq.call(this, name, ...rest); };
  }
});
if (process.argv.includes('--second')) {
  const nav = (p) => page.evaluate((p) => { history.pushState(null, '', '/' + p); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); }, p);
  await nav(target); await page.waitForTimeout(8000); await nav(target.split('/')[0] + '/index'); await page.waitForTimeout(3000);
}
await page.evaluate((p) => { window.__r.on = true; window.__r.t0 = performance.now(); history.pushState(null, '', '/' + p); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); }, target);
await page.waitForTimeout(8000);
const { log, reqs } = await page.evaluate(() => ({ log: window.__r.log, reqs: window.__r.reqs }));
await b.close();
// renders per button: histogram of render index -> time and changed keys
const btn = log.filter((x) => x.tag === 'lcards-button');
const byCard = {}; for (const x of btn) (byCard[x.id] ??= []).push(x);
const cards = Object.values(byCard);
console.log(`buttons ${cards.length}, renders ${btn.length}${block ? ' (UIX blocked)' : ''}`);
for (let i = 0; i < 10; i++) {
  const nth = cards.map((r) => r[i]).filter(Boolean); if (!nth.length) break;
  const keys = {}; for (const x of nth) keys[x.keys || '(none)'] = (keys[x.keys || '(none)'] || 0) + 1;
  const ts = nth.map((x) => x.t).sort((a, z) => a - z);
  console.log(`render #${i + 1}: ${nth.length} cards, t ${ts[0]}..${ts[ts.length - 1]} ms (median ${ts[ts.length >> 1]}), changed: ${JSON.stringify(keys)}`);
}
console.log('\nrequestUpdate callers (buttons):');
const agg = {}; for (const [k, n] of Object.entries(reqs)) { const [kind, f] = k.split(' | '); const key = kind + ' | ' + f.split(' < ').map(orig).join(' < '); agg[key] = (agg[key] || 0) + n; }
for (const [k, n] of Object.entries(agg).sort((a, z) => z[1] - a[1]).slice(0, 25)) console.log(String(n).padStart(5), k);
