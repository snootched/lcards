import { readFileSync } from 'node:fs';
import { launchChromium, newHAContext, openDashboardView } from './lib/ha-browser.mjs';
const token = process.env.HA_TOKEN || readFileSync('.ha-token', 'utf8').trim();
const b = await launchChromium();
const ctx = await newHAContext(b, token);
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
for (const view of process.argv[2].split(',')) {
  await openDashboardView(page, 'lcards-demo-public', view, 4000);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.start');
  await page.waitForTimeout(8000);
  const { profile } = await cdp.send('Profiler.stop');
  const self = new Map(); const byId = new Map(profile.nodes.map(n => [n.id, n]));
  const dt = profile.timeDeltas; const tot = new Map();
  profile.samples.forEach((id, k) => tot.set(id, (tot.get(id) || 0) + (dt[k] || 0)));
  for (const [id, us] of tot) { const n = byId.get(id); const cf = n.callFrame; const key = `${cf.functionName || '(anon)'} ${cf.url.replace(/.*\//, '').replace(/\?.*/, '')}:${cf.lineNumber}:${cf.columnNumber}`; self.set(key, (self.get(key) || 0) + us); }
  const rows = [...self].sort((a, b) => b[1] - a[1]).slice(0, 14);
  console.log(`\n== ${view} (ms self over 8 s)`); for (const [k, us] of rows) console.log((us / 1000).toFixed(0).padStart(6), k.slice(0, 120));
}
await b.close();
