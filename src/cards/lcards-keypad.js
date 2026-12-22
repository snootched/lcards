/**
 * LCARdS Keypad Card
 *
 * A grid of keys built on the select menu (each key is a real lcards-button in a
 * CSS grid, with presets, button_template, per-key style, rules and sounds). Keys
 * type into an entry held on the card; a submit key sends it once: to the card's
 * entity by its domain (alarm panel, lock, input_text, number) or to a
 * submit_action. The entry is never put in the config and never logged.
 *
 * ```yaml
 * type: custom:lcards-keypad
 * entity: alarm_control_panel.house
 * layout: phone        # phone | calculator | alarm; keys: replaces it
 * max_length: 4
 * ```
 *
 * The keypad is LCARdS' own design: canon LCARS has no number pad. Its look
 * borrows the TNG button blocks (big label bottom right, a small number in the
 * corner).
 *
 * @module cards/lcards-keypad
 */

import { LCARdSSelectMenu } from './lcards-select-menu.js';
import { deepMergeImmutable } from '../utils/deepMerge.js';
import { lcardsLog } from '../utils/lcards-logging.js';
import { getKeypadSchema } from './schemas/keypad-schema.js';
import {
    keypadKeys, keyCells, pressKey, readoutText, submitCall, LAYOUT_COLUMNS,
} from './keypad-config.js';

/** Key colours when the config sets none: the theme's roles in turn */
const KEY_COLORS = [
    'var(--lcars-ui-accent-color, var(--lcards-orange))',
    'var(--lcars-ui-secondary, var(--lcards-blue-medium))',
    'var(--lcars-ui-primary, var(--lcards-orange-medium))',
    'var(--lcards-blue-light)',
];
/** Colours of the keys that are not digits */
const ROLE_COLORS = /** @type {Record<string, string>} */ ({
    clear: 'var(--lcars-ui-tertiary, var(--lcards-orange-dark))',
    backspace: 'var(--lcars-ui-quaternary, var(--lcards-gray))',
    enter: 'var(--lcars-ui-accent-color, var(--lcards-orange))',
});
const TEXT_ON_KEY = 'var(--lcars-text-dark, black)';
const READOUT_COLOR = 'var(--lcars-ui-accent-color, var(--lcards-orange))';

/** A key's press: a quick brighten and grow, once */
const KEY_PRESS_ANIMATION = { trigger: 'on_tap', preset: 'pulse', loop: 1, duration: 140, params: { max_scale: 1.05, max_brightness: 1.35 } };
/** The readout when an entry is refused */
const READOUT_DENIED_ANIMATION = { trigger: 'on_denied', preset: 'shake' };

/** How long the readout shows a refused entry */
const DENIED_MS = 1500;

export class LCARdSKeypad extends LCARdSSelectMenu {

    static CARD_TYPE = 'keypad';

    static get properties() {
        return {
            ...super.properties,
            _entry: { type: String, state: true },
            _status: { type: String, state: true },
        };
    }

    constructor() {
        super();
        /** What has been typed: on the card only */
        this._entry = '';
        /** A word the readout shows for a moment (DENIED) */
        this._status = '';
        /** @type {ReturnType<typeof setTimeout> | null} */
        this._idleTimer = null;
        /** @type {ReturnType<typeof setTimeout> | null} */
        this._statusTimer = null;
        this._onKeyEvent = this._onKeyEvent.bind(this);
        this._onKeyDown = this._onKeyDown.bind(this);
        // a key's tap arrives as the ll-custom event its fire-dom-event action sends
        this.addEventListener('ll-custom', this._onKeyEvent);
        this.addEventListener('keydown', this._onKeyDown);
    }

    async _onConnected() {
        await super._onConnected();
        if (!this.hasAttribute('tabindex')) this.tabIndex = 0;
    }

    _onDisconnected() {
        this._setEntry('');
        if (this._statusTimer) clearTimeout(this._statusTimer);
        super._onDisconnected();
    }

    // =========================================================================
    // KEYS
    // =========================================================================

