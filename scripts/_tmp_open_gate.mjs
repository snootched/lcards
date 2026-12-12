// Experiment (no source change): gate each card's first full render on config + first size, in the page.
//   node scripts/_tmp_open_gate.mjs [baseline|gate|gate+fonts|gate+fonts+hover] [rate]
import { readFileSync } from 'node:fs';
import { launchChromium, newHAContext } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const mode = process.argv[2] || 'baseline'; const RATE = Number(process.argv[3] || 4);
const token = readFileSync('.ha-token', 'utf8').trim();
const b = await launchChromium();
const ctx = await newHAContext(b, token, { width: 1920, height: 1080 });
if (process.env.LC_NO_UIX) await ctx.route(/\/uix\//, (r) => r.abort());
const page = await ctx.newPage();
await page.goto(`${HA_URL}/lcards-demo-public/index`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => !!window.lcards?.core?.themeManager, null, { timeout: 60000 });
await page.waitForTimeout(4000);
const cdp = await ctx.newCDPSession(page);
await cdp.send('Performance.enable');
const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
await page.evaluate((mode) => {
  const c = window.__g = { on: false, renders: 0, cards: new Set(), gcs: 0, fontsReady: 0, lastRender: 0, t0: 0, gated: 0, timedOut: 0, long: 0, longMax: 0 };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (c.on) { c.long += e.duration; c.longMax = Math.max(c.longMax, e.duration); } }).observe({ type: 'longtask' });
  const gcs = window.getComputedStyle; window.getComputedStyle = function (...a) { if (c.on) c.gcs++; return gcs.apply(this, a); };
  const d = Object.getOwnPropertyDescriptor(FontFaceSet.prototype, 'ready');
  let readyOnce = null;
  Object.defineProperty(FontFaceSet.prototype, 'ready', { get() {
    if (mode.includes('fonts')) { return readyOnce ??= (c.on && c.fontsReady++, d.get.call(this)); }   // one read shared by all cards
    if (c.on) c.fontsReady++; return d.get.call(this); } });
  if (mode.startsWith('contain')) { const rule = mode === 'contain-strict' ? ':host { contain: layout style paint; }' : ':host { contain: layout style; }'; const sh = new CSSStyleSheet(); sh.replaceSync(rule);
    for (const tag of ['lcards-button', 'lcards-elbow', 'lcards-slider', 'lcards-data-grid', 'lcards-select-menu']) { const C = customElements.get(tag); if (Object.prototype.hasOwnProperty.call(C.prototype, '__ct')) continue; C.prototype.__ct = 1; const up = C.prototype.createRenderRoot; C.prototype.createRenderRoot = function () { const sr = up.call(this); queueMicrotask(() => { if (!sr.adoptedStyleSheets.includes(sh)) sr.adoptedStyleSheets = [...sr.adoptedStyleSheets, sh]; }); return sr; }; } }
  const Button = customElements.get('lcards-button');
  let P = Button.prototype; while (P && !(Object.prototype.hasOwnProperty.call(P, 'scheduleUpdate') && Object.prototype.hasOwnProperty.call(P, '_setupAutoSizing'))) P = Object.getPrototypeOf(P);
  const orig = P.scheduleUpdate;
  if (mode.startsWith('gate')) {
    P.scheduleUpdate = function () {
      if (!this.hasUpdated || this.__gateDone) return orig.call(this);
      this.__gateDone = true; if (c.on) c.gated++;
      const ready = (async () => {
        await this._configProcessingPromise;
        // first size: the ResizeObserver path sets _containerSize (null after _setupAutoSizing)
        while (this._autoSizingEnabled && this._resizeObserver && !this._containerSize) await new Promise((r) => requestAnimationFrame(r));
      })();
      let late = false;
      return Promise.race([ready, new Promise((r) => setTimeout(() => { late = true; r(); }, 250))]).then(() => { if (late && !this._containerSize) c.timedOut++; return orig.call(this); });
    };
  }
  if (mode.includes('hover')) {
    // O3 stand-in: no pre-paint when the pointer is not over the card (count only; the handlers still work)
    const sb = P._setupBaseInteractivity;
    P._setupBaseInteractivity = function (target, opts) { return sb.call(this, target, { ...opts, getRestoreColor: () => (this.__painted ? opts.getRestoreColor() : null), getRestoreBorderColor: opts.getRestoreBorderColor ? () => (this.__painted ? opts.getRestoreBorderColor() : null) : null }); };
  }
  for (const tag of ['lcards-button', 'lcards-elbow', 'lcards-slider', 'lcards-chart', 'lcards-data-grid', 'lcards-select-menu']) {
    const C = customElements.get(tag); if (!C) continue; const u = C.prototype.update;
    C.prototype.update = function (...a) { if (c.on) { c.renders++; c.cards.add(this); c.lastRender = performance.now() - c.t0; } return u.apply(this, a); };
  }
}, mode);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
const runs = [];
for (let i = 0; i < 4; i++) {
  await page.evaluate((process_away) => { history.pushState(null, '', process_away); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); }, process.env.LC_RECONNECT ? '/lcards-demo-public/index' : '/lcards-tablet-lab/other');
  await page.waitForTimeout(3000);
  const m0 = await metrics();
  await page.evaluate(() => { const c = window.__g; Object.assign(c, { on: true, renders: 0, gcs: 0, fontsReady: 0, lastRender: 0, gated: 0, timedOut: 0, long: 0, longMax: 0, t0: performance.now() }); c.cards.clear(); history.pushState(null, '', '/lcards-demo-public/dashboard-bridge'); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); });
  await page.waitForTimeout(7000);
  const m1 = await metrics();
  const g = await page.evaluate(() => { const c = window.__g; c.on = false; return { renders: c.renders, cards: c.cards.size, gcs: c.gcs, fontsReady: c.fontsReady, lastRender: Math.round(c.lastRender), gated: c.gated, timedOut: c.timedOut, long: Math.round(c.long), longMax: Math.round(c.longMax) }; });
  const d = (k) => Math.round((m1[k] - m0[k]) * 1000);
  runs.push({ ...g, script: d('ScriptDuration'), style: d('RecalcStyleDuration'), layout: d('LayoutDuration'), task: d('TaskDuration') });
}
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
await page.waitForTimeout(1500);
await page.screenshot({ path: `/tmp/claude-1000/s/800300229607/scratchpad/gate-${mode}.png` });
await b.close();
console.log(mode + (process.env.LC_NO_UIX ? ' [no UIX]' : ''), `(${RATE}x), first visit then 3 re-creations:`);
for (const r of runs) console.log(' ', JSON.stringify(r));
