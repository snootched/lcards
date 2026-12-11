// Desktop-proxy benchmark for LCARdS card update cost (dev 2026.12.2).
// Mounts real cards in the repo's Layer A harness (fake hass), drives state
// changes, and reads a Chrome trace for the main-thread breakdown.
//   node bench.mjs <repoDir> [throttleRates=1,4,6] [runs=7]
// On a device (Chrome on an Android tablet over adb):
//   adb forward tcp:9222 localabstract:chrome_devtools_remote
//   adb reverse tcp:4871 tcp:4871          (the tablet reaches this machine's harness)
//   LC_CDP=http://localhost:9222 LC_OUT=a9plus-12.2 node bench.mjs <repoDir> 1 7
// LC_CDP attaches instead of launching (no viewport or CPU throttling on a device:
// use rate 1); LC_HOST overrides the harness host; LC_OUT names the results file.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';

const repo = resolve(process.argv[2] ?? new URL('../..', import.meta.url).pathname);
const rates = (process.argv[3] ?? '1,4,6').split(',').map(Number);
const RUNS = Number(process.argv[4] ?? 7);
const require = createRequire(`${repo}/package.json`);
const { chromium } = require('@playwright/test');
const PORT = 4871;

// A server left on the port (a crashed earlier run) would serve its own checkout's bundle
// instead of this one's, and the results would measure the wrong build: refuse to start.
const portTaken = await fetch(`http://127.0.0.1:${PORT}/`, { signal: AbortSignal.timeout(1000) }).then(() => true, () => false);
if (portTaken) throw new Error(`port ${PORT} is already serving (a server left by an earlier run?): stop it first, e.g. pkill -f "serve.mjs ${PORT}"`);
const server = spawn('node', [`${repo}/tests/browser/serve.mjs`, String(PORT)], { stdio: 'ignore' });
process.on('exit', () => server.kill());
process.on('uncaughtException', (e) => { server.kill(); console.error(e); process.exit(1); });
await new Promise(r => setTimeout(r, 800));

const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const r1 = (n) => Math.round(n * 10) / 10;

// ── card sets ────────────────────────────────────────────────────────────────
const button = (i) => ({
    type: 'custom:lcards-button', entity: `light.b${i}`, preset: 'lozenge',
    tap_action: { action: 'toggle' },
    text: { name: { content: `ROOM ${i}`, show: true }, label: { content: '{entity.state}', show: true, position: 'bottom-right' } },
});
const elbow = (i) => ({
    type: 'custom:lcards-elbow', entity: `light.b${i}`, elbow: { type: 'header-left' },
    text: { name: { content: `DECK ${i}`, show: true } },
});
const sliders = [
    { type: 'custom:lcards-slider', entity: 'input_number.s1', preset: 'picard-gauge-column' },
    { type: 'custom:lcards-slider', entity: 'input_number.s2', preset: 'gauge-basic' },
    { type: 'custom:lcards-slider', entity: 'light.b1', preset: 'pills-left-border', control: { attribute: 'brightness' } },
    { type: 'custom:lcards-slider', entity: 'light.b2', preset: 'pills-left-border', control: { attribute: 'brightness' } },
    { type: 'custom:lcards-slider', entity: 'input_number.s3', preset: 'gauge-basic' },
];
const dpad = { type: 'custom:lcards-button', component: 'dpad', entity: 'light.b1',
    dpad: { segments: { up: { entity: 'light.b1', tap_action: { action: 'toggle' } }, down: { entity: 'light.b2', tap_action: { action: 'toggle' } } } } };
const textured = { type: 'custom:lcards-button', entity: 'light.b3', preset: 'lozenge',
    text: { name: { content: 'ALERT', show: true } },
    shape_texture: { preset: 'pulse', opacity: 0.8, config: { color: '#cc4444' } },
    animations: [{ trigger: 'on_load', preset: 'pulse', loop: true, params: { duration: 600, max_scale: 1.1 } }] };

