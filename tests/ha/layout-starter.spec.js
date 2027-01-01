/**
 * Layout starters in Home Assistant's real card dialog on the dev instance, with a real
 * mouse and keyboard: the layout card editor opens the Layout Studio, a blank card lands on
 * its Starters tab, the gallery shows each starter with its picture, a starter's questions
 * are answered, it is tried in the preview and kept, and Save hands Home Assistant a whole
 * weather console. Every check reads what the dialog would save. The console is declared
 * with the integration when the Studio is saved, not before. The same Studio opens on a
 * layout view from its edit bar, and Save writes the view. Needs `npm run build`.
 *
 * Uses the console lcards_test_starter, removed afterwards.
 */
import { test, expect } from '@playwright/test';
import { HAClient, readToken, ensureHelpers, ensureDashboard } from './ha-client.mjs';
import { startDialog, openDialog, closeDialog, held, typeInto, clickOn, choose } from './card-dialog.mjs';

const TOKEN = readToken();
const DEVICE = '1c4d5e57-0000-4000-8000-0000000c57a7';
const CONSOLE = 'lcards_test_starter';
const TAKEN = 'lcards_test_taken';
const STUDIO = 'lcards-layout-studio-dialog';

/**
 * The starter's questions are in sections, one open at a time (the places to begin with): open the
 * one a question is in, with a real click on its header.
 * @param {import('@playwright/test').Page} page @param {string} group
 */
async function openSection(page, group) {
    const section = page.locator(`${STUDIO} [data-question-group="${group}"]`).first();
    if (await section.evaluate((el) => /** @type {any} */ (el).expanded === true)) return;
    await section.scrollIntoViewIfNeeded();
    const box = await section.boundingBox();
    if (!box) throw new Error(`no section ${group}`);
    await page.mouse.click(box.x + 80, box.y + 22);
    await expect.poll(() => section.evaluate((el) => /** @type {any} */ (el).expanded === true)).toBe(true);
}

test.skip(!TOKEN, 'HA_TOKEN (or .ha-token) not set: skipping real-HA tests');
test.setTimeout(180_000);

/** @type {import('@playwright/test').Page} */
let page;
/** @type {HAClient} */
let admin;
/** @type {string[]} */
const errors = [];

test.beforeAll(async ({ browser }) => {
    admin = await HAClient.connect(TOKEN);
    await ensureHelpers(admin);
    await ensureDashboard(admin);
    await admin.call({ type: 'lcards/console/declare', console: CONSOLE, scope: null });
    page = await (await browser.newContext({ viewport: { width: 1500, height: 1000 }, serviceWorkers: 'block' })).newPage();
    page.on('pageerror', (e) => { if (/lcards/i.test(`${e.message}\n${e.stack}`)) errors.push(e.message); });
    await startDialog(page, TOKEN, DEVICE);
});

test.afterAll(async () => {
    if (page) await closeDialog(page).catch(() => {});
    if (admin) {
        for (const id of [CONSOLE, TAKEN]) await admin.call({ type: 'lcards/console/declare', console: id, scope: null }).catch(() => {});
        // (the view test saved a console into the test dashboard)
        await ensureDashboard(admin).catch(() => {});
        admin.close();
    }
});

const flat = (cards) => cards.flatMap((c) => [c, ...(Array.isArray(c.cards) ? flat(c.cards) : [])]);

