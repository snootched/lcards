/**
 * Tablet lab scenarios (K3). Each one marks `baseline`, `act`, `wake` and `end`
 * (see analyse.mjs) around what it does to the host. Hosts: ks (Kiosk Satellite
 * remote API), chrome (Chrome on the tablet over CDP), local (Chromium here).
 * `manual` scenarios ask the person at the tablet to do the step. `optIn` ones
 * run only when named with --only.
 */
import { appendFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const ALL = ['ks', 'chrome', 'local'];
const TABLET = ['ks', 'chrome'];
const BORG = { intro_duration: 15000 };
const BORG_KINDS = ['page', 'borgWorker', 'borgTimer'];

/** Baseline, act, hold, wake, settle. */
async function around(ctx, { act, hold = 10000, wake, settle = 6000, baseline = 4000 }) {
    ctx.mark('baseline');
    await ctx.sleep(baseline);
    ctx.mark('act');
    await act();
    await ctx.sleep(hold);
    ctx.mark('wake');
    if (wake) await wake();
    await ctx.sleep(settle);
    ctx.mark('end');
}

const deassimilate = (ctx) => ctx.action('borg_deassimilate', { with_outro: false }).then(() => ctx.sleep(2000));
const clearAll = async (ctx) => {
    await ctx.action('clear_effect', {}).catch(() => {});
    await ctx.action('clear_alert', {}).catch(() => {});
    await deassimilate(ctx).catch(() => {});
};

const screensaver = (mode, hold, settle = 6000) => ({
    hosts: ['ks'],
    async run(ctx) {
        await ctx.host.setting('screensaver.mode', mode);
        await around(ctx, { hold, settle, act: () => ctx.host.cmd('startScreensaver'), wake: () => ctx.host.cmd('stopScreensaver') });
    },
    cleanup: (ctx) => ctx.host.cmd('stopScreensaver').catch(() => {}),
});

/** Start something while the screensaver is up, then dismiss it. */
const underScreensaver = (mode, start, kinds) => ({
    hosts: ['ks'],
    kinds,
    async run(ctx) {
        await ctx.host.setting('screensaver.mode', mode);
        ctx.mark('baseline');
        await ctx.sleep(3000);
        await ctx.host.cmd('startScreensaver');
        await ctx.sleep(3000);
        ctx.mark('act');
        await start(ctx);
        await ctx.sleep(6000);
        ctx.mark('wake');
        await ctx.host.cmd('stopScreensaver');
        await ctx.sleep(10000);
        ctx.mark('end');
    },
    cleanup: async (ctx) => { await ctx.host.cmd('stopScreensaver').catch(() => {}); await clearAll(ctx); },
});

/** Poll until check() is true (or the timeout); returns whether it happened. */
async function waitUntil(ctx, check, timeoutMs, everyMs = 300) {
    const until = Date.now() + timeoutMs;
    while (Date.now() < until) {
        if (await check().catch(() => false)) return true;
        await ctx.sleep(everyMs);
    }
    return false;
}
const pageEval = (ctx, code) => ctx.host.eval(code, 5000);

/**
 * A step the person at the tablet does. The driver sees it happen on the tablet
 * (`away` turns true, then `back` turns true) and marks act and wake at those
 * moments, so the timing doesn't depend on anyone telling the driver.
 */
const manual = (text, away, back, timeoutMin = 10) => ({
    hosts: ['ks'],
    manual: true,
    async run(ctx) {
        ctx.mark('baseline');
        await ctx.sleep(4000);
        ctx.log(`\n>>> ${text}\n`);
        if (!(await waitUntil(ctx, () => away(ctx), timeoutMin * 60000))) throw new Error('the step did not happen on the tablet in time');
        ctx.mark('act');
        if (!(await waitUntil(ctx, () => back(ctx), timeoutMin * 60000))) throw new Error('the tablet did not come back in time');
        ctx.mark('wake');
        await ctx.sleep(8000);
        ctx.mark('end');
    },
});
const screenOff = (ctx) => ctx.host.cmd('isScreenOn').then((on) => on === false);
const screenOn = (ctx) => ctx.host.cmd('isScreenOn').then((on) => on === true);
const portrait = (ctx) => pageEval(ctx, 'String(innerHeight > innerWidth)').then((v) => v === 'true');
const landscape = (ctx) => pageEval(ctx, 'String(innerWidth > innerHeight)').then((v) => v === 'true');
const reduced = (ctx) => pageEval(ctx, "String(matchMedia('(prefers-reduced-motion: reduce)').matches)").then((v) => v === 'true');
const notReduced = (ctx) => reduced(ctx).then((v) => !v);

/**
 * Burst (reports/perf-animejs5, phase 2): on the `perf` view, five booleans and five
 * numbers change at once, the way a scene does; eight rounds, 3 s apart, so the
 * helpers end where they started. The probe's page frame rate and timer gaps during
 * the rounds are the measure (a gap well over 500 ms is a freeze).
 */
const BURST_BOOLEANS = ['toggle', 'lights', 'doors', 'lamp_power', 'lamp_2_power'].map((b) => `input_boolean.lcards_test_${b}`);
const BURST_NUMBERS = ['value', 'power', 'temperature', 'humidity', 'shields'].map((n) => `input_number.lcards_test_${n}`);
const BURST_PATH = '/lcards-tablet-lab/perf';
/** Page side: long tasks and the longest gap between animation frames, per round. */
const BURST_RECORDER = `(() => {
    const r = window.__lcBurst = { round: -1, rounds: [] };
    const cur = () => r.rounds[r.round];
    r.next = () => { r.round++; r.rounds.push({ longTasks: 0, longTotal: 0, longMax: 0, maxFrameGap: 0 }); return 'ok'; };
    new PerformanceObserver((list) => { for (const e of list.getEntries()) { const c = cur(); if (!c) continue; c.longTasks++; c.longTotal += e.duration; c.longMax = Math.max(c.longMax, e.duration); } }).observe({ type: 'longtask' });
    let last = performance.now();
    const tick = (t) => { const c = cur(); if (c) c.maxFrameGap = Math.max(c.maxFrameGap, t - last); last = t; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    return 'ok';
})()`;
/**
 * Sphere layers (weather console phase 2): the demo view astro-layers, whose three layers
 * follow keys of the console "layers". Frame gaps are measured on the page, the scene's own
 * frame count beside them, and the compiled programs and the texture budget before and after.
 */
const LAYERS_PATH = '/lcards-demo-2/astro-layers';
const LAYERS_RECORDER = `(() => {
    const deep = (root, sel) => { const out = []; const walk = (r) => { for (const el of r.querySelectorAll('*')) { if (el.matches(sel)) out.push(el); if (el.shadowRoot) walk(el.shadowRoot); } }; walk(root); return out; };
    const card = () => deep(document, 'lcards-astrometrics-card').find((c) => c._scene);
    const r = window.__lcLayers = { results: {} };
    r.ready = () => { const c = card(); const d = c && c._scene.debug(); return !!(d && d.ready && d.world && d.world.objects.get('earth') && d.world.objects.get('earth').layers); };
    r.set = (values) => { window.lcards.core.consoleStateService.set('layers', values); return 'ok'; };
    r.view = (name) => { card()._scene.flyTo(name, { duration: 0 }); return 'ok'; };
    // (the stats call is asynchronous, and a host's eval may not wait: poll, then read)
    r.programs = null;
    r.poll = () => { window.lcards.debug.webgl.stats().then((st) => { r.programs = st.programs; }); return 'ok'; };
    r.info = () => { const d = card()._scene.debug(); const l = d.world.objects.get('earth').layers.debug(); return JSON.stringify({ programs: r.programs, bytes: l.bytes, inUse: l.inUse, limit: l.limit, slots: l.slots.length, loop: l.layers.loop, builds: d.builds, objectBuilds: d.objectBuilds }); };
    r.measure = (name, ms) => {
        const gaps = []; let last = 0; const t0 = performance.now(); const f0 = card()._scene.debug().frames;
        const step = (t) => {
            if (last) gaps.push(t - last);
            last = t;
            if (t - t0 < ms) { requestAnimationFrame(step); return; }
            gaps.sort((a, b) => a - b);
            const median = gaps[gaps.length >> 1];
            r.results[name] = { frames: gaps.length, sceneFrames: card()._scene.debug().frames - f0, median: +median.toFixed(2), p95: +gaps[Math.floor(gaps.length * 0.95)].toFixed(2), worst: +gaps[gaps.length - 1].toFixed(2), late: gaps.filter((g) => g > median * 1.5).length };
        };
        requestAnimationFrame(step);
        return 'ok';
    };
    return 'ok';
})()`;
/**
 * Weather layers (weather console phase 3): the demo view astro-weather, whose four layers come
 * from the integration's catalogue. The layers must be enabled first (LCARdS Config > Weather
 * sources): the scenario reports each layer's state and measures whatever shows.
 */
const WEATHER_PATH = '/lcards-demo-2/astro-weather';
const WEATHER_KEYS = ['clouds.on', 'rain.on', 'radar.on', 'air.on'];
/** The layers recorder, on the weather view's console; `info()` adds each layer's state and the source tags. */
const WEATHER_RECORDER = LAYERS_RECORDER
    .replace("consoleStateService.set('layers', values)", "consoleStateService.set('weather_demo', values)")
    .replace('loop: l.layers.loop,', "states: Object.fromEntries(Object.entries(l.layers).map(([id, x]) => [id, x.state + (x.shown ? '' : ' (no frame)')])), tags: (card()._layerTags || []).map((t) => t.line),");

/**
 * Home (reports/perf-animejs5, phase 8): the gallery's Bridge dashboard (about 100
 * buttons, a chart, a data grid, elbows, a select menu and sliders), opened from the
 * lab view, then a scripted minute of household activity: a reading changes every 2 s,
 * a light toggles, a five-entity scene, a dimmer dragged in 10 steps, a door, the scene
 * back. The page records long tasks and frame gaps in three windows: opening the view
 * (8 s, the cards are created), the minute, and coming back to it from another view
 * of the same dashboard (6 s, the cards are connected again). The mode select is left alone (the dev Home Assistant turns
 * `beta` into yellow alert).
 */
const HOME_PATH = '/lcards-demo-public/dashboard-bridge';
/** Another view of the same dashboard, for the tab switch back to Bridge. */
const HOME_OTHER_VIEW = '/lcards-demo-public/index';
const HOME_READINGS = ['temperature', 'humidity', 'power', 'shields', 'value'].map((n) => `input_number.lcards_test_${n}`);
const HOME_BOOLEANS = ['lights', 'doors', 'toggle'].map((b) => `input_boolean.lcards_test_${b}`);
/** Page side: the LCARdS cards on the page, through shadow roots. */
const HOME_COUNT_CARDS = `(() => { let n = 0; const w = (r) => { for (const e of r.querySelectorAll('*')) { if (/^LCARDS-(BUTTON|ELBOW|SLIDER|CHART|DATA-GRID|SELECT-MENU|MSD-CARD)$/.test(e.tagName)) n++; if (e.shadowRoot) w(e.shadowRoot); } }; w(document); return JSON.stringify({ at: location.pathname, n }); })()`;
/** Page side: per window, long tasks (count, total, longest), frames, janky frames (gap > 50 ms), longest gap. */
const HOME_RECORDER = `(() => {
    const r = window.__lcHome = { cur: null, windows: {} };
    r.start = (name) => { r.cur = r.windows[name] = { t0: performance.now(), ms: 0, longTasks: 0, longTotal: 0, longMax: 0, frames: 0, jank: 0, maxFrameGap: 0 }; return 'ok'; };
    r.stop = () => { if (r.cur) r.cur.ms = Math.round(performance.now() - r.cur.t0); r.cur = null; return 'ok'; };
    new PerformanceObserver((list) => { for (const e of list.getEntries()) { const c = r.cur; if (!c) continue; c.longTasks++; c.longTotal += e.duration; c.longMax = Math.max(c.longMax, e.duration); } }).observe({ type: 'longtask' });
    let last = performance.now();
    const tick = (t) => { const c = r.cur; if (c) { const gap = t - last; c.frames++; if (gap > 50) c.jank++; c.maxFrameGap = Math.max(c.maxFrameGap, gap); } last = t; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    return 'ok';
})()`;
/** Rounds after the first (warm-up): median of each measure, and the worst round. */
function burstSummary(rounds) {
    const rest = rounds.slice(1);
    const med = (k) => { const v = rest.map((x) => x[k]).sort((a, b) => a - b); return Math.round(v[Math.floor(v.length / 2)] ?? 0); };
    const worst = (k) => Math.round(Math.max(0, ...rest.map((x) => x[k])));
    return { rounds: rest.length, longestTaskMedian: med('longMax'), longestTaskWorst: worst('longMax'), longTaskTotalMedian: med('longTotal'), maxFrameGapMedian: med('maxFrameGap'), maxFrameGapWorst: worst('maxFrameGap') };
}
const parseEval = (v) => { let x = v; for (let i = 0; i < 2 && typeof x === 'string'; i++) { try { x = JSON.parse(x); } catch { break; } } return x; };

/**
 * The performance scenarios measure a calm dashboard: in an alert mode every navigation
 * re-applies the alert to themed scopes and every card re-processes its config, which
 * is a different (slower) page. Refuse to measure then.
 * @returns {Promise<string>} the alert mode ('green_alert')
 */
async function requireGreenAlert(ctx) {
    const mode = (await ctx.ha.getState('input_select.lcards_alert_mode'))?.state ?? 'green_alert';
    if (mode !== 'green_alert') throw new Error(`the dev Home Assistant is in ${mode}: clear the alert before measuring (lcards.clear_alert)`);
    return mode;
}

/** The page's size, so each result shows the orientation it was measured in. */
const viewportOf = async (ctx) => parseEval(await ctx.host.eval('JSON.stringify({ w: innerWidth, h: innerHeight })'));

export const SCENARIOS = [
    {
        id: 'baseline', title: 'everything running, nothing done', hosts: ALL,
        async run(ctx) { ctx.mark('baseline'); await ctx.sleep(4000); ctx.mark('act'); await ctx.sleep(10000); ctx.mark('end'); },
    },
    {
        id: 'burst', title: 'perf view: 5 booleans and 5 numbers change at once, 8 rounds', hosts: ALL, optIn: true, kinds: ['page', 'anime'],
        async run(ctx) {
            const alert = await requireGreenAlert(ctx);
            const states = await Promise.all(BURST_NUMBERS.map((id) => ctx.ha.getState(id)));
            ctx.burstNumbers = Object.fromEntries(states.map((st, k) => [BURST_NUMBERS[k], st?.state]));
            // a quarter and three quarters of each helper's own range
            const at = (k, f) => { const { min = 0, max = 100, step = 1 } = states[k]?.attributes ?? {}; return Math.round((min + (max - min) * f) / step) * step; };
            await ctx.navigate(BURST_PATH);
            await ctx.sleep(8000);
            ctx.mark('baseline');
            await ctx.sleep(4000);
            await ctx.host.eval(BURST_RECORDER);
            ctx.mark('act');
            for (let i = 0; i < 8; i++) {
                await ctx.host.eval('window.__lcBurst.next()');
                await Promise.all([
                    ...BURST_BOOLEANS.map((entity_id) => ctx.ha.callService('input_boolean', 'toggle', { entity_id })),
                    ...BURST_NUMBERS.map((entity_id, k) => ctx.ha.callService('input_number', 'set_value', { entity_id, value: at(k, i % 2 ? 0.25 : 0.75) })),
                ]);
                await ctx.sleep(3000);
            }
            ctx.mark('wake');
            const rounds = parseEval(await ctx.host.eval('JSON.stringify(window.__lcBurst.rounds)'));
            const version = parseEval(await ctx.host.eval('window.lcards && window.lcards.version'));
            const summary = { host: ctx.host.name, lcards: version, alert, viewport: await viewportOf(ctx), ...burstSummary(rounds), perRound: rounds };
            ctx.log('  burst', JSON.stringify({ ...summary, perRound: undefined }));
            const dir = resolve(ROOT_DIR, 'tmp/tablet-lab');
            mkdirSync(dir, { recursive: true });
            appendFileSync(resolve(dir, 'burst.jsonl'), JSON.stringify({ date: new Date().toISOString(), tag: ctx.opt('tag'), ...summary }) + '\n');
            await ctx.sleep(3000);
            ctx.mark('end');
        },
        async cleanup(ctx) {
            for (const [entity_id, value] of Object.entries(ctx.burstNumbers ?? {})) {
                if (value != null && !Number.isNaN(Number(value))) await ctx.ha.callService('input_number', 'set_value', { entity_id, value: Number(value) }).catch(() => {});
            }
            await ctx.navigate(ctx.LAB_PATH).catch(() => {});
        },
    },
    {
        id: 'layers', title: 'sphere layers: three layers toggled from keys, one playing an eight-picture loop, whole globe and close', hosts: ALL, optIn: true, kinds: ['page'],
        async run(ctx) {
            const alert = await requireGreenAlert(ctx);
            await ctx.navigate(LAYERS_PATH);
            await ctx.sleep(8000);
            await ctx.host.eval(LAYERS_RECORDER);
            for (let i = 0; i < 40 && parseEval(await ctx.host.eval('window.__lcLayers.ready()')) !== true; i++) await ctx.sleep(500);
            const call = (js) => ctx.host.eval(`window.__lcLayers.${js}`);
            const info = async () => { await call('poll()'); await ctx.sleep(300); return parseEval(await call('info()')); };
            const measure = async (name) => { await call(`measure(${JSON.stringify(name)}, 10000)`); await ctx.sleep(11000); };
            const off = { 'field.on': false, 'clouds.on': false, 'loop.on': false };
            await call(`set(${JSON.stringify(off)})`);
            await ctx.sleep(2000);
            ctx.mark('baseline');
            const before = await info();
            await measure('whole, no layers');
            ctx.mark('act');
            // toggle each layer on (the first showing of each loads and uploads its pictures)
            await call(`set(${JSON.stringify({ 'field.on': true })})`);
            await ctx.sleep(3000);
            await call(`set(${JSON.stringify({ 'clouds.on': true })})`);
            await ctx.sleep(3000);
            await call(`set(${JSON.stringify({ 'loop.on': true })})`);
            for (let i = 0; i < 60 && !(await info()).loop.playing; i++) await ctx.sleep(500);
            const loaded = await info();
            await measure('whole, three layers, loop playing');
            await call('view("close")');
            await ctx.sleep(1500);
            await measure('close, three layers, loop playing');
            // toggling while it plays: every layer off and on again, twice
            await call('measure("close, toggling", 10000)');
            for (let i = 0; i < 4; i++) {
                await call(`set(${JSON.stringify(i % 2 ? { 'field.on': true, 'clouds.on': true } : { 'field.on': false, 'clouds.on': false })})`);
                await ctx.sleep(2400);
            }
            await ctx.sleep(1500);
            await call(`set(${JSON.stringify(off)})`);
            await ctx.sleep(2000);
            await measure('close, no layers');
            await call('view("home")');
            ctx.mark('wake');
            const after = await info();
            const results = parseEval(await ctx.host.eval('JSON.stringify(window.__lcLayers.results)'));
            const version = parseEval(await ctx.host.eval('window.lcards && window.lcards.version'));
            const summary = {
                host: ctx.host.name, lcards: version, alert, viewport: await viewportOf(ctx), results,
                // no program after the first frame, nothing rebuilt, pictures inside the budget
                programs: { before: before.programs, loaded: loaded.programs, after: after.programs },
                rebuilt: after.builds - before.builds + (after.objectBuilds - before.objectBuilds),
                textureMB: { loaded: +(loaded.bytes / 1048576).toFixed(1), inUse: +(loaded.inUse / 1048576).toFixed(1), limit: +(loaded.limit / 1048576).toFixed(0) },
                loop: loaded.loop,
            };
            ctx.log('  layers', JSON.stringify(summary));
            const dir = resolve(ROOT_DIR, 'tmp/tablet-lab');
            mkdirSync(dir, { recursive: true });
            appendFileSync(resolve(dir, 'layers.jsonl'), JSON.stringify({ date: new Date().toISOString(), tag: ctx.opt('tag'), ...summary }) + '\n');
            await ctx.sleep(2000);
            ctx.mark('end');
        },
        async cleanup(ctx) {
            await ctx.host.eval(`window.__lcLayers && window.__lcLayers.set(${JSON.stringify({ 'field.on': null, 'clouds.on': null, 'loop.on': null })})`).catch(() => {});
            await ctx.navigate(ctx.LAB_PATH).catch(() => {});
        },
    },
    {
        id: 'weather', title: 'weather layers: four catalogue layers on the globe, whole and close, toggled', hosts: ALL, optIn: true, kinds: ['page'],
        async run(ctx) {
            const alert = await requireGreenAlert(ctx);
            await ctx.navigate(WEATHER_PATH);
            await ctx.sleep(8000);
            await ctx.host.eval(WEATHER_RECORDER);
            for (let i = 0; i < 40 && parseEval(await ctx.host.eval('window.__lcLayers.ready()')) !== true; i++) await ctx.sleep(500);
            const call = (js) => ctx.host.eval(`window.__lcLayers.${js}`);
            const info = async () => { await call('poll()'); await ctx.sleep(300); return parseEval(await call('info()')); };
            const measure = async (name) => { await call(`measure(${JSON.stringify(name)}, 10000)`); await ctx.sleep(11000); };
            const all = (on) => Object.fromEntries(WEATHER_KEYS.map((k) => [k, on]));
            await call(`set(${JSON.stringify(all(false))})`);
            await ctx.sleep(2000);
            ctx.mark('baseline');
            const before = await info();
            await measure('whole, no layers');
            ctx.mark('act');
            await call(`set(${JSON.stringify(all(true))})`);
            // each layer loads its frame through the integration (a first fetch can take a while)
            let loaded = await info();
            for (let i = 0; i < 90 && Object.values(loaded.states).some((st) => st === 'loading' || st.endsWith('(no frame)') && st.startsWith('ok')); i++) { await ctx.sleep(1000); loaded = await info(); }
            await measure('whole, four layers');
            await call('view("close")');
            await ctx.sleep(1500);
            await measure('close, four layers');
            await call('measure("close, toggling", 10000)');
            for (let i = 0; i < 4; i++) { await call(`set(${JSON.stringify(all(i % 2 === 1))})`); await ctx.sleep(2400); }
            await ctx.sleep(1500);
            await call(`set(${JSON.stringify(all(false))})`);
            await ctx.sleep(2000);
            await measure('close, no layers');
            await call('view("home")');
            ctx.mark('wake');
            const after = await info();
            const results = parseEval(await ctx.host.eval('JSON.stringify(window.__lcLayers.results)'));
            const version = parseEval(await ctx.host.eval('window.lcards && window.lcards.version'));
            const summary = {
                host: ctx.host.name, lcards: version, alert, viewport: await viewportOf(ctx), results,
                // each layer's state (a layer that is not enabled measures nothing) and what the tags said
                states: loaded.states, tags: loaded.tags,
                programs: { before: before.programs, loaded: loaded.programs, after: after.programs },
                rebuilt: after.builds - before.builds + (after.objectBuilds - before.objectBuilds),
                textureMB: { loaded: +(loaded.bytes / 1048576).toFixed(1), inUse: +(loaded.inUse / 1048576).toFixed(1), limit: +(loaded.limit / 1048576).toFixed(0) },
            };
            ctx.log('  weather', JSON.stringify(summary));
            const dir = resolve(ROOT_DIR, 'tmp/tablet-lab');
            mkdirSync(dir, { recursive: true });
            appendFileSync(resolve(dir, 'weather.jsonl'), JSON.stringify({ date: new Date().toISOString(), tag: ctx.opt('tag'), ...summary }) + '\n');
            await ctx.sleep(2000);
            ctx.mark('end');
        },
        async cleanup(ctx) {
            await ctx.host.eval(`window.__lcLayers && window.__lcLayers.set(${JSON.stringify(Object.fromEntries(WEATHER_KEYS.map((k) => [k, null])))})`).catch(() => {});
            await ctx.navigate(ctx.LAB_PATH).catch(() => {});
        },
    },
    {
        id: 'home', title: 'Bridge dashboard: open it, then a minute of household activity', hosts: ALL, optIn: true, kinds: ['page'],
        async run(ctx) {
            const alert = await requireGreenAlert(ctx);
            const ids = [...HOME_READINGS, ...HOME_BOOLEANS];
            const states = await Promise.all(ids.map((id) => ctx.ha.getState(id)));
            ctx.homeStates = Object.fromEntries(states.map((st, k) => [ids[k], st?.state]));
            const range = (id) => { const a = states[ids.indexOf(id)]?.attributes ?? {}; return { min: a.min ?? 0, max: a.max ?? 100, step: a.step ?? 1 }; };
            const at = (id, f) => { const { min, max, step } = range(id); return Math.round((min + (max - min) * f) / step) * step; };
            const setN = (entity_id, f) => ctx.ha.callService('input_number', 'set_value', { entity_id, value: at(entity_id, f) });
            const toggle = (entity_id) => ctx.ha.callService('input_boolean', 'toggle', { entity_id });
            await ctx.navigate(ctx.LAB_PATH);
            await ctx.sleep(4000);
            await ctx.host.eval(HOME_RECORDER);
            ctx.mark('baseline');
            await ctx.host.eval("window.__lcHome.start('open')");
            await ctx.navigate(HOME_PATH);
            await ctx.sleep(8000);
            await ctx.host.eval('window.__lcHome.stop()');
            const cards = parseEval(await ctx.host.eval(HOME_COUNT_CARDS));
            await ctx.sleep(2000);
            ctx.mark('act');
            await ctx.host.eval("window.__lcHome.start('minute')");
            const t0 = Date.now();
            const events = {
                10: () => toggle('input_boolean.lcards_test_lights'),
                20: () => Promise.all([...HOME_BOOLEANS.map(toggle), setN('input_number.lcards_test_power', 0.8), setN('input_number.lcards_test_shields', 0.9)]),
                30: async () => { for (let k = 1; k <= 10; k++) { await setN('input_number.lcards_test_value', k / 10); await ctx.sleep(200); } },
                40: () => toggle('input_boolean.lcards_test_doors'),
                50: () => Promise.all([...HOME_BOOLEANS.map(toggle), setN('input_number.lcards_test_power', 0.3), setN('input_number.lcards_test_shields', 0.4)]),
            };
            for (let sec = 0; sec < 60; sec += 2) {
                const reading = HOME_READINGS[(sec / 2) % HOME_READINGS.length];
                const jobs = [setN(reading, 0.3 + 0.4 * (((sec * 7) % 10) / 10))];
                if (events[sec]) jobs.push(events[sec]());
                await Promise.all(jobs);
                const wait = t0 + (sec + 2) * 1000 - Date.now();
                if (wait > 0) await ctx.sleep(wait);
            }
            await ctx.host.eval('window.__lcHome.stop()');
            // The everyday tab switch: Home Assistant keeps a view's cards while the
            // dashboard stays the same and connects them again on the way back.
            await ctx.navigate(HOME_OTHER_VIEW);
            await ctx.sleep(4000);
            await ctx.host.eval("window.__lcHome.start('back')");
            await ctx.navigate(HOME_PATH);
            await ctx.sleep(6000);
            await ctx.host.eval('window.__lcHome.stop()');
            ctx.mark('wake');
            const windows = parseEval(await ctx.host.eval('JSON.stringify(window.__lcHome.windows)'));
            const version = parseEval(await ctx.host.eval('window.lcards && window.lcards.version'));
            const round = (w) => Object.fromEntries(Object.entries(w ?? {}).map(([k, v]) => [k, Math.round(v)]));
            const summary = { host: ctx.host.name, lcards: version, alert, viewport: await viewportOf(ctx), path: HOME_PATH, cards, open: round(windows?.open), minute: round(windows?.minute), back: round(windows?.back) };
            ctx.log('  home', JSON.stringify(summary));
            const dir = resolve(ROOT_DIR, 'tmp/tablet-lab');
            mkdirSync(dir, { recursive: true });
            appendFileSync(resolve(dir, 'home.jsonl'), JSON.stringify({ date: new Date().toISOString(), tag: ctx.opt('tag'), ...summary }) + '\n');
            ctx.mark('end');
        },
        async cleanup(ctx) {
            for (const [entity_id, value] of Object.entries(ctx.homeStates ?? {})) {
                if (value == null) continue;
                if (entity_id.startsWith('input_number.')) { if (!Number.isNaN(Number(value))) await ctx.ha.callService('input_number', 'set_value', { entity_id, value: Number(value) }).catch(() => {}); }
                else await ctx.ha.callService('input_boolean', value === 'on' ? 'turn_on' : 'turn_off', { entity_id }).catch(() => {});
            }
            await ctx.navigate(ctx.LAB_PATH).catch(() => {});
        },
    },
    { id: 'ss-black', title: 'Black screensaver 10 s, then wake', ...screensaver('black', 10000) },
    { id: 'ss-black-long', title: 'Black screensaver 90 s (connection may suspend), then wake', ...screensaver('black', 90000) },
    { id: 'ss-black-long-wait', title: 'Black screensaver 90 s, then 6 min after wake (backgrounds must stay on)', optIn: true, ...screensaver('black', 90000, 360000) },
    { id: 'ss-dim', title: 'Dim screensaver 10 s, then wake', ...screensaver('dim', 10000) },
    {
        id: 'overlay-page', title: 'overlay page over the dashboard 10 s, then hide', hosts: ['ks'],
        run: (ctx) => around(ctx, { act: () => ctx.host.cmd('showOverlayPage', { url: 'about:blank' }), wake: () => ctx.host.cmd('hideOverlayPage') }),
        cleanup: (ctx) => ctx.host.cmd('hideOverlayPage').catch(() => {}),
    },
    {
        id: 'app-background', title: 'Android settings over the app 10 s, then bring it to front', hosts: ['ks'],
        run: (ctx) => around(ctx, { act: () => ctx.host.cmd('openSystemSettings'), wake: () => ctx.host.cmd('bringToFront') }),
        cleanup: (ctx) => ctx.host.cmd('bringToFront').catch(() => {}),
    },
    {
        id: 'screen-off', title: 'screen off 15 s, then on', hosts: ['ks'],
        run: (ctx) => around(ctx, { hold: 15000, act: () => ctx.host.cmd('screenOff', { prompt: false }), wake: () => ctx.host.cmd('screenOn') }),
        cleanup: (ctx) => ctx.host.cmd('screenOn').catch(() => {}),
    },
    {
        id: 'borg-unfocused', title: 'Borg intro from a Home Assistant action, nobody touching the page', hosts: ALL, kinds: BORG_KINDS,
        async run(ctx) {
            ctx.mark('baseline'); await ctx.sleep(3000);
            ctx.mark('act'); await ctx.action('borg_assimilate', BORG);
            await ctx.sleep(12000); ctx.mark('end');
        },
        cleanup: deassimilate,
    },
    // The other Borg scenes (opt-in: about 2.5 min together). Each plays from the action a user's
    // automation would send; `hold` covers the part that costs the most.
    ...[
        ['borg-assault-cut', 'Borg assault, cutting beam, the whole screen and the ending', { scene: 'assault', attack: 'cut', intro_duration: 45000 }, 40000],
        ['borg-assault-blast', 'Borg assault, weapons fire, the whole screen and the ending', { scene: 'assault', attack: 'blast', intro_duration: 40000 }, 34000],
        ['borg-assault-plating', 'Borg assault, cutting beam, console plating on the pieces', { scene: 'assault', attack: 'cut', pieces: 'plating', intro_duration: 45000 }, 40000],
        ['borg-assault-light', 'Borg assault, weapons fire, black behind the holes, no ending', { scene: 'assault', attack: 'blast', backdrop: 'black', ending: 'none', intro_duration: 30000 }, 24000],
        ['borg-queen', 'Borg Queen scene with Locutus (two models)', { scene: 'queen', intro_duration: 30000 }, 25000],
        ['borg-queen-solo', 'Borg Queen scene without Locutus (one model)', { scene: 'queen', locutus: false, intro_duration: 30000 }, 25000],
    ].map(([id, title, data, hold]) => ({
        id, title, hosts: ALL, optIn: true, kinds: BORG_KINDS,
        async run(ctx) {
            ctx.mark('baseline'); await ctx.sleep(3000);
            ctx.mark('act'); await ctx.action('borg_assimilate', data);
            await ctx.sleep(hold); ctx.mark('end');
        },
        cleanup: deassimilate,
    })),
    {
        id: 'borg-under-black', title: 'Borg intro started under a Black screensaver, then wake',
        ...underScreensaver('black', (ctx) => ctx.action('borg_assimilate', BORG), BORG_KINDS),
    },
    {
        id: 'borg-under-dim', title: 'Borg intro started under a Dim screensaver, then wake',
        ...underScreensaver('dim', (ctx) => ctx.action('borg_assimilate', BORG), BORG_KINDS),
    },
    {
        id: 'effect-under-black', title: 'scanlines screen effect started under a Black screensaver, then wake',
        ...underScreensaver('black', (ctx) => ctx.action('trigger_effect', { layers: { canvas: { preset: 'scanlines', opacity: 0.4 } }, duration: 30000 }), ['page', 'effect']),
    },
    {
        id: 'navigate', title: 'navigate to the other view 5 s and back', hosts: ALL,
        run: (ctx) => around(ctx, { hold: 5000, act: () => ctx.navigate(ctx.OTHER_PATH), wake: () => ctx.navigate(ctx.LAB_PATH) }),
        cleanup: (ctx) => ctx.navigate(ctx.LAB_PATH).catch(() => {}),
    },
    {
        id: 'ha-drop', title: 'Home Assistant websocket closed from the page, frontend reconnects', hosts: ALL,
        async run(ctx) {
            ctx.mark('baseline'); await ctx.sleep(4000);
            ctx.mark('act');
            await ctx.host.eval(`(document.querySelector('home-assistant').hass.connection.socket.close(), 'closed')`);
            await ctx.sleep(12000); ctx.mark('end');
        },
    },
    {
        id: 'gl-loss', title: 'WebGL contexts lost, restored after 3 s', hosts: ALL,
        async run(ctx) {
            ctx.mark('baseline'); await ctx.sleep(4000);
            ctx.mark('act');
            ctx.log('  contexts lost:', await ctx.host.eval('String(window.__lcardsLab.loseContexts(3000))'));
            await ctx.sleep(3000); ctx.mark('wake');
            await ctx.sleep(8000); ctx.mark('end');
        },
    },
    {
        id: 'alert-during-borg', title: 'red alert while the Borg intro runs, then clear', hosts: ALL, kinds: [...BORG_KINDS, 'alert', 'canvas2d'],
        async run(ctx) {
            await ctx.action('borg_assimilate', BORG); await ctx.sleep(3000);
            ctx.mark('baseline'); await ctx.sleep(3000);
            ctx.mark('act'); await ctx.action('red_alert', {});
            await ctx.sleep(5000); ctx.mark('wake'); await ctx.action('clear_alert', {});
            await ctx.sleep(5000); ctx.mark('end');
        },
        cleanup: clearAll,
    },
    {
        id: 'alert-during-effect', title: 'red alert while a glitch screen effect runs, then clear', hosts: ALL, kinds: ['page', 'effect', 'alert', 'canvas2d', 'anime'],
        async run(ctx) {
            await ctx.action('trigger_effect', { layers: { canvas: { preset: 'glitch', opacity: 0.6 } }, duration: 30000 }); await ctx.sleep(2000);
            ctx.mark('baseline'); await ctx.sleep(3000);
            ctx.mark('act'); await ctx.action('red_alert', {});
            await ctx.sleep(5000); ctx.mark('wake'); await ctx.action('clear_alert', {});
            await ctx.sleep(5000); ctx.mark('end');
        },
        cleanup: clearAll,
    },
    { id: 'power-short', title: 'power button, about 1 min asleep, wake', ...manual('Press the power button, wait about 1 minute, press it again.', screenOff, screenOn) },
    { id: 'power-long', title: 'power button, 15 min or more asleep, wake', ...manual('Press the power button, wait at least 15 minutes, press it again.', screenOff, screenOn, 30) },
    { id: 'rotation', title: 'rotate to portrait and back', ...manual('Rotate the tablet to portrait, wait about 5 seconds, rotate it back to landscape.', portrait, landscape, 10) },
    { id: 'reduced-motion', title: 'Android "Remove animations" on, then off', ...manual('Turn on Settings > Accessibility > Visibility enhancements > Remove animations, come back to the dashboard for about 10 seconds, then turn it off again and come back.', reduced, notReduced, 10) },
    {
        id: 'long-run', title: 'lab view left running (default 3 h, --hours N), sampled every 5 min', hosts: TABLET, optIn: true,
        async run(ctx) {
            const hours = Number(ctx.opt('hours', 3));
            ctx.mark('baseline'); await ctx.sleep(4000); ctx.mark('act');
            const until = Date.now() + hours * 3600_000;
            let from = 0;
            while (Date.now() < until) {
                await ctx.sleep(Math.min(300_000, until - Date.now()));
                const d = JSON.parse(await ctx.host.eval(`window.__lcardsLab.since(${from})`, 60000).catch(() => 'null'));
                if (!d) { ctx.log('  probe gone (page reloaded?)'); break; }
                from = d.now;
                ctx.collected.push(...d.samples.filter((_, i) => i % 20 === 0));
                const s = d.samples[d.samples.length - 1];
                const ks = await ctx.host.info().catch(() => null);
                ctx.log(`  ${((until - Date.now()) / 60000).toFixed(0)} min left · heap ${s?.mem ? (s.mem / 1e6).toFixed(0) + ' MB' : '-'} · kiosk free ${ks?.memFree ? (ks.memFree / 1e6).toFixed(0) + ' MB' : '-'} · cpu ${ks?.cpu?.toFixed?.(0) ?? '-'}%`);
            }
            ctx.mark('end');
        },
    },
];
