/**
 * @fileoverview LCARdS action picker
 *
 * Home Assistant's action picker (the `ui_action` selector) with one more
 * choice beside it: a console key to write (`action: set-state`). Home
 * Assistant's picker does not know that action, so its fields are drawn here:
 * the key, the console, and what a press does to it (set a value, toggle, step
 * or remove it).
 *
 * It takes and gives the same value as the selector it wraps, with the same
 * `value-changed` event.
 *
 * A set-state action needs a key. Until one is typed the choice is kept here
 * and the config keeps the action it had, so an action with no key is never
 * written.
 *
 * @example
 * <lcards-action-picker .hass=${this.hass} .value=${action} .cardConsole=${this.config?.console}
 *   @value-changed=${(e) => this._setAction(e.detail.value)}></lcards-action-picker>
 */
import { LitElement, html, css, nothing } from 'lit';
import { renderPills } from '../shared/follow-entity-field.js';
import { cleanConsoleKey, cleanConsoleId } from '../../utils/console-key.js';
import '../shared/lcards-message.js';

/** What a set-state action does to its key, and the keys each way owns */
const WAYS = [
    { value: 'toggle', label: 'Toggle on and off' },
    { value: 'value', label: 'Set a value' },
    { value: 'step', label: 'Step a number up or down' },
    { value: 'play', label: 'Play a number (step it on a timer)' },
    { value: 'remove', label: 'Remove the key (back to its default)' },
];
const WAY_KEYS = ['value', 'toggle', 'step', 'min', 'max', 'default', 'play', 'interval'];
/** What a press does to a key that plays (`play`) */
const PLAY_MODES = [
    { value: 'toggle', label: 'Start, or stop when it is playing' },
    { value: 'start', label: 'Start' },
    { value: 'stop', label: 'Stop' },
];

/** @param {any} action @returns {string} the way a set-state action writes */
const wayOf = (action) => (action?.play !== undefined ? 'play' : action?.step !== undefined ? 'step' : action?.toggle !== undefined ? 'toggle' : action?.value === null ? 'remove' : action?.value !== undefined ? 'value' : 'toggle');

/** Typed text as a console value: a number, true or false, else the text @param {string} text */
const typedValue = (text) => {
    const t = String(text ?? '').trim();
    if (t === 'true') return true;
    if (t === 'false') return false;
    return t !== '' && Number.isFinite(Number(t)) ? Number(t) : t;
};

export class LCARdSActionPicker extends LitElement {
    static get properties() {
        return {
            hass: { attribute: false },
            /** The action config, as Home Assistant's selector takes it */
            value: { attribute: false },
            /** The `ui_action` selector's own options (actions, default_action) */
            selector: { attribute: false },
            label: { type: String },
            helper: { type: String },
            /** The card's own console: what an action with no console writes to */
            cardConsole: { attribute: false },
            /** A set-state action being filled in that has no key yet */
            _draft: { state: true },
        };
    }

    constructor() {
        super();
        /** @type {any} */
        this.hass = null;
        /** @type {any} */
        this.value = undefined;
        /** @type {any} */
        this.selector = undefined;
        this.label = '';
        this.helper = '';
        /** @type {string | undefined} */
        this.cardConsole = undefined;
        /** @type {any} */
        this._draft = null;
        /** The Home Assistant action the picker held before Console key was chosen @type {any} */
        this._other = undefined;
    }

    static get styles() {
        return css`
            :host { display: block; }
            .stack { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--ha-space-3); }
            .pair { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--ha-space-3); }
        `;
    }

    /** @param {Map<string, any>} changed */
    willUpdate(changed) {
        // the config now holds a complete set-state action (typed here, or in YAML): nothing is pending
        if (changed.has('value') && this.value?.action === 'set-state' && this.value.key) this._draft = null;
    }

    /** The set-state action shown: the one being filled in, else the config's @returns {any} */
    get _action() {
        return this._draft ?? (this.value?.action === 'set-state' ? this.value : null);
    }

    /** @param {any} value */
    _emit(value) {
        this.dispatchEvent(new CustomEvent('value-changed', { detail: { value }, bubbles: true, composed: true }));
    }

