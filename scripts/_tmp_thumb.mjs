// Temp: render the voice skin thumbnail (Comm wave, 640 x 400) with the preview kit.
import { chromium } from 'playwright';
const [out, theme = 'picardBlue', t = '7.3'] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const p = await b.newPage({ viewport: { width: 700, height: 460 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://127.0.0.1:8765/preview/frames.html');
await p.evaluate(() => document.fonts.load('20px Antonio'));
await p.evaluate(async ([theme, T]) => {
  const { palette } = await import('./kit.js');
  const M = await import('./modules.js');
  const { FRAMES } = await import('./frames.js');
  const { PRESETS } = await import('./presets.js');
  const REG = { LEVEL: M.LEVEL, STATE: M.STATE, ANSWER: M.ANSWER, COMMAND: M.COMMAND, TOOLS: M.TOOLS };
  document.body.innerHTML = '<canvas id="th" width="640" height="400" style="display:block"></canvas>';
  const W = 960, H = 600, c = document.getElementById('th').getContext('2d');
  c.setTransform(640 / W, 0, 0, 640 / W, 0, 0);
  const t = +T, hist = [];
  for (let i = 0; i < 600; i++) { const u = t - (600 - i) / 60; hist.push(Math.max(0, 0.36 + 0.3 * Math.sin(u * 7) * Math.sin(u * 2.3) + 0.14 * Math.sin(u * 17))); }
  const lvl = hist[hist.length - 1];
  const s = { t, dt: 1 / 60, state: 'responding', lvl, avg: 0.4, hist, bg: 1, sc: 1, streaming: false,
    cmd: 'Turn on the kitchen lights', ans: 'Turned on the kitchen lights. The living room is at 21 degrees.', tools: ['Turned on Kitchen'] };
  const pal = palette(theme, ''); pal.listen = pal.data; pal.speak = pal.data2;
  const pr = PRESETS['comm-wave'], f = FRAMES[pr.frame], o = { title: 'VOICE INTERFACE', decor: true }, g = f.layout(W, H, o);
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
  f.draw(c, W, H, s, pal, g, o);
  for (const [name, sl] of Object.entries(g.slots)) {
    if (!sl) continue;
    const key = pr.slots[name] ?? sl.def, mod = REG[sl.kinds[0]][key];
    if (!mod) continue;
    c.save(); c.beginPath(); c.rect(sl.x, sl.y, sl.w, sl.h); c.clip(); mod.draw(c, sl, s, pal); c.restore();
  }
}, [theme, t]);
await p.locator('#th').screenshot({ path: out });
if (errs.length) console.log('ERR', errs.join(' | '));
await b.close();
