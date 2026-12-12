import { chromium } from 'playwright';
const [out, mode, theme, screen, text, state, extra] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const p = await b.newPage({ viewport: { width: 1900, height: 1200 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://127.0.0.1:8765/preview/concepts.html');
await p.waitForTimeout(600);
await p.evaluate(([mode, theme, screen, text, state, extra]) => {
  const set = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('change')); };
  set('mode', mode); set('theme', theme); set('screen', screen); set('text', text); set('state', state);
  if (extra) for (const kv of extra.split(',')) { const [k, v] = kv.split('='); set(k, v); }
}, [mode, theme, screen, text, state, extra]);
await p.waitForTimeout(2500);
await p.locator('#views').screenshot({ path: out });
if (errs.length) console.log('ERR', errs.join(' | '));
await b.close();
