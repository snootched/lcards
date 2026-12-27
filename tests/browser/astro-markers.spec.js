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
    await expect.poll(async () => Object.keys(await marks(page)).sort(), { timeout: 30_000 }).toEqual(['AS IS', 'BRACKETS', 'CORNER LEAD', 'CORNERS', 'OWN', 'SIDE LEAD']);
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

test('leader: { length } stands the text off its marker, on a line from the marker to the text', async ({ page }) => {
    await mountCase(page, 'astro-markers');
    const read = () => page.evaluate(() => {
        const card = /** @type {any} */ (document.querySelector('#mount > *'));
        const root = card.shadowRoot;
        const out = {};
        for (const el of root.querySelectorAll('.astro-label')) {
            const mk = el.querySelector('.mk'), f = el.querySelector('.f');
            if (!mk || !f) continue;
            const m = mk.getBoundingClientRect(), t = f.getBoundingClientRect();
            const item = card._scene.debug().labelItems.find((l) => l.id === el.dataset.id);
            out[f.textContent] = { m: [m.left, m.top, m.right, m.bottom].map(Math.round), t: [t.left, t.top, t.right, t.bottom].map(Math.round), lead: item?.lead ?? 0, shown: Number(getComputedStyle(el).opacity) > 0.5 };
        }
        // the lines drawn now: where each starts, how long it is and which way it points
        out.lines = [...root.querySelectorAll('.astro-leader')].filter((l) => Number(getComputedStyle(l).opacity) > 0.05).map((l) => {
            const tr = /translate3d\(([-\d.]+)px, ([-\d.]+)px, 0(?:px)?\) rotate\(([-\d.]+)rad\)/.exec(l.style.transform);
            // (a line is placed inside the label layer: on the page, add where the layer is)
            const layer = root.querySelector('.astro-labels').getBoundingClientRect();
            return tr ? { x: Number(tr[1]) + layer.left, y: Number(tr[2]) + layer.top, angle: Number(tr[3]), length: parseFloat(l.style.width) } : null;
        }).filter(Boolean);
        return out;
    });
    await expect.poll(async () => { const r = await read(); return !!r['SIDE LEAD']?.shown && !!r['CORNER LEAD']?.shown && r.lines.length === 2; }, { timeout: 30_000 }).toBe(true);
    const r = await read();
    const plain = r.CORNERS, side = r['SIDE LEAD'], corner = r['CORNER LEAD'];
    // without a leader the text sits beside its marker; with one it stands 20 px further off
    const gap = (p) => p.t[0] - p.m[2];
    expect(gap(side) - gap(plain)).toBeGreaterThanOrEqual(18);
    expect(gap(side) - gap(plain)).toBeLessThanOrEqual(22);
    // up and to the right: the text is above the marker's top and right of it
    expect(corner.t[0]).toBeGreaterThan(corner.m[2] + 15);
    expect(corner.t[3]).toBeLessThanOrEqual(corner.m[1]);
    // one line each, from the marker's edge toward the text: level for the side one, rising for the corner one
    const level = r.lines.find((l) => Math.abs(l.angle) < 0.05), rising = r.lines.find((l) => l.angle < -0.2);
    expect(level.length).toBeGreaterThan(8);
    expect(level.x).toBeGreaterThan((side.m[0] + side.m[2]) / 2);
    expect(level.x + level.length).toBeLessThanOrEqual(side.t[0]);
    expect(rising.length).toBeGreaterThan(8);
    await page.screenshot({ path: 'test-results/astro-markers-lead.png' });
    await expectNoErrors(page);
});