test('a blank card opens the Studio on Starters; a console is answered, tried, kept and saved, and its console declared on Save', async () => {
    const blank = { type: 'custom:lcards-layout-card', layout: { 'grid-template-columns': '1fr', 'grid-template-rows': '1fr' }, cards: [], view_layout: { 'grid-area': 'main' } };
    await openDialog(page, blank, 'lcards-layout-card-editor');
    await clickOn(page, 'ha-button[data-action="studio"]');
    const studio = page.locator(STUDIO);
    // the gallery: a group for consoles, the weather console's tile with its picture
    const tile = studio.locator('lcards-form-section[data-group="console"] button[data-starter="weather_console"]');
    await expect(tile).toBeVisible();
    await expect.poll(() => tile.locator('img').evaluate((/** @type {HTMLImageElement} */ img) => img.naturalWidth)).toBeGreaterThan(0);
    await tile.click();
    // (it opens at its top, not where the gallery was scrolled to)
    await expect(studio.locator('.starter-detail-title')).toBeInViewport();
    // the places of LCARdS Config are a tick list, those with something linked ticked; without any, one row by hand
    const listed = (await admin.call({ type: 'lcards/storage/get', key: 'places' }))?.value?.places ?? [];
    await expect(studio.locator('[data-tick-place]')).toHaveCount(listed.length);
    const ticked = await studio.locator('[data-tick-place] input:checked').count();
    const byHand = await studio.locator('[data-place]').count(), first = ticked + byHand;
    expect(first).toBeGreaterThan(0);
    // (an added place comes into view; it is taken away again)
    await clickOn(page, `${STUDIO} ha-button[data-action="add-place"]`);
    await expect(studio.locator(`[data-place="${first}"] ha-selector[data-place-field="${first}.entity"]`)).toBeInViewport();
    await clickOn(page, `${STUDIO} [data-place="${first}"] ha-button[data-action="remove-place"]`);
    await expect(studio.locator('[data-place]')).toHaveCount(byHand);
    // the questions are in sections that say their answers; the places are open, the rest are closed
    await expect(studio.locator('[data-starter-detail="weather_console"] [data-question-group="places"]')).toHaveAttribute('expanded', '');
    expect(await studio.locator('[data-question-group="advanced"]').evaluate((el) => /** @type {any} */ (el).secondary)).toMatch(/^id weather(_\d+)? · per device · standard text$/);
    await openSection(page, 'advanced');
    // (one at a time: the places closed, and say how many there are)
    expect(await studio.locator('[data-question-group="places"]').evaluate((el) => [/** @type {any} */ (el).expanded === true, /** @type {any} */ (el).secondary])).toEqual([false, `${first} place${first === 1 ? '' : 's'}`]);
    await expect(studio.locator('[data-starter-detail="weather_console"] ha-selector[data-param="console_id"]')).toBeVisible();

    // the questions, answered with the keyboard and the mouse; the layer question offers the enabled layers
    const enabled = Object.entries((await admin.call({ type: 'lcards/weather/catalogue' })).layers).filter(([, l]) => l.enabled).map(([id]) => id);
    // an id another console has: the Studio says so and offers one nobody has
    await admin.call({ type: 'lcards/console/declare', console: TAKEN, scope: 'device', keys: {} });
    await typeInto(page, `${STUDIO} ha-selector[data-param="console_id"]`, TAKEN);
    await expect(studio.locator('[data-console-clash]')).toBeInViewport();
    await clickOn(page, `${STUDIO} ha-button[data-action="free-console"]`);
    await expect(studio.locator('[data-console-clash]')).toHaveCount(0);
    // (what the starter is applied with is in sight wherever the questions are scrolled to)
    await expect(studio.locator('ha-button[data-action="use"]')).toBeInViewport();
    await typeInto(page, `${STUDIO} ha-selector[data-param="console_id"]`, CONSOLE);
    await choose(page, `${STUDIO} ha-selector[data-param="scope"]`, 'Shared');
    await openSection(page, 'map');
    await typeInto(page, `${STUDIO} ha-selector[data-param="longitude"]`, '-79.4');

    // Try: the preview shows the console, nothing is committed, and the other tabs and Save wait
    await clickOn(page, `${STUDIO} ha-button[data-action="try"]`);
    await expect(studio.locator('#canvas lcards-layout-card lcards-astrometrics-card')).toHaveCount(1);
    await expect(studio.locator('ha-button[slot="primaryAction"]')).toHaveAttribute('disabled', '');
    expect((await held(page)).held).toEqual(blank);
    // an answer typed while trying reaches the preview
    await typeInto(page, `${STUDIO} ha-selector[data-param="latitude"]`, '40');
    await page.waitForTimeout(900);
    await clickOn(page, `${STUDIO} ha-button[data-action="keep"]`);
    // (header, layers, marks, globe, rail, corner, deck and timeline at least)
    await expect.poll(() => studio.locator('ha-tab-group-tab[value^="card-"]').count(), { timeout: 10_000 }).toBeGreaterThanOrEqual(8);
    // (it is shown as it will look; the switch over it opens the grid tools, and closes them)
    const tools = studio.locator('lcards-grid-edit-overlay');
    await expect(tools).toBeHidden();
    await clickOn(page, `${STUDIO} ha-switch[data-action="edit-areas"]`);
    await expect(tools).toBeVisible();
    await clickOn(page, `${STUDIO} ha-switch[data-action="edit-areas"]`);
    await expect(tools).toBeHidden();
    // kept in the Studio only: Home Assistant still holds the blank card, and nothing is declared
    expect((await held(page)).held).toEqual(blank);
    // (an undeclared console is per device, so asking for it without a device is refused)
    await expect(admin.call({ type: 'lcards/console/get', console: CONSOLE })).rejects.toThrow(/per device/);

    await clickOn(page, `${STUDIO} ha-button[slot="primaryAction"]`);
    await expect(studio).toHaveCount(0);
    // what Home Assistant holds for the card: the console's grid, with this card's own place kept
    await expect.poll(async () => (await held(page, 'cards')).held?.length, { timeout: 10_000 }).toBeGreaterThanOrEqual(8);
    const { held: card, editor } = await held(page);
    // (the HACS layout-card, where installed, takes view_layout out of every card editor and gives it back to the dialog)
    expect({ view_layout: card.view_layout, ...editor }).toEqual(card);
    expect(card.type).toBe('custom:lcards-layout-card');
    expect(card.view_layout).toEqual({ 'grid-area': 'main' });
    expect(card.layout['grid-template-areas']).toContain('"rail header');
    expect(card.cards.map((c) => c.id.replace(`${CONSOLE}_`, ''))).toEqual(expect.arrayContaining(['header', 'layers', 'marks', 'globe', 'rail', 'corner', 'deck', 'time']));
    // the drawers are areas that follow their keys
    expect(Object.keys(card.layout.areas)).toEqual(expect.arrayContaining(['layers', 'marks', 'deck']));
    const cards = flat(card.cards);
    for (const c of cards) expect(String(c.id).startsWith(`${CONSOLE}_`)).toBe(true);
    const globe = cards.find((c) => c.type === 'custom:lcards-astrometrics-card');
    expect(globe.console).toBe(CONSOLE);
    // (a place of LCARdS Config is in the card by its id alone)
    // (each has more than one point there: its reticle, its card, its name)
    expect(new Set(globe.points.filter((p) => p.place && String(p.object).endsWith('_earth')).map((p) => p.place)).size).toBe(ticked);
    expect(globe.camera.views.orbit.yaw).toBe(-79.4);
    expect(globe.camera.views.orbit.tilt).toBe(40);
    // (the console follows the Weather page unless a list is chosen: the globe has every layer of the catalogue,
    // and a layer's row shows while the layer is switched on there)
    const every = Object.keys((await admin.call({ type: 'lcards/weather/catalogue' })).layers);
    expect([...globe.objects[0].layers.map((l) => l.layer)].sort()).toEqual([...every].sort());
    expect(enabled.every((id) => every.includes(id))).toBe(true);
    expect(cards.some((c) => c.preset === 'timeline' && c.control.key === 'time.offset_h')).toBe(true);

    // the console is declared with the integration: shared, every key with its default, the time offset unsaved
    await expect.poll(() => admin.call({ type: 'lcards/console/get', console: CONSOLE }).then((r) => r.scope, () => null), { timeout: 10_000 }).toBe('shared');
    const declared = await admin.call({ type: 'lcards/console/get', console: CONSOLE });
    expect(declared.declaration.keys['time.offset_h']).toMatchObject({ type: 'number', default: 0, saved: false });
    // (a switch for every layer, fields too: there is no key for the one field any more)
    expect(declared.declaration.keys.field).toBeUndefined();
    expect(declared.declaration.keys['layer.clouds.on']).toMatchObject({ type: 'boolean', default: true });
    expect(errors).toEqual([]);
});

