import { readFileSync } from 'node:fs';
import { launchChromium, newHAContext } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const b = await launchChromium();
const ctx = await newHAContext(b, readFileSync('.ha-token', 'utf8').trim(), { width: 1920, height: 1080 });
const page = await ctx.newPage();
await page.goto(`${HA_URL}/lcards-demo-public/dashboard-bridge`, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(9000);
console.log(JSON.stringify(await page.evaluate(() => {
  const out = { uixNodes: 0, inLcards: 0, inHuiCard: 0, hosts: {}, styleChars: 0, sample: null, withStyle: 0, themeVars: 0 };
  const w = (r, inL) => { for (const e of r.querySelectorAll('*')) {
    if (e.tagName === 'UIX-NODE') { out.uixNodes++; const host = r.host?.tagName || r.nodeName; out.hosts[host] = (out.hosts[host] || 0) + 1; if (inL) out.inLcards++;
      const css = [...(e.shadowRoot?.querySelectorAll('style') || []), ...e.querySelectorAll('style')].map((s) => s.textContent).join(''); out.styleChars += css.length; if (css.trim()) out.withStyle++; if (!out.sample && css.trim()) out.sample = css.slice(0, 300); }
    if (e.shadowRoot) w(e.shadowRoot, inL || e.tagName.startsWith('LCARDS-')); } };
  w(document, false);
  const cs = getComputedStyle(document.documentElement); let n = 0; for (const p of cs) if (p.startsWith('--')) n++; out.themeVars = n;
  out.uixThemeVars = [...cs].filter((p) => p.startsWith('--uix') || p.startsWith('--card-mod')).slice(0, 12);
  return out; }), null, 1));
await b.close();