    _buildOptionList() {
        const colors = Array.isArray(this.config.colors) && this.config.colors.length ? this.config.colors : KEY_COLORS;
        let digit = 0;
        this._optionList = keypadKeys(this.config).map((key) => {
            const color = key.role === 'readout' ? 'transparent'
                : ROLE_COLORS[key.role] ?? colors[digit++ % colors.length];
            const base = { card: { color: { background: { default: color } } } };
            return {
                ...key,
                style: deepMergeImmutable(base, key.style || {}),
                tap_action: key.role === 'action' ? key.tap_action : null,
                hold_action: key.hold_action ?? null,
                double_tap_action: key.double_tap_action ?? null,
                cardKeys: {},
            };
        });
    }

    /**
     * @param {any} _newHass
     * @param {any} oldHass
     */
    _handleHassUpdate(_newHass, oldHass) {
        // the select menu rebuilds its options from the entity's; the keys come from the config
        const prev = oldHass?.states[this.config.entity]?.state;
        if (prev !== this._entity?.state) this.requestUpdate();
    }

    _optionEntity() {
        return undefined;
    }

    /** The keys come from the config: the entity is only where the entry goes */
    _waitsForEntity() {
        return false;
    }

    /** @param {Record<string, any>} opt */
    _optionDefaultTap(opt) {
        if (opt.role === 'readout') return { action: 'none' };
        return { action: 'fire-dom-event', lcards_keypad: opt.id };
    }

    _optionTemplate() {
        const look = {
            // a short flash on every key press; button_template.animations replaces it
            animations: [KEY_PRESS_ANIMATION],
            style: { border: { radius: 18, width: 0 } },
            text: {
                // fit: a long label (ARM AWAY) shrinks, then wraps, on a narrow key
                label: { position: 'bottom-right', font_size_percent: 42, color: TEXT_ON_KEY, fit: true },
            },
        };
        return deepMergeImmutable(look, this.config.button_template || {});
    }

    /** @param {Record<string, any>} opt */
    _optionLabel(opt) {
        if (opt.role !== 'readout') return opt.label;
        return this._status || readoutText(this._entry, { mask: this.config.mask ?? true, max_length: this.config.max_length });
    }

    /**
     * The small number in a key's corner, on by default (decorations: false hides them).
     * @param {Record<string, any>} opt
     * @param {Record<string, any>} template
     */
    _optionExtraText(opt, template) {
        if (opt.role === 'readout') {
            // the entry in big theme-coloured digits on the black, not a key's dark text
            const label = { position: 'center-right', font_size_percent: 60, color: READOUT_COLOR, letter_spacing: '0.1em' };
            return { label: { show: true, ...label, content: this._optionLabel(opt) } };
        }
        if (this.config.decorations === false) return {};
        const code = { position: 'top-left', font_size_percent: 14, color: TEXT_ON_KEY, content: String(opt.code), show: true };
        return { code: deepMergeImmutable(code, template.text?.code || {}) };
    }

    /**
     * A key's own animations; the readout shakes when an entry is refused.
     * @param {Record<string, any>} opt
     * @param {Record<string, any>} config
     */
    _optionButtonConfig(opt, config) {
        if (Array.isArray(opt.animations)) config.animations = opt.animations;
        else if (opt.role === 'readout') config.animations = [READOUT_DENIED_ANIMATION];
    }

    /**
     * @param {Record<string, any>} opt
     * @returns {Record<string, string>}
     */
    _optionCellStyle(opt) {
        if (opt.area) return { 'grid-area': String(opt.area) };
        const span = Number(opt.span) || 0;
        return span > 1 ? { 'grid-column': `span ${span}` } : {};
    }

    _cellCount() {
        return keyCells(this._optionList);
    }

    /** The starter layouts fill 3 columns: a grid the user did not size gets them */
    _gridConfig() {
        const grid = this.config?.grid || {};
        if (grid.columns || grid['grid-template-columns']) return grid;
        return { gap: '8px', ...grid, columns: LAYOUT_COLUMNS };
    }

    // =========================================================================
    // ENTRY
    // =========================================================================

    /** @param {Event} ev */
    _onKeyEvent(ev) {
        const detail = /** @type {CustomEvent} */ (ev).detail;
        if (!detail || detail.lcards_keypad == null) return;
        ev.stopPropagation();
        const key = this._optionList.find((k) => k.id === detail.lcards_keypad);
        if (key) this._press(key);
    }

