import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const page = await b.newPage({ viewport: { width: 1500, height: 1000 } });
const logs = [];
page.on('console', m => { if (/error|warn/.test(m.type())) logs.push(m.type() + ': ' + m.text().slice(0, 300)); });
page.on('pageerror', e => logs.push('pageerror: ' + e.message));
await page.goto('http://127.0.0.1:5173/getting-started/live-demo', { waitUntil: 'networkidle' });
await page.evaluate(() => { for (const t of document.querySelectorAll('button[data-topic]')) if (t.getAttribute('aria-expanded') !== 'true') t.click(); });
await page.waitForTimeout(200);
await page.evaluate(() => { const b = [...document.querySelectorAll('button[data-view]')].find(x => x.dataset.view === 'anim-presets'); b?.scrollIntoView(); b?.click(); });
await page.waitForTimeout(3000);
// sample animations over time
const sample = () => page.evaluate(() => {
  const st = document.querySelector('.demo-board-stage'); const out=[];
  const w=(r)=>{for(const e of r.querySelectorAll('*')){if(e.tagName.startsWith('LCARDS-')&&e.config&&!e.closest?.('x'))out.push([e.tagName, e.config?.text?.name?.content, (e._rawConfig?.animations||[]).length, (e.config.animations||[]).length]);if(e.shadowRoot)w(e.shadowRoot);}};w(st);
  return { kids: [...st.children].map(c=>c.className), stages: document.querySelectorAll('.demo-board-stage').length, view: st.dataset.view, n: out.length, out: out.filter(o=>o[3]>0).slice(0,8), names: out.map(o=>o[0]+':'+(o[1]??'')).join(' '), active: window.lcards.core.animationManager.activeAnimations?.size };
});
console.log(JSON.stringify(await sample(), null, 1));
await page.waitForTimeout(1500);
console.log(JSON.stringify(await sample()));

const find = (name) => page.evaluateHandle((name) => { let f=null; const w=(r)=>{for(const e of r.querySelectorAll('*')){if(!f&&e.tagName==='LCARDS-BUTTON'&&e.config?.text?.name?.content===name)f=e;if(e.shadowRoot)w(e.shadowRoot);}}; w(document); return f; }, name);
const warp = await find('WARP CORE');
const info = await warp.evaluate((e) => { const am = window.lcards.core.animationManager; const ids=[...am.scopes.keys()]; return { ids: ids.filter(i=>/button/.test(i)).slice(0,5), nScopes: ids.length, overlay: e._overlayId || e._animationOverlayId, guid: e._cardGuid, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, keys: Object.keys(e).filter(k=>/anim|trigger/i.test(k)) }; });
console.log(JSON.stringify(info));
console.log('DUMP', JSON.stringify(await warp.evaluate((e)=>{ const am=window.lcards.core.animationManager; const sc=am.scopes.get('button-'+e._cardGuid); if(!sc) return 'no scope'; const tm=sc.triggerManager; return { scopeKeys:Object.keys(sc), tmKeys: tm?Object.keys(tm):null, elConnected: tm?.element?.isConnected, elTag: tm?.element?.tagName+'.'+tm?.element?.className?.baseVal+tm?.element?.className, scElConnected: sc.element?.isConnected, listeners: tm?.listeners? [...(tm.listeners.entries?.()||Object.entries(tm.listeners))].map(([k,v])=>k):null, setup: tm._triggerListenersSetup, onLoadFired: sc.onLoadFired, shownOnce: sc.shownOnce, regs: tm?.registrations? [...tm.registrations.entries()].map(([k,v])=>[k, Array.isArray(v)?v.length:Object.keys(v)]) : null, defs: am._instanceDefs?.size, reg: [...(am.registeredAnimations?.keys?.()||[])].slice(0,5) }; })));
//console.log('DIRECT', JSON.stringify(await warp.evaluate(async (e)=>{ const am=window.lcards.core.animationManager; const id='button-'+e._cardGuid; const shown=[...(e._lcardsShown||[])]; let err=null; try { await am.triggerAnimations(id,'on_tap'); } catch(x){ err=String(x);} await new Promise(r=>setTimeout(r,200)); const sc=am.scopes.get(id); return { shown, err, running: [...sc.runningInstances.entries()].map(([k,v])=>[k,v.length]), active: sc.activeAnimations?.size, eng: { paused: window.lcards.anim?.engine?.paused, fps: window.lcards.anim?.engine?.fps, hidden: document.hidden } }; })));
await warp.evaluate(e=>e.scrollIntoView({block:'center'})); await page.waitForTimeout(2500);
const box = await warp.boundingBox();
console.log('HIT', JSON.stringify(await page.evaluate(({x,y})=>{ let el=document.elementFromPoint(x,y); const path=[]; while(el){ path.push(el.tagName+'.'+(el.className?.baseVal??el.className)); if(el.shadowRoot){ const inner=el.shadowRoot.elementFromPoint(x,y); if(inner&&inner!==el){el=inner;continue;} } break;} return {path, vp:[innerWidth,innerHeight]}; }, {x: box.x+box.width/2, y: box.y+box.height/2})), JSON.stringify(box));
await page.mouse.click(box.x + box.width/2, box.y + box.height/2);
for (let t=0;t<5;t++){ await page.waitForTimeout(150); console.log(await warp.evaluate((e)=>({ active: window.lcards.core.animationManager.activeAnimations.size, waapi: e.shadowRoot.getAnimations?.().length, styled: [...e.shadowRoot.querySelectorAll('[style]')].map(x=>x.getAttribute('style')).filter(s=>/opacity|transform|clip/.test(s)).slice(0,2) }))); }
console.log(logs.join('\n'));
await b.close();