test('a card that has cards opens on Layout; Use asks before replacing, and Cancel in the Studio keeps the card as it was', async () => {
    const before = { type: 'custom:lcards-layout-card', layout: { 'grid-template-columns': '1fr' }, cards: [{ type: 'custom:lcards-button', preset: 'lozenge' }] };
    await openDialog(page, before, 'lcards-layout-card-editor');
    await clickOn(page, 'ha-button[data-action="studio"]');
    const studio = page.locator(STUDIO);
    await expect(studio.locator('ha-tab-group-tab[value="layout"]')).toHaveAttribute('active', '');
    await clickOn(page, `${STUDIO} ha-tab-group-tab[value="starters"]`);
    await clickOn(page, `${STUDIO} button[data-starter="weather_console"]`);
    await clickOn(page, `${STUDIO} ha-button[data-action="use"]`);
    await expect(page.locator('text="Replace this layout?" >> visible=true')).toBeVisible();
    const confirm = page.locator('ha-dialog:has-text("The starter replaces the grid")');
    await confirm.locator('ha-button:has-text("Cancel")').click();
    await page.waitForTimeout(600);
    await expect(studio.locator('ha-tab-group-tab[value^="card-"]')).toHaveCount(1);
    // Replace puts the console into the Studio; Cancel there still changes nothing
    await clickOn(page, `${STUDIO} ha-button[data-action="use"]`);
    await confirm.locator('ha-button:has-text("Replace")').click();
    // (header, layers, map, rail, deck, timeline, and a band and an alert drawer where a feed covers this home)
    await expect.poll(() => studio.locator('ha-tab-group-tab[value^="card-"]').count(), { timeout: 10_000 }).toBeGreaterThanOrEqual(7);
    await clickOn(page, `${STUDIO} ha-button[slot="secondaryAction"]`);
    // (with something to lose Cancel asks first, as Escape does, since 2026-12-31: Stay keeps the Studio, Leave leaves)
    const leave = page.locator('ha-dialog:has-text("is not saved yet")');
    await leave.locator('ha-button:has-text("Stay")').click();
    await page.waitForTimeout(400);
    await expect(studio).toHaveCount(1);
    await clickOn(page, `${STUDIO} ha-button[slot="secondaryAction"]`);
    await leave.locator('ha-button:has-text("Leave")').last().click();
    await expect(studio).toHaveCount(0);
    await page.waitForTimeout(600);
    expect((await held(page)).held).toEqual(before);
    expect(errors).toEqual([]);
});

test('the Studio sets a layout that scrolls and when a card comes into view; the dialog saves them', async () => {
    const before = {
        type: 'custom:lcards-layout-card', console: 'scroll_test',
        layout: { 'grid-template-columns': '200px 200px', 'grid-template-rows': 'minmax(0, 1fr)', 'grid-template-areas': '"one two"' },
        cards: [
            { type: 'custom:lcards-button', preset: 'lozenge', view_layout: { 'grid-area': 'one' } },
            { type: 'custom:lcards-button', preset: 'lozenge', view_layout: { 'grid-area': 'two' } },
        ],
    };
    await openDialog(page, before, 'lcards-layout-card-editor');
    await clickOn(page, 'ha-button[data-action="studio"]');
    const studio = page.locator(STUDIO);
    await expect(studio.locator('ha-tab-group-tab[value="layout"]')).toHaveAttribute('active', '');
    // the card's tab offers it only in a layout that scrolls
    await clickOn(page, `${STUDIO} ha-tab-group-tab[value="card-1"]`);
    await expect(studio.locator('lcards-form-section[data-area-shown="two"]')).toBeVisible();
    await expect(studio.locator('lcards-form-section[data-into-view]')).toHaveCount(0);
    await clickOn(page, `${STUDIO} ha-tab-group-tab[value="layout"]`);
    await clickOn(page, `${STUDIO} ha-selector[data-layout-field="scroll"] ha-switch`);
    await clickOn(page, `${STUDIO} ha-tab-group-tab[value="card-1"]`);
    const section = studio.locator('lcards-form-section[data-into-view="1"]');
    await section.getByText('Scroll into view', { exact: true }).first().click();
    await choose(page, `${STUDIO} ha-selector[data-into-view-mode="1"]`, 'When a condition starts to hold');
    await expect(section.locator('[data-follow="cards.1.view_layout.scroll_into_view"]')).toBeVisible();
    await typeInto(page, `${STUDIO} [data-follow-key="cards.1.view_layout.scroll_into_view~key"]`, 'place');
    await clickOn(page, `${STUDIO} ha-button[slot="primaryAction"]`);
    await expect(studio).toHaveCount(0);
    await page.waitForTimeout(600);
    const saved = (await held(page)).held;
    expect(saved.layout.scroll).toBe(true);
    expect(saved.cards[1].view_layout).toEqual({ 'grid-area': 'two', scroll_into_view: { when: { key: 'place', state: 'item_2' } } });
    expect(saved.cards[0]).toEqual(before.cards[0]);
    // and back: only when scrolled to, then no scroll at all: the config is as it was
    await clickOn(page, 'ha-button[data-action="studio"]');
    await clickOn(page, `${STUDIO} ha-tab-group-tab[value="card-1"]`);
    await choose(page, `${STUDIO} ha-selector[data-into-view-mode="1"]`, 'Only when scrolled to');
    await clickOn(page, `${STUDIO} ha-tab-group-tab[value="layout"]`);
    await clickOn(page, `${STUDIO} ha-selector[data-layout-field="scroll"] ha-switch`);
    await clickOn(page, `${STUDIO} ha-button[slot="primaryAction"]`);
    await expect(studio).toHaveCount(0);
    await page.waitForTimeout(600);
    expect((await held(page)).held).toEqual(before);
});

