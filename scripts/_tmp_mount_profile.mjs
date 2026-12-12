// CPU profile of creating 107 buttons on the bare harness, and the same with the first-render gate.
//   node scripts/_tmp_mount_profile.mjs [profile|compare] [rate]
import { spawn } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from '@playwright/test';
const { SourceMapConsumer } = createRequire(import.meta.url)('source-map-js');
const what = process.argv[2] || 'profile'; const RATE = Number(process.argv[3] || 4); const PORT = 4873;
const server = spawn('node', [(process.env.LC_REPO || '.') + '/tests/browser/serve.mjs', String(PORT)], { stdio: 'ignore' });
process.on('exit', () => server.kill());
await new Promise((r) => setTimeout(r, 800));
const maps = {}; const dir = 'custom_components/lcards/chunks';
for (const f of readdirSync(dir)) if (f.endsWith('.js.map')) maps[f.replace('.map', '')] = new SourceMapConsumer(JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));
const where = (url, line, col) => { const file = url.split('/').pop().split('?')[0]; const m = maps[file]; if (!m) return `${file || '(native)'}:${line}`; const o = m.originalPositionFor({ line: line + 1, column: col }); return o.source ? `${o.source.replace(/^.*\/src\//, 'src/').replace(/^.*node_modules\//, 'nm/')}:${o.line}` : `${file}:${line}`; };
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
const button = (i) => ({ type: 'custom:lcards-button', entity: `light.b${i % 20 + 1}`, preset: 'lozenge', tap_action: { action: 'toggle' }, text: { name: { content: `ROOM ${i}`, show: true }, label: { content: '{entity.state}', show: true, position: 'top-right' } } });
const N = 107;
async function run({ gate = false, fonts = false, hover = false, profile = false }) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(`http://127.0.0.1:${PORT}/harness.html`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
  await page.addStyleTag({ content: `#mount{display:none} body{display:flex;flex-wrap:wrap;gap:6px;align-content:flex-start} body>div{position:relative;width:230px;height:64px}` });
  await page.evaluate(() => { for (let i = 1; i <= 20; i++) window.__setState(`light.b${i}`, { state: 'on', attributes: { friendly_name: `B${i}`, brightness: 200 } }); });
  await page.evaluate((c) => window.__mountExtra(c), button(0));
  await page.waitForTimeout(1500);
  await page.evaluate(({ gate, fonts, hover }) => {
    window.__u = 0; window.__gcs = 0;
    const gcs = window.getComputedStyle; window.getComputedStyle = function (...a) { window.__gcs++; return gcs.apply(this, a); };
    const C = customElements.get('lcards-button'); const u = C.prototype.update; C.prototype.update = function (...a) { window.__u++; return u.apply(this, a); };
    let P = C.prototype; while (P && !(Object.prototype.hasOwnProperty.call(P, 'scheduleUpdate') && Object.prototype.hasOwnProperty.call(P, '_setupAutoSizing'))) P = Object.getPrototypeOf(P);
    if (gate) { const orig = P.scheduleUpdate; P.scheduleUpdate = function () {
      if (!this.hasUpdated || this.__gateDone) return orig.call(this);
      this.__gateDone = true;
      const ready = (async () => { await this._configProcessingPromise; while (this._autoSizingEnabled && this._resizeObserver && !this._containerSize) await new Promise((r) => requestAnimationFrame(r)); })();
      return Promise.race([ready, new Promise((r) => setTimeout(r, 250))]).then(() => orig.call(this)); }; }
    if (fonts) { const d = Object.getOwnPropertyDescriptor(FontFaceSet.prototype, 'ready'); let once = null; Object.defineProperty(FontFaceSet.prototype, 'ready', { get() { return once ??= d.get.call(this); } }); }
    if (hover) { const sb = P._setupBaseInteractivity; P._setupBaseInteractivity = function (t, o) { return sb.call(this, t, { ...o, getRestoreColor: () => null, getRestoreBorderColor: o.getRestoreBorderColor ? () => null : null }); }; }
  }, { gate, fonts, hover });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable'); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
  const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  if (profile) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); }
  const m0 = await metrics();
  await page.evaluate(async (cards) => { await Promise.all(cards.map((c) => window.__mountExtra(c))); }, Array.from({ length: N }, (_, i) => button(i + 1)));
  await page.waitForTimeout(4000);
  const m1 = await metrics(); const d = (k) => Math.round((m1[k] - m0[k]) * 1000);
  const { u, g } = await page.evaluate(() => ({ u: window.__u, g: window.__gcs }));
  const res = { tasks: d('TaskDuration'), style: d('RecalcStyleDuration'), layout: d('LayoutDuration'), updates: +(u / N).toFixed(1), gcs: g };
  if (profile) {
    const { profile: p } = await cdp.send('Profiler.stop');
    const byId = new Map(p.nodes.map((n) => [n.id, n])); const parent = new Map();
    for (const n of p.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
    const per = new Map(); p.samples.forEach((id, i) => per.set(id, (per.get(id) ?? 0) + (p.timeDeltas[i] ?? 0)));
    const key = (n) => `${n.callFrame.functionName || '(anon)'} @ ${n.callFrame.url ? where(n.callFrame.url, n.callFrame.lineNumber, n.callFrame.columnNumber) : '(native)'}`;
    const self = new Map(), incl = new Map(); let total = 0;
    for (const [id, us] of per) { const n = byId.get(id); if (['(idle)', '(root)'].includes(n.callFrame.functionName)) continue; total += us; self.set(key(n), (self.get(key(n)) ?? 0) + us); const seen = new Set(); for (let c = id; c != null; c = parent.get(c)) { const k = key(byId.get(c)); if (seen.has(k)) continue; seen.add(k); incl.set(k, (incl.get(k) ?? 0) + us); } }
    const top = (m, n, f = () => true) => [...m].filter(([k]) => f(k)).sort((a, z) => z[1] - a[1]).slice(0, n).map(([k, us]) => `${(us / 1000).toFixed(0).padStart(6)} ms ${(100 * us / total).toFixed(1).padStart(5)}%  ${k}`).join('\n');
    console.log(`total sampled ${(total / 1000).toFixed(0)} ms for ${N} buttons at ${RATE}x\n-- inclusive (src) --\n${top(incl, 45, (k) => /@ src\//.test(k))}\n-- self --\n${top(self, 22)}`);
  }
  await page.close();
  return res;
}
if (what === 'profile') { console.log(JSON.stringify(await run({ profile: true }))); }
else {
  for (const [name, o] of (what === 'plain' ? [[process.env.LC_REPO || 'working tree', {}]] : [['baseline', {}], ['gate', { gate: true }], ['gate+fonts', { gate: true, fonts: true }], ['gate+fonts+hover', { gate: true, fonts: true, hover: true }], ['fonts+hover (no gate)', { fonts: true, hover: true }]])) {
    const rs = []; for (let i = 0; i < 5; i++) rs.push(await run(o));
    const med = (k) => rs.map((r) => r[k]).sort((a, z) => a - z)[1];
    console.log(name.padEnd(24), `tasks ${rs.map((r) => r.tasks).join('/')} (2nd lowest ${med('tasks')}) style ${med('style')} layout ${med('layout')} updates/card ${rs[0].updates} gcs ${rs[0].gcs}`);
  }
}
await browser.close(); server.kill();
