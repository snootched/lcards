// Morph on/off equivalence: for every button and elbow fixture, drive the same state
// changes with ?lcards_morph=0 and with the default, and compare the card's DOM.
//   node equiv.mjs <repoDir> [filterRegex]   (LC_WAIT=<ms> between steps, default 450: longer lets value tweens finish)
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const repo = resolve(process.argv[2] ?? new URL('../..', import.meta.url).pathname);
const filter = new RegExp(process.argv[3] ?? '^(button|elbow|select)');
const require = createRequire(`${repo}/package.json`);
const { chromium } = require('@playwright/test');
const yaml = require('js-yaml');
const PORT = 4873;
const server = spawn('node', [`${repo}/tests/browser/serve.mjs`, String(PORT)], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const fixtures = readdirSync(`${repo}/tests/browser/fixtures`).filter(f => f.endsWith('.yaml')).map(f => f.replace('.yaml', '')).filter(f => filter.test(f) && !/webgl|warp/.test(f));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium', args: ['--no-sandbox'] });

const entitiesOf = (cfg) => { const out = new Set(); (function walk(v) { if (typeof v === 'string') { if (/^(light|switch|input_boolean|input_number|sensor|binary_sensor|input_select|climate|cover|fan)\.[a-z0-9_]+$/.test(v)) out.add(v); } else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.values(v).forEach(walk); })(cfg); return [...out]; };

async function run(name, morph) {
    const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(`http://127.0.0.1:${PORT}/harness.html?case=${name}&seed=7&width=420&height=160${morph ? '' : '&lcards_morph=0'}`);
    await page.waitForFunction(() => window.__ready !== false, null, { timeout: 30000 });
    const cfg = yaml.load(readFileSync(`${repo}/tests/browser/fixtures/${name}.yaml`, 'utf8'));
    const ents = entitiesOf(cfg);
    const snap = () => page.evaluate(() => {
        const c = window.__card; if (!c?.shadowRoot) return '(no card)';
        const guid = c._cardGuid; const guids = [guid, ...[...c.shadowRoot.querySelectorAll('*')].map(e => e._cardGuid).filter(Boolean)];
        const ser = (root) => { let out = root.innerHTML; for (const el of root.querySelectorAll('*')) if (el.shadowRoot) out += `<<shadow ${el.localName}>>` + ser(el.shadowRoot); return out; };
        const div = { innerHTML: ser(c.shadowRoot).replace(/<canvas[\s\S]*?<\/canvas>/g, '').replace(/<style[\s\S]*?<\/style>/g, '') };
        return div.innerHTML.replace(/data-render-time="\d+"/g, '').split(guid).join('GUID').replace(new RegExp(guids.slice(1).map(g => g.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') || '\u0000', 'g'), 'GUID').replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').replace(/\s+/g, ' ').replace(/style="([^"]*)"/g, (_m, v) => 'style="' + v.toLowerCase().split(';').map(x => x.trim().replace(/\s*:\s*/, ':')).filter(Boolean).join(';') + '"');
    });
    const identity = () => page.evaluate(() => { const c = window.__card; const bg = c?.shadowRoot?.querySelector('.button-bg, .button-group'); if (!bg) return null; window.__idn ??= new Map(); if (!window.__idn.has(bg)) window.__idn.set(bg, window.__idn.size); return window.__idn.get(bg); });
    const steps = []; const ids = [];
    const mark = async (label, wait = Number(process.env.LC_WAIT ?? 450)) => { await page.waitForTimeout(wait); steps.push([label, await snap()]); ids.push(await identity()); };
    await mark('initial', 1200);
    for (const e of ents) {
        const dom = e.split('.')[0];
        const seq = dom === 'input_number' || dom === 'sensor' ? ['12', '87', '45'] : dom === 'light' ? ['off', { state: 'on', attributes: { brightness: 120, rgb_color: [10, 200, 90] } }, { state: 'on', attributes: { brightness: 250, rgb_color: [250, 20, 20] } }, 'off', 'on'] : ['off', 'on', 'unavailable', 'on'];
        for (const v of seq) { await page.evaluate(([e, v]) => window.__setState(e, v), [e, v]); await mark(`${e}=${typeof v === 'string' ? v : JSON.stringify(v.attributes)}`); }
    }
    await page.evaluate(() => window.lcards.setAlertMode('red_alert', { skipHelperSync: true })); await mark('red alert', 1600);
    await page.evaluate(() => window.lcards.setAlertMode('green_alert', { skipHelperSync: true })); await mark('green alert', 1600);
    // hover and leave, then one more change
    const box = await page.evaluate(() => { const r = window.__card.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await page.mouse.move(box.x, box.y); await mark('hover', 400);
    await page.mouse.move(790, 590); await mark('leave', 400);
    if (ents[0]) { await page.evaluate((e) => window.__setState(e, 'off'), ents[0]); await mark('after hover: off'); }
    await page.setViewportSize({ width: 700, height: 600 });
    await page.evaluate(() => { document.getElementById('mount').style.width = '360px'; }); await mark('resize', 900);
    const cardErrors = await page.evaluate(() => window.__errors);
    await page.close();
    return { steps, ids, errors: [...errors, ...cardErrors] };
}

const report = []; let same = 0, diff = 0;
const queue = [...fixtures];
async function worker() {
  for (let name; (name = queue.shift());) {
    let a, b;
    try { [a, b] = [await run(name, false), await run(name, true)]; } catch (e) { report.push(`!! ${name}: ${e.message.split('\n')[0]}`); continue; }
    const diffs = [];
    a.steps.forEach(([label, html], i) => { if (html !== b.steps[i]?.[1]) diffs.push([label, html, b.steps[i]?.[1]]); });
    const newErr = b.errors.filter(e => !a.errors.includes(e));
    const kept = new Set(b.ids).size, base = new Set(a.ids).size;
    if (!diffs.length && !newErr.length) { same++; report.push(`ok ${name}  (bg nodes used: off ${base}, morph ${kept}; ${a.steps.length} steps)`); continue; }
    diff++;
    const lines = [`DIFF ${name}: ${diffs.length}/${a.steps.length} steps differ; new errors ${newErr.length}  (bg nodes: off ${base}, morph ${kept})`];
    for (const [label, x, y] of diffs.slice(0, 3)) {
        let i = 0; while (i < x.length && x[i] === y?.[i]) i++;
        lines.push(`   @${label}\n     off  : …${x.slice(Math.max(0, i - 90), i + 160)}\n     morph: …${(y ?? '').slice(Math.max(0, i - 90), i + 160)}`);
    }
    for (const e of newErr.slice(0, 3)) lines.push(`   error: ${e.slice(0, 200)}`);
    report.push(lines.join('\n'));
  }
}
await Promise.all([worker(), worker(), worker()]);
report.push(`\n${same} identical, ${diff} different, of ${fixtures.length}`);
writeFileSync(new URL('./equiv.txt', import.meta.url), report.join('\n'));
console.log(report.join('\n'));
await browser.close(); server.kill();
