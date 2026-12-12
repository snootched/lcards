import { readFileSync } from 'node:fs';
import { launchChromium, newHAContext } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const [view, out] = process.argv.slice(2);
const token = process.env.HA_TOKEN || readFileSync('.ha-token', 'utf8').trim();
const b = await launchChromium();
const ctx = await newHAContext(b, token, { width: 1600, height: 1000 });
const page = await ctx.newPage();
await page.goto(`${HA_URL}/lcards-demo/${view}`, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(8000);
await page.screenshot({ path: out, fullPage: true });
// the MSDs one by one
const n = await page.evaluate(() => { const all = []; const w = (r) => { for (const e of r.querySelectorAll('*')) { if (e.tagName === 'LCARDS-MSD-CARD') all.push(e); if (e.shadowRoot) w(e.shadowRoot); } }; w(document); window.__msds = all; return all.length; });
for (let i = 0; i < n; i++) { const h = await page.evaluateHandle((i) => window.__msds[i], i); await h.evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(400); await h.screenshot({ path: out.replace('.png', `-${i}.png`) }); }
console.log(n, 'msds');
await b.close();
