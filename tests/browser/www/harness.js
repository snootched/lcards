/**
 * Browser test harness: mounts one LCARdS card from tests/browser/fixtures/<case>.yaml
 * against a fake hass, using the built bundle served at /lcards/lcards.js. The card
 * environment (HA stubs, sample hass, HA-style state updates, mounting) is shared
 * with the docs site: tests/helpers/card-env.js.
 *
 * URL: /harness.html?case=<fixture>[&freeze=1][&width=480][&height=300][&now=<ms>][&seed=<n>][&log=<level>][&connectFirst=1]
 *      [&historyDelay=<entity_id>:<ms>]  (answer that entity's history late)
 *      [&base=/base-test/lcards/]  (load the bundle from another folder, like the versioned
 *                                   docs site; built-in assets must follow it: bundle-base.spec.js)
 *
 * Exposes for Playwright:
 *   window.__ready      true once the card rendered and fonts loaded (or 'error')
 *   window.__errors     console.error / uncaught error messages
 *   window.__card       the mounted card element
 *   window.__hass       the current hass snapshot (hass.serviceCalls records service calls)
 *   window.__events     hass-more-info / show-dialog / location-changed events seen
 *   window.__setState(id, state | {state, attributes})  push a new state to the card
 *   window.__reconfigure(config)  setConfig on the live card with a frozen config
 *   window.__setRegistries({ entities, devices, areas })  replace Home Assistant registries (labels)
 *   window.__mountExtra(config)   mount a second card next to the first (same hass); resolves to it
 *   window.__weather    with ?weather=1: the sample weather layer service the cards use (tests/helpers/sample-weather.js)
 */
import yaml from '/vendor/js-yaml/dist/js-yaml.mjs';
import { defineHaStubs, createDemoEnv, deepFreeze } from '/helpers/card-env.js';
import { SAMPLE_ENTITIES, samplePoints, sampleStatistics, sampleStates } from '/demo-data.js';

const params = new URLSearchParams(location.search);
const caseName = params.get('case');
window.__ready = false;
window.__errors = [];
window.__events = [];

const origError = console.error.bind(console);
console.error = (...args) => {
    window.__errors.push(args.map(a => (a instanceof Error ? a.message : typeof a === 'string' ? a : JSON.stringify(a))).join(' '));
    origError(...args);
};
window.addEventListener('error', (e) => window.__errors.push(`uncaught: ${e.message}`));
window.addEventListener('unhandledrejection', (e) => window.__errors.push(`unhandled: ${e.reason?.message ?? e.reason}`));

if (params.get('freeze')) document.documentElement.classList.add('freeze');
const mountEl = document.getElementById('mount');
if (params.get('width')) mountEl.style.width = `${params.get('width')}px`;
// A definite height, like an HA sections grid cell (cards that size to 100% need it).
if (params.get('height')) mountEl.style.height = `${params.get('height')}px`;
// ?vars=<json> themes the mount before the card mounts, the way Home Assistant themes a
// view or section (inline variables, recorded in __themes), e.g. {"--lcars-ui-tertiary":"#cc6666"}.
if (params.get('vars')) {
    const vars = JSON.parse(params.get('vars'));
    for (const [name, value] of Object.entries(vars)) mountEl.style.setProperty(name, value);
    /** @type {any} */ (mountEl).__themes = { cacheKey: 'Harness Theme', keys: Object.fromEntries(Object.keys(vars).map(n => [n, ''])) };
}

defineHaStubs();

