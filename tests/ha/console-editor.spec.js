/**
 * The console state editors, in Home Assistant's real card dialog on the dev
 * instance, with a real mouse and keyboard. Every check reads what the dialog
 * would save. Needs `npm run build`.
 *
 * - the follow panel and the on/off panel take a console key beside an entity
 * - the action picker writes a set-state action
 * - the card-level Console field
 * - the slider's console key, default and return timer
 * - the Astrometrics Studio's link panel takes a key
 */
import { test, expect } from '@playwright/test';
import { HAClient, readToken, ensureHelpers, ensureDashboard } from './ha-client.mjs';
import { startDialog, openDialog, closeDialog, dialogTab, held, typeInto, clickOn, choose } from './card-dialog.mjs';

const TOKEN = readToken();
const DEVICE = '1c4d5e57-0000-4000-8000-0000000ced17';
const CONSOLE = 'lcards_test_editor';

test.skip(!TOKEN, 'HA_TOKEN (or .ha-token) not set: skipping real-HA tests');
test.setTimeout(180_000);

/** @type {import('@playwright/test').Page} */
let page;
/** @type {string[]} */
const errors = [];

test.beforeAll(async ({ browser }) => {
    const admin = await HAClient.connect(TOKEN);
    await ensureHelpers(admin);
    await ensureDashboard(admin);
    admin.close();
    page = await (await browser.newContext({ viewport: { width: 1500, height: 1000 }, serviceWorkers: 'block' })).newPage();
    page.on('pageerror', (e) => { if (/lcards/i.test(`${e.message}\n${e.stack}`)) errors.push(e.message); });
    await startDialog(page, TOKEN, DEVICE);
});

test.afterAll(async () => {
    if (!page) return;
    await closeDialog(page).catch(() => {});
    const admin = await HAClient.connect(TOKEN);
    await admin.call({ type: 'lcards/storage/devices/clear', device_id: DEVICE }).catch(() => {});
    admin.close();
    await page.context().close();
});

/** Held by the dialog and equal to the editor's own copy. */
async function saved(path) {
    const h = await held(page, path);
    expect(h.held, `the dialog holds what the editor has at ${path}`).toEqual(h.editor);
    return h.held;
}

const BUTTON = { type: 'custom:lcards-button', console: CONSOLE, preset: 'lozenge', height: 60, text: { name: { content: 'CONSOLE', show: true } } };

test('a number setting follows a console key', async () => {
    await openDialog(page, BUTTON);
    await dialogTab(page, 'Config');
    await clickOn(page, '[data-follow-link="width"]');
    expect(await saved('width')).toEqual({ map_range: { input: [0, 100], output: [0, 100] } });

    await clickOn(page, '[data-follow-mode="width"] ha-button[data-value="key"]');
    // nothing to write yet: the choice alone changes no config
    expect((await saved('width')).map_range.key).toBeUndefined();
    await expect(page.locator('[data-follow-key="width~entity"] >> visible=true')).toHaveCount(0);

    // typed loosely: it is tidied into a key the runtime takes
    await typeInto(page, '[data-follow-key="width~key"]', 'Level One');
    expect(await saved('width')).toEqual({ map_range: { input: [0, 100], output: [0, 100], key: 'level_one' } });
    await expect(page.locator('[data-follow-key="width~key"] input >> visible=true')).toHaveValue('level_one');

    await typeInto(page, '[data-follow-key="width~console"]', 'other');
    expect((await saved('width')).map_range.console).toBe('other');
    await typeInto(page, '[data-follow-key="width~console"]', '');
    expect((await saved('width')).map_range.console).toBeUndefined();

    await typeInto(page, '[data-follow-key="width~output1"]', 300);
    await typeInto(page, '[data-follow-key="width~default"]', 120);
    expect(await saved('width')).toEqual({ map_range: { input: [0, 100], output: [0, 300], key: 'level_one', default: 120 } });

    // to an entity and back: the key goes, and returns
    await clickOn(page, '[data-follow-mode="width"] ha-button[data-value="entity"]');
    expect(await saved('width')).toEqual({ map_range: { input: [0, 100], output: [0, 300], default: 120 } });
    await clickOn(page, '[data-follow-mode="width"] ha-button[data-value="key"]');
    expect((await saved('width')).map_range.key).toBe('level_one');

    // the preview card follows the key
    const width = await page.evaluate(async (consoleId) => {
        const w = /** @type {any} */ (window);
        w.lcards.core.consoleStateService.set(consoleId, { level_one: 50 });
        await w.__sleep(1500);
        const card = w.__deepIn(w.__dialog().shadowRoot, 'lcards-button').find((el) => el.getClientRects().length);
        return (card?._dynamicTarget ?? []).find((v) => v.path.join('.') === 'width')?.value;
    }, CONSOLE);
    expect(width).toBe(150);

    // back to a number
    await clickOn(page, '[data-follow-unlink="width"]');
    expect(await saved('width')).toBeUndefined();
});

