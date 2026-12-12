// Tap-to-sound on the tablet through the real LCARdS (Chrome over adb, dev Home Assistant).
import { chromium } from '@playwright/test';
import { appendFileSync, readFileSync } from 'node:fs';
const LOG = '/tmp/claude-1000/s/390582029998/scratchpad/latency/real.log';
const out = (...a) => appendFileSync(LOG, a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' ') + '\n');
const token = readFileSync('.ha-token', 'utf8').trim();
const browser = await chromium.connectOverCDP('http://localhost:9222');
const context = browser.contexts()[0];
let page = context.pages().find((p) => p.url().startsWith('http://localhost:8123')) ?? context.pages()[0];
await page.bringToFront();
const cdp = await context.newCDPSession(page);
await cdp.send('Browser.grantPermissions', { origin: 'http://localhost:8123', permissions: ['audioCapture'] }).catch((e) => out('grant', e.message));
await page.goto('http://localhost:8123/auth/authorize?x=1').catch(() => {});
await page.evaluate((t) => {
    localStorage.setItem('hassTokens', JSON.stringify({ access_token: t, token_type: 'Bearer', expires_in: 1e9, hassUrl: 'http://localhost:8123', clientId: 'http://localhost:8123/', expires: Date.now() + 1e12, refresh_token: '' }));
    localStorage.setItem('dockedSidebar', JSON.stringify('always_hidden'));
}, token);
await page.goto('http://localhost:8123/lcards-demo/touch-feedback');
await page.waitForFunction(() => !!window.lcards?.core?.soundManager, null, { timeout: 60000 });
await page.waitForTimeout(5000);
out('loaded', page.url());
// a toggle button on the view (a test helper)
const target = await page.evaluateHandle(() => {
    const all = [];
    const walk = (root) => { for (const el of root.querySelectorAll('*')) { if (el.tagName === 'LCARDS-BUTTON') all.push(el); if (el.shadowRoot) walk(el.shadowRoot); } };
    walk(document);
    return all.find((b) => b.config?.tap_action?.action === 'toggle' && String(b.config?.entity).startsWith('input_boolean.lcards_test')) ?? null;
});
await target.asElement()?.scrollIntoViewIfNeeded();
await page.waitForTimeout(800);
const box = await target.asElement()?.boundingBox();
out('viewport', await page.evaluate(() => [innerWidth, innerHeight]));
out('button', box);
const tap = async () => {
    const p = [{ x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: p });
    await page.waitForTimeout(40);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
};
// every card sound is the loud click; sounds on at full volume (this page only)
await page.evaluate(() => {
    const sm = window.lcards.core.soundManager;
    sm._isEnabled = () => true;
    sm._isCategoryEnabled = () => true;
    sm._getVolume = () => 1;
    sm._resolveEventAsset = (e) => (String(e).startsWith('toggle') || e === 'card_tap' ? '/lcards/_latency_click.wav' : null);
    addEventListener('pointerdown', (e) => { window.__trigger = e.timeStamp; }, { capture: true });
});
await tap(); // a gesture: the Web Audio context resumes
await page.waitForTimeout(1500);
const worklet = readFileSync('/tmp/claude-1000/s/390582029998/scratchpad/latency/index.html', 'utf8').match(/const worklet = `([\s\S]*?)`;/)[1];
out('setup', await page.evaluate(async (src) => {
    const ctx = new AudioContext();
    await ctx.resume();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    const node = new AudioWorkletNode(ctx, 'onset');
    ctx.createMediaStreamSource(stream).connect(node);
    const sink = ctx.createGain(); sink.gain.value = 0; node.connect(sink).connect(ctx.destination);
    window.__M = { ctx, node };
    node.port.onmessage = (e) => {
        if (e.data.floor !== undefined) { __M.floorDone?.(e.data.floor); return; }
        const ts = ctx.getOutputTimestamp();
        __M.onset?.(ts.performanceTime + (e.data.t - ts.contextTime) * 1000);
    };
    return { player: window.lcards.core.soundManager.getDebugInfo().webAudio };
}, worklet));
const floor = await page.evaluate(() => new Promise((r) => { __M.floorDone = r; __M.node.port.postMessage({ floor: true }); }));
await page.evaluate((th) => __M.node.port.postMessage({ th }), Math.max(0.06, floor * 2.5));
out('floor', floor);
const trial = async () => {
    const p = page.evaluate(() => new Promise((resolve) => {
        __M.node.port.postMessage({ arm: true });
        const timer = setTimeout(() => { __M.onset = null; __M.node.port.postMessage({ arm: false }); resolve(null); }, 2000);
        __M.onset = (t) => { clearTimeout(timer); __M.onset = null; resolve(t - window.__trigger); };
    }));
    await page.waitForTimeout(50);
    await tap();
    return p;
};
const engine = (on) => page.evaluate((v) => {
    const sm = window.lcards.core.soundManager;
    window.__player ??= sm._bufferPlayer;
    sm._bufferPlayer = v ? window.__player : null;
}, on);
const res = { webaudio: [], element: [] };
for (const m of ['webaudio', 'element']) { await engine(m === 'webaudio'); await trial(); await page.waitForTimeout(600); }
for (let i = 0; i < 10; i++) {
    for (const m of ['webaudio', 'element']) {
        await engine(m === 'webaudio');
        res[m].push(await trial());
        await page.waitForTimeout(700);
    }
}
const med = (a) => { const v = a.filter((x) => x != null).sort((x, y) => x - y); return v.length ? v[Math.floor(v.length / 2)] : null; };
for (const m of Object.keys(res)) out(m, 'median', med(res[m])?.toFixed(1), 'all', res[m].map((x) => (x == null ? 'miss' : x.toFixed(0))).join(' '));
out('toggled', await page.evaluate(() => window.__trigger != null));
out('debug', await page.evaluate(() => (window.lcards.core.soundManager._bufferPlayer = window.__player, window.lcards.core.soundManager.getDebugInfo().webAudio)));
process.exit(0);
