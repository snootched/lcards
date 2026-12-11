// Before/after equivalence of two builds: every fixture is driven through the same
// steps on both bundles (entity states, both alert modes, a hover and leave, a state
// change after the hover, a resize, a detach and re-attach) and the card's picture is
// compared at each step.
//   node tests/perf/equiv-ab.mjs <beforeRepoDir> [afterRepoDir=.] [filterRegex]
// `<beforeRepoDir>` is a checkout with its own built bundle (a git worktree of the last
// commit with custom_components/lcards copied in before rebuilding). Fixtures with
// running animations or live randomness differ by timing: read the report, do not
// expect zero. LC_WAIT=<ms> between steps (default 500). Writes equiv-ab.txt and the
// differing pictures to equiv-ab/ next to this file.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';

const HERE = new URL('.', import.meta.url).pathname;
const before = resolve(process.argv[2]);
const after = resolve(process.argv[3] ?? new URL('../..', import.meta.url).pathname);
const filter = new RegExp(process.argv[4] ?? '^(button|elbow|select|slider|data|chart|layout|text|rule|msd)');
const require = createRequire(`${after}/package.json`);
const { chromium } = require('@playwright/test');
const yaml = require('js-yaml');
const WAIT = Number(process.env.LC_WAIT ?? 500);
const PORTS = { before: 4874, after: 4875 };
for (const [k, port] of Object.entries(PORTS)) {
    const taken = await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(800) }).then(() => true, () => false);
    if (taken) throw new Error(`port ${port} is already serving: stop it first`);
    const server = spawn('node', [`${k === 'before' ? before : after}/tests/browser/serve.mjs`, String(port)], { stdio: 'ignore' });
    process.on('exit', () => server.kill());
}
await new Promise((r) => setTimeout(r, 900));
const fixtures = readdirSync(`${after}/tests/browser/fixtures`).filter((f) => f.endsWith('.yaml')).map((f) => f.replace('.yaml', '')).filter((f) => filter.test(f) && !/webgl|warp/.test(f));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium', args: ['--no-sandbox'] });
const outDir = `${HERE}equiv-ab`;
rmSync(outDir, { recursive: true, force: true }); mkdirSync(outDir, { recursive: true });

const entitiesOf = (cfg) => { const out = new Set(); (function walk(v) { if (typeof v === 'string') { if (/^(light|switch|input_boolean|input_number|sensor|binary_sensor|input_select|climate|cover|fan)\.[a-z0-9_]+$/.test(v)) out.add(v); } else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.values(v).forEach(walk); })(cfg); return [...out]; };