test('the Studio edits when an area shows, and the layout\'s console and reset time; the dialog saves them', async () => {
    const before = {
        type: 'custom:lcards-layout-card',
        layout: { 'grid-template-columns': '200px minmax(0, 1fr)', 'grid-template-rows': 'minmax(0, 1fr)', 'grid-template-areas': '"side main"' },
        cards: [
            { type: 'custom:lcards-button', preset: 'lozenge', view_layout: { 'grid-area': 'side' } },
            { type: 'custom:lcards-button', preset: 'lozenge', view_layout: { 'grid-area': 'main' } },
        ],
    };
    await openDialog(page, before, 'lcards-layout-card-editor');
    await clickOn(page, 'ha-button[data-action="studio"]');
    const studio = page.locator(STUDIO);
    await expect(studio.locator('ha-tab-group-tab[value="layout"]')).toHaveAttribute('active', '');
    // the layout's console and its reset time, typed (their section is closed while neither is set)
    await studio.locator('lcards-form-section[data-section="console"]').getByText('Console', { exact: true }).first().click();
    await typeInto(page, `${STUDIO} ha-selector[data-layout-field="console"]`, 'Drawer Test');
    await typeInto(page, `${STUDIO} ha-selector[data-layout-field="reset_after"]`, '120');
    // the first card's area: shown while a condition holds. It starts as a drawer on its own key
    await clickOn(page, `${STUDIO} ha-tab-group-tab[value="card-0"]`);
    const shown = studio.locator('lcards-form-section[data-area-shown="side"]');
    const openShown = () => shown.getByText('Area shown', { exact: true }).first().click();
    await expect(shown).toBeVisible();
    await openShown();
    await choose(page, `${STUDIO} ha-selector[data-area-visible="side"]`, 'While a condition holds (a drawer)');
    const panel = shown.locator('[data-follow="layout.areas.side.visible"]');
    await expect(panel).toBeVisible();
    await expect(panel).toContainText('follows a console key');
    // (the key field shows the key it was given, and the layout's console is the one it reads)
    await expect(panel).toContainText('drawer_test');
    // the key, typed over
    await typeInto(page, `${STUDIO} [data-follow-key="layout.areas.side.visible~key"]`, 'panel.side');
    // Save: the dialog holds the three settings as the schema writes them
    await clickOn(page, `${STUDIO} ha-button[slot="primaryAction"]`);
    await expect(studio).toHaveCount(0);
    await page.waitForTimeout(600);
    const saved = (await held(page)).held;
    expect(saved.console).toBe('drawer_test');
    expect(saved.reset_after).toBe(120);
    expect(saved.layout.areas).toEqual({ side: { visible: { when: { key: 'panel.side', state: true, default: false } } } });
    expect(saved.cards).toEqual(before.cards);

    // again: Never, then Always (the setting goes, and the empty areas map with it); unlink from the panel does the same
    await clickOn(page, 'ha-button[data-action="studio"]');
    await clickOn(page, `${STUDIO} ha-tab-group-tab[value="card-0"]`);
    await choose(page, `${STUDIO} ha-selector[data-area-visible="side"]`, 'Never');
    await expect(studio.locator('[data-follow="layout.areas.side.visible"]')).toHaveCount(0);
    await clickOn(page, `${STUDIO} ha-button[slot="primaryAction"]`);
    await page.waitForTimeout(600);
    expect((await held(page)).held.layout.areas).toEqual({ side: { visible: false } });
    await clickOn(page, 'ha-button[data-action="studio"]');
    await clickOn(page, `${STUDIO} ha-tab-group-tab[value="card-0"]`);
    await choose(page, `${STUDIO} ha-selector[data-area-visible="side"]`, 'While a condition holds (a drawer)');
    await clickOn(page, `${STUDIO} ha-icon-button[data-follow-unlink="layout.areas.side.visible"]`);
    await expect(studio.locator('[data-follow="layout.areas.side.visible"]')).toHaveCount(0);
    await clickOn(page, `${STUDIO} ha-button[slot="primaryAction"]`);
    await page.waitForTimeout(600);
    const again = (await held(page)).held;
    // (unlink puts back what the setting held before it was linked here: Never)
    expect(again.layout.areas).toEqual({ side: { visible: false } });
    await clickOn(page, 'ha-button[data-action="studio"]');
    await clickOn(page, `${STUDIO} ha-tab-group-tab[value="card-0"]`);
    await choose(page, `${STUDIO} ha-selector[data-area-visible="side"]`, 'Always');
    await clickOn(page, `${STUDIO} ha-button[slot="primaryAction"]`);
    await page.waitForTimeout(600);
    expect((await held(page)).held.layout.areas).toBeUndefined();
    expect(errors).toEqual([]);
});

