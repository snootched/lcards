/**
 * LCARdS Keypad Card
 *
 * A grid of keys built on the select menu (each key is a real lcards-button in a
 * CSS grid, with button_template, per-key style, rules and sounds). The look is a
 * keypad preset (src/core/packs/style-presets/keypads): this file holds only what
 * the keys do. Layers: preset key < colour in turn < preset role < button_template
 * < style < roles.<role> < the key's own < rules (keypadKeyLooks). Keys
 * type into an entry held on the card; a submit key sends it once: to the card's
 * entity by its domain (alarm panel, lock, input_text, number) or to a
 * submit_action. The entry is never put in the config and never logged.
 *
 * ```yaml
 * type: custom:lcards-keypad
 * entity: alarm_control_panel.house
 * keys: phone          # phone | calculator | alarm, or your own list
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
import { loadChunk } from '../utils/update-notice.js';
import { renderPickerPicture } from '../utils/picker-picture.js';
import { getKeypadSchema } from './schemas/keypad-schema.js';
import {
    keypadKeyLooks, buttonPresetHasFill, keyCells, pressKey, readoutText, submitCall, SUBMIT_ROLES, DEFAULT_KEYPAD_PRESET,
} from './keypad-config.js';

/** @param {string} role - keys whose tap sound the keypad plays itself */
const KEYS_WITH_OWN_SOUND = (role) => role === 'clear' || SUBMIT_ROLES.includes(role);

