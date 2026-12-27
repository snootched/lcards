/**
 * "Follow an entity" for an editor field: the link button beside a setting that
 * can follow one, and the panel a setting shows while it does (the same control
 * the Astrometrics Studio has for its bindings).
 *
 * A card setting follows an entity as `{ map_range: { entity, attribute, input,
 * output, clamp } }` (src/core/bindings/dynamic-values.js). The panel edits the
 * keys of the `map_range` it finds and leaves any other key in it alone.
 *
 * @module editor/components/shared/follow-entity-field
 */
import { html, nothing } from 'lit';
import './lcards-form-section.js';
import './lcards-color-picker.js';
import { takesMapRange, takesWhen, takesTemplate, followKind } from '../../../cards/schemas/dynamic-values-schema.js';
import { isMapRangeValue, isWhenValue, isJsTemplate, DEFAULT_SMOOTH, entityNumber } from '../../../core/bindings/dynamic-values.js';
import { getAttributeOptions } from '../../../utils/attribute-options.js';
import { followStates, followsKey } from '../../../core/bindings/follow-value.js';
import { cleanConsoleKey, cleanConsoleId, consoleValue } from '../../utils/console-key.js';
import '../editors/lcards-color-section-v2.js';
import './lcards-message.js';

export { isMapRangeValue, isWhenValue, isJsTemplate };

/**
 * Whether the field at a schema can follow an entity in this editor.
 * @param {any} editor - needs _setConfigValue and _removeConfigPath
 * @param {any} schema - the setting's schema as the card schema has it
 * @returns {boolean}
 */
export function canFollow(editor, schema) {
    return typeof editor?._setConfigValue === 'function' && typeof editor?._removeConfigPath === 'function' && (takesMapRange(schema) || takesWhen(schema));
}

/**
 * The `map_range` a setting starts with when it is linked: the entity's 0 to 100
 * onto a range that ends at the setting's current value.
 * @param {any} schema @param {any} current - the setting's value until now
 * @returns {{ map_range: Record<string, any> }}
 */
export function startMapRange(schema, current) {
    // an on/off setting starts as "on while the entity is on"
    if (takesWhen(schema)) return /** @type {any} */ ({ when: { state: 'on' } });
    return startFollow(followKind(schema) === 'color' ? 'color' : 'number', current, { low: schema?.minimum, high: schema?.maximum });
}

/**
 * What an editor that keeps its own config gives for a field that can follow.
 * @typedef {Object} FollowTarget
 * @property {'number' | 'color'} kind
 * @property {any} hass
 * @property {string} [cardEntity] - the entity an empty Entity field means
 * @property {boolean} [entityRequired] - the runtime has no default entity here
 * @property {boolean} [smooth] - the value glides (a card setting): the panel has the Smooth field
 * @property {boolean} [onOff] - a card setting: an on/off entity reads as 1 and 0, and the panel asks for the value when off and when on
 * @property {(value: any) => void} write - the field's whole new value (a number, a colour or `{ map_range }`)
 * @property {() => void} unlink - back to a plain value
 * @property {number} [low] @property {number} [high] - the range a new link starts with
 * @property {() => void} [redraw] - draw the panel again (a choice that writes nothing)
 * @property {number} [defaultSmooth] - the glide time the runtime uses when `smooth` is not set
 * @property {(() => void) | null} [toTemplate] - the setting also takes a template: the Entity or Template choice
 * @property {boolean} [keys] - the runtime reads a console key here too: the Console key choice
 * @property {string} [cardConsole] - the card's own console
 */

/**
 * The `map_range` a field starts with when it is linked.
 * @param {'number' | 'color'} kind @param {any} current @param {{ low?: number, high?: number }} [range]
 * @returns {{ map_range: Record<string, any> }}
 */
export function startFollow(kind, current, range = {}) {
    if (kind === 'color') {
        const from = typeof current === 'string' && current ? current : 'var(--lcars-blue)';
        return { map_range: { input: [0, 100], output: [from, 'var(--lcars-red)'] } };
    }
    const num = typeof current === 'number' && Number.isFinite(current) ? current : null;
    const low = Number.isFinite(range.low) ? /** @type {number} */ (range.low) : 0;
    const high = num !== null && num > low ? num : Number.isFinite(range.high) ? /** @type {number} */ (range.high) : 100;
    return { map_range: { input: [0, 100], output: [low, high] } };
}

/** A light's attribute list gets `brightness_pct` (0 to 100 %); other entities keep Home Assistant's attribute picker. */
const hasBrightness = (/** @type {any} */ hass, /** @type {string} */ entityId) => 'brightness' in (hass?.states?.[entityId]?.attributes ?? {});
/** @param {any} hass @param {string} entityId @returns {any} the ha-selector config of an attribute field */
function attributeSelector(hass, entityId) {
    if (!hasBrightness(hass, entityId)) return { attribute: { entity_id: entityId } };
    // the field's own clear button goes back to the state
    return { select: { mode: 'dropdown', custom_value: true, options: getAttributeOptions(hass, entityId) } };
}

/**
 * A field with the "Follow an entity" button beside it.
 * @param {string} id - names the field (data-follow-link) @param {any} field - the field's template @param {() => void} link
 * @param {string} [title] - the button's tooltip
 */
export function renderFollowButtonWith(id, field, link, title = 'Follow an entity') {
    return html`
        <div class="follow-field" data-follow=${id} style="display: flex; align-items: flex-start; gap: var(--ha-space-1);">
            <div style="flex: 1; min-width: 0;">${field}</div>
            <ha-icon-button data-follow-link=${id} .label=${title} title=${title} @click=${(/** @type {Event} */ e) => { e.stopPropagation(); link(); }}>
                <ha-icon icon="mdi:link-variant"></ha-icon>
            </ha-icon-button>
        </div>`;
}

/** A panel takes the whole row of a grid of fields (the Sizing section's two columns): it does not fit one column. */
const PANEL_ROW = 'grid-column: 1 / -1; min-width: 0;';
/** The panel's fields, one under the other, and a pair side by side. minmax(0, ...): a column may be
 * narrower than a field's own minimum width, so a panel in a narrow section keeps its fields inside. */