// ?now=<ms> pins the sample data (values follow a daily curve) for visual baselines.
const env = createDemoEnv({
    sample: { SAMPLE_ENTITIES, samplePoints, sampleStatistics, sampleStates },
    now: Number(params.get('now')) || Date.now(),
    historyDelay: Object.fromEntries(params.getAll('historyDelay').map(v => { const [id, ms] = v.split(':'); return [id, Number(ms)]; })),
    // ?trapEnumeration=1: window.__statesEnumerations records every enumeration of hass.states (K4)
    trapEnumeration: !!params.get('trapEnumeration'),
    // Jinja2: only {{ states('id') }} here (the docs use tests/helpers/ha-jinja.js)
    renderTemplate: (template, _variables, states) =>
        template.replace(/\{\{\s*states\('([^']+)'\)\s*\}\}/g, (_m, id) => states[id]?.state ?? 'unknown'),
});
Object.defineProperty(window, '__hass', { get: () => env.hass, configurable: true });

for (const type of ['hass-more-info', 'show-dialog', 'location-changed', 'hass-action']) {
    window.addEventListener(type, (e) => window.__events.push({ type, detail: e.detail }));
    document.addEventListener(type, (e) => window.__events.push({ type, detail: e.detail }));
}

window.__setState = (entityId, value) => { env.setState(entityId, value); };
/**
 * A 2D context holding what a card canvas shows, for reading pixels: three.js
 * frames reach the screen on `bitmaprenderer` canvases (no 2D context), and a
 * background shows a lone scene on its direct layer beside the hidden 2D canvas
 * (Canvas2DRenderer._drawDirect, K4). The layer's CSS opacity is applied.
 * @param {HTMLCanvasElement} canvas
 * @returns {CanvasRenderingContext2D}
 */
window.__canvas2d = (canvas) => {
    let src = canvas;
    const next = /** @type {HTMLCanvasElement | null} */ (canvas.nextElementSibling);
    if (canvas.style.display === 'none' && next?.dataset?.lcardsDirect !== undefined) src = next;
    const own = src === canvas && src.getContext('2d');
    if (own) return own;
    const copy = document.createElement('canvas');
    copy.width = src.width;
    copy.height = src.height;
    const ctx = /** @type {CanvasRenderingContext2D} */ (copy.getContext('2d', { willReadFrequently: true }));
    if (src !== canvas) ctx.globalAlpha = Number(src.style.opacity || 1);
    ctx.drawImage(src, 0, 0);
    return ctx;
};
window.__setRegistries = (next) => { env.setRegistries(next); };

/** Give the live card a new config, deep-frozen like HA does (editor changes, refreshes). */
window.__mountExtra = async (config) => {
    const extra = document.createElement('div');
    mountEl.after(extra);
    return env.mount(extra, deepFreeze(structuredClone(config)));
};

window.__reconfigure = (config) => {
    window.__card.setConfig(deepFreeze(structuredClone(config)));
};

async function mount() {
    // Like HA: /lcards/lcards.js?v=<version>&log=<level> (?log=<level> via the harness).
    const scriptQuery = new URLSearchParams({ v: 'test' });
    if (params.get('log')) scriptQuery.set('log', params.get('log'));
    // ?base=<folder>: the same bundle served from another folder (serve.mjs mounts /base-test/lcards/)
    const base = params.get('base') ?? '/lcards/';
    if (!/^\/[\w\-/]*\/$/.test(base)) throw new Error(`bad base ${base}`);
    await import(`${base}lcards.js?${scriptQuery}`);
    await customElements.whenDefined('lcards-button');
    // ?weather=1: catalogue layers come from a sample service with pictures drawn here (no integration, no provider).
    // The core makes its own service while it starts, so this one is pinned over it.
    if (params.get('weather')) {
        const { sampleWeatherService } = await import('/helpers/sample-weather.js');
        window.__weather = sampleWeatherService({ now: () => Number(params.get('now')) || Date.now(), fetchDelay: Number(params.get('fetchDelay')) || 300 });
        Object.defineProperty(window.lcards.core, 'weatherLayerService', { configurable: true, get: () => window.__weather, set: () => {} });
    }
    if (!caseName) { window.__ready = true; return; }

    const res = await fetch(`/fixtures/${caseName}.yaml`);
    if (!res.ok) throw new Error(`fixture ${caseName} not found`);
    const config = yaml.load(await res.text());

    // ?seed=<n>: seeded Math.random from here on, so generated values (decorative
    // grids) depend only on the card, not on how much randomness core startup used.
    if (params.get('seed')) {
        let seed = Number(params.get('seed')) >>> 0;
        Math.random = () => {
            seed = (seed + 0x6d2b79f5) >>> 0;
            let t = seed;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    // ?connectFirst=1: attach and give hass before setConfig, the order HA uses when
    // it reconfigures a live card (core services are then ready during setConfig).
    const card = await env.mount(mountEl, config, { connectFirst: !!params.get('connectFirst') });
    window.__card = card;
    if (card.__setConfigError) window.__setConfigError = card.__setConfigError;
    window.__ready = true;
}

mount().catch((error) => {
    window.__errors.push(`harness: ${error.message}`);
    window.__ready = 'error';
});
