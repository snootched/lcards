/**
 * AssetManager SVG registry keys (D3b A1): a path or URL source is keyed by
 * the whole source, so two files with the same name in different folders do
 * not collide, and a user file named like a built-in never gets the built-in.
 */
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { AssetManager } from '../../src/core/assets/AssetManager.js';
import { installJsdom } from '../helpers/jsdom-env.js';

let am, fetched, realFetch, env;

/** @param {string} id */
const svg = (id) => `<svg xmlns="http://www.w3.org/2000/svg" id="${id}"/>`;

beforeEach(async () => {
    env = installJsdom(); // SVG content is validated with DOMParser
    fetched = [];
    realFetch = globalThis.fetch;
    globalThis.fetch = /** @type {any} */ (async (/** @type {string} */ u) => {
        fetched.push(u);
        return { ok: true, text: async () => svg(u) };
    });
    am = new AssetManager();
    await am.initialize();
});

afterEach(() => { globalThis.fetch = realFetch; env.restore(); });

test('same file name in two folders loads two different SVGs', async () => {
    const a = await am.loadSvg('/local/a/ship.svg');
    const b = await am.loadSvg('/local/b/ship.svg');
    assert.equal(a, svg('/local/a/ship.svg'));
    assert.equal(b, svg('/local/b/ship.svg'));
    assert.deepEqual(fetched, ['/local/a/ship.svg', '/local/b/ship.svg']);
});

test('a user file named like a built-in gets the user file, and the built-in stays', async () => {
    am.register('svg', 'ship', svg('builtin'), { pack: 'builtin_msd' });
    assert.equal(await am.loadSvg('/local/ship.svg'), svg('/local/ship.svg'));
    assert.equal(await am.loadSvg('https://example.com/x/ship.svg'), svg('https://example.com/x/ship.svg'));
    assert.equal(await am.loadSvg('builtin:ship'), svg('builtin'));
});

test('svgKeyForSource: built-ins by name, paths/URLs and media by the whole source', () => {
    assert.equal(am.svgKeyForSource('builtin:ncc-1701-a'), 'ncc-1701-a');
    assert.equal(am.svgKeyForSource('/local/a/ship.svg'), '/local/a/ship.svg');
    assert.equal(am.svgKeyForSource(' /local/a/ship.svg '), '/local/a/ship.svg');
    assert.equal(am.svgKeyForSource('https://x.test/ship.svg'), 'https://x.test/ship.svg');
    assert.equal(am.svgKeyForSource('media-source://media_source/local/s.svg'), 'media-source://media_source/local/s.svg');
    assert.equal(am.svgKeyForSource('ncc-1701-a'), 'ncc-1701-a');
    assert.equal(am.svgKeyForSource(''), null);
    assert.equal(am.svgKeyForSource('none'), null);
});

test('the registry entry for a loaded path is found again by its source (sync readers)', async () => {
    await am.loadSvg('/local/a/ship.svg');
    const key = am.svgKeyForSource('/local/a/ship.svg');
    assert.equal(am.getRegistry('svg').get(key), svg('/local/a/ship.svg'));
    assert.equal(am.getMetadata('svg', key)?.source, 'user');
});

test('getSvgContent (MSD anchors, studio previews) finds a loaded path or URL SVG by its source', async () => {
    const { getSvgContent } = await import('../../src/utils/lcards-anchor-helpers.js');
    const w = /** @type {any} */ (globalThis.window);
    const saved = w.lcards;
    w.lcards = { core: { assetManager: am } };
    try {
        am.register('svg', 'ship', svg('builtin'), { pack: 'builtin_msd' });
        await am.loadSvg('/local/b/ship.svg');
        await am.loadSvg('https://example.com/ship.svg');
        assert.equal(getSvgContent('/local/b/ship.svg'), svg('/local/b/ship.svg'));
        assert.equal(getSvgContent('https://example.com/ship.svg'), svg('https://example.com/ship.svg'));
        assert.equal(getSvgContent('builtin:ship'), svg('builtin'));
        assert.equal(getSvgContent('/local/other/ship.svg') ?? null, null);
    } finally {
        w.lcards = saved;
    }
});