const PANEL_STACK = 'display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--ha-space-3);';
const PANEL_PAIR = 'display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--ha-space-3);';

/**
 * A typed field of a panel (a number, or free text). It writes when the user is
 * done with it (Enter, or leaving the field), not on each keystroke: a write
 * re-renders the editor from the config, which would put a half-typed number
 * (or the 0 an emptied field falls back to) back under the cursor.
 * @param {string} dataKey - data-follow-key @param {string} label @param {string} hint
 * @param {any} value @param {(v: string) => string | void} change @param {'number' | 'text'} [type]
 */
function typedField(dataKey, label, hint, value, change, type = 'number') {
    return html`
        <ha-input data-follow-key=${dataKey} type=${type} step="any" .label=${label} .hint=${hint} .value=${value === undefined || value === null ? '' : String(value)}
            @change=${(/** @type {Event} */ e) => {
                e.stopPropagation();
                // (a handler that tidies the text, a console key's, gives back what to show)
                const shown = /** @type {any} */ (change(/** @type {any} */ (e.target).value));
                if (typeof shown === 'string') /** @type {any} */ (e.target).value = shown;
            }}
            @value-changed=${(/** @type {Event} */ e) => e.stopPropagation()}></ha-input>`;
}

/**
 * The panel of a field that follows an entity. Every edit writes the whole
 * `map_range` back with the keys it had (entity_id, unknown keys stay).
 * @param {string} id @param {string} label @param {{ map_range: Record<string, any> }} value
 * @param {{ kind: 'number' | 'color', hass: any, cardEntity?: string, entityRequired?: boolean, smooth?: boolean, onOff?: boolean, writeKey: (key: string, v: any) => void, writeAll?: (next: Record<string, any>) => void, redraw?: () => void, defaultSmooth?: number, states?: boolean, unlink: () => void, toTemplate?: (() => void) | null, bare?: boolean, keys?: boolean, cardConsole?: string }} io
 *   writeKey(key, undefined) takes the key out; toTemplate: the setting also takes a template (the Entity or Template choice);
 *   keys: the setting can follow a console key too (card settings and Astrometrics), cardConsole: the card's own console
 */
