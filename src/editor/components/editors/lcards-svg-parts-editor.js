/**
 * @fileoverview SVG parts editor: a drawing's groups and parts, for a custom SVG
 * (svg.groups, svg.segments) and for a component (<component>.groups,
 * <component>.segments). Three blocks, top to bottom:
 *
 *   1. The group rows: one per group, the same row a segment has (entity, state colours,
 *      actions), applied to every part of the group (lcards-unified-segment-editor,
 *      scope groups). Binding a drawing's groups is one entity pick each.
 *   2. The groups board (collapsed): which parts belong together and in what order. A box
 *      per group holds its parts as small pills, dragged (Home Assistant's ha-sortable,
 *      mouse and touch) to reorder, to another group or out to "Not in a group"; New group
 *      and Delete group live here. After the chart studio's sankey board.
 *   3. The part rows: each part's own settings, which win over its group.
 *
 * Groups the drawing declares (data-lcards-* markup, src/cards/svg-groups.js) are edited
 * the same way: a change is saved under groups and overrides the drawing (the board's
 * Reset puts a group's parts back to the drawing's).
 *
 * @element lcards-svg-parts-editor
 *
 * @property {any} editor - The card editor (commits through _setConfigValue / _updateConfig / _removeConfigPath)
 * @property {any} hass
 * @property {any} cardElement - The card (for the animation editor's target discovery)
 * @property {string} base - The config key the drawing's groups and segments live under: svg, or the component's name
 * @property {string} content - The drawing's markup (inline, the loaded file or the component's)
 * @property {string[]} discoveredSegmentIds - The drawing's part ids, in drawing order
 */
import { LitElement, html, css } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import '../shared/lcards-form-section.js';
import './lcards-unified-segment-editor.js';
import { drawingGroups } from '../../../cards/svg-groups.js';
import { showPromptDialog, showConfirmDeleteDialog } from '../../../views/layout-edit-dialogs.js';

/** The key of the parts outside every group (not a valid group name: it has a space) */
const UNGROUPED = ' ungrouped';

export class LCARdSSvgPartsEditor extends LitElement {
    static get properties() {
        return {
            editor: { attribute: false },
            hass: { attribute: false },
            cardElement: { attribute: false },
            base: { type: String },
            content: { type: String },
            discoveredSegmentIds: { attribute: false },
        };
    }

    constructor() {
        super();
        /** @type {any} */
        this.editor = undefined;
        /** @type {any} */
        this.hass = undefined;
        /** @type {any} */
        this.cardElement = undefined;
        this.base = 'svg';
        this.content = '';
        /** @type {string[]} */
        this.discoveredSegmentIds = [];
    }

    static get styles() {
        return css`
            :host { display: block; }
            .blocks { display: flex; flex-direction: column; gap: var(--ha-space-3); }
            .hint { margin: 0; font-size: var(--ha-font-size-s); color: var(--secondary-text-color); }
            .board { display: grid; gap: var(--ha-space-2); }
            .box {
                border: var(--ha-border-width-sm) solid var(--divider-color);
                border-radius: var(--ha-border-radius-md);
                padding: var(--ha-space-2);
                display: grid;
                gap: var(--ha-space-1);
                background: color-mix(in srgb, var(--secondary-background-color) 50%, transparent);
            }
            .box.loose { border-style: dashed; background: none; }
            .box-head { display: flex; align-items: center; gap: var(--ha-space-2); min-height: var(--ha-space-8); }
            .box-name { font-weight: var(--ha-font-weight-medium); }
            .box-note { flex: 1; font-size: var(--ha-font-size-s); color: var(--secondary-text-color); }
            .box-head ha-icon-button { --ha-icon-button-size: var(--ha-space-8); color: var(--secondary-text-color); }
            .pills { display: flex; flex-wrap: wrap; gap: var(--ha-space-1); min-height: var(--ha-space-7); align-items: center; }
            .pill {
                display: inline-flex;
                align-items: center;
                padding: var(--ha-space-1) var(--ha-space-2);
                border-radius: var(--ha-border-radius-pill);
                /* not the card colour: HA-LCARS makes it the box's own grey */
                border: var(--ha-border-width-sm) solid color-mix(in srgb, var(--primary-color) 75%, transparent);
                background: color-mix(in srgb, var(--primary-color) 35%, var(--primary-background-color));
                color: var(--primary-text-color);
                font-size: var(--ha-font-size-s);
                cursor: grab;
                user-select: none;
            }
            .empty { font-size: var(--ha-font-size-s); color: var(--secondary-text-color); }
            .actions { display: flex; justify-content: flex-end; }
            .edit-groups { display: block; margin-top: var(--ha-space-3); }
            .sortable-ghost { opacity: 0.4; }
        `;
    }

