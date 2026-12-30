/**
 * Bundle structure: loader stub, single main chunk, lazy editors and size budget.
 * Runs against the built bundle (npm run build first).
 */
import { test, expect } from '@playwright/test';
import { readdirSync, statSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { mountCase, expectNoErrors } from './support.js';
import { bundledPackagesFromMaps, rowPackages } from '../../scripts/lib/third-party.js';

const DIST = new URL('../../custom_components/lcards/', import.meta.url);

/** The nine cards and their (lazily loaded) editor tags. */
const CARDS = [
    'button', 'elbow', 'slider', 'chart', 'data-grid', 'alert-overlay', 'select-menu', 'layout-card',
].map(c => [`lcards-${c}`, `lcards-${c}-editor`]).concat([['lcards-msd-card', 'lcards-msd-editor'], ['lcards-astrometrics-card', 'lcards-astrometrics-editor']]);

test('the loader stub is loaded once with its query, and the main chunk once', async ({ page }) => {
    const requests = [];
    page.on('request', r => { if (r.url().includes('/lcards/')) requests.push(new URL(r.url())); });
    await mountCase(page, 'button-lozenge');
    const stubLoads = requests.filter(u => u.pathname === '/lcards/lcards.js');
    expect(stubLoads.map(u => u.search)).toEqual(['?v=test']);
    expect(requests.filter(u => /\/lcards\/chunks\/lcards-main-[^/]+\.js$/.test(u.pathname))).toHaveLength(1);
});

test('loading an editor chunk reuses the same core (no second copy of the bundle)', async ({ page }) => {
    const requests = [];
    page.on('request', r => { if (r.url().includes('/lcards/lcards.js')) requests.push(r.url()); });
    await mountCase(page, 'button-lozenge');
    const same = await page.evaluate(async () => {
        const core = window.lcards.core;
        await customElements.get('lcards-button').getConfigElement();
        return window.lcards.core === core;
    });
    expect(same).toBe(true);
    // Regression guard: a chunk importing shared code from the entry would re-request
    // lcards.js without its query string and run a second bundle.
    expect(requests).toHaveLength(1);
});

test('?log= on the loader URL sets the global log level', async ({ page }) => {
    await mountCase(page, 'button-lozenge', { log: 'warn' });
    expect(await page.evaluate(() => window.lcards.getGlobalLogLevel())).toBe('warn');
});

test('rendering cards loads no editor code', async ({ page }) => {
    const editorChunks = [];
    page.on('request', r => { if (/\/chunks\/[^/]*editor[^/]*\.js$/.test(r.url())) editorChunks.push(r.url()); });
    for (const name of ['button-lozenge', 'slider-pills', 'elbow-header-left', 'data-grid-data', 'msd-channel', 'astro-actions']) {
        await mountCase(page, name);
    }
    await mountCase(page, 'chart-area', { height: '300' });
    expect(editorChunks).toEqual([]);
});

for (const [cardTag, editorTag] of CARDS) {
    test(`${cardTag}: getConfigElement() loads and defines its editor`, async ({ page }) => {
        await mountCase(page, 'button-lozenge');
        const result = await page.evaluate(async ({ cardTag, editorTag }) => {
            const before = !!customElements.get(editorTag);
            const el = await customElements.get(cardTag).getConfigElement();
            return { before, tag: el.localName, defined: !!customElements.get(editorTag), upgraded: el instanceof customElements.get(editorTag) };
        }, { cardTag, editorTag });
        expect(result).toEqual({ before: false, tag: editorTag, defined: true, upgraded: true });
        await expectNoErrors(page);
    });
}

test('size budget: tiny loader, main chunk under its ceiling', () => {
    const chunks = readdirSync(new URL('chunks/', DIST));
    const main = chunks.find(f => /^lcards-main-.*\.js$/.test(f));
    expect(main, 'chunks/lcards-main-*.js').toBeTruthy();
    const size = (rel) => statSync(new URL(rel, DIST)).size;
    expect(size('lcards.js')).toBeLessThanOrEqual(2 * 1024);
    // Measured 2026-10-10 after the split: 1.94 MB raw / 418 KB br. Ceilings leave
    // ~10% headroom; a change that pulls editors back into the main chunk fails here.
    // 2,150,000 until 2026-10-25: E3b's astrometrics card side (fly-to registry, camera
    // buttons, editor pick mode) took it to 2.155 MB; the editor and runtime stay lazy.
    // 2,200,000 until 2026-11-01: UX1's card side (the D-pad, the LCARS time slider, the
    // model size button and set-model-scale) took it to 2.224 MB; the runtime stays lazy.
    // 2,300,000 until 2026-11-16: the layout card's Visibility fallback outside Home
    // Assistant (src/utils/visibility-conditions.js, for the docs and the harness) and the
    // section strategy registration took it to 2.301 MB; the generators stay lazy.
    // 2,350,000 until 2026-12-03: the one font loader (2026.12.0 F0: font stacks, stylesheet
    // URLs and the wait for the font packs moved into AssetManager) took it to 2.3503 MB.
    // 2,400,000 until 2026-12-17: history-load (rule template owners, the backwards
    // history preload, statistics running totals, the latest-value chart lookback and the
    // template stats) took it to 2.403 MB; the editor side (token suggestion) stays lazy.
    // 2,450,000 until 2026-12-22: the keypad card (keys, entry, submit; on the select menu) took it to 2.462 MB.
    // 2,500,000 until 2026-12-24: console state (the service, console keys in followed values on
    // every card and the astrometrics card, set-state, the slider's key target) took it to 2.5016 MB.
    // 2,550,000 until 2026-12-26: the console after a restart (ConsoleStateService subscribes again itself, sends
    // a failed save again and saves on page exit) and a live setting let go on a config change took it to 2.5516 MB.
    // 2,600,000 until 2026-12-29: the layout card's scroll with its edge marks, bands with a border and the weather
    // alert feeds in the weather layer service took it to 2.614 MB.
    // 2,650,000 until 2026-12-30: a timeline's day names with the day's forecast (their sky icons, the follow of a
    // place) and the list of late weather layers took it to 2.660 MB.
    // 2,700,000 until 2026-12-30: the sky card (its card, schema and day model; the editor is lazy) took it to 2.725 MB.
    expect(size(`chunks/${main}`)).toBeLessThanOrEqual(2_800_000);
    // 460,000 until 2026-10-23: the main chunk had crept to ~460 KB br; C2's
    // background tier (scene effect classes, two presets, schemas) took it over.
    // 480,000 until 2026-10-30: R4a/R4b's card side (the date slider, set-clock, settings that
    // follow entities and the camera tour; their maths is in the lazy runtime chunk) took it to 481 KB br.
    // 490,000 until 2026-11-07: the D2 batch 1 card fixes (elbow per-segment entities and
    // actions, select menu grid sizing and rules, the restored pulse texture) took it to 491.1 KB br.
    // 500,000 until 2026-11-13: E2's action confirmation (dialog, Home Assistant's question) and
    // E1.2's rangeBar timeline (Home Assistant's state colours, state runs, schema) took it to 503.4 KB br.
    // 510,000 until 2026-11-16: the layout card's Visibility fallback outside Home Assistant
    // and the section strategy registration took it to 510.4 KB br.
    // 520,000 until 2026-11-29: the K4 kiosk fixes (WebGL restore, keyed entity scan,
    // backgrounds that degrade instead of stopping) took it to 520.3 KB br.
    // 530,000 until 2026-12-13: the chart's card side for variants, line extras and split
    // (schemas, the chart registry, the Split chip, the split-chart action) took it to
    // 530.5 KB br; the builders stay lazy.
    // 540,000 until 2026-12-18: target exclude (resolveTarget), the chart placeholder by
    // type and the sankey look keys in the chart schema took it to 540.3 KB br.
    // 550,000 until 2026-12-22: the keypad card took it to 552.0 KB br.
    // 560,000 until 2026-12-24: console state (ConsoleStateService, console keys in followed
    // values, the set-state action and their schema keys) took it to 560.3 KB br.
    // 570,000 until 2026-12-25: the weather console's local panel (entity_key, the console token,
    // set-state values, the card's forecast key and the chart's forecast source with their schema
    // keys) took it to 570.1 KB br; the forecast service itself is a lazy chunk (ForecastLoader).
    // 580,000 until 2026-12-27: the weather console's round 2 card side (a setting on a list of conditions,
    // the slider's clock ruler, lanes and badge, a chart's window on a key and its forecast as a timeline, with
    // their schema keys) took it to 581.3 KB br.
    // 590,000 until 2026-12-29: a chart's bands of a place (its nights, its normals), value_bands, blocks and
    // arrows (their schema keys and the card's side; the drawing is lazy) took it to 590.7 KB br.
    // 600,000 until 2026-12-30: the forecast card (its card, schema and day model; the editor is lazy) and the weather
    // console's days took it to 604.0 KB br.
    // 615,000 until 2026-12-30: the sky card took it to 614.8 KB br.
    expect(size(`chunks/${main}.br`)).toBeLessThanOrEqual(630_000);
});

test('size budget: three.js and the anime.js three adapter stay out of the main chunk', () => {
    const chunks = readdirSync(new URL('chunks/', DIST));
    const main = chunks.find(f => /^lcards-main-.*\.js$/.test(f));
    const mainSource = readFileSync(new URL(`chunks/${main}`, DIST), 'utf8');
    expect(mainSource.includes('isAnimejsInstanceProxy'), 'three adapter in the main chunk').toBe(false);
    expect(/WebGLRenderer|WEBGL_multisampled_render_to_texture/.test(mainSource), 'three.js in the main chunk').toBe(false);
    // Measured 2026-10-23 (three 0.186.1): three 552 KB raw / 114 KB br, adapter 14 / 4 KB br,
    // runtime + scenes ~6 KB raw. Ceiling ~10% over the whole tier.
    // Rollup names the three.js chunk after whichever module it merged first
    // (three.module, or the adapter's instance module), so find it by content.
    // (No manualChunks: it would pull anime.js core in too, and main would import it.)
    const js = chunks.filter(f => f.endsWith('.js'));
    const three = js.find(f => readFileSync(new URL(`chunks/${f}`, DIST), 'utf8').includes('WEBGL_multisampled_render_to_texture'));
    expect(three, 'a lazy chunk holds three.js').toBeTruthy();
    expect(mainSource.includes(`"./${three}"`) && !mainSource.includes(`import("./${three}")`), 'main imports the three.js chunk statically').toBe(false);
    const tier = [three, ...js.filter(f => /^(three-runtime|warp-starfield|grid|holo-sphere|field-scene|contour-field|plasma|fluid|nebula|noise-glsl|scene-helpers)-[\w-]{8}\.js$/.test(f))];
    const total = (ext) => tier.reduce((sum, f) => sum + statSync(new URL(`chunks/${f}${ext}`, DIST)).size, 0);
    // 640 to 700 KB raw, 136 to 155 KB br (2026-10-27, E4 models): three.js is one module, so
    // the classes only the lazy glTF loader uses (its materials, interpolants, AnimationMixer,
    // EdgesGeometry) join the shared three chunk: measured 671 KB / 149 KB br. The Line2 family
    // moved out to the astrometrics runtime chunk at the same time.
    expect(total('')).toBeLessThanOrEqual(700_000);
    // 135 to 136 KB br (2026-10-25, E3a): the same raw bytes compress ~150 B larger when the
    // main chunk's export names shift (the three chunk imports a few short names from it).
    expect(total('.br')).toBeLessThanOrEqual(155_000);
});

test('size budget: the astrometrics runtime and schema are lazy chunks of their own', () => {
    const chunks = readdirSync(new URL('chunks/', DIST));
    const main = chunks.find(f => /^lcards-main-.*\.js$/.test(f));
    const mainSource = readFileSync(new URL(`chunks/${main}`, DIST), 'utf8');
    expect(mainSource.includes('[Astrometrics] scene unavailable'), 'astrometrics runtime in the main chunk').toBe(false);
    expect(mainSource.includes('A see-through box of grid cells'), 'astrometrics schema in the main chunk').toBe(false);
    const js = chunks.filter(f => f.endsWith('.js'));
    const runtime = js.find(f => readFileSync(new URL(`chunks/${f}`, DIST), 'utf8').includes('[Astrometrics] scene unavailable'));
    expect(runtime, 'a lazy chunk holds the astrometrics runtime').toBeTruthy();
    expect(js.some(f => /^astrometrics-schema-[\w-]{8}\.js$/.test(f)), 'the schema chunk').toBe(true);
    // Measured 2026-10-25: runtime 76 KB raw / 25 KB br (three.js and the Line2 family are in the three chunk).
    // E3a (labels on the text system) and E3b (zoom to cursor, keys, picking) took it to
    // 95 KB raw / 30.6 KB br the same day; ceilings ~10% over that.
    // E4 (2026-10-27): 114 KB raw / 36.7 KB br: cards on points, the depth pass, and the Line2
    // family (~15 KB raw) moving here from the three chunk once the model chunk imported three too.
    // E7 Part 2 (2026-10-27): 125 KB raw / 40.8 KB br: Studio edit mode (select any object, point drag,
    // selection box, placement for new points); its maths is a lazy chunk of its own (edit-tools, 3 KB),
    // loaded with the first edit mode. Ceilings ~10% over that.
    // E10 Part 1 (2026-10-29): 143 KB raw / 46.2 KB br after E8 and E9 (objects, distance fades,
    // markers) and E10's true scale (depth slices, log fly-to, ring refinement). Ceilings ~10% over.
    // N1 (2026-10-29): 158 KB raw / 51 KB br after E10 Parts 2 and 3 (star systems, scoped
    // editing), M3 (facing) and N1 (follow, wheel input). Ceilings ~10% over.
    // R4a (2026-10-30): 172 KB raw / 56.3 KB br with the ephemeris (planets, moons, rotation) and
    // the scene clock. Ceilings ~10% over.
    // R4d (2026-10-30): 191 KB raw / 62 KB br after R4b (settings from entities, the tour), R4c (the
    // galaxy object, prisms), R4d (exact far lines, hide_in_systems, face: <point>) and looks
    // (diagram / realistic / mixed, object parts, an original model's hologram twin). Ceilings ~10% over.
    // W8 round 2 (2026-12-27): 214 KB raw after the weather console's camera work (a point that stands where
    // another stands, a view over a point, the flight to a moved target, pointers at the frame's edge, an
    // alert's own point, the areas list). The ceiling was 210,000 until then.
    // 2026-12-29: 225.6 KB raw with labels that move apart (`overlap: spread`). The ceiling was 225,000 until then.
    const size = (f) => statSync(new URL(`chunks/${f}`, DIST)).size;
    expect(size(/** @type {string} */ (runtime))).toBeLessThanOrEqual(240_000);
    // (69.0 KB br on 2026-12-27, with the same work; 68,000 until then)
    // (73.05 KB br on 2026-12-30, with the pointers' darts and the alerts of one feed or place; 73,000 until then)
    expect(size(`${runtime}.br`)).toBeLessThanOrEqual(75_000);
    // the edit maths stays out of the runtime chunk
    expect(js.some(f => /^edit-tools-[\w-]{8}\.js$/.test(f)), 'the edit-tools chunk').toBe(true);
    // sphere layers (the layer material and its pictures) are a chunk of their own, loaded when a sphere
    // has layers: the runtime chunk has no room for them (weather console phase 2, 2026-12-24: 8.7 KB raw)
    const layers = js.find(f => /^layers-[\w-]{8}\.js$/.test(f));
    expect(layers, 'the layers chunk').toBeTruthy();
    const marker = 'uBaseMode';
    expect(readFileSync(new URL(`chunks/${layers}`, DIST), 'utf8').includes(marker), 'the layer material in the layers chunk').toBe(true);
    expect(readFileSync(new URL(`chunks/${runtime}`, DIST), 'utf8').includes(marker), 'the layer material in the runtime chunk').toBe(false);
    expect(mainSource.includes(marker), 'the layer material in the main chunk').toBe(false);
    // 2026-12-24, phase 3: catalogue layers (frame choice, loading, crossfade, source tags) took it to 16.4 KB raw
    // phase 4, the same day: the planet look (day and night shading, the night map, the atmosphere shell) took it to 20.8 KB
    expect(size(/** @type {string} */ (layers))).toBeLessThanOrEqual(26_000);
    // E6: the scene effects (nebula and their noise shaders) are a chunk of their own, loaded only
    // when a config uses them; 6 KB raw when it began (2026-10-25)
    const effects = js.find(f => readFileSync(new URL(`chunks/${f}`, DIST), 'utf8').includes('pull the gradient inside'));
    expect(effects, 'a lazy chunk holds the scene effects').toBeTruthy();
    expect(effects).not.toBe(runtime);
    expect(mainSource.includes('pull the gradient inside'), 'scene effects in the main chunk').toBe(false);
    // E4: the glTF loader and meshopt decoder are a chunk of their own, loaded only for a model
    // (82 KB raw when it began, 2026-10-27)
    const models = js.find(f => readFileSync(new URL(`chunks/${f}`, DIST), 'utf8').includes('Draco-compressed files are not supported'));
    expect(models, 'a lazy chunk holds the model loader').toBeTruthy();
    expect(models).not.toBe(runtime);
    expect(mainSource.includes('Draco-compressed files are not supported'), 'model loader in the main chunk').toBe(false);
    expect(size(/** @type {string} */ (models))).toBeLessThanOrEqual(95_000);
});

// D3e: every package in the built bundle has an About page row (scripts/data/third-party.json,
// packages or family), and THIRD_PARTY_NOTICES.txt carries its licence. Hard checks here: CI runs
// npm test before the build, where tests/docs/third-party.test.js skips its bundle checks.
test('third-party: every bundled package has an About row and a notice', () => {
    const bundled = bundledPackagesFromMaps(fileURLToPath(DIST).replace(/\/$/, ''));
    expect(bundled.size, 'packages found in the sourcemaps').toBeGreaterThan(0);
    const owned = rowPackages('runtime');
    const orphans = [...bundled.keys()].filter(name => !owned.has(name));
    expect(orphans, 'bundled packages with no row in scripts/data/third-party.json').toEqual([]);
    const notices = readFileSync(new URL('THIRD_PARTY_NOTICES.txt', DIST), 'utf8');
    const missing = [...bundled.keys()].filter(name => !new RegExp(`^${name.replace(/[/.]/g, '\\$&')} \\d`, 'm').test(notices));
    expect(missing, 'bundled packages without a notice in THIRD_PARTY_NOTICES.txt').toEqual([]);
    expect(notices).toContain('--- echarts/NOTICE ---');
    expect(notices).not.toMatch(/apexcharts/i);
});

test('rules: editing an existing rule applies without a page refresh (D3b R3)', async ({ page }) => {
    await mountCase(page, 'button-rule');
    // The user's config as mounted (before any rule matches): card.config later
    // carries the rule's patch, and Home Assistant never hands that back to setConfig
    await page.evaluate(() => {
        const config = JSON.parse(JSON.stringify(window.__card.config));
        /** @type {any} */ (window).__userConfig = config;
        config.rules[0].apply.overlays.rule_button.style.card.color.background = '#00aa00';
        window.__reconfigure(JSON.parse(JSON.stringify(config)));
    });
    await page.evaluate(() => window.__setState('switch.demo_switch', 'on'));
    // setConfig replaces the card's rule in the shared engine (it used to keep the old one)
    await expect.poll(() => page.locator('lcards-button path.button-bg').evaluate(el => getComputedStyle(el).fill))
        .toBe('rgb(0, 170, 0)');
    // A rule taken out of the config stops applying
    await page.evaluate(() => {
        const config = JSON.parse(JSON.stringify(/** @type {any} */ (window).__userConfig));
        config.rules = [];
        window.__reconfigure(config);
    });
    await expect.poll(() => page.locator('lcards-button path.button-bg').evaluate(el => getComputedStyle(el).fill))
        .not.toBe('rgb(0, 170, 0)');
    expect(await page.evaluate(() => window.lcards.core.rulesManager.rules.length)).toBe(0);
});

test('rules: a rule patch comes off after the card disconnects and reconnects (D3c RC1)', async ({ page }) => {
    await mountCase(page, 'button-rule');
    const fill = () => page.locator('lcards-button path.button-bg').evaluate(el => getComputedStyle(el).fill);
    await page.evaluate(() => window.__setState('switch.demo_switch', 'on'));
    await expect.poll(fill).toBe('rgb(204, 0, 0)');
    // Home Assistant moves cards (edit mode, view change) by disconnecting and reconnecting them
    await page.evaluate(() => {
        const card = window.__card;
        const parent = card.parentNode;
        parent.removeChild(card);
        parent.appendChild(card);
    });
    await expect.poll(fill).toBe('rgb(204, 0, 0)');
    await page.evaluate(() => window.__setState('switch.demo_switch', 'off'));
    // It used to stay red: the patched config was taken as the base on reconnect
    await expect.poll(fill).toBe('rgb(51, 51, 102)');
});

test('an editor chunk that is gone (LCARdS updated under an open page) asks for a refresh', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    // the update deleted the old hashed chunk: the server answers 404
    await page.route(/\/lcards\/chunks\/lcards-elbow-editor-[^/]+\.js$/, route => route.fulfill({ status: 404, body: '' }));
    const result = await page.evaluate(async () => {
        const toasts = [];
        window.addEventListener('hass-notification', (e) => toasts.push(/** @type {any} */ (e).detail));
        const error = await /** @type {any} */ (customElements.get('lcards-elbow')).getConfigElement().then(() => null, (e) => e.message);
        // a second failure shows no second toast
        await /** @type {any} */ (customElements.get('lcards-elbow')).getConfigElement().catch(() => {});
        return { error, toasts: toasts.map(t => ({ id: t.id, message: t.message, action: t.action?.text, duration: t.duration })) };
    });
    expect(result.error).toBe('LCARdS was updated. Refresh the page to load the new version.');
    expect(result.toasts).toEqual([{ id: 'lcards-updated', message: 'LCARdS was updated. Refresh to load the new version.', action: 'Refresh', duration: -1 }]);
});

