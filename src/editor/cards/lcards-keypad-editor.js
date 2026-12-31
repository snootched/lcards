/**
 * @fileoverview LCARdS Keypad Editor
 *
 * The keypad card is a select menu with keys (src/cards/lcards-keypad.js), so its
 * editor is the select menu editor with its own Config and Keys tabs:
 *   1. Config - where the entry goes, the entry (length, mask, clearing), the look (keypad preset, colours)
 *   2. Keys   - a built-in key set, or the card's own list (drag to reorder, a row per key),
 *               and the settings per key role (label, icon, colour)
 *   3. Grid   - the select menu's grid, and the entrance
 *   4. Style  - the select menu's button template
 *   + utility tabs (YAML, ...)
 */

import { html, css } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { LCARdSSelectMenuEditor } from './lcards-select-menu-editor.js';
import { LCARdSFormFieldHelper as FormField } from '../components/shared/lcards-form-field.js';
import { renderFilterChips } from '../components/shared/filter-chips.js';
import { renderInfoGuide } from '../components/shared/info-guide.js';
import { renderPills } from '../components/shared/follow-entity-field.js';
import '../components/shared/lcards-color-list.js';
import '../components/shared/lcards-color-picker.js';
import { showConfirmDeleteDialog } from '../../views/layout-edit-dialogs.js';
import '../components/editors/lcards-action-picker.js';
import { KEY_ROLES, KEYPAD_LAYOUTS, DEFAULT_KEYPAD_PRESET, normalizeKey } from '../../cards/keypad-config.js';

/** The built-in key sets, in the order the chips show them */
const KEY_SETS = [
    { value: 'phone', label: 'Phone (1 2 3 on top)', title: '1 2 3 on top, then CLR 0 ENT' },
    { value: 'calculator', label: 'Calculator (7 8 9 on top)', title: '7 8 9 on top, then CLR 0 ENT' },
    { value: 'alarm', label: 'Alarm (with arm keys)', title: 'Phone digits, DEL, and ARM HOME, ARM AWAY, DISARM' },
    { value: 'own', label: 'Your own', title: 'Your own list of keys' },
];

/** Where a key's label can sit (the button's text positions, without the aliases) */
const LABEL_POSITIONS = [
    ['top-left', 'Top left'], ['top-center', 'Top centre'], ['top-right', 'Top right'],
    ['center-left', 'Centre left'], ['center', 'Centre'], ['center-right', 'Centre right'],
    ['bottom-left', 'Bottom left'], ['bottom-center', 'Bottom centre'], ['bottom-right', 'Bottom right'],
].map(([value, label]) => ({ value, label }));

/** @type {Record<string, string>} */
const ROLE_NAMES = {
    digit: 'Types its value',
    clear: 'Clear (CLR)',
    backspace: 'Delete the last character (DEL)',
    enter: 'Send (ENT)',
    readout: 'Readout: shows the entry',
    arm_home: 'Arm home',
    arm_away: 'Arm away',
    arm_night: 'Arm night',
    arm_vacation: 'Arm vacation',
    disarm: 'Disarm',
    action: 'Runs its own tap action',
};

const DELETE_PATH = 'M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z';
const ADD_PATH = 'M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z';

export class LCARdSKeypadEditor extends LCARdSSelectMenuEditor {

    static get properties() {
        return {
            ...super.properties,
            _expandedKey: { type: Number, state: true },
            _expandedRole: { type: String, state: true },
            _sendMode: { type: String, state: true },
            _keysOpen: { type: Boolean, state: true },
        };
    }

    static get styles() {
        return [
            super.styles,
            css`
                .key-role { color: var(--secondary-text-color); font-size: var(--ha-font-size-s); }
                /* the keypad's own sections: an even gap between stacked fields */
                lcards-form-section.kp > * + * { margin-top: var(--ha-space-3); }
                lcards-form-section.kp > ha-switch { display: flex; }
                .option-body > * + * { margin-top: var(--ha-space-3); }
            `,
        ];
    }

    constructor() {
        super();
        this.cardType = 'keypad';
        /** @type {number|null} */
        this._expandedKey = null;
        /** @type {string|null} */
        this._expandedRole = null;
        this._addKeyValue = '';
        /** Roles and Keys start folded (the key set comes first); the key list opens with Your own */
        this._rolesOpen = false;
        this._keysOpen = false;
        /** 'action' while the action choice is open with no action picked yet (nothing written) */
        this._sendMode = '';
    }

    _getTabDefinitions() {
        return [
            { label: 'Config', content: () => this._renderKeypadConfigTab() },
            { label: 'Keys',   content: () => this._renderKeysTab() },
            { label: 'Grid',   content: () => this._renderGridTab() },
            { label: 'Style',  content: () => this._renderStyleTab() },
            ...this._getUtilityTabs(),
        ];
    }

    _gridDefaultsNote() {
        return 'Defaults: 3 columns with an 8 px gap, the rows sharing the card\'s height. Set columns for your own keys.';
    }

