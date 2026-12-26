/**
 * Layer C: smoke tests against the real dev HA (see playwright.ha.config.js).
 * Fixtures (lcards_test_* helpers, lcards-test dashboard) are created if missing.
 */
import { test, expect } from '@playwright/test';
import yaml from 'js-yaml';
import { readFileSync } from 'node:fs';
import { HAClient, HA_URL, TEST_DASHBOARD, readToken, ensureHelpers, ensureDashboard, ensureGreenAlert, setInputNumberMax, withNonAdminUser } from './ha-client.mjs';

const TOKEN = readToken();
/** The fixed LCARdS device id the tests' browser uses (see openDashboard). */
const TEST_DEVICE_ID = '1c4d5e57-0000-4000-8000-00000000c0de';
const PKG_VERSION = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).version;

test.skip(!TOKEN, 'HA_TOKEN (or .ha-token) not set: skipping real-HA smoke tests');

/** @type {HAClient} */
let client;

test.beforeAll(async () => {
    client = await HAClient.connect(TOKEN);
    await ensureHelpers(client);
    await ensureDashboard(client);
});

test.afterAll(() => client?.close());

/** Log in with the token and collect LCARdS errors from the page. */
async function openDashboard(page, path, dashboard = TEST_DASHBOARD) {
    const errors = [];
    page.on('pageerror', (e) => { if (/lcards/i.test(`${e.message}\n${e.stack}`)) errors.push(`pageerror: ${e.message}`); });
    page.on('console', (m) => {
        if (m.type() === 'error' && /lcards/i.test(`${m.text()} ${m.location()?.url ?? ''}`)) errors.push(m.text().slice(0, 500));
    });
    await page.addInitScript(({ token, hassUrl, deviceId }) => {
        localStorage.setItem('hassTokens', JSON.stringify({
            access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl,
            clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '',
        }));
        // One device for every run: a fresh profile would register a new _device_* storage key each time.
        localStorage.setItem('lcards_device_id', deviceId);
    }, { token: TOKEN, hassUrl: HA_URL, deviceId: TEST_DEVICE_ID });
    await page.goto(`/${dashboard}/${path}`);
    // HA shell rendered with live hass, and the LCARdS core up.
    await page.waitForFunction(() => {
        const ha = document.querySelector('home-assistant');
        return !!(ha?.shadowRoot && ha.hass?.states && window.lcards?.core?.themeManager);
    }, null, { timeout: 30_000 });
    // The loader stub loads the main chunk asynchronously; cards are defined after core init.
    await page.evaluate(() => customElements.whenDefined('lcards-button'));
    // The page subscribes to the lcards/subscribe push channel about a second
    // later (after the lcards/info probe). An lcards.* service called before
    // that is never seen by the page, so wait for it.
    await page.waitForFunction(() => !!window.lcards?.core?.integrationService?._eventUnsubscribe, null, { timeout: 15_000 });
    return errors;
}

const settle = (page, ms = 1500) => page.waitForTimeout(ms);

test.beforeEach(async () => {
    await client.callService('input_boolean', 'turn_off', { entity_id: 'input_boolean.lcards_test_toggle' });
    await client.callService('input_boolean', 'turn_on', { entity_id: 'input_boolean.lcards_test_visible' });
    await ensureGreenAlert(client);
    await setInputNumberMax(client, 'lcards_test_value', 100);
});

test('cards view loads without LCARdS errors; integration version matches package.json', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    await expect(page.locator('lcards-button').first()).toBeVisible();
    await expect(page.locator('lcards-data-grid')).toContainText('Toggle');
    await settle(page);
    expect(errors).toEqual([]);
    const info = await client.call({ type: 'lcards/info' });
    expect(info.version).toBe(PKG_VERSION);
});

test('LCARdS media source: built-in Models, My models and My fonts browse; a model resolves to a URL that serves', async ({ request }) => {
    const root = await client.call({ type: 'media_source/browse_media', media_content_id: 'media-source://lcards' });
    const ids = root.children.map((c) => c.media_content_id);
    expect(ids).toEqual(expect.arrayContaining(['media-source://lcards/models', 'media-source://lcards/my_models', 'media-source://lcards/my_fonts']));
    expect(root.children.find((c) => c.media_content_id === 'media-source://lcards/my_models').title).toBe('My models');
    expect(root.children.find((c) => c.media_content_id === 'media-source://lcards/my_fonts').title).toBe('My fonts');

    const models = await client.call({ type: 'media_source/browse_media', media_content_id: 'media-source://lcards/models' });
    const ds9 = models.children.find((c) => /deep-space-nine\.glb$/.test(c.media_content_id));
    expect(ds9?.media_content_type).toBe('model/gltf-binary');
    // only glTF files are listed there
    expect(models.children.every((c) => /\.(glb|gltf)$/.test(c.media_content_id) || c.can_expand)).toBe(true);

    const resolved = await client.call({ type: 'media_source/resolve_media', media_content_id: ds9.media_content_id });
    expect(resolved.mime_type).toBe('model/gltf-binary');
    expect(resolved.url).toMatch(/^\/lcards\/models\/deep-space-nine\.glb/);
    const res = await request.get(`${HA_URL}${resolved.url}`);
    expect(res.status()).toBe(200);

    // the user's folder (created by the integration, /config/www/lcards/models) browses, empty or not
    const mine = await client.call({ type: 'media_source/browse_media', media_content_id: 'media-source://lcards/my_models' });
    expect(mine.can_expand).toBe(true);
    expect(mine.children.every((c) => /\.(glb|gltf)$/.test(c.media_content_id) || c.can_expand)).toBe(true);
    // a path out of the folder is refused
    await expect(client.call({ type: 'media_source/resolve_media', media_content_id: 'media-source://lcards/my_models/../../configuration.yaml' })).rejects.toBeTruthy();

    // the user's fonts folder (/config/www/lcards/fonts, bring-your-own fonts) browses, fonts only
    const fonts = await client.call({ type: 'media_source/browse_media', media_content_id: 'media-source://lcards/my_fonts' });
    expect(fonts.can_expand).toBe(true);
    expect(fonts.children.every((c) => /\.(woff2?|otf|ttf)$/.test(c.media_content_id) || c.can_expand)).toBe(true);
    await expect(client.call({ type: 'media_source/resolve_media', media_content_id: 'media-source://lcards/my_fonts/../../configuration.yaml' })).rejects.toBeTruthy();
});

test('toggle button flips the input_boolean', async ({ page }) => {
    await openDashboard(page, 'cards');
    const button = page.locator('lcards-button', { hasText: 'TOGGLE' });
    await button.locator('path.button-bg').click();
    await expect.poll(async () => (await client.getState('input_boolean.lcards_test_toggle'))?.state).toBe('on');
});

test('an action with confirmation asks first: Stay runs nothing, Cycle toggles (E2)', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    const button = page.locator('lcards-button', { hasText: 'CONFIRM' }).locator('path.button-bg');
    // the ha-dialog host has no box of its own: find the dialog by its role and heading;
    // the text and buttons are slotted into it, so look for them on the page
    const dialog = page.getByRole('dialog', { name: 'Airlock' });
    await button.click();
    await expect(dialog).toBeVisible();
    await expect(page.getByText('Cycle the airlock doors?')).toBeVisible();
    await page.getByRole('button', { name: 'Stay' }).click();
    await expect(dialog).toBeHidden();
    await settle(page, 800);
    expect((await client.getState('input_boolean.lcards_test_toggle'))?.state).toBe('off');
    await button.click();
    await expect(dialog).toBeVisible();
    await page.getByRole('button', { name: 'Cycle', exact: true }).click();
    await expect.poll(async () => (await client.getState('input_boolean.lcards_test_toggle'))?.state).toBe('on');
    expect(errors).toEqual([]);
});

test('more-info tap opens HA\'s more-info dialog', async ({ page }) => {
    await openDashboard(page, 'cards');
    await page.locator('lcards-button', { hasText: 'MORE INFO' }).locator('path.button-bg').click();
    await expect(page.locator('ha-more-info-dialog')).toBeAttached();
    await expect(page.locator('ha-more-info-dialog')).toContainText('LCARdS Test Value');
});

test('lcards.red_alert / clear_alert services switch the alert mode on the page', async ({ page }) => {
    await openDashboard(page, 'cards');
    const mode = () => page.evaluate(() => window.lcards.core.themeManager.getAlertMode());
    // The page follows the helper only once the helper manager has seen it (its first
    // hass snapshot): a change before that is the page's starting state, not a change.
    await page.waitForFunction(() => window.lcards.core.helperManager?._valueCache?.get('alert_mode') === 'green_alert', null, { timeout: 15_000 });
    // The mode updates after the alert transition plays, which can take several seconds.
    await client.callService('lcards', 'red_alert');
    await expect.poll(mode, { timeout: 15_000 }).toBe('red_alert');
    await client.callService('lcards', 'clear_alert');
    await expect.poll(mode, { timeout: 15_000 }).toBe('green_alert');
});

test('alert mode shifts a themed view and a section with its own theme, after navigation too; green restores them exactly', async ({ page }) => {
    const errors = await openDashboard(page, 'themed-alert');
    const mode = () => page.evaluate(() => window.lcards.core.themeManager.getAlertMode());
    await page.waitForFunction(() => window.lcards.core.helperManager?._valueCache?.get('alert_mode') === 'green_alert', null, { timeout: 15_000 });

    // The colours each button sees, for the alert-shifted variables its scope's theme
    // sets as literal colours (read from Home Assistant's own record, element.__themes).
    // scope: 'view' is hui-view-container (the view's theme), 'section' the themed hui-section.
    const read = () => page.evaluate(() => {
        const deep = (root, sel, out = []) => {
            for (const el of root.querySelectorAll('*')) {
                if (el.matches(sel)) out.push(el);
                if (el.shadowRoot) deep(el.shadowRoot, sel, out);
            }
            return out;
        };
        const scopeOf = (el) => {
            for (let n = el; n; n = n.parentNode || n.host) {
                if (n.__themes?.keys && n !== document.documentElement) return n;
            }
            return null;
        };
        const result = {};
        for (const [name, id] of [['view', 'themed_view_button'], ['section', 'themed_section_button']]) {
            const button = deep(document, 'lcards-button').find(b => b.config?.id === id);
            const scope = button && scopeOf(button);
            if (!scope) return null;
            const vars = Object.keys(scope.__themes.keys)
                .filter(k => k.startsWith('--lcars-') && /^(#|rgb)/.test(scope.style.getPropertyValue(k).trim()))
                .sort().slice(0, 6);
            result[name] = {
                tag: scope.localName,
                theme: scope.__themes.cacheKey,
                colors: Object.fromEntries(vars.map(v => [v, getComputedStyle(button).getPropertyValue(v).trim()])),
            };
        }
        return result;
    });

    await expect.poll(read, { timeout: 15_000 }).not.toBeNull();
    const before = await read();
    expect(before.view.tag).toBe('hui-view-container');
    expect(before.section.tag).toBe('hui-section');
    expect(before.view.theme).toMatch(/^LCARS Modern/);
    expect(before.section.theme).toMatch(/^LCARS TNG/);
    for (const scope of ['view', 'section']) expect(Object.keys(before[scope].colors).length).toBeGreaterThan(2);

    /** Every variable in both scopes differs from its green value (or, `same`, equals it). */
    const allChanged = (now, same = false) => ['view', 'section'].every(s =>
        Object.entries(before[s].colors).every(([k, v]) => (now?.[s]?.colors?.[k] === v) === same));

    await client.callService('lcards', 'red_alert');
    await expect.poll(mode, { timeout: 15_000 }).toBe('red_alert');
    await expect.poll(async () => allChanged(await read()), { timeout: 10_000 }).toBe(true);
    const red = await read();

    // Away and back inside the app (Home Assistant's navigate()): the view is rebuilt and
    // its section re-applies its theme on reconnect; both must be shifted again, as before.
    const navigate = (path) => page.evaluate((p) => {
        history.pushState(null, '', p);
        window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
    }, path);
    await navigate('/lcards-test/cards');
    await page.waitForFunction(() => location.pathname.endsWith('/cards'));
    await settle(page);
    await navigate('/lcards-test/themed-alert');
    await expect.poll(async () => {
        const now = await read();
        return allChanged(now) && JSON.stringify(now) === JSON.stringify(red);
    }, { timeout: 10_000 }).toBe(true);

    await client.callService('lcards', 'clear_alert');
    await expect.poll(mode, { timeout: 15_000 }).toBe('green_alert');
    await expect.poll(async () => JSON.stringify(await read()), { timeout: 10_000 }).toBe(JSON.stringify(before));
    expect(errors).toEqual([]);
});

test('a target that matches no device fails the call instead of broadcasting', async () => {
    // A typo in target_device_names used to fall back to a broadcast: the
    // alert services then wrote the global helper and every dashboard went red.
    await expect(client.callService('lcards', 'red_alert', { target_device_names: ['lcards_test_no_such_device'] }))
        .rejects.toThrow(/no device or user matches/);
    expect((await client.getState('input_select.lcards_alert_mode'))?.state).toBe('green_alert');
});

test('lcards.play_sound without event_type or asset_key is refused', async () => {
    // Used to fire an event every browser ignored, and report success.
    await expect(client.callService('lcards', 'play_sound', {}))
        .rejects.toThrow(/play_sound needs an event_type or an asset_key/);
    await expect(client.callService('lcards', 'play_sound', { target_device_ids: [TEST_DEVICE_ID] }))
        .rejects.toThrow(/play_sound needs an event_type or an asset_key/);
});

test('lcards.set_log_level with a target that matches nobody is refused', async () => {
    // The handler now resolves targets before it touches the Python level, so a
    // refused call leaves custom_components.lcards as it was. That level is not
    // readable from a client (logger/log_info reports homeassistant.components.*
    // loggers only), so this checks the refusal; the order is in services.py.
    await expect(client.callService('lcards', 'set_log_level', { level: 'debug', target_device_names: ['lcards_test_no_such_device'] }))
        .rejects.toThrow(/no device or user matches/);
});

test('lcards.trigger_effect and clear_effect run on the page, "All slots" included', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    const active = () => page.evaluate(() => ['backdrop', 'color', 'canvas']
        .filter(s => window.lcards.core.screenEffectManager._slots.get(s)?.active));
    await client.callService('lcards', 'trigger_effect', { layers: { backdrop: { preset: 'blur' } } });
    await client.callService('lcards', 'trigger_effect', { layers: { color: { preset: 'color-tint', color: 'red' } } });
    await expect.poll(active, { timeout: 15_000 }).toEqual(['backdrop', 'color']);
    // The action form's "All slots" option sends slot: "" (was rejected by the schema)
    await client.callService('lcards', 'clear_effect', { slot: '' });
    await expect.poll(active, { timeout: 15_000 }).toEqual([]);
    expect(errors).toEqual([]);
});

test('lcards.fly_to flies the astrometrics card on the page', async ({ page }) => {
    const errors = await openDashboard(page, 'astrometrics');
    const keys = () => page.evaluate(() => window.lcards.cards.astrometrics.get('lcards_test_astro')?._scene?.debug().keys ?? null);
    await expect.poll(async () => (await keys())?.tx, { timeout: 20_000 }).toBe(0);
    await client.callService('lcards', 'fly_to', { card_id: 'lcards_test_astro', point: 'beacon', duration: 0 });
    await expect.poll(async () => Math.round((await keys())?.tx ?? 0), { timeout: 15_000 }).toBe(-60);
    await client.callService('lcards', 'fly_to', { card_id: 'lcards_test_astro', view: 'top', duration: 0 });
    await expect.poll(async () => Math.round((await keys())?.tx ?? -1), { timeout: 15_000 }).toBe(0);
    expect(errors).toEqual([]);
});

test('a tile card on an astrometrics point opens with point-card, toggles its entity and closes (F2)', async ({ page }) => {
    await client.callService('input_boolean', 'turn_off', { entity_id: 'input_boolean.lcards_test_toggle' });
    const errors = await openDashboard(page, 'astrometrics');
    const astro = () => page.evaluate(() => !!window.lcards.cards.astrometrics.get('lcards_test_astro')?._scene?.debug().ready);
    await expect.poll(astro, { timeout: 20_000 }).toBe(true);
    const pin = page.locator('lcards-astrometrics-card .astro-pin[data-id="relay"]');
    // a point-card action from any card opens it: Home Assistant's own tile, in hui-card
    await page.evaluate(() => window.lcards.cards.astrometrics.pointCard('lcards_test_astro', 'relay', 'open'));
    await expect.poll(() => pin.evaluate((el) => Number(/** @type {HTMLElement} */ (el).style.opacity)), { timeout: 10_000 }).toBe(1);
    const tile = pin.locator('hui-tile-card');
    await expect(tile).toBeAttached({ timeout: 10_000 });
    await expect(tile).toContainText('LCARdS Test Toggle');
    // the tile's icon toggles the helper, through the real Home Assistant
    await tile.locator('ha-tile-icon').click();
    await expect.poll(async () => (await client.getState('input_boolean.lcards_test_toggle'))?.state, { timeout: 10_000 }).toBe('on');
    // the leader is drawn while it is open
    const leader = page.locator('lcards-astrometrics-card .astro-leaders line[data-id="relay"]');
    expect(await leader.evaluate((el) => Number(/** @type {SVGElement} */ (el).style.opacity))).toBe(1);
    // and the action closes it
    await page.evaluate(() => window.lcards.cards.astrometrics.pointCard('lcards_test_astro', 'relay', 'close'));
    await expect.poll(() => pin.evaluate((el) => Number(/** @type {HTMLElement} */ (el).style.opacity)), { timeout: 10_000 }).toBe(0);
    await client.callService('input_boolean', 'turn_off', { entity_id: 'input_boolean.lcards_test_toggle' });
    expect(errors).toEqual([]);
});

test('geo_locations: the geo_location entities of a source are dots, and the set follows Home Assistant', async ({ page }) => {
    const id = (/** @type {number} */ n) => `geo_location.lcards_test_strike_${n}`;
    const drop = (/** @type {number} */ n) => fetch(`${HA_URL}/api/states/${id(n)}`, { method: 'DELETE', headers: { Authorization: `Bearer ${TOKEN}` } });
    const strike = (/** @type {number} */ n, /** @type {any} */ more = {}) => client.setState(id(n), '120', { latitude: 35 + n, longitude: -95 + n, source: 'lcards_test', friendly_name: `Test | strike ${n}`, ...more });
    for (let n = 1; n <= 8; n++) await drop(n);
    try {
        await strike(1);
        await strike(2);
        // one of another source, and one without a place: neither is theirs
        await strike(7, { source: 'lcards_other' });
        await client.setState(id(8), 'unknown', { source: 'lcards_test', friendly_name: 'No place' });
        const errors = await openDashboard(page, 'astro-geo');
        const info = () => page.evaluate(() => window.lcards.cards.astrometrics.get('lcards_test_astro_geo')?._scene?.debug().objectInfo('strikes') ?? null);
        await expect.poll(async () => (await info())?.listed, { timeout: 30_000 }).toBe(2);
        await expect.poll(info, { timeout: 10_000 }).toMatchObject({ shown: 2, on: 'earth', labels: 2 });
        // the page enumerated no states for it: the list is one template subscription, answered by Home Assistant
        const labels = () => page.evaluate(() => (window.lcards.cards.astrometrics.get('lcards_test_astro_geo')._scene.debug().labelItems ?? []).filter((l) => l.id.startsWith('strikes.')).map((l) => l.fields?.[0]?.text).sort());
        expect(await labels()).toEqual(['TEST / STRIKE 1', 'TEST / STRIKE 2']);
        // a strike arrives while the page is open, then more than the object draws
        await strike(3);
        await expect.poll(async () => (await info()).listed, { timeout: 15_000 }).toBe(3);
        expect((await info()).flashing).toBe(true);
        for (let n = 4; n <= 6; n++) await strike(n);
        // max: 5: the newest five, and the newest two are named
        await expect.poll(async () => (await info()).listed, { timeout: 15_000 }).toBe(5);
        await expect.poll(labels, { timeout: 10_000 }).toEqual(['TEST / STRIKE 5', 'TEST / STRIKE 6']);
        await page.screenshot({ path: 'test-results/astro-geo-ha.png' });
        // its integration takes an entity away: its dot goes
        await drop(6);
        await drop(5);
        await expect.poll(labels, { timeout: 15_000 }).toEqual(['TEST / STRIKE 3', 'TEST / STRIKE 4']);
        expect(errors).toEqual([]);
    } finally {
        for (let n = 1; n <= 8; n++) await drop(n);
    }
});

test('lcards.borg_assimilate / borg_deassimilate pass sound, cube and palette hue to the page', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    // Record the calls instead of running the sequence
    await page.evaluate(() => {
        const bam = window.lcards.core.borgAssimilationManager;
        window.__borgCalls = [];
        bam.assimilate = async (opts) => { window.__borgCalls.push(['assimilate', opts]); };
        bam.deassimilate = async (opts) => { window.__borgCalls.push(['deassimilate', opts]); };
    });
    const calls = () => page.evaluate(() => window.__borgCalls);
    await client.callService('lcards', 'borg_assimilate', { sound: '/local/sounds/borg.mp3', cube: 'classic', font_swap: false, palette_hue: 240 });
    await expect.poll(async () => (await calls()).length, { timeout: 15_000 }).toBe(1);
    await client.callService('lcards', 'borg_deassimilate', { sound: 'none' });
    await expect.poll(async () => (await calls()).length, { timeout: 15_000 }).toBe(2);
    const [[, a], [, d]] = await calls();
    expect(a.sound).toBe('/local/sounds/borg.mp3');
    expect(a.fontSwap).toBe(false);
    expect(a.paletteHue).toBe(240);
    expect(a.intro.canvas.cubeStyle).toBe('classic');
    expect(d.sound).toBe('none');
    expect(errors).toEqual([]);
});

