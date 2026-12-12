/**
 * The entrance's area order list: every area of the grid in the order it comes
 * on, dragged (or moved with the arrows) into a new order, and switched off with
 * "No entrance". It writes `layout.areas.<area>.entrance.order` / `.skip`, the
 * same keys as each area's own settings.
 *
 * Used inside the shared Entrance section (layout-entrance-settings.js), so it
 * loads with the grid edit overlay and the Layout Studio, never the main chunk.
 *
 * @fires areas-changed - detail: { areas } (the new `layout.areas`, or undefined)
 * @fires area-highlight - detail: { name, pulse }: the pointer is over a row (name),
 *   left it (null), or the area's name was clicked (pulse: true), so the editor can
 *   show which area it is on the grid
 */
import { LitElement, html, css, nothing } from 'lit';
import { areaEntranceList, withAreaOrder, withAreaEntrance } from './layout-entrance-areas.js';

export class LCARdSEntranceAreaOrder extends LitElement {
    static properties = {
        grid: { attribute: false },          // string[][]: the parsed grid-template-areas
        areaSettings: { attribute: false },  // layout.areas
        entrance: { attribute: false },      // layout.entrance (its order and from)
        _dragFrom: { state: true },
        _dragOver: { state: true },
    };

    constructor() {
        super();
        /** @type {string[][]} */
        this.grid = [];
        /** @type {Record<string, any>|undefined} */
        this.areaSettings = undefined;
        /** @type {any} */
        this.entrance = null;
        /** @type {number|null} */
        this._dragFrom = null;
        /** @type {number|null} */
        this._dragOver = null;
    }

    static styles = css`
        :host { display: block; }
        .title {
            display: flex;
            align-items: center;
            gap: var(--ha-space-2);
            margin: var(--ha-space-2) 0 var(--ha-space-1);
            font-weight: var(--ha-font-weight-medium);
        }
        .title ha-icon { --mdc-icon-size: 18px; color: var(--secondary-text-color); }
        .rows {
            border: var(--ha-border-width-sm) solid var(--divider-color);
            border-radius: var(--ha-border-radius-md);
        }
        .row {
            display: flex;
            align-items: center;
            gap: var(--ha-space-1);
            padding: 2px var(--ha-space-1) 2px 0;
        }
        .row + .row { border-top: var(--ha-border-width-sm) solid var(--divider-color); }
        .row.dragging { opacity: 0.5; }
        .row.drag-over {
            outline: var(--ha-border-width-md) dashed var(--primary-color);
            outline-offset: -2px;
        }
        .row.skipped .name { color: var(--secondary-text-color); text-decoration: line-through; }
        .pos {
            min-width: 1.4em;
            text-align: end;
            color: var(--secondary-text-color);
            font-variant-numeric: tabular-nums;
        }
        .name {
            flex: 1;
            min-width: 0;
            overflow-wrap: anywhere;
            line-height: 1.25;
            cursor: pointer;
            border-radius: var(--ha-border-radius-sm);
        }
        .name:hover { color: var(--primary-color); }
        .name:focus-visible { outline: var(--ha-border-width-md) solid var(--primary-color); outline-offset: 2px; }
        .drag-handle {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            flex: none;
            width: 24px;
            align-self: stretch;
            cursor: grab;
            color: var(--secondary-text-color);
        }
        .drag-handle:active { cursor: grabbing; }
        .drag-handle.off { visibility: hidden; }
        ha-icon-button { flex: none; --ha-icon-button-size: 28px; --mdc-icon-size: 18px; color: var(--secondary-text-color); }
        .footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: var(--ha-space-1) var(--ha-space-2);
            margin-top: var(--ha-space-1);
        }
        .hint { color: var(--secondary-text-color); font-size: var(--ha-font-size-s); }
        .footer ha-button { flex: none; white-space: nowrap; margin-inline-start: auto; }
    `;

    /** @param {string|null} name @param {boolean} [pulse] */
    _highlight(name, pulse = false) {
        this.dispatchEvent(new CustomEvent('area-highlight', { detail: { name, pulse } }));
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        this._highlight(null);
    }

    /** @param {Record<string, any>|undefined} areas */
    _emit(areas) {
        this.dispatchEvent(new CustomEvent('areas-changed', { detail: { areas } }));
    }

    /**
     * Put the playing area at `from` at place `to` and number them all.
     * @param {string[]} playing @param {number} from @param {number} to
     */
    _reorder(playing, from, to) {
        if (from === to || to < 0 || to >= playing.length) return;
        const next = [...playing];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        this._emit(withAreaOrder(this.areaSettings, next));
    }

