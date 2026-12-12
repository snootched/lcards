import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const page = await b.newPage({ viewport: { width: 1500, height: 1000 } });
await page.goto('http://127.0.0.1:5181/getting-started/live-demo', { waitUntil: 'networkidle' });
await page.evaluate(() => { for (const t of document.querySelectorAll('button[data-topic]')) if (t.getAttribute('aria-expanded') !== 'true') t.click(); });
await page.evaluate(() => document.querySelector('button[data-view="msd-routing"]').click());
await page.waitForTimeout(5000);
console.log(await page.evaluate(() => {
  const out = {};
  for (const id of ['l1','l2','l3','l4']) { const r = window.lcards.debug.msd.routing.inspect(id); out[id] = { pts: r?.pts ?? r?.points, d: (r?.d || '').slice(0, 400), meta: r?.meta?.debug }; }
  return JSON.stringify(out, null, 1);
}));
await b.close();