    /**
     * A new set-state action: written once it has a key, kept here until then.
     * @param {any} next
     */
    _write(next) {
        if (next.key) { this._draft = null; this._emit(next); }
        else this._draft = next;
    }

    /** @param {string} to - ha or console */
    _pick(to) {
        if (to === 'console') {
            this._other = this.value;
            // (the keys Home Assistant's actions do not own stay: hold_time, repeat, window)
            const { hold_time, repeat, repeat_limit, window: win } = this.value ?? {};
            const kept = Object.fromEntries(Object.entries({ hold_time, repeat, repeat_limit, window: win }).filter(([, v]) => v !== undefined));
            this._write({ action: 'set-state', toggle: true, ...kept });
            return;
        }
        this._draft = null;
        const back = this._other && this._other.action !== 'set-state' ? this._other : { action: 'none' };
        if (this.value?.action === 'set-state') this._emit(back);
    }

    /** @param {string} key @param {any} v - undefined takes the key out */
    _put(key, v) {
        const next = { ...this._action };
        if (v === undefined || v === '') delete next[key];
        else next[key] = v;
        this._write(next);
    }

    /** @param {string} way */
    _setWay(way) {
        const action = this._action;
        if (!way || way === wayOf(action)) return;
        const next = Object.fromEntries(Object.entries(action).filter(([k]) => !WAY_KEYS.includes(k)));
        if (way === 'toggle') next.toggle = true;
        else if (way === 'step') next.step = 1;
        else if (way === 'play') { next.play = 'toggle'; next.step = 1; }
        else if (way === 'remove') next.value = null;
        else next.value = true;
        this._write(next);
    }

    /**
     * A typed field: it writes when the user is done with it, not on each keystroke.
     * @param {string} key @param {string} label @param {string} hint @param {any} value
     * @param {(text: string) => string | void} change @param {'number' | 'text'} [type]
     */
    _typed(key, label, hint, value, change, type = 'text') {
        return html`
            <ha-input data-action-key=${key} type=${type} step="any" .label=${label} .hint=${hint} .value=${value === undefined || value === null ? '' : String(value)}
                @change=${(/** @type {Event} */ e) => {
                    e.stopPropagation();
                    const shown = change(/** @type {any} */ (e.target).value);
                    if (typeof shown === 'string') /** @type {any} */ (e.target).value = shown;
                }}
                @value-changed=${(/** @type {Event} */ e) => e.stopPropagation()}></ha-input>`;
    }

    /** @param {string} key @param {string} label @param {string} hint */
    _number(key, label, hint) {
        return this._typed(key, label, hint, this._action?.[key], (text) => {
            const n = text === '' ? undefined : Number(text);
            this._put(key, Number.isFinite(n) ? n : undefined);
        }, 'number');
    }