test('an on/off setting follows a console key, with a default', async () => {
    await openDialog(page, { ...BUTTON, icon: 'mdi:weather-cloudy', show_icon: true });
    await dialogTab(page, 'Icon');
    await clickOn(page, '[data-follow-link="show_icon"]');
    expect(await saved('show_icon')).toEqual({ when: { state: 'on' } });

    await clickOn(page, '[data-follow-mode="show_icon"] ha-button[data-value="key"]');
    await typeInto(page, '[data-follow-key="show_icon~key"]', 'layer.clouds.on');
    expect(await saved('show_icon')).toEqual({ when: { state: 'on', key: 'layer.clouds.on' } });

    // true and false are written as the docs write them
    await typeInto(page, '[data-follow-key="show_icon~state"]', 'true');
    expect((await saved('show_icon')).when.state).toBe(true);

    await clickOn(page, '[data-follow-key="show_icon~default"] ha-switch');
    expect(await saved('show_icon')).toEqual({ when: { state: true, key: 'layer.clouds.on', default: true } });
    await clickOn(page, '[data-follow-key="show_icon~default"] ha-switch');
    expect((await saved('show_icon')).when.default).toBeUndefined();

    await typeInto(page, '[data-follow-key="show_icon~console"]', 'Wall Display');
    expect((await saved('show_icon')).when.console).toBe('wall_display');
});

test('the card-level Console field', async () => {
    const { console: _c, ...bare } = BUTTON;
    await openDialog(page, bare);
    await dialogTab(page, 'Config');
    await typeInto(page, 'ha-selector[data-field="console"]', 'weather');
    expect(await saved('console')).toBe('weather');
});

