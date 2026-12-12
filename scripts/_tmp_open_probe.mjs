// Count style-forcing calls while Bridge opens: getComputedStyle, document.fonts.ready, getBoundingClientRect, by caller.
import { readFileSync } from 'node:fs';
import { launchChromium, newHAContext } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const token = readFileSync('.ha-token', 'utf8').trim();
const b = await launchChromium();
const ctx = await newHAContext(b, token, { width: 1920, height: 1080 });
const page = await ctx.newPage();
await page.goto(`${HA_URL}/lcards-demo-public/index`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => !!window.lcards?.core?.themeManager, null, { timeout: 60000 });
await page.waitForTimeout(4000);
await page.evaluate(() => {
  const c = window.__probe = { on: false, counts: {} };
  const where = () => { const l = (new Error().stack || '').split('\n').slice(1).find((x) => !/eval at|__probe/.test(x)) || ''; return l.replace(/^\s*at\s+/, '').replace(/https?:\/\/[^/]+\//, '').slice(0, 140); };
  const bump = (k) => { if (!c.on) return; const w = where(); c.counts[k] ??= {}; c.counts[k][w] = (c.counts[k][w] || 0) + 1; };
  const gcs = window.getComputedStyle; window.getComputedStyle = function (...a) { bump('getComputedStyle'); return gcs.apply(this, a); };
  const d = Object.getOwnPropertyDescriptor(FontFaceSet.prototype, 'ready'); Object.defineProperty(FontFaceSet.prototype, 'ready', { get() { bump('fonts.ready'); return d.get.call(this); } });
  const sp = CSSStyleDeclaration.prototype.setProperty; c.vals = {};
  CSSStyleDeclaration.prototype.setProperty = function (p, v, ...rest) { if (c.on && (p === 'fill' || p === 'stroke')) { const k = p + ' ' + (String(v).startsWith('#') ? '#hex' : String(v).replace(/[\d.]+/g, 'n').slice(0, 60)); c.vals[k] = (c.vals[k] || 0) + 1; } return sp.call(this, p, v, ...rest); };
  c.renders = {};
  for (const tag of ['lcards-button', 'lcards-elbow', 'lcards-slider', 'lcards-chart', 'lcards-data-grid', 'lcards-select-menu', 'lcards-layout-card']) {
    const C = customElements.get(tag); if (!C) continue; const u = C.prototype.update;
    C.prototype.update = function (...a) { if (c.on) { c.renders[tag] ??= { renders: 0, cards: new Set() }; c.renders[tag].renders++; c.renders[tag].cards.add(this); } return u.apply(this, a); };
  }
  const r = Element.prototype.getBoundingClientRect; Element.prototype.getBoundingClientRect = function () { bump('getBoundingClientRect'); return r.call(this); };
});
await page.evaluate(() => { window.__probe.on = true; history.pushState(null, '', '/lcards-demo-public/dashboard-bridge'); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); });
await page.waitForTimeout(8000);
const counts = await page.evaluate(() => window.__probe.counts);
console.log('renders:', JSON.stringify(await page.evaluate(() => Object.fromEntries(Object.entries(window.__probe.renders).map(([k, v]) => [k, `${v.renders} renders / ${v.cards.size} cards`])))));
console.log('fill/stroke values set:', JSON.stringify(await page.evaluate(() => window.__probe.vals), null, 1));
import { createRequire } from 'node:module';
import { readdirSync } from 'node:fs';
const { SourceMapConsumer } = createRequire(import.meta.url)('source-map-js');
const maps = {}; const dir = 'custom_components/lcards/chunks';
for (const f of readdirSync(dir)) if (f.endsWith('.js.map')) maps[f.replace('.map', '')] = new SourceMapConsumer(JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));
const orig = (w) => { const m = w.match(/([\w.-]+\.js):(\d+):(\d+)/); if (!m || !maps[m[1]]) return w; const o = maps[m[1]].originalPositionFor({ line: +m[2], column: +m[3] - 1 }); return o.source ? `${o.source.replace(/^.*\/src\//, 'src/').replace(/^.*node_modules\//, 'nm/')}:${o.line} (${o.name || w.split(' ')[0]})` : w; };
for (const [k, m0] of Object.entries(counts)) {
  const m = {}; for (const [w, n] of Object.entries(m0)) { const o = orig(w); m[o] = (m[o] || 0) + n; }
  const tot = Object.values(m).reduce((a, x) => a + x, 0);
  console.log(`\n## ${k}: ${tot}`);
  for (const [w, n] of Object.entries(m).sort((a, x) => x[1] - a[1]).slice(0, 8)) console.log(String(n).padStart(6), w);
}
await b.close();
