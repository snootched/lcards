// Opening a dashboard view on the dev Home Assistant: where the time goes.
//   node tests/perf/profile-open.mjs [dashboard/view] [rate] [runs]
// With one run the view is created; later runs in the same page find its cards kept
// (LC_RECONNECT=1 measures only that). Defaults: lcards-demo-public/dashboard-bridge (the gallery's Bridge, 110 cards), CPU
// throttle 4 (about a Tab A9; the A9+ is nearer 2), 3 runs. Needs `.ha-token` and the
// demo board pushed (npm run demo:push). The view is opened the way a tab tap does
// (pushState + location-changed) from the demo index, so Home Assistant and LCARdS are
// already loaded and only the view's own cost is measured. Each run stops when the
// LCARdS card count has stayed the same for 1.5 s.
// Prints: time to the last card, the browser's script / style / layout totals, and a
// CPU profile mapped through the built bundle's source maps (self time per source file,
// inclusive and self time per function). Also writes tests/perf/profile-open.txt.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { launchChromium, newHAContext } from '../../scripts/lib/ha-browser.mjs';
import { HA_URL } from '../ha/ha-client.mjs';

const ROOT = resolve(new URL('../..', import.meta.url).pathname);
const require = createRequire(`${ROOT}/package.json`);
const { SourceMapConsumer } = require('source-map-js');
const [target = 'lcards-demo-public/dashboard-bridge', rateArg = '4', runsArg = '3'] = process.argv.slice(2);
const RATE = Number(rateArg), RUNS = Number(runsArg);
const [dashboard] = target.split('/');
const token = process.env.HA_TOKEN || readFileSync(resolve(ROOT, '.ha-token'), 'utf8').trim();

const chunkDir = `${ROOT}/custom_components/lcards/chunks`;
const maps = {};
for (const f of readdirSync(chunkDir)) if (f.endsWith('.js.map')) maps[f.replace('.map', '')] = new SourceMapConsumer(JSON.parse(readFileSync(`${chunkDir}/${f}`, 'utf8')));
const where = (url, line, col) => {
    const file = url.split('/').pop().split('?')[0];
    const m = maps[file];
    if (!m) return { file: /frontend_latest|frontend_es5/.test(url) ? `(Home Assistant) ${file}` : (file || '(native)'), line };
    const o = m.originalPositionFor({ line: line + 1, column: col });
    if (!o.source) return { file, line };
    return { file: o.source.replace(/^.*\/src\//, 'src/').replace(/^.*node_modules\//, 'nm/'), line: o.line };
};

const COUNT = () => {
    let n = 0;
    const w = (r) => { for (const e of r.querySelectorAll('*')) { if (/^LCARDS-(BUTTON|ELBOW|SLIDER|CHART|DATA-GRID|SELECT-MENU|MSD-CARD|LAYOUT-CARD|ASTROMETRICS-CARD)$/.test(e.tagName)) n++; if (e.shadowRoot) w(e.shadowRoot); } };
    w(document);
    return n;
};

const browser = await launchChromium();
const ctx = await newHAContext(browser, token, { width: 1920, height: 1080 });
// LC_NO_UIX=1: block the UIX plugin's files, to see opening without it (it is not part of LCARdS)
if (process.env.LC_NO_UIX) await ctx.route(/\/uix\//, (r) => r.abort());
const page = await ctx.newPage();
await page.goto(`${HA_URL}/${dashboard}/index`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => !!window.lcards?.core?.themeManager, null, { timeout: 60000 });
await page.waitForTimeout(4000);
const cdp = await ctx.newCDPSession(page);
await cdp.send('Performance.enable');
await cdp.send('Profiler.enable');
await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });

const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
const go = (path) => page.evaluate((p) => { history.pushState(null, '', p); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); }, path);