// The one font loader (2026.12.0 F0): window.lcards.loadFont used to be a second
// loader without ?v=, so after an update a browser kept the cached 2026.11.0 font
// CSS that named deleted files and drew the text in the browser's default font.
const fontLinks = () => [...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => ({ id: l.id, href: l.getAttribute('href') }));
const registerFonts = () => {
    am.register('font', 'lcards_swiss_911', null, { url: '/lcards/fonts/lcards_swiss_911.css', byof: true });
    am.register('font', 'lcards_borg', null, { url: '/lcards/fonts/lcards_borg.css', legacyName: 'cb-lcars_borg' });
    am.register('font', 'Antonio', null, { url: '/lcards/fonts/lcards_antonio.css', autoLoad: true });
    am.fontsRegistered();
};

test('loadFont: a font stack links each lcards_ key once, with ?v=, and skips other names', async () => {
    registerFonts();
    await am.loadFont("lcards_swiss_911, 'Georgia', sans-serif");
    await am.loadFont('lcards_swiss_911');
    await am.loadFont('cb-lcars_borg');
    const links = fontLinks();
    assert.equal(links.length, 2);
    assert.equal(links[0].id, 'lcards-font-lcards_swiss_911');
    assert.match(links[0].href, /\/lcards\/fonts\/lcards_swiss_911\.css\?v=/);
    assert.equal(links[1].id, 'lcards-font-lcards_borg');
});

test('loadFont: a registered key without the prefix (Antonio, loaded at startup) links its CSS', async () => {
    registerFonts();
    await am.loadFont('Antonio');
    assert.deepEqual(fontLinks().map((l) => l.id), ['lcards-font-Antonio']);
});

test('loadFont: a stylesheet URL is linked once', async () => {
    registerFonts();
    await am.loadFont('https://fonts.example/css?family=X');
    await am.loadFont('https://fonts.example/css?family=X, lcards_borg');
    assert.deepEqual(fontLinks().map((l) => l.href.split('?')[0]), ['https://fonts.example/css', '/lcards/fonts/lcards_borg.css']);
});

test('loadFont: a key asked for before the packs are in waits for them', async () => {
    const pending = am.loadFont('lcards_swiss_911');
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(fontLinks().length, 0);
    registerFonts();
    await pending;
    assert.equal(fontLinks()[0]?.id, 'lcards-font-lcards_swiss_911');
});

test('loadFont: the old unversioned loader is gone', async () => {
    const { readFile } = await import('node:fs/promises');
    const theme = await readFile(new URL('../../src/utils/lcards-theme.js', import.meta.url), 'utf8');
    assert.doesNotMatch(theme, /export function loadFont/);
    const tribute = await readFile(new URL('../../src/core/astrometrics/tribute.js', import.meta.url), 'utf8');
    assert.doesNotMatch(tribute, /lcards-theme\.js/);
});

// The font manager (step 3): with the integration, the page links lcards-fonts.css and
// the user fonts stylesheet last; that stylesheet declares every bring-your-own key, so
// loadFont adds no BYOF CSS of its own (a second rule would compete with the user's).
const RECORD = {
    record: {
        version: 1, revision: 3, fonts: {
            lcards_swiss_911: { aliases: [], faces: [{ file: 'Swiss911.ttf', weight: 400, style: 'normal' }] },
            lcards_user_okuda: { name: 'Okuda', aliases: ['Okuda'], faces: [{ file: 'Okuda.otf', weight: 400, style: 'normal' }, { file: 'Okuda-Bold.otf', weight: 700, style: 'normal' }], stands_in_for: ['lcards_changeling'] },
        },
    },
    files: { 'Swiss911.ttf': { size: 1, mtime: 1 }, 'Okuda.otf': { size: 1, mtime: 1 }, 'lcards_jeffries.otf': { size: 1, mtime: 1 } },
};
const fakeHass = (result = RECORD) => {
    const calls = [];
    return { calls, callWS: async (msg) => { calls.push(msg.type); return result; } };
};

