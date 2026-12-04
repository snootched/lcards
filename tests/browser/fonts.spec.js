/**
 * Antonio, the default font, comes from LCARdS itself (/lcards/fonts/), never
 * from Google Fonts: dashboards without internet keep it (2026-11-30).
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

test('Antonio loads from the bundle and nothing asks Google Fonts', async ({ page }) => {
    const external = [];
    page.on('request', (r) => { if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) external.push(r.url()); });
    await mountCase(page, 'button-lozenge');
    await expect.poll(() => page.evaluate(async () => {
        await document.fonts.load('24px Antonio');
        return document.fonts.check('24px Antonio');
    }), { timeout: 10_000 }).toBe(true);
    const sources = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name).filter((n) => /antonio/i.test(n)));
    expect(sources.some((n) => n.includes('/lcards/fonts/antonio-variablefont_wght-webfont.woff2'))).toBe(true);
    expect(external).toEqual([]);
    await expectNoErrors(page);
});

/**
 * The WOFF2/WOFF must be the official TTF re-wrapped, not a "webfont" conversion:
 * the old files (until 2026-12-02) had rewritten vertical metrics (ascent 0.8 em
 * instead of 1.155 em) and only one weight, which lifted every Antonio text with
 * line-height 1 and clipped its tops (HA-LCARS sidebar, badges, header title).
 */
test('the bundled Antonio keeps the official metrics and its weight axis', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    const m = await page.evaluate(async () => {
        await document.fonts.load('100px Antonio');
        await document.fonts.load('700 100px Antonio');
        const c = document.createElement('canvas').getContext('2d');
        c.font = '100px Antonio';
        const thin = c.measureText('MMMMMMMMMM');
        c.font = '700 100px Antonio';
        const bold = c.measureText('MMMMMMMMMM');
        return { ascent: thin.fontBoundingBoxAscent, descent: thin.fontBoundingBoxDescent, thin: thin.width, bold: bold.width };
    });
    // Official Antonio: ascent 2365 and descent 285 of 2048 units per em (115.5
    // and 13.9 px at 100px; canvas rounds); the old file gave 80 and 20.
    expect(m.ascent).toBeGreaterThanOrEqual(115);
    expect(m.ascent).toBeLessThanOrEqual(116);
    expect(m.descent).toBeGreaterThanOrEqual(13);
    expect(m.descent).toBeLessThanOrEqual(15);
    // A variable font: bold is wider than regular, not the same single weight.
    expect(m.bold).toBeGreaterThan(m.thin * 1.05);
});

/**
 * A bring-your-own font (not shipped, 2026-12) keeps its key: with no copy of the
 * user's own in /lcards-user/fonts/, its face loads the shipped Antonio, so text
 * never drops to the browser's default font.
 */
test('a BYOF key loads and draws as Antonio when the user has no copy', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    const r = await page.evaluate(async () => {
        await window.lcards.core.assetManager.loadFont('lcards_handel_gothic');
        const link = /** @type {HTMLLinkElement | null} */ (document.getElementById('lcards-font-lcards_handel_gothic'));
        if (link && !link.sheet) await new Promise((done) => link.addEventListener('load', done, { once: true }));
        await document.fonts.load("40px 'lcards_handel_gothic'");
        await document.fonts.load('40px Antonio');
        const c = document.createElement('canvas').getContext('2d');
        c.font = "40px 'lcards_handel_gothic'";
        const byof = c.measureText('LCARS 47').width;
        c.font = '40px Antonio';
        const antonio = c.measureText('LCARS 47').width;
        const listed = window.lcards.core.assetManager.listFonts().find((f) => f.key === 'lcards_handel_gothic');
        return { loaded: document.fonts.check("40px 'lcards_handel_gothic'"), href: link?.href, byof, antonio, listed };
    });
    expect(r.loaded).toBe(true);
    expect(r.href).toMatch(/lcards_handel_gothic\.css\?v=/);
    expect(r.byof).toBeCloseTo(r.antonio, 0);
    expect(r.listed).toMatchObject({ byof: true, fallback: 'Antonio' });
});

/**
 * The upgrade from 2026.11.0 (F0): cards loaded fonts through a second loader that
 * linked /lcards/fonts/<key>.css without ?v=. /lcards/ is served with long cache
 * headers, so a browser kept 2026.11.0's CSS, which names the deleted font file,
 * and drew the text in its default font. Every font CSS a card asks for now
 * carries the version, so a cached copy is never reused after an update.
 */
