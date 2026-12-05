/**
 * The colour picker's popup keeps its keys (walkthrough 2, 2026-12-05): Escape closes
 * the popup only (it closed the Chart Studio and lost the edits), letters don't reach
 * Home Assistant's shortcuts, and a search lists the colour of that name first
 * ("red" listed about eleven orange shades before lcars-red).
 */
import { test, expect } from '@playwright/test';
import { mountCase } from './support.js';

test('colour picker: Escape stays in the popup; a search ranks the name first', async ({ page }) => {
    await mountCase(page, 'button-lozenge');
    const r = await page.evaluate(async () => {
        await customElements.get('lcards-button').getConfigElement();
        await customElements.whenDefined('lcards-color-picker');
        const picker = /** @type {any} */ (document.createElement('lcards-color-picker'));
        document.body.appendChild(picker);
        await picker.updateComplete;
        // Escape: handled here, not passed on
        picker._popoverOpen = true;
        const esc = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true, cancelable: true });
        let stoppedHere = false;
        esc.stopPropagation = () => { stoppedHere = true; };
        picker._onPopoverKeydown(esc);
        const stopped = { closed: picker._popoverOpen === false, prevented: esc.defaultPrevented, stoppedHere };
        // ranking
        picker._cssVariables = ['lcards-orange-10', 'lcards-orange', 'lcars-dark-red', 'lcars-red', 'lcars-alert-red']
            .map((n) => ({ name: `--${n}`, label: n, value: `var(--${n})`, category: 'lcars', family: n.includes('red') ? 'red' : 'red' }));
        picker._selectedCategoryGroup = 'all';
        picker._selectedFamily = 'all';
        picker._searchText = 'red';
        const order = picker._getFilteredVariables().map((v) => v.label);
        return { ...stopped, order };
    });
    expect(r.closed).toBe(true);
    expect(r.prevented).toBe(true);
    expect(r.stoppedHere).toBe(true);
    expect(r.order[0]).toBe('lcars-red');
    expect(r.order.indexOf('lcards-orange')).toBeGreaterThan(r.order.indexOf('lcars-dark-red'));
});