test('the action picker writes a set-state action', async () => {
    await openDialog(page, { ...BUTTON, hold_action: { action: 'navigate', navigation_path: '/lcards-test/cards', hold_time: 700 } });
    await dialogTab(page, 'Actions');
    const tap = 'lcards-action-picker >> nth=0';
    await clickOn(page, `${tap} >> ha-button[data-value="console"]`);
    // no key yet: nothing is written
    expect(await saved('tap_action')).toBeUndefined();

    await typeInto(page, `${tap} >> [data-action-key="key"]`, 'Layer.Clouds.On');
    expect(await saved('tap_action')).toEqual({ action: 'set-state', toggle: true, key: 'layer.clouds.on' });

    await clickOn(page, `${tap} >> [data-action-key="default"] ha-switch`);
    expect((await saved('tap_action')).default).toBe(true);

    await choose(page, `${tap} >> [data-action-key="way"]`, 'Step a number up or down');
    expect(await saved('tap_action')).toEqual({ action: 'set-state', key: 'layer.clouds.on', step: 1 });
    await typeInto(page, `${tap} >> [data-action-key="step"]`, -5);
    await typeInto(page, `${tap} >> [data-action-key="min"]`, 0);
    await typeInto(page, `${tap} >> [data-action-key="max"]`, 100);
    await typeInto(page, `${tap} >> [data-action-key="default"]`, 50);
    expect(await saved('tap_action')).toEqual({ action: 'set-state', key: 'layer.clouds.on', step: -5, min: 0, max: 100, default: 50 });

    await choose(page, `${tap} >> [data-action-key="way"]`, 'Set a value');
    expect(await saved('tap_action')).toEqual({ action: 'set-state', key: 'layer.clouds.on', value: true });
    await typeInto(page, `${tap} >> [data-action-key="value"]`, 42);
    expect((await saved('tap_action')).value).toBe(42);
    await typeInto(page, `${tap} >> [data-action-key="value"]`, 'radar');
    expect((await saved('tap_action')).value).toBe('radar');

    await choose(page, `${tap} >> [data-action-key="way"]`, 'Remove the key (back to its default)');
    expect(await saved('tap_action')).toEqual({ action: 'set-state', key: 'layer.clouds.on', value: null });

    await typeInto(page, `${tap} >> [data-action-key="console"]`, 'wall');
    expect((await saved('tap_action')).console).toBe('wall');

    // play: the key steps on a timer; its step time and range, and what a press does
    await choose(page, `${tap} >> [data-action-key="way"]`, 'Play a number (step it on a timer)');
    expect(await saved('tap_action')).toEqual({ action: 'set-state', key: 'layer.clouds.on', console: 'wall', play: 'toggle', step: 1 });
    await typeInto(page, `${tap} >> [data-action-key="interval"]`, 500);
    await typeInto(page, `${tap} >> [data-action-key="min"]`, -24);
    await typeInto(page, `${tap} >> [data-action-key="max"]`, 48);
    expect(await saved('tap_action')).toEqual({ action: 'set-state', key: 'layer.clouds.on', console: 'wall', play: 'toggle', step: 1, interval: 500, min: -24, max: 48 });
    await choose(page, `${tap} >> [data-action-key="play"]`, 'Start');
    expect((await saved('tap_action')).play).toBe(true);
    // Stop needs no range: its fields leave the form (the YAML keeps them)
    await choose(page, `${tap} >> [data-action-key="play"]`, 'Stop');
    expect((await saved('tap_action')).play).toBe(false);
    await expect(page.locator(`${tap} >> [data-action-key="interval"] >> visible=true`)).toHaveCount(0);
    // another way takes the play keys out
    await choose(page, `${tap} >> [data-action-key="way"]`, 'Remove the key (back to its default)');
    expect(await saved('tap_action')).toEqual({ action: 'set-state', key: 'layer.clouds.on', console: 'wall', value: null });

    // a hold action that was a Home Assistant action: its timing keys stay on the set-state action
    const hold = 'lcards-action-picker >> nth=1';
    await clickOn(page, `${hold} >> ha-button[data-value="console"]`);
    await typeInto(page, `${hold} >> [data-action-key="key"]`, 'level');
    expect(await saved('hold_action')).toEqual({ action: 'set-state', toggle: true, hold_time: 700, key: 'level' });
    // and back: the Home Assistant action it had returns
    await clickOn(page, `${hold} >> ha-button[data-value="ha"]`);
    expect(await saved('hold_action')).toEqual({ action: 'navigate', navigation_path: '/lcards-test/cards', hold_time: 700 });

    // back to a Home Assistant action on tap: the button's own default, so the key leaves the config
    await clickOn(page, `${tap} >> ha-button[data-value="ha"]`);
    expect((await saved('tap_action'))?.action).not.toBe('set-state');
});

test('the slider: a console key, its default and return timer', async () => {
    await openDialog(page, { type: 'custom:lcards-slider', console: CONSOLE, preset: 'shaped-horizontal', component: 'shaped', control: { min: -24, max: 24, step: 1 } });
    await dialogTab(page, 'Slider Track');
    const field = (/** @type {string} */ path) => `ha-selector[data-field="${path}"]`;
    // the default and the timer show only once there is a key
    await expect(page.locator(field('control.reset_after'))).toHaveCount(0);
    await typeInto(page, field('control.key'), 'time.offset');
    expect(await saved('control')).toEqual({ min: -24, max: 24, step: 1, key: 'time.offset' });
    await typeInto(page, field('control.default'), 0);
    await typeInto(page, field('control.reset_after'), 300);
    expect(await saved('control')).toEqual({ min: -24, max: 24, step: 1, key: 'time.offset', default: 0, reset_after: 300 });
    // the detent: a release near this value lands on it
    await typeInto(page, field('control.detent'), 0);
    expect((await saved('control')).detent).toBe(0);
    // an entity beside the key is a mistake the editor points out
    await expect(page.locator('[data-console-note] >> visible=true')).toHaveCount(0);

    // the preview slider writes the key
    const value = await page.evaluate(async (consoleId) => {
        const w = /** @type {any} */ (window);
        w.lcards.core.consoleStateService.set(consoleId, { 'time.offset': 6 });
        await w.__sleep(800);
        const card = w.__deepIn(w.__dialog().shadowRoot, 'lcards-slider').find((el) => el.getClientRects().length);
        return card?._keyValue?.() ?? null;
    }, CONSOLE);
    expect(value).toBe(6);
});