    /** The keys' button preset lives in the template (the card's preset is the keypad preset) */
    _templateKeepsPreset() {
        return true;
    }

    _templateGuide() {
        return html`
            <ul>
                <li><strong>preset</strong>: a button preset for every key, in place of the keypad preset's (lozenge, barrel, outline ...).</li>
                <li><strong>style</strong>: fill, border and radius. A fill here replaces the colours the keys take in turn and the role keys' own.</li>
                <li><strong>text.label</strong>: where a key's label sits and its size; <strong>text.code</strong>: the small corner number.</li>
                <li><strong>animations</strong>: in place of the short pulse on a key press.</li>
            </ul>
            <p>The readout is not a key: it has its own settings under <code>roles.readout</code>. One role's keys are set on the Keys tab.</p>
        `;
    }

    /** The keypad presets (the whole look) */
    _getKeypadPresetOptions() {
        const names = window.lcards?.core?.stylePresetManager?.getAvailablePresets?.('keypad') || [];
        return names.map((/** @type {string} */ name) => ({
            value: name,
            label: `${name.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}${name === DEFAULT_KEYPAD_PRESET ? ' (default)' : ''}`,
        }));
    }

    /**
     * The button presets that work as a key shape; the first entry is the keypad
     * preset's own. A preset with a height of its own (the bar labels, the icon
     * square) is left out: a key takes its size from the grid. A preset with no
     * fill (outline) is fine: the key's colour then goes on its border and label.
     */
    _getKeyShapeOptions() {
        const own = this._keypadPreset().key?.preset;
        const spm = window.lcards?.core?.stylePresetManager;
        const fits = (/** @type {string} */ name) => (spm?.getPreset?.('button', name) ?? {}).height == null;
        // (the shape the card has stays in the list, whatever it is)
        const names = (spm?.getAvailablePresets?.('button') || []).filter((/** @type {string} */ n) => fits(n) || n === this.config?.button_template?.preset);
        const title = (/** @type {string} */ name) => name.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        return [
            { value: '', label: `(The keypad preset's${own ? `: ${title(own)}` : ''})` },
            ...names.map((/** @type {string} */ name) => ({ value: name, label: title(name) })),
        ];
    }

    /**
     * The button preset of every key (button_template.preset); none leaves nothing behind.
     * @param {string | undefined} preset
     */
    _setTemplatePreset(preset) {
        const template = JSON.parse(JSON.stringify(this.config?.button_template ?? {}));
        if (preset) template.preset = preset; else delete template.preset;
        if (Object.keys(template).length) this._setConfigExact('button_template', template);
        else this._removeConfigPath('button_template');
    }

    /** The resolved keypad preset the card uses (what a role or the corner numbers get when the card sets nothing) */
    _keypadPreset() {
        const spm = window.lcards?.core?.stylePresetManager;
        return spm?.getPreset?.('keypad', this.config?.preset || DEFAULT_KEYPAD_PRESET) ?? spm?.getPreset?.('keypad', DEFAULT_KEYPAD_PRESET) ?? {};
    }

    /**
     * How the keypad preset draws a key's label: its own text.label over the label
     * of the button preset its keys use (what the label fields show when the card sets none).
     * @returns {Record<string, any>}
     */
    _presetLabel() {
        const key = this._keypadPreset().key ?? {};
        // the key shape the card picked (button_template.preset), else the keypad preset's
        const shape = this.config?.button_template?.preset || key.preset;
        const button = shape ? window.lcards?.core?.stylePresetManager?.getPreset?.('button', shape) : null;
        return { ...(button?.text?.label ?? {}), ...(key.text?.label ?? {}) };
    }

    /** Per-role settings for labels and icons: the preset's under the card's */
    _roles() {
        const preset = this._keypadPreset().roles ?? {};
        const own = this.config?.roles ?? {};
        /** @type {Record<string, Record<string, any>>} */
        const out = {};
        for (const role of new Set([...Object.keys(preset), ...Object.keys(own)])) out[role] = { ...(preset[role] ?? {}), ...(own[role] ?? {}) };
        return out;
    }

    // =========================================================================
    // CONFIG TAB
    // =========================================================================