test('font sheets: lcards-fonts.css, then the user fonts stylesheet last; later font links go before it', async () => {
    registerFonts();
    am.linkFontSheets({ userSheet: true });
    am.linkFontSheets({ userSheet: true });
    await am.loadFont('lcards_borg');
    assert.deepEqual(fontLinks().map((l) => l.id), ['lcards-fonts-all', 'lcards-font-lcards_borg', 'lcards-user-fonts']);
    assert.match(fontLinks()[0].href, /\/lcards\/fonts\/lcards-fonts\.css\?v=/);
    assert.equal(fontLinks()[2].href, '/api/lcards/fonts.css');
});

test('font sheets: with the user fonts stylesheet a BYOF key gets no CSS of its own; without it, it does', async () => {
    registerFonts();
    am.linkFontSheets({ userSheet: true });
    await am.loadFont('lcards_swiss_911');
    assert.ok(!fontLinks().some((l) => l.id === 'lcards-font-lcards_swiss_911'));
    env.restore(); env = installJsdom();
    am = new AssetManager(); await am.initialize();
    registerFonts();
    am.linkFontSheets({ userSheet: false });
    await am.loadFont('lcards_swiss_911');
    assert.deepEqual(fontLinks().map((l) => l.id), ['lcards-fonts-all', 'lcards-font-lcards_swiss_911']);
});

test('the fonts record: user fonts join the registry; BYOF installed and missing files from the record', async () => {
    registerFonts();
    am.register('font', 'lcards_jeffries', null, { url: '/lcards/fonts/lcards_jeffries.css', byof: true });
    am.linkFontSheets({ userSheet: true });
    const hass = fakeHass();
    let changed = 0;
    window.addEventListener('lcards-fonts-changed', () => changed++);
    await am.loadUserFontSettings(hass);
    await am.loadUserFontSettings(hass);
    assert.deepEqual(hass.calls, ['lcards/fonts/get']);
    assert.equal(changed, 1);
    const fonts = Object.fromEntries(am.listFonts().map((f) => [f.key, f]));
    assert.deepEqual(
        { user: fonts.lcards_user_okuda.user, name: fonts.lcards_user_okuda.displayName, category: fonts.lcards_user_okuda.category, missing: fonts.lcards_user_okuda.missingFiles },
        { user: true, name: 'Okuda', category: 'User', missing: 1 },
    );
    assert.equal(fonts.lcards_swiss_911.installed, true);
    assert.equal(fonts.lcards_jeffries.installed, true, 'a file named after the key still counts');
    assert.equal(fonts.lcards_changeling?.installed ?? am.fontStatus('lcards_changeling').installed, true, 'a user font standing in counts');
    assert.deepEqual([...(await am.listInstalledUserFonts(hass))].sort(), ['lcards_jeffries', 'lcards_swiss_911']);
    // a user font asks for nothing: the user fonts stylesheet declares it
    await am.loadFont('lcards_user_okuda, lcards_user_unknown');
    assert.ok(!fontLinks().some((l) => l.id.includes('lcards_user_')));
});

test('fonts_changed: the user fonts stylesheet is fetched again with the revision, the record re-read, a removed user font leaves the registry', async () => {
    registerFonts();
    am.linkFontSheets({ userSheet: true });
    await am.loadUserFontSettings(fakeHass());
    const emptied = fakeHass({ record: { version: 1, revision: 4, fonts: {} }, files: {} });
    await am.reloadUserFonts(emptied, 4);
    assert.equal(document.getElementById('lcards-user-fonts').getAttribute('href'), '/api/lcards/fonts.css?r=4');
    assert.deepEqual(emptied.calls, ['lcards/fonts/get']);
    assert.ok(!am.listFonts().some((f) => f.key === 'lcards_user_okuda'));
});
