#!/usr/bin/env node
/**
 * voice-skin-shots.mjs - pictures of every Kiosk Satellite voice skin preset for the
 * docs (doc/public/img/voice-skin/<preset>.webp), drawn by the docs' own copy of the
 * plugin's preview kit (doc/.vitepress/theme/voice-skin/, npm run sync:voice-skin), so
 * the pictures match the live preview and the plugin.
 *
 * Each preset is drawn mid-answer at 1005 x 600 dp (a tablet in landscape): Picard
 * presets in the LCARS Picard blue accent colours, classic ones in LCARS Classic.
 * Docked presets are cropped to their bar. Run after changing the plugin's look:
 *   node scripts/voice-skin-shots.mjs
 */
import { createServer } from 'node:http';
import { readFileSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const KIT = join(ROOT, 'doc/.vitepress/theme/voice-skin');
const OUT = join(ROOT, 'doc/public/img/voice-skin');
const FONT = join(ROOT, 'src/assets/fonts/antonio-variablefont_wght.ttf');

const PAGE = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Antonio'; src: url('/font.ttf') format('truetype'); font-weight: 100 700; }
body { margin: 0; background: #000; }</style></head><body><canvas id="c"></canvas>
<script type="module">
import { palette } from '/kit/kit.js';
import { LEVEL, STATE, ANSWER, COMMAND, TOOLS } from '/kit/modules.js';
import { FRAMES } from '/kit/frames.js';
import { PRESETS } from '/kit/presets.js';
const REG = { LEVEL, STATE, ANSWER, COMMAND, TOOLS };
window.presets = Object.entries(PRESETS).map(([key, p]) => ({ key, name: p.name, look: FRAMES[p.frame].look, era: FRAMES[p.frame].era }));
window.draw = async (key) => {
  await document.fonts.load('20px Antonio');
  const pr = PRESETS[key], f = FRAMES[pr.frame], W = 1005, H = 600;
  const cv = document.getElementById('c'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  const t = 7.3, hist = [];
  for (let i = 0; i < 600; i++) { const u = t - (600 - i) / 60; hist.push(Math.max(0, 0.36 + 0.3 * Math.sin(u * 7) * Math.sin(u * 2.3) + 0.14 * Math.sin(u * 17))); }
  const s = { t, dt: 1 / 60, state: 'responding', lvl: hist[hist.length - 1], avg: 0.4, hist, bg: 1, sc: 1, streaming: false,
    cmd: 'What is on the calendar today', ans: 'You have two events today: the team briefing at 10 in the morning and dinner with Sam at 7 in the evening.',
    tools: ['Read calendar.family', 'Read calendar.work'] };
  const p = palette(f.era === 'Picard' ? 'picardBlue' : 'classic', '');
  const o = { title: 'VOICE INTERFACE', decor: true }, g = f.layout(W, H, o);
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
  f.draw(c, W, H, s, p, g, o);
  for (const [name, sl] of Object.entries(g.slots)) {
    if (!sl) continue;
    const mod = REG[sl.kinds[0]][pr.slots[name] ?? sl.def];
    if (!mod) continue;
    c.save(); c.beginPath(); c.rect(sl.x, sl.y, sl.w, sl.h); c.clip(); mod.draw(c, sl, s, p); c.restore();
  }
  // Docked looks: the bar only, with a margin
  return f.look === 'docked' ? { x: Math.max(0, g.x - 16), y: Math.max(0, g.y - 16), width: Math.min(W, g.bw + 32), height: Math.min(H - g.y + 16, g.bh + 32) } : { x: 0, y: 0, width: W, height: H };
};
window.ready = true;
</script></body></html>`;

const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    try {
        if (url.pathname === '/') return res.writeHead(200, { 'content-type': 'text/html' }).end(PAGE);
        if (url.pathname === '/font.ttf') return res.writeHead(200, { 'content-type': 'font/ttf' }).end(readFileSync(FONT));
        if (url.pathname.startsWith('/kit/') && extname(url.pathname) === '.js') {
            const file = join(KIT, url.pathname.slice(5).replace(/[^\w.-]/g, ''));
            return res.writeHead(200, { 'content-type': 'text/javascript' }).end(readFileSync(file));
        }
    } catch { /* fall through */ }
    res.writeHead(404).end();
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const page = await browser.newPage({ viewport: { width: 1005, height: 600 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(base);
await page.waitForFunction(() => window.ready);
const presets = await page.evaluate(() => window.presets);
mkdirSync(OUT, { recursive: true });
const tmp = join(OUT, '.tmp.png');
for (const p of presets) {
    const clip = await page.evaluate((key) => window.draw(key), p.key);
    await page.screenshot({ path: tmp, clip });
    execFileSync('magick', [tmp, '-quality', '86', join(OUT, `${p.key}.webp`)]);
    console.log(`${p.key}.webp  ${p.name} (${p.look}, ${p.era}) ${clip.width}x${clip.height}`);
}
rmSync(tmp, { force: true });
await browser.close();
server.close();
if (errors.length) {
    console.error('Page errors:', errors.join(' | '));
    process.exit(1);
}
