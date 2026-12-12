import { readFileSync } from 'node:fs';
import { launchChromium, newHAContext, openDashboardView, collectLcardsErrors } from './lib/ha-browser.mjs';
const token = process.env.HA_TOKEN || readFileSync('.ha-token', 'utf8').trim();
const b = await launchChromium();
const ctx = await newHAContext(b, token);
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
const errors = collectLcardsErrors(page);
const views = process.argv[2].split(',');
await openDashboardView(page, 'lcards-demo-public', views[0], 3000);
const stat = async () => { await cdp.send('HeapProfiler.collectGarbage'); return page.evaluate(() => { const am = window.lcards.core.animationManager; let detached = 0; am.scopes.forEach(s => { if (s.element && !s.element.isConnected) detached++; }); return { scopes: am.scopes.size, detached, heapMB: +(performance.memory.usedJSHeapSize / 1e6).toFixed(1) }; }); };
for (let round = 1; round <= 4; round++) {
  for (const v of views) {
    // in-app navigation, as a user switching views does
    await page.evaluate((v) => { history.pushState(null, '', `/lcards-demo-public/${v}`); window.dispatchEvent(new CustomEvent('location-changed')); }, v);
    await page.waitForTimeout(2500);
  }
  console.log('round', round, JSON.stringify(await stat()));
}
console.log('lcards errors:', errors.length ? errors.slice(0, 3) : 'none');
await b.close();