test('the slider: a list of values with their labels, and a band\'s lane', async () => {
    await openDialog(page, {
        type: 'custom:lcards-slider', console: CONSOLE, preset: 'gauge-basic',
        control: { key: 'view.level', min: 0, max: 2, default: 0 },
        style: { ranges: [{ min: 0, max: 1, color: 'var(--lcars-orange)' }] },
    });
    await dialogTab(page, 'Slider Track');
    const section = 'lcards-form-section[data-section="options"]';
    // Add a list: two rows, from the range's ends; the dialog holds them as plain values
    await clickOn(page, `${section} ha-button[data-action="add-option"]`);
    expect(await saved('control.options')).toEqual([0, 2]);
    // a value typed as a number stays a number, a text a text; a label makes the row an object
    const row = (/** @type {number} */ i, /** @type {string} */ key) => `${section} .option-row[data-option="${i}"] ha-input[data-option-field="${key}"]`;
    await typeInto(page, row(0, 'label'), 'ORBIT');
    await typeInto(page, row(1, 'value'), '1');
    await typeInto(page, row(1, 'label'), 'REGION');
    expect(await saved('control.options')).toEqual([{ value: 0, label: 'ORBIT' }, { value: 1, label: 'REGION' }]);
    await clickOn(page, `${section} ha-button[data-action="add-option"]`);
    await typeInto(page, row(2, 'value'), 'street');
    expect(await saved('control.options')).toEqual([{ value: 0, label: 'ORBIT' }, { value: 1, label: 'REGION' }, 'street']);
    // the preview slider is a list slider now: three stops
    const stops = await page.evaluate(async () => {
        const w = /** @type {any} */ (window);
        await w.__sleep(600);
        const card = w.__deepIn(w.__dialog().shadowRoot, 'lcards-slider').find((el) => el.getClientRects().length);
        return card?._options?.map((o) => o.label) ?? null;
    });
    expect(stops).toEqual(['ORBIT', 'REGION', 'street']);
    // remove the first two: one value is not a list, and the editor says so; removing the last takes the key out
    await clickOn(page, `${section} .option-row[data-option="0"] ha-icon-button[data-action="remove-option"]`);
    await clickOn(page, `${section} .option-row[data-option="0"] ha-icon-button[data-action="remove-option"]`);
    expect(await saved('control.options')).toEqual(['street']);
    await expect(page.locator(`${section} [data-options-note="one"] >> visible=true`)).toHaveCount(1);
    await clickOn(page, `${section} .option-row[data-option="0"] ha-icon-button[data-action="remove-option"]`);
    expect((await saved('control')).options).toBeUndefined();

    // a band's lane: its row is opened by a click, then the field is typed into
    await clickOn(page, '.range-item .range-header');
    await typeInto(page, 'ha-selector[data-field="style.ranges.0.lane"]', 2);
    expect((await saved('style.ranges'))[0]).toEqual({ min: 0, max: 1, color: 'var(--lcars-orange)', lane: 2 });
});

