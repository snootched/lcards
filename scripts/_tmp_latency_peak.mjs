import { chromium } from '@playwright/test';
const browser = await chromium.connectOverCDP('http://localhost:9222');
const page = browser.contexts()[0].pages().find((p) => p.url().includes('localhost:8765'));
for (const m of ['none', 'webaudio', 'element']) {
    const peak = await page.evaluate((mode) => {
        const p = window.noiseFloor();
        setTimeout(() => {
            if (mode === 'element') { S.el.currentTime = 0; S.el.play(); }
            else if (mode === 'webaudio') { const s = S.ctx.createBufferSource(); s.buffer = S.buf; s.connect(S.ctx.destination); s.start(); }
        }, 200);
        return p;
    }, m);
    console.log(m, 'peak', peak.toFixed(4));
}
console.log(await page.evaluate(() => ({ state: S.ctx.state, dur: S.buf.duration, elPaused: S.el.paused, elDur: S.el.duration })));
await browser.close().catch(() => {});
