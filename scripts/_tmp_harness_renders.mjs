// Harness: which updates happen while buttons are created / reconnected, and who asked. node scripts/_tmp_harness_renders.mjs [create|reconnect]
import { spawn } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from '@playwright/test';
const { SourceMapConsumer } = createRequire(import.meta.url)('source-map-js');
const what = process.argv[2] || 'create'; const PORT = 4876;
const server = spawn('node', ['tests/browser/serve.mjs', String(PORT)], { stdio: 'ignore' }); process.on('exit', () => server.kill());
await new Promise((r) => setTimeout(r, 800));
const maps = {}; const dir = 'custom_components/lcards/chunks';
for (const f of readdirSync(dir)) if (f.endsWith('.js.map')) maps[f.replace('.map', '')] = new SourceMapConsumer(JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));
const orig = (w) => { const m = w.match(/([\w.-]+\.js):(\d+):(\d+)/); if (!m || !maps[m[1]]) return w.replace(/https?:\/\/[^/]+\//, '').slice(0, 60); const o = maps[m[1]].originalPositionFor({ line: +m[2], column: +m[3] - 1 }); return o.source ? `${o.source.replace(/^.*\/src\//, 'src/').replace(/^.*node_modules\//, 'nm/')}:${o.line}` : w; };
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
await page.goto(`http://127.0.0.1:${PORT}/harness.html?case=button-lozenge&width=1200&height=120`);
await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
await page.evaluate(() => { for (let i = 1; i <= 10; i++) window.__setState(`light.c${i}`, { state: 'on', attributes: { brightness: 200 } }); window.__setState('input_number.c1', { state: '40', attributes: { min: 0, max: 100, step: 1 } }); });
await page.waitForTimeout(800);
const cards = [...Array.from({ length: 6 }, (_, i) => ({ type: 'custom:lcards-button', entity: `light.c${i + 1}`, preset: 'lozenge', tap_action: { action: 'toggle' }, text: { name: { content: `ROOM ${i}`, show: true }, label: { content: '{entity.state}', show: true, position: 'top-right' } } })),
  { type: 'custom:lcards-elbow', entity: 'light.c1', elbow: { type: 'header-left' }, text: { label: { content: 'DECK {entity.state}', show: true } } },
  { type: 'custom:lcards-slider', entity: 'input_number.c1', preset: 'pills-basic' }, { type: 'custom:lcards-slider', entity: 'input_number.c1', preset: 'gauge-basic' }];
const instrument = () => page.evaluate(() => {
  const c = window.__r = { log: [], reqs: {}, t0: performance.now(), muts: {} };
  const frames = () => (new Error().stack || '').split('\n').slice(2).filter((x) => !/eval at|__r\b/.test(x)).slice(0, 3).map((x) => x.replace(/^\s*at\s+/, ''));
  for (const tag of ['lcards-button', 'lcards-elbow', 'lcards-slider']) {
    const P = customElements.get(tag).prototype; if (Object.prototype.hasOwnProperty.call(P, '__t')) continue; P.__t = 1;
    const u = P.update, rq = P.requestUpdate;
    P.update = function (ch) { c.log.push({ tag, id: this.__id ??= Math.random().toString(36).slice(2, 6), t: Math.round(performance.now() - c.t0), keys: [...(ch?.keys?.() ?? [])].map(String).join(',') }); return u.call(this, ch); };
    P.requestUpdate = function (name, ...rest) { if (this.hasUpdated || name === undefined) { const k = `${tag} ${name ? 'prop ' + String(name) : 'plain'} | ` + frames().join(' < '); c.reqs[k] = (c.reqs[k] || 0) + 1; } return rq.call(this, name, ...rest); };
  }
});
if (what === 'create') { await instrument(); await page.evaluate(async (cs) => { window.__extra = await Promise.all(cs.map((c) => window.__mountExtra(c))); }, cards); await page.waitForTimeout(2500); }
else {
  await page.evaluate(async (cs) => { window.__extra = await Promise.all(cs.map((c) => window.__mountExtra(c))); }, cards); await page.waitForTimeout(2500);
  await instrument();
  await page.evaluate(async () => { const places = window.__extra.map((c) => [c, c.parentNode, c.nextSibling]); for (const [c, p] of places) p.removeChild(c); await new Promise((r) => setTimeout(r, 300));
    for (const [c] of places) { const svg = c.shadowRoot.querySelector('svg'); if (!svg) continue; new MutationObserver((recs) => { for (const r of recs) { const k = `${c.localName} ${r.type} ${r.attributeName || ''} on <${r.target.nodeName}${r.target.className?.baseVal ? '.' + r.target.className.baseVal : ''}>`; window.__r.muts[k] = (window.__r.muts[k] || 0) + 1; } }).observe(svg, { childList: true, subtree: true, attributes: true, characterData: true }); }
    for (const [c, p, n] of places) p.insertBefore(c, n); await new Promise((r) => setTimeout(r, 1500)); });
}
const { log, reqs, muts } = await page.evaluate(() => window.__r);
await browser.close(); server.kill();
const by = {}; for (const x of log) (by[x.tag + ' ' + x.id] ??= []).push(x);
for (const tag of ['lcards-button', 'lcards-elbow', 'lcards-slider']) { const cs = Object.entries(by).filter(([k]) => k.startsWith(tag)).map(([, v]) => v); if (!cs.length) continue; console.log(`\n${tag}: ${cs.length} cards, updates per card ${cs.map((v) => v.length).join(',')}`); const first = cs[0]; first.forEach((x, i) => console.log(`  #${i + 1} t=${x.t} changed: ${x.keys || '(none)'}`)); }
console.log('\nrequestUpdate callers:'); const agg = {}; for (const [k, n] of Object.entries(reqs)) { const [kind, f] = k.split(' | '); const key = kind + ' | ' + f.split(' < ').map(orig).join(' < '); agg[key] = (agg[key] || 0) + n; }
for (const [k, n] of Object.entries(agg).sort((a, z) => z[1] - a[1]).slice(0, 34)) console.log(String(n).padStart(4), k);
if (Object.keys(muts).length) { console.log('\nmutations on reconnect:'); for (const [k, n] of Object.entries(muts).sort((a, z) => z[1] - a[1]).slice(0, 20)) console.log(String(n).padStart(4), k); }
