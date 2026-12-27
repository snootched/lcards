/**
 * Point markers (src/core/astrometrics/markers.js): the bracket shapes, a marker at a size of
 * its own (`marker: { shape, size }`), and a picture of the user's (`marker: { src }`) painted
 * in the point's colour through its own shape, or kept as it is (`tint: false`).
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const marks = (page) => page.evaluate(() => {
    const card = /** @type {any} */ (document.querySelector('#mount > *'));
    const out = {};
    for (const el of card.shadowRoot.querySelectorAll('.astro-label')) {
        const mk = el.querySelector('.mk');
        const name = [...el.querySelectorAll('.f')].map((f) => f.textContent).join('');
        if (!mk) continue;
        const svg = mk.querySelector('svg'), img = mk.querySelector('.mk-img');
        const box = (svg ?? img)?.getBoundingClientRect();
        const cs = img ? getComputedStyle(img) : null;
        out[name] = {
            kind: svg ? 'svg' : img ? 'image' : 'none',
            size: box ? [Math.round(box.width), Math.round(box.height)] : null,
            viewBox: svg?.getAttribute('viewBox') ?? null,
            mask: cs ? /url\(/.test(cs.maskImage || cs.webkitMaskImage || '') : null,
            painted: cs ? cs.backgroundColor : null,
            picture: cs ? /url\(/.test(cs.backgroundImage) : null,
        };
    }
    return out;
});

test('the bracket shapes, a size of its own, and a picture painted in the point\'s colour or kept as it is', async ({ page }) => {
    await mountCase(page, 'astro-markers');
    await expect.poll(async () => Object.keys(await marks(page)).sort(), { timeout: 30_000 }).toEqual(['AS IS', 'BRACKETS', 'CORNERS', 'OWN']);
    await expect.poll(async () => (await marks(page)).OWN.kind, { timeout: 10_000 }).toBe('image');
    const m = await marks(page);
    // a built-in at its own size, and one at 48 px: the same drawing in a larger box
    expect(m.CORNERS).toMatchObject({ kind: 'svg', size: [24, 24], viewBox: '-12 -12 24 24' });
    expect(m.BRACKETS).toMatchObject({ kind: 'svg', size: [48, 48], viewBox: '-12 -12 24 24' });
    // a picture: its shape is a mask over the point's colour (orange), so it recolours with the point
    expect(m.OWN).toMatchObject({ kind: 'image', size: [40, 40], mask: true, picture: false });
    expect(m.OWN.painted).not.toBe('rgba(0, 0, 0, 0)');
    // tint: false keeps the picture's own colours, at the default 32 px
    expect(m['AS IS']).toMatchObject({ kind: 'image', size: [32, 32], mask: false, picture: true });
    await page.screenshot({ path: 'test-results/astro-markers.png' });
    await expectNoErrors(page);
});
