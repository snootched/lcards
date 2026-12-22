#!/usr/bin/env node
/**
 * showcase-tour.mjs - the showcase tour: a board of acts on the dev Home Assistant, and
 * one continuous take through them (reports/showcase-2026-12/plan.md).
 *
 *   node scripts/showcase-tour.mjs --push                  # build and save the board
 *   node scripts/showcase-tour.mjs --shots [--only=a,b]    # push, then a still of each act (tmp/showcase/shots/)
 *   node scripts/showcase-tour.mjs --record [--only=a,b]   # push, then record the acts in order
 *        [--headed] [--out=<dir>] [--name=<file name>]
 *
 * The acts are in doc/gallery/showcase/tour.yaml: each names a view (a gallery dashboard's
 * first view, a demo view, or a view file of its own), its theme, a caption and the steps
 * of scripts/lib/shot-video.mjs that play it (`motion:` adds a gallery motion file's steps first). The board is the `lcards-showcase`
 * dashboard (in the sidebar), so it can be walked by hand as well.
 *
 * The take: 1920x1080, real time, one screencast from the first act to the last, each act
 * reached by Home Assistant's own navigation (its entrance plays), H.264 MP4 in
 * tmp/showcase/ (not committed). Helpers go back to their sample values, faked states to
 * their real ones, alert modes are cleared and the font scale is put back afterwards.
 *
 * Needs the dev HA with a token (.ha-token), a current `npm run build`, the showcase rooms
 * (scripts/showcase-rooms.mjs) and the HA-LCARS themes the acts name.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import yaml from 'js-yaml';
import { HAClient, readToken, ensureHelpers, TEST_HELPERS, GALLERY_HELPERS, GALLERY_STATES } from '../tests/ha/ha-client.mjs';
import { validateTexts } from './lcards-validate.mjs';
import { execFileSync } from 'node:child_process';
import { runSteps, restoreStates, recordScreencast, encodeFrames, VIDEO_COLOUR } from './lib/shot-video.mjs';
import { launchChromium, newHAContext, openDashboardView, collectLcardsErrors } from './lib/ha-browser.mjs';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const args = process.argv.slice(2);
const opt = (name, fallback) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback;
const TOUR = yaml.load(readFileSync(join(ROOT, 'doc/gallery/showcase/tour.yaml'), 'utf8'));
const DASHBOARD = TOUR.dashboard ?? 'lcards-showcase';
const [W, H] = String(TOUR.size ?? '1920x1080').split('x').map(Number);
const only = opt('only', null)?.split(',');

const ROLES = ['theme:colors.ui.primary', 'theme:colors.ui.secondary', 'theme:colors.ui.tertiary', 'theme:colors.ui.quaternary'];
/** A plain LCARS block (a panel with a code), for the frame. */
const panel = (place, color, code, position = 'bottom-right') => ({
    type: 'custom:lcards-button', preset: 'panel-light', min_height: 0, interactive: false,
    text: { label: { content: code, position, font_size: 14 } },
    style: { card: { color: { background: { default: color } } } },
    view_layout: place,
});

/**
 * A framed act (`cards:` with `at: [column, row, width, height]` on a 12-column grid of
 * `rows:` rows): a header sweep with the act's title, a side column of numbered panels, a
 * footer bar, and the cards placed in the grid; the screen powers up when it opens.
 */
