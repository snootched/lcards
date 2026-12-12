// Every public Live Demo view: the long side of each slider's track (px), at a few widths.
import { chromium } from 'playwright';
const widths = (process.env.WIDTHS || '1500,1100').split(',').map(Number);
const MIN = Number(process.env.MIN || 160);
const only = process.argv[2]?.split(',');
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
for (const width of widths) {
  const page = await b.newPage({ viewport: { width, height: 1000 } });
  await page.goto(process.env.URL || 'http://127.0.0.1:5181/getting-started/live-demo', { waitUntil: 'networkidle' });
  await page.evaluate(() => { for (const t of document.querySelectorAll('button[data-topic]')) if (t.getAttribute('aria-expanded') !== 'true') t.click(); });
  const views = only || await page.evaluate(() => [...document.querySelectorAll('button[data-view]')].map(b => b.dataset.view));
  for (const v of views) {
    await page.evaluate((v) => document.querySelector(`button[data-view="${v}"]`).click(), v);
    if (await page.locator('.demo-board-load').count()) await page.locator('.demo-board-load').click();
    try { await page.waitForSelector(`.demo-board-stage[data-ready="${v}"]`, { timeout: 30000 }); } catch {}
    await page.waitForTimeout(600);
    const rows = await page.evaluate(() => {
      const out = [];
      const w = (r) => { for (const e of r.querySelectorAll('*')) { if (e.tagName === 'LCARDS-SLIDER' && e.shadowRoot) {
        const t = e.shadowRoot.querySelector('.slider-input-overlay') || e.shadowRoot.querySelector('#control-zone');
        const r2 = t?.getBoundingClientRect(); const c = e.getBoundingClientRect();
        if (r2 && c.width > 0) out.push({ name: e.config?.text?.name?.content || e.config?.entity, track: Math.round(Math.max(r2.width, r2.height)), card: [Math.round(c.width), Math.round(c.height)] });
      } if (e.shadowRoot) w(e.shadowRoot); } };
      w(document.querySelector('.demo-board-stage'));
      return out;
    });
    const short = rows.filter(r => r.track < Number(process.env.MIN || 160));
    if (short.length) console.log(width, v, JSON.stringify(short));
  }
  await page.close();
}
await b.close();