/** Every lazily loaded card editor and a config that opens it. */
const EDITORS = [
    ['lcards-button', { type: 'custom:lcards-button', entity: 'input_boolean.lcards_test_toggle', preset: 'lozenge' }],
    ['lcards-elbow', { type: 'custom:lcards-elbow', elbow: { type: 'header-left' } }],
    ['lcards-slider', { type: 'custom:lcards-slider', entity: 'input_number.lcards_test_value' }],
    ['lcards-chart', { type: 'custom:lcards-chart', sources: [{ entity: 'input_number.lcards_test_value' }] }],
    ['lcards-data-grid', { type: 'custom:lcards-data-grid', data_mode: 'decorative' }],
    ['lcards-msd-card', { type: 'custom:lcards-msd-card', msd: { base_svg: { source: 'none' }, view_box: [0, 0, 600, 300] } }],
    ['lcards-alert-overlay', { type: 'custom:lcards-alert-overlay' }],
    ['lcards-select-menu', { type: 'custom:lcards-select-menu', entity: 'input_select.lcards_test_mode' }],
    ['lcards-layout-card', { type: 'custom:lcards-layout-card', cards: [] }],
];

/** Mount a card's editor inside home-assistant (HA's Lit contexts resolve there). */
async function mountEditor(page, tag, config) {
    return page.evaluate(async ({ tag, config }) => {
        const editor = await customElements.get(tag).getConfigElement();
        const ha = document.querySelector('home-assistant');
        editor.hass = ha.hass;
        editor.setConfig(config);
        editor.id = 'lcards-test-editor';
        ha.shadowRoot.appendChild(editor);
        return editor.localName;
    }, { tag, config });
}

/** lcards-* elements in the editor's rendered tree that never got defined. */
const undefinedLcardsElements = (page) => page.evaluate(() => {
    const out = new Set();
    const walk = (root) => {
        for (const el of root.querySelectorAll('*')) {
            if (el.localName.startsWith('lcards-') && !customElements.get(el.localName)) out.add(el.localName);
            if (el.shadowRoot) walk(el.shadowRoot);
        }
    };
    const editor = document.querySelector('home-assistant').shadowRoot.getElementById('lcards-test-editor');
    if (editor?.shadowRoot) walk(editor.shadowRoot);
    return [...out];
});

const removeEditor = (page) => page.evaluate(() =>
    document.querySelector('home-assistant').shadowRoot.getElementById('lcards-test-editor')?.remove());

test('every card editor loads on demand and renders inside HA; cards are offered to the picker', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    const types = await page.evaluate(() => (window.customCards ?? []).map(c => c.type));
    for (const t of ['lcards-button', 'lcards-chart', 'lcards-slider', 'lcards-elbow', 'lcards-data-grid']) {
        expect(types).toContain(t);
    }
    for (const [tag, config] of EDITORS) {
        const editorTag = await mountEditor(page, tag, config);
        expect(editorTag).toMatch(/^lcards-.*-editor$/);
        const editor = page.locator('#lcards-test-editor');
        // Tabbed editors show a tab group (nested; the first is the top level); the
        // layout card editor is a single "Open Layout Studio" panel instead.
        const root = tag === 'lcards-layout-card' ? editor.getByText('Open Layout Studio') : editor.locator('ha-tab-group').first();
        await expect(root, tag).toBeVisible({ timeout: 15_000 });
        await expect(editor.locator('ha-alert[alert-type="error"]')).toHaveCount(0);
        // Split-bundle guard: an editor must not rely on elements another chunk defines.
        await page.waitForTimeout(300);
        expect(await undefinedLcardsElements(page), tag).toEqual([]);
        await removeEditor(page);
    }
    await settle(page);
    expect(errors).toEqual([]);
});

test('rules editor shows the refresh notice for edited or removed rules', async ({ page }) => {
    await openDashboard(page, 'cards');
    await mountEditor(page, 'lcards-button', EDITORS[0][1]); // loads the rules dashboard with the editor
    const text = await page.evaluate(async () => {
        const el = document.createElement('lcards-rules-dashboard');
        el.hass = document.querySelector('home-assistant').hass;
        el.cardId = 'test';
        document.querySelector('home-assistant').shadowRoot.appendChild(el);
        await el.updateComplete;
        const notice = el.shadowRoot.querySelector('.refresh-notice');
        const out = notice?.textContent.replace(/\s+/g, ' ').trim() ?? null;
        el.remove();
        return out;
    });
    expect(text).toContain('on the dashboard when you save the card');
    await removeEditor(page);
});

test('config panel loads on demand from the sidebar URL', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    const panelChunks = [];
    page.on('request', r => { if (/\/chunks\/lcards-config-panel-[^/]+\.js$/.test(r.url())) panelChunks.push(r.url()); });
    await page.goto('/lcards-config');
    await expect(page.locator('lcards-config-panel-impl')).toBeAttached({ timeout: 20_000 });
    await expect(page.locator('lcards-config-panel-impl ha-tab-group').first()).toBeVisible();
    expect(panelChunks).toHaveLength(1);
    await settle(page);
    expect(errors).toEqual([]);
});

test('layout view edit mode loads the grid edit overlay on demand', async ({ page }) => {
    const errors = await openDashboard(page, 'layout');
    expect(await page.evaluate(() => !!customElements.get('lcards-grid-edit-overlay'))).toBe(false);
    await page.goto(`/${TEST_DASHBOARD}/layout?edit=1`);
    await expect(page.locator('lcards-grid-edit-overlay')).toBeAttached({ timeout: 20_000 });
    // Created first, defined (upgraded) once its chunk arrives.
    await expect.poll(() => page.evaluate(() => !!customElements.get('lcards-grid-edit-overlay'))).toBe(true);
    await settle(page);
    expect(errors).toEqual([]);
});

async function seedHistory() {
    for (const value of [20, 60, 35, 80]) {
        await client.callService('input_number', 'set_value', { entity_id: 'input_number.lcards_test_value', value });
        await new Promise(r => setTimeout(r, 400));
    }
}

test('chart (sections view) draws recorder history of the test helper', async ({ page }) => {
    await seedHistory();
    const errors = await openDashboard(page, 'chart-sections');
    const chart = page.locator('lcards-chart').first();
    await expect(chart.locator('.chart-container canvas').first()).toBeAttached({ timeout: 20_000 });
    // the recorder history is drawn: points in the chart's first series
    await expect.poll(() => chart.evaluate(el => /** @type {any} */ (el)._chart?.chart.getOption().series[0].data.length ?? 0), { timeout: 20_000 }).toBeGreaterThan(3);
    expect(errors).toEqual([]);
});

test('lcards.split_chart splits the chart on the page and joins it back; the chip toggles it', async ({ page }) => {
    const errors = await openDashboard(page, 'chart-sections');
    const chart = page.locator('lcards-chart#lcards_test_split, lcards-chart').nth(1);
    const cells = () => chart.evaluate((el) => {
        const grids = /** @type {any} */ (el)._chart?.chart.getModel().findComponents({ mainType: 'grid' }) ?? [];
        return new Set(grids.map((/** @type {any} */ g) => { const r = g.coordinateSystem.getRect(); return `${Math.round(r.x)},${Math.round(r.y)}`; })).size;
    });
    await expect.poll(cells, { timeout: 20_000 }).toBe(1);
    await client.callService('lcards', 'split_chart', { card_id: 'lcards_test_split', split: 'split' });
    await expect.poll(cells, { timeout: 15_000 }).toBe(3);
    await client.callService('lcards', 'split_chart', { card_id: 'lcards_test_split' });
    await expect.poll(cells, { timeout: 15_000 }).toBe(1);
    // the chip on the chart
    await chart.locator('.split-toggle').click();
    await expect.poll(cells, { timeout: 10_000 }).toBe(3);
    expect(errors).toEqual([]);
});

// Known limitation: the chart sizes to 100% of its parent and masonry columns give it
// no definite height, so it renders 0px tall. Masonry is not a supported target.
test.fixme('chart (masonry view) gets a real height and draws', async ({ page }) => {
    const errors = await openDashboard(page, 'chart-masonry');
    const container = page.locator('lcards-chart .chart-container');
    await expect(container).toBeAttached();
    await expect.poll(async () => (await container.boundingBox())?.height ?? 0, { timeout: 15_000 }).toBeGreaterThan(50);
    await expect(page.locator('lcards-chart .chart-container canvas').first()).toBeVisible();
    expect(errors).toEqual([]);
});

test('layout view: a visibility-conditioned card hides and its row collapses', async ({ page }) => {
    const errors = await openDashboard(page, 'layout');
    const conditional = page.locator('lcards-button', { hasText: 'CONDITIONAL' });
    const rows = () => page.evaluate(() => {
        const find = (root) => {
            for (const el of root.querySelectorAll('*')) {
                if (el.localName === 'lcards-layout-view') return el;
                if (el.shadowRoot) { const hit = find(el.shadowRoot); if (hit) return hit; }
            }
            return null;
        };
        const view = find(document);
        const grid = view?.shadowRoot?.querySelector('#grid-root') ?? view?.querySelector('#grid-root');
        return grid ? getComputedStyle(grid).gridTemplateRows.split(' ')[0] : null;
    });
    await expect(conditional).toBeVisible();
    expect(await rows()).toBe('80px');
    await client.callService('input_boolean', 'turn_off', { entity_id: 'input_boolean.lcards_test_visible' });
    await expect(conditional).toBeHidden();
    await expect.poll(rows).toBe('0px');
    await client.callService('input_boolean', 'turn_on', { entity_id: 'input_boolean.lcards_test_visible' });
    await expect(conditional).toBeVisible();
    await expect.poll(rows).toBe('80px');
    expect(errors).toEqual([]);
});

test('msd view routes its lines', async ({ page }) => {
    const errors = await openDashboard(page, 'msd');
    await expect.poll(() => page.locator('lcards-msd-card [data-overlay-id] path, lcards-msd-card path[data-overlay-id]').count(), { timeout: 15_000 })
        .toBeGreaterThanOrEqual(2);
    expect(errors).toEqual([]);
});