    _renderKeypadConfigTab() {
        const mask = this.config?.mask ?? true;
        const maskMode = mask === false ? 'show' : mask === true ? 'dots' : 'char';
        const sendsToAction = !!this.config?.submit_action || this._sendMode === 'action';
        const label = this.config?.button_template?.text?.label ?? {};
        const presetLabel = this._presetLabel();
        return html`
            <lcards-form-section class="kp"
                header="Send to"
                description="What the entry goes to when a send key is pressed"
                icon="mdi:send-lock-outline"
                ?expanded=${true}
                outlined>
                ${renderPills('keypad-send', 'data-keypad-send', sendsToAction ? 'action' : 'entity', [
                    ['entity', 'An entity', 'An alarm panel, a lock, or a text or number entity'],
                    ['action', 'An action', 'An action of your own, a script that checks the code for example'],
                ], (v) => this._pickSendMode(v))}
                ${sendsToAction ? html`
                    <ha-selector
                        .hass=${this.hass}
                        .label=${'Action'}
                        .helper=${'Runs when a send key is pressed (a script that checks the code, say); the entry is added to its data'}
                        .required=${false}
                        .selector=${{ ui_action: { actions: ['perform-action'], default_action: 'perform-action' } }}
                        .value=${{ action: 'perform-action', ...(this.config?.submit_action ?? {}) }}
                        @value-changed=${(/** @type {any} */ e) => this._setSubmitAction(e.detail.value)}>
                    </ha-selector>
                    ${FormField.renderField(this, 'entry_key', {
                        label: 'Data key for the entry',
                        helper: 'The entry goes into the action\'s data under this name (code by default)',
                    })}
                ` : html`
                    ${FormField.renderField(this, 'entity', {
                        label: 'Entity',
                        helper: 'An alarm panel or lock takes the entry as its code; a text or number entity is set to it',
                    })}
                    ${this._renderEntityKeyField()}
                    ${FormField.renderField(this, 'console')}
                    ${FormField.renderField(this, 'arm_mode', {
                        label: 'Arm mode',
                        helper: 'How the send key arms an alarm that is disarmed',
                    })}
                `}
            </lcards-form-section>

            <lcards-form-section class="kp"
                header="Entry"
                description="How long an entry is, how the readout shows it and when it clears"
                icon="mdi:form-textbox-password"
                ?expanded=${true}
                outlined>
                <div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:var(--ha-space-2)">
                    ${FormField.renderField(this, 'max_length', { label: 'Longest entry' })}
                    ${FormField.renderField(this, 'clear_after', { label: 'Clear after (seconds)' })}
                </div>
                ${FormField.renderField(this, 'auto_submit', { label: 'Send when the entry is full' })}
                ${renderFilterChips({
                    options: [
                        { value: 'dots', label: 'Dots' },
                        { value: 'char', label: 'Own character' },
                        { value: 'show', label: 'Show the entry' },
                    ],
                    selected: maskMode,
                    onSelect: (v) => {
                        if (v === 'dots') this._removeConfigPath('mask');
                        else if (v === 'show') this._setConfigValue('mask', false);
                        else this._setConfigValue('mask', '*');
                    },
                })}
                ${maskMode === 'char' ? html`<div class="mask-char">${FormField.renderField(this, 'mask', {
                    label: 'Mask character',
                    selectorOverride: { text: {} },
                })}</div>` : ''}
                ${FormField.renderField(this, 'denied_text', { label: 'Refused text' })}
            </lcards-form-section>

            <lcards-form-section class="kp"
                header="Look"
                description="The keypad preset sets the whole look; change parts of it here, per role on the Keys tab, or for every key on the Style tab"
                icon="mdi:palette-outline"
                ?expanded=${true}
                outlined>
                <ha-selector
                    .hass=${this.hass}
                    .label=${'Keypad preset'}
                    .required=${false}
                    .helper=${'The keys\' shape and text, their colours, the readout and the role keys'}
                    .selector=${{ select: { mode: 'dropdown', options: this._getKeypadPresetOptions() } }}
                    .value=${this.config?.preset || DEFAULT_KEYPAD_PRESET}
                    @value-changed=${(/** @type {any} */ e) => this._setConfigValue('preset', !e.detail.value || e.detail.value === DEFAULT_KEYPAD_PRESET ? undefined : e.detail.value)}>
                </ha-selector>
                <ha-selector
                    .hass=${this.hass}
                    .label=${'Key shape'}
                    .required=${false}
                    .helper=${'A button preset for every key, in place of the keypad preset\'s. A role can have its own shape under Roles on the Keys tab (Full style)'}
                    .selector=${{ select: { mode: 'dropdown', options: this._getKeyShapeOptions() } }}
                    .value=${this.config?.button_template?.preset ?? ''}
                    @value-changed=${(/** @type {any} */ e) => this._setTemplatePreset(e.detail.value)}>
                </ha-selector>
                <ha-switch
                    .checked=${this.config?.decorations ?? this._keypadPreset().decorations ?? false}
                    @change=${(/** @type {any} */ e) => {
                        // the preset's own choice leaves no key behind
                        const on = e.target.checked;
                        if (on === (this._keypadPreset().decorations ?? false)) this._removeConfigPath('decorations');
                        else this._setConfigValue('decorations', on);
                    }}>
                    Numbers in the key corners
                </ha-switch>
                <div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:var(--ha-space-2)">
                    <ha-selector
                        .hass=${this.hass}
                        .label=${'Label position'}
                        .helper=${'Where the label sits on every key'}
                        .required=${false}
                        .selector=${{ select: { mode: 'dropdown', options: LABEL_POSITIONS } }}
                        .value=${label.position ?? presetLabel.position ?? 'center'}
                        @value-changed=${(/** @type {any} */ e) => this._setTemplateLabel('position', e.detail.value, presetLabel.position ?? 'center')}>
                    </ha-selector>
                    <ha-selector
                        .hass=${this.hass}
                        .label=${'Label size'}
                        .helper=${'Per cent of the key\'s height'}
                        .required=${false}
                        .selector=${{ number: { mode: 'box', min: 5, max: 100, step: 1, unit_of_measurement: '%' } }}
                        .value=${label.font_size_percent ?? presetLabel.font_size_percent ?? ''}
                        @value-changed=${(/** @type {any} */ e) => this._setTemplateLabel('font_size_percent', e.detail.value, presetLabel.font_size_percent)}>
                    </ha-selector>
                </div>
                <div class="helper-text">Key colours: the keys take these in turn (the list repeats). Keys whose role has a colour of its own keep it: CLR, DEL and ENT, and any role you colour under Roles on the Keys tab. Empty uses the preset's colours.</div>
                <lcards-color-list
                    .hass=${this.hass}
                    .colors=${Array.isArray(this.config?.colors) ? this.config.colors : []}
                    .label=${'Key colours'}
                    .description=${'The keys take these in turn. Empty: the preset\'s colours.'}
                    @colors-changed=${(/** @type {any} */ e) => {
                        const colors = e.detail.colors?.filter(Boolean) ?? [];
                        if (colors.length) this._setConfigExact('colors', colors);
                        else this._removeConfigPath('colors');
                    }}>
                </lcards-color-list>
            </lcards-form-section>

            <lcards-form-section class="kp"
                header="Card Identification"
                description="ID and tags for rules engine and animation targeting"
                icon="mdi:tag"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">
                ${FormField.renderField(this, 'id', { label: 'Card ID', helper: 'Unique identifier for rules engine targeting' })}
                ${FormField.renderField(this, 'tags', { label: 'Tags', helper: 'Tags for rules engine categorization' })}
            </lcards-form-section>

            <lcards-form-section class="kp"
                header="Card Dimensions"
                description="Override height and width: most layouts size the card"
                icon="mdi:resize"
                ?expanded=${false}
                ?outlined=${true}
                headerLevel="4">
                <div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:var(--ha-space-2)">
                    ${FormField.renderField(this, 'height')}
                    ${FormField.renderField(this, 'width')}
                    ${FormField.renderField(this, 'min_height')}
                    ${FormField.renderField(this, 'min_width')}
                </div>
            </lcards-form-section>
        `;
    }

