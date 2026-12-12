import { readFileSync } from 'node:fs';
import { launchChromium, newHAContext } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const b = await launchChromium();
for (const view of ['lcards-demo-public/dashboard-bridge', 'lcards-test/uix']) {
  const ctx = await newHAContext(b, readFileSync('.ha-token', 'utf8').trim(), { width: 1600, height: 1000 });
  const page = await ctx.newPage();
  const all = { error: 0, warning: 0, log: 0, info: 0, debug: 0 }; const hits = []; const errs = [];
  page.on('console', (m) => { const t = m.text(); all[m.type()] = (all[m.type()] || 0) + 1; if (/uix|card-mod|lcards-no-uix-theme|no-uix/i.test(t) || /uix/i.test(m.location()?.url ?? '')) hits.push(`${m.type()}: ${t.slice(0, 200)} @ ${(m.location()?.url ?? '').split('/').pop().slice(0, 30)}`); if (m.type() === 'error' || m.type() === 'warning') errs.push(`${m.type()}: ${t.slice(0, 160)} @ ${(m.location()?.url ?? '').split('/').pop().slice(0, 30)}`); });
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message.slice(0, 160)));
  await page.goto(`${HA_URL}/${view}`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(10000);
  const css = await page.evaluate(() => { let n = 0, len = 0; const w = (r) => { for (const e of r.querySelectorAll('*')) { if (/^lcards-(button|elbow|slider|chart|data-grid|select-menu)$/.test(e.localName)) { const u = e.shadowRoot?.querySelector('uix-node'); if (u) { n++; len += [...(u.shadowRoot?.querySelectorAll('style') ?? []), ...u.querySelectorAll('style')].map((s) => s.textContent.trim().length).reduce((a, x) => a + x, 0); } } if (e.shadowRoot) w(e.shadowRoot); } }; w(document); return { lcardsCardsWithUixNode: n, themeCssChars: len }; });
  console.log(`\n== ${view}: opt-out active ${JSON.stringify(css)}; console totals ${JSON.stringify(all)}`);
  console.log('messages from or about UIX / the theme name:', hits.length ? '\n  ' + [...new Set(hits)].join('\n  ') : 'none');
  console.log('all warnings and errors:', errs.length ? '\n  ' + [...new Set(errs)].slice(0, 12).join('\n  ') : 'none');
  await ctx.close();
}
await b.close();
