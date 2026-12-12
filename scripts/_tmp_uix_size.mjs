import { readFileSync } from 'node:fs';
import { launchChromium, newHAContext } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const b = await launchChromium();
const out = [];
for (let i = 0; i < 3; i++) {
  const ctx = await newHAContext(b, readFileSync('.ha-token', 'utf8').trim(), { width: 1920, height: 1080 });
  const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
  await page.goto(`${HA_URL}/lcards-demo-public/dashboard-bridge`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(12000);
  await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(800); await cdp.send('HeapProfiler.collectGarbage');
  await cdp.send('Performance.enable');
  const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const dom = await page.evaluate(() => { const o = { version: window.lcards.version, lcardsCss: 0, lcardsStyles: 0, otherCss: 0, otherStyles: 0, rules: 0 };
    const w = (r, inL) => { for (const e of r.querySelectorAll('*')) { if (e.localName === 'uix-node') { for (const s of [...(e.shadowRoot?.querySelectorAll('style') ?? []), ...e.querySelectorAll('style')]) { const n = s.textContent.length; if (inL) { o.lcardsCss += n; o.lcardsStyles++; o.rules += s.sheet?.cssRules?.length ?? 0; } else { o.otherCss += n; o.otherStyles++; } } } if (e.shadowRoot) w(e.shadowRoot, /^lcards-(button|elbow|slider|chart|data-grid|select-menu)$/.test(e.localName)); } }; w(document, false); return o; });
  let uaMem = null; try { uaMem = await page.evaluate(async () => (await performance.measureUserAgentSpecificMemory()).bytes); } catch { /* not cross-origin isolated */ }
  out.push({ ...dom, heapMB: +(m.JSHeapUsedSize / 1048576).toFixed(1), nodes: m.Nodes, uaMemMB: uaMem ? +(uaMem / 1048576).toFixed(1) : null });
  await ctx.close();
}
await b.close();
const med = (k) => out.map((x) => x[k]).sort((a, z) => a - z)[1];
console.log(JSON.stringify({ version: out[0].version, themeCssInLcardsCards_KB: Math.round(med('lcardsCss') / 1024), styleSheetsInLcardsCards: med('lcardsStyles'), cssRulesInThem: med('rules'), uixCssElsewhere_KB: Math.round(med('otherCss') / 1024), jsHeapMB: out.map((x) => x.heapMB), domNodes: med('nodes'), uaMemMB: out.map((x) => x.uaMemMB) }));