    /**
     * Where a send key sends the entry. The action choice writes nothing until an
     * action is picked; back to the entity takes submit_action and entry_key out.
     * @param {string} mode - 'entity' | 'action'
     */
    _pickSendMode(mode) {
        this._sendMode = mode === 'action' ? 'action' : '';
        if (mode === 'action' || !this.config?.submit_action) return;
        const { submit_action: _action, entry_key: _key, ...rest } = this.config;
        this._replaceConfig(rest);
    }

    /**
     * @param {Record<string, any> | undefined} action - the action selector's value; without an
     *   action named (Delete in Home Assistant's action menu, or its default choice) it is taken out
     */
    _setSubmitAction(action) {
        const { perform_action, data, target } = action ?? {};
        if (!perform_action) {
            // the choice stays on "An action", so another one can be picked
            this._sendMode = 'action';
            if (!this.config?.submit_action) return;
            const { submit_action: _action, ...rest } = this.config;
            this._replaceConfig(rest);
            return;
        }
        /** @type {Record<string, any>} */
        const next = { perform_action };
        if (data && Object.keys(data).length) next.data = data;
        if (target && Object.keys(target).length) next.target = target;
        this._setConfigExact('submit_action', next);
    }

    /**
     * A setting of every key's label, kept in the button template (text.label);
     * the preset's own value, or none, leaves nothing behind.
     * @param {string} field - position | font_size_percent
     * @param {any} value
     * @param {any} presetValue - what the keypad preset gives
     */
    _setTemplateLabel(field, value, presetValue) {
        const template = JSON.parse(JSON.stringify(this.config?.button_template ?? {}));
        const text = template.text ??= {};
        const label = text.label ??= {};
        if (value === undefined || value === null || value === '' || value === presetValue) delete label[field];
        else label[field] = value;
        if (!Object.keys(label).length) delete text.label;
        if (!Object.keys(text).length) delete template.text;
        if (Object.keys(template).length) this._setConfigExact('button_template', template);
        else this._removeConfigPath('button_template');
    }

    // =========================================================================
    // KEYS TAB
    // =========================================================================

    /** @returns {string} a built-in set's name, or 'own' */
    _keySet() {
        const keys = this.config?.keys;
        if (Array.isArray(keys)) return 'own';
        return typeof keys === 'string' && keys in KEYPAD_LAYOUTS ? keys : 'phone';
    }

    /** The card's own key list as configured (strings and objects) */
    _ownKeys() {
        return Array.isArray(this.config?.keys) ? [...this.config.keys] : [];
    }

