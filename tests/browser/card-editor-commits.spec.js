/**
 * Card editors commit whole new configs through the base editor's _replaceConfig
 * (2026-12-02), which tells Home Assistant with a bubbling, composed config-changed.
 * Before, the button, elbow and select menu editors dispatched the event by hand:
 * the select menu's "clear options" had no bubbles/composed, so Home Assistant never
 * heard it (that test fails on the old code). The elbow and button cases held
 * before too; they guard the move to the shared helper.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

/** Mount a card's editor with a deep-frozen config (as Home Assistant does); collect what reaches the document. */
const mountEditor = (page, tag, config) => page.evaluate(async ({ tag, config }) => {
    const freeze = (o) => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
    const editor = /** @type {any} */ (await customElements.get(tag).getConfigElement());
    editor.hass = window.__hass;
    editor.setConfig(freeze(structuredClone(config)));
    const host = document.createElement('div');
    host.attachShadow({ mode: 'open' }).appendChild(editor);
    document.body.appendChild(host);
    await editor.updateComplete;
    window.__editor = editor;
    window.__changes = [];
    // Listen outside the editor's shadow host, as Home Assistant's dialog does
    document.addEventListener('config-changed', (e) => window.__changes.push(structuredClone(e.detail.config)));
}, { tag, config });

const lastChange = (page) => page.evaluate(() => window.__changes.at(-1) ?? null);

test.beforeEach(async ({ page }) => {
    await mountCase(page, 'button-lozenge');
});

test('select menu: clearing the explicit options reaches Home Assistant', async ({ page }) => {
    await mountEditor(page, 'lcards-select-menu', {
        type: 'custom:lcards-select-menu', entity: 'input_select.lcards_test_mode',
        options: [{ value: 'a' }, { value: 'b' }],
    });
    await page.evaluate(() => window.__editor._clearExplicitOptions());
    const cfg = await lastChange(page);
    expect(cfg).not.toBeNull();
    expect(cfg.options).toBeUndefined();
    expect(cfg.entity).toBe('input_select.lcards_test_mode');
    expect(await page.evaluate(() => window.__editor.config.options)).toBeUndefined();
    await expectNoErrors(page);
});

test('elbow: back to the automatic inner curve removes the key without touching the frozen config', async ({ page }) => {
    await mountEditor(page, 'lcards-elbow', {
        type: 'custom:lcards-elbow',
        elbow: { type: 'header-left', style: 'segmented', segments: { inner_segment: { outer_curve: 30 } } },
    });
    const thrown = await page.evaluate(() => {
        try { window.__editor._handleInnerOuterCurveToggle({ detail: { value: false } }); return null; } catch (e) { return String(e); }
    });
    expect(thrown).toBeNull();
    const cfg = await lastChange(page);
    expect(cfg.elbow.segments?.inner_segment?.outer_curve).toBeUndefined();
    expect(cfg.elbow.type).toBe('header-left');
    await expectNoErrors(page);
});

test('button: removing an action commits the whole config once, with the YAML tab in step', async ({ page }) => {
    await mountEditor(page, 'lcards-button', {
        type: 'custom:lcards-button', preset: 'lozenge',
        tap_action: { action: 'toggle' }, hold_action: { action: 'more-info' },
    });
    await page.evaluate(() => window.__editor._handleActionsChange({ detail: { value: { tap_action: { action: 'toggle' } } } }));
    const cfg = await lastChange(page);
    expect(cfg.hold_action).toBeUndefined();
    expect(cfg.tap_action).toEqual({ action: 'toggle' });
    expect(cfg.type).toBe('custom:lcards-button');
    expect(await page.evaluate(() => window.__editor._yamlValue)).not.toContain('hold_action');
    await expectNoErrors(page);
});