function framedView(act) {
    const rows = act.rows ?? 4;
    const n = String(TOUR.acts.indexOf(act) + 1).padStart(2, '0');
    const cards = [
        { type: 'custom:lcards-elbow', elbow: { type: 'header-left', segment: { bar_width: 168, bar_height: 40, color: 'theme:colors.ui.primary' } },
            text: { code: { content: `${n}-${act.code ?? '1701'}`, zone: 'vertical_bar', position: 'bottom-right', font_size: 14, color: 'var(--lcars-text-dark, var(--lcards-gray-darkest))' } },
            view_layout: { 'grid-column': '1 / 3', 'grid-row': '1 / 3' } },
        panel({ 'grid-column': '3 / 9', 'grid-row': '1' }, 'theme:colors.ui.secondary', (act.subtitle ?? '').toUpperCase()),
        panel({ 'grid-column': '9 / 12', 'grid-row': '1' }, 'theme:colors.ui.quaternary', ''),
        panel({ 'grid-column': '12 / 14', 'grid-row': '1' }, 'theme:colors.ui.tertiary', `LCARDS ${n}`),
        { type: 'custom:lcards-button', preset: 'text-only', min_height: 0, interactive: false,
            text: { label: { content: String(act.heading ?? act.title).toUpperCase(), show: true, position: 'top-right', font_size: 56, color: 'theme:colors.ui.tertiary' } },
            view_layout: { 'grid-column': '3 / 14', 'grid-row': '2' } },
        ...Array.from({ length: rows }, (_, i) => panel({ 'grid-column': '1', 'grid-row': String(i + 3) }, ROLES[(i + 1) % ROLES.length], `${String(i + 2).padStart(2, '0')}-${(4271 + i * 1137) % 9000 + 1000}`)),
        panel({ 'grid-column': '1 / 4', 'grid-row': String(rows + 3) }, 'theme:colors.ui.primary', ''),
        panel({ 'grid-column': '4 / 12', 'grid-row': String(rows + 3) }, 'theme:colors.ui.secondary', ''),
        panel({ 'grid-column': '12 / 14', 'grid-row': String(rows + 3) }, 'theme:colors.ui.quaternary', 'LCARDS 2026.12'),
    ];
    for (const card of act.cards) {
        // a YAML merge (<<: *anchor) clears a key with null: leave it out
        const { at, grid_options: _drop, ...rest } = Object.fromEntries(Object.entries(card).filter(([, v]) => v !== null));
        const [c, r, w = 1, h = 1] = at;
        cards.push({ ...rest, view_layout: { 'grid-column': `${c + 1} / span ${w}`, 'grid-row': `${r + 2} / span ${h}` } });
    }
    return {
        type: 'custom:lcards-layout-view',
        layout: {
            height: 'calc(100dvh - var(--header-height, 56px))', padding: '12px', 'grid-gap': '8px',
            'grid-template-columns': '168px repeat(12, minmax(0, 1fr))',
            'grid-template-rows': `40px 72px repeat(${rows}, minmax(0, 1fr)) 32px`,
            entrance: { preset: 'crt', order: 'outward', step: 60 },
        },
        cards,
    };
}

/** An act's view: framed cards, the first view of a dashboard file, or a view file as it is. */
function loadView(act) {
    if (act.cards) return { ...framedView(act), path: act.path, title: act.title, ...(act.theme && { theme: act.theme }) };
    const doc = yaml.load(readFileSync(join(ROOT, act.view), 'utf8'));
    const view = structuredClone(Array.isArray(doc?.views) ? doc.views[act.view_index ?? 0] : doc);
    view.path = act.path;
    view.title = act.title;
    if (act.theme) view.theme = act.theme;
    if (act.icon) view.icon = act.icon;
    return view;
}

const views = TOUR.acts.map(loadView);
const config = { title: TOUR.title ?? 'LCARdS Showcase', views };

const token = readToken();
if (!token) { console.error('No HA token: set $HA_TOKEN or put a long-lived token in .ha-token'); process.exit(2); }

// the config checker over the whole board (views from the gallery and demo files are checked there too)
const issues = await validateTexts([{ name: 'showcase', text: yaml.dump(config, { lineWidth: -1, noRefs: true }) }]);
for (const i of issues) console.log(`  ${i.severity} ${i.path}${i.tag ? ` [${i.tag}]` : ''} ${i.message}`);
if (issues.some((i) => i.severity === 'error') && !args.includes('--force')) { console.error('config errors, not pushed (--force)'); process.exit(1); }

