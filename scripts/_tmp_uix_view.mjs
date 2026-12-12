import { readFileSync } from 'node:fs';
import { launchChromium, newHAContext } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const b = await launchChromium();
const ctx = await newHAContext(b, readFileSync('.ha-token', 'utf8').trim(), { width: 1400, height: 1000 });
const page = await ctx.newPage();
await page.goto(`${HA_URL}/${process.argv[2] || 'lcards-test/uix'}`, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(9000);
console.log(JSON.stringify(await page.evaluate(() => { const out = { lcardsNodes: 0, lcardsCss: 0, otherNodes: 0, otherCss: 0, detail: {} };
  const cssOf = (el) => { const n = el.shadowRoot?.querySelector('uix-node'); return n ? [...(n.shadowRoot?.querySelectorAll('style') ?? []), ...n.querySelectorAll('style')].map((s) => s.textContent.trim().length).reduce((a, x) => a + x, 0) : null; };
  const w = (r, inside) => { for (const e of r.querySelectorAll('*')) { const c = e.shadowRoot ? cssOf(e) : null;
    if (c != null) { if (/^lcards-(button|elbow|slider|chart|data-grid|select-menu|astrometrics-card)$/.test(e.localName)) { out.lcardsNodes++; out.lcardsCss += c; } else { out.otherNodes++; out.otherCss += c; } if (/hui-entities|lcards-(button|elbow)/.test(e.localName) && Object.keys(out.detail).length < 12) out.detail[`${e.localName} ${e.config?.id ?? ''} (${inside})`] = c; }
    if (e.shadowRoot) w(e.shadowRoot, /lcards-elbow|lcards-layout-card/.test(e.localName) ? e.localName : inside); } };
  w(document, 'view'); return out; }), null, 1));
await b.close();
