/**
 * The Entrance settings section (layout.entrance; src/views/layout-entrance.js), one
 * renderer for the grid edit overlay (a layout view in edit mode) and the Layout
 * Studio's Layout tab (a layout card).
 */
import { html, css, nothing } from 'lit';
import { getAreaNames } from './layout-grid-utils.js';
import { ENTRANCE_PRESETS } from './layout-entrance.js';
import { NAMED_EASE_OPTIONS } from '../cards/schemas/schema-options.js';
import { ANIMATION_PRESET_PARAMS_SCHEMAS } from '../cards/schemas/animation-preset-params-schemas.js';
import './lcards-entrance-area-order.js';

/** The section's layout: one column, evenly spaced (in each host's styles). */
export const entranceSettingsStyles = css`
    .entrance-fields {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-3);
    }
    .entrance-fields ha-switch { padding: var(--ha-space-1) 0; }
    /* the effect with a Play button beside it, to watch a change without scrolling */
    .entrance-effect {
        display: flex;
        align-items: center;
        gap: var(--ha-space-1);
    }
    .entrance-effect ha-selector { flex: 1; min-width: 0; }
    .entrance-effect ha-icon-button { flex: none; color: var(--primary-color); }
    .entrance-fields .entrance-play {
        display: flex;
        justify-content: flex-end;
        padding-top: var(--ha-space-1);
    }
`;

/** @param {number} min @param {number} max @param {number} step @param {string} [unit] */
const num = (min, max, step, unit) => ({ number: { mode: 'box', min, max, step, ...(unit ? { unit_of_measurement: unit } : {}) } });
const DURATION = { key: 'duration', label: 'Duration', selector: num(0, 5000, 10, 'ms'), helper: 'How long each cell takes to come on' };
const EASE = { key: 'ease', label: 'Easing', selector: { select: { mode: 'dropdown', options: NAMED_EASE_OPTIONS } } };
const SEED = { key: 'seed', label: 'Pattern', selector: num(0, 99999, 1), helper: 'Any number repeats the same pattern every time; empty for a new one each time' };

/**
 * The options the Effect options section offers for each entrance effect: the
 * preset's own params (animation-preset-params-schemas.js) that make sense for a
 * one-off entrance; loops, repeats and anything that would end the cell hidden
 * are left out. Unset fields show the entrance default (ENTRANCE_PRESETS).
 * @type {Record<string, Array<{ key: string, label: string, selector: any, helper?: string }>>}
 */
export const ENTRANCE_OPTION_FIELDS = {
    fade: [DURATION, EASE],
    slide: [
        DURATION, EASE,
        { key: 'from', label: 'From', selector: { select: { mode: 'dropdown', options: [
            { value: 'bottom', label: 'Below' }, { value: 'top', label: 'Above' },
            { value: 'left', label: 'The left' }, { value: 'right', label: 'The right' }] } } },
        { key: 'distance', label: 'Distance', selector: num(0, 1000, 1, 'px'), helper: 'How far it slides in from' },
    ],
    scale: [
        DURATION, EASE,
        { key: 'from', label: 'Start size', selector: num(0, 1, 0.01), helper: '1 is full size: 0.9 grows from 90%' },
    ],
    flicker: [
        DURATION,
        { key: 'min_opacity', label: 'Dimmest', selector: num(0, 1, 0.05), helper: 'The dimmest flash, 0 to 1' },
        SEED,
    ],
    'power-fluctuation': [
        DURATION,
        { key: 'steps', label: 'Surges', selector: num(2, 100, 1), helper: 'How many uneven stretches it powers up in' },
        { key: 'randomness', label: 'Unevenness', selector: num(0, 4, 0.1), helper: '0 is a steady rise; higher is more uneven' },
        SEED,
    ],
    glitch: [
        DURATION,
        { key: 'intensity', label: 'Intensity', selector: num(0, 100, 1, 'px'), helper: 'How far it jumps about' },
        { key: 'frequency', label: 'Jumps', selector: num(1, 50, 1), helper: 'How many jumps while it comes on' },
        SEED,
    ],
    crt: [
        DURATION,
        { key: 'line_width', label: 'Dot size', selector: num(0.001, 1, 0.005), helper: 'The first dot, as a share of the width' },
        { key: 'glare', label: 'Glare', selector: num(1, 10, 0.5), helper: 'How bright the line flares (1 is none)' },
    ],
};

