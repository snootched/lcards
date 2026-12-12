import { chromium } from 'playwright';
const [view] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const page = await b.newPage({ viewport: { width: 1500, height: 1000 } });
await page.goto(process.env.URL || 'http://127.0.0.1:5173/getting-started/live-demo', { waitUntil: 'networkidle' });
await page.evaluate(() => { for (const t of document.querySelectorAll('button[data-topic]')) if (t.getAttribute('aria-expanded') !== 'true') t.click(); });
await page.waitForTimeout(200);
await page.evaluate((v) => document.querySelector(`button[data-view="${v}"]`).click(), view);
await page.waitForTimeout(3000);
const n = await page.evaluate(() => { window.__c=[]; const w=(r)=>{for(const e of r.querySelectorAll('*')){if(/^LCARDS-(BUTTON|ELBOW)$/.test(e.tagName)&&(e.config?.animations||[]).some(a=>a.trigger==='on_tap'))window.__c.push(e);if(e.shadowRoot)w(e.shadowRoot);}}; w(document.querySelector('.demo-board-stage')); return window.__c.length; });
const res=[];
for (let i=0;i<n;i++){
  const h = await page.evaluateHandle((i)=>window.__c[i], i);
  await h.evaluate(e=>e.scrollIntoView({block:'center'})); await page.waitForTimeout(300);
  const box = await h.boundingBox();
  await page.mouse.click(box.x+box.width/2, box.y+box.height/2);
  await page.waitForTimeout(120);
  res.push(await h.evaluate((e)=>{ const sc=window.lcards.core.animationManager.scopes.get('button-'+e._cardGuid); return (e.config.text?.name?.content||e.tagName)+'='+(sc?[...sc.runningInstances.entries()].map(([k,v])=>k+':'+v.length).join(','):'noscope'); }));
}
console.log(res.join('\n'));
await b.close();