test('a card naming a font key requests only versioned font CSS, one link per key', async ({ page }) => {
    const css = [];
    page.on('request', (r) => { if (/\/lcards\/fonts\/[^/]+\.css/.test(r.url())) css.push(r.url()); });
    await mountCase(page, 'button-byof-font');
    await expect.poll(() => page.evaluate(() => !!document.getElementById('lcards-font-lcards_microgramma')), { timeout: 10_000 }).toBe(true);
    await page.evaluate(() => window.lcards.loadFont('lcards_microgramma, Antonio'));
    const links = await page.evaluate(() => [...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => l.getAttribute('href')).filter((h) => h?.includes('/fonts/')));
    expect(css.length).toBeGreaterThan(0);
    for (const url of css) expect(url).toMatch(/\.css\?v=/);
    expect(links.filter((h) => h.includes('lcards_microgramma'))).toHaveLength(1);
    await expectNoErrors(page);
});

/**
 * The font picker every editor uses (lcards-font-selector): Antonio, the shipped
 * fonts A to Z, then the bring-your-own fonts the user has a copy of ("My fonts",
 * from the media source) labelled "(BYOF, installed)", then the others "(BYOF)",
 * with a note when one is picked.
 */
test('font picker: order, BYOF labels, installed copies and the note', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    const st = await page.evaluate(async () => {
        await customElements.get('lcards-button').getConfigElement();
        await customElements.whenDefined('lcards-font-selector');
        // A fake Home Assistant whose My fonts folder holds a Swiss 911 copy
        const hass = { callWS: async (msg) => (msg.media_content_id === 'media-source://lcards/my_fonts'
            ? { children: [{ media_content_id: 'media-source://lcards/my_fonts/lcards_swiss_911.otf', can_expand: false }] }
            : { children: [] }) };
        const read = async (value) => {
            const el = /** @type {any} */ (document.createElement('lcards-font-selector'));
            el.hass = hass;
            el.value = value;
            document.body.appendChild(el);
            await el.updateComplete;
            await new Promise((r) => setTimeout(r, 50));
            await el.updateComplete;
            const options = el.renderRoot.querySelector('ha-selector').selector.select.options;
            const note = el.renderRoot.querySelector('.byof-note');
            el.remove();
            return { options, note: note?.textContent.replace(/\s+/g, ' ').trim() ?? null, link: note?.querySelector('a')?.href ?? null };
        };
        const before = { antonio: await read('Antonio'), handel: await read('lcards_handel_gothic'), swiss: await read('lcards_swiss_911') };
        // With Home Assistant's generic picker (a stand-in here: the harness has no
        // Home Assistant elements) the fonts sit under section headers
        if (!customElements.get('ha-generic-picker')) customElements.define('ha-generic-picker', class extends HTMLElement {});
        const el = /** @type {any} */ (document.createElement('lcards-font-selector'));
        el.hass = hass;
        el.value = 'lcards_klingon';
        document.body.appendChild(el);
        await el.updateComplete;
        await new Promise((r) => setTimeout(r, 50));
        await el.updateComplete;
        const picker = el.renderRoot.querySelector('ha-generic-picker');
        const items = picker.getItems().map((i) => (typeof i === 'string' ? `# ${i}` : `${i.primary}${i.secondary ? ` / ${i.secondary}` : ''}`));
        const closed = picker.valueRenderer('lcards_klingon').strings.join('').includes('headline');
        const closedLabel = picker.valueRenderer('lcards_klingon').values[0];
        el.remove();
        return { ...before, items, closed, closedLabel };
    });
    const labels = st.antonio.options.map((o) => o.label);
    expect(labels[0]).toBe('Antonio (Default)');
    const installed = labels.indexOf('Swiss 911 (BYOF, installed)');
    const firstByof = labels.findIndex((l) => l.endsWith('(BYOF)'));
    expect(installed).toBeGreaterThan(0);
    expect(installed).toBeLessThan(firstByof);
    expect(labels.slice(firstByof).every((l) => l.endsWith('(BYOF)'))).toBe(true);
    expect(labels.slice(0, installed).some((l) => /BYOF/.test(l))).toBe(false);
    expect(st.antonio.options.find((o) => o.value === 'lcards_michroma').label).toBe('Michroma');
    expect(st.antonio.note).toBeNull();
    expect(st.handel.note).toContain('Add your file in LCARdS Config > Fonts');
    expect(st.handel.note).toContain('lcards_handel_gothic.otf');
    expect(st.handel.note).toContain('Antonio is used');
    expect(st.handel.link).toMatch(/\/configuration\/fonts\.html#bring-your-own-fonts$/);
    expect(st.swiss.note).toContain('your own file in /config/www/lcards/fonts/ is used');

    expect(st.items.filter((i) => i.startsWith('# '))).toEqual(['# Default', '# Standard', '# Alien scripts', '# Bring your own: installed', '# Bring your own: not installed']);
    expect(st.items[0]).toBe('# Default');
    expect(st.items[1]).toBe('Antonio');
    expect(st.items).toContain('Borg');
    expect(st.items).toContain('Klingon / Alien script');
    expect(st.items.indexOf('Swiss 911')).toBe(st.items.indexOf('# Bring your own: installed') + 1);
    expect(st.closed).toBe(true);
    expect(st.closedLabel).toBe('[Alien] Klingon (BYOF)');
});