export function renderFollowPanelWith(id, label, value, io) {
    const mr = value.map_range ?? {};
    const color = io.kind === 'color';
    const back = color ? 'Back to a colour' : 'Back to a number';
    // what it follows: an entity, or a console key in its place
    const keyed = !!io.keys && sourceOf(id, mr) === 'key';
    const what = keyed ? 'key' : 'entity';
    const What = keyed ? 'Key' : 'Entity';
    const put = (/** @type {string} */ key, /** @type {any} */ v) => io.writeKey(key, v === undefined || v === null || v === '' ? undefined : v);
    const selector = (/** @type {string} */ key, /** @type {any} */ sel, /** @type {any} */ v, /** @type {string} */ fieldLabel, /** @type {string} */ fieldHelper, /** @type {(v: any) => void} */ change) => html`
        <ha-selector data-follow-key=${`${id}~${key}`} .hass=${io.hass} .selector=${sel} .value=${v} .label=${fieldLabel} .helper=${fieldHelper} .required=${false}
            @value-changed=${(/** @type {CustomEvent} */ e) => { e.stopPropagation(); change(e.detail?.value); }}></ha-selector>`;
    /** @param {'input' | 'output'} key @param {number} i @param {any} v */
    const putEnd = (key, i, v) => {
        const ends = Array.isArray(mr[key]) ? [...mr[key]] : (key === 'input' ? [0, 100] : [undefined, undefined]);
        ends[i] = v;
        io.writeKey(key, ends.map((x) => x ?? (color ? '' : 0)));
    };
    const number = (/** @type {'input' | 'output'} */ key, /** @type {number} */ i, /** @type {string} */ l, /** @type {string} */ h) =>
        typedField(`${id}~${key}${i}`, l, h, Array.isArray(mr[key]) ? mr[key][i] : undefined, (v) => {
            const n = v === '' || v === null || v === undefined ? undefined : Number(v);
            putEnd(key, i, Number.isFinite(n) ? n : undefined);
        });
    // each colour in a section of its own, one under the other: the heading reads as the picker's, and
    // the picker (and its builder) has the panel's whole width in Home Assistant's narrow editor
    const colour = (/** @type {number} */ i, /** @type {string} */ l, /** @type {string} */ h = '') => html`
        <lcards-form-section data-follow-key=${`${id}~output${i}`} .label=${l} header=${l} description=${h} icon="mdi:palette" nested outlined noCollapse ?expanded=${true} style="min-width: 0;">
            <lcards-color-picker .hass=${io.hass} .value=${Array.isArray(mr.output) ? (mr.output[i] ?? '') : ''}
                @value-changed=${(/** @type {CustomEvent} */ e) => { e.stopPropagation(); putEnd('output', i, e.detail?.value || undefined); }}></lcards-color-picker>
        </lcards-form-section>`;
    const row = PANEL_PAIR;
    const entityId = keyed ? '' : (mr.entity || mr.entity_id || io.cardEntity || '');
    const consoleId = mr.console || io.cardConsole || '';
    // An entity that is on or off (a switch, a door, a media player) has no number: it reads as 1
    // while active and 0 while inactive, so the panel asks for the value when off and when on
    // in place of a range. (Card settings only: animations and effects resolve their own.)
    /** @param {string} eid @param {string | undefined} attribute */
    const isOnOff = (eid, attribute) => !!io.onOff && !!entityNumber({ attribute }, io.hass?.states?.[eid])?.onOff;
    // (a key that holds true or false now is on or off)
    const keyOnOff = (/** @type {string} */ consoleName, /** @type {any} */ key) => !!io.onOff && typeof consoleValue(consoleName, key) === 'boolean';
    const onOff = keyed ? keyOnOff(consoleId, mr.key) : isOnOff(entityId, mr.attribute);
    const fitted = onOff && Array.isArray(mr.input) && Number(mr.input[0]) === 0 && Number(mr.input[1]) === 1;
    const OFF = 'Off, closed, idle and other inactive states';
    const ON = 'On, open, playing, home and other active states';
    // Range (input to output) or By state (a value per state, the state colour words); the
    // config's own state keys pick it, else what was last chosen here
    const states = followStates(mr);
    const hasStates = Object.keys(states).length > 0;
    const way = io.states === false ? 'range' : hasStates ? 'state' : (followWays.get(id) ?? 'range');
    const RANGE_KEYS = ['input', 'output', 'clamp'];
    /** The whole map_range at once (one write): io.writeAll, else key by key @param {Record<string, any>} next */
    const writeAll = (next) => {
        if (io.writeAll) { io.writeAll(next); return; }
        for (const k of new Set([...Object.keys(mr), ...Object.keys(next)])) {
            if (JSON.stringify(mr[k]) !== JSON.stringify(next[k])) io.writeKey(k, next[k]);
        }
    };
    const pickWay = (/** @type {string} */ w) => {
        followWays.set(id, w);
        // the other way's keys go (entity, attribute, default and smooth stay), kept here so
        // switching back puts them back
        const leaving = (/** @type {string} */ k) => (w === 'state' ? RANGE_KEYS.includes(k) : k in states);
        const kept = followWayKept.get(id) ?? {};
        const dropped = Object.fromEntries(Object.entries(mr).filter(([k]) => leaving(k)));
        if (Object.keys(dropped).length) kept[w === 'state' ? 'range' : 'state'] = dropped;
        followWayKept.set(id, kept);
        const next = { ...Object.fromEntries(Object.entries(mr).filter(([k]) => !leaving(k))), ...(kept[w] ?? {}) };
        if (JSON.stringify(next) === JSON.stringify(mr)) io.redraw?.();
        else writeAll(next);
    };
    const wayPills = io.states === false ? nothing : renderPills(id, 'data-follow-way', way, [
        ['range', 'Range', `The ${what}'s number mapped onto the setting`],
        ['state', 'By state', 'A value for each state'],
    ], pickWay);
    const stateList = html`
        <lcards-color-section-v2 data-follow-key=${`${id}~states`}
            .editor=${{
                hass: io.hass,
                config: { entity: entityId },
                _getConfigValue: () => states,
                _setConfigValue: (/** @type {string} */ _path, /** @type {Record<string, any>} */ next) =>
                    writeAll({ ...Object.fromEntries(Object.entries(mr).filter(([k]) => !(k in states))), ...next }),
            }}
            basePath="states" .entityId=${entityId} .valueKind=${color ? 'color' : 'number'}
            header=${color ? 'Colour by state' : `${label} by state`}
            description=${`The first state that matches gives the ${color ? 'colour' : label.toLowerCase()}; Default when none does.`}
            .suggestedStates=${['active', 'inactive', 'unavailable', 'zero', 'non_zero']}
            ?allowCustomStates=${true} ?expanded=${true}></lcards-color-section-v2>`;
    const defaultField = color
        ? html`
            <lcards-form-section data-follow-key=${`${id}~default`} header="Default colour" description=${keyed ? 'While no state matches and the key has no value.' : 'While no state matches and the entity gives no colour.'} icon="mdi:palette" nested outlined noCollapse ?expanded=${true} style="min-width: 0;">
                <lcards-color-picker .hass=${io.hass} .value=${typeof mr.default === 'string' ? mr.default : ''}
                    @value-changed=${(/** @type {CustomEvent} */ e) => { e.stopPropagation(); put('default', e.detail?.value || undefined); }}></lcards-color-picker>
            </lcards-form-section>`
        : typedField(`${id}~default`, 'Default', way === 'state' ? 'When no state matches.' : keyed ? 'While the key has no value.' : 'While the entity has no number (unavailable, a light that is off).', mr.default, (v) => {
            const n = v === '' || v === null || v === undefined ? undefined : Number(v);
            put('default', Number.isFinite(n) ? n : undefined);
        });
    const body = html`
            <div style=${PANEL_STACK}>
                ${renderModeChoice(id, what, (to) => {
                    if (to === 'template') { io.toTemplate?.(); return; }
                    pickSource(id, mr, to, writeAll, io.redraw);
                }, { keys: !!io.keys, template: !!io.toTemplate })}
                ${keyed ? renderKeyFields(id, mr, io.cardConsole, 'The key to follow, like layer.clouds.on.', (next) => {
                    // a key that holds true or false: its range is off to on
                    if (next.key !== mr.key && keyOnOff(next.console || io.cardConsole || '', next.key)) next.input = [0, 1];
                    writeAll(next);
                }) : html`
                ${selector('entity', { entity: {} }, mr.entity || mr.entity_id || undefined, 'Entity',
                    io.entityRequired ? 'The entity to follow.' : 'Empty: the card\'s own entity.', (v) => {
                        // written under the key the config already uses
                        put(mr.entity_id !== undefined && mr.entity === undefined ? 'entity_id' : 'entity', v || undefined);
                        if (mr.attribute !== undefined) put('attribute', undefined);
                        // an on/off entity: its range is off to on
                        if (isOnOff(v || io.cardEntity || '', undefined)) io.writeKey('input', [0, 1]);
                    })}
                ${entityId ? selector('attribute', attributeSelector(io.hass, entityId), mr.attribute, 'Attribute',
                    'Follow this attribute instead of the state.', (v) => {
                        put('attribute', v || undefined);
                        if (isOnOff(entityId, v || undefined)) io.writeKey('input', [0, 1]);
                    }) : nothing}`}
                ${wayPills}
                ${way === 'state' ? stateList : html`
                ${fitted ? nothing : html`
                    ${onOff ? html`
                        <lcards-message data-follow-key=${`${id}~onoff-note`} type="info" .message=${`This ${what} is on or off. It counts as 1 while it is on and 0 while it is off.`}></lcards-message>
                        <ha-button data-follow-key=${`${id}~onoff`} appearance="outlined" @click=${(/** @type {Event} */ e) => { e.stopPropagation(); io.writeKey('input', [0, 1]); }}>Set a value for off and for on</ha-button>` : nothing}
                    <div style=${row}>
                        ${number('input', 0, `${What} low`, `The ${what}'s number at the low end`)}
                        ${number('input', 1, `${What} high`, `The ${what}'s number at the high end`)}
                    </div>`}
                <div style=${color ? PANEL_STACK : row}>
                    ${color ? colour(0, fitted ? `${label} when off` : `${label} at ${what} low`, fitted ? OFF : '') : number('output', 0, fitted ? `${label} when off` : `${label} at ${what} low`, fitted ? OFF : '')}
                    ${color ? colour(1, fitted ? `${label} when on` : `${label} at ${what} high`, fitted ? ON : '') : number('output', 1, fitted ? `${label} when on` : `${label} at ${what} high`, fitted ? ON : '')}
                </div>
                ${color ? nothing : selector('clamp', { boolean: {} }, mr.clamp !== false, 'Clamp',
                    `Off: values past the ${what} range carry on past the ends.`, (v) => put('clamp', v ? undefined : false))}
                `}
                ${defaultField}
                ${io.smooth ? typedField(`${id}~smooth`, 'Smooth (ms)',
                    'How long the value glides to a new one. 0 changes it at once.', mr.smooth ?? (io.defaultSmooth ?? DEFAULT_SMOOTH), (v) => {
                        const n = v === '' || v === null || v === undefined ? undefined : Number(v);
                        put('smooth', n === undefined || !Number.isFinite(n) || n < 0 || n === (io.defaultSmooth ?? DEFAULT_SMOOTH) ? undefined : n);
                    }) : nothing}
            </div>`;
    // (bare: the fields alone, for a caller that draws its own row and unlink button, such as a colour state)
    if (io.bare) return html`<div data-follow=${id} data-follow-bare style=${PANEL_ROW}>${body}</div>`;
    return html`
        <lcards-form-section style=${PANEL_ROW} data-follow=${id} header=${`${label}: follows ${keyed ? 'a console key' : 'an entity'}`} icon="mdi:link-variant" nested outlined ?expanded=${true}>
            <ha-icon-button slot="header-icons" data-follow-unlink=${id} .label=${back} title=${back}
                @click=${(/** @type {Event} */ e) => { e.stopPropagation(); io.unlink(); }}>
                <ha-icon icon="mdi:link-variant-off"></ha-icon>
            </ha-icon-button>
            ${body}
        </lcards-form-section>`;
}

/**
 * The button or the panel for a field of an editor that keeps its own config
 * (the background and animation editors).
 * @param {string} id @param {string} label @param {any} value - the field's value as configured
 * @param {FollowTarget} target @param {any} field - the plain field's template
 */
export function renderFollowFor(id, label, value, target, field) {
    if (!isMapRangeValue(value)) {
        return renderFollowButtonWith(id, field, () => target.write(startFollow(target.kind, value, target)));
    }
    const next = { ...value.map_range };
    return renderFollowPanelWith(id, label, value, {
        kind: target.kind, hass: target.hass, cardEntity: target.cardEntity, entityRequired: target.entityRequired,
        smooth: target.smooth,
        onOff: target.onOff,
        keys: target.keys, cardConsole: target.cardConsole,
        unlink: target.unlink,
        // (kept across calls: one choice can write two keys, the entity and then its off-to-on range)
        writeKey: (key, v) => {
            if (v === undefined) delete next[key];
            else next[key] = v;
            target.write({ map_range: { ...next } });
        },
        writeAll: (all) => {
            for (const k of Object.keys(next)) delete next[k];
            Object.assign(next, all);
            target.write({ map_range: { ...next } });
        },
        redraw: target.redraw,
        defaultSmooth: target.defaultSmooth,
        toTemplate: target.toTemplate ?? null,
    });
}

/**
 * Write a value over what is at a path (no merge), in one commit where the
 * editor can (the card editors); the studios take it as "remove, then set".
 * @param {any} editor @param {string} path @param {any} value
 */
export function setExact(editor, path, value) {
    if (typeof editor._setConfigExact === 'function') { editor._setConfigExact(path, value); return; }
    editor._removeConfigPath(path);
    if (value !== undefined) editor._setConfigValue(path, value);
}

/**
 * What each setting held before it was linked in this editor (while it is open):
 * unlink puts that back. A setting that came linked (from YAML, or an earlier
 * visit) has nothing remembered, and unlink takes it out.
 * @type {WeakMap<any, Map<string, any>>}
 */
const plainValues = new WeakMap();

/** Range or By state, per panel id, while the editor is open (a panel with no state keys yet) @type {Map<string, string>} */
const followWays = new Map();
/**
 * The keys a switch of way took out, by panel id and way, so switching back puts them back
 * while the page is open (a click on Range and back to By state keeps the states).
 * @type {Map<string, Record<string, Record<string, any>>>}
 */
const followWayKept = new Map();
/** Entity or Console key, per panel id, while the editor is open (a panel that names neither yet) @type {Map<string, string>} */
const followSources = new Map();
/** The keys a switch of source took out, by panel id and source, so switching back puts them back @type {Map<string, Record<string, Record<string, any>>>} */
const followSourceKept = new Map();
const SOURCE_KEYS = { entity: ['entity', 'entity_id', 'attribute'], key: ['key', 'console'] };

/**
 * What a followed value reads: the config's own word (`key`, or an entity), else
 * what was last chosen in this panel.
 * @param {string} id @param {Record<string, any>} spec - the keys inside `map_range` or `when`
 * @returns {'entity' | 'key'}
 */
function sourceOf(id, spec) {
    if (followsKey(spec)) return 'key';
    if (spec.entity || spec.entity_id) return 'entity';
    return followSources.get(id) === 'key' ? 'key' : 'entity';
}

/**
 * Entity or Console key chosen: the other source's keys go (kept here for the way back).
 * @param {string} id @param {Record<string, any>} spec @param {string} to
 * @param {(next: Record<string, any>) => void} write - the whole new spec @param {(() => void) | undefined} redraw
 */
function pickSource(id, spec, to, write, redraw) {
    const from = to === 'key' ? 'entity' : 'key';
    followSources.set(id, to);
    const kept = followSourceKept.get(id) ?? {};
    const dropped = Object.fromEntries(Object.entries(spec).filter(([k]) => SOURCE_KEYS[from].includes(k)));
    if (Object.keys(dropped).length) kept[from] = dropped;
    followSourceKept.set(id, kept);
    const next = { ...Object.fromEntries(Object.entries(spec).filter(([k]) => !SOURCE_KEYS[from].includes(k))), ...(kept[to] ?? {}) };
    if (JSON.stringify(next) === JSON.stringify(spec)) redraw?.();
    else write(next);
}

/**
 * The fields of a console key source: the key, and the console when it is not the card's.
 * @param {string} id @param {Record<string, any>} spec @param {string | undefined} cardConsole
 * @param {string} hint - the Key field's @param {(next: Record<string, any>) => void} write - the whole new spec
 */
export function renderKeyFields(id, spec, cardConsole, hint, write) {
    /** @param {string} name @param {string} v */
    const put = (name, v) => {
        const next = { ...spec };
        if (v) next[name] = v; else delete next[name];
        if (JSON.stringify(next) !== JSON.stringify(spec)) write(next);
    };
    return html`
        ${typedField(`${id}~key`, 'Console key', hint, spec.key, (v) => { const key = cleanConsoleKey(v); put('key', key); return key; }, 'text')}
        ${typedField(`${id}~console`, 'Console', cardConsole ? `Empty: the card's console (${cardConsole}).` : 'The console the key belongs to.', spec.console, (v) => { const name = cleanConsoleId(v); put('console', name); return name; }, 'text')}
        ${cardConsole || spec.console ? nothing : html`<lcards-message data-follow-key=${`${id}~console-note`} type="warning"
            .message=${'This card has no console yet. Name one here, or set Console on the card.'}></lcards-message>`}`;
}

/** @param {any} editor @param {string} path */
export function rememberPlain(editor, path) {
    // (what the config holds, not the default an editor shows for an unset setting: the Chart Studio's getter gives that)
    const value = typeof editor._getRawConfigValue === 'function' ? editor._getRawConfigValue(path) : editor._getConfigValue?.(path);
    if (isMapRangeValue(value) || isWhenValue(value)) return;
    if (!plainValues.has(editor)) plainValues.set(editor, new Map());
    /** @type {Map<string, any>} */ (plainValues.get(editor)).set(path, value);
}

/**
 * Back to a plain value: the one the setting had before it was linked here, else unset.
 * @param {any} editor @param {string} path
 */
export function backToPlain(editor, path) {
    const kept = plainValues.get(editor);
    const previous = kept?.get(path);
    kept?.delete(path);
    setExact(editor, path, previous);
}

/**
 * A card editor field with the "Follow an entity" button beside it.
 * @param {any} editor @param {string} path @param {any} schema @param {any} current @param {any} field - the field's template
 */
export function renderFollowButton(editor, path, schema, current, field) {
    return renderFollowButtonWith(path, field, () => {
        rememberPlain(editor, path);
        // written over the value, not merged into it: an object value (a width per side) would keep its keys beside map_range
        setExact(editor, path, startMapRange(schema, current));
        // (the panel it opens also offers a template, where the setting takes one)
    }, takesTemplate(schema ?? editor._getSchemaForPath?.(path)) ? 'Follow an entity or a console key, or use a template' : 'Follow an entity or a console key');
}

/**
 * The panel of a card editor setting that follows an entity.
 * @param {any} editor @param {string} path @param {any} schema @param {{ map_range: Record<string, any> }} value
 * @param {string} label
 * @param {'number' | 'color'} [kind] - for a caller that knows it without a schema (a colour section)
 * @param {() => void} [unlink] - what "back to a plain value" does, when it is not "remove the setting"
 * @param {boolean} [bare] - the fields alone: the caller draws the row and its unlink button
 */
export function renderFollowPanel(editor, path, schema, value, label, kind, unlink, bare = false) {
    const is = kind ?? (followKind(schema) === 'color' ? 'color' : 'number');
    return renderFollowPanelWith(path, label, value, {
        kind: is, hass: editor.hass, cardEntity: editor.config?.entity, bare,
        // every card setting can follow a console key in place of an entity
        keys: true, cardConsole: editor.config?.console,
        // a card setting glides (map_range.smooth); a chart steps
        smooth: editor.cardType !== 'chart',
        onOff: true,
        unlink: unlink ?? (() => backToPlain(editor, path)),
        toTemplate: is !== 'color' && takesTemplate(schema ?? editor._getSchemaForPath?.(path)) ? () => toTemplate(editor, path, value) : null,
        writeKey: (key, v) => {
            // written over the key: a list is replaced whole (a merge of lists is not by index)
            setExact(editor, `${path}.map_range.${key}`, v);
        },
        // several keys at once (Range or By state, the state list): one write, as the card dialog hands configs back
        writeAll: (next) => setExact(editor, `${path}.map_range`, next),
        redraw: () => editor.requestUpdate?.(),
    });
}

/**
 * A hand-written field of a card editor setting (one not drawn by FormField):
 * its panel while the setting follows an entity, else the field with the link
 * button beside it. A setting that cannot follow gets the field as it is.
 * @param {any} editor - the card editor @param {string} path @param {string} label
 * @param {any} field - the field's template @param {any} [shown] - the value the field shows while the setting is unset
 */
export function renderFollowable(editor, path, label, field, shown) {
    const schema = editor?._getSchemaForPath?.(path);
    if (!canFollow(editor, schema)) return field;
    const value = editor._getConfigValue?.(path);
    if (isMapRangeValue(value)) return renderFollowPanel(editor, path, schema, value, label);
    if (followKind(schema) === 'number' && showsTemplate(editor, path, value)) return renderTemplatePanel(editor, path, value, label, 'number');
    return renderFollowButton(editor, path, schema, value ?? shown, field);
}

/** @type {WeakMap<any, { editor: any, off: () => void }>} */
const watched = new WeakMap();

/**
 * Re-render a sub-editor when its card editor's config changes. The follow
 * button and panel write through the card editor, which does not re-render a
 * child whose properties stayed the same. Call from `updated()` (the editor
 * may be set after connect) and `unwatchEditorConfig()` on disconnect.
 * @param {any} host - the sub-editor (has `editor`)
 * @param {() => void} [onChange] - runs before the re-render (reload a copy of the config)
 */
export function watchEditorConfig(host, onChange) {
    const editor = host.editor;
    const now = watched.get(host);
    if (now?.editor === editor) return;
    now?.off();
    watched.delete(host);
    if (typeof editor?.addEventListener !== 'function') return;
    const handler = () => { onChange?.(); host.requestUpdate(); };
    editor.addEventListener('config-changed', handler);
    // (a panel's own state changed with no config write: a half-typed template)
    editor.addEventListener(MODE_EVENT, handler);
    watched.set(host, { editor, off: () => { editor.removeEventListener('config-changed', handler); editor.removeEventListener(MODE_EVENT, handler); } });
}

/** @param {any} host */
export function unwatchEditorConfig(host) {
    watched.get(host)?.off();
    watched.delete(host);
}

/** Fired on the card editor when a panel changed its own state with no config write. */
const MODE_EVENT = 'lcards-follow-mode-changed';

/**
 * What the template panel of a setting holds while the editor is open: that the
 * panel is showing (the config may hold a plain value while the code box is
 * empty), the text in the box, and the other mode's last value, so flipping
 * between Entity and Template loses nothing.
 * @typedef {{ template: boolean, text?: string, linked?: any, last?: string }} ModeState
 * @type {WeakMap<any, Map<string, ModeState>>}
 */
const modes = new WeakMap();

/** @param {any} editor @param {string} path @param {boolean} [create] @returns {ModeState | undefined} */
function modeOf(editor, path, create = false) {
    if (!editor || typeof editor !== 'object') return undefined;
    let map = modes.get(editor);
    if (!map) { if (!create) return undefined; map = new Map(); modes.set(editor, map); }
    let state = map.get(path);
    if (!state && create) { state = { template: false }; map.set(path, state); }
    return state;
}

/** @param {any} editor */
function modeChanged(editor) {
    editor.requestUpdate?.();
    editor.dispatchEvent?.(new Event(MODE_EVENT));
}

/**
 * Whether a setting shows the template panel: its value is a template, or the
 * panel is open on an empty or half-typed code box (the config then holds the
 * plain value, or the last complete template).
 * @param {any} editor @param {string} path @param {any} value - the setting's value as configured
 * @returns {boolean}
 */
export function showsTemplate(editor, path, value) {
    if (isJsTemplate(value)) return true;
    const state = modeOf(editor, path);
    if (!state?.template) return false;
    // linked elsewhere (the YAML tab), or the template this panel wrote was replaced there: the config wins
    if (isMapRangeValue(value) || isWhenValue(value) || isJsTemplate(state.text)) { state.template = false; return false; }
    return true;
}

/** The value a setting had before it was linked in this editor (not forgotten: the panel stays open). */
function plainOf(/** @type {any} */ editor, /** @type {string} */ path) {
    return plainValues.get(editor)?.get(path);
}

/**
 * From the Entity panel to the Template panel: the template typed before, else
 * one that returns the value the setting had, so the card does not change.
 * @param {any} editor @param {string} path @param {any} linked - the `{ map_range }` or `{ when }` to come back to
 */
export function toTemplate(editor, path, linked) {
    const state = /** @type {ModeState} */ (modeOf(editor, path, true));
    state.linked = linked;
    const plain = plainOf(editor, path);
    const output = linked?.map_range?.output;
    const start = typeof plain === 'number' || typeof plain === 'boolean' ? plain
        : linked?.when ? true
            : Array.isArray(output) && typeof output[1] === 'number' ? output[1] : 0;
    state.text = state.last ?? `[[[ return ${start} ]]]`;
    state.template = true;
    setExact(editor, path, state.text);
}

/**
 * From the Template panel to the Entity panel, whatever the code box holds: the
 * link the setting had, else a new one. The template is kept for the way back.
 * @param {any} editor @param {string} path @param {any} schema @param {string} text - the code box's text
 * @param {string} [source] - entity or key: what the panel then follows
 */
function toEntity(editor, path, schema, text, source = 'entity') {
    const state = /** @type {ModeState} */ (modeOf(editor, path, true));
    // (a half-typed box: the last complete template is what the config still holds)
    const now = editor._getConfigValue?.(path);
    if (isJsTemplate(text)) state.last = text;
    else if (isJsTemplate(now)) state.last = now;
    state.template = false;
    state.text = undefined;
    const linked = state.linked ?? (schema ? startMapRange(schema, plainOf(editor, path)) : startFollow('number', plainOf(editor, path)));
    const word = linked.when ? 'when' : 'map_range';
    followSources.set(path, source);
    // (the link it had may read the other source)
    const drop = SOURCE_KEYS[source === 'key' ? 'entity' : 'key'];
    setExact(editor, path, { [word]: Object.fromEntries(Object.entries(linked[word] ?? {}).filter(([k]) => !drop.includes(k))) });
}

/**
 * The choice at the top of a panel: Entity, Console key (where the runtime reads
 * one) and Template (where the setting takes one), as the joined pill bar the
 * colour picker has for Picker / Text and Builder. Nothing to choose: no bar.
 * (The style travels with it: the panel is drawn in many editors' shadow roots,
 * and ::part() only reaches ha-button's base from the root the button is in.)
 * @param {string} id @param {'entity' | 'key' | 'template'} mode @param {(to: string) => void} pick
 * @param {{ keys?: boolean, template?: boolean }} offers
 */
export function renderModeChoice(id, mode, pick, offers) {
    /** @type {Array<[string, string, string]>} */
    const options = [['entity', 'Entity', 'Follow an entity with a few fields']];
    if (offers.keys) options.push(['key', 'Console key', 'Follow a key of a console: a value the dashboard\'s own controls write']);
    if (offers.template) options.push(['template', 'Template', 'Write a JavaScript template']);
    return options.length > 1 ? renderPills(id, 'data-follow-mode', mode, options, pick) : nothing;
}

/**
 * A joined pill bar (the colour picker's kind): one option chosen.
 * @param {string} id @param {string} attr - the data attribute the bar carries (`data-follow-mode`, `data-follow-way`)
 * @param {string} current @param {Array<[string, string, string]>} options - value, label, title
 * @param {(value: string) => void} pick
 */
export function renderPills(id, attr, current, options, pick) {
    const pill = (/** @type {string} */ value, /** @type {string} */ label, /** @type {string} */ title) => html`
        <ha-button iconTag="ha-svg-icon" variant="brand" size="s" role="radio" aria-checked=${current === value ? 'true' : 'false'} title=${title} data-value=${value}
            .appearance=${current === value ? 'accent' : 'filled'}
            @click=${(/** @type {Event} */ e) => { e.stopPropagation(); if (current !== value) pick(value); }}>${label}</ha-button>`;
    return html`
        <div class="follow-mode" data-follow-mode=${attr === 'data-follow-mode' ? id : nothing} data-follow-way=${attr === 'data-follow-way' ? id : nothing} data-mode=${current} role="radiogroup" style="display: flex; align-items: center; justify-content: flex-end;">
            <style>
                .follow-mode wa-button-group ha-button::part(base) { min-height: 28px; height: 28px; padding-block: 0; font-size: var(--ha-font-size-s); }
                .follow-mode wa-button-group ha-button:first-child::part(base) {
                    border-start-start-radius: var(--ha-border-radius-pill); border-end-start-radius: var(--ha-border-radius-pill);
                    border-start-end-radius: 0; border-end-end-radius: 0; border-inline-end: none;
                }
                .follow-mode wa-button-group ha-button:not(:first-child):not(:last-child)::part(base) { border-radius: 0; border-inline-end: none; }
                .follow-mode wa-button-group ha-button:last-child::part(base) {
                    border-start-start-radius: 0; border-end-start-radius: 0;
                    border-start-end-radius: var(--ha-border-radius-pill); border-end-end-radius: var(--ha-border-radius-pill);
                }
            </style>
            <wa-button-group childSelector="ha-button">
                ${options.map(([value, label, title]) => pill(value, label, title))}
            </wa-button-group>
        </div>`;
}

/**
 * The panel of a number or on/off setting written as a JavaScript template: the
 * code, the choice back to the Entity panel, and a button back to a plain value.
 * The box may be empty or half typed: the config then holds the plain value
 * (empty) or the last complete template (half typed), and the panel stays.
 * @param {any} editor @param {string} path @param {any} value - the setting's value as configured
 * @param {string} label @param {'number' | 'boolean'} [kind]
 */
export function renderTemplatePanel(editor, path, value, label, kind = 'number') {
    const back = kind === 'boolean' ? 'Back to a switch' : 'Back to a number';
    const what = kind === 'boolean' ? 'true or false' : 'the number';
    const held = modeOf(editor, path);
    // what was typed, while it is not a complete template; else what the config holds
    const text = held?.template && typeof held.text === 'string' && !isJsTemplate(held.text) ? held.text : (isJsTemplate(value) ? value : '');
    const partial = text.trim() !== '' && !isJsTemplate(text);
    const schema = editor._getSchemaForPath?.(path);
    const entity = canFollow(editor, schema);
    return html`
        <lcards-form-section style=${PANEL_ROW} data-follow=${path} data-follow-template header=${`${label}: a template`} icon="mdi:code-braces" nested outlined ?expanded=${true}
            description=${`A JavaScript template that returns ${what}. It runs again when the card's entity changes.`}>
            <ha-icon-button slot="header-icons" data-follow-unlink=${path} .label=${back} title=${back}
                @click=${(/** @type {Event} */ e) => {
                    e.stopPropagation();
                    const state = modeOf(editor, path);
                    if (state) { state.template = false; state.text = undefined; }
                    backToPlain(editor, path);
                    modeChanged(editor);
                }}>
                <ha-icon icon="mdi:link-variant-off"></ha-icon>
            </ha-icon-button>
            <div style=${PANEL_STACK}>
                ${entity ? renderModeChoice(path, 'template', (to) => toEntity(editor, path, schema, text, to), { keys: true, template: true }) : nothing}
                <ha-code-editor data-follow-key=${`${path}~template`} mode="yaml" .hass=${editor.hass} .value=${text}
                    @value-changed=${(/** @type {CustomEvent} */ e) => {
                        e.stopPropagation();
                        const typed = typeof e.detail?.value === 'string' ? e.detail.value : '';
                        const now = editor._getConfigValue?.(path);
                        const state = /** @type {ModeState} */ (modeOf(editor, path, true));
                        state.template = true;
                        state.text = typed;
                        if (isJsTemplate(typed)) {
                            // a template over a template is the editor's ordinary write; over a plain value it replaces it whole
                            if (isJsTemplate(now)) editor._setConfigValue(path, typed);
                            else setExact(editor, path, typed);
                        } else if (typed.trim() === '' && isJsTemplate(now)) {
                            // emptied: no template, so the setting has its plain value again (the panel stays for a new one)
                            setExact(editor, path, plainOf(editor, path));
                        }
                        modeChanged(editor);
                    }}></ha-code-editor>
                ${partial ? html`<lcards-message data-follow-key=${`${path}~template-note`} type="info"
                    .message=${'Not a complete template yet: it starts with [[[ and ends with ]]]. Until it is, the card keeps what it had.'}></lcards-message>` : nothing}
            </div>
        </lcards-form-section>`;
}

const COMPARISONS = [
    { value: 'state', label: 'is' },
    { value: 'not_state', label: 'is not' },
    { value: 'above', label: 'is above' },
    { value: 'at_least', label: 'is at least' },
    { value: 'below', label: 'is below' },
    { value: 'at_most', label: 'is at most' },
    { value: 'between', label: 'is between' },
];

/**
 * The comparison a `when` makes, as the panel offers it (two bounds: between).
 * @param {Record<string, any>} when
 * @returns {string}
 */
export function comparisonOf(when) {
    const low = when.above !== undefined ? 'above' : when.at_least !== undefined ? 'at_least' : null;
    const high = when.below !== undefined ? 'below' : when.at_most !== undefined ? 'at_most' : null;
    if (low && high) return 'between';
    return when.state !== undefined ? 'state' : when.not_state !== undefined ? 'not_state' : low ?? high ?? 'state';
}

/**
 * The panel of an on/off setting that follows an entity (`{ when }`): the
 * entity, what to compare and with what. Keys it does not show stay.
 * @param {any} editor @param {string} path @param {{ when: Record<string, any> }} value @param {string} label
 */
export function renderWhenPanel(editor, path, value, label) {
    // a list of conditions (on while every one holds): named here, edited as YAML
    if (Array.isArray(value.when)) {
        return html`
        <lcards-form-section style=${PANEL_ROW} data-follow=${path} data-follow-when data-follow-list header=${`${label}: follows ${value.when.length} conditions`} icon="mdi:link-variant" nested outlined
            description="On while every condition in the list holds. Edit the list in YAML.">
            <ha-icon-button slot="header-icons" data-follow-unlink=${path} .label=${'Back to a switch'} title="Back to a switch"
                @click=${(/** @type {Event} */ e) => { e.stopPropagation(); backToPlain(editor, path); }}>
                <ha-icon icon="mdi:link-variant-off"></ha-icon>
            </ha-icon-button>
        </lcards-form-section>`;
    }
    const when = value.when ?? {};
    const comparison = comparisonOf(when);
    /** @param {Record<string, any>} next - the whole new condition */
    const write = (next) => {
        setExact(editor, `${path}.when`, next);
    };
    const put = (/** @type {string} */ key, /** @type {any} */ v) => {
        const next = { ...when };
        if (v === undefined || v === null || v === '') delete next[key];
        else next[key] = v;
        // a condition needs one comparison: an emptied one goes back to "is on"
        write(['state', 'not_state', 'above', 'at_least', 'below', 'at_most'].some((k) => next[k] !== undefined) ? next : { ...next, state: 'on' });
    };
    const selector = (/** @type {string} */ key, /** @type {any} */ sel, /** @type {any} */ v, /** @type {string} */ fieldLabel, /** @type {string} */ fieldHelper, /** @type {(v: any) => void} */ change) => html`
        <ha-selector data-follow-key=${`${path}~${key}`} .hass=${editor.hass} .selector=${sel} .value=${v} .label=${fieldLabel} .helper=${fieldHelper} .required=${key === 'comparison'}
            @value-changed=${(/** @type {CustomEvent} */ e) => { e.stopPropagation(); change(e.detail?.value); }}></ha-selector>`;
    const keyed = sourceOf(path, when) === 'key';
    const entityId = keyed ? '' : (when.entity || editor.config?.entity || '');
    const num = (/** @type {any} */ v) => (v === '' || v === null || v === undefined || !Number.isFinite(Number(v)) ? undefined : Number(v));
    const number = (/** @type {string} */ key, /** @type {string} */ l) => typedField(`${path}~${key}`, l, '', when[key], (v) => put(key, num(v)));
    /** @param {string} to - the comparison chosen */
    const compare = (to) => {
        if (!to || to === comparison) return;
        const { state: _s, not_state: _n, above, at_least, below, at_most, ...rest } = when;
        const lowWas = above ?? at_least;
        const highWas = below ?? at_most;
        const text = when.state ?? when.not_state ?? 'on';
        if (to === 'state' || to === 'not_state') write({ ...rest, [to]: text });
        else if (to === 'between') write({ ...rest, above: lowWas ?? 0, below: highWas ?? 100 });
        else write({ ...rest, [to]: (to === 'above' || to === 'at_least' ? lowWas ?? highWas : highWas ?? lowWas) ?? 50 });
    };
    const textKey = comparison === 'not_state' ? 'not_state' : 'state';
    const lowKey = when.at_least !== undefined ? 'at_least' : 'above';
    const highKey = when.at_most !== undefined ? 'at_most' : 'below';
    const row = PANEL_PAIR;
    return html`
        <lcards-form-section style=${PANEL_ROW} data-follow=${path} data-follow-when header=${`${label}: follows ${keyed ? 'a console key' : 'an entity'}`} icon="mdi:link-variant" nested outlined ?expanded=${true}
            description=${`On while the ${keyed ? 'key' : 'entity'} meets the condition, off otherwise.`}>
            <ha-icon-button slot="header-icons" data-follow-unlink=${path} .label=${'Back to a switch'} title="Back to a switch"
                @click=${(/** @type {Event} */ e) => { e.stopPropagation(); backToPlain(editor, path); }}>
                <ha-icon icon="mdi:link-variant-off"></ha-icon>
            </ha-icon-button>
            <div style=${PANEL_STACK}>
                ${renderModeChoice(path, keyed ? 'key' : 'entity', (to) => {
                    if (to === 'template') { toTemplate(editor, path, value); return; }
                    pickSource(path, when, to, write, () => editor.requestUpdate?.());
                }, { keys: true, template: takesTemplate(editor._getSchemaForPath?.(path)) })}
                ${keyed ? renderKeyFields(path, when, editor.config?.console, 'The key to compare, like layer.clouds.on.', write) : html`
                ${selector('entity', { entity: {} }, when.entity || undefined, 'Entity', 'Empty: the card\'s own entity.', (v) => {
                    const next = { ...when };
                    if (v) next.entity = v; else delete next.entity;
                    delete next.attribute;
                    write(next);
                })}
                ${entityId ? selector('attribute', attributeSelector(editor.hass, entityId), when.attribute, 'Attribute',
                    'Compare this attribute instead of the state.', (v) => put('attribute', v || undefined)) : nothing}`}
                ${selector('comparison', { select: { mode: 'dropdown', options: COMPARISONS } }, comparison, 'On while it', '', compare)}
                ${comparison === 'state' || comparison === 'not_state'
                    ? (entityId && !when.attribute
                        ? selector(textKey, { state: { entity_id: entityId } }, when[textKey] === undefined ? '' : String(when[textKey]), 'State', '', (v) => put(textKey, v))
                        // (a key that is on or off: true and false, as the docs write them)
                        : typedField(`${path}~${textKey}`, keyed ? 'Value' : 'State', keyed ? 'true or false for an on/off key, else the text the key holds.' : '', when[textKey],
                            (v) => put(textKey, keyed && v.trim() === 'true' ? true : keyed && v.trim() === 'false' ? false : v), 'text'))
                    : comparison === 'between'
                        ? html`<div style=${row}>${number(lowKey, 'Above')}${number(highKey, 'Below')}</div>`
                        : number(comparison, 'Number')}
                ${keyed ? selector('default', { boolean: {} }, when.default === true, 'On while the key has no value',
                    'Off: the setting is off until something writes the key.', (v) => put('default', v ? true : undefined)) : nothing}
            </div>
        </lcards-form-section>`;
}
