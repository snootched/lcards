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
 * The font picker every editor uses (lcards-font-selector): fonts LCARdS ships
 * first, then the bring-your-own ones labelled "(BYOF)", and a note with the
 * folder and the fallback when one is picked.
 */
test('font picker: BYOF fonts come last, labelled, with a note when picked', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    const st = await page.evaluate(async () => {
        await customElements.get('lcards-button').getConfigElement();
        await customElements.whenDefined('lcards-font-selector');
        const read = async (value) => {
            const el = /** @type {any} */ (document.createElement('lcards-font-selector'));
            el.value = value;
            document.body.appendChild(el);
            await el.updateComplete;
            const options = el.renderRoot.querySelector('ha-selector').selector.select.options;
            const note = el.renderRoot.querySelector('.byof-note');
            el.remove();
            return { options, note: note?.textContent.replace(/\s+/g, ' ').trim() ?? null, link: note?.querySelector('a')?.href ?? null };
        };
        return { antonio: await read('Antonio'), handel: await read('lcards_handel_gothic') };
    });
    const labels = st.antonio.options.map((o) => o.label);
    const firstByof = labels.findIndex((l) => l.endsWith('(BYOF)'));
    expect(firstByof).toBeGreaterThan(0);
    expect(labels.slice(firstByof).every((l) => l.endsWith('(BYOF)'))).toBe(true);
    expect(st.antonio.options.find((o) => o.value === 'Antonio').label).not.toContain('BYOF');
    expect(st.antonio.options.find((o) => o.value === 'lcards_michroma').label).toBe('Michroma');
    expect(st.antonio.options.find((o) => o.value === 'lcards_handel_gothic').label).toBe('Handel Gothic (BYOF)');
    expect(st.antonio.note).toBeNull();
    expect(st.handel.note).toContain('/config/www/lcards/fonts/lcards_handel_gothic.otf');
    expect(st.handel.note).toContain('Antonio is used');
    expect(st.handel.link).toMatch(/\/configuration\/fonts\.html#bring-your-own-fonts$/);
});