test('places: rows with an entity or typed coordinates; each gets a reticle whose tap selects it', async () => {
    await openDialog(page, { type: 'custom:lcards-layout-card', layout: {}, cards: [] }, 'lcards-layout-card-editor');
    await clickOn(page, 'ha-button[data-action="studio"]');
    const studio = page.locator(STUDIO);
    await clickOn(page, `${STUDIO} button[data-starter="weather_console"]`);
    // (the places of LCARdS Config, where this installation has some, are unticked: the console's own are what is tested)
    const listed = (await admin.call({ type: 'lcards/storage/get', key: 'places' }))?.value?.places ?? [];
    await expect(studio.locator('[data-tick-place]')).toHaveCount(listed.length);
    for (const box of await studio.locator('[data-tick-place] input:checked').all().then((all) => all.reverse())) await box.click();
    await expect(studio.locator('[data-tick-place] input:checked')).toHaveCount(0);
    if (!await studio.locator('[data-param="places"] [data-place]').count()) {
        await clickOn(page, `${STUDIO} ha-button[data-action="add-place"]`);
        for (const [key, value] of [['entity', 'zone.home'], ['name', 'Home']]) await studio.locator(`ha-selector[data-place-field="0.${key}"]`).evaluate((el, v) => el.dispatchEvent(new CustomEvent('value-changed', { detail: { value: v }, bubbles: true, composed: true })), value);
    }
    // home, as one place
    await expect(studio.locator('[data-param="places"] [data-place]')).toHaveCount(1);
    await expect(studio.locator('[data-place="0"] ha-button[data-value="entity"]')).toBeVisible();
    // (a place has its own instruments: a picker for several entities in its row)
    await expect(studio.locator('ha-selector[data-place-field="0.instruments"]')).toBeVisible();
    // a second place at typed coordinates
    await clickOn(page, `${STUDIO} ha-button[data-action="add-place"]`);
    await expect(studio.locator('[data-param="places"] [data-place]')).toHaveCount(2);
    await clickOn(page, `${STUDIO} [data-place="1"] ha-button[data-value="coordinates"]`);
    await typeInto(page, `${STUDIO} ha-selector[data-place-field="1.latitude"]`, 45.3);
    await typeInto(page, `${STUDIO} ha-selector[data-place-field="1.longitude"]`, -79.9);
    await typeInto(page, `${STUDIO} ha-selector[data-place-field="1.name"]`, 'Cottage');
    // a third, added and removed again
    await clickOn(page, `${STUDIO} ha-button[data-action="add-place"]`);
    await expect(studio.locator('[data-param="places"] [data-place]')).toHaveCount(3);
    await clickOn(page, `${STUDIO} [data-place="2"] ha-button[data-action="remove-place"]`);
    await expect(studio.locator('[data-param="places"] [data-place]')).toHaveCount(2);
    // the resting place: not asked from orbit (there is no place to go to); with a resting level below it,
    // one of the places above
    await expect(studio.locator('ha-selector[data-param="rest_place"]')).toHaveCount(0);
    // (each field is at the top of its host, over a helper of several lines)
    const pick = async (/** @type {string} */ param, /** @type {string} */ option) => {
        const field = page.locator(`${STUDIO} ha-selector[data-param="${param}"]`);
        await field.scrollIntoViewIfNeeded();
        await field.click({ position: { x: 80, y: 26 } });
        // (the option inside this field's own list: a place's name also stands in its row further down)
        await field.locator(`text="${option}" >> visible=true`).last().click({ timeout: 5000 });
        await page.waitForTimeout(600);
    };
    await openSection(page, 'rest');
    await pick('rest_level', 'Local');
    await expect(studio.locator('ha-selector[data-param="rest_place"]')).toBeVisible();
    await pick('rest_place', 'Cottage');

    await clickOn(page, `${STUDIO} ha-button[data-action="use"]`);
    await clickOn(page, `${STUDIO} ha-button[slot="primaryAction"]`);
    await expect(studio).toHaveCount(0);
    await expect.poll(async () => (await held(page, 'cards')).held?.length, { timeout: 10_000 }).toBeGreaterThanOrEqual(7);
    const { held: card } = await held(page);
    const cards = flat(card.cards);
    const globe = cards.find((c) => c.type === 'custom:lcards-astrometrics-card');
    // this Home Assistant has the Map tiles integration, so the starter answers all four zoom levels:
    // each place has a reticle on the globe, on the regional map, on the area's map and on the street map
    // (corner brackets on the globe and the two wider maps, a dot on the street map)
    // (the other points have no mark of their own: a place's card, and the points the camera looks at)
    // (a place's name is on its own point, there while PLACE NAMES is on or its card is off: no twin of the point)
    expect(globe.points.filter((p) => /_named$/.test(p.id))).toHaveLength(0);
    const marks = globe.points.filter((p) => p.marker?.shape);
    expect(marks.map((p) => p.marker.shape)).toEqual(['corners', 'corners', 'corners', 'dot', 'corners', 'corners', 'corners', 'dot']);
    const onGlobe = marks.filter((p) => String(p.object).endsWith('_earth'));
    expect(onGlobe).toHaveLength(2);
    expect(onGlobe[0].latlon).toEqual({ entity: 'zone.home' });
    expect(onGlobe[1].latlon).toEqual([45.3, -79.9]);
    // (its name is a script: there while PLACE NAMES is on, or while it is selected and has no card)
    expect(onGlobe[1].label).toMatch(/^\[\[\[.*names\.on.*return "COTTAGE"; \]\]\]$/s);
    // (a tap on a place lets go of the selected alert's point, so the map goes to the place: this Home Assistant has an area feed over home)
    expect(onGlobe[1].tap_action).toEqual({ action: 'set-state', values: { place: 'cottage', 'place.weather': 'none', 'place.name': 'COTTAGE', 'place.point': onGlobe[1].id, 'alert.point': null } });
    expect(onGlobe[0].tap_action.values.place).toBeTruthy();
    // left alone, only the drawers return (the starter's own answer): the keys come into the card with the time
    expect(card.reset_after).toBe(300);
    expect(card.reset_keys.length).toBeGreaterThan(0);
    // (the drawers, and the list of places that drops from the header)
    expect(card.reset_keys.every((/** @type {string} */ k) => k.startsWith('drawer.') || k === 'list.places')).toBe(true);
    // the resting place is the selected one while nothing is: a display opens on it, at the resting level
    expect(onGlobe.map((p) => p.selected.when.default)).toEqual([false, true]);
    expect(cards.filter((c) => /_level_(orbit|region|area|local)$/.test(c.id ?? '')).sort((a, b) => a.tap_action.value - b.tap_action.value).map((c) => c.style.border.color.map_range.default === 'theme:colors.card.buttonOn')).toEqual([false, false, false, true]);
    // the maps: a regional one round the resting place (it keeps that centre: the camera flies across it to what is
    // selected), the area's of 150 km and a street one; the zone shows its radius on the street map
    // (an installation with an alert feed or lightning entities answers those too: areas and dots stand between the maps)
    expect(globe.objects.filter((o) => o.type === 'sphere' || o.type === 'map').map((o) => [o.type, o.render ?? 'lines'])).toEqual([['sphere', 'lines'], ['map', 'lines'], ['map', 'lines'], ['map', 'streets']]);
    expect(globe.objects.find((o) => o.type === 'map').latlon).toEqual({ point: onGlobe[1].id });
    expect(globe.points.filter((p) => p.zone_radius).map((p) => p.latlon)).toEqual([{ entity: 'zone.home' }]);
    // the level: a block for each of the four named stops
    // (the highest on top in the rail: whatever their order, one for each level)
    expect(cards.filter((c) => /_level_(orbit|region|area|local)$/.test(c.id ?? '')).map((c) => [c.text.label.content, c.tap_action.value]).sort((a, b) => a[1] - b[1])).toEqual([['ORBIT', 0], ['REGION', 1], ['AREA', 2], ['LOCAL', 3]]);
    // the panel's title reads the selected place's name
    expect(JSON.stringify(cards)).toContain('{console:place.name}');
    expect(errors).toEqual([]);
});