test('read-only sweep: every lcards-regression view loads without LCARdS errors', async ({ page }) => {
    const config = await client.call({ type: 'lovelace/config', url_path: 'lcards-regression' }).catch(() => null);
    test.skip(!config, 'lcards-regression dashboard not found');
    const errors = await openDashboard(page, '0', 'lcards-regression');
    for (let i = 0; i < config.views.length; i++) {
        const before = errors.length;
        if (i > 0) await page.goto(`/lcards-regression/${config.views[i].path ?? i}`);
        await page.waitForFunction(() => !!window.lcards?.core);
        await settle(page, 2500);
        for (const e of errors.slice(before)) errors[errors.indexOf(e)] = `[view ${config.views[i].title ?? i}] ${e}`;
    }
    expect(errors).toEqual([]);
});

// ── S2 regressions ───────────────────────────────────────────────────────

/** Computed fill of a button's background (normalised to rgb()), found by its label text. */
const buttonFill = (page, label) => page.locator('lcards-button', { hasText: label }).locator('path.button-bg')
    .evaluate(el => getComputedStyle(el).fill);

test('rules: entity_attr condition follows the attribute (S2 fix)', async ({ page }) => {
    const errors = await openDashboard(page, 'rules');
    await expect.poll(() => buttonFill(page, 'ATTR RULE')).toBe('rgb(51, 51, 102)');
    // Regression: `entity_attr:` rules never matched, and were indexed under the domain.
    await setInputNumberMax(client, 'lcards_test_value', 200);
    await expect.poll(() => buttonFill(page, 'ATTR RULE'), { timeout: 10_000 }).toBe('rgb(204, 0, 0)');
    await setInputNumberMax(client, 'lcards_test_value', 100);
    await expect.poll(() => buttonFill(page, 'ATTR RULE'), { timeout: 10_000 }).toBe('rgb(51, 51, 102)');
    expect(errors).toEqual([]);
});

test('rules: a card moved in the DOM (disconnect, reconnect) still follows its rules', async ({ page }) => {
    const errors = await openDashboard(page, 'rules');
    await expect.poll(() => buttonFill(page, 'ATTR RULE')).toBe('rgb(51, 51, 102)');
    // HA moves cards between columns while laying out a view: the disconnect
    // unregistered the card from the rules engine and nothing registered it again.
    await page.locator('lcards-button', { hasText: 'ATTR RULE' }).evaluate((card) => {
        const parent = card.parentNode, next = card.nextSibling;
        card.remove();
        parent.insertBefore(card, next);
    });
    await setInputNumberMax(client, 'lcards_test_value', 200);
    await expect.poll(() => buttonFill(page, 'ATTR RULE'), { timeout: 10_000 }).toBe('rgb(204, 0, 0)');
    await setInputNumberMax(client, 'lcards_test_value', 100);
    await expect.poll(() => buttonFill(page, 'ATTR RULE'), { timeout: 10_000 }).toBe('rgb(51, 51, 102)');
    expect(errors).toEqual([]);
});

test('rules: `condition: |` block-scalar JavaScript rule matches (S2 fix)', async ({ page }) => {
    const errors = await openDashboard(page, 'rules');
    await expect.poll(() => buttonFill(page, 'JS RULE')).toBe('rgb(51, 51, 102)');
    // Regression: the trailing newline of a YAML block scalar broke [[[ ]]] parsing.
    await client.callService('input_boolean', 'turn_on', { entity_id: 'input_boolean.lcards_test_toggle' });
    await expect.poll(() => buttonFill(page, 'JS RULE'), { timeout: 10_000 }).toBe('rgb(0, 170, 0)');
    await client.callService('input_boolean', 'turn_off', { entity_id: 'input_boolean.lcards_test_toggle' });
    await expect.poll(() => buttonFill(page, 'JS RULE'), { timeout: 10_000 }).toBe('rgb(51, 51, 102)');
    expect(errors).toEqual([]);
});

test('rules: a Jinja2 condition follows the entity, starts unmatched and stays subscribed (no render_template per change)', async ({ page }) => {
    // 2026-12-17 (history-load phase 3): rule templates rendered once per evaluation
    // (subscribe, result, unsubscribe), and before a matched rule gave the evaluator
    // hass a Jinja2 condition did not render and its text counted as a match.
    /** @type {string[]} */
    const templates = [];
    page.on('websocket', (ws) => ws.on('framesent', ({ payload }) => {
        try {
            const j = JSON.parse(String(payload));
            for (const m of Array.isArray(j) ? j : [j]) if (m?.type === 'render_template') templates.push(m.template);
        } catch { /* not JSON */ }
    }));
    await client.callService('input_boolean', 'turn_off', { entity_id: 'input_boolean.lcards_test_toggle' });
    const errors = await openDashboard(page, 'rules');
    await expect.poll(() => buttonFill(page, 'JINJA RULE'), { timeout: 10_000 }).toBe('rgb(51, 51, 102)');
    await page.waitForTimeout(1500);
    expect(await buttonFill(page, 'JINJA RULE'), 'not matched while the toggle is off').toBe('rgb(51, 51, 102)');
    const mine = () => templates.filter((t) => t.includes('jinja-rule')).length;
    const before = mine();
    expect(before).toBeGreaterThan(0);
    for (let i = 0; i < 2; i++) {
        await client.callService('input_boolean', 'turn_on', { entity_id: 'input_boolean.lcards_test_toggle' });
        await expect.poll(() => buttonFill(page, 'JINJA RULE'), { timeout: 10_000 }).toBe('rgb(0, 170, 0)');
        await client.callService('input_boolean', 'turn_off', { entity_id: 'input_boolean.lcards_test_toggle' });
        await expect.poll(() => buttonFill(page, 'JINJA RULE'), { timeout: 10_000 }).toBe('rgb(51, 51, 102)');
    }
    expect(mine(), 'no subscription per change').toBe(before);
    expect(errors).toEqual([]);
});

test('templates: {token} and {{ jinja }} mixed in one label both render (S2 fix)', async ({ page }) => {
    const errors = await openDashboard(page, 'rules');
    const label = page.locator('lcards-button', { has: page.locator('text[data-field-id="label"]') })
        .filter({ hasText: '/' }).locator('text[data-field-id="label"]');
    // Regression: token replacement blanked the inside of {{ }}, sending "off / {}" to HA.
    await expect(label).toHaveText(/^off \/ alpha$/i, { timeout: 10_000 });
    await client.callService('input_select', 'select_option', { entity_id: 'input_select.lcards_test_mode', option: 'gamma' });
    await client.callService('input_boolean', 'turn_on', { entity_id: 'input_boolean.lcards_test_toggle' });
    await expect(label).toHaveText(/^on \/ gamma$/i, { timeout: 10_000 });
    expect(errors).toEqual([]);
});

test('templates: a Jinja2 label stays subscribed: changes arrive without new render_template subscriptions, also after a reconnect', async ({ page }) => {
    // 2026-11-18 (Fire HD 8 kiosk feedback item 6): every change used to send a
    // subscribe, a result and an unsubscribe per template.
    /** @type {string[]} */
    const templates = [];
    page.on('websocket', (ws) => ws.on('framesent', ({ payload }) => {
        try {
            const j = JSON.parse(String(payload));
            for (const m of Array.isArray(j) ? j : [j]) if (m?.type === 'render_template') templates.push(m.template);
        } catch { /* not JSON */ }
    }));
    await client.callService('input_select', 'select_option', { entity_id: 'input_select.lcards_test_mode', option: 'alpha' });
    await client.callService('input_boolean', 'turn_off', { entity_id: 'input_boolean.lcards_test_toggle' });
    const errors = await openDashboard(page, 'rules');
    const label = page.locator('lcards-button', { has: page.locator('text[data-field-id="label"]') })
        .filter({ hasText: '/' }).locator('text[data-field-id="label"]');
    await expect(label).toHaveText(/^off \/ alpha$/i, { timeout: 10_000 });
    await page.waitForTimeout(1000);
    const mine = () => templates.filter((t) => t.includes('lcards_test_mode')).length;
    const before = mine();
    expect(before).toBeGreaterThan(0);
    for (const option of ['beta', 'gamma', 'alpha', 'gamma']) {
        await client.callService('input_select', 'select_option', { entity_id: 'input_select.lcards_test_mode', option });
        await expect(label).toHaveText(new RegExp(`^off / ${option}$`, 'i'), { timeout: 10_000 });
    }
    expect(mine(), 'no subscription per change').toBe(before);

    // A reconnect: the library subscribes again, changes keep arriving
    await page.evaluate(() => /** @type {any} */ (document.querySelector('home-assistant')).hass.connection.socket.close());
    await page.waitForFunction(() => /** @type {any} */ (document.querySelector('home-assistant')).hass?.connection?.connected === true, null, { timeout: 30_000 });
    await page.waitForTimeout(1500);
    await client.callService('input_select', 'select_option', { entity_id: 'input_select.lcards_test_mode', option: 'beta' });
    await expect(label).toHaveText(/^off \/ beta$/i, { timeout: 10_000 });
    await client.callService('input_select', 'select_option', { entity_id: 'input_select.lcards_test_mode', option: 'alpha' });
    await expect(label).toHaveText(/^off \/ alpha$/i, { timeout: 10_000 });
    expect(errors).toEqual([]);
});

test('templates: a Jinja2 label follows an entity LCARdS cannot find in it (states.x.y.state): Home Assistant follows it', async ({ page }) => {
    await client.callService('input_select', 'select_option', { entity_id: 'input_select.lcards_test_mode', option: 'alpha' });
    const errors = await openDashboard(page, 'rules');
    const label = page.locator('lcards-button text[data-field-id="label"]').filter({ hasText: /^MODE / });
    await expect(label).toHaveText('MODE ALPHA', { timeout: 10_000 });
    await client.callService('input_select', 'select_option', { entity_id: 'input_select.lcards_test_mode', option: 'gamma' });
    await expect(label).toHaveText('MODE GAMMA', { timeout: 10_000 });
    await client.callService('input_select', 'select_option', { entity_id: 'input_select.lcards_test_mode', option: 'alpha' });
    await expect(label).toHaveText('MODE ALPHA', { timeout: 10_000 });
    expect(errors).toEqual([]);
});

test('theme overrides: startup load does not re-process cards; a real change does', async ({ page }) => {
    await openDashboard(page, 'cards');
    await page.waitForTimeout(1000); // past the startup override load and its 50 ms debounce
    const result = await page.evaluate(async () => {
        const tm = window.lcards.core.themeManager;
        let events = 0;
        window.addEventListener('lcards:theme-overrides-changed', () => { events++; });
        const wait = () => new Promise(r => setTimeout(r, 200));
        await tm.loadOverrides();            // unchanged: no event
        await wait();
        const afterReload = events;
        await tm.setOverride('colors.ui.primary', '#123456', 'device');
        await wait();
        const value = tm.resolver.resolve('colors.ui.primary');
        const afterSet = events;
        await tm.clearOverride('colors.ui.primary', 'device');
        await wait();
        return { afterReload, afterSet, afterClear: events, value };
    });
    expect(result).toEqual({ afterReload: 0, afterSet: 1, afterClear: 2, value: '#123456' });
});

/**
 * Data source studio (S8): the Processing tab previews the pipeline over the
 * entity's real history, edits processors inline, and reports pipeline errors.
 */
async function openStudio(page, { mode = 'edit', config }) {
    await mountEditor(page, 'lcards-elbow', EDITORS[1][1]); // its chunk defines the studio dialog
    await page.evaluate(async ({ mode, config }) => {
        await customElements.whenDefined('lcards-datasource-studio-dialog');
        const ha = document.querySelector('home-assistant');
        const dialog = document.createElement('lcards-datasource-studio-dialog');
        dialog.id = 'lcards-test-studio';
        dialog.hass = ha.hass;
        dialog.mode = mode;
        if (mode === 'edit') { dialog.sourceName = 'lab'; dialog.sourceConfig = config; }
        ha.shadowRoot.appendChild(dialog);
        dialog.open = true;
        await dialog.updateComplete;
    }, { mode, config });
    return page.locator('#lcards-test-studio');
}
const closeStudio = (page) => page.evaluate(() => document.querySelector('home-assistant').shadowRoot.getElementById('lcards-test-studio')?.remove());
const studioConfig = (page) => page.evaluate(() => document.querySelector('home-assistant').shadowRoot.getElementById('lcards-test-studio')._workingConfig);

test('chart studio (Apache ECharts): a gauge chart\'s appearance tab has its gauge fields as Home Assistant selectors, and the preview draws', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    await mountEditor(page, 'lcards-chart', { type: 'custom:lcards-chart', chart_type: 'radialBar', sources: [{ entity: 'input_number.lcards_test_value' }] });
    await page.evaluate(async () => {
        const editor = document.querySelector('home-assistant').shadowRoot.getElementById('lcards-test-editor');
        await editor.updateComplete;
        await editor._openChartStudio();
    });
    const studio = page.locator('lcards-chart-studio-dialog');
    // the live preview is a real chart card drawing a gauge
    await expect.poll(() => studio.evaluate(el => {
        const card = el.shadowRoot.querySelector('lcards-chart');
        return card?._chart?.chart.getOption()?.series?.[0]?.type ?? null;
    }), { timeout: 20_000 }).toBe('gauge');
    await studio.getByRole('tab', { name: 'Appearance' }).click();
    const gauges = studio.locator('lcards-form-section[header="Gauges"]');
    await expect(gauges).toBeVisible();
    // ring shape, hollow, total, percent: each a real ha-selector; the angles only for a
    // Custom ring shape (2026-12-05)
    await expect(gauges.locator('ha-selector')).toHaveCount(4);
    await page.evaluate(() => {
        const studio = document.querySelector('lcards-chart-studio-dialog') ?? document.querySelector('home-assistant').shadowRoot.querySelector('lcards-chart-studio-dialog');
        studio._updateConfig('style.gauge.start_angle', -120);
    });
    await expect(gauges.locator('ha-selector')).toHaveCount(6);
    await page.evaluate(() => document.querySelector('lcards-chart-studio-dialog')?.remove()
        ?? document.querySelector('home-assistant').shadowRoot.querySelector('lcards-chart-studio-dialog')?.remove());
    await removeEditor(page);
    expect(errors).toEqual([]);
});

test('chart studio: "Manage data sources" opens an HA dialog with the content inset from its edges', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    await mountEditor(page, 'lcards-chart', EDITORS[3][1]);
    await page.evaluate(async () => {
        const editor = document.querySelector('home-assistant').shadowRoot.getElementById('lcards-test-editor');
        await editor.updateComplete;
        await editor._openChartStudio();
    });
    const studio = page.locator('lcards-chart-studio-dialog');
    await studio.getByRole('button', { name: 'Manage data sources' }).click();
    const sources = studio.locator('ha-dialog.datasources-dialog');
    const tab = sources.locator('lcards-datasource-editor-tab');
    await expect(tab.locator('.launcher')).toBeVisible();
    // The launcher sits inside the dialog's padding, not against its sides.
    const gaps = await sources.evaluate(d => {
        const panel = d.shadowRoot.querySelector('wa-dialog').shadowRoot.querySelector('[part~="dialog"]').getBoundingClientRect();
        const launcher = d.querySelector('lcards-datasource-editor-tab').shadowRoot.querySelector('.launcher').getBoundingClientRect();
        return { left: launcher.left - panel.left, right: panel.right - launcher.right };
    });
    expect(gaps.left).toBeGreaterThanOrEqual(12);
    expect(gaps.right).toBeGreaterThanOrEqual(12);
    // Add source opens the data source studio with its inset inside the dialog's padding;
    // Cancel returns to the data sources dialog.
    await tab.getByRole('button', { name: 'Add source' }).click();
    const add = tab.locator('lcards-datasource-studio-dialog');
    await expect(add.locator('.studio-layout')).toBeVisible();
    const addGaps = await add.evaluate(el => {
        const d = el.shadowRoot.querySelector('ha-dialog');
        const panel = d.shadowRoot.querySelector('wa-dialog').shadowRoot.querySelector('[part~="dialog"]').getBoundingClientRect();
        const inset = el.shadowRoot.querySelector('.studio-layout').getBoundingClientRect();
        return { left: inset.left - panel.left, right: panel.right - inset.right };
    });
    expect(addGaps.left).toBeGreaterThanOrEqual(12);
    expect(addGaps.right).toBeGreaterThanOrEqual(12);
    await add.getByRole('button', { name: 'Cancel' }).click();
    await expect(add.locator('.studio-layout')).toHaveCount(0);
    await expect(tab.locator('.launcher')).toBeVisible();
    // Close shuts this dialog only; the chart studio stays open.
    await sources.locator('ha-button[data-dialog="close"]').click();
    await expect(sources).toHaveCount(0);
    await expect(studio.getByRole('button', { name: 'Manage data sources' })).toBeVisible();
    await page.evaluate(() => document.querySelector('lcards-chart-studio-dialog')?.remove()
        ?? document.querySelector('home-assistant').shadowRoot.querySelector('lcards-chart-studio-dialog')?.remove());
    await removeEditor(page);
    expect(errors).toEqual([]);
});

