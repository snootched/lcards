// After a tab switch, does each view keep its own theme colours? Screenshots + sampled colours per visit.
import { readFileSync } from 'node:fs';
import { launchChromium, newHAContext } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const tag = process.argv[2];
const b = await launchChromium();
const ctx = await newHAContext(b, readFileSync('.ha-token', 'utf8').trim(), { width: 1440, height: 900 });
const page = await ctx.newPage();
await page.goto(`${HA_URL}/lcards-demo-public/index`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => !!window.lcards?.core?.themeManager, null, { timeout: 60000 });
await page.waitForTimeout(6000);
const nav = (p) => page.evaluate((p) => { history.pushState(null, '', p); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); }, p);
const sample = () => page.evaluate(() => { const fills = {}; let view = null; const w = (r) => { for (const e of r.querySelectorAll('*')) { if (e.localName === 'hui-view' && e.offsetParent !== null) view = e; if (e.localName === 'lcards-button' && e.offsetParent !== null) { const bg = e.shadowRoot?.querySelector('.button-bg'); const f = bg?.getAttribute('fill'); if (f) fills[f] = (fills[f] || 0) + 1; } if (e.shadowRoot) w(e.shadowRoot); } }; w(document);
  return { at: location.pathname.split('/').pop(), version: window.lcards.version, alert: window.lcards.getAlertMode(), topFills: Object.entries(fills).sort((a, z) => z[1] - a[1]).slice(0, 4).map(([k, n]) => `${k}×${n}`).join('  '), viewTheme: view?.__themes?.cacheKey ?? null, viewPrimary: view ? getComputedStyle(view).getPropertyValue('--lcars-ui-primary').trim() : null }; });
let i = 0;
for (const p of ['index', 'dashboard-bridge', 'index', 'dashboard-bridge', 'index']) {
  if (i > 0) { await nav(`/lcards-demo-public/${p}`); await page.waitForTimeout(6000); }
  console.log(tag, `visit ${++i}`, JSON.stringify(await sample()));
  await page.screenshot({ path: `/tmp/claude-1000/s/800300229607/scratchpad/swap-${tag}-${i}.png` });
}
await b.close();
