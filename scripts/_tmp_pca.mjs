import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { launchChromium, newHAContext } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const { SourceMapConsumer } = createRequire(import.meta.url)('source-map-js');
const maps = {}; const dir = 'custom_components/lcards/chunks';
for (const f of readdirSync(dir)) if (f.endsWith('.js.map')) maps[f.replace('.map', '')] = new SourceMapConsumer(JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));
const orig = (w) => { const m = w.match(/([\w.-]+\.js):(\d+):(\d+)/); if (!m || !maps[m[1]]) return w.replace(/https?:\/\/[^/]+\//, '').slice(0, 70); const o = maps[m[1]].originalPositionFor({ line: +m[2], column: +m[3] - 1 }); return o.source ? `${o.source.replace(/^.*\/src\//, 'src/').replace(/^.*node_modules\//, 'nm/')}:${o.line}` : w; };
const b = await launchChromium();
const ctx = await newHAContext(b, readFileSync('.ha-token', 'utf8').trim(), { width: 1920, height: 1080 });
const page = await ctx.newPage();
await page.goto(`${HA_URL}/lcards-demo-public/index`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => !!window.lcards?.core?.themeManager, null, { timeout: 60000 });
await page.waitForTimeout(4000);
await page.evaluate(() => { const c = window.__s = { calls: {}, perCard: new Map(), same: 0, sameRef: 0 }; const P = customElements.get('lcards-button').prototype; const sc = P._processConfigAsync;
  P._processConfigAsync = function (cfg, ...rest) { const n = (c.perCard.get(this) ?? 0) + 1; c.perCard.set(this, n); if (n > 1) { if (this.__lastCfg === cfg) c.sameRef++; if (JSON.stringify(this.__lastCfg) === JSON.stringify(cfg)) c.same++; }
    this.__lastCfg = cfg; const k = `#${n} ` + (new Error().stack || '').split('\n').slice(2, 9).map((x) => x.replace(/^\s*at\s+/, '')).join(' < '); c.calls[k] = (c.calls[k] || 0) + 1; return sc.call(this, cfg, ...rest); }; });
await page.evaluate(() => { history.pushState(null, '', '/lcards-demo-public/dashboard-bridge'); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); });
await page.waitForTimeout(8000);
const r = await page.evaluate(() => ({ calls: window.__s.calls, cards: window.__s.perCard.size, same: window.__s.same, sameRef: window.__s.sameRef, dist: [...window.__s.perCard.values()].reduce((a, n) => (a[n] = (a[n] || 0) + 1, a), {}) }));
await b.close();
console.log('cards', r.cards, 'setConfig calls per card', JSON.stringify(r.dist), '| repeat calls with an equal config', r.same, '(same object:', r.sameRef + ')');
const agg = {}; for (const [k, n] of Object.entries(r.calls)) { const [num, ...rest] = k.split(' '); const key = num + ' ' + rest.join(' ').split(' < ').map(orig).join(' < '); agg[key] = (agg[key] || 0) + n; }
for (const [k, n] of Object.entries(agg).sort((a, z) => z[1] - a[1]).slice(0, 8)) console.log(String(n).padStart(4), k.slice(0, 300));
