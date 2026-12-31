/**
 * The demo's world weather console (lcards-demo-3/weather-console-world, 644 cards) on the dev
 * Home Assistant: what it says and what it costs while it opens and stands.
 *
 * - It opens without a warning from LCARdS, and its scene is built once. (2026-12-31: 19
 *   "Config validation warnings" and 208 "has no position" in a console log had nothing in
 *   the tests that would have noticed them. The first were the demo's trackers, gone after a
 *   restart: this makes them first. The second were tests/ha/places.spec.js changing the
 *   stored places under an open page.)
 * - A card is handed each batch of state changes once (not once more by every layout card
 *   it sits in), and works through a hass only when it brings a change of one of its own
 *   entities. A change of an entity reaches the cards that follow it, through Home
 *   Assistant's frontend SDK before the hass arrives.
 *
 * Needs `npm run build` and `npm run demo:push`. Changes a demo tracker's state and puts it back.
 */
import { test, expect } from '@playwright/test';
import { HAClient, HA_URL, readToken, ensureDemoTrackers } from './ha-client.mjs';

const TOKEN = readToken();
const VIEW = '/lcards-demo-3/weather-console-world';
const TRACKER = 'device_tracker.lcards_demo_shuttle';

test.skip(!TOKEN, 'HA_TOKEN (or .ha-token) not set: skipping real-HA tests');
test.describe.configure({ timeout: 120_000 });

/** @type {HAClient} */
let admin;

test.beforeAll(async () => {
    admin = await HAClient.connect(TOKEN);
    const board = await admin.call({ type: 'lovelace/config', url_path: 'lcards-demo-3' }).catch(() => null);
    test.skip(!board?.views?.some((/** @type {any} */ v) => v.path === 'weather-console-world'), 'the demo dashboard has no world console: npm run demo:push');
    await ensureDemoTrackers(admin);
});

test.afterAll(() => admin?.close());

/** Open the console, with what LCARdS says on the way. */
async function open(page) {
    /** @type {string[]} */
    const said = [];
    page.on('console', (m) => { if ((m.type() === 'warning' || m.type() === 'error') && /lcards/i.test(m.text())) said.push(m.text().replace(/^.*font-weight: bold; /, '').slice(0, 220)); });
    page.on('pageerror', (e) => { if (/lcards/i.test(`${e.message}\n${e.stack}`)) said.push(`page error: ${e.message}`); });
    await page.addInitScript(({ token, hassUrl }) => {
        localStorage.setItem('hassTokens', JSON.stringify({
            access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl,
            clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '',
        }));
        localStorage.setItem('dockedSidebar', JSON.stringify('always_hidden'));
    }, { token: TOKEN, hassUrl: HA_URL });
    await page.goto(`${HA_URL}${VIEW}`);
    await page.waitForFunction(() => {
        const find = (/** @type {any} */ root) => { for (const el of root.querySelectorAll('*')) { if (el.localName === 'lcards-astrometrics-card') return el; if (el.shadowRoot) { const hit = find(el.shadowRoot); if (hit) return hit; } } return null; };
        return find(document)?._scene?.debug?.().ready === true;
    }, null, { timeout: 60_000 });
    return said;
}

test('the world console opens without a warning from LCARdS, and builds its scene once', async ({ page }) => {
    const said = await open(page);
    // (the layers and the feeds settle: a second build, or a late warning, would come in this time)
    await page.waitForTimeout(12_000);
    const scene = await page.evaluate(() => {
        const find = (/** @type {any} */ root) => { for (const el of root.querySelectorAll('*')) { if (el.localName === 'lcards-astrometrics-card') return el; if (el.shadowRoot) { const hit = find(el.shadowRoot); if (hit) return hit; } } return null; };
        const d = find(document)._scene.debug();
        return { builds: d.builds, failed: d.failed };
    });
    expect(scene).toEqual({ builds: 1, failed: false });
    expect(said, 'warnings and errors from LCARdS while the console opened').toEqual([]);
});

