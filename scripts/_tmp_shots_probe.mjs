import { chromium } from 'playwright';
const [view] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const page = await b.newPage({ viewport: { width: 1500, height: 1000 } });
await page.goto('http://127.0.0.1:5173/getting-started/live-demo', { waitUntil: 'networkidle' });
await page.evaluate(() => { for (const t of document.querySelectorAll('button[data-topic]')) if (t.getAttribute('aria-expanded') !== 'true') t.click(); });
await page.waitForTimeout(200);
await page.evaluate(() => document.querySelector('.demo-board-stage').scrollIntoView());
await page.evaluate((v) => document.querySelector('button[data-view="'+v+'"]').click(), view);
const t0 = Date.now();
for (const ms of [150, 450, 900, 3000]) { await page.waitForTimeout(Math.max(0, ms - (Date.now()-t0))); await page.screenshot({ path: '/tmp/claude-1000/-home-jweyermars-code-lcards/5ee16160-0f43-4759-a4e5-8a9078c1f318/scratchpad/' + view + '-' + ms + '.png' }); }
await b.close();