const client = await HAClient.connect(token);
await ensureHelpers(client, { ...TEST_HELPERS, ...GALLERY_HELPERS });
const dashboards = await client.call({ type: 'lovelace/dashboards/list' });
if (!dashboards.some((d) => d.url_path === DASHBOARD)) {
    await client.call({ type: 'lovelace/dashboards/create', url_path: DASHBOARD, title: config.title, icon: 'mdi:star-four-points', mode: 'storage', require_admin: false, show_in_sidebar: true });
}
await client.call({ type: 'lovelace/config/save', url_path: DASHBOARD, config });
console.log(`pushed ${views.length} acts: /${DASHBOARD}/${views[0].path}`);

/** An act's steps: its motion file's, then its own. */
const stepsOf = (act) => [...(act.motion ? (yaml.load(readFileSync(join(ROOT, act.motion), 'utf8'))?.steps ?? []) : []), ...(act.steps ?? [])];

if (args.includes('--shots')) {
    const out = join(ROOT, 'tmp/showcase/shots');
    mkdirSync(out, { recursive: true });
    const browser = await launchChromium({ headless: true });
    const context = await newHAContext(browser, token, { width: W, height: H, scale: 1 });
    const page = await context.newPage();
    const errors = collectLcardsErrors(page);
    for (const act of TOUR.acts.filter((a) => !only || only.includes(a.path))) {
        await openDashboardView(page, DASHBOARD, act.path, 4000);
        await page.screenshot({ path: join(out, `${act.path}.png`) });
        console.log(`${act.path}: ${join(out, `${act.path}.png`)}`);
    }
    if (errors.length) console.log(`${errors.length} page error(s):\n  ${errors.slice(0, 8).join('\n  ')}`);
    await browser.close();
}