    /** @param {string} next */
    async _pickKeySet(next) {
        const current = this._keySet();
        if (next === current) return;
        if (next === 'own') {
            this._keysOpen = true;
            // start from the set on show, so the keys can be changed one by one
            const start = KEYPAD_LAYOUTS[/** @type {keyof KEYPAD_LAYOUTS} */ (current)] ?? KEYPAD_LAYOUTS.phone;
            this._setConfigExact('keys', JSON.parse(JSON.stringify(start)));
            return;
        }
        if (current === 'own') {
            const ok = await showConfirmDeleteDialog({
                title: 'Use a built-in key set?',
                message: 'Your own keys are deleted and the built-in set takes their place.',
                confirmText: 'Use the set',
            });
            if (!ok) return;
        }
        this._expandedKey = null;
        if (next === 'phone') this._removeConfigPath('keys');
        else this._setConfigExact('keys', next);
    }

    /** @param {any[]} keys */
    _writeKeys(keys) {
        this._setConfigExact('keys', keys);
    }

    /**
     * One key back in its shortest form: a digit key with only a value is the value.
     * @param {Record<string, any>} key
     */
    _compactKey(key) {
        /** @type {Record<string, any>} */
        const out = {};
        for (const [k, v] of Object.entries(key)) if (v !== undefined && v !== null && v !== '') out[k] = v;
        if (out.role === 'digit') delete out.role;
        const keys = Object.keys(out);
        if (keys.length === 1 && keys[0] === 'value') return String(out.value);
        return out;
    }

    /**
     * @param {number} index
     * @param {string} field
     * @param {any} value
     */
    _setKeyField(index, field, value) {
        const keys = this._ownKeys();
        const raw = keys[index];
        /** @type {Record<string, any>} */
        const key = typeof raw === 'object' && raw !== null ? { ...raw } : { value: String(raw) };
        key[field] = value;
        if (field === 'role' && value !== 'digit' && value !== 'action') delete key.value;
        if (field === 'role' && value !== 'action') delete key.tap_action;
        keys[index] = this._compactKey(key);
        this._writeKeys(keys);
    }

    /** @param {number} from @param {number} to */
    _moveKey(from, to) {
        if (from === to) return;
        const keys = this._ownKeys();
        const [k] = keys.splice(from, 1);
        keys.splice(to, 0, k);
        this._expandedKey = null;
        this._writeKeys(keys);
    }

    /** @param {number} index */
    _removeKey(index) {
        const keys = this._ownKeys();
        keys.splice(index, 1);
        this._expandedKey = null;
        this._writeKeys(keys);
    }

    _addKey() {
        const value = this._addKeyValue.trim();
        if (!value) return;
        this._writeKeys([...this._ownKeys(), value]);
        this._addKeyValue = '';
        this.requestUpdate();
    }

    // ── Roles ─────────────────────────────────────────────────────────────────

    /**
     * Write one setting of a role (roles.<role>...); empty takes it out, and a
     * role or the roles block left empty goes too.
     * @param {string} role
     * @param {string[]} path - e.g. ['label'] or ['style', 'card', 'color', 'background']
     * @param {any} value
     */
    _setRoleSetting(role, path, value) {
        const roles = JSON.parse(JSON.stringify(this.config?.roles ?? {}));
        const empty = value === undefined || value === null || value === '';
        /** @type {any[]} */
        const trail = [roles];
        let node = roles[role] ??= {};
        trail.push(node);
        for (const key of path.slice(0, -1)) { node = node[key] ??= {}; trail.push(node); }
        const last = path[path.length - 1];
        if (empty) delete node[last]; else node[last] = value;
        // drop what the change left empty, from the inside out
        const keys = [role, ...path.slice(0, -1)];
        for (let i = trail.length - 1; i > 0; i--) {
            if (Object.keys(trail[i]).length) break;
            delete trail[i - 1][keys[i - 1]];
        }
        if (Object.keys(roles).length) this._setConfigExact('roles', roles);
        else this._removeConfigPath('roles');
    }

    /**
     * A role's colour (it goes where the preset puts colours). Setting or clearing it
     * also takes out a plain fill kept under the role's style (written by hand, or by
     * an earlier editor), so a cleared colour is really gone.
     * @param {string} role
     * @param {string | undefined} value
     */
    _setRoleColor(role, value) {
        const roles = JSON.parse(JSON.stringify(this.config?.roles ?? {}));
        const mine = roles[role] ??= {};
        if (value) mine.color = value; else delete mine.color;
        if (typeof mine.style?.card?.color?.background === 'string') {
            delete mine.style.card.color.background;
            if (!Object.keys(mine.style.card.color).length) delete mine.style.card.color;
            if (!Object.keys(mine.style.card).length) delete mine.style.card;
            if (!Object.keys(mine.style).length) delete mine.style;
        }
        this._writeRoles(roles, role);
    }

    /** @param {string} role - take every setting of the role out */
    _resetRole(role) {
        const roles = JSON.parse(JSON.stringify(this.config?.roles ?? {}));
        delete roles[role];
        this._writeRoles(roles, role);
    }

