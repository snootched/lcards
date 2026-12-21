/**
 * @fileoverview Make sure Home Assistant has registered the elements LCARdS renders.
 *
 * LCARdS cannot import Home Assistant's modules: it renders `<ha-selector>`,
 * `<ha-form>`, `<ha-expansion-panel>` and the rest and relies on Home Assistant
 * having defined them. Up to 2026.12 its app shell imported most of them up front.
 * Since 2027.1 it loads them only where it needs them, so on a fresh load of the
 * LCARdS config panel, or a dashboard that was never edited, `ha-selector`,
 * `ha-form`, `ha-expansion-panel`, `ha-textarea`, `ha-radio-group`,
 * `wa-button-group`, `ha-dialog-footer` and `hui-card-element-editor` were
 * undefined and every form field drew nothing.
 *
 * Home Assistant offers no public loader, so this uses what it does offer custom
 * cards: the card helpers (`window.loadCardHelpers`, on every page since 2027.1).
 * A built-in card's editor imports the form elements; a selector imports the
 * elements of its kind when it first renders one.
 *
 * @module utils/ha-elements
 */
import { lcardsLog } from './lcards-logging.js';

/** The elements that go missing; when all are defined there is nothing to do. */
const NEEDED = ['ha-selector', 'ha-form', 'ha-expansion-panel', 'ha-textarea', 'ha-radio-group',
    'wa-button-group', 'ha-yaml-editor', 'ha-entity-picker', 'hui-card-element-editor'];

/** Built-in cards whose editors import the form elements (ha-form, so ha-selector; the stack's card editor) */
const EDITOR_CARDS = [{ type: 'heading', heading: '' }, { type: 'vertical-stack', cards: [] }];

/** Selector kinds whose modules define elements LCARdS renders itself */
const SELECTOR_KINDS = [{ text: {} }, { select: { options: [] } }, { button_toggle: { options: [] } },
    { object: {} }, { entity: {} }, { boolean: {} }, { number: {} }];

const missing = () => NEEDED.filter((tag) => !customElements.get(tag));
const within = (/** @type {Promise<any>} */ promise, /** @type {number} */ ms) => Promise.race([promise, new Promise((resolve) => setTimeout(resolve, ms))]);

/**
 * Whether elements are still missing and Home Assistant can be asked for them. An
 * editor draws a spinner meanwhile: a form of undefined elements shows blank fields
 * and loses clicks. False where there are no card helpers (the test harness, the docs
 * site, a Home Assistant before 2027.1 outside a dashboard): nothing to wait for.
 * @returns {boolean}
 */
export function haElementsPending() {
    return missing().length > 0 && typeof /** @type {any} */ (window).loadCardHelpers === 'function';
}

/** @type {Promise<void> | null} */
let loading = null;

/**
 * Ask Home Assistant to register the elements LCARdS renders, once per page.
 * Safe to call often and not to await: an element drawn before its class is
 * defined upgrades in place when it is.
 * @returns {Promise<void>}
 */
export function ensureHaElements() {
    if (!missing().length) return Promise.resolve();
    loading ??= load().catch((err) => { lcardsLog.warn('[HaElements] Could not load Home Assistant\'s form elements', err); }).then(() => {
        // a later call tries again while something is still missing (the helpers were not there yet)
        if (missing().length) loading = null;
    });
    return loading;
}

async function load() {
    const loadCardHelpers = /** @type {any} */ (window).loadCardHelpers;
    if (typeof loadCardHelpers !== 'function') return;
    const helpers = await loadCardHelpers();
    for (const config of EDITOR_CARDS) {
        const tag = `hui-${config.type}-card`;
        try {
            // creating the card loads its class; its editor imports the form elements
            await helpers.createCardElement(config);
            await within(customElements.whenDefined(tag), 4000);
            await /** @type {any} */ (customElements.get(tag))?.getConfigElement?.();
        } catch (err) {
            lcardsLog.debug(`[HaElements] ${tag}: its editor did not load`, err);
        }
    }
    await within(customElements.whenDefined('ha-selector'), 4000);
    if (!customElements.get('ha-selector')) return;
    // one hidden selector of each kind: a selector imports its kind's elements when it renders
    const homeAssistant = /** @type {any} */ (document.querySelector('home-assistant'));
    const box = document.createElement('div');
    box.style.display = 'none';
    for (const selector of SELECTOR_KINDS) {
        const el = /** @type {any} */ (document.createElement('ha-selector'));
        el.hass = homeAssistant?.hass;
        el.selector = selector;
        box.appendChild(el);
    }
    (homeAssistant?.shadowRoot ?? document.body).appendChild(box);
    await within(Promise.all(NEEDED.map((tag) => customElements.whenDefined(tag))), 5000);
    box.remove();
    const left = missing();
    if (left.length) lcardsLog.warn('[HaElements] Home Assistant did not define', left);
}