test('a backend running a newer LCARdS asks for a refresh', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    const toasts = await page.evaluate(() => {
        const seen = [];
        window.addEventListener('hass-notification', (e) => seen.push(/** @type {any} */ (e).detail.message));
        const service = /** @type {any} */ (window).lcards.core.integrationService;
        service._applyInfo({ available: true, version: /** @type {any} */ (window).lcards.version, capabilities: [] });
        service._applyInfo({ available: true, version: '2099.1.0', capabilities: [] });
        return seen;
    });
    expect(toasts).toEqual(['LCARdS was updated to 2099.1.0. Refresh to load it.']);
});

test('the chart and WebGL loaders ask for a refresh when their chunk is gone', async ({ page }) => {
    await page.addInitScript(() => {
        /** @type {any} */ (window).__toasts = [];
        window.addEventListener('hass-notification', (e) => /** @type {any} */ (window).__toasts.push(/** @type {any} */ (e).detail.id));
    });
    await page.route(/\/lcards\/chunks\/(echarts-base|three-runtime)-[^/]+\.js$/, route => route.fulfill({ status: 404, body: '' }));
    await mountCase(page, 'chart-line', { height: '300' });
    await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).__toasts)).toEqual(['lcards-updated']);
    // the WebGL runtime (backgrounds, Borg, astrometrics share it) rethrows the clear error
    const error = await page.evaluate(() => /** @type {any} */ (window).lcards.debug.webgl.stats().then(() => null, (e) => e.message));
    expect(error).toBe('LCARdS was updated. Refresh the page to load the new version.');
});