test('how it comes on: a set in one answer, then piece by piece; the pieces are marked in the preview, a row plays its piece, and the dialog saves the entrances', async () => {
    await openDialog(page, { type: 'custom:lcards-layout-card', layout: {}, cards: [] }, 'lcards-layout-card-editor');
    await clickOn(page, 'ha-button[data-action="studio"]');
    const studio = page.locator(STUDIO);
    await clickOn(page, `${STUDIO} button[data-starter="weather_console"]`);
    await openSection(page, 'advanced');
    await typeInto(page, `${STUDIO} ha-selector[data-param="console_id"]`, CONSOLE);
    /** A dropdown's option with the mouse: a click on the field itself (its helper text is part of its host), then on the option in the open list @param {string} selector @param {string} option */
    const pick = async (selector, option) => {
        const field = page.locator(`${selector} >> visible=true`).first();
        await field.evaluate((el) => el.scrollIntoView({ block: 'start' }));
        const box = await field.boundingBox();
        if (!box) throw new Error(`no field ${selector}`);
        await page.mouse.click(box.x + 90, box.y + 26);
        await page.waitForTimeout(600);
        // (the same words in another row's field are behind the list: the option is the div)
        const at = await page.locator(`text="${option}" >> visible=true`).evaluateAll((els) => { const e = els.find((x) => x.localName === 'div'); const r = e?.getBoundingClientRect(); return r ? [r.x + 20, r.y + r.height / 2] : null; });
        if (!at) throw new Error(`no option ${option}`);
        await page.mouse.click(at[0], at[1]);
        await page.waitForTimeout(600);
    };
    const movement = studio.locator('[data-question-group="movement"]').first();
    // a new console powers up: the closed section says so, and open it asks the one answer (no rows yet)
    expect(await movement.evaluate((el) => /** @type {any} */ (el).secondary)).toBe('powering up');
    await openSection(page, 'movement');
    expect(await studio.locator('ha-selector[data-param="entrances"]').evaluate((el) => /** @type {any} */ (el).value)).toBe('powering_up');
    await expect(studio.locator('[data-piece]')).toHaveCount(0);
    // tried in the preview: the console is there, and nothing is marked while a set is the answer
    await clickOn(page, `${STUDIO} ha-button[data-action="try"]`);
    await expect.poll(() => studio.evaluate((el) => /** @type {any} */ (el)._previewEl?._cardElements?.length ?? 0), { timeout: 15_000 }).toBeGreaterThanOrEqual(8);
    await expect(studio.locator('[data-piece-mark]')).toHaveCount(0);
    // Your own: a row a piece, filled in from the set it was
    await pick(`${STUDIO} ha-selector[data-param="entrances"]`, 'Your own');
    const rows = () => studio.locator('[data-piece]').evaluateAll((els) => Object.fromEntries(els.map((el) => [/** @type {HTMLElement} */ (el).dataset.piece, /** @type {any} */ (el.querySelector('ha-selector')).value])));
    await expect.poll(async () => Object.keys(await rows()).length).toBeGreaterThanOrEqual(5);
    expect(await rows()).toMatchObject({ header: 'fade', rail: 'crt', map: 'fade', timeline: 'fade', timeline_buttons: 'crt', layers: 'crt' });
    // the pieces that show are marked in the preview (a closed drawer's is not); a tap on one lights its row
    await expect(studio.locator('[data-piece-mark="rail"]')).toBeVisible({ timeout: 8000 });
    await expect(studio.locator('[data-piece-mark="layers"]')).toHaveCount(0);
    const inside = await studio.evaluate((el) => { const frame = el.shadowRoot.querySelector('.preview-container').getBoundingClientRect(); return [...el.shadowRoot.querySelectorAll('[data-piece-mark]')].every((m) => { const r = m.getBoundingClientRect(); return r.left >= frame.left && r.right <= frame.right && r.top >= frame.top && r.bottom <= frame.bottom; }); });
    expect(inside).toBe(true);
    await studio.locator('[data-piece-mark="map"]').click();
    await expect(studio.locator('[data-piece="map"]')).toHaveClass(/lit/);
    await expect(studio.locator('[data-piece="map"]')).toBeInViewport();
    // a piece with no effect has nothing to play; an effect chosen for it, and its play button shows it in the preview
    await pick(`${STUDIO} ha-selector[data-piece-effect="marks"]`, 'None');
    await expect(studio.locator('[data-piece-play="marks"]')).toHaveAttribute('disabled', '');
    await pick(`${STUDIO} ha-selector[data-piece-effect="rail"]`, 'Fade');
    expect((await rows()).rail).toBe('fade');
    const play = studio.locator('[data-piece-play="rail"]');
    await play.scrollIntoViewIfNeeded();
    // (the preview follows the answer a moment later, and its own entrance plays then: that is over first)
    await page.waitForTimeout(3000);
    const hidden = studio.evaluate(async (el) => {
        const find = (/** @type {any} */ card, /** @type {string} */ suffix) => { for (const [i, c] of (card._config?.cards ?? []).entries()) { const inner = card._cardElements?.[i]; if (String(c.id).endsWith(suffix)) return inner?.localName === 'lcards-layout-card' ? inner : inner?.querySelector?.('lcards-layout-card'); } return null; };
        // (the preview builds its cards again when an answer changes: the rail is looked up at each frame)
        const t0 = performance.now(); let seen = 0;
        while (performance.now() - t0 < 2500) { await new Promise((r) => requestAnimationFrame(r)); seen = Math.max(seen, (find(/** @type {any} */ (el)._previewEl, '_rail')?._cardElements ?? []).filter((/** @type {HTMLElement} */ c) => c.style.visibility === 'hidden').length); }
        return seen;
    });
    await play.click();
    expect(await hidden).toBeGreaterThan(3);
    // a drawer's rows: its play button opens the drawer in the preview first, and the drawer is marked then
    await pick(`${STUDIO} ha-selector[data-piece-effect="layers"]`, 'Glitch');
    await studio.locator('[data-piece-play="layers"]').click();
    await expect(studio.locator('[data-piece-mark="layers"]')).toBeVisible({ timeout: 8000 });
    await admin.call({ type: 'lcards/console/set', console: CONSOLE, values: { 'drawer.layers': false } }).catch(() => {});

    // kept and saved: the answers stay with the layout, and each piece has its entrance where it is
    await clickOn(page, `${STUDIO} ha-button[data-action="keep"]`);
    await clickOn(page, `${STUDIO} ha-button[slot="primaryAction"]`);
    await expect(studio).toHaveCount(0);
    await expect.poll(async () => (await held(page, 'cards')).held?.length, { timeout: 10_000 }).toBeGreaterThanOrEqual(8);
    const { held: card } = await held(page);
    expect(card.starter.answers).toMatchObject({ entrances: 'own', entrance_pieces: { rail: 'fade', layers: 'glitch', marks: 'none', header: 'fade', map: 'fade' } });
    const cards = flat(card.cards), of = (/** @type {string} */ suffix) => cards.find((c) => c.id === `${CONSOLE}_${suffix}`);
    expect([of('rail').layout.entrance.preset, of('layers').layout.entrance.preset, of('marks').layout.entrance, of('header').layout.entrance]).toEqual(['fade', 'glitch', undefined, { preset: 'fade', order: 'reading', step: 0 }]);
    expect(card.layout.entrance).toEqual({ preset: 'fade', order: 'reading', step: 90 });
    expect([card.layout.areas.header.entrance, card.layout.areas.globe.entrance, card.layout.areas.layers.entrance]).toEqual([{ order: 1 }, { order: 2 }, { skip: true }]);
    await admin.call({ type: 'lcards/console/declare', console: CONSOLE, scope: null }).catch(() => {});
    expect(errors).toEqual([]);
});

