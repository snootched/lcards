/**
 * Layer C: the HA-LCARS theme still works on this Home Assistant. Three things have to
 * agree: the theme file, Home Assistant's YAML loader and UIX (which puts the theme's styles
 * into Home Assistant's own elements). On 2027.1.0b0 two of them broke at once (2026-12-31):
 * PyYAML 6.0.5 kept only the last of the theme's three `<<:` lines, so every colour was gone,
 * and UIX 10.1 styled each card twice, so elbow bars came out twice as wide.
 *
 * Stock cards only (the `ha-lcars` view of the lcards-test dashboard). Reads the page; the
 * user's theme choice is not changed. HA_URL and HA_TOKEN point it at another instance.
 */
import { test, expect } from '@playwright/test';
import { HAClient, HA_URL, TEST_DASHBOARD, readToken, ensureDashboard } from './ha-client.mjs';

const TOKEN = readToken();
/** The shared blocks HA-LCARS merges into its themes; Home Assistant lists them as themes too. */
const PART = /^\(DO NOT USE/;
test.skip(!TOKEN, 'HA_TOKEN (or .ha-token) not set: skipping real-HA checks');

/** @type {Record<string, any>} */
let themes;
test.beforeAll(async () => {
    const client = await HAClient.connect(TOKEN);
    await ensureDashboard(client);
    themes = (await client.call({ type: 'frontend/get_themes' })).themes;
    client.close();
});
test.beforeEach(() => { test.skip(!Object.keys(themes).some((n) => PART.test(n)), 'HA-LCARS is not installed'); });

/** @param {import('@playwright/test').Page} page @param {string} path */
async function open(page, path) {
    await page.addInitScript(({ token, hassUrl }) => {
        localStorage.setItem('hassTokens', JSON.stringify({
            access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl,
            clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '',
        }));
    }, { token: TOKEN, hassUrl: HA_URL });
    await page.goto(path);
    await page.waitForFunction(() => !!(/** @type {any} */ (document.querySelector('home-assistant'))?.hass?.themes?.theme), null, { timeout: 40_000 });
    // On a browser's first visit Home Assistant shows its default theme until the user's choice
    // arrives, and UIX 11.0.0-beta.0 leaves the drawer without styles when it gets there first (4 of 7
    // first visits, 0 of 14 reloads, 2026-12-31). The browser remembers the choice: test a return visit.
    const read = () => page.evaluate(() => /** @type {any} */ (document.querySelector('home-assistant'))?.hass?.themes?.theme ?? '');
    await expect.poll(read, { timeout: 15_000 }).toMatch(/^LCARS /).catch(() => {});
    await page.reload();
    await expect.poll(read, { timeout: 15_000 }).toMatch(/^LCARS /).catch(() => {});
    const theme = await read();
    test.skip(!/^LCARS /.test(theme), `the test user's theme is "${theme}", not an HA-LCARS one`);
    return theme;
}

/** Every element UIX has styled: its tag, the kind of style, and the length of each style it got. */
const styled = (/** @type {import('@playwright/test').Page} */ page) => page.evaluate(() => {
    /** @type {Map<Element, Record<string, number[]>>} */
    const hosts = new Map();
    const walk = (/** @type {Document|ShadowRoot} */ root) => {
        for (const el of root.querySelectorAll('*')) {
            if (el.localName === 'uix-node') {
                const host = /** @type {ShadowRoot} */ (el.getRootNode()).host;
                const css = [...(el.shadowRoot?.querySelectorAll('style') ?? []), ...el.querySelectorAll('style')].reduce((n, s) => n + (s.textContent ?? '').trim().length, 0);
                const kinds = hosts.get(host) ?? {};
                (kinds[/** @type {any} */ (el).type] ??= []).push(css);
                hosts.set(host, kinds);
            }
            if (el.shadowRoot) walk(el.shadowRoot);
        }
    };
    walk(document);
    return [...hosts].map(([host, kinds]) => ({ tag: host.localName, kinds }));
});
const kindsOf = async (/** @type {import('@playwright/test').Page} */ page) =>
    [...new Set((await styled(page)).flatMap((h) => Object.entries(h.kinds).filter(([, css]) => css.some((n) => n > 0)).map(([kind]) => kind)))];

test('every HA-LCARS theme arrives with the variables of its shared blocks', () => {
    const parts = Object.entries(themes).filter(([name]) => PART.test(name));
    /** @type {Record<string, string[]>} */
    const missing = {};
    for (const [name, theme] of Object.entries(themes)) {
        if (!/^LCARS /.test(name)) continue;
        for (const [part, block] of parts) {
            const keys = Object.keys(block).filter((k) => k !== 'modes' && !(k in theme));
            // a variant such as "LCARS 25C" leaves the styles to the theme its card-mod-theme names
            const styles = Object.keys(block).some((k) => /^(card-mod|uix)-/.test(k));
            if (styles && (theme['card-mod-theme'] ?? theme['uix-theme']) !== name) continue;
            if (keys.length) missing[name] = [...(missing[name] ?? []), `${part}: ${keys.length} missing (${keys.slice(0, 3).join(', ')})`];
        }
    }
    expect(missing).toEqual({});
});

test('the theme reaches a dashboard: colours resolve, the chrome is styled, every card once', async ({ page }) => {
    const theme = await open(page, `/${TEST_DASHBOARD}/ha-lcars`);
    await expect.poll(() => kindsOf(page), { timeout: 20_000 }).toEqual(expect.arrayContaining(['root', 'sidebar', 'drawer', 'card', 'row']));
    await page.waitForTimeout(1500);   // (a second style on a card would arrive after the first)

    const vars = await page.evaluate(() => {
        const style = getComputedStyle(document.documentElement);
        return Object.fromEntries(['--primary-color', '--lcars-ui-primary', '--lcars-ui-secondary', '--lcars-background-color', '--font-family'].map((v) => [v, style.getPropertyValue(v).trim()]));
    });
    expect(Object.entries(vars).filter(([, value]) => !value).map(([name]) => name), `variables of "${theme}" not on the page`).toEqual([]);

    const cards = (await styled(page)).filter((h) => h.kinds.card);
    expect(cards.map((c) => c.tag)).toEqual(expect.arrayContaining(['hui-markdown-card', 'hui-entities-card', 'hui-button-card', 'hui-tile-card']));
    expect(cards.filter((c) => c.kinds.card.length !== 1).map((c) => `${c.tag} styled ${c.kinds.card.length} times`)).toEqual([]);
    expect(cards.filter((c) => !c.kinds.card[0]).map((c) => `${c.tag} got no styles`)).toEqual([]);
});

test('the theme reaches the settings and the more-info dialog', async ({ page }) => {
    await open(page, '/config/dashboard');
    await expect.poll(() => kindsOf(page), { timeout: 20_000 }).toEqual(expect.arrayContaining(['config', 'sidebar']));
    await page.evaluate(() => document.querySelector('home-assistant')?.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: 'sun.sun' } })));
    await expect.poll(() => kindsOf(page), { timeout: 20_000 }).toContain('more-info');
});