/**
 * Fonts everywhere (font manager step 3): lcards-fonts.css declares every shipped font
 * at startup, so an lcards_* family works in an element no LCARdS card made (another
 * card, a theme variable, a UIX style) without anything loading it first.
 */
test('a shipped lcards_ family works in a plain element: lcards-fonts.css is linked at startup', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    const r = await page.evaluate(async () => {
        const div = document.createElement('div');
        div.style.cssText = 'position:absolute;font: 40px lcards_michroma, monospace;white-space:nowrap';
        div.textContent = 'LCARS 47';
        document.body.append(div);
        await document.fonts.load('40px lcards_michroma');
        const c = document.createElement('canvas').getContext('2d');
        c.font = '40px lcards_michroma';
        const michroma = c.measureText('LCARS 47').width;
        c.font = '40px monospace';
        const mono = c.measureText('LCARS 47').width;
        return {
            link: document.getElementById('lcards-fonts-all')?.getAttribute('href'),
            ok: document.fonts.check('40px lcards_michroma'),
            loadedByKey: !!document.getElementById('lcards-font-lcards_michroma'),
            michroma, mono,
        };
    });
    expect(r.link).toMatch(/\/lcards\/fonts\/lcards-fonts\.css\?v=/);
    expect(r.loadedByKey).toBe(false);
    expect(r.ok).toBe(true);
    expect(Math.abs(r.michroma - r.mono)).toBeGreaterThan(5);
});

/**
 * The user fonts stylesheet (/api/lcards/fonts.css, served here by a route): it declares
 * a bring-your-own key with the user's file and size, the key's own BYOF CSS is never
 * added, and fonts_changed fetches it again so the page swaps fonts without a reload.
 */
test('the user fonts stylesheet: a BYOF key draws the user file at its size; fonts_changed swaps it live', async ({ page }) => {
    let revision = 1;
    await page.route('**/api/lcards/fonts.css*', (route) => route.fulfill({
        contentType: 'text/css',
        body: `@font-face { font-family: 'lcards_swiss_911'; src: url('/lcards/fonts/michroma-regular.woff2') format('woff2');
            font-weight: 400; font-style: normal; ${revision > 1 ? 'size-adjust: 150%;' : ''} }`,
    }));
    await mountCase(page, 'button-lozenge');
    const measure = () => page.evaluate(async () => {
        await document.fonts.load("40px 'lcards_swiss_911'");
        const c = document.createElement('canvas').getContext('2d');
        c.font = "40px 'lcards_swiss_911'";
        const byof = c.measureText('LCARS 47').width;
        c.font = '40px lcards_michroma';
        await document.fonts.load('40px lcards_michroma');
        return { byof, michroma: c.measureText('LCARS 47').width };
    });
    await page.evaluate(async () => {
        const am = window.lcards.core.assetManager;
        am.linkFontSheets({ userSheet: true });
        const link = /** @type {HTMLLinkElement} */ (document.getElementById('lcards-user-fonts'));
        if (!link.sheet) await new Promise((done) => link.addEventListener('load', done, { once: true }));
        await am.loadFont('lcards_swiss_911');
    });
    expect(await page.evaluate(() => !!document.getElementById('lcards-font-lcards_swiss_911'))).toBe(false);
    const first = await measure();
    expect(first.byof).toBeCloseTo(first.michroma, 0);

    revision = 2;
    await page.evaluate(async () => {
        const am = window.lcards.core.assetManager;
        await am.reloadUserFonts({ callWS: async () => ({ record: { version: 1, revision: 2, fonts: {} }, files: {} }) }, 2);
        const link = /** @type {HTMLLinkElement} */ (document.getElementById('lcards-user-fonts'));
        if (!link.sheet || !link.href.endsWith('r=2')) await new Promise((done) => link.addEventListener('load', done, { once: true }));
    });
    await expect.poll(async () => {
        const m = await measure();
        return Math.round((m.byof / m.michroma) * 100);
    }, { timeout: 10_000 }).toBe(150);
    await expectNoErrors(page);
});