/**
 * The Effect options section: the chosen effect's own options, collapsed. Values
 * equal to the entrance default are not saved; Reset removes them all.
 * @param {any} hass
 * @param {any} e - layout.entrance
 * @param {(patch: Record<string, any>) => void} set
 */
function renderEffectOptions(hass, e, set) {
    const preset = ENTRANCE_PRESETS[e.preset] ? e.preset : 'fade';
    const fields = ENTRANCE_OPTION_FIELDS[preset] ?? [];
    if (!fields.length) return nothing;
    const params = e.params && typeof e.params === 'object' ? e.params : {};
    // the entrance's own defaults over the preset's
    const presetProps = /** @type {any} */ (ANIMATION_PRESET_PARAMS_SCHEMAS)[ENTRANCE_PRESETS[preset].preset]?.properties ?? {};
    /** @type {Record<string, any>} */
    const defaults = { ...Object.fromEntries(Object.entries(presetProps).map(([k, p]) => [k, /** @type {any} */ (p)?.default])), ...ENTRANCE_PRESETS[preset].params };
    const setParam = (/** @type {string} */ key, /** @type {any} */ value) => {
        const next = { ...params };
        if (value === '' || value == null || value === defaults[key]) delete next[key];
        else next[key] = value;
        set({ params: Object.keys(next).length ? next : undefined });
    };
    const custom = fields.some((f) => params[f.key] !== undefined);
    return html`
        <lcards-form-section header="Effect options" icon="mdi:tune-variant" ?expanded=${false} ?outlined=${true} ?nested=${true}
            description="Timing and the effect's own settings">
            <div class="entrance-fields">
                ${fields.map((f) => html`
                    <ha-selector
                    .required=${false}
                        .hass=${hass}
                        .label=${f.label}
                        .helper=${f.helper ?? ''}
                        .selector=${f.selector}
                        .value=${params[f.key] ?? defaults[f.key] ?? ''}
                        @value-changed=${(/** @type {any} */ ev) => setParam(f.key, ev.detail.value)}
                    ></ha-selector>`)}
                ${custom ? html`
                    <div class="entrance-play">
                        <ha-button appearance="plain" size="s" @click=${() => set({ params: undefined })}>
                            <ha-icon slot="start" icon="mdi:restore"></ha-icon>
                            Reset to the defaults
                        </ha-button>
                    </div>` : nothing}
            </div>
        </lcards-form-section>`;
}

/** @param {Array<[string, string]>} options */
const select = (options) => ({ select: { mode: 'dropdown', options: options.map(([value, label]) => ({ value, label })) } });

/**
 * @param {{
 *   layout: any, hass: any, areas: string[][],
 *   cards?: any[],                                   // the layout's card configs (cards outside an area are listed too)
 *   rects?: Map<string, any> | null,                 // where each area and card sits on the grid, measured by the editor
 *   onChange: (entrance: any) => void,
 *   onOrderChange: (next: { areaSettings: any, cards: any[] }) => void,
 *   onAreaHighlight?: (key: string|null, pulse: boolean) => void,
 *   onPlay: () => void, headerLevel?: string,
 * }} opts
 * @returns {import('lit').TemplateResult}
 */