async function setup(page, cards, sizes) {
    await page.goto(`http://${process.env.LC_HOST ?? '127.0.0.1'}:${PORT}/harness.html${process.env.LC_QUERY ?? ""}`);
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
    await page.addStyleTag({ content: `#mount{display:none} body{display:flex;flex-wrap:wrap;gap:6px;align-content:flex-start}
        body > div.b{width:230px;height:64px} body > div.e{width:300px;height:120px} body > div.s{width:110px;height:300px} body>div{position:relative}` });
    await page.evaluate(() => {
        for (let i = 1; i <= 20; i++) window.__setState(`light.b${i}`, { state: 'on', attributes: { friendly_name: `B${i}`, brightness: 200, rgb_color: [255, 160, 60] } });
        for (let i = 1; i <= 3; i++) window.__setState(`input_number.s${i}`, { state: '40', attributes: { min: 0, max: 100, step: 1, friendly_name: `S${i}` } });
        window.__setState('sensor.unrelated', { state: '1', attributes: {} });
    });
    await page.evaluate(async ({ cards, sizes }) => {
        window.__cards = [];
        for (let i = 0; i < cards.length; i++) {
            const card = await window.__mountExtra(cards[i]);
            card.parentElement.className = sizes[i];
            window.__cards.push(card);
        }
        // node churn: nodes added inside any card's shadow root
        window.__churn = 0; window.__renders = 0;
        for (const c of window.__cards) {
            new MutationObserver((recs) => {
                for (const r of recs) for (const n of r.addedNodes) window.__churn += 1 + (n.querySelectorAll ? n.querySelectorAll('*').length : 0);
            }).observe(c.shadowRoot, { childList: true, subtree: true });
            const proto = Object.getPrototypeOf(c);
            c.update = function (...a) { window.__renders++; return proto.update.apply(this, a); };
        }
    }, { cards, sizes });
    await page.waitForTimeout(2500); // first sizes, template passes, fonts
    userAgent ??= await page.evaluate(() => navigator.userAgent);
    lcardsVersion ??= await page.evaluate(() => window.lcards?.version ?? null);
}

// ── trace helpers ────────────────────────────────────────────────────────────
async function traced(page, cdp, act, settleMs = 1200) {
    const events = [];
    const onData = (d) => events.push(...d.value);
    cdp.on('Tracing.dataCollected', onData);
    await cdp.send('Tracing.start', { transferMode: 'ReportEvents',
        traceConfig: { includedCategories: ['devtools.timeline', 'toplevel', 'v8', 'blink.user_timing'] } });
    await page.evaluate(() => { window.__churn = 0; window.__renders = 0; performance.mark('lc-start'); });
    await act();
    await page.waitForTimeout(settleMs);
    const counters = await page.evaluate(() => { performance.mark('lc-end'); return { churn: window.__churn, renders: window.__renders }; });
    const done = new Promise(r => cdp.once('Tracing.tracingComplete', r));
    await cdp.send('Tracing.end');
    await done;
    cdp.off('Tracing.dataCollected', onData);

    const start = events.find(e => e.name === 'lc-start');
    const end = events.find(e => e.name === 'lc-end');
    const tid = start.tid, pid = start.pid;
    const inWin = events.filter(e => e.pid === pid && e.tid === tid && e.ph === 'X' && e.ts >= start.ts && e.ts <= end.ts);
    const sum = (names) => inWin.filter(e => names.includes(e.name)).reduce((s, e) => s + e.dur, 0) / 1000;
    const tasks = inWin.filter(e => e.name === 'RunTask' || e.name === 'ThreadControllerImpl::RunTask');
    // top-level tasks only (some builds nest RunTask)
    const top = []; let lastEnd = -1;
    for (const t of tasks.sort((a, b) => a.ts - b.ts)) { if (t.ts >= lastEnd) { top.push(t); lastEnd = t.ts + t.dur; } }
    const busy = top.reduce((s, e) => s + e.dur, 0) / 1000;
    const parse = sum(['ParseHTML']);
    const style = sum(['UpdateLayoutTree', 'RecalculateStyles']);
    const layout = sum(['Layout']);
    const paint = sum(['Paint', 'PrePaint', 'Layerize', 'UpdateLayer', 'UpdateLayerTree', 'Commit', 'PaintImage']);
    const gc = sum(['MinorGC', 'MajorGC', 'V8.GCScavenger', 'V8.GC_SCAVENGER', 'V8.GC_MARK_COMPACTOR']);
    return {
        busy, parse, style, layout, paint, gc,
        script: Math.max(0, busy - parse - style - layout - paint),
        longTasks: top.filter(t => t.dur > 50000).length,
        maxTask: Math.max(0, ...top.map(t => t.dur / 1000)),
        ...counters,
    };
}

async function scenario(page, cdp, name, act, { settle = 1200, reset = null } = {}) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) {
        runs.push(await traced(page, cdp, () => act(i), settle));
        if (reset) { await reset(i); await page.waitForTimeout(600); }
    }
    const keys = Object.keys(runs[0]);
    const med = Object.fromEntries(keys.map(k => [k, r1(median(runs.slice(1).map(r => r[k])))])); // drop warm-up run
    return { name, ...med };
}

