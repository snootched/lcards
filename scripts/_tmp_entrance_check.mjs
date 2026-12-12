import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { newHAContext, launchChromium } from './lib/ha-browser.mjs';
const token = readFileSync('.ha-token', 'utf8').trim();
const browser = await launchChromium();
const context = await newHAContext(browser, token, { width: 1600, height: 1000 });
const page = await context.newPage();
const record = () => page.evaluate(async () => {
    const find = () => {
        const out = [];
        const walk = (root) => { for (const el of root.querySelectorAll('*')) { if (el.tagName === 'LCARDS-LAYOUT-VIEW' && el._config?.path === 'crt' && el.isConnected) out.push(el); if (el.shadowRoot) walk(el.shadowRoot); } };
        walk(document);
        return out[0];
    };
    const t0 = performance.now();
    const first = {};
    await new Promise((resolve) => {
        const tick = () => {
            const view = find();
            const grid = view?.shadowRoot?.querySelector('#grid-root');
            for (const c of grid?.children ?? []) {
                const area = c.dataset?.area ? `surface:${c.dataset.area}` : c.config?.view_layout?.['grid-area'];
                if (!area || area in first) continue;
                const cs = getComputedStyle(c);
                if (cs.visibility !== 'hidden' && Number(cs.opacity) > 0.05) first[area] = Math.round(performance.now() - t0);
            }
            if (performance.now() - t0 < 3000) requestAnimationFrame(tick); else resolve(undefined);
        };
        tick();
    });
    return first;
});
await page.goto('/lcards-lab-entrance-mixed/crt');
const load = await record();
console.log('first open', JSON.stringify(load));
await page.evaluate(() => { history.pushState(null, '', '/lcards-lab-entrance-mixed/fade'); window.dispatchEvent(new CustomEvent('location-changed')); });
await page.waitForTimeout(1500);
// back through the view tabs (a client-side switch, not a reload)
await page.evaluate(() => { history.pushState(null, '', '/lcards-lab-entrance-mixed/crt'); window.dispatchEvent(new CustomEvent('location-changed')); });
const back = await record();
console.log('switch back', JSON.stringify(back));
await browser.close();
