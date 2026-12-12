// Every MSD line's drawn path on the MSD docs pages and every Live Demo view.
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
const base = 'http://127.0.0.1:5181';
const out = {};
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const page = await b.newPage({ viewport: { width: 1500, height: 1000 } });
const dump = () => page.evaluate(() => {
  const res = {}; let n = 0;
  const w = (r) => { for (const e of r.querySelectorAll('*')) { if (e.tagName === 'LCARDS-MSD-CARD' && e.shadowRoot) { n++;
    for (const p of e.shadowRoot.querySelectorAll('[data-overlay-id] path, path[data-overlay-id]')) { const g = p.closest('[data-overlay-id]'); const id = g?.getAttribute('data-overlay-id'); if (id && p.getAttribute('d')) res[`${n}:${id}`] = p.getAttribute('d'); } }
    if (e.shadowRoot) w(e.shadowRoot); } };
  w(document); return res;
});
const pages = ['animations','background','control-overlay','index','line-overlay','manual-routing','quick-start','routing-concepts','routing','shape-overlay'];
for (const p of pages) {
  await page.goto(`${base}/cards/msd/${p}`, { waitUntil: 'networkidle' });
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } });
  await page.waitForTimeout(3000);
  const d = await dump(); for (const [k, v] of Object.entries(d)) out[`doc:${p}:${k}`] = v;
}
await page.goto(`${base}/getting-started/live-demo`, { waitUntil: 'networkidle' });
await page.evaluate(() => { for (const t of document.querySelectorAll('button[data-topic]')) if (t.getAttribute('aria-expanded') !== 'true') t.click(); });
const views = await page.evaluate(() => [...document.querySelectorAll('button[data-view]')].map(b => b.dataset.view).filter(v => /msd|dashboard|lcars|layout|alert/.test(v)));
for (const v of views) {
  await page.evaluate((v) => document.querySelector(`button[data-view="${v}"]`).click(), v);
  try { await page.waitForSelector(`.demo-board-stage[data-ready="${v}"]`, { timeout: 30000 }); } catch {}
  await page.waitForTimeout(2500);
  const d = await dump(); for (const [k, val] of Object.entries(d)) out[`view:${v}:${k}`] = val;
}
writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
console.log(Object.keys(out).length, 'paths');
await b.close();
