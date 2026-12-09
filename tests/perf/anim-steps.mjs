// Stepped animation snapshots: every registered animation preset on a button, paused and
// moved to fixed points of its duration, the card's DOM recorded at each point.
// Independent of the anime.js version (pause() + seek()), so two runs can be compared:
// across an anime.js upgrade, or across a preset change.
//   node tests/perf/anim-steps.mjs . out.json            # record
//   node tests/perf/anim-steps.mjs . --compare a.json b.json
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';

if (process.argv[3] === '--compare') {
    const a = JSON.parse(readFileSync(process.argv[4], 'utf8')), b = JSON.parse(readFileSync(process.argv[5], 'utf8'));
    // v5 writes transform after the other styles: the order of declarations is not a visual change
    const sortStyles = (s) => s.replace(/style="([^"]*)"/g, (_m, v) => 'style="' + v.split(';').map(x => x.trim()).filter(Boolean).sort().join('; ') + '"');
    for (const run of [a, b]) for (const p of Object.values(run.presets)) if (p.steps) p.steps = p.steps.map(sortStyles);
    const nums = (s) => s.match(/-?\d+\.?\d*(?:e-?\d+)?/g)?.map(Number) ?? [];
    const shape = (s) => s.replace(/-?\d+\.?\d*(?:e-?\d+)?/g, '#');
    let same = 0; const out = [];
    for (const name of Object.keys(a.presets)) {
        const x = a.presets[name], y = b.presets[name];
        if (!y) { out.push(`MISSING  ${name}`); continue; }
        if (x.note || y.note) { out.push(`SKIPPED  ${name}: ${x.note ?? y.note}`); continue; }
        const diffs = [];
        x.steps.forEach((s, i) => {
            const t = y.steps[i]; if (s === t) return;
            if (shape(s) !== shape(t ?? '')) { let k = 0; while (k < s.length && s[k] === t?.[k]) k++; diffs.push(`step ${i}: structure  …${s.slice(Math.max(0, k - 60), k + 90)}  |  …${(t ?? '').slice(Math.max(0, k - 60), k + 90)}`); return; }
            const p = nums(s), q = nums(t); let worst = 0, at = -1;
            p.forEach((v, j) => { const d = Math.abs(v - q[j]); if (d > worst) { worst = d; at = j; } });
            if (worst > 0.02) diffs.push(`step ${i}: value ${p[at]} | ${q[at]}`);
        });
        if (x.duration !== y.duration) diffs.unshift(`duration ${x.duration} | ${y.duration}`);
        if (diffs.length) out.push(`DIFF     ${name} (${x.instances} instance(s))\n           ${diffs.slice(0, 4).join('\n           ')}`); else same++;
    }
    console.log(`${a.version} against ${b.version}: ${same} of ${Object.keys(a.presets).length} presets identical at every step\n` + out.join('\n'));
    process.exit(0);
}

const repo = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const outFile = process.argv[3] ?? 'anim-steps.json';
const require = createRequire(new URL('../../package.json', import.meta.url));
const { chromium } = require('@playwright/test');
const PORT = 4875;
const server = spawn('node', [`${repo}/tests/browser/serve.mjs`, String(PORT)], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium', args: ['--no-sandbox'] });

// Presets that need more than a button and defaults get the least that makes them run
const EXTRA = {
    'physics-spring': { from: 1, to: 1.25 },
    set: { properties: { opacity: 0.5 } },
    custom: { opacity: [1, 0.3], translateX: [0, 12], duration: 800 },
    'timeline-cascade': { steps: [{ targets: '.button-bg', params: { opacity: [0, 1] }, duration: 300, offset: 0 }, { targets: 'text', params: { opacity: [0, 1] }, duration: 300, offset: '+=100' }] },
    sequence: { steps: [{ opacity: [1, 0.2], duration: 300 }, { opacity: [0.2, 1], duration: 300 }] },
};
const FRACTIONS = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1];

const page0 = await browser.newPage();
await page0.goto(`http://127.0.0.1:${PORT}/harness.html`);
await page0.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
const { names, version } = await page0.evaluate(() => ({ names: Object.keys(window.lcards.anim.presets).sort(), version: window.lcards.anim.animejs?.version ?? window.lcards.animejs?.version ?? 'anime.js 4.x' }));
await page0.close();

const result = { version, presets: {} };
for (const name of names) {
    const page = await browser.newPage({ viewport: { width: 800, height: 400 } });
    try {
        await page.goto(`http://127.0.0.1:${PORT}/harness.html?seed=7&width=420&height=140`);
        await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
        await page.evaluate(async ([name, extra]) => {
            window.__card2 = await window.__mountExtra({
                type: 'custom:lcards-button', preset: 'lozenge', entity: 'light.demo',
                text: { name: { content: 'ENGAGE', show: true } },
                animations: [{ trigger: 'on_load', preset: name, params: { seed: 7, ...extra } }],
            });
            window.__card2.parentElement.style.cssText = 'width:420px;height:140px';
        }, [name, EXTRA[name] ?? {}]);
        await page.waitForTimeout(700);
        result.presets[name] = await page.evaluate((FRACTIONS) => {
            const card = window.__card2;
            const am = window.lcards.core.animationManager;
            const instances = [];
            am.scopes.forEach((sd) => sd.runningInstances?.forEach((list) => list.forEach((i) => i && instances.push(i))));
            if (!instances.length) return { note: 'no running instance (needs other targets or parameters)' };
            const finite = (n) => (Number.isFinite(n) && n > 0 ? n : null);
            const length = (i) => finite(i.iterationDuration) ?? finite(i.duration) ?? 1000;
            for (const i of instances) i.pause?.();
            const snap = () => card.shadowRoot.innerHTML
                .replace(/<canvas[\s\S]*?<\/canvas>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '')
                .replace(/data-render-time="\d+"/g, '').split(card._cardGuid).join('GUID')
                .replace(/-?\d+\.\d+(?:e-?\d+)?/g, (n) => String(Math.round(Number(n) * 100) / 100)).replace(/\s+/g, ' ');
            const steps = [];
            for (const f of FRACTIONS) {
                for (const i of instances) { try { i.seek(Math.round(f * length(i))); } catch (e) { return { note: `seek failed: ${e.message}` }; } }
                steps.push(snap());
            }
            return { instances: instances.length, duration: Math.round(Math.max(...instances.map(length))), steps };
        }, FRACTIONS);
    } catch (e) {
        result.presets[name] = { note: `failed: ${e.message.split('\n')[0]}` };
    }
    await page.close();
}
writeFileSync(outFile, JSON.stringify(result));
const ran = Object.values(result.presets).filter(p => p.steps).length;
console.log(`${version}: ${ran} of ${names.length} presets recorded to ${outFile}`);
for (const [n, p] of Object.entries(result.presets)) if (p.note) console.log(`  ${n}: ${p.note}`);
await browser.close();
server.kill();