test('alert studio: the inset keeps its height on every tab; each condition previews without touching the alert mode', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    await mountEditor(page, 'lcards-alert-overlay', { type: 'custom:lcards-alert-overlay', conditions: { yellow_alert: { display: 'band' } } });
    const mode = () => page.evaluate(() => document.querySelector('home-assistant').hass.states['input_select.lcards_alert_mode']?.state);
    const before = await mode();
    await page.evaluate(() => document.querySelector('home-assistant').shadowRoot.getElementById('lcards-test-editor')._openAlertStudio());
    const studio = page.locator('lcards-alert-overlay-studio-dialog');
    const layout = studio.locator('.studio-layout');
    await expect(layout).toHaveCount(1);
    const preview = studio.locator('lcards-alert-preview');
    await expect(preview.locator('.content lcards-button')).toHaveCount(1, { timeout: 10_000 });

    const height = () => layout.evaluate(el => el.offsetHeight);
    const minimum = await page.evaluate(() => window.innerHeight * 0.6);
    const tabs = studio.locator('.config-panel').getByRole('tab');
    const heights = [];
    for (let i = 0; i < await tabs.count(); i++) {
        await tabs.nth(i).click();
        heights.push(await height());
    }
    expect(heights.length).toBe(4);
    for (const h of heights) {
        expect(h).toBeGreaterThan(minimum);
        expect(Math.abs(h - heights[0])).toBeLessThan(2);
    }

    await studio.locator('[data-condition="yellow_alert"]').click();
    await expect(preview.locator('.content lcards-alert-band')).toHaveCount(1, { timeout: 10_000 });
    expect(await mode()).toBe(before);
    await page.evaluate(() => document.querySelector('home-assistant').shadowRoot.querySelector('lcards-alert-overlay-studio-dialog')?.remove());
    await removeEditor(page);
    expect(errors).toEqual([]);
});

test('data source studio: the inset fills the dialog on every tab', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    const studio = await openStudio(page, { config: { entity: 'input_number.lcards_test_value' } });
    const layout = studio.locator('.studio-layout');
    await expect(layout).toHaveCount(1);
    // offsetHeight: layout size, unaffected by the dialog's opening scale
    const height = () => layout.evaluate(el => el.offsetHeight);
    const minimum = await page.evaluate(() => window.innerHeight * 0.6);
    const tabs = studio.locator('.config-panel').getByRole('tab');
    const heights = [];
    for (let i = 0; i < await tabs.count(); i++) {
        await tabs.nth(i).click();
        heights.push(await height());
    }
    expect(heights.length).toBeGreaterThan(1);
    for (const h of heights) {
        expect(h).toBeGreaterThan(minimum);
        expect(Math.abs(h - heights[0])).toBeLessThan(2);
    }
    await closeStudio(page);
    await removeEditor(page);
    expect(errors).toEqual([]);
});

test('data source studio: the preview shows real history beside the tabs; processors edit inline', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    for (const value of [20, 40, 30, 60]) {
        await client.callService('input_number', 'set_value', { entity_id: 'input_number.lcards_test_value', value });
    }
    const studio = await openStudio(page, { config: {
        entity: 'input_number.lcards_test_value',
        processing: { smoothed: { type: 'smooth', alpha: 0.3 } },
    } });
    await studio.getByRole('tab', { name: 'Processing' }).click();

    const preview = studio.locator('lcards-processor-preview');
    await expect(preview.locator('.chart canvas').first()).toBeVisible({ timeout: 20_000 });
    const seriesCount = () => preview.evaluate(el => /** @type {any} */ (el)._chart?.chart.getOption().series.length ?? 0);
    await expect.poll(seriesCount).toBe(2); // raw + smoothed
    await expect(preview.locator('.meta')).toContainText('input_number.lcards_test_value');

    // The span is configurable: the data source's own (6 h) by default, any of the offered spans on demand.
    const previewHours = () => preview.evaluate(el => el._history?.hours);
    expect(await previewHours()).toBe(6);
    await preview.locator('ha-selector.span').click();
    await preview.getByRole('menuitem', { name: 'Last 24 h' }).click();
    await expect.poll(previewHours).toBe(24);
    await expect.poll(seriesCount).toBe(2);

    // Add a processor inline: it appears in the tree, the form and the chart.
    await studio.getByRole('button', { name: 'Add' }).click();
    await studio.getByRole('button', { name: 'Create' }).click();
    await expect(studio.locator('lcards-processor-tree-editor .node')).toHaveCount(2);
    await expect.poll(seriesCount).toBe(3);
    expect(Object.keys((await studioConfig(page)).processing)).toEqual(['smoothed', 'smooth']);

    // "Use in a chart": an lcards-chart config for this source, over the span the preview shows.
    await studio.locator('.chart-yaml summary').click();
    const chartText = await studio.locator('ha-code-editor.chart-yaml-code').evaluate(el => el.value);
    const chart = yaml.load(chartText);
    expect(chart.type).toBe('custom:lcards-chart');
    expect(chart.graph_span).toBe('24h');
    expect(chart.sources.map(src => src.buffer ?? 'raw')).toEqual(['raw', 'smoothed', 'smooth']);

    // Edit as YAML opens the code editor.
    await studio.getByRole('button', { name: 'Edit as YAML' }).click();
    await expect(studio.locator('lcards-processor-form lcards-yaml-editor .cm-editor')).toBeVisible();

    // Deleting a processor another one uses asks in an HA dialog, not the browser's confirm().
    page.on('dialog', d => { throw new Error(`native ${d.type()} dialog: ${d.message()}`); });
    await page.evaluate(() => {
        const d = document.querySelector('home-assistant').shadowRoot.getElementById('lcards-test-studio');
        d._workingConfig = { ...d._workingConfig, processing: { base: { type: 'round' }, top: { type: 'round', input_source: 'base' } } };
    });
    await studio.locator('lcards-processor-tree-editor .node').first().click();
    await studio.getByRole('button', { name: 'Delete' }).click();
    // (the ha-dialog host has no box of its own; its buttons do)
    const confirmDelete = page.locator('ha-dialog', { hasText: 'uses it as input' }).getByRole('button', { name: 'Delete' });
    await expect(confirmDelete).toBeVisible();
    await confirmDelete.click();
    await expect.poll(async () => Object.keys((await studioConfig(page)).processing)).toEqual(['top']);
    expect((await studioConfig(page)).processing.top.input_source).toBeUndefined();

    // A pipeline error (a cycle) is reported from the real ProcessorManager.
    await page.evaluate(() => {
        const d = document.querySelector('home-assistant').shadowRoot.getElementById('lcards-test-studio');
        d._workingConfig = { ...d._workingConfig, processing: { a: { type: 'round', input_source: 'b' }, b: { type: 'round', input_source: 'a' } } };
    });
    await expect.poll(() => studio.locator('lcards-processor-tree-editor lcards-message[type="error"]').evaluateAll(els => els.map(e => e.message).join(' ')))
        .toMatch(/Circular dependency/);

    await closeStudio(page);
    await removeEditor(page);
    expect(errors).toEqual([]);
});

test('data source studio: history preload off writes enabled: false; a new source shows no errors before input', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    let studio = await openStudio(page, { config: { entity: 'input_number.lcards_test_value' } });
    await studio.getByRole('tab', { name: 'History & Timing' }).click();
    await studio.locator('ha-selector').filter({ hasText: 'Preload history' }).locator('ha-switch').click();
    await expect.poll(async () => (await studioConfig(page)).history).toEqual({ enabled: false });
    await closeStudio(page);

    studio = await openStudio(page, { mode: 'add' });
    await expect(studio.getByText('Entity is required')).toHaveCount(0);
    await studio.locator('.tab-content ha-selector').first().locator('input').fill('lab');
    await expect(studio.getByText('Entity is required')).toBeVisible();
    await closeStudio(page);
    await removeEditor(page);
    expect(errors).toEqual([]);
});

test('data source studio: a new source previews its entity\'s history (no attribute placeholder in the config)', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    await client.callService('input_number', 'set_value', { entity_id: 'input_number.lcards_test_value', value: 42 });
    const studio = await openStudio(page, { mode: 'add' });
    // As a user does: pick the entity on the Source tab, then open Processing.
    await page.evaluate(() => document.querySelector('home-assistant').shadowRoot.getElementById('lcards-test-studio')
        ._updateConfig('entity', 'input_number.lcards_test_value'));
    expect((await studioConfig(page)).attribute).toBeUndefined();
    await studio.getByRole('tab', { name: 'Processing' }).click();
    const preview = studio.locator('lcards-processor-preview');
    await expect.poll(() => preview.evaluate(el => el._history?.points?.length ?? -1), { timeout: 20_000 }).toBeGreaterThan(0);
    await closeStudio(page);
    await removeEditor(page);
    expect(errors).toEqual([]);
});

test('data source studio: a long pipeline scrolls, so every processor is reachable', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    await page.setViewportSize({ width: 1280, height: 800 });
    const processing = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`p${i}`, { type: 'round', precision: i % 3 }]));
    const studio = await openStudio(page, { config: { entity: 'input_number.lcards_test_value', processing } });
    await studio.getByRole('tab', { name: 'Processing' }).click();
    await expect(studio.locator('lcards-processor-preview .chart canvas').first()).toBeVisible({ timeout: 20_000 });
    // What a user can reach: after wheeling down over the dialog (a wheel can't
    // scroll an overflow: hidden box, unlike scrollIntoView), the element lies inside
    // the dialog's visible area.
    const contentBox = () => page.evaluate(() => {
        const r = document.querySelector('home-assistant').shadowRoot.getElementById('lcards-test-studio')
            .shadowRoot.querySelector('.tab-content').getBoundingClientRect();
        return { top: r.top, bottom: r.bottom, x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    const box = await contentBox();
    await page.mouse.move(box.x, box.y);
    for (let i = 0; i < 6; i++) await page.mouse.wheel(0, 600);
    await page.waitForTimeout(300);
    const inView = async (locator) => {
        const b = await locator.boundingBox();
        return !!b && b.y >= box.top - 1 && b.y + b.height <= box.bottom + 1;
    };
    const last = studio.locator('lcards-processor-tree-editor .node').last();
    // At the bottom: the form's actions and the end of the tree are on screen.
    expect(await inView(studio.getByRole('button', { name: 'Delete' }))).toBe(true);
    expect(await inView(last)).toBe(true);
    await last.click();
    await expect(last).toHaveClass(/selected/);
    // The form's actions at the bottom are reachable too.
    await studio.getByRole('button', { name: 'Delete' }).click();
    await expect(studio.locator('lcards-processor-tree-editor .node')).toHaveCount(7);
    await closeStudio(page);
    await removeEditor(page);
    expect(errors).toEqual([]);
});

/**
 * Main Engineering (UI consistency B1): each sub-tab renders its tool, the data
 * source browser opens on the studio shell, and deleting a source other cards use
 * asks in an HA dialog.
 */
async function openMainEngineering(page, config) {
    await mountEditor(page, 'lcards-button', config);
    const editor = page.locator('#lcards-test-editor');
    await editor.getByRole('tab', { name: /Main Engineering/ }).dispatchEvent('click');
    return editor;
}

test('Main Engineering: every sub-tab renders its tool', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    const editor = await openMainEngineering(page, { type: 'custom:lcards-button', entity: 'input_boolean.lcards_test_toggle', preset: 'lozenge' });
    for (const [tab, tag] of [
        ['Data Sources', 'lcards-datasource-editor-tab'], ['Rules', 'lcards-rules-dashboard'],
        ['Theme', 'lcards-card-theme-tab'], ['Provenance', 'lcards-provenance-tab'],
        ['Templates', 'lcards-template-evaluation-tab'],
    ]) {
        await editor.getByRole('tab', { name: tab, exact: true }).dispatchEvent('click');
        await expect(editor.locator(tag), tab).toHaveCount(1);
    }
    // Only the active sub-tab is rendered.
    await expect(editor.locator('lcards-datasource-editor-tab')).toHaveCount(0);
    await removeEditor(page);
    expect(errors).toEqual([]);
});

test('Main Engineering: the data source browser opens on the studio shell and shows a source', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    await page.evaluate(() => window.lcards.core.dataSourceManager.createDataSource('me_probe',
        { entity: 'input_number.lcards_test_value', history: { enabled: false } }, 'other-card'));
    const editor = await openMainEngineering(page, { type: 'custom:lcards-button', entity: 'input_boolean.lcards_test_toggle', preset: 'lozenge' });
    // The launcher is the black inset card (the page background), with an icon heading.
    const launcher = editor.locator('lcards-datasource-editor-tab .launcher');
    await expect(launcher.locator('.launcher-head ha-icon')).toHaveAttribute('icon', 'mdi:database-search');
    expect(await launcher.evaluate(el => {
        const probe = document.createElement('div');
        probe.style.background = 'var(--primary-background-color)';
        el.parentNode.appendChild(probe);
        const want = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return getComputedStyle(el).backgroundColor === want;
    })).toBe(true);
    await editor.getByRole('button', { name: 'Browse sources' }).dispatchEvent('click');
    const browser = editor.locator('lcards-datasource-browser');
    const layout = browser.locator('.studio-layout');
    await expect(layout).toHaveCount(1);
    // The inset fills the dialog's fixed height, whatever the detail pane holds
    // (offsetHeight: layout size, unaffected by the dialog's opening scale).
    const height = () => layout.evaluate(el => el.offsetHeight);
    const empty = await height();
    expect(empty).toBeGreaterThan(await page.evaluate(() => window.innerHeight * 0.6));
    await browser.locator('.tree-node-content', { hasText: 'me_probe' }).first().dispatchEvent('click');
    await expect(browser.locator('.detail-header h3')).toHaveText('me_probe');
    expect(Math.abs(await height() - empty)).toBeLessThan(2);
    await browser.locator('ha-button[data-dialog="close"]').dispatchEvent('click');
    await expect(browser.locator('.studio-layout')).toHaveCount(0);
    await removeEditor(page);
    expect(errors).toEqual([]);
});

