import { readFileSync } from 'node:fs';
import { launchChromium, newHAContext } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const [dash, view, outDir, wait = '7000'] = process.argv.slice(2);
const token = process.env.HA_TOKEN || readFileSync('.ha-token', 'utf8').trim();
const b = await launchChromium();
const ctx = await newHAContext(b, token, { width: 1600, height: 1000 });
const page = await ctx.newPage();
const logs = []; page.on('console', m => { if (/error|warn/.test(m.type())) logs.push(m.type() + ': ' + m.text().slice(0, 240)); });
page.on('pageerror', e => logs.push('pageerror: ' + e.stack));
await page.goto(`${HA_URL}/${dash}/${view}`, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(Number(wait));
for (let i = 0; i < 12; i++) {
  await page.screenshot({ path: `${outDir}/${view}-${i}.png` });
  const done = await page.evaluate(() => { const before = window.scrollY; window.scrollBy(0, 900); return window.scrollY === before; });
  if (done) break;
  await page.waitForTimeout(1800);
}
console.log([...new Set(logs)].join('\n'));
await b.close();