/**
 * My fonts in the picker (font manager step 5): the user's own fonts from the fonts
 * record get their section, a font whose file is gone says so, an admin gets a link
 * to the Fonts tab, and a change in the Fonts tab (lcards-fonts-changed) reaches an
 * open picker without a reload.
 */
test('font picker: My fonts, a missing file, the Manage fonts link, live changes', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    const st = await page.evaluate(async () => {
        await customElements.get('lcards-button').getConfigElement();
        await customElements.whenDefined('lcards-font-selector');
        if (!customElements.get('ha-generic-picker')) customElements.define('ha-generic-picker', class extends HTMLElement {});
        const am = window.lcards.core.assetManager;
        am.linkFontSheets({ userSheet: true });
        const record = (fonts) => ({ record: { version: 1, revision: 1, fonts }, files: { 'Okuda.otf': { size: 1, mtime: 1 } } });
        await am.loadUserFontSettings({ callWS: async () => record({
            lcards_user_okuda: { name: 'Okuda', aliases: [], faces: [{ file: 'Okuda.otf', weight: 400, style: 'normal' }] },
            lcards_user_lost: { name: 'Lost Font', aliases: [], faces: [{ file: 'Gone.otf', weight: 400, style: 'normal' }] },
        }) });
        const hass = { user: { is_admin: true }, callWS: async () => record({}) };
        const el = /** @type {any} */ (document.createElement('lcards-font-selector'));
        el.hass = hass;
        el.value = 'lcards_user_lost';
        document.body.appendChild(el);
        await el.updateComplete;
        await new Promise((r) => setTimeout(r, 50));
        await el.updateComplete;
        const items = () => el.renderRoot.querySelector('ha-generic-picker').getItems()
            .map((i) => (typeof i === 'string' ? `# ${i}` : `${i.primary}${i.secondary ? ` / ${i.secondary}` : ''}`));
        const first = items();
        const note = el.renderRoot.querySelector('.byof-note')?.textContent.replace(/\s+/g, ' ').trim();
        const link = el.renderRoot.querySelector('a[href*="lcards-config"]')?.getAttribute('href');
        const custom = el._isCustomMode;
        // the Fonts tab adds a font: the open picker follows
        await am.reloadUserFonts({ callWS: async () => record({
            lcards_user_okuda: { name: 'Okuda', aliases: [], faces: [{ file: 'Okuda.otf', weight: 400, style: 'normal' }] },
            lcards_user_new: { name: 'Brand New', aliases: [], faces: [{ file: 'Okuda.otf', weight: 700, style: 'normal' }] },
        }) }, 2);
        await new Promise((r) => setTimeout(r, 50));
        await el.updateComplete;
        const after = items();
        el.remove();
        return { first, note, link, custom, after };
    });
    const my = st.first.indexOf('# My fonts');
    expect(my).toBeGreaterThan(st.first.indexOf('# Alien scripts'));
    expect(my).toBeLessThan(st.first.indexOf('# Bring your own: not installed'));
    expect(st.first.slice(my + 1, my + 3)).toEqual(['Lost Font / File missing', 'Okuda']);
    expect(st.note).toContain('Its file is missing, so Antonio is used');
    expect(st.link).toBe('/lcards-config?tab=fonts');
    expect(st.custom).toBe(false);
    expect(st.after).toContain('Brand New');
    expect(st.after).not.toContain('Lost Font / File missing');
});