test('a card is handed each batch once and works through a hass only for its own entities; a change reaches its followers', async ({ page }) => {
    await open(page);
    // (the drawers' cards are built in idle steps after the load: until every layout card has its cards)
    await page.waitForFunction(() => {
        let layouts = 0, pending = 0;
        const walk = (/** @type {any} */ root) => { for (const el of root.querySelectorAll('*')) { if (el.localName === 'lcards-layout-card') { layouts++; if (el._buildPending?.()) pending++; } if (el.shadowRoot) walk(el.shadowRoot); } };
        walk(document);
        return layouts > 50 && pending === 0;
    }, null, { timeout: 60_000, polling: 1000 });
    await page.waitForTimeout(3_000);
    const cards = await page.evaluate((entity) => {
        const w = /** @type {any} */ (window);
        const owner = (/** @type {string} */ key) => { let p = customElements.get('lcards-button')?.prototype; while (p && !Object.getOwnPropertyDescriptor(p, key)) p = Object.getPrototypeOf(p); return p; };
        const beside = (/** @type {any} */ a, /** @type {any} */ b) => !a || Object.keys(b).some((k) => k !== 'states' && a[k] !== b[k]);
        const log = w.__quiet = { handed: 0, twice: 0, worked: 0, idle: /** @type {string[]} */ ([]), sdk: 0, ahead: 0, followers: 0, total: 0 };
        const p = owner('hass'), d = /** @type {PropertyDescriptor} */ (Object.getOwnPropertyDescriptor(p, 'hass'));
        Object.defineProperty(p, 'hass', { ...d, set(/** @type {any} */ h) {
            const before = this._hass;
            log.handed++;
            // (the same states record a second time, with nothing else new: another hand-over of the same batch)
            if (before && h && before.states === h.states && !beside(before, h)) log.twice++;
            d.set?.call(this, h);
        } });
        const o = owner('_onHassChanged'), worked = o._onHassChanged;
        o._onHassChanged = function (/** @type {any} */ now, /** @type {any} */ was) {
            log.worked++;
            // a card that takes every hass says so; any other must have had a reason
            if (was && !this._needsEveryHass() && !beside(was, now) && !this._followedChanged(was, now) && log.idle.length < 5) log.idle.push(`${this.localName} ${this.config?.id ?? ''}`);
            return worked.call(this, now, was);
        };
        const f = owner('_onFollowedStates'), followed = f._onFollowedStates;
        f._onFollowedStates = function (/** @type {any} */ states) {
            if (states && entity in states) { log.sdk++; if (this._hass?.states?.[entity] !== states[entity]) log.ahead++; }
            return followed.call(this, states);
        };
        const walk = (/** @type {any} */ root) => { for (const el of root.querySelectorAll('*')) { if (el._cardGuid) { log.total++; if (el._followedIds?.().includes(entity)) log.followers++; } if (el.shadowRoot) walk(el.shadowRoot); } };
        walk(document);
        return { total: log.total, followers: log.followers };
    }, TRACKER);
    expect(cards.total).toBeGreaterThan(300);
    expect(cards.followers).toBeGreaterThan(1);

    const before = (await admin.call({ type: 'get_states' })).find((/** @type {any} */ s) => s.entity_id === TRACKER);
    const next = before.state === 'home' ? 'not_home' : 'home';
    try {
        await admin.setState(TRACKER, next, before.attributes);
        // (some batches of the house's other changes pass too)
        await page.waitForTimeout(8_000);
        const log = await page.evaluate(() => /** @type {any} */ (window).__quiet);
        const shown = await page.evaluate((entity) => {
            /** @type {string[]} */ const out = [];
            const walk = (/** @type {any} */ root) => { for (const el of root.querySelectorAll('*')) { if (el._cardGuid && el.config?.entity === entity) out.push(String(el._entity?.state)); if (el.shadowRoot) walk(el.shadowRoot); } };
            walk(document);
            return out;
        }, TRACKER);

        expect(log.handed, 'cards were handed a hass').toBeGreaterThan(0);
        expect(log.twice, 'hand-overs of a batch a card already had').toBe(0);
        expect(log.idle, 'cards that worked through a hass that brought them nothing').toEqual([]);
        // only what had a reason worked: far fewer than were handed one
        expect(log.worked).toBeLessThan(log.handed / 4);
        // the SDK told every follower, and before its hass had the change (Home Assistant 2027.1; an older one has no hub and may tell after)
        expect(log.sdk).toBeGreaterThanOrEqual(cards.followers);
        expect(shown.length).toBeGreaterThan(0);
        expect(new Set(shown)).toEqual(new Set([next]));
    } finally {
        await admin.setState(TRACKER, before.state, before.attributes);
    }
});

