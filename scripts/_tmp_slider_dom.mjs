import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const page = await b.newPage({ viewport: { width: 1500, height: 1000 } });
await page.goto('http://127.0.0.1:5181/getting-started/live-demo', { waitUntil: 'networkidle' });
await page.evaluate(() => { for (const t of document.querySelectorAll('button[data-topic]')) if (t.getAttribute('aria-expanded') !== 'true') t.click(); });
await page.evaluate(() => document.querySelector('button[data-view="astro-nebula-volume"]').click());
await page.waitForTimeout(5000);
console.log(await page.evaluate(() => { let s=null; const w=(r)=>{for(const e of r.querySelectorAll('*')){if(!s&&e.tagName==='LCARDS-SLIDER'&&e.config?.text?.name?.content==='DETAIL')s=e;if(e.shadowRoot)w(e.shadowRoot);}}; w(document); return [...s.shadowRoot.querySelectorAll('[id],[class]')].slice(0,40).map(x=>{const r=x.getBoundingClientRect(); return `${x.tagName}#${x.id}.${x.getAttribute('class')} ${Math.round(r.width)}x${Math.round(r.height)}`}).join('\n'); }));
await b.close();
