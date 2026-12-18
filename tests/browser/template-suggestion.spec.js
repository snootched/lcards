/**
 * Main Engineering > Templates: a text field whose only Jinja2 is a plain state
 * read shows which token gives it in the browser, and "Use ..." writes it through
 * the editor (another entity also goes into triggers_update). 2026-12-17, the
 * editor side of the checker's jinja-state hint.
 */
import { test, expect } from '@playwright/test';
import { mountCase, expectNoErrors } from './support.js';

/** The button editor with a deep-frozen config, and the Templates tab on it; changes as Home Assistant hears them. */
const mountTab = (page, config) => page.evaluate(async (config) => {
    const freeze = (o) => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
    const editor = /** @type {any} */ (await customElements.get('lcards-button').getConfigElement());
    editor.hass = window.__hass;
    editor.setConfig(freeze(structuredClone(config)));
    const host = document.createElement('div');
    host.attachShadow({ mode: 'open' }).appendChild(editor);
    document.body.appendChild(host);
    await editor.updateComplete;
    await customElements.whenDefined('lcards-template-evaluation-tab');
    const tab = /** @type {any} */ (document.createElement('lcards-template-evaluation-tab'));
    tab.editor = editor;
    tab.hass = window.__hass;
    tab.config = editor.config;
    host.shadowRoot.appendChild(tab);
    await tab.updateComplete;
    window.__tab = tab;
    window.__changes = [];
    document.addEventListener('config-changed', (e) => window.__changes.push(structuredClone(e.detail.config)));
}, config);

const suggestions = (page) => page.evaluate(() => [...window.__tab.shadowRoot.querySelectorAll('.suggestion')]
    .map((el) => ({ text: el.querySelector('.suggestion-text').textContent.replace(/\s+/g, ' ').trim(), button: el.querySelector('ha-button').textContent.trim() })));

test.beforeEach(async ({ page }) => {
    await mountCase(page, 'button-lozenge');
});

test('the card\'s own entity: suggests {entity.state} and writes it', async ({ page }) => {
    await mountTab(page, {
        type: 'custom:lcards-button', entity: 'sensor.demo_temperature', preset: 'lozenge',
        text: { name: { content: "Temp {{ states('sensor.demo_temperature') }}" }, label: { content: '{{ states("sensor.demo_temperature") | float }}' } },
    });
    const list = await suggestions(page);
    expect(list).toHaveLength(1);
    expect(list[0].button).toBe('Use the token');
    expect(list[0].text).toContain('{entity.state}');
    expect(list[0].text).toContain('raw');
    await page.evaluate(() => window.__tab.shadowRoot.querySelector('.suggestion ha-button').click());
    // the base editor tells Home Assistant after a 50 ms debounce
    await expect.poll(() => page.evaluate(() => window.__changes.length)).toBeGreaterThan(0);
    const cfg = await page.evaluate(() => window.__changes.at(-1));
    expect(cfg.text.name.content).toBe('Temp {entity.state}');
    expect(cfg.text.label.content).toBe('{{ states("sensor.demo_temperature") | float }}');
    expect(cfg.triggers_update).toBeUndefined();
    await expectNoErrors(page);
});

test('another entity: suggests {states.x.state} and adds it to triggers_update', async ({ page }) => {
    await mountTab(page, {
        type: 'custom:lcards-button', preset: 'lozenge', triggers_update: ['light.demo'],
        text: { name: { content: "{{ states('sensor.demo_temperature') }}" } },
    });
    const list = await suggestions(page);
    expect(list[0].text).toContain('{states.sensor.demo_temperature.state}');
    expect(list[0].text).toContain('triggers_update');
    expect(list[0].text).toContain('raw');
    await page.evaluate(() => window.__tab.shadowRoot.querySelector('.suggestion ha-button').click());
    // the base editor tells Home Assistant after a 50 ms debounce
    await expect.poll(() => page.evaluate(() => window.__changes.length)).toBeGreaterThan(0);
    const cfg = await page.evaluate(() => window.__changes.at(-1));
    expect(cfg.text.name.content).toBe('{states.sensor.demo_temperature.state}');
    expect(cfg.triggers_update).toEqual(['light.demo', 'sensor.demo_temperature']);
    await expectNoErrors(page);
});