test('Main Engineering: deleting a source other cards use asks in an HA dialog', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    page.on('dialog', d => { throw new Error(`native ${d.type()} dialog: ${d.message()}`); });
    await page.evaluate(() => window.lcards.core.dataSourceManager.createDataSource('me_shared',
        { entity: 'input_number.lcards_test_value', history: { enabled: false } }, 'other-card'));
    const editor = await openMainEngineering(page, { type: 'custom:lcards-button', entity: 'input_boolean.lcards_test_toggle', preset: 'lozenge',
        data_sources: { me_shared: { entity: 'input_number.lcards_test_value' } } });
    const item = editor.locator('lcards-card-datasources-list lcards-form-section', { hasText: 'me_shared' });
    await item.getByText('me_shared').first().dispatchEvent('click');
    await item.getByRole('button', { name: 'Remove' }).dispatchEvent('click');
    const cancel = page.locator('ha-dialog', { hasText: 'Other cards use it' }).getByRole('button', { name: 'Cancel' });
    await expect(cancel).toBeVisible();
    await cancel.click();
    // Cancelled: the source stays in the config.
    expect(await editor.evaluate(el => Object.keys(el.config.data_sources))).toEqual(['me_shared']);
    await removeEditor(page);
    expect(errors).toEqual([]);
});

/**
 * Rules tab (B2): the shared launcher, HA dialogs for details, add/edit and
 * delete; the old lcards-dialog wrapper is gone.
 */
const RULE_CARD = { type: 'custom:lcards-button', id: 'test_attr_rule', preset: 'lozenge', rules: [{
    id: 'test-attr-rule',
    when: { entity_attr: 'input_number.lcards_test_value', attribute: 'max', above: 150 },
    apply: { overlays: { test_attr_rule: { style: { card: { color: { background: '#cc0000' } } } } } },
}] };

async function openRulesTab(page) {
    const errors = await openDashboard(page, 'rules');
    page.on('dialog', d => { throw new Error(`native ${d.type()} dialog: ${d.message()}`); });
    const editor = await openMainEngineering(page, RULE_CARD);
    await editor.getByRole('tab', { name: 'Rules', exact: true }).dispatchEvent('click');
    const dash = editor.locator('lcards-rules-dashboard');
    await expect(dash.locator('.launcher')).toBeVisible();
    return { errors, editor, dash };
}
const editorRules = (page) => page.evaluate(() =>
    document.querySelector('home-assistant').shadowRoot.getElementById('lcards-test-editor').config.rules ?? []);

test("Rules: the launcher counts rules; this card's rules edit as YAML, others' are read-only", async ({ page }) => {
    const { errors, dash } = await openRulesTab(page);
    await expect(dash.locator('.launcher-stats')).toContainText('1 targeting this card');
    await expect(dash.locator('.rules-table tr', { hasText: 'test-attr-rule' }).first()).toBeVisible();

    // Another card's rule: read-only YAML, no engine keys.
    await dash.getByText('All rules on this page').first().dispatchEvent('click');
    await dash.locator('tr', { hasText: 'test-js-rule' }).getByRole('button', { name: 'View rule' }).click();
    const dialog = dash.locator('ha-dialog.rule-details');
    const yamlEditor = dialog.locator('lcards-yaml-editor');
    expect(await yamlEditor.evaluate(el => el.readOnly)).toBe(true);
    const viewed = yaml.load(await yamlEditor.evaluate(el => el.value));
    expect(viewed.id).toBe('test-js-rule');
    expect(Object.keys(viewed).filter(k => k.startsWith('_'))).toEqual([]);
    await dialog.locator('ha-button[data-dialog="close"]').click();
    await expect(dialog).toHaveCount(0);

    // This card's rule: edit the whole rule as YAML; Save takes what was just typed.
    await dash.locator('.rules-table tr', { hasText: 'test-attr-rule' }).first().getByRole('button', { name: 'Edit as YAML' }).click();
    expect(await yamlEditor.evaluate(el => el.readOnly)).toBe(false);
    expect(await yamlEditor.evaluate(el => Object.keys(el.schema.properties.apply.properties.overlays.properties)))
        .toEqual(expect.arrayContaining(['test_attr_rule']));
    await yamlEditor.locator('.cm-content').click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type('\npriority: 7');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toHaveCount(0);
    expect((await editorRules(page))[0].priority).toBe(7);
    // The engine runs the saved version until the card is saved, and the row says so.
    await expect(dash.locator('.rules-table tr', { hasText: 'test-attr-rule' }).first().locator('.pending'))
        .toHaveText('Changed: applies when you save');
    await removeEditor(page);
    expect(errors).toEqual([]);
});

test('Rules: a new rule shows in the list at once', async ({ page }) => {
    const { errors, dash } = await openRulesTab(page);
    await dash.getByRole('button', { name: 'Add rule' }).click();
    const ruleDialog = dash.locator('lcards-rule-editor-dialog');
    await ruleDialog.getByRole('textbox', { name: 'Rule ID' }).fill('test-new-rule');
    await ruleDialog.getByRole('button', { name: 'Start with test_attr_rule' }).click();
    await ruleDialog.locator('lcards-yaml-editor .cm-content').click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type('text:\n  label:\n    content: NEW');
    await ruleDialog.getByRole('button', { name: 'Create rule' }).click(); // right away: Save flushes the YAML
    await expect(ruleDialog.locator('ha-dialog')).toHaveCount(0);
    const rules = await editorRules(page);
    expect(rules.find(r => r.id === 'test-new-rule')?.apply?.overlays?.test_attr_rule?.text?.label?.content).toBe('NEW');
    await expect(dash.locator('.launcher-stats')).toContainText('2 targeting this card');
    await expect(dash.locator('.rules-table tr', { hasText: 'test-new-rule' }).first()).toBeVisible();
    await removeEditor(page);
    expect(errors).toEqual([]);
});

test('Rules: "Start with this card" on a card without an id asks for one and sets it', async ({ page }) => {
    const errors = await openDashboard(page, 'rules');
    page.on('dialog', d => { throw new Error(`native ${d.type()} dialog: ${d.message()}`); });
    const editor = await openMainEngineering(page, { type: 'custom:lcards-button', entity: 'input_boolean.lcards_test_toggle', preset: 'lozenge' });
    await editor.getByRole('tab', { name: 'Rules', exact: true }).dispatchEvent('click');
    const dash = editor.locator('lcards-rules-dashboard');
    await dash.getByRole('button', { name: 'Add rule' }).click();
    const apply = dash.locator('lcards-rule-apply-editor');
    await apply.getByRole('button', { name: 'Start with this card' }).click();
    const prompt = page.locator('ha-dialog', { hasText: 'Rules target cards by id' });
    await expect(prompt.getByRole('textbox')).toHaveValue('lcards_test_toggle');
    await prompt.getByRole('button', { name: 'Set id' }).click();
    await expect.poll(() => editor.evaluate(el => el.config.id)).toBe('lcards_test_toggle');
    await expect(apply.locator('lcards-yaml-editor .cm-content')).toContainText('lcards_test_toggle:');
    expect(await apply.locator('lcards-yaml-editor').evaluate(el => Object.keys(el.schema.properties.overlays.properties)))
        .toContain('lcards_test_toggle');
    await dash.locator('lcards-rule-editor-dialog').getByRole('button', { name: 'Cancel' }).click();
    await removeEditor(page);
    expect(errors).toEqual([]);
});

test('Rules: Add rule opens the rule editor in an HA dialog; only the ID is required', async ({ page }) => {
    const { errors, dash } = await openRulesTab(page);
    expect(await page.evaluate(() => customElements.get('lcards-dialog'))).toBeUndefined();
    const ruleDialog = dash.locator('lcards-rule-editor-dialog');
    for (let round = 0; round < 2; round++) { // reopens after Cancel
        await dash.getByRole('button', { name: 'Add rule' }).click();
        await expect(ruleDialog.locator('ha-dialog')).toHaveAttribute('header-title', 'Add Rule');
        const required = await ruleDialog.evaluate(el => [...el.shadowRoot.querySelectorAll('.identity-grid ha-selector, .identity-right ha-selector')]
            .filter(s => s.selector?.text || s.selector?.number).map(s => [s.label, s.required]));
        expect(required).toEqual([['Rule ID', true], ['Name (optional)', false], ['Priority', false]]);
        await ruleDialog.getByRole('button', { name: 'Cancel' }).click();
        await expect(ruleDialog.locator('ha-dialog')).toHaveCount(0);
    }
    // The editor around it is still open.
    await expect(dash.locator('.launcher')).toBeVisible();
    await removeEditor(page);
    expect(errors).toEqual([]);
});

test('Rules: deleting a rule asks in an HA dialog; Cancel keeps it, Delete removes it', async ({ page }) => {
    const { errors, dash } = await openRulesTab(page);
    const confirm = page.locator('ha-dialog', { hasText: "removed from this card's config" });
    await dash.getByRole('button', { name: 'Delete rule' }).first().click();
    // A destructive confirm focuses Cancel (HA's dialog box), in HA's footer
    await expect(confirm.locator(':scope > ha-dialog-footer ha-button[slot="secondaryAction"]')).toHaveText('Cancel');
    await expect.poll(() => page.evaluate(() => {
        let el = document.activeElement;
        while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
        return el?.closest?.('ha-button')?.textContent?.trim()
            ?? (el?.getRootNode?.().host?.closest?.('ha-button')?.textContent?.trim());
    })).toBe('Cancel');
    await confirm.getByRole('button', { name: 'Cancel' }).click();
    expect((await editorRules(page)).map(r => r.id)).toEqual(['test-attr-rule']);
    await dash.getByRole('button', { name: 'Delete rule' }).first().click();
    await confirm.getByRole('button', { name: 'Delete' }).click();
    await expect.poll(async () => (await editorRules(page)).length).toBe(0);
    // Still running until the card is saved: listed as removed, with no edit buttons.
    await dash.getByText('All rules on this page').first().dispatchEvent('click');
    const removedRow = dash.locator('.rules-table tr', { hasText: 'test-attr-rule' }).first();
    await expect(removedRow.locator('.pending')).toHaveText('Removed: applies when you save');
    await expect(removedRow.getByRole('button', { name: 'Edit rule' })).toHaveCount(0);
    await removeEditor(page);
    expect(errors).toEqual([]);
});

test("Rules: Apply is the LCARdS YAML editor; it starts with this card and completes the card's keys", async ({ page }) => {
    const { errors, dash } = await openRulesTab(page);
    await dash.getByRole('button', { name: 'Add rule' }).click();
    const apply = dash.locator('lcards-rule-editor-dialog lcards-rule-apply-editor');
    await apply.getByRole('button', { name: 'Start with test_attr_rule' }).click();
    const yamlEditor = apply.locator('lcards-yaml-editor');
    await expect(yamlEditor.locator('.cm-content')).toContainText('test_attr_rule:');
    // The schema knows this card's patch keys.
    expect(await yamlEditor.evaluate(el => Object.keys(el.schema.properties.overlays.properties.test_attr_rule.properties)))
        .toEqual(expect.arrayContaining(['style', 'text']));
    // Ctrl+Space under the card's key lists its settings.
    await yamlEditor.locator('.cm-content').click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type('tex');
    await page.keyboard.press('Control+Space');
    await expect(yamlEditor.locator('.cm-tooltip-autocomplete')).toContainText('text');
    await page.keyboard.press('Escape');
    // Typed YAML reaches the rule (after the editor's typing pause).
    await page.keyboard.type('t:\n  label:\n    content: RED ALERT');
    await expect.poll(() => apply.evaluate(el => el.value?.overlays?.test_attr_rule?.text?.label?.content), { timeout: 10_000 })
        .toBe('RED ALERT');
    await dash.locator('lcards-rule-editor-dialog').getByRole('button', { name: 'Cancel' }).click();
    await removeEditor(page);
    expect(errors).toEqual([]);
});

/**
 * Templates tab and sandbox (B3): one row per field with its live result,
 * the sandbox on the card's context with completion, test values and Save to field.
 */
const TPL_CARD = { type: 'custom:lcards-button', id: 'tpl_card', entity: 'input_number.lcards_test_value', preset: 'lozenge',
    variables: { unit: 'kW' },
    text: {
        label: { content: 'Value {entity.state} {variables.unit}', show: true },
        name: { content: '[[[ return variables.unit + "!" ]]]', show: true },
        state: { content: '{{ states("input_boolean.lcards_test_toggle") }}', show: true },
    },
    style: { card: { color: { background: { default: '{colors.text.onDark}' } } } } };

async function openTemplatesTab(page) {
    const errors = await openDashboard(page, 'cards');
    page.on('dialog', d => { throw new Error(`native ${d.type()} dialog: ${d.message()}`); });
    const editor = await openMainEngineering(page, TPL_CARD);
    await editor.getByRole('tab', { name: 'Templates', exact: true }).dispatchEvent('click');
    const tab = editor.locator('lcards-template-evaluation-tab');
    await expect(tab.locator('.launcher')).toBeVisible();
    return { errors, editor, tab };
}
const fieldRow = (tab, path) => tab.locator('.field', { has: tab.page().locator('.path', { hasText: new RegExp(`^${path.replace(/[.[\]]/g, '\\$&')}$`) }) });

test('Templates: one row per field with its live result (variables, JavaScript, Jinja2); mistakes flagged', async ({ page }) => {
    const { errors, tab } = await openTemplatesTab(page);
    await expect(tab.locator('.field')).toHaveCount(4);
    await expect(fieldRow(tab, 'text.label.content').locator('.result .value')).toHaveText(/^Value \S+ kW$/);
    await expect(fieldRow(tab, 'text.name.content').locator('.result .value')).toHaveText('kW!');
    await expect(fieldRow(tab, 'text.state.content').locator('.result .value')).toHaveText(/^(on|off)$/);
    await expect(fieldRow(tab, 'style.card.color.background.default').locator('.mistake')).toContainText('Missing the theme: prefix');
    await removeEditor(page);
    expect(errors).toEqual([]);
});

test("Templates: Open in sandbox loads the whole field on the card's entity; Save to field writes it", async ({ page }) => {
    const { errors, editor, tab } = await openTemplatesTab(page);
    await fieldRow(tab, 'text.label.content').getByRole('button', { name: 'Open in sandbox' }).click();
    const sandbox = tab.locator('lcards-template-sandbox');
    await expect(sandbox.locator('ha-dialog')).toHaveAttribute('header-title', 'Template: text.label.content');
    await expect(sandbox.locator('lcards-template-editor .cm-content')).toHaveText('Value {entity.state} {variables.unit}');
    await expect(sandbox.locator('.result .value')).toHaveText(/^Value \S+ kW$/);
    await expect(sandbox.locator('.result .status')).toContainText('Resolved');
    expect(await sandbox.evaluate(el => el._entityId)).toBe('input_number.lcards_test_value');
    await sandbox.locator('lcards-template-editor .cm-content').click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type(' OK');
    await sandbox.getByRole('button', { name: 'Save to text.label.content' }).click(); // right away: Save flushes
    await expect(sandbox.locator('ha-dialog')).toHaveCount(0);
    await expect.poll(() => editor.evaluate(el => el.config.text.label.content)).toBe('Value {entity.state} {variables.unit} OK');
    await removeEditor(page);
    expect(errors).toEqual([]);
});

test('Template sandbox: completion offers attributes, data sources and theme paths; test values stand in', async ({ page }) => {
    const { errors, tab } = await openTemplatesTab(page);
    await page.evaluate(() => window.lcards.core.dataSourceManager.createDataSource('tpl_ds',
        { entity: 'input_number.lcards_test_value', history: { enabled: false } }, 'other-card'));
    await tab.getByRole('button', { name: 'Open sandbox' }).click();
    const sandbox = tab.locator('lcards-template-sandbox');
    const cm = sandbox.locator('lcards-template-editor .cm-content');
    const popup = sandbox.locator('lcards-template-editor .cm-tooltip-autocomplete');
    await cm.click();
    // Every character reaches the editor (HA's one-key shortcuts, such as "e", don't take them)
    await page.keyboard.type('{entity.attributes.');
    await expect(cm).toHaveText('{entity.attributes.');
    await expect(popup).toContainText('max');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Delete');
    await page.keyboard.type('{ds:');
    await expect(popup).toContainText('tpl_ds');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Delete');
    await page.keyboard.type('{theme:');
    await expect(popup).toContainText('colors');
    await page.keyboard.press('Escape');
    // Escape closed the list only: the sandbox stays open
    await expect(popup).toHaveCount(0);
    await expect(sandbox.locator('ha-dialog')).toHaveCount(1);
    // Insert chips open completion too
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Delete');
    await sandbox.locator('.inserts').getByRole('button', { name: 'Variable', exact: true }).click();
    await expect(popup).toContainText('unit');
    await page.keyboard.press('Escape');

    // An example with test values: the data source is a test value
    await sandbox.evaluate(el => el._loadExample('datasource'));
    await expect(sandbox.locator('.result .value')).toHaveText('Core temperature: 87.5 °C');
    await expect(sandbox.locator('.used tr', { hasText: 'core_temp' }).locator('.src')).toHaveText('test');
    await removeEditor(page);
    expect(errors).toEqual([]);
});

