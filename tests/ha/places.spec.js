/**
 * The Places sub-tab (LCARdS Config > Weather) against the dev Home Assistant: places made
 * from its zones, a weather service linked, a reading's source chosen, a sensor left out; and
 * another open page takes the change. The stored list is put back at the end.
 */
import { test, expect } from '@playwright/test';
import { HAClient, HA_URL, readToken } from './ha-client.mjs';

const TOKEN = readToken();
test.skip(!TOKEN, 'HA_TOKEN (or .ha-token) not set: skipping real-HA tests');

/** @type {HAClient} */
let client;
/** @type {any} */
let before;
const stored = async () => (await client.call({ type: 'lcards/storage/get', key: 'places' }))?.value ?? null;

test.beforeAll(async () => { client = await HAClient.connect(/** @type {string} */ (TOKEN)); before = await stored(); });
test.beforeEach(async ({ page }) => {
    await client.call({ type: 'lcards/storage/delete', key: 'places' });
    await page.addInitScript(({ token, hassUrl }) => {
        localStorage.setItem('hassTokens', JSON.stringify({ access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl, clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '' }));
    }, { token: TOKEN, hassUrl: HA_URL });
});
test.afterAll(async () => {
    if (before) await client.call({ type: 'lcards/storage/set', data: { places: before } });
    else await client.call({ type: 'lcards/storage/delete', key: 'places' });
    client.close();
});

