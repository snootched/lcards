// Temp: screenshot Kiosk Satellite Remote Admin pages (credentials from .kiosk-satellite, never printed).
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
const env = Object.fromEntries(readFileSync('.kiosk-satellite', 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
const [out, ...steps] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const p = await b.newPage({ viewport: { width: 1300, height: 1000 } });
await p.goto(`http://${env.KS_HOST}:${env.KS_PORT || 2324}/`);
const pw = p.locator('input[type="password"]');
await pw.waitFor({ timeout: 20000 }).catch(() => {});
if (await pw.count()) { await pw.fill(env.KS_PASSWORD); await pw.press('Enter'); await p.waitForTimeout(4000); }
for (const s of steps) {
  if (s.startsWith('click:')) { await p.getByText(s.slice(6), { exact: true }).filter({ visible: true }).first().click(); await p.waitForTimeout(1500); }
  else if (s.startsWith('scroll:')) { await p.getByText(s.slice(7), { exact: true }).first().scrollIntoViewIfNeeded(); await p.waitForTimeout(500); }
  else if (s.startsWith('xy:')) { const [x, y] = s.slice(3).split(',').map(Number); await p.mouse.click(x, y); await p.waitForTimeout(1200); }
  else if (s === 'inputs') { console.log(JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('dialog input, [role=dialog] input, .modal input, input')].filter((i) => i.offsetParent).map((i) => [i.type, i.value, i.getAttribute('aria-label') || i.placeholder || '']).filter(([t]) => t !== 'password')))); }
  else if (s.startsWith('dump')) { console.log((await p.locator('body').innerText()).slice(0, 4000)); }
}
await p.screenshot({ path: out });
await b.close();