    /** @param {Record<string, any>} roles @param {string} role - write the roles block; an empty role or block goes */
    _writeRoles(roles, role) {
        if (roles[role] && !Object.keys(roles[role]).length) delete roles[role];
        if (Object.keys(roles).length) this._setConfigExact('roles', roles);
        else this._removeConfigPath('roles');
    }

    /**
     * The whole button editor for the keys of one role: anything a button can do
     * (fill, border, text, animations, a button preset). The role's label, icon
     * and colour stay the fields here.
     * @param {string} role
     */
    _openRoleStyleEditor(role) {
        const KEPT = ['preset', 'style', 'text', 'animations'];
        const mine = this.config?.roles?.[role] ?? {};
        this._openButtonEditorDialog({
            title: `Style of the ${ROLE_NAMES[role] ?? role} keys`,
            value: Object.fromEntries(Object.entries(mine).filter(([k]) => KEPT.includes(k))),
            onSave: (config) => {
                const clean = this._sanitizeButtonTemplate(config);
                const roles = JSON.parse(JSON.stringify(this.config?.roles ?? {}));
                const next = Object.fromEntries(Object.entries(roles[role] ?? {}).filter(([k]) => !KEPT.includes(k)));
                for (const k of KEPT) {
                    const v = clean[k];
                    if (v !== undefined && v !== null && !(typeof v === 'object' && !Object.keys(v).length)) next[k] = v;
                }
                roles[role] = next;
                this._writeRoles(roles, role);
            },
        });
    }

    /**
     * The whole button editor for one key of the card's own list: a button preset,
     * fill and border, text, animations. Its role, value, label, icon and colour
     * stay the fields of its row.
     * @param {number} index
     */
    _openKeyStyleEditor(index) {
        const KEPT = ['preset', 'style', 'text', 'animations'];
        const raw = this._ownKeys()[index];
        /** @type {Record<string, any>} */
        const key = typeof raw === 'object' && raw !== null ? raw : { value: String(raw) };
        this._openButtonEditorDialog({
            title: `Style of the ${normalizeKey(raw, index, this._roles()).label || key.role || 'key'} key`,
            value: Object.fromEntries(Object.entries(key).filter(([k]) => KEPT.includes(k))),
            onSave: (config) => {
                const clean = this._sanitizeButtonTemplate(config);
                const keys = this._ownKeys();
                const current = keys[index];
                /** @type {Record<string, any>} */
                const next = Object.fromEntries(Object.entries(typeof current === 'object' && current !== null ? current : { value: String(current) }).filter(([k]) => !KEPT.includes(k)));
                for (const k of KEPT) {
                    const v = clean[k];
                    if (v !== undefined && v !== null && !(typeof v === 'object' && !Object.keys(v).length)) next[k] = v;
                }
                keys[index] = this._compactKey(next);
                this._writeKeys(keys);
            },
        });
    }