test('the Astrometrics Studio: a setting follows a console key', async () => {
    await openDialog(page, {
        type: 'custom:lcards-astrometrics-card', console: CONSOLE, height: 300,
        camera: { view: 'near', views: { near: { target: [0, 0, 0], yaw: 0, tilt: 20, distance: 120 } } },
        objects: [
            { type: 'sphere', id: 'bubble', radius: 30, opacity: 0.5 },
            // the flat form (2026.11) with a key: the Studio shows it as the same panel
            { type: 'glow', id: 'core', size: { key: 'power', console: 'engineering', input: [0, 100], output: [0, 40] } },
        ],
    });
    await clickOn(page, 'lcards-astrometrics-editor >> ha-button:has-text("Open Astrometrics Studio")');
    const studio = page.locator('lcards-astrometrics-studio-dialog');
    await studio.waitFor({ state: 'attached', timeout: 20_000 });
    await page.waitForTimeout(1500);
    await clickOn(page, 'lcards-astrometrics-studio-dialog >> ha-tab-group-tab[value="objects"]');
    await clickOn(page, 'lcards-astrometrics-studio-dialog >> [data-object="0"]');
    await page.evaluate(async () => {
        const w = /** @type {any} */ (window);
        const s = w.__deepIn(document.querySelector('home-assistant').shadowRoot, 'lcards-astrometrics-studio-dialog')[0];
        for (const el of w.__deepIn(s.shadowRoot, '[data-object="0"], [data-object="0"] lcards-form-section, [data-object="0"] lcards-collapsible-section')) el.expanded = true;
        await w.__sleep(500);
    });
    const working = (/** @type {number} */ i, /** @type {string} */ key) => page.evaluate(({ i, key }) => {
        const w = /** @type {any} */ (window);
        return w.__deepIn(document.querySelector('home-assistant').shadowRoot, 'lcards-astrometrics-studio-dialog')[0]._workingConfig.objects[i][key];
    }, { i, key });
    const obj = 'lcards-astrometrics-studio-dialog >> [data-object="0"]';
    await clickOn(page, `${obj} >> [data-follow-link="opacity"]`);
    await clickOn(page, `${obj} >> [data-follow-mode="opacity"] ha-button[data-value="key"]`);
    await typeInto(page, `${obj} >> [data-follow-key="opacity~key"]`, 'shields');
    expect((await working(0, 'opacity')).map_range.key).toBe('shields');
    expect((await working(0, 'opacity')).map_range.entity).toBeUndefined();
    await typeInto(page, `${obj} >> [data-follow-key="opacity~output1"]`, 0.6);
    expect((await working(0, 'opacity')).map_range.output[1]).toBe(0.6);

    // the object that came with a key shows the key panel, not an entity picker
    await clickOn(page, 'lcards-astrometrics-studio-dialog >> [data-object="1"]');
    await page.evaluate(async () => {
        const w = /** @type {any} */ (window);
        const s = w.__deepIn(document.querySelector('home-assistant').shadowRoot, 'lcards-astrometrics-studio-dialog')[0];
        for (const el of w.__deepIn(s.shadowRoot, '[data-object="1"], [data-object="1"] lcards-form-section, [data-object="1"] lcards-collapsible-section')) el.expanded = true;
        await w.__sleep(500);
    });
    await expect(page.locator('lcards-astrometrics-studio-dialog >> [data-object="1"] >> [data-follow-key="size~key"] input >> visible=true')).toHaveValue('power');
    await expect(page.locator('lcards-astrometrics-studio-dialog >> [data-object="1"] >> [data-follow-key="size~console"] input >> visible=true')).toHaveValue('engineering');

    // Save: the card dialog holds the Studio's config
    await clickOn(page, 'lcards-astrometrics-studio-dialog >> ha-button[slot="primaryAction"]');
    await page.waitForTimeout(1200);
    const objects = await saved('objects');
    expect(objects[0].opacity.map_range).toMatchObject({ key: 'shields', output: [0, 0.6] });
    expect(objects[1].size.map_range ?? objects[1].size).toMatchObject({ key: 'power', console: 'engineering' });
});

test.afterEach(() => {
    expect(errors, 'no LCARdS page errors').toEqual([]);
});

const inStudio = (/** @type {string} */ tag, /** @type {string} */ path) => page.evaluate(({ tag, path }) => {
    const w = /** @type {any} */ (window);
    const s = w.__deepIn(document.querySelector('home-assistant').shadowRoot, tag)[0];
    return path.split('.').reduce((o, k) => o?.[k], s?._workingConfig ?? s?.config ?? s?._config);
}, { tag, path });
const openAll = (/** @type {string} */ tag) => page.evaluate(async (tag) => {
    const w = /** @type {any} */ (window);
    const s = w.__deepIn(document.querySelector('home-assistant').shadowRoot, tag)[0];
    for (const el of w.__deepIn(s.shadowRoot, 'lcards-form-section, lcards-collapsible-section')) el.expanded = true;
    await w.__sleep(500);
}, tag);

test('the Chart Studio: a source takes its entity from a console key, and a cursor follows one', async () => {
    await openDialog(page, { type: 'custom:lcards-chart', console: CONSOLE, chart_type: 'line', sources: [{ entity: 'sensor.lcards_test_missing' }] });
    await clickOn(page, 'lcards-chart-editor >> ha-button:has-text("Open Configuration Studio")');
    const tag = 'lcards-chart-studio-dialog';
    await page.locator(tag).waitFor({ state: 'attached', timeout: 20_000 });
    await page.waitForTimeout(1500);
    await openAll(tag);
    await typeInto(page, `${tag} >> [data-field="entity_key"]`, 'place.weather');
    expect(await inStudio(tag, 'sources.0')).toEqual({ entity: 'sensor.lcards_test_missing', entity_key: 'place.weather' });
    await page.screenshot({ path: 'test-results/chart-studio-entity-key.png' });
    // the cursor: a number of hours, then linked to a console key (a timeline's hour)
    await typeInto(page, `${tag} >> [data-field="cursor.offset"]`, -6);
    expect(await inStudio(tag, 'cursor')).toEqual({ offset: -6 });
    await clickOn(page, `${tag} >> [data-follow-link="cursor.offset"]`);
    await clickOn(page, `${tag} >> [data-follow-mode="cursor.offset"] ha-button[data-value="key"]`);
    await typeInto(page, `${tag} >> [data-follow-key="cursor.offset~key"]`, 'time.offset_h');
    expect((await inStudio(tag, 'cursor')).offset.map_range.key).toBe('time.offset_h');
    expect((await inStudio(tag, 'cursor')).offset.map_range.entity).toBeUndefined();
    await page.locator(`${tag} >> [data-follow-key="cursor.offset~key"] >> visible=true`).first().scrollIntoViewIfNeeded();
    await page.screenshot({ path: 'test-results/chart-studio-cursor.png' });
    // Save: the card dialog holds it
    await clickOn(page, `${tag} >> ha-button[slot="primaryAction"]`);
    await page.waitForTimeout(1200);
    expect((await saved('sources'))[0]).toEqual({ entity: 'sensor.lcards_test_missing', entity_key: 'place.weather' });
    expect((await saved('cursor')).offset.map_range.key).toBe('time.offset_h');
});

