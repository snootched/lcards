/**
 * #435: WebKit (Safari, iOS, the Companion app) skips every SVG transform, the
 * viewBox included, for positioned HTML inside a <foreignObject>: an MSD control
 * painted at its raw view box position and size while lines and the control's own DOM
 * box were right. getBoundingClientRect() can't see that, so this spec compares where
 * the pixels are with where the foreignObject is. The fix: the MSD's root SVG has no
 * viewBox and is scaled by a CSS transform (fitMsdRootSvg in lcards-anchor-helpers.js).
 *
 * Tagged @webkit: runs in the webkit project too (playwright.config.js).
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

/** The box of every lit (non-black) pixel in a screenshot of the page, in page px. */
async function paintedBox(page) {
    const png = (await page.screenshot()).toString('base64');
    return page.evaluate(async (b64) => {
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.width; c.height = img.height;
        const ctx = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
        ctx.drawImage(img, 0, 0);
        const { data } = ctx.getImageData(0, 0, c.width, c.height);
        let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
        for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
            const i = (y * c.width + x) * 4;
            if (data[i] + data[i + 1] + data[i + 2] > 120) {
                if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
            }
        }
        if (x1 < 0) return null;
        // screenshot px to CSS px (the webkit project emulates an iPad at device scale 2)
        const k = c.width / window.innerWidth;
        return { x: x0 / k, y: y0 / k, width: (x1 - x0 + 1) / k, height: (y1 - y0 + 1) / k };
    }, png);
}

// 800 = the view box width (scale 1); 1200 = scale 1.5. "offset" has a view box origin
// other than 0,0 and the control at a negative x.
for (const name of ['msd-control-scaled', 'msd-control-offset']) for (const width of ['800', '1200']) {
    test(`${name}: the control paints inside its foreignObject at width ${width}`, { tag: '@webkit' }, async ({ page }) => {
        await mountCase(page, name, { width });
        const fo = page.locator('#mount > *').locator('foreignObject#box');
        await expect(fo).toHaveCount(1, { timeout: 10_000 });
        const want = /** @type {{x:number,y:number,width:number,height:number}} */ (await fo.boundingBox());
        // 40,100 from the view box corner, 200 x 40, at the card's scale
        const k = Number(width) / 800;
        expect(want.width).toBeCloseTo(200 * k, 0);
        expect(want.height).toBeCloseTo(40 * k, 0);
        // the lozenge has drawn (its fill is in)
        await expect.poll(() => paintedBox(page), { timeout: 10_000 }).not.toBeNull();
        const got = /** @type {{x:number,y:number,width:number,height:number}} */ (await paintedBox(page));
        // A lozenge's rounded ends leave a pixel or two of anti-aliasing: 3 px of slack
        expect(Math.abs(got.x - want.x), `left: painted ${got.x}, box ${want.x}`).toBeLessThan(3);
        expect(Math.abs(got.y - want.y), `top: painted ${got.y}, box ${want.y}`).toBeLessThan(3);
        expect(Math.abs(got.width - want.width), `width: painted ${got.width}, box ${want.width}`).toBeLessThan(3);
        expect(Math.abs(got.height - want.height), `height: painted ${got.height}, box ${want.height}`).toBeLessThan(3);
        // and a pointer at the middle of the painted box reaches the control
        await fo.click({ trial: true, timeout: 5_000 });
        await expectNoErrors(page);
    });
}

test('the MSD root SVG follows its card when the card resizes', { tag: '@webkit' }, async ({ page }) => {
    await mountCase(page, 'msd-control-offset', { width: '800' });
    const fo = page.locator('#mount > *').locator('foreignObject#box');
    await expect(fo).toHaveCount(1, { timeout: 10_000 });
    await expect.poll(async () => Math.round((await fo.boundingBox())?.width ?? 0)).toBe(200);
    await page.evaluate(() => { /** @type {HTMLElement} */ (document.querySelector('#mount')).style.width = '400px'; });
    await expect.poll(async () => Math.round((await fo.boundingBox())?.width ?? 0)).toBe(100);
    const want = /** @type {{x:number,y:number,width:number,height:number}} */ (await fo.boundingBox());
    await expect.poll(async () => Math.round((await paintedBox(page))?.width ?? 0), { timeout: 5_000 }).toBeGreaterThan(95);
    const got = /** @type {{x:number,y:number,width:number,height:number}} */ (await paintedBox(page));
    expect(Math.abs(got.x - want.x)).toBeLessThan(3);
    expect(Math.abs(got.width - want.width)).toBeLessThan(3);
});