    /** @param {KeyboardEvent} ev */
    _onKeyDown(ev) {
        if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
        const find = (/** @type {(k: Record<string, any>) => boolean} */ test) => this._optionList.find(test);
        let key = null;
        if (ev.key === 'Backspace') key = find((k) => k.role === 'backspace') ?? { role: 'backspace' };
        else if (ev.key === 'Escape') key = find((k) => k.role === 'clear') ?? { role: 'clear' };
        else if (ev.key === 'Enter') key = find((k) => k.role === 'enter');
        else if (ev.key.length === 1) key = find((k) => k.role === 'digit' && k.value.toLowerCase() === ev.key.toLowerCase());
        if (!key) return;
        ev.preventDefault();
        this._press(key);
    }

    /** @param {Record<string, any>} key */
    _press(key) {
        const { entry, submit } = pressKey(this._entry, key, {
            max_length: this.config.max_length,
            auto_submit: this.config.auto_submit === true,
        });
        this._status = '';
        if (key.role === 'clear' && this._entry) this._playSound('keypad_clear');
        this._setEntry(entry);
        if (submit) this._submit(submit);
    }

    /** @param {string} entry */
    _setEntry(entry) {
        this._entry = entry;
        if (this._idleTimer) clearTimeout(this._idleTimer);
        this._idleTimer = null;
        const seconds = Number(this.config?.clear_after ?? 30);
        if (entry && seconds > 0) this._idleTimer = setTimeout(() => this._setEntry(''), seconds * 1000);
    }

    /** @param {string} role */
    async _submit(role) {
        const entry = this._entry;
        const call = submitCall(role, entry, {
            entity: this.config.entity,
            state: this._entity?.state,
            arm_mode: this.config.arm_mode,
            submit_action: this.config.submit_action,
            entry_key: this.config.entry_key,
        });
        this._setEntry('');
        if (!call) return;
        if ('error' in call) {
            lcardsLog.warn(`[LCARdSKeypad] ${call.error}`);
            this._refused();
            return;
        }
        const ok = await this.callService(call.domain, call.service, call.data, { secret: true });
        if (ok) this._accepted();
        else this._refused();
    }

    /** Home Assistant took the entry */
    _accepted() {
        this._playSound('keypad_accept');
    }

    /** The entry was refused (by Home Assistant, or it could not be sent) */
    _refused() {
        this._playSound('keypad_denied');
        // the readouts' on_denied animations (a shake by default)
        const am = window.lcards?.core?.animationManager;
        const buttons = [...(this.renderRoot?.querySelectorAll('.sm-grid > lcards-button') ?? [])];
        this._optionList.forEach((key, i) => {
            const id = /** @type {any} */ (buttons[i])?._overlayId;
            if (key.role === 'readout' && id) am?.triggerAnimations(id, 'on_denied');
        });
        this._showStatus(this.config.denied_text ?? 'DENIED');
    }

    /** @param {string} text */
    _showStatus(text) {
        this._status = text;
        if (this._statusTimer) clearTimeout(this._statusTimer);
        this._statusTimer = setTimeout(() => { this._status = ''; }, DENIED_MS);
    }

    _getOverlayType() {
        return 'keypad';
    }

    _getOverlayTags() {
        return ['keypad', ...(this.config.tags || [])];
    }

    /** @returns {any} */
    static getStubConfig() {
        return {
            type: 'custom:lcards-keypad',
            layout: 'phone',
            max_length: 4,
        };
    }

    /** @returns {Promise<any>} */
    static async getConfigElement() {
        // no editor in the spike: Home Assistant shows its YAML editor
        return undefined;
    }

    static registerSchema() {
        const configManager = window.lcards?.core?.configManager;
        if (!configManager) {
            lcardsLog.error('[LCARdSKeypad] CoreConfigManager not available for schema registration');
            return;
        }
        const availablePresets = window.lcards?.core?.stylePresetManager?.getAvailablePresets('button') || [];
        configManager.registerCardSchema('keypad', getKeypadSchema({ availablePresets }), { version: __LCARDS_VERSION__ });
    }
}