test('a frame: the gallery shows ten with pictures; one goes into a card with its heading and its empty, named areas', async () => {
    await openDialog(page, { type: 'custom:lcards-layout-card', layout: {}, cards: [] }, 'lcards-layout-card-editor');
    await clickOn(page, 'ha-button[data-action="studio"]');
    const studio = page.locator(STUDIO);
    const tiles = studio.locator('lcards-form-section[data-group="view"] button.starter-tile');
    await expect(tiles).toHaveCount(10);
    await expect.poll(() => tiles.locator('img').evaluateAll((imgs) => imgs.filter((/** @type {any} */ i) => i.naturalWidth > 0).length), { timeout: 15_000 }).toBe(10);
    await clickOn(page, `${STUDIO} button[data-starter="frame_classic_bracket"]`);
    await typeInto(page, `${STUDIO} ha-selector[data-param="heading"]`, 'Deck four');
    await clickOn(page, `${STUDIO} ha-button[data-action="use"]`);
    await clickOn(page, `${STUDIO} ha-button[slot="primaryAction"]`);
    await expect(studio).toHaveCount(0);
    await expect.poll(async () => (await held(page, 'cards')).held?.length, { timeout: 10_000 }).toBeGreaterThan(3);
    const { held: card } = await held(page);
    for (const area of ['display', 'readings', 'gauges', 'controls']) expect(card.layout['grid-template-areas']).toContain(area);
    const text = JSON.stringify(card.cards);
    expect(text).toContain('"DECK FOUR"');
    expect(text).not.toContain('"entity"');
    expect(errors).toEqual([]);
});

