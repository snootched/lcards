import { readFileSync } from 'node:fs';
import { launchChromium, newHAContext } from './lib/ha-browser.mjs';
import { HA_URL } from '../tests/ha/ha-client.mjs';
const [view, name] = process.argv.slice(2);
const token = process.env.HA_TOKEN || readFileSync('.ha-token', 'utf8').trim();
const b = await launchChromium();
const ctx = await newHAContext(b, token, { width: 1500, height: 1000 });
const page = await ctx.newPage();
const logs=[]; page.on('console', m => { if (/error|warn/.test(m.type())) logs.push(m.text().slice(0,200)); });
await page.goto(`${HA_URL}/lcards-demo-public/${view}`, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(6000);
const card = await page.evaluateHandle((name) => { let f=null; const w=(r)=>{for(const e of r.querySelectorAll('*')){if(!f&&e.tagName==='LCARDS-BUTTON'&&e.config?.text?.name?.content===name)f=e;if(e.shadowRoot)w(e.shadowRoot);}}; w(document); return f; }, name);
await card.evaluate(e=>e.scrollIntoView({block:'center'})); await page.waitForTimeout(800);
const box = await card.boundingBox();
const snap = () => card.evaluate((e)=>{ const sc=window.lcards.core.animationManager.scopes.get('button-'+e._cardGuid); return { run: sc?[...sc.runningInstances.entries()].map(([k,v])=>k+':'+v.length).join(','):'noscope', styled: [...e.shadowRoot.querySelectorAll('[style]')].map(x=>x.getAttribute('style')).filter(s=>/transform|filter|opacity/.test(s)).slice(0,1) }; });
await page.mouse.click(box.x+box.width/2, box.y+box.height/2);
for (let i=0;i<3;i++){ await page.waitForTimeout(200); console.log(JSON.stringify(await snap())); }
console.log(logs.slice(0,5).join('\n'));
await b.close();
