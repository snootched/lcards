import { readFileSync } from 'node:fs';
import { launchChromium, newHAContext, openDashboardView } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const token = process.env.HA_TOKEN || readFileSync('.ha-token', 'utf8').trim();
const view = process.argv[2];
const call = (d, s, data) => fetch(`${HA_URL}/api/services/${d}/${s}`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
const b = await launchChromium();
const ctx = await newHAContext(b, token);
await ctx.addInitScript(() => {
  const add = EventTarget.prototype.addEventListener, rem = EventTarget.prototype.removeEventListener;
  window.__ls = { on: false, add: new Map(), rem: 0 };
  EventTarget.prototype.addEventListener = function (type, fn, o) {
    if (window.__ls.on) {
      const st = (new Error().stack || '').split('\n').slice(2, 5).map(l => l.trim().replace(/https?:\/\/[^/]+\//, '').replace(/\?[^:]*/, '')).join(' < ');
      const k = `${type} | ${this.tagName || this.constructor?.name} | ${st}`;
      window.__ls.add.set(k, (window.__ls.add.get(k) || 0) + 1);
    }
    return add.call(this, type, fn, o);
  };
  EventTarget.prototype.removeEventListener = function (...a) { if (window.__ls.on) window.__ls.rem++; return rem.apply(this, a); };
});
const page = await ctx.newPage();
await openDashboardView(page, 'lcards-demo-public', view, 3000);
await page.evaluate(() => { window.__ls.on = true; });
for (let i = 1; i <= 20; i++) { await call('input_number', 'set_value', { entity_id: 'input_number.lcards_test_power', value: (i * 7) % 100 }); await call('input_number', 'set_value', { entity_id: 'input_number.lcards_test_value', value: (i * 13) % 100 }); if (i % 4 === 0) await call('input_boolean', 'toggle', { entity_id: 'input_boolean.lcards_test_lights' }); await page.waitForTimeout(300); }
const r = await page.evaluate(() => ({ rem: window.__ls.rem, top: [...window.__ls.add].sort((a, b) => b[1] - a[1]).slice(0, 15) }));
console.log('removes', r.rem); for (const [k, n] of r.top) console.log(n, k.slice(0, 330));
await b.close();
