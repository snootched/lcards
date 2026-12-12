import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const page = await b.newPage({ viewport: { width: 1500, height: 900 } });
await page.goto('http://127.0.0.1:5173/getting-started/live-demo', { waitUntil: 'networkidle' });
await page.evaluate(() => { for (const t of document.querySelectorAll('button[data-topic]')) if (t.getAttribute('aria-expanded') !== 'true') t.click(); });
await page.evaluate(() => document.querySelector('button[data-view="anim-classic"]').click());
await page.waitForSelector('.demo-board-stage[data-ready="anim-classic"]', { timeout: 30000 });
await page.evaluate(() => window.scrollTo(0, document.querySelector('.demo-board-yaml').getBoundingClientRect().top + scrollY - 300));
for (const v of ['anim-triggers', 'button-presets']) {
  const before = await page.evaluate(() => scrollY);
  const btn = page.locator(`button[data-view="${v}"]`);
  await btn.click();
  await page.waitForTimeout(1500);
  console.log(v, JSON.stringify(await page.evaluate(() => ({ scrollY, headingTop: Math.round(document.querySelector('.demo-board-heading').getBoundingClientRect().top), yamlTop: Math.round(document.querySelector('.demo-board-yaml').getBoundingClientRect().top) }))), 'before', before);
  await page.evaluate(() => window.scrollBy(0, 2000));
}
await b.close();