    /** The config under the drawing's key: { groups, segments } */
    get _cfg() {
        return this.editor?.config?.[this.base] ?? {};
    }

    /** The unified segment editor's mode and component key for this drawing's parts. */
    get _segmentEditorProps() {
        return this.base === 'svg' ? { mode: 'custom', componentType: null } : { mode: 'dpad', componentType: this.base };
    }

    /** The drawing's groups with the user's over them, and which come from the drawing. */
    _resolved() {
        return drawingGroups(this.content, this._cfg.groups);
    }

    /**
     * Point at segments in the preview card: outlined while the mouse is over a pill or
     * a group's name, pulsed on a click (touch has no hover).
     * @param {string[]|null} ids @param {boolean} [pulse]
     */
    _spot(ids, pulse = false) {
        this.editor?._highlightSegments?.(ids, { pulse });
    }

    /**
     * New part lists for some groups, in one commit.
     * @param {Record<string, string[]>} lists - group name -> its parts in order
     */
    _commitLists(lists) {
        /** @type {Record<string, any>} */
        const groups = {};
        for (const [name, ids] of Object.entries(lists)) {
            if (name === UNGROUPED) continue;
            groups[name] = { ...(this._cfg.groups?.[name] ?? {}), segments: ids };
        }
        if (Object.keys(groups).length) this.editor._updateConfig({ [this.base]: { groups } });
    }

    /**
     * A part dropped into a box: moved out of the box it came from (a drag moves).
     * @param {string} target - the group it landed in (or UNGROUPED)
     * @param {Record<string, string[]>} lists - every list as shown
     * @param {CustomEvent} e - ha-sortable item-added: { index, data: { id, from } }
     */
    _onAdded(target, lists, e) {
        const { id, from } = e.detail?.data ?? {};
        if (!id || from === target) return;
        /** @type {Record<string, string[]>} */
        const next = {};
        if (from !== UNGROUPED) next[from] = (lists[from] ?? []).filter((x) => x !== id);
        if (target !== UNGROUPED) {
            const list = (lists[target] ?? []).filter((x) => x !== id);
            list.splice(Math.min(e.detail.index, list.length), 0, id);
            next[target] = list;
        }
        this._commitLists(next);
    }

    /**
     * A part reordered within its group (the order it lights in).
     * @param {string} name @param {string[]} ids @param {CustomEvent} e - ha-sortable item-moved
     */
    _onMoved(name, ids, e) {
        if (name === UNGROUPED) return;
        const list = [...ids];
        const [id] = list.splice(e.detail.oldIndex, 1);
        list.splice(e.detail.newIndex, 0, id);
        this._commitLists({ [name]: list });
    }

    /**
     * One box of the board: a group's parts as pills (or the parts in no group).
     * @param {string} name @param {Record<string, string[]>} lists @param {Set<string>} fromDrawing
     */
    _renderBox(name, lists, fromDrawing) {
        const ids = lists[name] ?? [];
        const loose = name === UNGROUPED;
        const changed = !loose && Array.isArray(this._cfg.groups?.[name]?.segments);
        return html`
            <div class="box ${loose ? 'loose' : ''}" data-box=${name}>
                <div class="box-head"
                    @pointerenter=${(/** @type {PointerEvent} */ e) => { if (e.pointerType === 'mouse' && !loose) this._spot(ids); }}
                    @pointerleave=${(/** @type {PointerEvent} */ e) => { if (e.pointerType === 'mouse') this._spot(null); }}
                    @click=${() => { if (!loose) this._spot(ids, true); }}>
                    <span class="box-name">${loose ? 'Not in a group' : name}</span>
                    <span class="box-note">${loose ? '' : `${ids.length} segment${ids.length === 1 ? '' : 's'}, in this order${fromDrawing.has(name) ? ' · from the drawing' : ''}`}</span>
                    ${loose ? '' : fromDrawing.has(name)
                        ? (changed ? html`<ha-icon-button .label=${'Reset the segments to the drawing\'s'} title="Reset the segments to the drawing's" @click=${() => this.editor._removeConfigPath(`${this.base}.groups.${name}.segments`)}><ha-icon icon="mdi:restore"></ha-icon></ha-icon-button>` : '')
                        : html`<ha-icon-button .label=${'Delete group'} title="Delete group" @click=${() => this._remove(name)}><ha-icon icon="mdi:delete-outline"></ha-icon></ha-icon-button>`}
                </div>
                <ha-sortable group="lcards-svg-parts" draggable-selector=".pill"
                    @item-added=${(/** @type {CustomEvent} */ e) => this._onAdded(name, lists, e)}
                    @item-moved=${(/** @type {CustomEvent} */ e) => this._onMoved(name, ids, e)}>
                    <div class="pills">
                        ${repeat(ids, (id) => id, (id) => html`<span class="pill" .sortableData=${{ id, from: name }}
                            @pointerenter=${(/** @type {PointerEvent} */ e) => { if (e.pointerType === 'mouse') this._spot([id]); }}
                            @pointerleave=${(/** @type {PointerEvent} */ e) => { if (e.pointerType === 'mouse') this._spot(null); }}
                            @click=${() => this._spot([id], true)}>${id}</span>`)}
                        ${ids.length ? '' : html`<span class="empty">${loose ? 'Every segment is in a group.' : 'Drag segments here.'}</span>`}
                    </div>
                </ha-sortable>
            </div>`;
    }