    _renderConsole() {
        const action = this._action;
        // several keys in one press (`values`): shown, and edited in YAML
        if (action.values && typeof action.values === 'object') {
            const keys = Object.keys(action.values);
            return html`<lcards-message data-action-key="values-note" type="info"
                .message=${`This action sets ${keys.length === 1 ? 'one key' : `${keys.length} keys`} at once (${keys.join(', ')}). Edit them in the YAML tab.`}></lcards-message>`;
        }
        const way = wayOf(action);
        const select = (/** @type {string} */ key, /** @type {any} */ sel, /** @type {any} */ value, /** @type {string} */ label, /** @type {string} */ helper, /** @type {(v: any) => void} */ change) => html`
            <ha-selector data-action-key=${key} .hass=${this.hass} .selector=${sel} .value=${value} .label=${label} .helper=${helper} .required=${key === 'way'}
                @value-changed=${(/** @type {CustomEvent} */ e) => { e.stopPropagation(); change(e.detail?.value); }}></ha-selector>`;
        return html`
            ${this._typed('key', 'Console key', action.key ? 'The key this action writes.' : 'Type a key to save this action, like layer.clouds.on.', action.key, (text) => {
                const key = cleanConsoleKey(text);
                // an emptied key: the config keeps the action it had until a new key is typed
                if (key) this._put('key', key);
                else this._draft = { ...action, key: undefined };
                return key;
            })}
            ${this._typed('console', 'Console', this.cardConsole ? `Empty: the card's console (${this.cardConsole}).` : 'The console the key belongs to.', action.console, (text) => {
                const name = cleanConsoleId(text);
                this._put('console', name);
                return name;
            })}
            ${this.cardConsole || action.console ? nothing : html`<lcards-message data-action-key="console-note" type="warning"
                .message=${'This card has no console yet. Name one here, or set Console on the card.'}></lcards-message>`}
            ${select('way', { select: { mode: 'dropdown', options: WAYS } }, way, 'What it does', '', (v) => this._setWay(v))}
            ${way === 'value' ? this._typed('value', 'Value', 'A number, true or false, or a short text.', action.value, (text) => {
                const v = typedValue(text);
                // (an emptied value stays what it was: a set-state action needs one)
                if (v !== '') this._put('value', v);
                return String(v === '' ? action.value : v);
            }) : nothing}
            ${way === 'toggle' ? select('default', { boolean: {} }, action.default === true, 'Start from on',
                'While the key has no value, the first press switches it off. Off: the first press switches it on.', (v) => this._put('default', v ? true : undefined)) : nothing}
            ${way === 'step' ? html`
                ${this._typed('step', 'Step', 'Added on each press. A negative number steps down.', action.step, (text) => {
                    const n = Number(text);
                    if (text !== '' && Number.isFinite(n)) this._put('step', n);
                    return String(text !== '' && Number.isFinite(n) ? n : action.step);
                }, 'number')}
                <div class="pair">
                    ${this._number('min', 'Lowest', 'Empty: no lower limit.')}
                    ${this._number('max', 'Highest', 'Empty: no upper limit.')}
                </div>
                ${this._number('default', 'Start from', 'While the key has no value. Empty: 0.')}` : nothing}
            ${way === 'play' ? html`
                ${select('play', { select: { mode: 'dropdown', options: PLAY_MODES } }, action.play === true ? 'start' : action.play === false ? 'stop' : 'toggle', 'A press',
                    'While it plays, the key <key>.playing is true: a button\'s colour can follow it. A touch on the key\'s slider stops it too.',
                    (v) => this._put('play', v === 'start' ? true : v === 'stop' ? false : 'toggle'))}
                ${action.play === false ? nothing : html`
                    <div class="pair">
                        ${this._typed('step', 'Step', 'Added on each step. Negative plays backwards.', action.step ?? 1, (text) => {
                            const n = Number(text);
                            if (text !== '' && Number.isFinite(n) && n !== 0) this._put('step', n);
                            return String(text !== '' && Number.isFinite(n) && n !== 0 ? n : action.step ?? 1);
                        }, 'number')}
                        ${this._number('interval', 'Step time (ms)', 'How long each step lasts. Empty: 250.')}
                    </div>
                    <div class="pair">
                        ${this._number('min', 'Lowest', 'Play stops here when it runs backwards.')}
                        ${this._number('max', 'Highest', 'Play stops here.')}
                    </div>
                    ${this._number('default', 'Start from', 'While the key has no value. Empty: 0.')}`}` : nothing}
        `;
    }

    render() {
        const consoleMode = !!this._action;
        // Home Assistant's picker shows the action it knows; while a key is being typed, the one the config still holds
        const other = this.value?.action === 'set-state' ? { action: 'none' } : this.value;
        return html`
            <div class="stack">
                ${renderPills('action', 'data-follow-mode', consoleMode ? 'console' : 'ha', [
                    ['ha', 'Action', 'A Home Assistant action: toggle, navigate, perform an action'],
                    ['console', 'Console key', 'Write a key of a console: set, toggle or step a value the cards follow'],
                ], (to) => this._pick(to))}
                ${consoleMode ? this._renderConsole() : html`
                    <ha-selector .hass=${this.hass} .selector=${this.selector ?? { ui_action: {} }} .value=${other} .label=${this.label} .helper=${this.helper}
                        @value-changed=${(/** @type {CustomEvent} */ e) => { e.stopPropagation(); this._emit(e.detail?.value); }}></ha-selector>`}
            </div>
        `;
    }
}

if (!customElements.get('lcards-action-picker')) customElements.define('lcards-action-picker', LCARdSActionPicker);