test('the Astrometrics Studio: a guided tour follows a console key, and a map centres on a point or a key', async () => {
    await openDialog(page, {
        type: 'custom:lcards-astrometrics-card', console: CONSOLE, height: 300,
        camera: { view: { entity: 'input_number.lcards_test_level', views: ['far', 'near'] }, views: { far: { target: [0, 0, 0], yaw: 0, tilt: 30, distance: 160 }, near: { target: [0, 0, 0], yaw: 0, tilt: 60, distance: 80 } } },
        points: [{ id: 'home', latlon: [43.65, -79.38], object: 'globe', label: 'HOME' }],
        objects: [
            { type: 'sphere', id: 'globe', radius: 20 },
            { type: 'map', id: 'region', latlon: [43.65, -79.38], span: 1300, size: 60 },
        ],
    });
    await clickOn(page, 'lcards-astrometrics-editor >> ha-button:has-text("Open Astrometrics Studio")');
    const tag = 'lcards-astrometrics-studio-dialog';
    await page.locator(tag).waitFor({ state: 'attached', timeout: 20_000 });
    await page.waitForTimeout(1500);
    await clickOn(page, `${tag} >> ha-tab-group-tab[value="camera"]`);
    await openAll(tag);
    // the tour: Console key in place of the entity
    await clickOn(page, `${tag} >> [data-follow-mode="view"] ha-button[data-value="key"]`);
    expect((await inStudio(tag, 'camera.view')).entity, 'the choice alone writes nothing').toBe('input_number.lcards_test_level');
    await typeInto(page, `${tag} >> [data-follow-key="view~key"]`, 'view.level');
    expect(await inStudio(tag, 'camera.view')).toEqual({ key: 'view.level', views: ['far', 'near'] });
    await page.screenshot({ path: 'test-results/astro-studio-tour-key.png' });
    // the map's centre
    await clickOn(page, `${tag} >> ha-tab-group-tab[value="objects"]`);
    await clickOn(page, `${tag} >> [data-object="1"]`);
    await openAll(tag);
    const centre = `${tag} >> [data-object="1"] >> [data-key="latlon"]`;
    // typed coordinates show as two numbers
    await typeInto(page, `${centre} >> .row`, 45.5);
    expect(await inStudio(tag, 'objects.1.latlon')).toEqual([45.5, -79.38]);
    // A point: the choice alone writes nothing; a console key that names the point, then the point used until it has a value
    await clickOn(page, `${centre} >> [data-follow-way="latlon"] ha-button[data-value="object"]`);
    expect(await inStudio(tag, 'objects.1.latlon')).toEqual([45.5, -79.38]);
    await typeInto(page, `${centre} >> [data-key="point_key"]`, 'place.point');
    expect(await inStudio(tag, 'objects.1.latlon')).toEqual({ point_key: 'place.point' });
    // (the points of the card, in a dropdown)
    await choose(page, `${centre} >> [data-key="point"]`, 'home');
    expect(await inStudio(tag, 'objects.1.latlon')).toEqual({ point_key: 'place.point', point: 'home' });
    await page.locator(`${centre} >> visible=true`).first().screenshot({ path: 'test-results/astro-studio-map-latlon.png' });
    await clickOn(page, `${tag} >> ha-button[slot="primaryAction"]`);
    await page.waitForTimeout(1200);
    expect((await saved('camera')).view).toEqual({ key: 'view.level', views: ['far', 'near'] });
    expect((await saved('objects'))[1].latlon).toEqual({ point_key: 'place.point', point: 'home' });
});