    /** @param {string[]} roles - the roles of the keys on show */
    _renderRolesSection(roles) {
        const own = this.config?.roles ?? {};
        const preset = this._keypadPreset().roles ?? {};
        return html`
            <lcards-form-section class="kp"
                header="Roles"
                description="Every key of one kind at once: a label, icon, colour or full style for the role's keys. One key alone is under Keys below"
                icon="mdi:shape-outline"
                ?expanded=${this._rolesOpen}
                outlined>
                <div class="options-list">
                    ${roles.map((role) => {
                        const mine = own[role] ?? {};
                        const open = this._expandedRole === role;
                        // the role's colour (it goes where the preset puts colours); a fill written
                        // in YAML as a style still shows here
                        const fill = mine.style?.card?.color?.background;
                        const color = mine.color ?? (typeof fill === 'string' ? fill : '');
                        return html`
                            <div class="option-row">
                                <div class="option-header" @click=${() => { this._expandedRole = open ? null : role; }}>
                                    <ha-icon class="option-icon" icon=${mine.icon || preset[role]?.icon || (role === 'digit' ? 'mdi:numeric' : 'mdi:keyboard-outline')}></ha-icon>
                                    <div class="option-info">
                                        <div class="option-title-row">
                                            <span class="option-title">${ROLE_NAMES[role] ?? role}</span>
                                            ${Object.keys(mine).length ? html`<span class="layer-badge">SET</span>` : ''}
                                        </div>
                                        <div class="option-details key-role">${role}</div>
                                    </div>
                                    <ha-icon class="expand-icon ${open ? 'expanded' : ''}" icon="mdi:chevron-down"></ha-icon>
                                </div>
                                ${open ? html`
                                    <div class="option-body">
                                        ${role === 'digit' || role === 'readout' ? '' : html`
                                            <ha-input .label=${'Label'} .hint=${`Blank: ${preset[role]?.label ?? 'the role\'s name'}`}
                                                .value=${mine.label ?? ''}
                                                @change=${(/** @type {any} */ e) => this._setRoleSetting(role, ['label'], e.target.value)}>
                                            </ha-input>`}
                                        ${role === 'readout' ? '' : html`
                                            <ha-selector .hass=${this.hass} .label=${'Icon'} .required=${false}
                                                .selector=${{ icon: {} }}
                                                .value=${mine.icon || ''}
                                                @value-changed=${(/** @type {any} */ e) => this._setRoleSetting(role, ['icon'], e.detail.value)}>
                                            </ha-selector>`}
                                        <lcards-color-picker
                                            .hass=${this.hass}
                                            .label=${role === 'readout' ? 'Background' : 'Colour'}
                                            .value=${color}
                                            ?showPreview=${true}
                                            @value-changed=${(/** @type {any} */ e) => this._setRoleColor(role, e.detail.value)}>
                                        </lcards-color-picker>
                                        <div style="display:flex;gap:var(--ha-space-2);flex-wrap:wrap">
                                            ${color ? html`
                                                <ha-button appearance="filled" variant="neutral" size="s" @click=${() => this._setRoleColor(role, undefined)}>
                                                    <ha-icon slot="start" icon="mdi:palette-swatch-outline"></ha-icon>
                                                    Clear colour
                                                </ha-button>` : ''}
                                            <ha-button appearance="filled" variant="neutral" size="s" @click=${() => this._openRoleStyleEditor(role)}>
                                                <ha-icon slot="start" icon="mdi:pencil"></ha-icon>
                                                Full style…
                                            </ha-button>
                                            ${Object.keys(mine).length ? html`
                                                <ha-button appearance="filled" variant="neutral" size="s" @click=${() => this._resetRole(role)}>
                                                    <ha-icon slot="start" icon="mdi:restore"></ha-icon>
                                                    Reset this role
                                                </ha-button>` : ''}
                                        </div>
                                    </div>` : ''}
                            </div>`;
                    })}
                </div>
                ${renderInfoGuide({
                    header: 'Colour, or the full style',
                    icon: 'mdi:palette-outline',
                    body: html`
                        <p><strong>Colour</strong> is the quick way: it is the keys' fill, or their outline and label when their button preset has no fill (outline).</p>
                        <p><strong>Full style…</strong> opens the button editor for the role's keys: a button preset of their own, fill and border separately, a colour by the entity's state, text, animations.</p>
                        <p>The key colours on the Config tab go to the keys whose role has no colour; a colour here wins over them.</p>
                    `,
                })}
            </lcards-form-section>
        `;
    }

    _renderKeysTab() {
        const set = this._keySet();
        const own = set === 'own';
        const shown = own ? this._ownKeys() : [...(KEYPAD_LAYOUTS[/** @type {keyof KEYPAD_LAYOUTS} */ (set)] ?? [])];
        return html`
            <lcards-form-section class="kp"
                header="Key set"
                description="A built-in set, or your own list of keys"
                icon="mdi:dialpad"
                ?expanded=${true}
                outlined>
                ${renderFilterChips({ options: KEY_SETS, selected: set, onSelect: (v) => this._pickKeySet(v) })}
                ${own ? '' : html`<lcards-message type="info">Pick Your own to change, add or move keys. It starts from this set.</lcards-message>`}
            </lcards-form-section>

            ${this._renderRolesSection([...new Set(shown.map((raw, i) => normalizeKey(raw, i).role))])}

            <lcards-form-section class="kp"
                header="Keys"
                description="${shown.length} key${shown.length === 1 ? '' : 's'}, in grid order${own ? ': each with its own settings' : ''}"
                icon="mdi:format-list-bulleted"
                ?expanded=${this._keysOpen}
                outlined>
                <ha-sortable handle-selector=".drag-handle" draggable-selector=".option-row" .disabled=${!own}
                    @item-moved=${(/** @type {CustomEvent} */ e) => this._moveKey(e.detail.oldIndex, e.detail.newIndex)}>
                    <div class="options-list">
                        ${repeat(shown, (_k, i) => i, (raw, i) => this._renderKeyRow(raw, i, own))}
                    </div>
                </ha-sortable>
                ${own ? html`
                    <div class="add-option-row">
                        <ha-input
                            label="New key (what it types)"
                            .value=${this._addKeyValue}
                            @input=${(/** @type {any} */ e) => { this._addKeyValue = e.target.value; }}
                            @keydown=${(/** @type {KeyboardEvent} */ e) => { if (e.key === 'Enter') this._addKey(); }}>
                        </ha-input>
                        <ha-icon-button .label=${'Add key'} .path=${ADD_PATH} @click=${() => this._addKey()}></ha-icon-button>
                    </div>` : ''}
            </lcards-form-section>
        `;
    }

