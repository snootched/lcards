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
const PORT = 4872;
const server = spawn('node', [`${repo}/tests/browser/serve.mjs`, String(PORT)], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));

const button = (i) => ({ type: 'custom:lcards-button', entity: `light.b${i}`, preset: 'lozenge', tap_action: { action: 'toggle' },
    text: { name: { content: `ROOM ${i}`, show: true }, label: { content: '{entity.state}', show: true, position: 'bottom-right' } } });
const elbow = (i) => ({ type: 'custom:lcards-elbow', entity: `light.b${i}`, elbow: { type: 'header-left' }, text: { name: { content: `DECK ${i}`, show: true } } });
const sliders = [
    { type: 'custom:lcards-slider', entity: 'input_number.s1', preset: 'picard-gauge-column' },
    { type: 'custom:lcards-slider', entity: 'input_number.s2', preset: 'gauge-basic' },
    { type: 'custom:lcards-slider', entity: 'light.b1', preset: 'pills-left-border', control: { attribute: 'brightness' } },
    { type: 'custom:lcards-slider', entity: 'light.b2', preset: 'pills-left-border', control: { attribute: 'brightness' } },
    { type: 'custom:lcards-slider', entity: 'input_number.s3', preset: 'gauge-basic' },
];
const cards = [...Array.from({ length: 20 }, (_, i) => button(i + 1)), ...Array.from({ length: 5 }, (_, i) => elbow(i + 1)), ...sliders];
const sizes = [...Array(20).fill('b'), ...Array(5).fill('e'), ...Array(5).fill('s')];

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium', args: ['--no-sandbox'] });

async function open() {
    const page = await browser.newPage({ viewport: { width: 1280, height: 1400 } });
    await page.goto(`http://127.0.0.1:${PORT}/harness.html${process.env.LC_QUERY ?? ""}`);
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
    await page.addStyleTag({ content: `#mount{display:none} body{display:flex;flex-wrap:wrap;gap:6px;align-content:flex-start}
        body > div.b{width:230px;height:64px} body > div.e{width:300px;height:120px} body > div.s{width:110px;height:300px} body>div{position:relative}` });
    await page.evaluate(() => {
        for (let i = 1; i <= 20; i++) window.__setState(`light.b${i}`, { state: 'on', attributes: { friendly_name: `B${i}`, brightness: 200, rgb_color: [255, 160, 60] } });
        for (let i = 1; i <= 3; i++) window.__setState(`input_number.s${i}`, { state: '40', attributes: { min: 0, max: 100, step: 1, friendly_name: `S${i}` } });
    });
    await page.evaluate(async ({ cards, sizes }) => {
        window.__cards = [];
        for (let i = 0; i < cards.length; i++) { const c = await window.__mountExtra(cards[i]); c.parentElement.className = sizes[i]; window.__cards.push(c); }
    }, { cards, sizes });
    await page.waitForTimeout(2500);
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
{
    const page = await open();
    report += await profile(page, 'burst: 20 lights + 3 numbers in one tick, 30 cards', (i) => page.evaluate((i) => {
        for (let k = 1; k <= 20; k++) window.__setState(`light.b${k}`, i % 2 ? { state: 'on', attributes: { brightness: 200 } } : 'off');
        for (let k = 1; k <= 3; k++) window.__setState(`input_number.s${k}`, String(i % 2 ? 40 : 75));
    }, i), 10, 1500) + '\n\n';
    await page.close();
}
{
    const page = await open();
    report += await profile(page, 'alert mode switch, 30 cards', (i) => page.evaluate((i) => window.lcards.setAlertMode(i % 2 ? 'green_alert' : 'red_alert', { skipHelperSync: true }), i), 6, 3500) + '\n\n';
    await page.close();
}
{
    const page = await open();
    report += await profile(page, '200 unrelated entity changes (one per tick), 30 cards', (i) => page.evaluate(async (i) => {
        for (let k = 0; k < 200; k++) { window.__setState('sensor.unrelated', `${i}-${k}`); await new Promise(r => setTimeout(r, 0)); }
    }, i), 3, 1500) + '\n\n';
    await page.close();
}
writeFileSync(new URL('./profile.txt', import.meta.url), report);
await browser.close();
server.kill();
