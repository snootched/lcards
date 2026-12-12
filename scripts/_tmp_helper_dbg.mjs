import { readFileSync } from 'node:fs';
import { launchChromium, newHAContext } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const b = await launchChromium();
for (let i = 0; i < 6; i++) {
  const ctx = await newHAContext(b, readFileSync('.ha-token', 'utf8').trim(), { width: 1280, height: 900 });
  const page = await ctx.newPage(); const t0 = Date.now();
  await page.goto(`${HA_URL}/lcards-test/cards`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.lcards?.core?.helperManager, null, { timeout: 30000 });
  await page.evaluate(() => { const hm = window.lcards.core.helperManager; window.__h = { calls: 0, distinct: 0, last: null, init: hm._autoSwitchInitialized, cacheAtStart: hm._valueCache.get('alert_mode') }; const o = hm.updateHass.bind(hm); hm.updateHass = (h) => { window.__h.calls++; if (h !== window.__h.last) { window.__h.distinct++; window.__h.last = h; } return o(h); }; });
  let got = null;
  try { await page.waitForFunction(() => window.lcards.core.helperManager._valueCache.get('alert_mode') === 'green_alert', null, { timeout: 12000 }); got = Date.now() - t0; } catch { got = 'TIMEOUT'; }
  console.log(i, 'cache ready after', got, JSON.stringify(await page.evaluate(() => ({ ...window.__h, last: undefined, initNow: window.lcards.core.helperManager._autoSwitchInitialized, cards: document.querySelector('home-assistant') ? 1 : 0 }))));
  await ctx.close();
}
await b.close();
