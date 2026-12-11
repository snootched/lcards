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
    // the presets that did not move with defaults on one button (2026-12-09)
    'color-shift': { color_from: '#ff9900', color_to: '#3366ff', property: 'fill', duration: 800 },
    skew: { skewX: 14, skewY: 4, duration: 600 },
    'text-glitch': { intensity: 6, duration: 400, stagger: 40 },
    'text-typewriter': { speed: 60 },
};
/** Presets that work on part of the card: their animation target. */
const TARGETS = { 'text-glitch': 'text', 'text-typewriter': 'text', 'color-shift': '.button-bg' };
/** Presets measured elsewhere: on many targets (grid cases) or not anime.js at all. */
const SKIP_ON_BUTTON = { 'stagger-flash': 'Web Animations API, not anime.js (see the grid case notes)' };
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
        if (SKIP_ON_BUTTON[name]) { result.presets[name] = { note: SKIP_ON_BUTTON[name] }; await page.close(); continue; }
        await page.evaluate(async ([name, extra, target]) => {
            window.__card2 = await window.__mountExtra({
                type: 'custom:lcards-button', preset: 'lozenge', entity: 'light.demo',
                text: { name: { content: 'ENGAGE', show: true } },
                animations: [{ trigger: 'on_load', preset: name, params: { seed: 7, ...extra }, ...(target ? { target } : {}) }],
            });
            window.__card2.parentElement.style.cssText = 'width:420px;height:140px';
        }, [name, EXTRA[name] ?? {}, TARGETS[name] ?? null]);
        await page.waitForTimeout(700);
        result.presets[name] = await page.evaluate(STEP, [FRACTIONS, '__card2']);
    } catch (e) {
        result.presets[name] = { note: `failed: ${e.message.split('\n')[0]}` };
    }
    await page.close();
}

// Many targets and other cards: stagger presets across a 3x3 grid of SVG cells (as
// tests/browser/animation-stagger.spec.js does), and MSD line animations.
const STAGGER = { property: 'opacity', from_value: 0.2, to_value: 1, duration: 600, delay: 80, seed: 7 };
const GRID_CASES = {
    'grid9/stagger-grid': { preset: 'stagger-grid', params: { ...STAGGER, grid: [3, 3], from: 'center' } },
    'grid9/stagger-radial': { preset: 'stagger-radial', params: { ...STAGGER, grid: [3, 3] } },
    'grid9/stagger-wave': { preset: 'stagger-wave', params: { ...STAGGER } },
    'grid9/cascade': { preset: 'cascade', params: { ...STAGGER } },
};
for (const [key, def] of Object.entries(GRID_CASES)) {
    const page = await browser.newPage({ viewport: { width: 800, height: 400 } });
    try {
        await page.goto(`http://127.0.0.1:${PORT}/harness.html?seed=7&width=420&height=140`);
        await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
        await page.evaluate(async (def) => {
            const ns = 'http://www.w3.org/2000/svg';
            const svg = document.createElementNS(ns, 'svg');
            svg.setAttribute('width', '200'); svg.setAttribute('height', '200');
            for (let i = 0; i < 9; i++) {
                const rect = document.createElementNS(ns, 'rect');
                rect.id = `r${i}`; rect.setAttribute('class', 'cell');
                for (const [k, v] of Object.entries({ x: (i % 3) * 60, y: Math.floor(i / 3) * 60, width: 40, height: 40 })) rect.setAttribute(k, String(v));
                svg.appendChild(rect);
            }
            document.body.appendChild(svg);
            // the stepper reads card.shadowRoot.innerHTML and card._cardGuid
            window.__grid = { shadowRoot: svg, _cardGuid: 'none' };
            const am = window.lcards.core.animationManager;
            await am.onOverlayRendered('grid9', svg, {});
            await am.playAnimation('grid9', { trigger: 'on_tap', target: '.cell', ...def });
        }, def);
        await page.waitForTimeout(300);
        result.presets[key] = await page.evaluate(STEP, [FRACTIONS, '__grid']);
    } catch (e) {
        result.presets[key] = { note: `failed: ${e.message.split('\n')[0]}` };
    }
    await page.close();
}
const MSD_CASES = {
    'msd/draw': { preset: 'draw', params: { duration: 900 } },
    'msd/motionpath': { preset: 'motionpath', params: { path: '#line_a', duration: 1200, rotate: true, shape: { type: 'circle', size: 8, fill: '#ff9900' } } },
};
for (const [key, anim] of Object.entries(MSD_CASES)) {
    const page = await browser.newPage({ viewport: { width: 800, height: 400 } });
    try {
        await page.goto(`http://127.0.0.1:${PORT}/harness.html?seed=7&width=420&height=140`);
        await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
        await page.evaluate(async (anim) => {
            window.__msd = await window.__mountExtra({
                type: 'custom:lcards-msd-card',
                msd: {
                    base_svg: { source: 'none' }, view_box: [0, 0, 400, 120],
                    overlays: [
                        { id: 'box_a', type: 'shape', kind: 'rect', position: [20, 20], size: [60, 40] },
                        { id: 'box_b', type: 'shape', kind: 'rect', position: [300, 60], size: [60, 40] },
                        { id: 'line_a', type: 'line', anchor: 'box_a', attach_to: 'box_b', animations: [{ trigger: 'on_load', ...anim }] },
                    ],
                },
            });
            window.__msd.parentElement.style.cssText = 'width:420px;height:140px';
        }, anim);
        await page.waitForTimeout(1500);
        result.presets[key] = await page.evaluate(STEP, [FRACTIONS, '__msd']);
    } catch (e) {
        result.presets[key] = { note: `failed: ${e.message.split('\n')[0]}` };
    }
    await page.close();
}

/**
 * In the page: pause every running anime.js instance and record the card's DOM at each
 * fraction of its duration.
 * @param {[number[], string]} args - the fractions, and the window key of the card
 */
function STEP([FRACTIONS, cardKey]) {
            const card = window[cardKey];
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
}
writeFileSync(outFile, JSON.stringify(result));
const ran = Object.values(result.presets).filter(p => p.steps).length;
console.log(`${version}: ${ran} of ${Object.keys(result.presets).length} cases recorded to ${outFile} (${names.length} presets, plus grid and MSD cases)`);
for (const [n, p] of Object.entries(result.presets)) if (p.note) console.log(`  ${n}: ${p.note}`);
await browser.close();
server.kill();
