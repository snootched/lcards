/**
 * The slider's value_tween: on a state change the fill, indicator and markers glide
 * from where they are to the new value in `duration` (default 500 ms), never flash
 * to the end first, and a change mid-glide continues from where the slider is.
 * Off (`enabled: false`) or under reduced motion they jump.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

/**
 * Change the state, then record the slider's shown value (and its first marker)
 * every frame for `ms`; `then` changes the state again after `thenAt` ms.
 */
async function record(page, state, ms, then) {
    return page.evaluate(async ({ state, ms, then }) => {
        const card = /** @type {any} */ (window).__card;
        const frames = [];
        const start = performance.now();
        window.__setState('input_number.demo_level', state);
        let retargeted = false;
        await new Promise((resolve) => {
            const tick = () => {
                const t = performance.now() - start;
                frames.push({ t, v: card._effectiveSliderValue(), m: card._displayMarkerValues?.[0] ?? null, moving: !!card._valueTween });
                if (then && !retargeted && t >= then.at) { retargeted = true; window.__setState('input_number.demo_level', then.state); }
                if (t < ms) requestAnimationFrame(tick); else resolve(undefined);
            };
            requestAnimationFrame(tick);
        });
        return frames;
    }, { state, ms, then });
}

test('value_tween: a change glides from the old value to the new one in about the duration', async ({ page }) => {
    await mountCase(page, 'slider-ring-markers', { width: '300', height: '300' });
    await page.waitForTimeout(400);
    const frames = await record(page, '80', 1100);
    expect(frames[0].v, 'no flash to the end first').toBeLessThan(45);
    for (let i = 1; i < frames.length; i++) expect(frames[i].v).toBeGreaterThanOrEqual(frames[i - 1].v - 1e-6);
    const mid = frames.filter(f => f.v > 45 && f.v < 75);
    expect(mid.length, 'frames in between').toBeGreaterThan(5);
    const reached = frames.find(f => Math.abs(f.v - 80) < 0.01);
    expect(reached, 'arrives').toBeTruthy();
    expect(reached.t).toBeGreaterThan(300);
    expect(reached.t).toBeLessThan(900);
    expect(frames.at(-1).moving, 'settled').toBe(false);
    // the templated marker ({entity.state}) glides with it
    const markers = frames.map(f => f.m).filter(m => m != null);
    expect(markers.some(m => m > 45 && m < 75)).toBe(true);
    expect(markers.at(-1)).toBe(80);
    await expectNoErrors(page);
});

test('value_tween: a change mid-glide continues from where the slider is', async ({ page }) => {
    await mountCase(page, 'slider-ring-markers', { width: '300', height: '300' });
    await page.waitForTimeout(400);
    const frames = await record(page, '90', 1300, { at: 200, state: '10' });
    let biggest = 0;
    for (let i = 1; i < frames.length; i++) biggest = Math.max(biggest, Math.abs(frames[i].v - frames[i - 1].v));
    expect(biggest, 'no jump between frames').toBeLessThan(20);
    expect(Math.max(...frames.map(f => f.v))).toBeLessThan(90);
    expect(frames.at(-1).v).toBe(10);
    expect(frames.at(-1).moving).toBe(false);
    await expectNoErrors(page);
});

test('value_tween: enabled false jumps straight to the new value', async ({ page }) => {
    await mountCase(page, 'slider-ring-markers', { width: '300', height: '300' });
    await page.evaluate(() => {
        const card = /** @type {any} */ (window).__card;
        window.__reconfigure({ ...card.config, value_tween: { enabled: false } });
    });
    await page.waitForTimeout(400);
    const frames = await record(page, '80', 300);
    expect(frames.filter(f => f.v > 45 && f.v < 75)).toHaveLength(0);
    expect(frames.at(-1).v).toBe(80);
    await expectNoErrors(page);
});

test('value_tween: reduced motion jumps straight to the new value', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await mountCase(page, 'slider-ring-markers', { width: '300', height: '300' });
    await page.waitForTimeout(400);
    const frames = await record(page, '80', 300);
    expect(frames.filter(f => f.v > 45 && f.v < 75)).toHaveLength(0);
    expect(frames.at(-1).v).toBe(80);
    await expectNoErrors(page);
});

test('value_tween: a spring ease overshoots and settles on the value', async ({ page }) => {
    await mountCase(page, 'slider-ring-markers', { width: '300', height: '300' });
    await page.evaluate(() => {
        const card = /** @type {any} */ (window).__card;
        window.__reconfigure({ ...card.config, value_tween: { ease: 'spring', duration: 400 } });
    });
    await page.waitForTimeout(400);
    const frames = await record(page, '80', 2500);
    expect(Math.max(...frames.map(f => f.v)), 'overshoots').toBeGreaterThan(80);
    expect(frames.at(-1).v).toBe(80);
    expect(frames.at(-1).moving).toBe(false);
    await expectNoErrors(page);
});