test('places from zones, a second service, a source for one reading and for its forecast, a sensor left out, and another page follows', async ({ page, context }) => {
    /** @type {string[]} */
    const errors = [];
    // (Home Assistant's own bundle throws on a page that opens with a token alone: only ours count)
    page.on('pageerror', (e) => { if (/\/lcards\//.test(e.stack ?? '')) errors.push(e.message); });
    await page.goto('/lcards-config?tab=weather');
    const view = page.locator('lcards-places-view');
    // the first time: the zones are offered, those with a weather entity of their name ticked
    const islands = view.locator('[data-zone="zone.toronto_islands"]');
    await expect(islands).toBeVisible({ timeout: 30_000 });
    await expect(islands.locator('input')).toBeChecked();
    for (const box of await view.locator('.tick input').all()) await box.setChecked(false);
    await islands.locator('input').check();
    await view.locator('[data-action="make-places"]').click();
    const detail = view.locator('[data-detail="toronto_islands"]');
    await expect(detail).toBeVisible();
    await expect(detail.locator('.source')).toHaveCount(1);
    await expect(detail.locator('[data-reading="temperature"] td').nth(1)).toHaveText(/°/);
    // its position is the zone's
    await expect(detail.locator('.row[data-zone="zone.toronto_islands"]')).toContainText('its position');

    // nothing is stored until Save; Discard goes back
    expect(await stored()).toBeNull();
    await expect(view.locator('.bar')).toContainText('Unsaved changes');
    await view.locator('[data-action="discard"]').click();
    await expect(islands).toBeVisible();
    for (const box of await view.locator('.tick input').all()) await box.setChecked(false);
    await islands.locator('input').check();
    await view.locator('[data-action="make-places"]').click();
    const save = async () => { await view.locator('[data-action="save"]').click(); await expect(view.locator('.bar')).toHaveAttribute('data-dirty', 'no'); };
    await save();

    // another page is open: it takes what is changed here
    const other = await context.newPage();
    await other.goto('/lcards-config?tab=weather');
    await expect(other.locator('lcards-places-view .source')).toHaveCount(1, { timeout: 30_000 });

    // a second service, through Home Assistant's own picker
    await page.bringToFront();
    await detail.locator('[data-add="entity"]').click();
    const picker = detail.locator('[data-form="add"] ha-selector');
    await expect(picker.locator('ha-entity-picker')).toBeVisible();
    await picker.evaluate((el) => el.dispatchEvent(new CustomEvent('value-changed', { detail: { value: 'weather.toronto' }, bubbles: true, composed: true })));
    await expect(detail.locator('.source')).toHaveCount(2);
    await expect(detail.locator('[data-form="add"]')).toHaveCount(0);
    await expect(other.locator('lcards-places-view .source')).toHaveCount(1);
    // (the draft is there after a look at another sub-tab)
    await page.locator('ha-tab-group-tab[data-sub-tab="sources"]').click();
    await expect(view).toHaveCount(0);
    await page.locator('ha-tab-group-tab[data-sub-tab="places"]').click();
    await expect(detail.locator('.source')).toHaveCount(2);
    await save();
    await expect(other.locator('lcards-places-view .source')).toHaveCount(2);

    // the temperature from the second source: the page says it is a choice, and it can be taken back
    const row = detail.locator('[data-reading="temperature"]');
    const second = await detail.locator('.source').nth(1).getAttribute('data-source');
    /** Pick a source in one of the reading's drop-down lists @param {number} at */
    const pick = async (at) => {
        await row.locator('ha-dropdown').nth(at).locator('ha-button').click();
        await row.locator('ha-dropdown').nth(at).locator(`ha-dropdown-item[value="${second}"]`).click();
        await expect(row.locator('ha-dropdown').nth(at)).toHaveAttribute('data-value', /** @type {string} */ (second));
    };
    await pick(0);
    await expect(row.locator('.link')).toHaveCount(1);
    // its forecast has a choice of its own; both services forecast it, also after the wait in which an unused forecast is let go
    await page.waitForTimeout(11_000);
    await expect(row.locator('ha-dropdown')).toHaveCount(2);
    await expect(row.locator('ha-dropdown').nth(1)).not.toHaveAttribute('data-value', /** @type {string} */ (second));
    await pick(1);
    await save();
    expect((await stored()).places[0]).toMatchObject({ readings: { temperature: second }, forecasts: { temperature: second } });
    await row.locator('.link').first().click();
    await row.locator('.link').first().click();
    await expect(row.locator('.link')).toHaveCount(0);

    // a sensor left out, and taken back
    await detail.locator('.source .chevron').first().click();
    await detail.locator('.sensor').nth(1).locator('.link', { hasText: 'leave out' }).click();
    await expect(detail.locator('.left-out')).toBeVisible();
    await detail.locator('.left-out .link').click();
    await expect(detail.locator('.left-out')).toHaveCount(0);

    // the order by dragging its handle
    const grips = detail.locator('.grip');
    const from = await grips.nth(1).boundingBox(), to = await grips.nth(0).boundingBox();
    if (!from || !to) throw new Error('no handles');
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(from.x + from.width / 2, to.y + 10, { steps: 12 });
    await page.mouse.move(from.x + from.width / 2, to.y - 6, { steps: 6 });
    await page.mouse.up();
    await expect(detail.locator('.source').first()).toHaveAttribute('data-source', /** @type {string} */ (second));
    await save();
    expect((await stored()).places[0].order[0]).toBe(second);
    expect(errors).toEqual([]);
});

test('a latitude that cannot be leaves the place where it was, not at the first digits typed', async ({ page }) => {
    await page.goto('/lcards-config?tab=weather');
    const view = page.locator('lcards-places-view');
    const islands = view.locator('[data-zone="zone.toronto_islands"]');
    await expect(islands).toBeVisible({ timeout: 30_000 });
    for (const box of await view.locator('.tick input').all()) await box.setChecked(false);
    await islands.locator('input').check();
    await view.locator('[data-action="make-places"]').click();
    await view.locator('[data-action="move"]').click();
    const latitude = () => view.evaluate((/** @type {any} */ v) => v._service.resolve('toronto_islands')?.position?.latitude);
    const was = await latitude();
    const field = view.locator('[data-form="position"] .pair input').first();
    await field.fill('');
    await field.pressSequentially('12', { delay: 80 });
    await expect.poll(latitude).toBe(12);
    await page.keyboard.type('3');
    await expect.poll(latitude).toBe(was);
    expect(await stored()).toBeNull();
});