if (args.includes('--record')) {
    const acts = TOUR.acts.filter((a) => !only || only.includes(a.path));
    const out = resolve(opt('out', join(ROOT, 'tmp/showcase')));
    mkdirSync(out, { recursive: true });
    const name = opt('name', only ? `tour-${only.join('-')}` : 'tour');
    const resetStates = async () => {
        for (const [domain, service, data] of GALLERY_STATES) await client.callService(domain, service, data);
        for (const step of TOUR.reset ?? []) await client.callService(...step.service);
    };
    await resetStates();
    // the test helpers' alert automation follows the mode helper (gamma: red alert); off while recording
    const ALERT_AUTOMATION = 'automation.lcards_test_alert';
    const automationWasOn = (await client.call({ type: 'get_states' })).some((x) => x.entity_id === ALERT_AUTOMATION && x.state === 'on');
    if (automationWasOn) await client.callService('automation', 'turn_off', { entity_id: ALERT_AUTOMATION, stop_actions: true });
    const browser = await launchChromium({ headless: !args.includes('--headed') });
    const context = await newHAContext(browser, token, { width: W, height: H, scale: 1 });
    const page = await context.newPage();
    const errors = collectLcardsErrors(page);
    try {
        await openDashboardView(page, DASHBOARD, acts[0].path, 4000);
        await runSteps(page, client, TOUR.before ?? []);
        // the HA-LCARS toolbar text (sensor.lcars_header on the dev instance): the tour's own,
        // faked again every few seconds (its template rewrites it each minute); put back afterwards
        let headerTimer = null;
        if (TOUR.header) {
            const fakeHeader = () => {
                const now = new Date();
                return runSteps(page, client, [{ state: ['sensor.lcars_header', `${TOUR.header} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`] }]).catch(() => {});
            };
            await fakeHeader();
            headerTimer = setInterval(fakeHeader, 1000);
        }
        const marks = { start: 0, list: [] };
        /** @type {Array<[number, number]>} seconds from the start to leave out */
        const cuts = [];
        // the frames as captured: smaller than the page when the tour asks (capture: WxH)
        const [CW, CH] = String(TOUR.capture ?? `${W}x${H}`).split('x').map(Number);
        const frames = await recordScreencast(page, { x: 0, y: 0, width: W, height: H }, async () => {
            marks.start = Date.now();
            for (const [i, act] of acts.entries()) {
                console.log(`act ${act.path}`);
                marks.list.push({ label: act.title, t: Date.now() - marks.start });
                const opened = Date.now() - marks.start;
                if (i > 0) await runSteps(page, client, [{ navigate: `/${DASHBOARD}/${act.path}`, settle: act.settle ?? 1200 }]);
                // a stretch to leave out of the video (an MSD drawing its routes before it shows)
                if (act.hide_ms) cuts.push([opened / 1000, (opened + act.hide_ms) / 1000]);
                if (act.caption) await runSteps(page, client, [{ caption: [act.caption, act.caption_ms ?? 3500, act.subtitle ?? ''] }]);
                await runSteps(page, client, stepsOf(act), marks);
                await page.waitForTimeout(act.tail ?? 800);
            }
        }, CW !== W ? { maxWidth: CW, maxHeight: CH, quality: 88 } : {});
        if (headerTimer) clearInterval(headerTimer);
        // where frames went missing (a gap over 100 ms shows as a stutter), by act
        const t0 = frames[0].t;
        const gaps = [];
        for (let i = 1; i < frames.length; i++) {
            const gap = frames[i].t - frames[i - 1].t;
            if (gap > 0.1) gaps.push({ at: frames[i - 1].t - t0, gap });
        }
        const actAt = (sec) => [...marks.list].reverse().find((m) => m.t / 1000 <= sec)?.label ?? '?';
        const byAct = {};
        for (const g of gaps) (byAct[actAt(g.at)] ??= []).push(`${g.at.toFixed(1)}s +${Math.round(g.gap * 1000)}ms`);
        console.log(`frames: ${frames.length}, ${(frames.length / (frames.at(-1).t - t0)).toFixed(1)} a second; gaps over 100 ms:`);
        for (const [act, list] of Object.entries(byAct)) console.log(`  ${act}: ${list.length} (${list.slice(0, 6).join(', ')}${list.length > 6 ? ', ...' : ''})`);
        // max_gap_ms holds a gap at most that long. Not for a tour with pauses: the browser sends no
        // frame while nothing changes, so a still moment is a gap too and would be cut short
        if (TOUR.max_gap_ms) {
            const cap = TOUR.max_gap_ms / 1000;
            let shift = 0;
            for (let i = 1; i < frames.length; i++) {
                const gap = frames[i].t + shift - frames[i - 1].t;
                if (gap > cap) shift -= gap - cap;
                frames[i].t += shift;
            }
            if (shift) console.log(`held gaps at ${TOUR.max_gap_ms} ms: ${(-shift).toFixed(1)} s shorter`);
        }
        const file = join(out, `${name}.mp4`);
        console.log(`encoding ${frames.length} frames...`);
        await encodeFrames(frames, cuts.length ? file.replace(/\.mp4$/, '.raw.mp4') : file, { x: 0, y: 0, width: CW, height: CH }, { maxWidth: CW });
        if (cuts.length) {
            // the first frame is the take's start (marks.start is a moment later: under a second)
            const keep = cuts.map(([a, b]) => `between(t,${a.toFixed(2)},${b.toFixed(2)})`).join('+');
            execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file.replace(/\.mp4$/, '.raw.mp4'),
                '-vf', `select='not(${keep})',setpts=N/FRAME_RATE/TB`, '-r', '30', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', ...VIDEO_COLOUR, '-movflags', '+faststart', file]);
            console.log(`left out ${cuts.map(([a, b]) => `${a.toFixed(1)}-${b.toFixed(1)} s`).join(', ')}`);
        }
        writeFileSync(join(out, `${name}.marks.json`), JSON.stringify(marks.list, null, 2) + '\n');
        console.log(`${file} (${frames.length} frames, ${Math.round((frames.at(-1).t - frames[0].t))} s)`);
        if (errors.length) console.log(`${errors.length} page error(s):\n  ${errors.slice(0, 8).join('\n  ')}`);
    } finally {
        await context.close().catch(() => {});
        await browser.close().catch(() => {});
        await restoreStates(client).catch((e) => console.error(`could not restore faked states: ${e.message}`));
        await client.callService('lcards', 'clear_alert', {}).catch(() => {});
        await resetStates().catch(() => {});
        if (automationWasOn) await client.callService('automation', 'turn_on', { entity_id: ALERT_AUTOMATION }).catch(() => {});
    }
}
client.close();