test('selecting a place builds no map that does not show and gives no hidden card its config again; both are on the place when they show', async ({ page }) => {
    // (2026-12-31: a selection at ORBIT built the area map and the street map again and made 87 hidden cards
    // take their whole config again, in the frame it had to answer in: 0.9 to 1.0 s on a laptop)
    await open(page);
    await page.waitForFunction(() => {
        let layouts = 0, pending = 0;
        const walk = (/** @type {any} */ root) => { for (const el of root.querySelectorAll('*')) { if (el.localName === 'lcards-layout-card') { layouts++; if (el._buildPending?.()) pending++; } if (el.shadowRoot) walk(el.shadowRoot); } };
        walk(document);
        return layouts > 50 && pending === 0;
    }, null, { timeout: 60_000, polling: 1000 });
    await page.waitForTimeout(2_000);
    const set = (/** @type {Record<string, any>} */ values) => page.evaluate((v) => /** @type {any} */ (window).lcards.core.consoleStateService.set('weather_world', v, { local: true }), values);
    const state = () => page.evaluate(() => {
        const w = /** @type {any} */ (window);
        /** @type {any} */ let globe = null;
        const cards = { shown: 0, shownOnPlace: 0, hiddenWaiting: 0 };
        const walk = (/** @type {any} */ root) => { for (const el of root.querySelectorAll('*')) {
            if (el.localName === 'lcards-astrometrics-card') globe = el;
            if (el._cardGuid && el._writtenConfig && /weather/.test(String(el._resolvedEntity ?? ''))) {
                if (el.checkVisibility?.()) { cards.shown++; if (el._resolvedEntity === w.__placeWeather) cards.shownOnPlace++; } else if (el._entityKeyStale) cards.hiddenWaiting++;
            }
            if (el.shadowRoot) walk(el.shadowRoot);
        } };
        walk(document);
        const d = globe._scene.debug(), lat = (/** @type {string} */ id) => Math.round((d.objectInfo(id)?.centre?.[0] ?? 0) * 10) / 10;
        return { objectBuilds: d.objectBuilds, area: lat('weather_world_area'), streets: lat('weather_world_streets'), cards };
    });
    // a place other than the one selected now (Vancouver 49.3 N, Ottawa 45.4 N)
    const now = await page.evaluate(() => /** @type {any} */ (window).lcards.core.consoleStateService.get('weather_world', 'place'));
    const to = now === 'ottawa'
        ? { place: 'vancouver', 'place.weather': 'weather.engineering_vancouver_forecast', 'place.name': 'VANCOUVER', 'place.point': 'weather_world_place_vancouver', lat: 49.3 }
        : { place: 'ottawa', 'place.weather': 'weather.engineering_ottawa_forecast', 'place.name': 'OTTAWA', 'place.point': 'weather_world_place_ottawa', lat: 45.4 };
    const { lat, ...keys } = to;
    await page.evaluate((entity) => { /** @type {any} */ (window).__placeWeather = entity; }, to['place.weather']);
    const before = await state();
    expect(before.area).not.toBe(lat);
    await set({ 'view.level': 0, 'drawer.place': false, ...keys });
    await page.waitForTimeout(2_500);
    const selected = await state();
    // at ORBIT: nothing built again, the maps where they were, the hidden cards waiting
    expect(selected.objectBuilds).toBe(before.objectBuilds);
    expect([selected.area, selected.streets]).toEqual([before.area, before.streets]);
    expect(selected.cards.hiddenWaiting).toBeGreaterThan(20);
    // down to AREA: its map is built on the place as it comes into view
    await set({ 'view.level': 2 });
    await expect.poll(async () => (await state()).area, { timeout: 10_000 }).toBe(lat);
    // the deck opens: every card on it shows the place
    await set({ 'view.level': 0, 'drawer.place': true, 'deck.view': 'forecast' });
    await page.waitForTimeout(3_000);
    const deck = await state();
    expect(deck.cards.shown).toBeGreaterThan(5);
    expect(deck.cards.shownOnPlace).toBe(deck.cards.shown);
});