test('Template sandbox: every example resolves', async ({ page }) => {
    const { errors, tab } = await openTemplatesTab(page);
    await tab.getByRole('button', { name: 'Open sandbox' }).click();
    const sandbox = tab.locator('lcards-template-sandbox');
    const ids = await sandbox.evaluate(el => Object.keys(el.constructor.EXAMPLES ?? {}).length
        ? Object.keys(el.constructor.EXAMPLES) : [...el.renderRoot.querySelectorAll('.examples ha-selector')].flatMap(s => s.selector.select.options.map(o => o.value)));
    expect(ids.length).toBeGreaterThan(10);
    for (const id of ids) {
        await sandbox.evaluate((el, id) => el._loadExample(id), id);
        await expect(sandbox.locator('.result .status'), id).toContainText(/^\s*Resolved\s/);
    }
    await removeEditor(page);
    expect(errors).toEqual([]);
});

/**
 * Provenance (B4a): the inspector reads the card rendered from the editor's
 * config (the preview), never another card on the page.
 */
test('Provenance: the tab reads the card rendered from this config; without one it shows nothing', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    const config = { type: 'custom:lcards-button', id: 'prov_preview', entity: 'input_boolean.lcards_test_toggle', preset: 'lozenge',
        style: { card: { color: { background: { active: 'theme:colors.ui.primary' } } } } };
    const editor = await openMainEngineering(page, config);
    await editor.getByRole('tab', { name: 'Provenance', exact: true }).dispatchEvent('click');
    const tab = editor.locator('lcards-provenance-tab');
    // No preview yet: nothing to inspect (the dashboard's own buttons are not this card)
    await expect.poll(() => tab.evaluate(el => el._provenance)).toBeNull();

    // A preview: a card mounted from the same config
    await page.evaluate((c) => {
        const ha = document.querySelector('home-assistant');
        const card = document.createElement('lcards-button');
        card.id = 'lcards-test-preview';
        card.setConfig(c);
        card.hass = ha.hass;
        ha.shadowRoot.appendChild(card);
    }, config);
    await expect.poll(() => tab.evaluate(async (el) => { await el._loadProvenance(); return el._provenance?.context?.card_id; })).toBe('prov_preview');
    const token = await tab.evaluate(el => el._provenance.theme_tokens['colors.ui.primary']);
    expect(token.used_by_fields).toContain('style.card.color.background.active');
    expect(token.resolution_chain[0].step).toMatch(/lookup|override/);
    await page.evaluate(() => document.querySelector('home-assistant').shadowRoot.getElementById('lcards-test-preview')?.remove());
    await removeEditor(page);
    expect(errors).toEqual([]);
});

test('Provenance: a field only a rule sets (height) shows in the tree while the rule matches', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    await client.callService('input_boolean', 'turn_off', { entity_id: 'input_boolean.lcards_test_toggle' });
    const config = { type: 'custom:lcards-button', id: 'prov_rule_card', entity: 'input_boolean.lcards_test_toggle', preset: 'lozenge',
        rules: [{ id: 'size-rule', when: { entity: 'input_boolean.lcards_test_toggle', state: 'on' },
            apply: { overlays: { prov_rule_card: { height: 120 } } } }] };
    const editor = await openMainEngineering(page, config);
    await page.evaluate((c) => {
        const ha = document.querySelector('home-assistant');
        const card = document.createElement('lcards-button');
        card.id = 'lcards-test-preview';
        card.setConfig(c);
        card.hass = ha.hass;
        ha.shadowRoot.appendChild(card);
    }, config);
    const tree = () => page.evaluate(() => document.querySelector('home-assistant').shadowRoot.getElementById('lcards-test-preview').getProvenance().config.tree);
    await client.callService('input_boolean', 'turn_on', { entity_id: 'input_boolean.lcards_test_toggle' });
    await expect.poll(async () => (await tree()).height?.__source).toBe('rules');
    await client.callService('input_boolean', 'turn_off', { entity_id: 'input_boolean.lcards_test_toggle' });
    await expect.poll(async () => (await tree()).height).toBeUndefined();
    await page.evaluate(() => document.querySelector('home-assistant').shadowRoot.getElementById('lcards-test-preview')?.remove());
    await removeEditor(page);
    expect(errors).toEqual([]);
});

/** Mount a card from `config` inside home-assistant, standing in for the editor's preview. */
const mountPreview = (page, config) => page.evaluate((c) => {
    const ha = document.querySelector('home-assistant');
    document.querySelector('home-assistant').shadowRoot.getElementById('lcards-test-preview')?.remove();
    const card = document.createElement(c.type.replace('custom:', ''));
    card.id = 'lcards-test-preview';
    card.setConfig(c);
    card.hass = ha.hass;
    ha.shadowRoot.appendChild(card);
}, config);
const removePreview = (page) => page.evaluate(() => document.querySelector('home-assistant').shadowRoot.getElementById('lcards-test-preview')?.remove());

async function openInspector(page, config) {
    const editor = await openMainEngineering(page, config);
    await mountPreview(page, config);
    await editor.getByRole('tab', { name: 'Provenance', exact: true }).dispatchEvent('click');
    const tab = editor.locator('lcards-provenance-tab');
    await expect(tab.locator('.launcher-stats')).toContainText('fields');
    await tab.getByRole('button', { name: 'Open inspector' }).click();
    const dialog = tab.locator('ha-dialog');
    await expect(dialog.locator('.studio-layout')).toBeVisible();
    return { editor, tab, dialog };
}

test('Provenance inspector: a field shows its value now and the trail (your config, the token chain)', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    await client.callService('input_boolean', 'turn_off', { entity_id: 'input_boolean.lcards_test_toggle' });
    const config = { type: 'custom:lcards-button', id: 'prov_insp', entity: 'input_boolean.lcards_test_toggle', preset: 'lozenge',
        style: { card: { color: { background: { active: 'theme:colors.ui.primary', inactive: '#333366' } } } } };
    const { dialog } = await openInspector(page, config);
    await expect(dialog).toHaveAttribute('header-title', 'Provenance: prov_insp');
    // Search narrows the tree to the field
    await dialog.locator('ha-input.search input').fill('background.active');
    await dialog.locator('.field-row[data-path="style.card.color.background.active"]').click();
    const trail = dialog.locator('.trail');
    await expect(trail.locator('.config-step.wins')).toContainText('Your config');
    await expect(trail.locator('.token-step')).toContainText('theme:colors.ui.primary');
    await expect(trail.locator('.token-step')).toContainText('Value on this card');
    await expect(dialog.locator('.now .swatch')).toHaveCount(1);
    // The token's own view, and back to the field from "Used by"
    // A state-keyed field: its value now is the branch that applies (the toggle is off: inactive)
    await dialog.locator('ha-input.search input').fill('');
    await dialog.locator('.field-row[data-path="style.card.color.background"]').click();
    await expect(dialog.locator('.runtime-step[data-layer="state"]')).toContainText('branch "inactive"');
    await expect(dialog.locator('.now .value')).toHaveText('#333366');
    await dialog.locator('.field-row[data-path="style.card.color.background.active"]').click();
    await trail.getByRole('button', { name: 'Open token' }).click();
    await expect(dialog.locator('.chain-step[data-step="lookup"]')).toHaveCount(1);
    await expect(dialog.locator('.chain-step[data-step="value"]')).toHaveCount(1);
    await dialog.locator('.uses').getByRole('button', { name: 'style.card.color.background.active' }).click();
    await expect(dialog.locator('.detail-title h3')).toHaveText('style.card.color.background.active');
    await dialog.locator('ha-button[data-dialog="close"]').click();
    await expect(dialog).toHaveCount(0);
    await removePreview(page);
    await removeEditor(page);
    expect(errors).toEqual([]);
});

test('Provenance inspector: live follows the card (a rule applying); paused holds until refresh', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    await client.callService('input_boolean', 'turn_off', { entity_id: 'input_boolean.lcards_test_toggle' });
    const config = { type: 'custom:lcards-button', id: 'prov_live', entity: 'input_boolean.lcards_test_toggle', preset: 'lozenge',
        rules: [{ id: 'live-rule', when: { entity: 'input_boolean.lcards_test_toggle', state: 'on' },
            apply: { overlays: { prov_live: { height: 140 } } } }] };
    const { dialog } = await openInspector(page, config);
    const heightRow = dialog.locator('.field-row[data-path="height"]');
    await expect(heightRow).toHaveCount(0);
    // Live: the rule applies and the field appears, without reopening
    await client.callService('input_boolean', 'turn_on', { entity_id: 'input_boolean.lcards_test_toggle' });
    await expect(heightRow).toHaveCount(1);
    await heightRow.click();
    await expect(dialog.locator('.rule-step')).toContainText('live-rule');
    // Paused: the rule stops, the view holds (and says it changed) until refresh
    await dialog.locator('ha-switch.live-switch').click();
    await client.callService('input_boolean', 'turn_off', { entity_id: 'input_boolean.lcards_test_toggle' });
    await expect(dialog.locator('ha-switch.live-switch')).toContainText('Paused (changed)');
    await expect(heightRow).toHaveCount(1);
    await dialog.getByRole('button', { name: 'Refresh' }).click();
    await expect(heightRow).toHaveCount(0);
    await removePreview(page);
    await removeEditor(page);
    expect(errors).toEqual([]);
});

/**
 * Theme (UI consistency B5b): a card editor's Theme tab lists that card's tokens
 * and opens the config panel's Theme Studio / Pack Explorer in a new browser tab;
 * the panel opens on the tab a ?tab= link names.
 */
test("Theme tab: the card's tokens with their values; links open the panel's Theme Studio and Pack Explorer", async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    const config = { type: 'custom:lcards-button', id: 'theme_tab', entity: 'input_boolean.lcards_test_toggle', preset: 'lozenge',
        style: { card: { color: { background: { active: 'theme:colors.ui.primary', inactive: '#333366' } } } } };
    const editor = await openMainEngineering(page, config);
    await mountPreview(page, config);
    await editor.getByRole('tab', { name: 'Theme', exact: true }).dispatchEvent('click');
    const tab = editor.locator('lcards-card-theme-tab');
    const row = tab.locator('.token[data-path="colors.ui.primary"]');
    await expect(row).toContainText('theme:colors.ui.primary');
    await expect(row).toContainText('style.card.color.background.active');
    await expect(row.locator('.swatch')).toHaveCount(1);
    // The full browser is no longer embedded in the editor
    await expect(editor.locator('lcards-theme-token-browser-tab')).toHaveCount(0);
    await page.evaluate(() => { window.__opened = []; window.open = (url) => { window.__opened.push(url); return null; }; });
    await tab.getByRole('button', { name: 'Open Theme Studio' }).click();
    await tab.getByRole('button', { name: 'Pack Explorer' }).click();
    expect(await page.evaluate(() => window.__opened)).toEqual(['/lcards-config?tab=theme', '/lcards-config?tab=packs']);
    await removePreview(page);
    await removeEditor(page);
    expect(errors).toEqual([]);
});

test('Config panel: ?tab= opens that tab (theme, packs)', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    for (const [name, label, tag] of [['theme', 'Theme Studio', 'lcards-theme-token-browser-tab'], ['packs', 'Pack Explorer', 'lcards-pack-explorer-tab']]) {
        await page.goto(`/lcards-config?tab=${name}`);
        const panel = page.locator('lcards-config-panel-impl');
        await expect(panel.locator(tag)).toBeAttached({ timeout: 20_000 });
        await expect(panel.getByRole('tab', { name: label })).toHaveAttribute('aria-selected', 'true');
        await settle(page, 800);
        await expect(panel.getByRole('tab', { name: label })).toHaveAttribute('aria-selected', 'true');
    }
    expect(errors).toEqual([]);
});

test('Theme Studio: alert lab mode is an ha-selector (no raw select); picking a mode shows its parameters', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    await page.goto('/lcards-config?tab=theme');
    const studio = page.locator('lcards-config-panel-impl lcards-theme-token-browser-tab');
    await expect(studio.locator('ha-selector').first()).toBeAttached({ timeout: 20_000 });
    expect(await studio.evaluate(el => el.shadowRoot.querySelectorAll('select').length)).toBe(0);
    await expect(studio.getByRole('tab', { name: 'LCARdS Alert Mode Lab' })).toHaveAttribute('aria-selected', 'true');
    // Green is the baseline: no parameters; red has them
    await studio.evaluate(el => el.shadowRoot.querySelector('ha-selector').dispatchEvent(
        new CustomEvent('value-changed', { detail: { value: 'green_alert' } })));
    await expect(studio.locator('.parameter-controls lcards-message')).toHaveCount(1);
    await studio.evaluate(el => el.shadowRoot.querySelector('ha-selector').dispatchEvent(
        new CustomEvent('value-changed', { detail: { value: 'red_alert' } })));
    await expect(studio.locator('.parameter-controls lcards-form-section').first()).toHaveJSProperty('header', 'Core Transform Parameters');
    // No emoji left in the studio's text
    const text = await studio.evaluate(el => el.shadowRoot.textContent);
    expect(text).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
    await page.evaluate(() => window.lcards.setAlertMode?.('green_alert'));
    expect(errors).toEqual([]);
});

test('Slider editor: direction buttons write the config; range presets are HA buttons', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    await mountEditor(page, 'lcards-slider', { type: 'custom:lcards-slider', entity: 'input_number.lcards_test_value' });
    const editor = page.locator('#lcards-test-editor');
    await editor.getByRole('tab', { name: 'Slider Track' }).dispatchEvent('click');
    const vis = editor.locator('lcards-slider-range-visualizer');
    await expect(vis).toBeAttached();
    await vis.evaluate(el => { el.closest('lcards-form-section').expanded = true; });
    expect(await vis.evaluate(el => el.shadowRoot.querySelectorAll('input, select, .preset-buttons button').length)).toBe(0);
    await vis.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await vis.locator('.direction-button', { hasText: 'Top→Bottom' }).click();
    await expect.poll(() => page.evaluate(() => {
        const c = document.querySelector('home-assistant').shadowRoot.getElementById('lcards-test-editor').config;
        return [c.style?.track?.orientation, c.style?.track?.invert_fill];
    })).toEqual(['vertical', true]);
    await vis.getByRole('button', { name: 'Match ranges' }).click();
    await removeEditor(page);
    expect(errors).toEqual([]);
});

/**
 * Studios (UI consistency B6): each studio's inset keeps one height on every tab
 * (flexcontent; no per-studio heights), and the footers match.
 */
const STUDIOS = [
    ['MSD', 'lcards-msd-card', EDITORS[5][1], '_openMsdStudio', 'lcards-msd-studio-dialog'],
    ['Chart', 'lcards-chart', EDITORS[3][1], '_openChartStudio', 'lcards-chart-studio-dialog'],
    ['Data Grid', 'lcards-data-grid', EDITORS[4][1], '_openConfigurationStudio', 'lcards-data-grid-studio-dialog-v4'],
    ['Layout', 'lcards-layout-card', { type: 'custom:lcards-layout-card', cards: [] }, '_openStudio', 'lcards-layout-studio-dialog'],
];