export function renderEntranceSettings({ layout, hass, areas, cards = [], rects = null, onChange, onOrderChange, onAreaHighlight, onPlay, headerLevel }) {
    const e = layout?.entrance ?? null;
    const on = !!e && e.enabled !== false;
    const set = (/** @type {Record<string, any>} */ patch) => {
        const next = { ...(e ?? {}), ...patch };
        for (const k of Object.keys(next)) if (next[k] === undefined) delete next[k];
        onChange(next);
    };
    return html`
        <lcards-form-section header="Entrance" icon="mdi:television-play" ?expanded=${on} ?outlined=${true}
            headerLevel=${headerLevel ?? nothing}
            description="The cells come on one after another when the layout is shown">
            <div class="entrance-fields">
            <ha-switch
                .checked=${on}
                @change=${(/** @type {any} */ ev) => (ev.target.checked ? set({ enabled: undefined }) : (e ? set({ enabled: false }) : null))}
            >Play an entrance</ha-switch>
            ${on ? html`
                <div class="entrance-effect">
                <ha-selector
                    .required=${false}
                    .hass=${hass}
                    .label=${'Effect'}
                    .selector=${select([['fade', 'Fade (default)'], ['slide', 'Slide'], ['scale', 'Grow'], ['flicker', 'Flicker'], ['power-fluctuation', 'Power surge'], ['glitch', 'Glitch'], ['crt', 'CRT power on']])}
                    .value=${e.preset ?? 'fade'}
                    @value-changed=${(/** @type {any} */ ev) => {
                        const preset = !ev.detail.value || ev.detail.value === 'fade' ? undefined : ev.detail.value;   // cleared: the default
                        // another effect's options mean something else (slide's from is a side, grow's a size)
                        if (preset !== e.preset) set({ preset, params: undefined });
                    }}
                ></ha-selector>
                <ha-icon-button class="entrance-play-quick" .label=${'Play the entrance'} title="Play the entrance" @click=${onPlay}>
                    <ha-icon icon="mdi:play"></ha-icon>
                </ha-icon-button>
                </div>
                ${renderEffectOptions(hass, e, set)}
                <ha-selector
                    .required=${false}
                    .hass=${hass}
                    .label=${'Order'}
                    .helper=${'Areas and cards with their own order come first'}
                    .selector=${select([['reading', 'Reading order (default)'], ['columns', 'Columns'], ['outward', 'Outward from the centre'], ['random', 'Random']])}
                    .value=${e.order ?? 'reading'}
                    @value-changed=${(/** @type {any} */ ev) => set({ order: !ev.detail.value || ev.detail.value === 'reading' ? undefined : ev.detail.value })}
                ></ha-selector>
                ${e.order === 'outward' ? html`
                    <ha-selector
                    .required=${false}
                        .hass=${hass}
                        .label=${'From area'}
                        .selector=${select([['', '(The centre)'], ...getAreaNames(areas).map((n) => /** @type {[string, string]} */ ([n, n]))])}
                        .value=${e.from ?? ''}
                        @value-changed=${(/** @type {any} */ ev) => set({ from: ev.detail.value || undefined })}
                    ></ha-selector>` : nothing}
                <ha-selector
                    .required=${false}
                    .hass=${hass}
                    .label=${'Step'}
                    .helper=${'Time between one cell and the next'}
                    .selector=${{ number: { mode: 'box', min: 0, max: 2000, step: 10, unit_of_measurement: 'ms' } }}
                    .value=${e.step ?? 60}
                    @value-changed=${(/** @type {any} */ ev) => set({ step: ev.detail.value === 60 || ev.detail.value == null || ev.detail.value === '' ? undefined : ev.detail.value })}
                ></ha-selector>
                <ha-selector
                    .required=${false}
                    .hass=${hass}
                    .label=${'When'}
                    .selector=${select([['always', 'Every time it is shown (default)'], ['first', 'Once per page load']])}
                    .value=${e.when ?? 'always'}
                    @value-changed=${(/** @type {any} */ ev) => set({ when: !ev.detail.value || ev.detail.value === 'always' ? undefined : ev.detail.value })}
                ></ha-selector>
                ${getAreaNames(areas).length || cards.some((c) => !c?.view_layout?.['grid-area']) ? html`
                    <lcards-entrance-area-order
                        .cards=${cards}
                        .rects=${rects}
                        .grid=${areas}
                        .areaSettings=${layout?.areas}
                        .entrance=${e}
                        @entrance-order-changed=${(/** @type {any} */ ev) => onOrderChange(ev.detail)}
                        @area-highlight=${(/** @type {any} */ ev) => onAreaHighlight?.(ev.detail.key, !!ev.detail.pulse)}
                    ></lcards-entrance-area-order>` : nothing}
                <div class="entrance-play">
                    <ha-button appearance="plain" @click=${onPlay}>
                        <ha-icon slot="start" icon="mdi:play"></ha-icon>
                        Play
                    </ha-button>
                </div>
            ` : nothing}
            </div>
        </lcards-form-section>
    `;
}
