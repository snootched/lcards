// CPU profile of the 30-card burst and of alert mode: where the scripting time goes.
//   node profile.mjs <repoDir>
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { writeFileSync, readFileSync, readdirSync } from 'node:fs';

const repo = resolve(process.argv[2] ?? new URL('../..', import.meta.url).pathname);
const require = createRequire(`${repo}/package.json`);
const { chromium } = require('@playwright/test');
const { SourceMapConsumer } = require('source-map-js');
const yaml = require('js-yaml');
const PORT = 4874;
const server = spawn('node', [`${repo}/tests/browser/serve.mjs`, String(PORT)], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));


const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium', args: ['--no-sandbox'] });
const fx = (name) => yaml.load(readFileSync(`${repo}/tests/browser/fixtures/${name}.yaml`, 'utf8'));
async function open(cards, css) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 1400 } });
    await page.goto(`http://127.0.0.1:${PORT}/harness.html${process.env.LC_QUERY ?? ''}`);
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
    await page.addStyleTag({ content: `#mount{display:none} body{display:flex;flex-wrap:wrap;gap:6px;align-content:flex-start} body>div{position:relative;${css}}` });
    await page.evaluate(async (cards) => { window.__cards = []; for (const c of cards) window.__cards.push(await window.__mountExtra(c)); }, cards);
    await page.waitForTimeout(4000);
    return page;
}
// source maps: generated position -> original file + enclosing function is not in the map,
// so report the original file:line of each hot frame alongside the engine's function name.
const chunkDir = `${repo}/custom_components/lcards/chunks`;
const maps = {};
for (const f of readdirSync(chunkDir)) if (f.endsWith('.js.map')) maps[f.replace('.map', '')] = new SourceMapConsumer(JSON.parse(readFileSync(`${chunkDir}/${f}`, 'utf8')));
const orig = (url, line, col) => {
    const file = url.split('/').pop().split('?')[0];
    const m = maps[file];
    if (!m) return `${file}:${line}`;
    const o = m.originalPositionFor({ line: line + 1, column: col });
    return o.source ? `${o.source.replace(/^.*\/src\//, 'src/').replace(/^.*node_modules\//, 'nm/')}:${o.line}` : `${file}:${line}`;
};

async function profile(page, name, act, reps, settle) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.setSamplingInterval', { interval: 100 });
    await cdp.send('Profiler.start');
    for (let i = 0; i < reps; i++) { await act(i); await page.waitForTimeout(settle); }
    const { profile } = await cdp.send('Profiler.stop');
    const byId = new Map(profile.nodes.map(n => [n.id, n]));
    const parent = new Map();
    for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
    const dt = profile.timeDeltas; const self = new Map();
    profile.samples.forEach((id, i) => self.set(id, (self.get(id) ?? 0) + (dt[i] ?? 0)));
    const key = (n) => `${n.callFrame.functionName || '(anon)'} @ ${n.callFrame.url ? orig(n.callFrame.url, n.callFrame.lineNumber, n.callFrame.columnNumber) : '(native)'}`;
    const selfBy = new Map(), inclBy = new Map();
    let total = 0;
    for (const [id, us] of self) {
        const n = byId.get(id);
        const fn = n.callFrame.functionName;
        if (fn === '(idle)' || fn === '(program)' || fn === '(root)') continue;
        total += us;
        selfBy.set(key(n), (selfBy.get(key(n)) ?? 0) + us);
        const seen = new Set();
        for (let cur = id; cur != null; cur = parent.get(cur)) {
            const k = key(byId.get(cur));
            if (seen.has(k)) continue; seen.add(k);
            inclBy.set(k, (inclBy.get(k) ?? 0) + us);
        }
    }
    const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, us]) => `${(us / 1000 / reps).toFixed(2).padStart(7)} ms  ${(100 * us / total).toFixed(1).padStart(5)}%  ${k}`);
    const out = [`## ${name}: ${(total / 1000 / reps).toFixed(1)} ms of JS + engine work per run (${reps} runs, unthrottled)`, '-- inclusive (LCARdS / lit frames) --',
        ...top(new Map([...inclBy].filter(([k]) => /src\/|nm\/lit|nm\/@lit|native/.test(k) && !/\(root\)/.test(k))), 45), '-- self --', ...top(selfBy, 30)].join('\n');
    console.log(out + '\n');
    return out;
}


let report = '';
const families = [
    ['data grid x4 (3 sensors change)', Array(4).fill(fx('data-grid-data')), 'width:420px;height:200px', (i) => { for (const [e, v] of [['sensor.demo_temperature', 20 + i], ['sensor.demo_outdoor_temperature', 5 + i], ['sensor.demo_humidity', 40 + i]]) window.__setState(e, String(v)); }],
    ['select menu x3 (option changes)', Array(3).fill(fx('select-menu')), 'width:420px;height:220px', (i) => { const s = window.__hass.states['input_select.demo_mode']; const o = s.attributes.options; window.__setState('input_select.demo_mode', o[(o.indexOf(s.state) + 1) % o.length]); }],
    ['chart x3 (live value changes)', Array(3).fill(fx('chart-live')), 'width:420px;height:260px', (i) => window.__setState('input_number.demo_level', String(10 + (i * 7) % 80))],
    ['MSD x3: embedded button, two rules, line art (light toggles)', [fx('msd-control-attribute'), fx('msd-two-rules'), fx('msd-audit')], 'width:600px;height:300px', (i) => window.__setState('light.demo', i % 2 ? { state: 'on', attributes: { brightness: 100 + i } } : 'off')],
];
for (const [name, cards, css, act] of families) {
    try {
        const page = await open(cards, css);
        const errs = await page.evaluate(() => window.__errors.length);
        report += await profile(page, `${name}${errs ? ` [${errs} console errors]` : ''}`, (i) => page.evaluate(act, i), 10, 1200) + '\n\n';
        await page.close();
    } catch (e) { report += `## ${name}: FAILED ${e.message.split('\n')[0]}\n\n`; }
}
writeFileSync(new URL('./profile-families.txt', import.meta.url), report);
await browser.close();
server.kill();