// ── run ──────────────────────────────────────────────────────────────────────
const DEVICE = !!process.env.LC_CDP;
const browser = DEVICE
    ? await chromium.connectOverCDP(process.env.LC_CDP)
    : await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium', args: ['--no-sandbox'] });
/** A new tab: a sized page locally, the device's own size on a device. */
const newPage = (viewport) => DEVICE ? browser.contexts()[0].newPage() : browser.newPage({ viewport });
/** CPU throttling only applies to the desktop proxy. */
const throttle = (cdp, rate) => DEVICE ? Promise.resolve() : cdp.send('Emulation.setCPUThrottlingRate', { rate });
let userAgent = null;
let lcardsVersion = null;
const results = {};
for (const rate of rates) {
    const out = [];
    // A: one lozenge button
    if (process.env.LC_ONLY !== 'anim') {
        const page = await newPage({ width: 1280, height: 900 });
        const cdp = await page.context().newCDPSession(page);
        await setup(page, [button(1)], ['b']);
        await throttle(cdp, rate);
        out.push(await scenario(page, cdp, 'idle window, 1 card (noise floor)', async () => {}));
        out.push(await scenario(page, cdp, '1 button: its entity toggles', (i) => page.evaluate((i) => window.__setState('light.b1', i % 2 ? 'on' : 'off'), i)));
        await page.close();
    }
    // B: the dashboard: 20 buttons, 5 elbows, 5 sliders
    if (process.env.LC_ONLY !== 'anim') {
        const page = await newPage({ width: 1280, height: 1400 });
        const cdp = await page.context().newCDPSession(page);
        const cards = [...Array.from({ length: 20 }, (_, i) => button(i + 1)), ...Array.from({ length: 5 }, (_, i) => elbow(i + 1)), ...sliders];
        const sizes = [...Array(20).fill('b'), ...Array(5).fill('e'), ...Array(5).fill('s')];
        await setup(page, cards, sizes);
        await throttle(cdp, rate);
        out.push(await scenario(page, cdp, 'idle window, 30 cards (noise floor)', async () => {}));
        out.push(await scenario(page, cdp, '30 cards: one unrelated entity changes', (i) => page.evaluate((i) => window.__setState('sensor.unrelated', String(i + 2)), i)));
        out.push(await scenario(page, cdp, '30 cards: 50 unrelated changes in one tick', (i) => page.evaluate((i) => { for (let k = 0; k < 50; k++) window.__setState('sensor.unrelated', `${i}-${k}`); }, i)));
        out.push(await scenario(page, cdp, '30 cards: one button entity toggles', (i) => page.evaluate((i) => window.__setState('light.b7', i % 2 ? 'on' : 'off'), i)));
        out.push(await scenario(page, cdp, '30 cards: burst, 20 lights + 3 numbers in one tick', (i) => page.evaluate((i) => {
            for (let k = 1; k <= 20; k++) window.__setState(`light.b${k}`, i % 2 ? { state: 'on', attributes: { brightness: 200 } } : 'off');
            for (let k = 1; k <= 3; k++) window.__setState(`input_number.s${k}`, String(i % 2 ? 40 : 75));
        }, i), { settle: 2000 }));
        out.push(await scenario(page, cdp, '30 cards: burst spread over 23 frames', (i) => page.evaluate(async (i) => {
            const frame = () => new Promise(r => requestAnimationFrame(r));
            for (let k = 1; k <= 20; k++) { window.__setState(`light.b${k}`, i % 2 ? { state: 'on', attributes: { brightness: 200 } } : 'off'); await frame(); }
            for (let k = 1; k <= 3; k++) { window.__setState(`input_number.s${k}`, String(i % 2 ? 40 : 75)); await frame(); }
        }, i), { settle: 2500 }));
        out.push(await scenario(page, cdp, '30 cards: brightness ramp, 1 light, 10 steps', (i) => page.evaluate(async (i) => {
            const frame = () => new Promise(r => requestAnimationFrame(r));
            window.__setState('light.b1', { state: 'on', attributes: { brightness: 100 } });
            for (let k = 1; k <= 10; k++) { window.__setState('light.b1', { state: 'on', attributes: { brightness: 100 + k * 10 + (i % 2) } }); await frame(); }
        }, i), { settle: 2000 }));
        out.push(await scenario(page, cdp, '30 cards: alert mode red', () => page.evaluate(() => window.lcards.setAlertMode('red_alert', { skipHelperSync: true })),
            { settle: 3500, reset: () => page.evaluate(() => window.lcards.setAlertMode('green_alert', { skipHelperSync: true })) }));
        out.push(await scenario(page, cdp, '30 cards: container resize (-40px)', (i) => page.evaluate((i) => { document.body.style.width = i % 2 ? '' : '1180px'; for (const d of document.querySelectorAll('body > div.b')) d.style.width = i % 2 ? '230px' : '210px'; }, i), { settle: 1500 }));
        await page.close();
    }
    // D: running animations. 30 cards, 10 of the buttons looping one preset; nothing else happens.
    //    Main-thread time only: what a filter costs the GPU or the raster threads is not in it.
    if (process.env.LC_ANIM !== '0') for (const preset of [null, 'fade', 'pulse', 'glitch', 'shimmer', 'color-shift']) {
        const page = await newPage({ width: 1280, height: 1400 });
        const cdp = await page.context().newCDPSession(page);
        const anim = (c) => preset ? { ...c, animations: [{ trigger: 'on_load', preset, loop: true, params: { duration: 1200, seed: 7 } }] } : c;
        const cards = [...Array.from({ length: 20 }, (_, i) => (i < 10 ? anim(button(i + 1)) : button(i + 1))), ...Array.from({ length: 5 }, (_, i) => elbow(i + 1)), ...sliders];
        const sizes = [...Array(20).fill('b'), ...Array(5).fill('e'), ...Array(5).fill('s')];
        await setup(page, cards, sizes);
        await throttle(cdp, rate);
        out.push(await scenario(page, cdp, `30 cards idle for 2 s, 10 buttons looping ${preset ?? '(no animation)'}`, async () => {}, { settle: 2000 }));
        if (preset === 'pulse') out.push(await scenario(page, cdp, '30 cards: burst while 10 buttons loop pulse', (i) => page.evaluate((i) => {
            for (let k = 1; k <= 20; k++) window.__setState(`light.b${k}`, i % 2 ? { state: 'on', attributes: { brightness: 200 } } : 'off');
        }, i), { settle: 2000 }));
        await page.close();
    }
    if (process.env.LC_ONLY === 'anim') { results[`cpu x${rate}`] = out; console.log(`\n=== CPU throttle x${rate} ===`); for (const o of out.filter(o => /loop/.test(o.name))) console.log(JSON.stringify(o)); continue; }
    // C: continuity: textured + animated button, and a segmented dpad
    {
        const page = await newPage({ width: 1280, height: 900 });
        const cdp = await page.context().newCDPSession(page);
        await setup(page, [textured, dpad], ['b', 'e']);
        await throttle(cdp, 1);
        const probe = await page.evaluate(async () => {
            const [tex, pad] = window.__cards;
            const q = (c, s) => c.shadowRoot.querySelector(s);
            const before = { bg: q(tex, '.button-bg'), fo: q(tex, '.button-texture-host'), canvas: q(tex, 'canvas'), seg: q(pad, '.button-bg-svg svg') };
            let reattach = 0;
            const r = tex._canvasTextureRenderer;
            if (r) { const orig = r.reattach.bind(r); r.reattach = (...a) => { reattach++; return orig(...a); }; }
            let addListener = 0;
            const origAdd = EventTarget.prototype.addEventListener;
            EventTarget.prototype.addEventListener = function (...a) { if (this instanceof SVGElement) addListener++; return origAdd.apply(this, a); };
            window.__setState('light.b3', 'off'); window.__setState('light.b1', 'off');
            await new Promise(r => setTimeout(r, 1200));
            // an unrelated tracked re-render path: same state again via another entity does nothing; toggle back
            const mid = { reattach, addListener };
            EventTarget.prototype.addEventListener = origAdd;
            return {
                texturedBgReplaced: before.bg !== q(tex, '.button-bg'),
                foreignObjectReplaced: before.fo !== q(tex, '.button-texture-host'),
                canvasSame: before.canvas === q(tex, 'canvas'),
                reattachCalls: mid.reattach,
                dpadSvgReplaced: before.seg !== q(pad, '.button-bg-svg svg'),
                svgListenersAddedForTwoCards: mid.addListener,
            };
        });
        out.push({ name: 'continuity probe (2 cards, 1 state change each)', ...probe });
        await page.close();
    }
    results[`cpu x${rate}`] = out;
    console.log(`\n=== CPU throttle x${rate} ===`);
    for (const o of out) console.log(JSON.stringify(o));
}
results.meta = { userAgent, device: DEVICE, version: process.env.LC_OUT ?? null, lcards: lcardsVersion, runs: RUNS, date: new Date().toISOString() };
await browser.close();
server.kill();
const outName = process.env.LC_OUT ? `results-${process.env.LC_OUT}.json` : `results-${rates.join('_')}.json`;
writeFileSync(new URL(`./${outName}`, import.meta.url), JSON.stringify(results, null, 2));
console.log(`\nwrote tests/perf/${outName}`);
