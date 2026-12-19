/**
 * The matrix-scan and helix backgrounds (WebGL only): they draw, every helix
 * style draws, orientation turns the helix, and the background editor offers
 * their keys in sections without a renderer choice (they have no Canvas2D version).
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

const entries = (page) => page.evaluate(() => {
    const bg = /** @type {any} */ (document.querySelector('#mount > *'))._backgroundRenderer;
    return bg.renderer.effects.map((e) => ({ type: e.constructor.name, ready: !!e._scene }));
});

/** Lit pixels of the background canvas, in its left and right halves and top and bottom halves */
const lit = (page) => page.evaluate(() => {
    const canvas = /** @type {any} */ (document.querySelector('#mount > *'))._backgroundRenderer.canvas;
    const { width: w, height: h } = canvas;
    const data = window.__canvas2d(canvas).getImageData(0, 0, w, h).data;
    let all = 0, rows = new Array(h).fill(0), cols = new Array(w).fill(0);
    for (let i = 3; i < data.length; i += 4) if (data[i] > 24) { all++; const p = (i - 3) / 4; rows[Math.floor(p / w)]++; cols[p % w]++; }
    return { all, w, h, rowsLit: rows.filter(Boolean).length, colsLit: cols.filter(Boolean).length };
});

const reconfigure = (page, extra) => page.evaluate((extra) => {
    const card = /** @type {any} */ (document.querySelector('#mount > *'));
    const cfg = structuredClone(card.config);
    Object.assign(cfg.background_animation[0].config, extra);
    window.__reconfigure(cfg);
}, extra);

test('matrix-scan draws on WebGL', async ({ page }) => {
    await mountCase(page, 'background-matrix-scan');
    await expect.poll(() => entries(page), { timeout: 10_000 }).toEqual([{ type: 'MatrixScanGLEffect', ready: true }]);
    await expect.poll(async () => (await lit(page)).all, { timeout: 5_000 }).toBeGreaterThan(500);
    await expectNoErrors(page);
});

test('helix: every style draws', async ({ page }) => {
    await mountCase(page, 'background-helix');
    for (const style of ['ribbon', 'chain', 'lens', 'nodes', 'pairs']) {
        await reconfigure(page, { style });
        await expect.poll(() => entries(page), { timeout: 10_000 }).toEqual([{ type: 'HelixGLEffect', ready: true }]);
        await expect.poll(async () => (await lit(page)).all, { timeout: 5_000, message: style }).toBeGreaterThan(500);
    }
    await expectNoErrors(page);
});

test('helix: orientation turns it', async ({ page }) => {
    await mountCase(page, 'background-helix', { width: '600' });
    await reconfigure(page, { style: 'pairs', orientation: 'horizontal' });
    await expect.poll(() => entries(page), { timeout: 10_000 }).toEqual([{ type: 'HelixGLEffect', ready: true }]);
    // pairs: two rails across the card, so horizontal rows of lit pixels span the width
    const flat = await expect.poll(async () => (await lit(page)).all, { timeout: 5_000 }).toBeGreaterThan(500).then(() => lit(page));
    await reconfigure(page, { style: 'pairs', orientation: 'vertical' });
    await expect.poll(() => entries(page), { timeout: 10_000 }).toEqual([{ type: 'HelixGLEffect', ready: true }]);
    await page.waitForTimeout(400);
    const turned = await lit(page);
    // the rails now run down the card: every row has lit pixels, and fewer columns than before
    expect(turned.rowsLit).toBeGreaterThanOrEqual(flat.rowsLit);
    expect(turned.colsLit).toBeLessThan(flat.colsLit);
    await expectNoErrors(page);
});

test('background editor: matrix-scan and helix keys in sections, no renderer choice, a change commits', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    await page.evaluate(() => customElements.get('lcards-button').getConfigElement());
    for (const [preset, headers] of /** @type {const} */ ([
        ['matrix-scan', ['Scan', 'Grid', 'Colours']],
        ['helix', ['Helix', 'Shape and motion', 'Colours', 'Accent colours']],
    ])) {
        const shown = await page.evaluate(async (preset) => {
            document.getElementById('bg-ed')?.remove();
            const ed = /** @type {any} */ (document.createElement('lcards-background-animation-editor'));
            ed.id = 'bg-ed';
            ed.hass = window.__hass;
            ed.config = [{ preset, config: {} }];
            ed._expandedEffects = { 0: true };
            window.__out = [];
            ed.addEventListener('effects-changed', (e) => { window.__out.push(e.detail.value); ed.config = e.detail.value; });
            document.body.appendChild(ed);
            await ed.updateComplete;
            const sections = [...ed.renderRoot.querySelectorAll('lcards-form-section')].map((s) => s.header);
            const renderer = [...ed.renderRoot.querySelectorAll('ha-selector')].some((s) => s.label === 'Renderer');
            return { sections, renderer };
        }, preset);
        for (const h of headers) expect(shown.sections, preset).toContain(h);
        expect(shown.renderer, preset).toBe(false);
    }
    // the helix style select commits the value
    const out = await page.evaluate(async () => {
        const ed = /** @type {any} */ (document.getElementById('bg-ed'));
        const sel = [...ed.renderRoot.querySelectorAll('ha-selector')].find((s) => s.label === 'Style');
        sel.dispatchEvent(new CustomEvent('value-changed', { detail: { value: 'lens' }, bubbles: true, composed: true }));
        await ed.updateComplete;
        return window.__out.at(-1);
    });
    expect(out[0].preset).toBe('helix');
    expect(out[0].config.style).toBe('lens');
    // x-ui-hints.when: the lens style shows only what it draws (no scrolling, mirror, scales, labels, frame colour)
    const labels = await page.evaluate(async () => {
        const ed = /** @type {any} */ (document.getElementById('bg-ed'));
        await ed.updateComplete;
        const fields = [...ed.renderRoot.querySelectorAll('ha-selector')].map((s) => /** @type {any} */ (s).label);
        const slots = [...ed.renderRoot.querySelectorAll('lcards-color-picker')].map((p) => p.previousElementSibling?.textContent?.trim());
        return [...fields, ...slots];
    });
    for (const gone of ['Scroll speed', 'Wavelength', 'Mirror', 'Scales', 'Labels', 'Alt share', 'Frame color', 'Mirror color', 'Alt color']) expect(labels, gone).not.toContain(gone);
    for (const kept of ['Amplitude', 'Thickness', 'Number', 'Color', 'Text color']) expect(labels, kept).toContain(kept);
    await expectNoErrors(page);
});

test('helix: a binding on a fixed key is logged once, the bound keys still follow', async ({ page }) => {
    const warnings = [];
    page.on('console', (m) => { if (m.type() === 'warning' && /cannot follow an entity/.test(m.text())) warnings.push(m.text()); });
    await mountCase(page, 'background-helix');
    await reconfigure(page, { style: "[[[ return 'chain' ]]]", value: "[[[ return 0.9 ]]]" });
    await expect.poll(() => entries(page), { timeout: 10_000 }).toEqual([{ type: 'HelixGLEffect', ready: true }]);
    await page.evaluate(() => window.__setState('light.demo', 'on'));
    await page.evaluate(() => window.__setState('light.demo', 'off'));
    await expect.poll(() => warnings.length, { timeout: 5_000 }).toBe(1);
    expect(warnings[0]).toContain('"style"');
    await expect.poll(() => page.evaluate(() => /** @type {any} */ (document.querySelector('#mount > *'))._backgroundRenderer.renderer.effects[0].params.value)).toBeCloseTo(0.9);
});
