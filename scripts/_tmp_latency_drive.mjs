import { chromium } from '@playwright/test';
import { appendFileSync } from 'node:fs';
const out = (...a) => appendFileSync('/tmp/claude-1000/s/390582029998/scratchpad/latency/run.log', a.map((x) => typeof x === 'string' ? x : JSON.stringify(x)).join(' ') + '\n');
out('start'); const browser = await chromium.connectOverCDP('http://localhost:9222');
const context = browser.contexts()[0];
const page = context.pages().find((p) => p.url().includes('localhost:8765'));
if (!page) throw new Error('probe page not open: ' + context.pages().map((p) => p.url()).join(', '));
await page.bringToFront(); out('reload'); await page.reload();
await page.waitForTimeout(1500);
const cdp = await context.newCDPSession(page);
await cdp.send('Browser.grantPermissions', { origin: 'http://localhost:8765', permissions: ['audioCapture'] }).catch((e) => out('grant:', e.message));
const box = await page.locator('#pad').boundingBox();
const tap = async () => {
    const p = [{ x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: p });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
};
out('tap'); await tap(); // user activation for audio
out('setup', await page.evaluate(() => window.setup()));
const floor = await page.evaluate(() => window.noiseFloor());
const peak = await page.evaluate(() => { const p = window.noiseFloor(); setTimeout(() => { const s = S.ctx.createBufferSource(); s.buffer = S.buf; s.connect(S.ctx.destination); s.start(); }, 200); return p; });
out('peak with the tap', peak.toFixed(4));
const th = Math.max(floor * 2, floor + (peak - floor) * 0.3);
await page.evaluate((t) => window.setThreshold(t), th);
out('noise floor', floor.toFixed(4), 'threshold', th.toFixed(4));
const loops = [];
for (let i = 0; i < 5; i++) { loops.push(await page.evaluate(() => window.loop())); await page.waitForTimeout(400); }
out('loop (output + input) ms', loops.map((x) => x?.toFixed(1)));
const res = { element: [], webaudio: [] };
// warm both paths
for (const m of ['element', 'webaudio']) { const p = page.evaluate((mm) => window.trial(mm), m); await tap(); await p; await page.waitForTimeout(400); }
for (let i = 0; i < 12; i++) {
    for (const m of ['element', 'webaudio']) {
        const p = page.evaluate((mm) => window.trial(mm), m);
        await tap();
        res[m].push(await p);
        await page.waitForTimeout(450);
    }
}
const med = (a) => { const v = a.filter((x) => x != null).sort((x, y) => x - y); return v.length ? v[Math.floor(v.length / 2)] : null; };
for (const m of Object.keys(res)) out(m, 'median', med(res[m])?.toFixed(1), 'ms; all', res[m].map((x) => (x == null ? 'miss' : x.toFixed(0))).join(' '));