    /** @param {string} name @param {boolean} skip */
    _setSkip(name, skip) {
        this._emit(withAreaEntrance(this.areaSettings, name, { skip: skip || undefined, order: undefined }));
    }

    render() {
        const list = areaEntranceList(this.grid ?? [], this.areaSettings, this.entrance);
        if (list.length < 2) return nothing;
        const playing = list.filter((a) => !a.skip).map((a) => a.name);
        const custom = list.some((a) => a.order != null);
        const random = this.entrance?.order === 'random';
        return html`
            <div class="title"><ha-icon icon="mdi:sort"></ha-icon>Area order</div>
            <div class="rows">
            ${list.map((a, i) => {
                const index = a.skip ? -1 : i;
                const movable = !a.skip && playing.length > 1;
                return html`
                    <div class="row ${a.skip ? 'skipped' : ''} ${this._dragFrom === index ? 'dragging' : ''} ${this._dragOver === index && this._dragFrom !== index ? 'drag-over' : ''}"
                        data-area=${a.name}
                        @pointerenter=${(/** @type {PointerEvent} */ e) => { if (e.pointerType === 'mouse') this._highlight(a.name); }}
                        @pointerleave=${(/** @type {PointerEvent} */ e) => { if (e.pointerType === 'mouse') this._highlight(null); }}
                        @dragover=${(/** @type {DragEvent} */ e) => {
                            if (this._dragFrom === null || a.skip) return;
                            e.preventDefault();
                            if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
                            this._dragOver = index;
                        }}
                        @drop=${(/** @type {DragEvent} */ e) => {
                            if (this._dragFrom === null || a.skip) return;
                            e.preventDefault();
                            const from = this._dragFrom;
                            this._dragFrom = null;
                            this._dragOver = null;
                            this._reorder(playing, from, index);
                        }}>
                        <span class="drag-handle ${movable ? '' : 'off'}" title="Drag to reorder"
                            draggable=${movable ? 'true' : 'false'}
                            @dragstart=${(/** @type {DragEvent} */ e) => {
                                this._dragFrom = index;
                                if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', a.name); }
                            }}
                            @dragend=${() => { this._dragFrom = null; this._dragOver = null; }}
                        ><ha-icon icon="mdi:drag"></ha-icon></span>
                        <span class="pos">${a.skip ? '-' : i + 1}</span>
                        <span class="name" role="button" tabindex="0" title="Show this area on the grid"
                            @click=${() => this._highlight(a.name, true)}
                            @keydown=${(/** @type {KeyboardEvent} */ e) => {
                                if (e.key !== 'Enter' && e.key !== ' ') return;
                                e.preventDefault();
                                this._highlight(a.name, true);
                            }}>${a.name}</span>
                        <ha-icon-button .label=${'Move up'} ?disabled=${!movable || index === 0}
                            @click=${() => this._reorder(playing, index, index - 1)}>
                            <ha-icon icon="mdi:arrow-up"></ha-icon>
                        </ha-icon-button>
                        <ha-icon-button .label=${'Move down'} ?disabled=${!movable || index === playing.length - 1}
                            @click=${() => this._reorder(playing, index, index + 1)}>
                            <ha-icon icon="mdi:arrow-down"></ha-icon>
                        </ha-icon-button>
                        <ha-icon-button .label=${a.skip ? 'Play an entrance' : 'No entrance (always there)'}
                            @click=${() => this._setSkip(a.name, !a.skip)}>
                            <ha-icon icon=${a.skip ? 'mdi:eye-off-outline' : 'mdi:eye-outline'}></ha-icon>
                        </ha-icon-button>
                    </div>`;
            })}
            </div>
            <div class="footer">
                <span class="hint">${custom
                    ? 'Cards outside an area come after these.'
                    : random ? 'Random order: drag to fix one instead.' : 'Drag the areas into the order they come on.'}</span>
                ${custom ? html`
                    <ha-button appearance="plain" size="s" @click=${() => this._emit(withAreaOrder(this.areaSettings, null))}>
                        <ha-icon slot="start" icon="mdi:restore"></ha-icon>
                        Automatic order
                    </ha-button>` : nothing}
            </div>
        `;
    }
}

if (!customElements.get('lcards-entrance-area-order')) {
    customElements.define('lcards-entrance-area-order', LCARdSEntranceAreaOrder);
}