    async _add() {
        const value = await showPromptDialog({
            title: 'New group',
            message: 'A name for the group: its key under groups, and what an animation targets. Then drag segments into it.',
            label: 'Group name',
            confirmText: 'Create',
        });
        const name = typeof value === 'string' ? value.trim().replace(/[^\w-]+/g, '_') : '';
        if (!name || this._resolved().groups[name]) return;
        this.editor._setConfigValue(`${this.base}.groups.${name}`, { segments: [] });
    }

    /** @param {string} name */
    async _remove(name) {
        const ok = await showConfirmDeleteDialog({ title: 'Delete group', message: `Delete the group "${name}"? Its segments go back to "Not in a group" and keep their own settings.` });
        if (ok) this.editor._removeConfigPath(`${this.base}.groups.${name}`);
    }

    render() {
        const resolved = this._resolved();
        const { groups, fromDrawing } = resolved;
        const names = Object.keys(groups);
        /** @type {Record<string, string[]>} */
        const lists = Object.fromEntries(names.map((n) => [n, groups[n].ids]));
        const grouped = new Set(Object.values(lists).flat());
        lists[UNGROUPED] = this.discoveredSegmentIds.filter((id) => !grouped.has(id));
        const { mode, componentType } = this._segmentEditorProps;
        return html`
            <div class="blocks">
                <lcards-form-section
                    header="Groups"
                    description=${names.length ? 'One entity, one set of colours and one animation for several segments' : 'Put segments in a group to give them one entity, one set of colours and one animation'}
                    icon="mdi:group"
                    ?expanded=${names.length > 0}
                    ?outlined=${true}>
                    ${names.length ? html`
                        <lcards-unified-segment-editor
                            scope="groups"
                            .editor=${this.editor}
                            .hass=${this.hass}
                            mode=${mode}
                            .componentType=${componentType}
                            .segments=${this._cfg.groups || {}}
                            .groupInfo=${resolved}
                            .only=${names}>
                        </lcards-unified-segment-editor>` : ''}
                    <lcards-form-section
                        class="edit-groups"
                        header="Edit groups"
                        description="Which segments belong together, and their order"
                        icon="mdi:drag-variant"
                        ?expanded=${false}
                        ?outlined=${true}
                        ?nested=${true}>
                        <p class="hint">Drag a segment to another group, or within its group to change the order the segments light in. Point at a segment or a group's name to see it in the preview.</p>
                        <div class="board">
                            ${names.map((name) => this._renderBox(name, lists, fromDrawing))}
                            ${this._renderBox(UNGROUPED, lists, fromDrawing)}
                        </div>
                        <div class="actions">
                            <ha-button appearance="outlined" @click=${() => this._add()}>
                                <ha-icon slot="start" icon="mdi:plus"></ha-icon>
                                New group
                            </ha-button>
                        </div>
                    </lcards-form-section>
                </lcards-form-section>
                <lcards-form-section
                    header="Segments"
                    description=${names.length ? 'A segment\'s own settings win over its group' : 'Each segment of the drawing, and the defaults for all of them'}
                    icon="mdi:shape-outline"
                    ?expanded=${names.length === 0}
                    ?outlined=${true}>
                    <lcards-unified-segment-editor
                        .editor=${this.editor}
                        .hass=${this.hass}
                        mode=${mode}
                        .componentType=${componentType}
                        .segments=${this._cfg.segments || {}}
                        .predefinedSegmentIds=${this.discoveredSegmentIds}
                        .discoveredSegmentIds=${this.discoveredSegmentIds}
                        ?showDefaults=${true}>
                    </lcards-unified-segment-editor>
                </lcards-form-section>
            </div>`;
    }
}

if (!customElements.get('lcards-svg-parts-editor')) {
    customElements.define('lcards-svg-parts-editor', LCARdSSvgPartsEditor);
}
