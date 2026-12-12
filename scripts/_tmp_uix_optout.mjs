// Experiment: LCARdS leaf cards set --uix-theme to a theme name that has no UIX styles. node scripts/_tmp_uix_optout.mjs [baseline|optout] [rate]
import { readFileSync } from 'node:fs';
import { launchChromium, newHAContext } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const mode = process.argv[2] || 'baseline'; const RATE = Number(process.argv[3] || 4);
const b = await launchChromium();
const ctx = await newHAContext(b, readFileSync('.ha-token', 'utf8').trim(), { width: 1920, height: 1080 });
const page = await ctx.newPage();
await page.goto(`${HA_URL}/lcards-demo-public/index`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => !!window.lcards?.core?.themeManager, null, { timeout: 60000 });
await page.waitForTimeout(4000);
const cdp = await ctx.newCDPSession(page);
await cdp.send('Performance.enable');
const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
await page.evaluate((mode) => {
  const c = window.__g = { on: false, long: 0, longMax: 0 };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (c.on) { c.long += e.duration; c.longMax = Math.max(c.longMax, e.duration); } }).observe({ type: 'longtask' });
  if (mode === 'optout') for (const tag of ['lcards-button', 'lcards-elbow', 'lcards-slider', 'lcards-chart', 'lcards-data-grid', 'lcards-select-menu']) {
    const C = customElements.get(tag); if (Object.prototype.hasOwnProperty.call(C.prototype, '__optp')) continue; C.prototype.__optp = 1;
    const up = C.prototype.createRenderRoot; C.prototype.createRenderRoot = function () { const sr = up.call(this); window.__optSheet ??= (() => { const sh = new CSSStyleSheet(); sh.replaceSync(':host { --uix-theme: lcards-no-uix-theme; }'); return sh; })(); queueMicrotask(() => { if (!sr.adoptedStyleSheets.includes(window.__optSheet)) sr.adoptedStyleSheets = [...sr.adoptedStyleSheets, window.__optSheet]; }); sr.__opt = 1; return sr; };
  }
}, mode);
const nav = (p) => page.evaluate((p) => { history.pushState(null, '', p); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); }, p);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
const runs = [];
for (let i = 0; i < 4; i++) {
  await nav('/lcards-tablet-lab/other'); await page.waitForTimeout(3000);
  const m0 = await metrics();
  await page.evaluate(() => { Object.assign(window.__g, { on: true, long: 0, longMax: 0 }); });
  await nav('/lcards-demo-public/dashboard-bridge'); await page.waitForTimeout(7000);
  const m1 = await metrics(); const d = (k) => Math.round((m1[k] - m0[k]) * 1000);
  const g = await page.evaluate(() => { const c = window.__g; c.on = false; return { long: Math.round(c.long), longMax: Math.round(c.longMax) }; });
  runs.push({ task: d('TaskDuration'), style: d('RecalcStyleDuration'), layout: d('LayoutDuration'), script: d('ScriptDuration'), ...g });
}
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
await page.waitForTimeout(2500);
const css = await page.evaluate(() => { const o = { nodesInLcards: 0, cssCharsInLcards: 0, nodesElsewhere: 0, cssElsewhere: 0 }; const w = (r, inL) => { for (const e of r.querySelectorAll('*')) { if (e.tagName === 'UIX-NODE') { const n = [...(e.shadowRoot?.querySelectorAll('style') || []), ...e.querySelectorAll('style')].map((s) => s.textContent).join('').length; if (inL) { o.nodesInLcards++; o.cssCharsInLcards += n; } else { o.nodesElsewhere++; o.cssElsewhere += n; } } if (e.shadowRoot) w(e.shadowRoot, /^LCARDS-(BUTTON|ELBOW|SLIDER|CHART|DATA-GRID|SELECT-MENU)$/.test(e.tagName)); } }; w(document, false); return o; });
// hide the clock so the pictures compare
await page.addStyleTag({ content: 'ha-top-app-bar-fixed, .header { visibility: hidden !important; }' });
await page.screenshot({ path: `/tmp/claude-1000/s/800300229607/scratchpad/uix-${mode}.png` });
await b.close();
console.log(mode, `(${RATE}x), first visit then 3 re-creations:`); for (const r of runs) console.log(' ', JSON.stringify(r));
console.log(' ', JSON.stringify(css));