async function openCardStudio(page, tag, config, method, dialogTag) {
    await mountEditor(page, tag, config);
    await page.evaluate(async (method) => {
        const editor = document.querySelector('home-assistant').shadowRoot.getElementById('lcards-test-editor');
        await editor.updateComplete;
        await editor[method]();
    }, method);
    const dialog = page.locator(dialogTag);
    await expect(dialog.locator('.studio-layout').first()).toBeVisible({ timeout: 20_000 });
    return dialog;
}
const removeStudio = (page, dialogTag) => page.evaluate((t) => {
    const ha = document.querySelector('home-assistant').shadowRoot;
    ha.querySelectorAll(t).forEach(d => d.remove());
}, dialogTag);

for (const [name, tag, config, method, dialogTag] of STUDIOS) {
    test(`${name} studio: the inset keeps one height on every tab; footer Cancel then brand Save`, async ({ page }) => {
        const errors = await openDashboard(page, 'cards');
        const dialog = await openCardStudio(page, tag, config, method, dialogTag);
        await expect(dialog.locator('ha-dialog').first()).toHaveAttribute('flexcontent', '');
        const tabs = dialog.locator('.config-panel ha-tab-group').first().locator('ha-tab-group-tab');
        const heights = [];
        for (let i = 0; i < await tabs.count(); i++) {
            await tabs.nth(i).dispatchEvent('click');
            await settle(page, 500);
            heights.push(Math.round((await dialog.locator('.studio-layout').first().boundingBox()).height));
        }
        expect(new Set(heights).size, `heights ${heights}`).toBe(1);
        // Footer: HA's ha-dialog-footer; the last two buttons are Cancel (plain, secondaryAction)
        // and Save (brand, primaryAction)
        const footer = dialog.locator('ha-dialog').first().locator(':scope > [slot="footer"]');
        await expect(footer).toHaveJSProperty('localName', 'ha-dialog-footer');
        const buttons = footer.locator(':scope > ha-button'); // not the .footer-start group
        const n = await buttons.count();
        await expect(buttons.nth(n - 2)).toHaveText('Cancel');
        await expect(buttons.nth(n - 2)).toHaveAttribute('slot', 'secondaryAction');
        await expect(buttons.nth(n - 2)).toHaveAttribute('appearance', 'plain');
        await expect(buttons.nth(n - 1)).toHaveAttribute('slot', 'primaryAction');
        await expect(buttons.nth(n - 1)).toHaveAttribute('variant', 'brand');
        await expect(buttons.nth(n - 1).locator('ha-icon')).toHaveAttribute('icon', 'mdi:check');
        await removeStudio(page, dialogTag);
        await removeEditor(page);
        expect(errors).toEqual([]);
    });
}

test('MSD studio: Documentation and Reset sit at the start of the footer', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    const [, tag, config, method, dialogTag] = STUDIOS[0];
    const dialog = await openCardStudio(page, tag, config, method, dialogTag);
    const footer = dialog.locator('ha-dialog').first().locator(':scope > [slot="footer"]');
    const box = async (name) => (await footer.getByRole('button', { name }).boundingBox());
    const [docs, reset, cancel] = [await box('Documentation'), await box('Reset'), await box('Cancel')];
    const footerBox = await footer.boundingBox();
    expect(docs.x - footerBox.x).toBeLessThan(40);
    // A gap between the start group (Documentation, Reset) and Cancel
    expect(cancel.x - (reset.x + reset.width)).toBeGreaterThan(100);
    await removeStudio(page, dialogTag);
    await removeEditor(page);
    expect(errors).toEqual([]);
});

test('Config panel: every tab\'s text uses the panel font (the theme\'s body font), not the page\'s Roboto', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    for (const [name, tag] of [
        ['helpers', 'lcards-form-section'], ['connectivity', 'lcards-connectivity-tab'], ['sounds', 'lcards-sound-config-tab'],
        ['users', 'lcards-users-devices-tab'], ['packs', 'lcards-pack-explorer-tab'], ['storage', 'lcards-storage-explorer-tab'],
    ]) {
        await page.goto(`/lcards-config?tab=${name}`);
        const panel = page.locator('lcards-config-panel-impl');
        await expect(panel.locator(tag).first()).toBeAttached({ timeout: 20_000 });
        await settle(page);
        const { host, off } = await panel.evaluate((el) => {
            const first = (node) => getComputedStyle(node).fontFamily.split(',')[0].replace(/["']/g, '').trim();
            const host = first(el);
            const code = first(document.body.appendChild(Object.assign(document.createElement('code'), { style: 'font-family: var(--ha-font-family-code)' })));
            // Text that sets its own font on purpose: the LCARS banner, font previews, code
            const SKIP = '.banner-title, .banner-version, .preview, .font-sample, ha-code-editor, .mono, .entity-id, .helper-entity-id, .field-value';
            const off = [];
            const walk = (root) => {
                for (const node of root.children) {
                    if (node.matches(SKIP)) continue;
                    const text = [...node.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join('').trim();
                    const rect = node.getBoundingClientRect();
                    if (text && rect.width && rect.height) {
                        const f = first(node);
                        if (f !== host && f !== code && f !== 'monospace') off.push(`${node.tagName.toLowerCase()}.${node.className}: ${text.slice(0, 30)} (${f})`);
                    }
                    if (node.shadowRoot) walk(node.shadowRoot);
                    walk(node);
                }
            };
            walk(el.shadowRoot);
            return { host, off: off.slice(0, 10) };
        });
        expect(off, `${name}: text not in the panel font (${host})`).toEqual([]);
    }
    expect(errors).toEqual([]);
});

test('Config panel: Storage lists its keys on a fresh load; a key opens to its JSON; device keys stay collapsed', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    await page.goto('/lcards-config?tab=storage');
    const storage = page.locator('lcards-config-panel-impl lcards-storage-explorer-tab');
    const settings = storage.locator('lcards-form-section').first();
    await expect(settings).toHaveJSProperty('header', 'Settings', { timeout: 20_000 });
    await expect(storage.getByText('Integration not available')).toHaveCount(0);
    const rows = settings.locator('ha-expansion-panel.key-panel');
    await expect(rows.first()).toBeVisible();
    // Opening a key shows its value (expanded-changed carries detail.expanded)
    await rows.first().click({ position: { x: 80, y: 20 } });
    await expect(rows.first().locator('ha-code-editor')).toHaveCount(1);
    // Group rows render only while open (there can be thousands of _device_* keys)
    expect(await storage.evaluate(el => [...el.shadowRoot.querySelectorAll('lcards-form-section')]
        .filter(s => s.header !== 'Settings' && !s.expanded)
        .every(s => s.querySelectorAll('ha-expansion-panel').length === 0))).toBe(true);
    expect(errors).toEqual([]);
});

test('Config panel: Pack Explorer previews render real cards (preset, component, texture)', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    await page.goto('/lcards-config?tab=packs');
    const explorer = page.locator('lcards-config-panel-impl lcards-pack-explorer-tab');
    await expect(explorer.locator('.tree-node').first()).toBeAttached({ timeout: 20_000 });
    for (const type of ['preset', 'component', 'component-preset', 'texture_preset']) {
        const size = await explorer.evaluate(async (el, type) => {
            const find = (ns) => { for (const n of ns) { if (n.type === type) return n; const f = n.children && find(n.children); if (f) return f; } };
            el._handleNodeClick(find(el._treeData));
            await el.updateComplete;
            await new Promise(r => setTimeout(r, 800));
            const card = el.shadowRoot.querySelector('.preset-preview-frame > *');
            const r = card?.getBoundingClientRect();
            return card ? { w: r.width, h: r.height, rendered: (card.shadowRoot?.innerHTML.length ?? 0) > 200 } : null;
        }, type);
        expect(size, `${type}: preview card`).not.toBeNull();
        expect(size.w, `${type}: preview width`).toBeGreaterThan(50);
        expect(size.h, `${type}: preview height`).toBeGreaterThan(20);
        expect(size.rendered, `${type}: card rendered`).toBe(true);
    }
    expect(errors).toEqual([]);
});

test('Config panel: the selected tab sticks (click right after load, set from code, Welcome links)', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    await page.goto('/lcards-config');
    const panel = page.locator('lcards-config-panel-impl');
    await panel.waitFor({ state: 'attached', timeout: 20_000 });
    const selected = () => panel.evaluate(el => [...el.shadowRoot.querySelectorAll('ha-tab-group-tab')]
        .find(t => t.getAttribute('aria-selected') === 'true')?.getAttribute('value'));
    await panel.getByRole('tab', { name: /Sounds/ }).click();
    await settle(page);
    expect(await selected()).toBe('4');
    await panel.evaluate(el => { el._selectedTab = 3; });
    await settle(page);
    expect(await selected()).toBe('3');
    await panel.evaluate(el => { el._selectedTab = 0; });
    await settle(page, 800);
    await panel.evaluate(el => el.shadowRoot.querySelector('lcards-about-tab').dispatchEvent(
        new CustomEvent('lcards-navigate-tab', { detail: { tab: 1 }, bubbles: true, composed: true })));
    await settle(page);
    expect(await selected()).toBe('1');
    expect(errors).toEqual([]);
});

test('Layout studio: a new layout card shows the grid tools on a fresh page (overlay chunk loaded)', async ({ page }) => {
    const errors = await openDashboard(page, 'cards');
    // A fresh page: no layout view has been edited, so only the studio can load the overlay.
    expect(await page.evaluate(() => !!customElements.get('lcards-grid-edit-overlay'))).toBe(false);
    const [, tag, , method, dialogTag] = STUDIOS[3];
    const stub = { type: 'custom:lcards-layout-card', layout: { 'grid-template-columns': '1fr 1fr', 'grid-template-rows': 'auto' }, cards: [] };
    const dialog = await openCardStudio(page, tag, stub, method, dialogTag);
    expect(await page.evaluate(() => !!customElements.get('lcards-grid-edit-overlay'))).toBe(true);
    const overlay = dialog.locator('.canvas lcards-grid-edit-overlay');
    await expect.poll(() => overlay.evaluate(el => el.shadowRoot?.querySelectorAll('*').length ?? 0)).toBeGreaterThan(5);
    await removeStudio(page, dialogTag);
    await removeEditor(page);
    expect(errors).toEqual([]);
});

// HA ignores ONE lovelace_updated event per save. Adding a card through HA saves once,
// then the view saves again to give the card its grid-area: before the view waited
// for HA's event, the second event showed "Dashboard updated in another session".
test('layout view: adding a card to an area saves without the "another session" toast', async ({ page }) => {
    await page.addInitScript(() => {
        window.__toasts = [];
        document.addEventListener('hass-notification', (e) => window.__toasts.push(e.detail?.message ?? ''), true);
    });
    const errors = await openDashboard(page, 'layout');
    await page.goto(`/${TEST_DASHBOARD}/layout?edit=1`);
    await expect(page.locator('lcards-grid-edit-overlay')).toBeAttached({ timeout: 20_000 });
    await settle(page);
    const MARK = 'lcards add-card save test';
    const last = await page.evaluate(async (mark) => {
        const find = (root) => {
            for (const el of root.querySelectorAll('*')) {
                if (el.localName === 'lcards-layout-view') return el;
                if (el.shadowRoot) { const f = find(el.shadowRoot); if (f) return f; }
            }
            return null;
        };
        const v = find(document);
        const view = v.lovelace.config.views[v.index];
        const views = [...v.lovelace.config.views];
        views[v.index] = { ...view, cards: [...view.cards, { type: 'markdown', content: mark }] };
        v._pendingAddArea = 'main'; // what the area's "Add card" sets before HA's card picker saves
        await v.lovelace.saveConfig({ ...v.lovelace.config, views });
        await new Promise(r => setTimeout(r, 3000));
        const cards = v.lovelace.config.views[v.index].cards;
        const result = cards[cards.length - 1];
        // Clean up.
        const cleaned = [...v.lovelace.config.views];
        cleaned[v.index] = { ...cleaned[v.index], cards: cards.filter(c => c.content !== mark) };
        await v.lovelace.saveConfig({ ...v.lovelace.config, views: cleaned });
        return result;
    }, MARK);
    expect(last).toEqual({ type: 'markdown', content: MARK, view_layout: { 'grid-area': 'main' } });
    await settle(page);
    expect(await page.evaluate(() => window.__toasts.filter(t => /another session/i.test(t)))).toEqual([]);
    expect(errors).toEqual([]);
});

test('Layout studio: grid headers and toolbar sit outside the cells (reserved edit gutter)', async ({ page }, testInfo) => {
    const errors = await openDashboard(page, 'cards');
    const [, tag, , method, dialogTag] = STUDIOS[3];
    const stub = {
        type: 'custom:lcards-layout-card',
        layout: { 'grid-template-columns': '1fr 1fr', 'grid-template-rows': '80px 1fr', 'grid-template-areas': '"top top" "left right"' },
        cards: [],
    };
    const dialog = await openCardStudio(page, tag, stub, method, dialogTag);
    const overlay = dialog.locator('.canvas lcards-grid-edit-overlay');
    await expect.poll(() => overlay.evaluate(el => el.shadowRoot?.querySelectorAll('.area-overlay').length ?? 0)).toBe(3);
    await settle(page, 800);
    const geo = await overlay.evaluate((el) => {
        const r = (/** @type {Element} */ e) => e.getBoundingClientRect();
        const root = el.shadowRoot;
        const areas = [...root.querySelectorAll('.area-overlay')].map(r);
        return {
            areaTop: Math.min(...areas.map(a => a.top)),
            areaLeft: Math.min(...areas.map(a => a.left)),
            colHeaderBottom: Math.max(...[...root.querySelectorAll('.col-header')].map(e => r(e).bottom)),
            rowHeaderRight: Math.max(...[...root.querySelectorAll('.row-header')].map(e => r(e).right)),
            barBottom: r(root.querySelector('.edit-bar')).bottom,
        };
    });
    expect(geo.colHeaderBottom).toBeLessThanOrEqual(geo.areaTop);
    expect(geo.rowHeaderRight).toBeLessThanOrEqual(geo.areaLeft);
    expect(geo.barBottom).toBeLessThanOrEqual(geo.areaTop);
    await page.screenshot({ path: testInfo.outputPath('layout-studio.png') });
    await removeStudio(page, dialogTag);
    await removeEditor(page);
    expect(errors).toEqual([]);
});

test('storage/get_many reads several global keys in one call, never user or device records (Fire tablet feedback, 2026-11-18)', async () => {
    const info = await client.call({ type: 'lcards/info' });
    expect(info.capabilities).toContain('storage_get_many');
    const DEVICE = 'lcards-test-getmany-device';
    await client.call({ type: 'lcards/storage/set', data: { lcards_test_many_a: 'a', lcards_test_many_b: 2 } });
    try {
        await withNonAdminUser(client, async (user) => {
            await user.call({ type: 'lcards/storage/device/set', device_id: DEVICE, data: { secret: 1 } });
            const keys = ['lcards_test_many_a', 'lcards_test_many_b', 'lcards_test_many_missing', `_device_${DEVICE}`, '_user_someone'];
            for (const caller of [user, client]) {
                const { values } = await caller.call({ type: 'lcards/storage/get_many', keys });
                expect(values).toEqual({
                    lcards_test_many_a: 'a',
                    lcards_test_many_b: 2,
                    lcards_test_many_missing: null,
                    [`_device_${DEVICE}`]: null,
                    _user_someone: null,
                });
            }
        });
    } finally {
        await client.call({ type: 'lcards/storage/delete_many', keys: ['lcards_test_many_a', 'lcards_test_many_b'] }).catch(() => {});
        await client.call({ type: 'lcards/storage/devices/clear', device_id: DEVICE }).catch(() => {});
    }
});