async function run(name, which) {
    const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`http://127.0.0.1:${PORTS[which]}/harness.html?case=${name}&seed=7&now=2026-06-01T12:00:00&width=420&height=260`);
    await page.waitForFunction(() => window.__ready !== false, null, { timeout: 30000 });
    const cfg = yaml.load(readFileSync(`${after}/tests/browser/fixtures/${name}.yaml`, 'utf8'));
    const ents = entitiesOf(cfg).slice(0, 3);
    const steps = [];
    const mark = async (label, wait = WAIT) => { await page.waitForTimeout(wait); steps.push([label, await page.locator('#mount').screenshot({ animations: 'disabled' })]); };
    await mark('initial', 1500);
    for (const e of ents) {
        const dom = e.split('.')[0];
        const seq = dom === 'input_number' || dom === 'sensor' ? ['12', '87'] : dom === 'light' ? ['off', { state: 'on', attributes: { brightness: 120, rgb_color: [10, 200, 90] } }, 'off', 'on'] : ['off', 'on', 'unavailable', 'on'];
        for (const v of seq) { await page.evaluate(([e, v]) => window.__setState(e, v), [e, v]); await mark(`${e}=${typeof v === 'string' ? v : 'on+colour'}`); }
    }
    await page.evaluate(() => window.lcards.setAlertMode('red_alert', { skipHelperSync: true })); await mark('red alert', 1600);
    await page.evaluate(() => window.lcards.setAlertMode('green_alert', { skipHelperSync: true })); await mark('green alert', 1600);
    const box = await page.evaluate(() => { const r = window.__card.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await page.mouse.move(box.x, box.y); await mark('hover');
    if (ents[0]) { await page.evaluate((e) => window.__setState(e, 'off'), ents[0]); await mark('state change while hovering'); }
    await page.mouse.move(790, 590); await mark('leave');
    if (ents[0]) { await page.evaluate((e) => window.__setState(e, 'on'), ents[0]); await mark('after hover: on'); }
    await page.evaluate(() => { document.getElementById('mount').style.width = '360px'; }); await mark('resize', 900);
    // Home Assistant moves cards and reconnects a view's cards on a tab switch
    await page.evaluate(async () => { const c = window.__card, p = c.parentNode, n = c.nextSibling; p.removeChild(c); await new Promise((r) => setTimeout(r, 300)); p.insertBefore(c, n); }); await mark('detached and re-attached', 900);
    if (ents[0]) { await page.evaluate((e) => window.__setState(e, 'off'), ents[0]); await mark('after re-attach: off'); }
    const cardErrors = await page.evaluate(() => window.__errors);
    await page.close();
    return { steps, errors: [...errors, ...cardErrors] };
}

/** Pixels that differ by more than a small tolerance (anti-aliasing), or -1 for different sizes. Decoded in a blank page. */
const diffPage = await browser.newPage();
const pixelDiff = (a, b) => diffPage.evaluate(async ([x, y]) => {
    const load = async (b64) => { const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob()); const c = new OffscreenCanvas(bmp.width, bmp.height); const g = c.getContext('2d'); g.drawImage(bmp, 0, 0); return g.getImageData(0, 0, bmp.width, bmp.height); };
    const [p, q] = await Promise.all([load(x), load(y)]);
    if (p.width !== q.width || p.height !== q.height) return -1;
    let n = 0;
    for (let i = 0; i < p.data.length; i += 4) if (Math.abs(p.data[i] - q.data[i]) > 12 || Math.abs(p.data[i + 1] - q.data[i + 1]) > 12 || Math.abs(p.data[i + 2] - q.data[i + 2]) > 12) n++;
    return n;
}, [a.toString('base64'), b.toString('base64')]);

const report = []; let same = 0, diff = 0;
const queue = [...fixtures];
async function worker() {
    for (let name; (name = queue.shift());) {
        let a, b;
        try { [a, b] = await Promise.all([run(name, "before"), run(name, "after")]); } catch (e) { report.push(`!! ${name}: ${e.message.split('\n')[0]}`); diff++; continue; }
        const diffs = [];
        for (let i = 0; i < a.steps.length; i++) {
            const [label, png] = a.steps[i];
            const other = b.steps[i]?.[1];
            if (!other) { diffs.push([label, 'missing']); continue; }
            if (png.equals(other)) continue;
            const n = await pixelDiff(png, other);
            if (n === 0) continue;
            diffs.push([label, n < 0 ? 'size' : `${n} px`]);
            const tag = `${name}--${i}-${label.replace(/[^a-z0-9]+/gi, '_').slice(0, 40)}`;
            writeFileSync(`${outDir}/${tag}--before.png`, png); writeFileSync(`${outDir}/${tag}--after.png`, other);
        }
        const newErr = b.errors.filter((e) => !a.errors.includes(e));
        if (!diffs.length && !newErr.length) { same++; report.push(`ok   ${name}  (${a.steps.length} steps)`); continue; }
        diff++;
        report.push(`DIFF ${name}: ${diffs.length}/${a.steps.length} steps differ${newErr.length ? `; new errors: ${newErr.slice(0, 2).join(' | ').slice(0, 200)}` : ''}\n       ${diffs.map(([l, n]) => `${l} (${n})`).join(', ')}`);
    }
}
await Promise.all([worker(), worker()]);
await browser.close();
report.sort();
const out = [`# ${fixtures.length} fixtures, before ${before} vs after ${after}: ${same} same, ${diff} differ`, ...report].join('\n');
console.log(out);
writeFileSync(`${HERE}equiv-ab.txt`, out + '\n');
process.exit(0);