    /**
     * @param {any} raw
     * @param {number} index
     * @param {boolean} own
     */
    _renderKeyRow(raw, index, own) {
        const key = normalizeKey(raw, index, this._roles());
        const open = own && this._expandedKey === index;
        const title = key.role === 'readout' ? 'Readout' : (key.label || key.value);
        return html`
            <div class="option-row">
                <div class="option-header" @click=${() => { if (own) this._expandedKey = open ? null : index; }}>
                    ${own ? html`<ha-icon class="drag-handle" icon="mdi:drag" @click=${(/** @type {Event} */ e) => e.stopPropagation()}></ha-icon>` : ''}
                    <ha-icon class="option-icon" icon=${key.icon || (key.role === 'digit' ? 'mdi:numeric' : 'mdi:keyboard-outline')}></ha-icon>
                    <div class="option-info">
                        <div class="option-title-row">
                            <span class="option-title">${title}</span>
                            ${key.span > 1 ? html`<span class="layer-badge">SPAN ${key.span}</span>` : ''}
                        </div>
                        <div class="option-details key-role">${ROLE_NAMES[key.role] ?? key.role}</div>
                    </div>
                    ${own ? html`
                        <div class="option-actions">
                            <ha-icon-button .label=${'Delete'} .path=${DELETE_PATH}
                                @click=${(/** @type {Event} */ e) => { e.stopPropagation(); this._removeKey(index); }}></ha-icon-button>
                        </div>
                        <ha-icon class="expand-icon ${open ? 'expanded' : ''}" icon="mdi:chevron-down"></ha-icon>` : ''}
                </div>
                ${open ? html`<div class="option-body">${this._renderKeyBody(key, raw, index)}</div>` : ''}
            </div>
        `;
    }

    /**
     * @param {Record<string, any>} key - normalized
     * @param {any} raw - as configured
     * @param {number} index
     */
    _renderKeyBody(key, raw, index) {
        const own = /** @type {Record<string, any>} */ (typeof raw === 'object' && raw !== null ? raw : { value: raw });
        // written on change, not on each keystroke: a write re-renders the list
        const text = (/** @type {string} */ field, /** @type {string} */ label, /** @type {string} */ helper) => html`
            <ha-input .label=${label} .hint=${helper}
                .value=${own[field] != null ? String(own[field]) : ''}
                @change=${(/** @type {any} */ e) => this._setKeyField(index, field, e.target.value || undefined)}>
            </ha-input>`;
        return html`
            <ha-selector .hass=${this.hass} .label=${'Role'} .required=${false}
                .selector=${{ select: { mode: 'dropdown', options: KEY_ROLES.map((r) => ({ value: r, label: ROLE_NAMES[r] ?? r })) } }}
                .value=${key.role}
                @value-changed=${(/** @type {any} */ e) => this._setKeyField(index, 'role', e.detail.value || 'digit')}>
            </ha-selector>
            <div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:var(--ha-space-2)">
                ${key.role === 'digit' || key.role === 'action' ? text('value', 'Value', 'What the key types') : ''}
                ${key.role === 'readout' ? '' : text('label', 'Label', 'Blank: its value, or CLR, ENT, ...')}
                <ha-selector .hass=${this.hass} .label=${'Columns it spans'} .required=${false}
                    .selector=${{ number: { mode: 'box', min: 1, max: 12 } }}
                    .value=${own.span ?? 1}
                    @value-changed=${(/** @type {any} */ e) => this._setKeyField(index, 'span', e.detail.value > 1 ? e.detail.value : undefined)}>
                </ha-selector>
                ${key.role === 'readout' ? '' : text('code', 'Corner number', 'Blank: a number of its own')}
            </div>
            ${key.role === 'readout' ? '' : html`
                <ha-selector .hass=${this.hass} .label=${'Icon'} .required=${false}
                    .selector=${{ icon: {} }}
                    .value=${own.icon || ''}
                    @value-changed=${(/** @type {any} */ e) => this._setKeyField(index, 'icon', e.detail.value || undefined)}>
                </ha-selector>`}
            ${key.role === 'readout' ? '' : html`
                <lcards-color-picker
                    .hass=${this.hass}
                    .value=${own.color ?? ''}
                    ?showPreview=${true}
                    @value-changed=${(/** @type {any} */ e) => this._setKeyField(index, 'color', e.detail.value || undefined)}>
                </lcards-color-picker>`}
            ${key.role === 'readout' ? '' : html`
                <div style="display:flex;gap:var(--ha-space-2);flex-wrap:wrap">
                    <ha-button appearance="filled" variant="neutral" size="s" @click=${() => this._openKeyStyleEditor(index)}>
                        <ha-icon slot="start" icon="mdi:pencil"></ha-icon>
                        Full style…
                    </ha-button>
                </div>`}
            ${key.role === 'action' ? html`
                <lcards-action-picker .hass=${this.hass} .label=${'Tap action'} .required=${false}
                    .cardConsole=${this.config?.console}
                    .value=${own.tap_action || { action: 'none' }}
                    @value-changed=${(/** @type {any} */ e) => {
                        const v = e.detail.value;
                        this._setKeyField(index, 'tap_action', !v || v.action === 'none' ? undefined : v);
                    }}>
                </lcards-action-picker>` : ''}
        `;
    }
}

if (!customElements.get('lcards-keypad-editor')) customElements.define('lcards-keypad-editor', LCARdSKeypadEditor);
