// Trace of opening Bridge: self time by kind of work and by script URL. node scripts/_tmp_open_trace.mjs [first|second] [rate]
import { readFileSync } from 'node:fs';
import { launchChromium, newHAContext } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const which = process.argv[2] || 'first'; const RATE = Number(process.argv[3] || 4);
const token = readFileSync('.ha-token', 'utf8').trim();
const b = await launchChromium();
const ctx = await newHAContext(b, token, { width: 1920, height: 1080 });
const page = await ctx.newPage();
await page.goto(`${HA_URL}/lcards-demo-public/index`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => !!window.lcards?.core?.themeManager, null, { timeout: 60000 });
await page.waitForTimeout(4000);
const nav = (p) => page.evaluate((p) => { history.pushState(null, '', p); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); }, p);
if (which === 'second') { await nav('/lcards-demo-public/dashboard-bridge'); await page.waitForTimeout(8000); await nav('/lcards-demo-public/index'); await page.waitForTimeout(3000); }
const cdp = await ctx.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
const events = []; cdp.on('Tracing.dataCollected', (d) => events.push(...d.value));
await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'toplevel', 'v8', 'v8.compile', 'disabled-by-default-v8.compile', 'blink.user_timing', 'loading'] } });
await page.evaluate(() => performance.mark('lc-start'));
await nav('/lcards-demo-public/dashboard-bridge');
await page.waitForTimeout(9000);
await page.evaluate(() => performance.mark('lc-end'));
const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
await cdp.send('Tracing.end'); await done;
await b.close();
const start = events.find((e) => e.name === 'lc-start'), end = events.find((e) => e.name === 'lc-end');
const ev = events.filter((e) => e.pid === start.pid && e.tid === start.tid && e.ph === 'X' && e.ts >= start.ts && e.ts <= end.ts && e.dur > 0).sort((a, z) => a.ts - z.ts || z.dur - a.dur);
// self time: subtract children (stack by nesting)
const stack = []; const self = new Map(); const add = (k, us) => self.set(k, (self.get(k) || 0) + us);
const urlOf = (e) => { const d = e.args?.data || {}; return d.url || d.scriptName || d.fileName || ''; };
const bucket = (u) => !u ? '' : /lcards\/chunks\/(echarts|chart)/i.test(u) || /echarts/i.test(u) ? 'LCARdS echarts chunk' : /\/lcards\//.test(u) ? 'LCARdS' : /\/uix\//.test(u) ? 'UIX' : /frontend_latest|frontend_es5/.test(u) ? 'Home Assistant' : /hacsfiles|\/local\//.test(u) ? 'other plugins' : 'other';
const KIND = { UpdateLayoutTree: 'style', RecalculateStyles: 'style', Layout: 'layout', Paint: 'paint', PrePaint: 'paint', Layerize: 'paint', UpdateLayer: 'paint', UpdateLayerTree: 'paint', Commit: 'paint', PaintImage: 'paint', ParseHTML: 'parse HTML', MinorGC: 'GC', MajorGC: 'GC', 'V8.GC_SCAVENGER': 'GC', 'V8.GC_MARK_COMPACTOR': 'GC', 'v8.compile': 'compile', 'V8.CompileCode': 'compile', 'v8.compileModule': 'compile', 'V8.CompileFunction': 'compile', EvaluateScript: 'evaluate script', 'v8.evaluateModule': 'evaluate script', ParseAuthorStyleSheet: 'parse CSS', HitTest: 'other' };
const scriptCtx = [];
const label = (e) => {
  if (KIND[e.name]) return KIND[e.name] + (['compile', 'evaluate script'].includes(KIND[e.name]) && bucket(urlOf(e)) ? `: ${bucket(urlOf(e))}` : '');
  if (['FunctionCall', 'EvaluateScript', 'v8.callFunction', 'EventDispatch', 'TimerFire', 'FireAnimationFrame', 'RunMicrotasks', 'V8.InvokeApiInterruptCallbacks'].includes(e.name)) return null; // script: attributed by URL below
  return null;
};
let top = 0; const tasks = [];
for (const e of ev) {
  while (stack.length && stack[stack.length - 1].end <= e.ts) stack.pop();
  const parent = stack[stack.length - 1];
  if (parent) parent.child += e.dur;
  const node = { e, end: e.ts + e.dur, child: 0, url: (e.name === 'FunctionCall' || e.name === 'EvaluateScript') && urlOf(e) ? urlOf(e) : parent?.url || '' };
  stack.push(node); (node.e._n = node);
}
for (const e of ev) {
  const n = e._n; const own = e.dur - Math.min(n.child, e.dur);
  if (e.name === 'RunTask' || e.name === 'ThreadControllerImpl::RunTask') { continue; }
  const l = label(e);
  add(l ?? (n.url ? `script: ${bucket(n.url)}` : `script/other: ${e.name}`), own);
}
const tops = []; let lastEnd = -1;
for (const t of ev.filter((e) => e.name === 'RunTask' || e.name === 'ThreadControllerImpl::RunTask')) { if (t.ts >= lastEnd) { tops.push(t); lastEnd = t.ts + t.dur; } }
const busy = tops.reduce((s, t) => s + t.dur, 0);
const long = tops.filter((t) => t.dur > 50000);
console.log(`${which} open at ${RATE}x: busy ${Math.round(busy / 1000)} ms, long tasks ${long.length} (${long.map((t) => Math.round(t.dur / 1000)).join(', ')} ms)`);
const rows = [...self].sort((a, z) => z[1] - a[1]); let shown = 0;
for (const [k, us] of rows) { if (us < 15000) continue; console.log(String(Math.round(us / 1000)).padStart(6), 'ms ', k); shown += us; }
console.log(String(Math.round((busy - shown) / 1000)).padStart(6), 'ms  (rest)');