test('a blank layout view offers Start from a starter in its edit bar; the Studio saves the console into the view', async () => {
    await closeDialog(page).catch(() => {});
    await page.goto('/lcards-test/starter?edit=1');
    const button = page.locator('lcards-layout-view ha-button[data-action="studio"] >> visible=true').first();
    await expect(button).toBeVisible({ timeout: 40_000 });
    await expect(button).toContainText('Start from a starter');
    await button.click();
    const studio = page.locator(STUDIO);
    await expect(studio.locator('ha-tab-group-tab[value="starters"]')).toHaveAttribute('active', '');
    await clickOn(page, `${STUDIO} button[data-starter="weather_console"]`);
    await openSection(page, 'advanced');
    await typeInto(page, `${STUDIO} ha-selector[data-param="console_id"]`, CONSOLE);
    // a blank view has nothing to lose: Use does not ask
    await clickOn(page, `${STUDIO} ha-button[data-action="use"]`);
    await expect.poll(() => studio.locator('ha-tab-group-tab[value^="card-"]').count(), { timeout: 10_000 }).toBeGreaterThanOrEqual(7);
    // the preview fills the canvas, whatever height the view has on a dashboard
    const box = await studio.locator('#canvas').boundingBox();
    const grid = await studio.locator('#canvas > lcards-layout-card').boundingBox();
    expect(Math.abs(grid.height - box.height)).toBeLessThan(6);
    await clickOn(page, `${STUDIO} ha-button[slot="primaryAction"]`);
    await expect(studio).toHaveCount(0);

    // the dashboard as Home Assistant stored it: the view's own keys kept, the starter's view grid and cards in it
    const view = async () => (await admin.call({ type: 'lovelace/config', url_path: 'lcards-test' })).views.find((v) => v.path === 'starter');
    await expect.poll(async () => (await view()).cards?.length, { timeout: 15_000 }).toBeGreaterThanOrEqual(7);
    const saved = await view();
    expect([saved.type, saved.title, saved.theme]).toEqual(['custom:lcards-layout-view', 'Starter', 'LCARS Zeldaar']);
    expect(saved.layout.height).toContain('100dvh');
    // (the rail, the layers' and the marks' drawers, then the map)
    expect(saved.layout['grid-template-areas']).toMatch(/rail layers marks (band|globe)/);
    // the drawers: areas of the view on the console's keys, with the view's own console named
    expect(saved.console).toBe(CONSOLE);
    // (a new console powers up: the view gives its pieces their turn, and a drawer is simply there when it opens)
    expect(saved.layout.areas.layers).toEqual({ visible: { when: { key: 'drawer.layers', state: true, default: false } }, entrance: { skip: true } });
    expect([saved.layout.entrance, saved.layout.areas.header.entrance]).toEqual([{ preset: 'fade', order: 'reading', step: 90 }, { order: 1 }]);
    expect(saved.id).toBeUndefined();
    expect(flat(saved.cards).find((c) => c.type === 'custom:lcards-astrometrics-card').console).toBe(CONSOLE);
    // and the view draws it: the button is the plain Studio one now
    await expect(page.locator('lcards-layout-view lcards-astrometrics-card')).toHaveCount(1, { timeout: 20_000 });
    await expect(page.locator('lcards-layout-view ha-button[data-action="studio"] >> visible=true').first()).toContainText('Studio');
    // the view remembers its starter, the answers and a mark of what was built (starter.built)
    expect([saved.starter.id, saved.starter.answers.console_id]).toEqual(['weather_console', CONSOLE]);
    expect(saved.starter.built).toMatch(/^[a-z0-9]{1,16}$/);
    // opened again from what Home Assistant stored: the answers are filled in, and Use again can say that
    // nothing was changed by hand since (the mark still fits the stored view)
    await page.locator('lcards-layout-view ha-button[data-action="studio"] >> visible=true').first().click();
    await clickOn(page, `${STUDIO} ha-tab-group-tab[value="starters"]`);
    await clickOn(page, `${STUDIO} button[data-starter="weather_console"]`);
    await expect(studio.locator('[data-starter-made]')).toHaveCount(1);
    await expect(studio.locator('ha-button[data-action="use"]')).toContainText('Use again');
    await clickOn(page, `${STUDIO} ha-button[data-action="use"]`);
    const again = page.locator('ha-dialog:has-text("again from your answers")');
    await expect(again).toContainText('Nothing in it was changed by hand since the starter built it.');
    await again.locator('ha-button:has-text("Cancel")').click();
    await page.waitForTimeout(600);
    await clickOn(page, `${STUDIO} ha-button[slot="secondaryAction"]`);
    await expect(studio).toHaveCount(0);
    expect(errors).toEqual([]);
});
