import { readFileSync } from 'node:fs';
import { launchChromium, newHAContext, openDashboardView } from './lib/ha-browser.mjs';
const token = process.env.HA_TOKEN || readFileSync('.ha-token', 'utf8').trim();
const b = await launchChromium();
const ctx = await newHAContext(b, token);
await ctx.addInitScript(() => { const raf = window.requestAnimationFrame; window.__raf = new Map(); window.requestAnimationFrame = function (cb) { const st = (new Error().stack || '').split('\n')[2]?.trim().replace(/https?:\/\/[^/]+\//, '').replace(/\?[^:]*/, '') || '?'; window.__raf.set(st, (window.__raf.get(st) || 0) + 1); return raf.call(window, cb); }; });
const page = await ctx.newPage();
for (const view of process.argv[2].split(',')) {
  await openDashboardView(page, 'lcards-demo-public', view, 4000);
  await page.evaluate(() => window.__raf.clear());
  await page.waitForTimeout(5000);
  const r = await page.evaluate(() => {
    const css = new Map(); const canv = []; let svgAnim = 0;
    const walk = (root, host) => { for (const a of root.getAnimations?.() ?? []) { const t = a.effect?.target; const k = `${a.constructor.name} ${a.animationName || a.id || ''} on ${t?.tagName}${t?.classList?.length ? '.' + [...t.classList].join('.') : ''} in ${host}`; css.set(k, (css.get(k) || 0) + 1); }
      for (const e of root.querySelectorAll('*')) { if (e.tagName === 'CANVAS') canv.push(`${host} ${e.width}x${e.height}`); if (e.shadowRoot) walk(e.shadowRoot, e.tagName.toLowerCase()); } };
    walk(document, 'document');
    const am = window.lcards?.core?.animationManager;
    const smil = new Map(); const w2 = (root, host) => { for (const e of root.querySelectorAll('animate,animateTransform,animateMotion,set')) { const k = `${e.tagName} ${e.getAttribute('attributeName')||''} dur=${e.getAttribute('dur')} in ${host}`; smil.set(k, (smil.get(k)||0)+1); } for (const e of root.querySelectorAll('*')) if (e.shadowRoot) w2(e.shadowRoot, e.tagName.toLowerCase()); }; w2(document, 'document');
    const eng = window.lcards?.anim?.engine;
    return { smil: [...smil].sort((a,b)=>b[1]-a[1]).slice(0,10), engine: eng ? { paused: eng.paused, children: (()=>{let n=0,c=eng._head;while(c&&n<1e4){n++;c=c._next;}return n;})(), fps: eng.fps } : null, raf: [...window.__raf].sort((a, b) => b[1] - a[1]).slice(0, 10), css: [...css].sort((a, b) => b[1] - a[1]).slice(0, 12), canvases: canv.length, canvasSample: canv.slice(0, 6), animeActive: am?.activeAnimations?.size ?? am?._activeAnimations?.size };
  });
  console.log(`\n== ${view}`); console.log('rAF calls in 5 s:'); r.raf.forEach(([k, n]) => console.log('  ', n, k.slice(0, 140)));
  console.log('running Web/CSS animations:'); r.css.forEach(([k, n]) => console.log('  ', n, k.slice(0, 140)));
  console.log('SMIL:'); r.smil.forEach(([k,n])=>console.log('  ',n,k)); console.log('anime engine', JSON.stringify(r.engine)); console.log('canvases', r.canvases, r.canvasSample.join(' | '), 'anime active', r.animeActive);
}
await b.close();