test('global storage is admin-only; a non-admin keeps their own user and device storage (D3a)', async () => {
    const DEVICE = 'lcards-test-nonadmin-device';
    await client.call({ type: 'lcards/storage/set', data: { lcards_test_admin_only: 'kept' } });
    try {
        await withNonAdminUser(client, async (user) => {
            const refused = async (message) => {
                await expect(user.call(message), JSON.stringify(message)).rejects.toThrow(/^unauthorized:/);
            };
            await refused({ type: 'lcards/storage/set', data: { lcards_test_admin_only: 'changed' } });
            await refused({ type: 'lcards/storage/delete', key: 'lcards_test_admin_only' });
            await refused({ type: 'lcards/storage/reset' });
            await refused({ type: 'lcards/storage/dump' });
            await refused({ type: 'lcards/storage/get' }); // the full store holds every user's settings
            await refused({ type: 'lcards/storage/get', key: '_user_someone' });

            // reading a global key, and the user's own and device scopes, still work
            expect((await user.call({ type: 'lcards/storage/get', key: 'lcards_test_admin_only' })).value).toBe('kept');
            await user.call({ type: 'lcards/storage/user/set', data: { lcards_test_pref: 1 } });
            expect((await user.call({ type: 'lcards/storage/user/get', key: 'lcards_test_pref' })).value).toBe(1);
            await user.call({ type: 'lcards/storage/user/delete', key: 'lcards_test_pref' });
            await user.call({ type: 'lcards/storage/device/set', device_id: DEVICE, data: { display_name: 'LCARdS test (non-admin)' } });
            expect((await user.call({ type: 'lcards/storage/device/get', device_id: DEVICE, key: 'display_name' })).value).toBe('LCARdS test (non-admin)');
        });
        expect((await client.call({ type: 'lcards/storage/get', key: 'lcards_test_admin_only' })).value).toBe('kept');
    } finally {
        await client.call({ type: 'lcards/storage/delete', key: 'lcards_test_admin_only' });
        await client.call({ type: 'lcards/storage/devices/clear', device_id: DEVICE }).catch(() => {});
    }
});

test('a device record follows the user signed in on it: the kiosk case (D3c)', async () => {
    const KIOSK = 'lcards-test-kiosk-device';
    const clear = () => client.call({ type: 'lcards/storage/devices/clear', device_id: KIOSK }).catch(() => {});
    const owner = async () => (await client.call({ type: 'lcards/storage/devices/get', device_id: KIOSK })).value.owner_user_id;
    await clear();
    try {
        const admin = await client.call({ type: 'auth/current_user' });
        // an admin sets the tablet up first: the heartbeat registers it, owned by the admin
        await client.call({ type: 'lcards/storage/device/set', device_id: KIOSK, data: { display_name: 'LCARdS test kiosk' } });
        expect(await owner()).toBe(admin.id);

        await withNonAdminUser(client, async (kiosk, kioskId) => {
            const refused = async (who, message) => {
                await expect(who.call(message), JSON.stringify(message)).rejects.toThrow(/^unauthorized:/);
            };
            // the kiosk user signs in on it: reading the admin's record is refused until
            // their heartbeat writes, which makes them the owner (owner_user_id in data is ignored)
            await refused(kiosk, { type: 'lcards/storage/device/get', device_id: KIOSK });
            await kiosk.call({ type: 'lcards/storage/device/set', device_id: KIOSK, data: { last_seen: 'now', owner_user_id: admin.id } });
            expect(await owner()).toBe(kioskId);
            expect((await kiosk.call({ type: 'lcards/storage/device/get', device_id: KIOSK })).value)
                .toMatchObject({ display_name: 'LCARdS test kiosk', last_seen: 'now', owner_user_id: kioskId });
            expect((await kiosk.call({ type: 'lcards/storage/get', key: `_device_${KIOSK}` })).value.last_seen).toBe('now');

            // the admin still reads it, and editing its settings leaves the kiosk user the owner
            expect((await client.call({ type: 'lcards/storage/device/get', device_id: KIOSK })).value.display_name).toBe('LCARdS test kiosk');
            await client.call({ type: 'lcards/storage/device/set', device_id: KIOSK, data: { lcards_test_volume: 0.5 } });
            expect(await owner()).toBe(kioskId);
            expect((await client.call({ type: 'lcards/storage/devices/list' })).devices[KIOSK].owner_user_id).toBe(kioskId);

            // a third user who is not signed in on it cannot read it, by either command
            await withNonAdminUser(client, async (other) => {
                await refused(other, { type: 'lcards/storage/device/get', device_id: KIOSK });
                await refused(other, { type: 'lcards/storage/get', key: `_device_${KIOSK}` });
            }, 'lcards_test_nonadmin2');

            // an admin can hand it to a user outright
            await client.call({ type: 'lcards/storage/devices/set', device_id: KIOSK, data: { owner_user_id: admin.id } });
            await refused(kiosk, { type: 'lcards/storage/device/get', device_id: KIOSK });
        });
    } finally {
        await clear();
    }
});

test('scoped set with replace: true replaces a map instead of deep-merging it (D3b S1)', async () => {
    const DEVICE = 'lcards-test-replace-device';
    const info = await client.call({ type: 'lcards/info' });
    expect(info.capabilities).toEqual(expect.arrayContaining(['scoped_storage', 'scoped_storage_replace', 'own_user_reload']));
    try {
        await withNonAdminUser(client, async (user, userId) => {
            // own user: deep merge keeps the removed entry, replace drops it, sibling keys stay
            await user.call({ type: 'lcards/storage/user/set', data: { lcards_test_map: { a: 1, b: 2 }, lcards_test_keep: 1 } });
            await user.call({ type: 'lcards/storage/user/set', data: { lcards_test_map: { b: 2 } } });
            expect((await user.call({ type: 'lcards/storage/user/get', key: 'lcards_test_map' })).value).toEqual({ a: 1, b: 2 });
            await user.call({ type: 'lcards/storage/user/set', data: { lcards_test_map: { b: 2 } }, replace: true });
            expect((await user.call({ type: 'lcards/storage/user/get', key: 'lcards_test_map' })).value).toEqual({ b: 2 });
            expect((await user.call({ type: 'lcards/storage/user/get', key: 'lcards_test_keep' })).value).toBe(1);
            await user.call({ type: 'lcards/storage/user/set', data: { lcards_test_map: {} }, replace: true });
            expect((await user.call({ type: 'lcards/storage/user/get', key: 'lcards_test_map' })).value).toEqual({});

            // a device
            await user.call({ type: 'lcards/storage/device/set', device_id: DEVICE, data: { lcards_test_map: { a: 1, b: 2 } } });
            await user.call({ type: 'lcards/storage/device/set', device_id: DEVICE, data: { lcards_test_map: { b: 2 } }, replace: true });
            expect((await user.call({ type: 'lcards/storage/device/get', device_id: DEVICE, key: 'lcards_test_map' })).value).toEqual({ b: 2 });

            // admin, any user and any device
            await client.call({ type: 'lcards/storage/users/set', user_id: userId, data: { lcards_test_map: { a: 1 } }, replace: true });
            expect((await user.call({ type: 'lcards/storage/user/get', key: 'lcards_test_map' })).value).toEqual({ a: 1 });
            await client.call({ type: 'lcards/storage/devices/set', device_id: DEVICE, data: { lcards_test_map: { c: 3 } }, replace: true });
            expect((await user.call({ type: 'lcards/storage/device/get', device_id: DEVICE, key: 'lcards_test_map' })).value).toEqual({ c: 3 });
        });
    } finally {
        await client.call({ type: 'lcards/storage/devices/clear', device_id: DEVICE }).catch(() => {});
    }
});

test("a non-admin may relay reload_connection_config to their own sessions only (D3b CO1)", async () => {
    /** @type {any[]} */
    const events = [];
    const unsubscribe = await client.subscribe({ type: 'subscribe_events', event_type: 'lcards_event' }, (e) => events.push(e.data));
    try {
        await withNonAdminUser(client, async (user, userId) => {
            const refused = async (message) => {
                await expect(user.call({ type: 'lcards/fire_event', ...message }), JSON.stringify(message)).rejects.toThrow(/^unauthorized:/);
            };
            // what ConnectionOverlayService.saveConfig sends after an own-user save
            await user.call({
                type: 'lcards/fire_event', action: 'reload_connection_config',
                target_user_ids: [userId], data: { origin_device_id: 'lcards-test-origin' },
            });
            // anything wider stays admin-only
            await refused({ action: 'reload_connection_config' });                                       // everyone
            await refused({ action: 'reload_connection_config', target_user_ids: ['someone-else'] });
            await refused({ action: 'reload_connection_config', target_user_ids: [userId, 'someone-else'] });
            await refused({ action: 'reload_connection_config', target_user_ids: [userId], target_device_ids: ['any-device'] });
            await refused({ action: 'reload', target_user_ids: [userId] });
            await refused({ action: 'reload_connection_config', target_user_ids: [userId], data: { target_user_ids: ['someone-else'] } });
        });
        await expect.poll(() => events.filter(e => e.origin_device_id === 'lcards-test-origin').length).toBe(1);
        const [fired] = events.filter(e => e.origin_device_id === 'lcards-test-origin');
        expect(fired.action).toBe('reload_connection_config');
        expect(fired.target_user_ids).toHaveLength(1);
        expect(fired.target_device_ids).toBeUndefined();
        expect(events.filter(e => e.origin_device_id !== 'lcards-test-origin' && e.action === 'reload_connection_config')).toEqual([]);
    } finally {
        await unsubscribe();
    }
});

test('storage/delete_many removes the given keys with one call and leaves the rest', async () => {
    await client.call({ type: 'lcards/storage/set', data: { lcards_test_bulk_a: 1, lcards_test_bulk_b: 2, lcards_test_bulk_keep: 3 } });
    const result = await client.call({ type: 'lcards/storage/delete_many', keys: ['lcards_test_bulk_a', 'lcards_test_bulk_b', 'lcards_test_bulk_missing'] });
    expect(result).toEqual({ ok: true, removed: 2 });
    const { value } = await client.call({ type: 'lcards/storage/get' });
    expect(Object.keys(value).filter(k => k.startsWith('lcards_test_bulk_'))).toEqual(['lcards_test_bulk_keep']);
    await client.call({ type: 'lcards/storage/delete', key: 'lcards_test_bulk_keep' });
});

test('UIX theme styles: LCARdS cards opt out (the layout card too), other cards keep them (in an elbow and a layout card too), a card\'s own uix block applies', async ({ page }) => {
    const errors = await openDashboard(page, 'uix');
    await settle(page, 4000);
    /** Per card title or id: the length of the CSS UIX put in the card's shadow root, and where the card sits. */
    const read = () => page.evaluate(() => {
        const out = {};
        const cssOf = (/** @type {any} */ el) => {
            const node = el.shadowRoot?.querySelector(':scope > uix-node') ?? el.shadowRoot?.querySelector('uix-node');
            if (!node) return null;
            return [...(node.shadowRoot?.querySelectorAll('style') ?? []), ...node.querySelectorAll('style')].map((s) => s.textContent.trim().length).reduce((a, n) => a + n, 0);
        };
        const walk = (/** @type {any} */ root, /** @type {string} */ inside) => {
            for (const el of root.querySelectorAll('*')) {
                if (el.localName === 'hui-entities-card') out[`stock ${inside}`] = cssOf(el);
                if (el.localName === 'lcards-button' && el.config?.id) out[el.config.id] = { css: cssOf(el), outline: getComputedStyle(el).outlineColor };
                if (el.localName === 'lcards-elbow') out.elbow = cssOf(el);
                if (el.localName === 'lcards-layout-card') out.layout = cssOf(el);
                if (el.shadowRoot) walk(el.shadowRoot, el.localName === 'lcards-elbow' ? 'in elbow' : el.localName === 'lcards-layout-card' ? 'in layout card' : inside);
            }
        };
        walk(document, 'on the view');
        return out;
    });
    await expect.poll(async () => Object.keys(await read()).length, { timeout: 15_000 }).toBeGreaterThanOrEqual(6);
    await settle(page, 2000);
    const css = await read();
    // No UIX, or a theme without card styles: nothing to opt out of on this Home Assistant
    test.skip(!css['stock on the view'], 'the active theme has no UIX card styles');
    // Other people's cards keep the theme's styles, wherever they sit
    expect(css['stock in elbow']).toBe(css['stock on the view']);
    expect(css['stock in layout card']).toBe(css['stock on the view']);
    // LCARdS leaf cards carry none of them
    expect(css.uix_plain.css).toBe(0);
    expect(css.elbow).toBe(0);
    expect(css.layout).toBe(0);
    // ...but a card's own uix: block is applied
    expect(css.uix_own.css).toBeGreaterThan(0);
    expect(css.uix_own.css).toBeLessThan(200);
    expect(css.uix_own.outline).toBe('rgb(1, 2, 3)');
    expect(errors).toEqual([]);
});

test('a tab switch between views with different themes: each view\'s cards keep their own theme colours', async ({ page }) => {
    // Home Assistant puts a view's theme on the container its views share, a moment
    // after the view's cards are connected again. A card connected again drew with the
    // previous view's theme (found in a screen recording, 2026-12-11): the index view
    // turned orange after a visit to a TNG-themed view.
    const errors = await openDashboard(page, 'cards');
    const fillOf = (id) => page.evaluate((id) => {
        /** @type {any} */ let found = null;
        const walk = (/** @type {any} */ root) => { for (const el of root.querySelectorAll('*')) { if (el.localName === 'lcards-button' && el.config?.id === id && el.offsetParent !== null) found = el; if (el.shadowRoot) walk(el.shadowRoot); } };
        walk(document);
        const bg = found?.shadowRoot?.querySelector('.button-bg');
        return bg ? getComputedStyle(bg).fill : null;
    }, id);
    const go = (path) => page.evaluate((p) => { history.pushState(null, '', p); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); }, `/${TEST_DASHBOARD}/${path}`);

    await expect.poll(() => fillOf('theme_colour_button'), { timeout: 15_000 }).not.toBeNull();
    await settle(page, 2000);
    const plainFirst = await fillOf('theme_colour_button');
    // count this card's updates (installed now: the view's cards are detached while another view shows)
    await page.evaluate(() => {
        /** @type {any} */ const w = window;
        const walk = (/** @type {any} */ root) => { for (const el of root.querySelectorAll('*')) { if (el.localName === 'lcards-button' && el.config?.id === 'theme_colour_button') { const updated = el.updated; el.updated = function (/** @type {any} */ changed) { w.__themeSwitchUpdates++; return updated.call(this, changed); }; } if (el.shadowRoot) walk(el.shadowRoot); } };
        walk(document);
    });

    await go('themed-alert');
    await expect.poll(() => fillOf('themed_view_button'), { timeout: 15_000 }).not.toBeNull();
    await settle(page, 2500);
    const themedAfterSwitch = await fillOf('themed_view_button');
    // the themed view's own colour, not the one the cards view uses
    expect(themedAfterSwitch).not.toBe(plainFirst);

    // Coming back, the card waits for the view's theme and draws once: not once with
    // the previous view's colours and again when the theme lands.
    await page.evaluate(() => { /** @type {any} */ (window).__themeSwitchUpdates = 0; });
    await go('cards');
    await expect.poll(() => fillOf('theme_colour_button'), { timeout: 15_000 }).not.toBeNull();
    await settle(page, 2500);
    expect(await fillOf('theme_colour_button')).toBe(plainFirst);
    expect(await page.evaluate(() => /** @type {any} */ (window).__themeSwitchUpdates)).toBe(1);

    await go('themed-alert');
    await expect.poll(() => fillOf('themed_view_button'), { timeout: 15_000 }).not.toBeNull();
    await settle(page, 2500);
    expect(await fillOf('themed_view_button')).toBe(themedAfterSwitch);

    // and a fresh load of the themed view shows the same colour as after the switch
    await page.goto(`/${TEST_DASHBOARD}/themed-alert`);
    await expect.poll(() => fillOf('themed_view_button'), { timeout: 20_000 }).not.toBeNull();
    await settle(page, 2500);
    expect(await fillOf('themed_view_button')).toBe(themedAfterSwitch);
    expect(errors).toEqual([]);
});
