/**
 * The Entrance settings section (layout.entrance; src/views/layout-entrance.js), one
 * renderer for the grid edit overlay (a layout view in edit mode) and the Layout
 * Studio's Layout tab (a layout card).
 */
import { html, css, nothing } from 'lit';
import { getAreaNames } from './layout-grid-utils.js';
import './lcards-entrance-area-order.js';

/** The section's layout: one column, evenly spaced (in each host's styles). */
export const entranceSettingsStyles = css`
    .entrance-fields {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-3);
    }
    .entrance-fields ha-switch { padding: var(--ha-space-1) 0; }
    .entrance-fields .entrance-play {
        display: flex;
        justify-content: flex-end;
        padding-top: var(--ha-space-1);
    }
`;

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
                <ha-selector
                    .hass=${hass}
                    .label=${'Effect'}
                    .selector=${select([['fade', 'Fade (default)'], ['slide', 'Slide up'], ['scale', 'Grow'], ['flicker', 'Flicker'], ['power-fluctuation', 'Power surge'], ['glitch', 'Glitch'], ['crt', 'CRT power on']])}
                    .value=${e.preset ?? 'fade'}
                    @value-changed=${(/** @type {any} */ ev) => set({ preset: ev.detail.value === 'fade' ? undefined : ev.detail.value })}
                ></ha-selector>
                <ha-selector
                    .hass=${hass}
                    .label=${'Order'}
                    .helper=${'Areas with their own order (area settings) come first'}
                    .selector=${select([['reading', 'Reading order (default)'], ['columns', 'Columns'], ['outward', 'Outward from the centre'], ['random', 'Random']])}
                    .value=${e.order ?? 'reading'}
                    @value-changed=${(/** @type {any} */ ev) => set({ order: ev.detail.value === 'reading' ? undefined : ev.detail.value })}
                ></ha-selector>
                ${e.order === 'outward' ? html`
                    <ha-selector
                        .hass=${hass}
                        .label=${'From area'}
                        .selector=${select([['', '(The centre)'], ...getAreaNames(areas).map((n) => /** @type {[string, string]} */ ([n, n]))])}
                        .value=${e.from ?? ''}
                        @value-changed=${(/** @type {any} */ ev) => set({ from: ev.detail.value || undefined })}
                    ></ha-selector>` : nothing}
                <ha-selector
                    .hass=${hass}
                    .label=${'Step'}
                    .helper=${'Time between one cell and the next'}
                    .selector=${{ number: { mode: 'box', min: 0, max: 2000, step: 10, unit_of_measurement: 'ms' } }}
                    .value=${e.step ?? 60}
                    @value-changed=${(/** @type {any} */ ev) => set({ step: ev.detail.value === 60 || ev.detail.value == null ? undefined : ev.detail.value })}
                ></ha-selector>
                <ha-selector
                    .hass=${hass}
                    .label=${'When'}
                    .selector=${select([['always', 'Every time it is shown (default)'], ['first', 'Once per page load']])}
                    .value=${e.when ?? 'always'}
                    @value-changed=${(/** @type {any} */ ev) => set({ when: ev.detail.value === 'always' ? undefined : ev.detail.value })}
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