// LC_RECONNECT=1: visit the view once before measuring, so every measured run finds its
// cards kept by Home Assistant and connects them again (a tab switch back) instead of
// creating them.
if (process.env.LC_RECONNECT) { await go(`/${target}`); await page.waitForTimeout(8000); }
const runs = [];
const self = new Map(), selfFile = new Map(), incl = new Map();
let sampled = 0;
for (let r = 0; r < RUNS; r++) {
    await go(`/${dashboard}/index`);
    await page.waitForTimeout(3000);
    const m0 = await metrics();
    await cdp.send('Profiler.start');
    const t0 = Date.now();
    await go(`/${target}`);
    // the last card: the count has not moved for 1.5 s
    let last = -1, since = Date.now(), lastChange = Date.now();
    while (Date.now() - since < 1500 && Date.now() - t0 < 60000) {
        const n = await page.evaluate(COUNT);
        if (n !== last) { last = n; since = Date.now(); lastChange = Date.now(); }
        await page.waitForTimeout(100);
    }
    const { profile } = await cdp.send('Profiler.stop');
    const m1 = await metrics();
    const d = (k) => Math.round((m1[k] - m0[k]) * 1000);
    runs.push({ cards: last, toLastCardMs: lastChange - t0, scriptMs: d('ScriptDuration'), styleMs: d('RecalcStyleDuration'), layoutMs: d('LayoutDuration'), taskMs: d('TaskDuration') });
    const byId = new Map(profile.nodes.map((n) => [n.id, n]));
    const parent = new Map();
    for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
    const dt = profile.timeDeltas;
    const perNode = new Map();
    profile.samples.forEach((id, i) => perNode.set(id, (perNode.get(id) ?? 0) + (dt[i] ?? 0)));
    const key = (n) => { const w = n.callFrame.url ? where(n.callFrame.url, n.callFrame.lineNumber, n.callFrame.columnNumber) : { file: '(native)', line: 0 }; return { k: `${n.callFrame.functionName || '(anon)'} @ ${w.file}:${w.line}`, file: w.file }; };
    for (const [id, us] of perNode) {
        const n = byId.get(id);
        const fn = n.callFrame.functionName;
        if (fn === '(idle)' || fn === '(root)') continue;
        sampled += us;
        const { k, file } = key(n);
        self.set(k, (self.get(k) ?? 0) + us);
        selfFile.set(file, (selfFile.get(file) ?? 0) + us);
        const seen = new Set();
        for (let cur = id; cur != null; cur = parent.get(cur)) {
            const kk = key(byId.get(cur)).k;
            if (seen.has(kk)) continue;
            seen.add(kk);
            incl.set(kk, (incl.get(kk) ?? 0) + us);
        }
    }
}
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
await browser.close();

const med = (k) => { const v = runs.map((x) => x[k]).sort((a, b) => a - b); return v[Math.floor(v.length / 2)]; };
const ms = (us) => (us / 1000 / RUNS).toFixed(1).padStart(8);
const pct = (us) => (100 * us / sampled).toFixed(1).padStart(5);
const top = (m, n, filter = () => true) => [...m].filter(([k]) => filter(k)).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, us]) => `${ms(us)} ms ${pct(us)}%  ${k}`);
const out = [
    `# ${process.env.LC_RECONNECT ? 'Coming back to' : 'Opening'} /${target} at ${RATE}x CPU throttle, ${RUNS} runs (median; profile totals are per run)${process.env.LC_NO_UIX ? ', UIX blocked' : ''}`,
    `cards ${med('cards')} · to the last card ${med('toLastCardMs')} ms · script ${med('scriptMs')} ms · style ${med('styleMs')} ms · layout ${med('layoutMs')} ms · all tasks ${med('taskMs')} ms`,
    `runs: ${runs.map((x) => `${x.toLastCardMs}/${x.scriptMs}/${x.styleMs}/${x.layoutMs}`).join('  ')}  (last card/script/style/layout)`,
    '', '## Self time per source file', ...top(selfFile, 40),
    '', '## Inclusive time, LCARdS and Lit frames', ...top(incl, 60, (k) => /@ (src\/|nm\/lit|nm\/@lit|nm\/animejs|nm\/ajv)/.test(k)),
    '', '## Self time per function', ...top(self, 50),
].join('\n');
console.log(out);
writeFileSync(new URL('./profile-open.txt', import.meta.url), out + '\n');