/** How long the readout shows a refused entry */
const DENIED_MS = 1500;
/** After a send, how long an empty entry is not sent again (a second press on the send key) */
const RESEND_GUARD_MS = 1000;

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
        /** A send is on its way to Home Assistant */
        this._sending = false;
        /** When the last send finished */
        this._lastSendAt = 0;
        /** @type {Record<string, any> | null} the resolved keypad preset */
        this._preset = null;
        this._presetName = '';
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

    /**
     * The keypad preset (the whole look: src/core/packs/style-presets/keypads),
     * resolved once per name; the default when the card's is unknown.
     * @returns {Record<string, any>}
     */
    _keypadPreset() {
        const name = this.config.preset || DEFAULT_KEYPAD_PRESET;
        if (this._presetName !== name || !this._preset) {
            const spm = window.lcards?.core?.stylePresetManager;
            let preset = spm?.getPreset('keypad', name);
            if (!preset && name !== DEFAULT_KEYPAD_PRESET) {
                lcardsLog.warn(`[LCARdSKeypad] No keypad preset "${name}": using ${DEFAULT_KEYPAD_PRESET}`);
                preset = spm?.getPreset('keypad', DEFAULT_KEYPAD_PRESET);
            }
            this._preset = preset ?? {};
            this._presetName = name;
        }
        return this._preset ?? {};
    }

    _buildOptionList() {
        const spm = window.lcards?.core?.stylePresetManager;
        // where a key's colour goes depends on its button preset (its fill, or its outline)
        const hasFill = (/** @type {string | undefined} */ name) => !name || buttonPresetHasFill(spm?.getPreset('button', name));
        this._optionList = keypadKeyLooks(this.config, this._keypadPreset(), { hasFill }).map((key) => ({
            ...key,
            tap_action: key.role === 'action' ? key.tap_action : null,
            hold_action: key.hold_action ?? null,
            double_tap_action: key.double_tap_action ?? null,
            cardKeys: {},
        }));
    }

    /**
     * @param {any} _newHass
     * @param {any} oldHass
     */
    _handleHassUpdate(_newHass, oldHass) {
        // every key gets the new state (a key may follow or switch another entity)
        this._forwardHassToOptions(_newHass);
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

    _renderPickerTile() {
        return renderPickerPicture('keypad', 'A keypad: a readout over twelve keys in the theme colours');
    }

    /** The button preset comes with each key's template (the keypad preset's, or button_template.preset) */
    _optionPreset() {
        return undefined;
    }

    /**
     * A key's template: the keypad preset's layers under the card's button_template (keypadKeyLooks).
     * @param {Record<string, any>} [opt]
     */
    _optionTemplate(opt) {
        return opt?.template ?? {};
    }

    /**
     * The card's style is for the keys: the readout is a display with settings of its own (roles.readout).
     * @param {Record<string, any>} opt
     */
    _optionCardStyle(opt) {
        return opt.role === 'readout' ? undefined : this.config.style;
    }

    /** @param {Record<string, any>} opt */
    _optionLabel(opt) {
        if (opt.role !== 'readout') return opt.label;
        return this._status || readoutText(this._entry, { mask: this.config.mask ?? true, max_length: this.config.max_length });
    }

    /**
     * The small number in a key's corner (decorations: the card's setting, else the
     * preset's); its style is the template's text.code.
     * @param {Record<string, any>} opt
     * @param {Record<string, any>} template
     */
    _optionExtraText(opt, template) {
        if (opt.role === 'readout') return {};
        const shown = this.config.decorations ?? this._keypadPreset().decorations ?? false;
        if (!shown) return { code: { show: false } };
        return { code: { ...(template.text?.code || {}), content: String(opt.code), show: true } };
    }

    /**
     * What goes over a key's template: the card's settings for its role, the key's
     * own animations, the entity and the sounds.
     * @param {Record<string, any>} opt
     * @param {Record<string, any>} config
     */
    _optionButtonConfig(opt, config) {
        // roles.<role>: text, animations, preset ... (its style is a style layer, its label and icon the key's)
        for (const [k, v] of Object.entries(opt.own ?? {})) config[k] = deepMergeImmutable(config[k], v);
        if (Array.isArray(opt.animations)) config.animations = opt.animations;
        // the label's text is always the key's
        config.text = { ...config.text, label: { ...config.text?.label, content: this._optionLabel(opt) } };
        // the keys follow the card's entity, or their own (an action key showing what it switches):
        // a colour by state (active: ...) and templates work on a key
        // a key shows only an icon of its own: a button preset that draws its entity's
        // icon (lozenge-right, bullet-right) would put the alarm's on every key
        if (!config.icon && config.show_icon === undefined) config.show_icon = false;
        // (an entity Home Assistant does not have is left off: every key would warn about it)
        const entity = opt.entity ?? this.config.entity;
        if (entity && this.getEntityState(entity)) config.entity = entity;
        // CLR and the submit keys have sounds of their own (keypad_clear, keypad_accept,
        // keypad_denied): their tap sound would cover them, so the keypad plays it only
        // when the key does nothing else (_press). A card_tap set on the key itself stays.
        if (KEYS_WITH_OWN_SOUND(opt.role) && !(opt.sounds && 'card_tap' in opt.sounds)) {
            config.sounds = { ...(config.sounds || {}), card_tap: null };
        }
        // the keypad's own events are the card's to play, not a button's (its schema has no such sound)
        if (config.sounds) {
            const { keypad_accept: _a, keypad_denied: _d, keypad_clear: _c, ...buttonSounds } = config.sounds;
            if (Object.keys(buttonSounds).length) config.sounds = buttonSounds;
            else delete config.sounds;
        }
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

    /** The preset's grid (the built-in key sets fill its columns) under the card's */
    _gridConfig() {
        const grid = this.config?.grid || {};
        const { columns, ...presetGrid } = this._keypadPreset().grid ?? {};
        // the card's own columns, in either form, replace the preset's
        const ownColumns = grid.columns || grid['grid-template-columns'];
        return { ...presetGrid, ...(ownColumns || columns == null ? {} : { columns }), ...grid };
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
        if (key) this._press(key, true);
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

    /**
     * @param {Record<string, any>} key
     * @param {boolean} [tapped] - a key on the card (it has a tap sound), not the keyboard
     */
    _press(key, tapped = false) {
        const { entry, submit } = pressKey(this._entry, key, {
            max_length: this.config.max_length,
            auto_submit: this.config.auto_submit === true,
        });
        this._status = '';
        if (key.role === 'clear') {
            if (this._entry) this._playSound('keypad_clear');
            else if (tapped) this._playSound('card_tap');
        }
        this._setEntry(entry);
        if (submit) this._submit(submit, tapped);
    }

    /** @param {string} entry */
    _setEntry(entry) {
        this._entry = entry;
        if (this._idleTimer) clearTimeout(this._idleTimer);
        this._idleTimer = null;
        const seconds = Number(this.config?.clear_after ?? 30);
        if (entry && seconds > 0) this._idleTimer = setTimeout(() => this._setEntry(''), seconds * 1000);
    }

    /**
     * @param {string} role
     * @param {boolean} [tapped] - from a key on the card: plays its tap sound when nothing is sent
     */
    async _submit(role, tapped = false) {
        const entry = this._entry;
        // one send at a time; and a second press on the send key right after a send
        // (an empty entry) is not another send: it would arm what the first disarmed
        if (this._sending) return;
        if (!entry && Date.now() - this._lastSendAt < RESEND_GUARD_MS) return;
        const call = submitCall(role, entry, {
            entity: this.config.entity,
            state: this._entity?.state,
            arm_mode: this.config.arm_mode,
            submit_action: this.config.submit_action,
            entry_key: this.config.entry_key,
        });
        this._setEntry('');
        if (!call) {
            if (tapped) this._playSound('card_tap');
            return;
        }
        if ('error' in call) {
            lcardsLog.warn(`[LCARdSKeypad] ${call.error}`);
            this._refused();
            return;
        }
        this._sending = true;
        let ok = false;
        try {
            ok = await this.callService(call.domain, call.service, call.data, { secret: true });
        } finally {
            this._sending = false;
            this._lastSendAt = Date.now();
        }
        if (ok) this._accepted();
        else this._refused();
    }

    /** Home Assistant took the entry */
    _accepted() {
        this._playSound('keypad_accept');
        this._triggerReadouts('on_accepted');
    }

    /**
     * Play the readouts' animations for a keypad event (on_denied, on_accepted).
     * @param {string} trigger
     */
    _triggerReadouts(trigger) {
        const am = window.lcards?.core?.animationManager;
        const buttons = [...(this.renderRoot?.querySelectorAll('.sm-grid > lcards-button') ?? [])];
        this._optionList.forEach((key, i) => {
            const id = /** @type {any} */ (buttons[i])?._overlayId;
            if (key.role === 'readout' && id) am?.triggerAnimations(id, trigger);
        });
    }

    /** The entry was refused (by Home Assistant, or it could not be sent) */
    _refused() {
        this._playSound('keypad_denied');
        // the readouts' on_denied animations (the preset's shake)
        this._triggerReadouts('on_denied');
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
            keys: 'phone',
            max_length: 4,
        };
    }

    static async getConfigElement() {
        // Editors load on demand (Home Assistant awaits getConfigElement)
        await loadChunk(() => import('../editor/cards/lcards-keypad-editor.js'));
        return document.createElement('lcards-keypad-editor');
    }

    static registerSchema() {
        const configManager = window.lcards?.core?.configManager;
        if (!configManager) {
            lcardsLog.error('[LCARdSKeypad] CoreConfigManager not available for schema registration');
            return;
        }
        const spm = window.lcards?.core?.stylePresetManager;
        const availablePresets = spm?.getAvailablePresets('button') || [];
        const availableKeypadPresets = spm?.getAvailablePresets('keypad') || [];
        configManager.registerCardSchema('keypad', getKeypadSchema({ availablePresets, availableKeypadPresets }), { version: __LCARDS_VERSION__ });
    }
}
