/**
 * @fileoverview lcards-layout-studio-dialog — full-screen editor for lcards-layout-card.
 *
 * HA's card-edit dialog is too small for a grid WYSIWYG, so (like the MSD / Chart
 * / Data Grid studios) layout-card editing happens here. Follows the shared studio
 * pattern: a WebAwesome `ha-dialog` sized via `studioDialogStyles`, a `.studio-layout`
 * split with a config panel (HA tab group) on the left and a live preview canvas on
 * the right. The canvas hosts a single preview card + the shared grid-edit overlay
 * (tracks / areas / surfaces). Each card gets a tab with an inline
 * `hui-card-element-editor` + placement controls.
 *
 * The Starters tab (layout-studio/starters-tab.js) is a gallery of layout starters:
 * frames and whole consoles. One can be tried first: the preview shows it
 * (`_trying`) and the other tabs wait until Keep or Discard. A console starter's
 * declaration is sent to the integration when the Studio is saved.
 *
 * `target` says what is edited: a layout card (the default) or a layout view (the
 * view's edit bar opens the Studio on its own config; the preview is still a
 * layout card, which draws the same grid).
 *
 * Owns one preview + one overlay for its lifetime (destroyed on close), so the
 * duplicate-overlay / alignment issues of in-dialog editing don't arise. Mutates a
 * working copy and emits `config-changed`; the card's GUI editor relays it to HA.
 */

import { LitElement, html, css, nothing } from 'lit';
import { lcardsLog } from '../../utils/lcards-logging.js';
import { editorStyles } from '../base/editor-styles.js';
import { messageStyles } from '../base/surface-styles.js';
import { studioDialogStyles } from './studio-dialog-styles.js';
import {
    parseLayoutConfig,
    serializeLayoutConfig,
    getAreaNames,
    renameAreaSettings,
    pruneAreaSettings,
} from '../../views/layout-grid-utils.js';
import { showConfirmDeleteDialog, showInfoDialog } from '../../views/layout-edit-dialogs.js';
import { measureGridFrame, AREA_BORDER_DRAWS } from '../../views/layout-render.js';
import { renderEntranceSettings, entranceSettingsStyles } from '../../views/layout-entrance-settings.js';
import { EDIT_DOCK_WIDTH, DOCK_SHEET_BREAKPOINT, followDockWidth } from '../../views/layout-edit-chrome.js';
import '../components/shared/lcards-form-section.js';
import '../components/shared/lcards-color-picker.js';
import '../components/yaml/lcards-studio-yaml-tab.js';
// The canvas tools (tracks, areas, cards). A lazy chunk shared with the layout
// view's edit mode: import it here, or the studio's preview stays empty unless
// a layout view was edited earlier on the page.
import '../../views/lcards-grid-edit-overlay.js';
import { layoutCardSchema, layoutViewSchema } from '../../cards/schemas/layout-card-schema.js';
import { whenHolds } from '../utils/applies-when.js';
import { renderWhenPanel, rememberPlain } from '../components/shared/follow-entity-field.js';
import { cleanConsoleId } from '../utils/console-key.js';
import { mountDialogNearHomeAssistant, onDialogClosed } from '../../utils/lcards-shared-helpers.js';
import { showConfirmDialog } from '../../utils/lcards-confirm-dialog.js';
import { starterGalleryStyles } from './starter-gallery-styles.js';
import { renderStartersTab, buildStarter, answersText, piecesShown } from './layout-studio/starters-tab.js';
import { LAYOUT_STARTERS, layoutMadeWith, layoutChangedSince } from '../../core/layout-starters/index.js';

const ALIGN_V_OPTIONS = [
    { value: 'stretch', label: 'Stretch (default)' },
    { value: 'start',   label: 'Top' },
    { value: 'center',  label: 'Center' },
    { value: 'end',     label: 'Bottom' },
];
const ALIGN_H_OPTIONS = [
    { value: 'stretch', label: 'Stretch (default)' },
    { value: 'start',   label: 'Left' },
    { value: 'center',  label: 'Center' },
    { value: 'end',     label: 'Right' },
];
const OVERFLOW_OPTIONS = [
    { value: 'visible', label: 'Visible: bleeds beyond cell' },
    { value: 'clip',    label: 'Clip: hard clip, no scroll' },
    { value: 'hidden',  label: 'Hidden: clip + block context' },
    { value: 'auto',    label: 'Scroll when needed (auto)' },
    { value: 'scroll',  label: 'Always scroll' },
];
const BORDER_STYLE_OPTIONS = [
    { value: 'none',   label: 'None' },
    { value: 'solid',  label: 'Solid' },
    { value: 'dashed', label: 'Dashed' },
    { value: 'dotted', label: 'Dotted' },
];
const BG_SIZE_OPTIONS = [
    { value: 'cover',     label: 'Cover (fill & crop)' },
    { value: 'contain',   label: 'Contain (fit whole)' },
    { value: '100% 100%', label: 'Stretch' },
    { value: 'auto',      label: 'Auto (natural size)' },
];
const BG_POSITION_OPTIONS = [
    { value: 'center', label: 'Center' },
    { value: 'top',    label: 'Top' },
    { value: 'bottom', label: 'Bottom' },
    { value: 'left',   label: 'Left' },
    { value: 'right',  label: 'Right' },
];
const BG_REPEAT_OPTIONS = [
    { value: 'no-repeat', label: 'No repeat' },
    { value: 'repeat',    label: 'Repeat' },
    { value: 'repeat-x',  label: 'Repeat X' },
    { value: 'repeat-y',  label: 'Repeat Y' },
];

export class LCARdSLayoutStudioDialog extends LitElement {

    static get properties() {
        return {
            hass:           { attribute: false },
            target:         { attribute: false }, // 'card' | 'view'
            _workingConfig: { state: true },
            _activeTab:     { state: true },   // 'starters' | 'layout' | 'card-<index>' | 'yaml'
            _openStarter:   { state: true },
            _editAreas:     { state: true },
            _freeConsole:   { state: true },
            _consoleTaken:  { state: true },
            _starterAnswers: { state: true },
            _starterMessage: { state: true },
            _trying:        { state: true },
            _usedAnswers:   { state: true },
            _catalogue:     { state: true },
            _areaFeeds:     { state: true },
            _placesService: { state: true },
            _litPiece:      { state: true },   // the piece of a console whose row is lit (Starters: how it comes on)
            _pieceRects:    { state: true },
        };
    }

    set config(value) {
        this._handled       = false;  // reset so the new session can save/cancel once
        this._initialConfig = JSON.parse(JSON.stringify(value ?? {}));
        this._workingConfig = JSON.parse(JSON.stringify(value ?? {}));
        // a layout with no cards yet starts from the starters
        this._activeTab = (this._workingConfig.cards ?? []).length ? 'layout' : 'starters';
        // a layout a starter made has the answers it was made with (`starter`): they are the ones the starter shows
        const made = layoutMadeWith(this._workingConfig);
        this._starterAnswers = made ? { [made.starter.id]: { ...made.answers } } : {};
        this._usedAnswers = made ? { id: made.starter.id, answers: answersText(this, made.starter) } : null;
        this._answersAtOpen = JSON.stringify(this._starterAnswers);
    }
    get config() { return this._workingConfig; }

    constructor() {
        super();
        this.hass = undefined;
        this._initialConfig = {};
        this._workingConfig = {};
        this._handled       = false;  // true after the first save or cancel; prevents ha-dialog's
                                      // async 'closed' event from re-dispatching config-changed
        this._activeTab = 'layout'; // 'starters' | 'layout' | 'card-<index>' | 'yaml'
        /** @type {'card' | 'view'} what is edited */
        this.target = 'card';
        /** @type {string | null} the open starter in the Starters tab */
        this._openStarter = null;
        /** The preview shows the grid tools over open areas; off, the layout as it will look. null: not chosen (a console opens as it will look) @type {boolean | null} */
        this._editAreas = null;
        /** The next console id nobody has declared ('' until the integration said) */
        this._freeConsole = '';
        /** Console ids asked for: whether one is declared @type {Record<string, boolean>} */
        this._consoleTaken = {};
        /** @type {Record<string, Record<string, any>>} what was answered for each starter */
        this._starterAnswers = {};
        /** @type {{ starter: string, type: 'error' | 'success', text: string } | null} */
        this._starterMessage = null;
        /** The answers as they were when the Studio opened (a layout a starter made brings its own) */
        this._answersAtOpen = '{}';
        /** The starter in the layout and what was answered when it was put there @type {{ id: string, answers: string } | null} */
        this._usedAnswers = null;
        /** @type {{ id: string, config: Record<string, any> } | null} the starter in the preview, not yet kept */
        this._trying = null;
        /** @type {any} the weather catalogue, null until read (or without the integration) */
        this._catalogue = null;
        /** The area feeds the integration lists (`lcards/weather/areas`), or null @type {Record<string, any> | null} */
        this._areaFeeds = null;
        /** The places service with its list read (the places a console starter offers) @type {any} */
        this._placesService = null;
        /** @type {(() => void) | null} */
        this._placesOff = null;
        /** @type {Map<string, any>} declarations of the consoles the starters built, sent on Save */
        this._declarations = new Map();
        /** @type {any} */
        this._tryTimer = undefined;
        /** @type {any} */
        this._clashTimer = undefined;
        /** The pieces of a console, marked in the preview while the Starter lists them */
        /** @type {ReturnType<typeof setInterval> | undefined} */
        this._pieceTimer = undefined;
        /** @type {string | null} */
        this._litPiece = null;
        /** @type {Record<string, { x: number, y: number, w: number, h: number }> | null} */
        this._pieceRects = null;
        /** @type {{ key: string, pieces: any[] } | null} */
        this._piecesFor = null;
        this._previewEl = null;
        this._overlayEl = null;
        this._pickerDialog = null;
        /** The question about unsaved changes is on the screen */
        this._asking = false;
        /** (before Home Assistant's dialog has the key: it stops it at itself) */
        this._escapeFirst = { capture: true, handleEvent: (/** @type {KeyboardEvent} */ e) => this._onDialogKeydown(e) };
    }

    connectedCallback() {
        super.connectedCallback();
        // the weather layers an administrator enabled: what a console starter's layer question offers
        Promise.resolve(window.lcards?.core?.weatherLayerService?.catalogue?.(true)).then((catalogue) => {
            if (catalogue?.layers) this._catalogue = catalogue;
        }, () => { /* no integration: the starter takes the ids as written */ });
        this._findFreeConsole();
        // the places of LCARdS Config; one made or changed there in another tab shows here
        this._readPlaces();
        // the area feeds (weather alert areas): what a console starter's alert question offers
        Promise.resolve(this.hass?.connection?.sendMessagePromise?.({ type: 'lcards/weather/areas' })).then((/** @type {any} */ reply) => {
            if (reply?.feeds) this._areaFeeds = reply.feeds;
        }, () => { /* no integration, or one from before area feeds: the feed's id is typed */ });
    }

    /** @private */
    async _readPlaces() {
        try {
            const service = await window.lcards?.core?.placesService?.load();
            await service?.load();
            if (!service || !this.isConnected) return;
            this._placesService = service;
            this._placesOff ??= service.onChange(() => this.requestUpdate());
        } catch (error) {
            lcardsLog.warn('[LayoutStudio] the places could not be read', error);
        }
    }

    /** The console the edited layout already is ('' for none): a starter keeps its id */
    get _ownConsole() {
        return typeof this.config?.console === 'string' ? this.config.console : '';
    }

    /** Whether the preview is in its editing state: the grid tools, every area open */
    get _editing() {
        return !this._trying && (this._editAreas ?? !this._ownConsole);
    }

    /**
     * Whether a console of this id is declared with the integration. Asked once for each id.
     * @param {string} id
     * @returns {Promise<boolean>}
     */
    async _isConsoleTaken(id) {
        if (this._consoleTaken[id] !== undefined) return this._consoleTaken[id];
        let taken = false;
        try {
            // (a console nobody declared is per device, so the question needs one)
            const reply = await this.hass?.connection?.sendMessagePromise?.({ type: 'lcards/console/get', console: id, device_id: window.lcards?.core?.deviceIdentityManager?.getDeviceId?.() ?? 'layout-studio' });
            taken = !!reply?.declaration;
        } catch (error) {
            lcardsLog.debug('[LayoutStudio] console id not checked', error);
        }
        this._consoleTaken = { ...this._consoleTaken, [id]: taken };
        return taken;
    }

    /** Find the first id of `weather`, `weather_2`, ... that no console has */
    async _findFreeConsole(base = 'weather') {
        for (let n = 1; n <= 20; n++) {
            const id = n === 1 ? base : `${base}_${n}`;
            if (!await this._isConsoleTaken(id)) { this._freeConsole = id; return; }
        }
    }

    /**
     * A console id that another console has, or '' (asks about an id it has not seen; the answer renders again).
     * @param {unknown} typed
     * @returns {string}
     */
    _consoleClash(typed) {
        const id = String(typed ?? '').trim();
        if (!/^[a-z0-9_-]{1,64}$/.test(id) || id === this._ownConsole) return '';
        if (this._consoleTaken[id] === undefined) {
            clearTimeout(this._clashTimer);
            this._clashTimer = setTimeout(() => this._isConsoleTaken(id), 400);
            return '';
        }
        return this._consoleTaken[id] ? id : '';
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        clearTimeout(this._tryTimer);
        clearTimeout(this._clashTimer);
        clearInterval(this._pieceTimer);
        this._pieceTimer = undefined;
        this._placesOff?.();
        this._placesOff = null;
        this._dockWidthUnsub?.();
        this._dockWidthUnsub = this._dockWidthCanvas = null;
        this._realGridObserver?.disconnect();
        this._realGridObserver = null;
        this._previewEl?.remove();
        this._overlayEl?.remove();
        this._pickerDialog?.remove();
        this._previewEl = this._overlayEl = null;
    }

    /** @param {Map<string, unknown>} changed */
    updated(changed) {
        // A state tick only needs the new hass on the preview and overlay; the
        // full sync re-applies the config to the preview card.
        if (changed.size === 1 && changed.has('hass') && this._previewEl) {
            this._previewEl.hass = this.hass;
            if (this._overlayEl) this._overlayEl.hass = this.hass;
            return;
        }
        this._syncCanvas();
        this._syncPieceMarks();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Starters: the pieces of a console, marked in the preview
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * The preview's cards by their id, through the layout cards in it.
     * @returns {Map<string, HTMLElement>}
     */
    _previewCards() {
        /** @type {Map<string, HTMLElement>} */
        const out = new Map();
        const walk = (/** @type {any} */ card) => {
            (card?._cardElements ?? []).forEach((/** @type {HTMLElement} */ el, /** @type {number} */ i) => {
                const id = card._config?.cards?.[i]?.id;
                if (typeof id === 'string') out.set(id, el);
                const inner = el.localName === 'lcards-layout-card' ? el : el.querySelector?.('lcards-layout-card');
                if (inner) walk(inner);
            });
        };
        walk(this._previewEl);
        return out;
    }

    /** Where each piece is in the preview (a piece in a closed drawer has no place), kept up while the rows show */
    _syncPieceMarks() {
        const shown = !this._editing && piecesShown(this);
        if (!shown) {
            clearInterval(this._pieceTimer);
            this._pieceTimer = undefined;
            if (this._pieceRects) this._pieceRects = null;
            return;
        }
        const measure = () => {
            const frame = /** @type {HTMLElement | null} */ (this.renderRoot?.querySelector('.preview-container'))?.getBoundingClientRect();
            const id = this._shown?.console;
            if (!frame || !id) return;
            const cards = this._previewCards();
            /** @type {Record<string, { x: number, y: number, w: number, h: number }>} */
            const rects = {};
            for (const piece of shown.pieces) {
                const boxes = piece.at.map((/** @type {string} */ suffix) => cards.get(`${id}_${suffix}`)?.getBoundingClientRect()).filter((/** @type {DOMRect | undefined} */ b) => b && b.width > 8 && b.height > 8);
                if (!boxes.length) continue;
                const x = Math.min(...boxes.map((/** @type {DOMRect} */ b) => b.left)), y = Math.min(...boxes.map((/** @type {DOMRect} */ b) => b.top));
                rects[piece.id] = { x: Math.round(x - frame.left), y: Math.round(y - frame.top), w: Math.round(Math.max(...boxes.map((/** @type {DOMRect} */ b) => b.right)) - x), h: Math.round(Math.max(...boxes.map((/** @type {DOMRect} */ b) => b.bottom)) - y) };
            }
            if (JSON.stringify(rects) !== JSON.stringify(this._pieceRects ?? {})) this._pieceRects = rects;
        };
        measure();
        // (a drawer that opens, a window that is resized: the marks follow)
        clearInterval(this._pieceTimer);
        this._pieceTimer = setInterval(measure, 500);
    }

    /** A piece tapped in the preview: its row is lit and brought into view @param {{ id: string }} piece */
    _pickPiece(piece) {
        this._litPiece = piece.id;
        this.updateComplete.then(() => this.renderRoot?.querySelector(`[data-piece="${piece.id}"]`)?.scrollIntoView({ block: 'nearest' }));
    }

    /**
     * Play a piece in the preview with the effect the answers give it now (the layout in the preview may
     * still have another): its drawer is opened first.
     * @param {any} starter
     * @param {any} piece
     */
    async _playPiece(starter, piece) {
        this._litPiece = piece.id;
        const id = this._shown?.console;
        if (!id || !this._previewEl || this._editing) return;
        let built;
        try { built = buildStarter(this, starter).built; } catch { return; }
        /** @type {Map<string, any>} */
        const made = new Map();
        const walk = (/** @type {any[]} */ cards) => { for (const c of cards ?? []) { if (typeof c?.id === 'string') made.set(c.id.slice(built.console.length + 1), c); if (Array.isArray(c?.cards)) walk(c.cards); } };
        walk(built.view.cards);
        const layoutIn = (/** @type {HTMLElement | undefined} */ el) => /** @type {any} */ (!el ? null : el.localName === 'lcards-layout-card' ? el : el.querySelector?.('lcards-layout-card'));
        const seen = (/** @type {HTMLElement | undefined} */ el) => { const b = el?.getBoundingClientRect(); return !!b && b.width > 8 && b.height > 8; };
        if (piece.opens && !piece.at.some((/** @type {string} */ suffix) => seen(this._previewCards().get(`${id}_${suffix}`)))) {
            window.lcards?.core?.consoleStateService?.set?.(id, piece.opens, { local: true });
            // (the drawer glides open, and what is in it may be built only now)
            await new Promise((resolve) => setTimeout(resolve, 900));
        }
        const cards = this._previewCards();
        if (piece.plays) {
            for (const suffix of piece.plays) {
                const entrance = made.get(suffix)?.layout?.entrance, el = layoutIn(cards.get(`${id}_${suffix}`));
                if (entrance && el && seen(el)) el.playEntrance?.(entrance);
            }
        } else {
            const entrance = piece.within ? made.get(piece.within)?.layout?.entrance : built.view.layout?.entrance;
            const host = piece.within ? layoutIn(cards.get(`${id}_${piece.within}`)) : /** @type {any} */ (this._previewEl);
            if (entrance && host) host.playEntrance?.(entrance, (piece.on ?? []).map((/** @type {string} */ suffix) => `${id}_${suffix}`));
        }
    }

    /** The pieces' marks over the preview: a chip on each, the lit one outlined */
    _renderPieceMarks() {
        const shown = !this._editing && piecesShown(this), rects = this._pieceRects;
        if (!shown || !rects) return nothing;
        return html`
            <div class="piece-marks" data-piece-marks>
                ${shown.pieces.filter((/** @type {any} */ piece) => rects[piece.id]).map((/** @type {any} */ piece) => {
                    const r = rects[piece.id], lit = this._litPiece === piece.id;
                    return html`
                        ${lit ? html`<div class="piece-box" style=${`left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`}></div>` : nothing}
                        <ha-button class="piece-chip" size="s" variant=${lit ? 'brand' : 'neutral'} appearance=${lit ? 'accent' : 'filled'} data-piece-mark=${piece.id}
                            style=${`left:${r.x + r.w / 2}px;top:${r.y + r.h / 2}px`} @click=${() => this._pickPiece(piece)}>${piece.label}</ha-button>`;
                })}
            </div>`;
    }

    /**
     * The config the preview and the overlay show: the working copy, or the starter being
     * tried. A view's height is the window's; in the preview it fills the canvas.
     */
    get _shown() {
        const config = this._trying?.config ?? this.config ?? {};
        // (a console card higher than the canvas would lose its foot, the timeline: it fits in)
        const height = this.target === 'view' ? '100%' : config.console && config.layout?.height ? `min(${config.layout.height}, 100%)` : null;
        return height ? { ...config, layout: { ...(config.layout ?? {}), height } } : config;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Starters
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Show a starter in the preview without changing the working copy.
     * @param {any} starter
     */
    _tryStarter(starter) {
        try {
            this._trying = { id: starter.id, config: buildStarter(this, starter).config };
            this._starterMessage = null;
        } catch (error) {
            this._trying = null;
            this._starterMessage = { starter: starter.id, type: 'error', text: String(/** @type {any} */ (error)?.message ?? error) };
        }
    }

    /** Drop the starter being tried: the preview shows the working copy again */
    _discardTry() {
        clearTimeout(this._tryTimer);
        this._trying = null;
    }

    /** Commit the starter being tried */
    _keepTry() {
        const starter = /** @type {any} */ (this._trying && { id: this._trying.id });
        clearTimeout(this._tryTimer);
        if (starter) this._useStarter(starter, { asked: true });
    }

    /**
     * Put a starter into the working copy in place of its grid and cards; asks first when
     * there are cards to lose (a starter kept from the preview was seen already).
     * @param {{ id: string }} ref
     * @param {{ asked?: boolean }} [opts]
     */
    async _useStarter(ref, { asked = false } = {}) {
        const starter = /** @type {any} */ (LAYOUT_STARTERS.find((s) => s.id === ref.id));
        if (!starter) return;
        if (!asked && (this.config?.cards ?? []).length) {
            // (a layout this starter made is built again from the answers; what was changed in it by hand goes either way.
            // The mark the starter left says whether anything was: null without one, a layout made before the mark)
            const again = layoutMadeWith(this.config)?.starter.id === starter.id, changed = again ? layoutChangedSince(this.config) : null;
            const what = this.target === 'view' ? 'view' : 'card';
            const ok = await showConfirmDialog({
                title: 'Replace this layout?',
                message: !again
                    ? `The starter replaces the grid and the cards of this ${what} with its own. Cancel in the Studio brings them back.`
                    : `The starter builds this ${what} again from your answers. ${changed === false
                        ? 'Nothing in it was changed by hand since the starter built it.'
                        : changed
                            ? 'It was changed by hand since the starter built it: those changes, and cards you added yourself, are replaced with it.'
                            : 'Changes made to its cards by hand since, and cards you added yourself, are replaced with it.'}\n\nCancel in the Studio brings back what is there now.`,
                confirmText: 'Replace',
                startEl: this
            });
            if (!ok) return;
        }
        let out;
        try {
            out = buildStarter(this, starter);
        } catch (error) {
            this._starterMessage = { starter: starter.id, type: 'error', text: String(/** @type {any} */ (error)?.message ?? error) };
            return;
        }
        if (out.built.declaration && out.built.console) this._declarations.set(out.built.console, out.built.declaration);
        this._trying = null;
        this._usedAnswers = { id: starter.id, answers: answersText(this, starter) };
        // (a console is shown as it will look: with every drawer open for editing its map has no room. The switch over the preview opens the grid tools)
        this._editAreas = null;
        this._starterMessage = { starter: starter.id, type: 'success', text: `${starter.title} is in the layout. Its cards have their own tabs now; nothing is saved until you save.` };
        lcardsLog.debug('[LayoutStudio] Used layout starter', starter.id);
        this._commit(out.config);
    }

    /**
     * A console's scope and defaults live with the integration: declare the consoles the
     * starters built that are still in the layout. Without the integration (or for someone
     * who is not an administrator) a console works from the defaults in its bindings.
     * A refusal is told: the layout is saved either way, but the answer to where the
     * values are kept is not (the integration holds a limited number of consoles).
     */
    async _declareConsoles() {
        if (!this._declarations.size || !this.hass?.user?.is_admin) return;
        if (!window.lcards?.core?.integrationService?.capabilities?.has?.('console_state')) return;
        const text = JSON.stringify(this._workingConfig ?? {});
        for (const [id, declaration] of this._declarations) {
            if (!text.includes(`"console":${JSON.stringify(id)}`)) continue;
            try {
                await this.hass.connection.sendMessagePromise({ type: 'lcards/console/declare', console: id, scope: declaration.scope, keys: declaration.keys });
            } catch (error) {
                lcardsLog.warn('[LayoutStudio] could not declare the console; it will be kept per device, with the defaults in its cards', error);
                const reason = String(/** @type {any} */ (error)?.message ?? error ?? '');
                showInfoDialog({
                    title: 'The console is not registered',
                    message: `The layout is saved, but Home Assistant did not register the console "${id}"${reason ? ` (${reason})` : ''}. It works, and each display keeps its own values${declaration.scope === 'device' ? '' : ', not the shared or per user values you asked for'}.\n\n${/at most/.test(reason) ? 'Delete a console you no longer use in LCARdS Config > Storage, then use the starter again and save.' : 'Use the starter again and save to try once more.'}`
                });
            }
        }
    }

    _cardIndexFromTab() {
        if (typeof this._activeTab === 'string' && this._activeTab.startsWith('card-')) {
            return Number(this._activeTab.slice(5));
        }
        return null;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Canvas: live preview + single grid-edit overlay
    // ─────────────────────────────────────────────────────────────────────────

    _syncCanvas() {
        const canvas = this.renderRoot?.querySelector('#canvas');
        if (!canvas) return;
        // The edit dock's width on this device (resizable by its edge)
        if (this._dockWidthCanvas !== canvas) {
            this._dockWidthUnsub?.();
            this._dockWidthUnsub = followDockWidth(/** @type {HTMLElement} */ (canvas));
            this._dockWidthCanvas = canvas;
        }

        if (!this._previewEl) {
            this._previewEl = document.createElement('lcards-layout-card');
            canvas.appendChild(this._previewEl);
        }
        // (a starter being tried is shown as it will be used: its areas follow their keys, so a console's
        // drawers are closed and open on a tap. Editing the grid, every area is open)
        this._previewEl.editing = this._editing;
        this._previewEl.hass = this.hass;
        this._previewEl.setConfig?.(JSON.parse(JSON.stringify(this._shown)));

        // Observe the real grid so the overlay's ghost can mirror content-sized
        // tracks (auto / min-content) — otherwise the empty ghost diverges from the
        // real grid whenever an `auto` row holds a tall card.
        this._previewEl.updateComplete?.then(() => {
            const realGrid = this._previewEl?.renderRoot?.querySelector('#grid-root');
            if (realGrid && !this._realGridObserver) {
                this._realGridObserver = new ResizeObserver(() => this._syncMeasureTracks());
                this._realGridObserver.observe(realGrid);
            }
            this._syncMeasureTracks();
        });

        if (!this._overlayEl) {
            const el = document.createElement('lcards-grid-edit-overlay');
            el.hideCardMode = true;
            el.hideSettings = true; // the studio's Layout tab is the single grid-settings source
            el.addEventListener('grid-state-changed',      (e) => this._onGridStateChanged(e));
            el.addEventListener('grid-preview-changed',    (e) => this._onGridPreviewChanged(e));
            el.addEventListener('area-settings-changed',   (e) => this._onAreaSettingsChanged(e));
            el.addEventListener('area-renamed',            (e) => this._onAreaRenamed(e));
            el.addEventListener('layout-settings-changed', (e) => this._onLayoutSettingsChanged(e));
            el.addEventListener('area-cards-changed',      (e) => this._onAreaCardsChanged(e));
            el.addEventListener('add-card-to-area',        (e) => this._onAddCardToArea(e));
            // The overlay's dock narrows the preview while open (never covers it).
            el.addEventListener('dock-changed', (e) => {
                canvas.classList.toggle('dock-open', !!(/** @type {CustomEvent} */ (e)).detail?.open);
            });
            canvas.appendChild(el);
            this._overlayEl = el;
            // The dialog open animation can leave the first measurement stale (cells
            // sized mid-transition). Re-measure after it settles so headers/areas
            // line up with the real grid.
            requestAnimationFrame(() => this._overlayEl?.refresh?.());
            setTimeout(() => this._overlayEl?.refresh?.(), 250);
        }
        const shown = this._shown;
        const { columns, rows, areas, gap } = parseLayoutConfig(shown.layout);
        const o = this._overlayEl;
        o.hass        = this.hass;
        o.columns     = columns;
        o.rows        = rows;
        o.areas       = areas;
        o.gap         = gap;
        o.cardConfigs = shown.cards ?? [];
        o.getCardElements = () => /** @type {any} */ (this._previewEl)?._cardElements ?? [];
        o.layout      = shown.layout ?? {};
        // a starter being tried is looked at, not edited: the grid tools wait for Keep or Discard
        // (nor is a console, until its areas are edited)
        o.style.display = this._editing ? '' : 'none';
    }

    /** Feed the overlay the real grid's resolved px track sizes so its ghost grid
     *  matches content-sized tracks (auto / min-content). */
    _syncMeasureTracks() {
        const realGrid = /** @type {HTMLElement|null|undefined} */ (this._previewEl?.renderRoot?.querySelector('#grid-root'));
        if (!realGrid || !this._overlayEl) return;
        Object.assign(this._overlayEl, measureGridFrame(realGrid, this._overlayEl));
        this._overlayEl.refresh?.();
    }

    /** Push a live preview of the working config without re-rendering the studio. */
    _refreshPreview() {
        const shown = this._shown;
        this._previewEl?.setConfig?.(JSON.parse(JSON.stringify(shown)));
        if (this._overlayEl) {
            const { columns, rows, areas, gap } = parseLayoutConfig(shown.layout);
            this._overlayEl.columns = columns;
            this._overlayEl.rows = rows;
            this._overlayEl.areas = areas;
            this._overlayEl.gap = gap;
            this._overlayEl.cardConfigs = shown.cards ?? [];
            this._overlayEl.layout = shown.layout ?? {};
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Change plumbing
    // ─────────────────────────────────────────────────────────────────────────

    _commit(newConfig) {
        this._workingConfig = newConfig;
        this.requestUpdate();
        this.updateComplete.then(() => this._syncCanvas());
    }

    /** Commit WITHOUT re-rendering the studio — used by the inline child editor
     *  so typing doesn't reset its own value binding. */
    _commitQuiet() {
        this._refreshPreview();
    }

    // ─── Overlay handlers ──────────────────────────────────────────────────────

    _onGridPreviewChanged(ev) {
        ev.stopPropagation();
        const { columns, rows, gap } = ev.detail;
        const grid = /** @type {HTMLElement | null} */ (this._previewEl?.renderRoot?.querySelector('#grid-root'));
        if (!grid) return;
        if (columns) grid.style.gridTemplateColumns = columns.join(' ');
        if (rows)    grid.style.gridTemplateRows    = rows.join(' ');
        if (gap)     grid.style.gap                 = gap;
    }

    _onGridStateChanged(ev) {
        ev.stopPropagation();
        const { columns, rows, areas, gap } = ev.detail;
        let layout = serializeLayoutConfig(columns, rows, areas, gap, this.config?.layout ?? {});
        if (layout.areas) layout = { ...layout, areas: pruneAreaSettings(layout.areas, getAreaNames(areas)) };
        this._commit({ ...this.config, layout });
    }

    _onAreaRenamed(ev) {
        ev.stopPropagation();
        const { from, to } = ev.detail ?? {};
        const layout = this.config?.layout;
        if (!layout?.areas || layout.areas[from] === undefined) return;
        this._commit({ ...this.config, layout: { ...layout, areas: renameAreaSettings(layout.areas, from, to) } });
    }

    _onAreaSettingsChanged(ev) {
        ev.stopPropagation();
        const { name, patch } = ev.detail ?? {};
        if (!name || !patch) return;
        for (const [key, value] of Object.entries(patch)) this._setAreaSetting(name, key, value);
    }

    /**
     * For the shared follow panels (follow-entity-field.js), which write through the editor they
     * are given: this Studio's config by a dotted path.
     * @param {string} path @returns {any}
     */
    _getConfigValue(path) {
        return path.split('.').reduce((/** @type {any} */ at, key) => at?.[key], this.config);
    }

    /**
     * Put a value over what is at a path (undefined takes the key out), in one commit. An area
     * left with no setting goes, and so does an empty `layout.areas`.
     * @param {string} path @param {any} value
     */
    _setConfigExact(path, value) {
        const keys = path.split('.');
        const next = structuredClone(this.config ?? {});
        /** @type {any} */
        let at = next;
        for (const key of keys.slice(0, -1)) {
            if (!at[key] || typeof at[key] !== 'object') at[key] = {};
            at = at[key];
        }
        const last = keys[keys.length - 1];
        if (value === undefined) delete at[last]; else at[last] = value;
        const areas = next.layout?.areas;
        if (areas) {
            for (const [name, settings] of Object.entries(areas)) if (!settings || !Object.keys(settings).length) delete areas[name];
            if (!Object.keys(areas).length) delete next.layout.areas;
        }
        this._commit(next);
    }

    /** (the follow panels ask what a setting takes: a layout's settings are not in a card schema's form) */
    _getSchemaForPath() {
        return null;
    }

    /** Merge one per-area surface setting (empty value removes the key / area). */
    _setAreaSetting(name, key, value) {
        const layout = this.config?.layout ?? {};
        const areas  = { ...(layout.areas ?? {}) };
        const s      = { ...(areas[name] ?? {}) };
        if (value == null || value === '') delete s[key];
        else s[key] = value;
        if (Object.keys(s).length > 0) areas[name] = s;
        else delete areas[name];
        this._commit({ ...this.config, layout: { ...layout, areas } });
    }

    _onLayoutSettingsChanged(ev) {
        ev.stopPropagation();
        this._commit({ ...this.config, layout: ev.detail.layout });
    }

    _onAreaCardsChanged(ev) {
        ev.stopPropagation();
        this._commit({ ...this.config, cards: ev.detail.cards });
    }

    _onAddCardToArea(ev) {
        ev.stopPropagation();
        this._addCard(ev.detail?.areaName);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Render
    // ─────────────────────────────────────────────────────────────────────────

    render() {
        const cards = this.config?.cards ?? [];
        const activeIdx = this._cardIndexFromTab();
        return html`
            <ha-dialog
                open
                .preventScrimClose=${this._changed}
                @keydown=${this._escapeFirst}
                @closed=${this._onDialogClosed}
                flexcontent
                header-title="Layout Studio">
                <!-- (its own close button: the dialog's closes at once, with no way to ask first) -->
                <ha-icon-button slot="headerNavigationIcon" data-action="close" .label=${'Close'} @click=${() => this._leave()}>
                    <ha-icon icon="mdi:close"></ha-icon>
                </ha-icon-button>

                <div class="dialog-content">
                    <div class="studio-layout">
                        <!-- Left: config tabs -->
                        <div class="config-panel">
                            <ha-tab-group @wa-tab-show=${this._handleTabChange}>
                                <ha-tab-group-tab value="starters" ?active=${this._activeTab === 'starters'}>
                                    <ha-icon icon="mdi:rocket-launch-outline"></ha-icon>
                                    Starters
                                </ha-tab-group-tab>
                                <ha-tab-group-tab value="layout" ?active=${this._activeTab === 'layout'} ?disabled=${!!this._trying}>
                                    <ha-icon icon="mdi:grid"></ha-icon>
                                    Layout
                                </ha-tab-group-tab>
                                ${cards.map((c, i) => html`
                                    <ha-tab-group-tab value="card-${i}" ?active=${this._activeTab === `card-${i}`} ?disabled=${!!this._trying}>
                                        <ha-icon icon="mdi:card-outline"></ha-icon>
                                        ${i + 1}: ${(c.type ?? 'card').replace('custom:', '')}
                                    </ha-tab-group-tab>
                                `)}
                                <ha-tab-group-tab value="yaml" ?active=${this._activeTab === 'yaml'} ?disabled=${!!this._trying}>
                                    <ha-icon icon="mdi:code-braces"></ha-icon>
                                    YAML
                                </ha-tab-group-tab>
                            </ha-tab-group>

                            <div class="tab-content">
                                ${this._activeTab === 'starters' ? renderStartersTab(this)
                                : this._activeTab === 'layout' ? this._renderLayoutTab()
                                : this._activeTab === 'yaml'   ? this._renderYamlTab()
                                : this._renderCardTab(activeIdx)}
                            </div>
                        </div>

                        <!-- Right: live preview canvas + overlay. Cards are added per
                             area via the overlay's area tools, so there's no global
                             "add card" here. -->
                        <div class="preview-panel">
                            ${this._ownConsole && !this._trying ? html`
                                <div class="preview-bar">
                                    <ha-switch data-action="edit-areas" .checked=${this._editing}
                                        @change=${(/** @type {Event} */ e) => { this._editAreas = /** @type {any} */ (e.target).checked === true; }}>Edit areas</ha-switch>
                                </div>` : nothing}
                            <div class="preview-container">
                                <div id="canvas" class="canvas"></div>
                                ${this._renderPieceMarks()}
                            </div>
                        </div>
                    </div>
                </div>

                <ha-dialog-footer slot="footer">
                    <ha-button slot="secondaryAction" appearance="plain" data-action="cancel" @click=${() => this._leave()}>
                        Cancel
                    </ha-button>
                    <ha-button slot="primaryAction" variant="brand" ?disabled=${!!this._trying} @click=${this._handleSave}>
                        <ha-icon icon="mdi:check" slot="start"></ha-icon>
                        Save
                    </ha-button>
                </ha-dialog-footer>
            </ha-dialog>
        `;
    }

    _renderLayoutTab() {
        const layout = this.config?.layout ?? {};
        const setLayout = (key, value) => {
            const l = { ...layout };
            if (value == null || value === '') delete l[key];
            else l[key] = value;
            this._commit({ ...this.config, layout: l });
        };
        return html`
            <div class="layout-tab">
                <div class="hint">Drag the handles on the canvas to size tracks, draw areas, and use each
                    area's tools for backgrounds &amp; cards.</div>
                <lcards-form-section
                    header="Grid settings"
                    description="Spacing and sizing for the whole grid"
                    icon="mdi:cog"
                    ?expanded=${true}
                    ?outlined=${true}
                    headerLevel="4">
                    <div class="grid2">
                        <label>Gap</label>
                        <ha-input .value=${layout['grid-gap'] ?? layout.gap ?? ''} placeholder="5px"
                            @change=${(e) => setLayout('grid-gap', e.target.value || undefined)}></ha-input>
                        <label>Height</label>
                        <ha-input .value=${layout.height ?? ''} placeholder="100%"
                            @change=${(e) => setLayout('height', e.target.value || undefined)}></ha-input>
                        <label>Card margin</label>
                        <ha-input .value=${layout.card_margin ?? ''} placeholder="none"
                            @change=${(e) => setLayout('card_margin', e.target.value || undefined)}></ha-input>
                        <label>Card overflow</label>
                        <ha-selector .hass=${this.hass}
                            .selector=${{ select: { mode: 'dropdown', options: OVERFLOW_OPTIONS } }}
                            .value=${layout.card_overflow ?? 'visible'}
                            @value-changed=${(e) => setLayout('card_overflow', e.detail.value === 'visible' ? undefined : e.detail.value)}></ha-selector>
                        <label>Padding</label>
                        <ha-input .value=${layout.padding ?? ''} placeholder="none"
                            @change=${(e) => setLayout('padding', e.target.value || undefined)}></ha-input>
                        <label>Margin</label>
                        <ha-input .value=${layout.margin ?? ''} placeholder="none"
                            @change=${(e) => setLayout('margin', e.target.value || undefined)}></ha-input>
                    </div>
                    <ha-selector .hass=${this.hass} .label=${'Scroll inside the card'} .value=${layout.scroll === true} .required=${false} data-layout-field="scroll"
                        .helper=${'Cells that do not fit are reached by a swipe, and a mark at each edge says how many are past it. Give the tracks a least size, such as minmax(72px, 1fr), or they shrink to fit. Off while the areas are edited.'}
                        .selector=${{ boolean: {} }}
                        @value-changed=${(/** @type {CustomEvent} */ e) => { e.stopPropagation(); setLayout('scroll', e.detail?.value === true ? true : undefined); }}></ha-selector>
                    <ha-selector .hass=${this.hass} .label=${'Glide when an area opens or closes'} .value=${layout.glide_changes !== false} .required=${false} data-layout-field="glide_changes"
                        .helper=${'Its row or column grows or shrinks. Off: it changes at once, for areas that swap two states of one thing.'}
                        .selector=${{ boolean: {} }}
                        @value-changed=${(/** @type {CustomEvent} */ e) => { e.stopPropagation(); setLayout('glide_changes', e.detail?.value === false ? false : undefined); }}></ha-selector>
                </lcards-form-section>
                <lcards-form-section
                    header="Console"
                    description="The console whose keys this layout's areas follow, and when they go back to their defaults"
                    icon="mdi:tune-variant"
                    ?expanded=${!!(this.config?.console || this.config?.reset_after)}
                    ?outlined=${true}
                    headerLevel="4"
                    data-section="console">
                    <ha-selector .hass=${this.hass} .label=${'Console'} .value=${this.config?.console ?? ''} .required=${false} data-layout-field="console"
                        .helper=${'The id of a console, such as weather. An area shown by a key with no console of its own reads this one.'}
                        .selector=${{ text: {} }}
                        @value-changed=${(/** @type {CustomEvent} */ e) => { e.stopPropagation(); this._setConfigExact('console', cleanConsoleId(String(e.detail?.value ?? '')) || undefined); }}></ha-selector>
                    <ha-selector .hass=${this.hass} .label=${'Reset after'} .value=${this.config?.reset_after} .required=${false} data-layout-field="reset_after"
                        .helper=${'Seconds without a touch on the layout until the keys its areas follow go back to their defaults: drawers opened by hand close again. Empty: they stay as they were left.'}
                        .selector=${{ number: { min: 1, max: 86400, step: 1, mode: 'box', unit_of_measurement: 's' } }}
                        @value-changed=${(/** @type {CustomEvent} */ e) => { e.stopPropagation(); const v = Number(e.detail?.value); this._setConfigExact('reset_after', Number.isFinite(v) && v >= 1 ? v : undefined); }}></ha-selector>
                </lcards-form-section>
                ${renderEntranceSettings({
                    layout, hass: this.hass, areas: parseLayoutConfig(layout).areas, headerLevel: '4',
                    onChange: (entrance) => setLayout('entrance', entrance),
                    cards: this.config?.cards ?? [],
                    rects: /** @type {any} */ (this._overlayEl)?._cells?.length ? /** @type {any} */ (this._overlayEl).entranceRects() : null,
                    onOrderChange: ({ areaSettings, cards }) => {
                        const l = { ...layout };
                        if (areaSettings) l.areas = areaSettings; else delete l.areas;
                        this._commit({ ...this.config, layout: l, cards });
                    },
                    onAreaHighlight: (key, pulse) => /** @type {any} */ (this._overlayEl)?.highlightArea?.(key, { pulse }),
                    onPlay: () => /** @type {any} */ (this._previewEl)?.playEntrance?.(),
                })}
            </div>
        `;
    }

    _renderCardTab(i) {
        const card = this.config?.cards?.[i];
        if (i == null || !card) return html`<div class="hint">Select a card tab, or add a card.</div>`;
        const vl = card.view_layout ?? {};
        const { view_layout, ...cardOnly } = card;
        const areaNames = getAreaNames(parseLayoutConfig(this.config?.layout).areas);
        const areaOptions = [{ value: '', label: '(none)' }, ...areaNames.map(n => ({ value: n, label: n }))];
        const areaName = vl['grid-area'];

        return html`
            <div class="card-tab">
                <lcards-form-section
                    header="Card placement"
                    description="Where this card sits and how it fills its area"
                    icon="mdi:card-outline"
                    ?expanded=${true}
                    ?outlined=${true}
                    headerLevel="4">
                    <div class="ct-remove">
                        <ha-button variant="danger" appearance="plain" @click=${() => this._removeCard(i)}>
                            <ha-icon icon="mdi:delete-outline" slot="start"></ha-icon>Remove card
                        </ha-button>
                    </div>
                    <div class="grid2">
                        <label>Area</label>
                        <ha-selector .hass=${this.hass}
                            .selector=${{ select: { mode: 'dropdown', options: areaOptions } }}
                            .value=${vl['grid-area'] ?? ''}
                            @value-changed=${(e) => this._setPlacement(i, 'grid-area', e.detail.value || undefined)}></ha-selector>
                        <label>Align ↕</label>
                        <ha-selector .hass=${this.hass}
                            .selector=${{ select: { mode: 'dropdown', options: ALIGN_V_OPTIONS } }}
                            .value=${vl['align-self'] ?? vl['place-self'] ?? 'stretch'}
                            @value-changed=${(e) => this._setAlignment(i, e.detail.value, vl['justify-self'] ?? vl['place-self'] ?? 'stretch')}></ha-selector>
                        <label>Align ↔</label>
                        <ha-selector .hass=${this.hass}
                            .selector=${{ select: { mode: 'dropdown', options: ALIGN_H_OPTIONS } }}
                            .value=${vl['justify-self'] ?? vl['place-self'] ?? 'stretch'}
                            @value-changed=${(e) => this._setAlignment(i, vl['align-self'] ?? vl['place-self'] ?? 'stretch', e.detail.value)}></ha-selector>
                        <label>Margin</label>
                        <ha-input .value=${vl.margin ?? ''} placeholder=${this.config?.layout?.card_margin ?? 'none'}
                            @change=${(e) => this._setPlacement(i, 'margin', e.target.value || undefined)}></ha-input>
                        <label>Overflow X</label>
                        <ha-selector .hass=${this.hass}
                            .selector=${{ select: { mode: 'dropdown', options: OVERFLOW_OPTIONS } }}
                            .value=${vl['overflow-x'] ?? vl.overflow ?? 'visible'}
                            @value-changed=${(e) => this._setOverflow(i, e.detail.value, vl['overflow-y'] ?? vl.overflow ?? 'visible')}></ha-selector>
                        <label>Overflow Y</label>
                        <ha-selector .hass=${this.hass}
                            .selector=${{ select: { mode: 'dropdown', options: OVERFLOW_OPTIONS } }}
                            .value=${vl['overflow-y'] ?? vl.overflow ?? 'visible'}
                            @value-changed=${(e) => this._setOverflow(i, vl['overflow-x'] ?? vl.overflow ?? 'visible', e.detail.value)}></ha-selector>
                    </div>
                </lcards-form-section>

                ${this.config?.layout?.scroll === true ? this._renderIntoViewSection(i, vl) : nothing}
                ${areaName ? this._renderAreaShownSection(areaName) : nothing}
                ${areaName ? this._renderAreaStyleSection(areaName) : nothing}

                <div class="card-editor-host">
                    <hui-card-element-editor
                        .hass=${this.hass}
                        .lovelace=${this._childLovelace()}
                        .value=${cardOnly}
                        @config-changed=${(e) => this._onChildConfigChanged(i, e)}
                    ></hui-card-element-editor>
                </div>
            </div>
        `;
    }

    /**
     * When the card's area shows (`layout.areas.<name>.visible`): always, never, or while a
     * console key or an entity meets a condition (a drawer). The condition is the shared panel
     * of an on/off setting that follows.
     * @param {string} name
     */
    _renderAreaShownSection(name) {
        const path = `layout.areas.${name}.visible`;
        const value = this.config?.layout?.areas?.[name]?.visible;
        const follows = !!value && typeof value === 'object' && !!value.when;
        const mode = follows ? 'when' : value === false ? 'never' : 'always';
        const pick = (/** @type {string} */ to) => {
            if (!to || to === mode) return;
            if (to === 'always') this._setConfigExact(path, undefined);
            else if (to === 'never') this._setConfigExact(path, false);
            // (a drawer: open while its own key is on, closed until something writes it; the panel's
            // unlink puts back what the setting held before)
            else { rememberPlain(this, path); this._setConfigExact(path, { when: { key: `drawer.${name}`, state: true, default: false } }); }
        };
        return html`
            <lcards-form-section
                header="Area shown"
                description=${`When area "${name}" shows. While it does not, its track closes and the other areas take the room.`}
                icon="mdi:eye-outline"
                ?expanded=${mode !== 'always'}
                ?outlined=${true}
                headerLevel="4"
                data-area-shown=${name}>
                <ha-selector .hass=${this.hass} .label=${'Shown'} .value=${mode} .required=${false} data-area-visible=${name}
                    .helper=${mode === 'when' ? 'A button with the action Console key that toggles the same key opens and closes it.' : ''}
                    .selector=${{ select: { mode: 'dropdown', options: [
                        { value: 'always', label: 'Always' },
                        { value: 'when', label: 'While a condition holds (a drawer)' },
                        { value: 'never', label: 'Never' }
                    ] } }}
                    @value-changed=${(/** @type {CustomEvent} */ e) => { e.stopPropagation(); pick(e.detail?.value); }}></ha-selector>
                ${follows ? renderWhenPanel(this, path, value, 'Shown') : nothing}
            </lcards-form-section>
        `;
    }

    /**
     * In a layout that scrolls: when the grid moves to this card by itself
     * (`view_layout.scroll_into_view`): never, or when a console key or an entity meets a condition.
     * @param {number} i
     * @param {any} vl - the card's view_layout
     */
    _renderIntoViewSection(i, vl) {
        const path = `cards.${i}.view_layout.scroll_into_view`;
        const value = vl.scroll_into_view;
        const follows = !!value && typeof value === 'object' && !!value.when;
        return html`
            <lcards-form-section
                header="Scroll into view"
                description="When the grid scrolls to this card by itself, as to the tile of the selected item"
                icon="mdi:arrow-expand-horizontal"
                ?expanded=${follows}
                ?outlined=${true}
                headerLevel="4"
                data-into-view=${i}>
                <ha-selector .hass=${this.hass} .label=${'Comes into view'} .value=${follows ? 'when' : 'never'} .required=${false} data-into-view-mode=${i}
                    .selector=${{ select: { mode: 'dropdown', options: [
                        { value: 'never', label: 'Only when scrolled to' },
                        { value: 'when', label: 'When a condition starts to hold' }
                    ] } }}
                    @value-changed=${(/** @type {CustomEvent} */ e) => {
                        e.stopPropagation();
                        const to = e.detail?.value;
                        if (to === 'never' && follows) this._setPlacement(i, 'scroll_into_view', undefined);
                        else if (to === 'when' && !follows) { rememberPlain(this, path); this._setPlacement(i, 'scroll_into_view', { when: { key: 'selected', state: `item_${i + 1}` } }); }
                    }}></ha-selector>
                ${follows ? renderWhenPanel(this, path, value, 'Comes into view') : nothing}
            </lcards-form-section>
        `;
    }

    /** Per-area surface settings (background / border) for the card's area — the
     *  same options the overlay's area tool offers in layout mode. */
    _renderAreaStyleSection(name) {
        const s = this.config?.layout?.areas?.[name] ?? {};
        const set = (key, value) => this._setAreaSetting(name, key, value);
        return html`
            <lcards-form-section
                header="Area background"
                description=${`Backing surface for area "${name}" (shows even when empty)`}
                icon="mdi:palette"
                ?outlined=${true}
                headerLevel="4">
                <div class="grid2">
                    <label>Background</label>
                    <lcards-color-picker .hass=${this.hass} .value=${s.background ?? ''}
                        ?showPreview=${true} ?showBuilder=${true}
                        @value-changed=${(e) => set('background', e.detail.value || undefined)}></lcards-color-picker>
                    <label>Image</label>
                    <ha-input .value=${s['background-image'] ?? ''} placeholder="url(...) or linear-gradient(...)"
                        @change=${(e) => set('background-image', e.target.value || undefined)}></ha-input>
                    ${s['background-image'] ? html`
                        <label>Fit</label>
                        <ha-selector .hass=${this.hass} .selector=${{ select: { mode: 'dropdown', options: BG_SIZE_OPTIONS } }}
                            .value=${s['background-size'] ?? 'cover'}
                            @value-changed=${(e) => set('background-size', e.detail.value === 'cover' ? undefined : e.detail.value)}></ha-selector>
                        <label>Position</label>
                        <ha-selector .hass=${this.hass} .selector=${{ select: { mode: 'dropdown', options: BG_POSITION_OPTIONS } }}
                            .value=${s['background-position'] ?? 'center'}
                            @value-changed=${(e) => set('background-position', e.detail.value === 'center' ? undefined : e.detail.value)}></ha-selector>
                        <label>Repeat</label>
                        <ha-selector .hass=${this.hass} .selector=${{ select: { mode: 'dropdown', options: BG_REPEAT_OPTIONS } }}
                            .value=${s['background-repeat'] ?? 'no-repeat'}
                            @value-changed=${(e) => set('background-repeat', e.detail.value === 'no-repeat' ? undefined : e.detail.value)}></ha-selector>
                    ` : nothing}
                    <label>Border</label>
                    <ha-selector .hass=${this.hass} .selector=${{ select: { mode: 'dropdown', options: BORDER_STYLE_OPTIONS } }}
                        .value=${s['border-style'] ?? 'none'}
                        @value-changed=${(e) => set('border-style', e.detail.value === 'none' ? undefined : e.detail.value)}></ha-selector>
                    ${whenHolds(AREA_BORDER_DRAWS, (k) => s[k]) ? html`
                        <label>Border width</label>
                        <ha-input .value=${s['border-width'] ?? ''} placeholder="2px"
                            @change=${(e) => set('border-width', e.target.value || undefined)}></ha-input>
                        <label>Border color</label>
                        <lcards-color-picker .hass=${this.hass} .value=${s['border-color'] ?? ''}
                            ?showPreview=${true} ?showBuilder=${true}
                            @value-changed=${(e) => set('border-color', e.detail.value || undefined)}></lcards-color-picker>
                    ` : nothing}
                    <label>Radius</label>
                    <ha-input .value=${s['border-radius'] ?? ''} placeholder="0"
                        @change=${(e) => set('border-radius', e.target.value || undefined)}></ha-input>
                </div>
            </lcards-form-section>
        `;
    }

    _renderYamlTab() {
        return html`
            <div class="yaml-tab">
                <lcards-studio-yaml-tab
                    .hass=${this.hass}
                    .config=${this.config ?? {}}
                    .schema=${this.target === 'view' ? layoutViewSchema : layoutCardSchema}
                    cardType=${this.target === 'view' ? 'layout-view' : 'layout-card'}
                    @yaml-config-changed=${(e) => this._commit(e.detail.config)}>
                </lcards-studio-yaml-tab>
            </div>
        `;
    }

    _handleTabChange(e) {
        const value = e.target?.activeTab?.getAttribute('value');
        if (value != null) {
            this._activeTab = value;
            this.requestUpdate();
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Card actions
    // ─────────────────────────────────────────────────────────────────────────

    _setPlacement(i, key, value) {
        const cards = [...(this.config?.cards ?? [])];
        const card = cards[i];
        if (!card) return;
        const vl = { ...(card.view_layout ?? {}) };
        if (value == null || value === '') delete vl[key];
        else vl[key] = value;
        cards[i] = { ...card, view_layout: vl };
        this._commit({ ...this.config, cards });
    }

    _setAlignment(i, v, h) {
        const cards = [...(this.config?.cards ?? [])];
        const card = cards[i];
        if (!card) return;
        const vl = { ...(card.view_layout ?? {}) };
        delete vl['place-self'];
        delete vl['align-self'];
        delete vl['justify-self'];
        if (v === h) {
            if (v !== 'stretch') vl['place-self'] = v;
        } else {
            if (v !== 'stretch') vl['align-self']   = v;
            if (h !== 'stretch') vl['justify-self'] = h;
        }
        cards[i] = { ...card, view_layout: vl };
        this._commit({ ...this.config, cards });
    }

    _setOverflow(i, ox, oy) {
        const cards = [...(this.config?.cards ?? [])];
        const card = cards[i];
        if (!card) return;
        const vl = { ...(card.view_layout ?? {}) };
        delete vl['overflow'];
        delete vl['overflow-x'];
        delete vl['overflow-y'];
        if (ox === oy) {
            if (ox !== 'visible') vl['overflow'] = ox;
        } else {
            if (ox !== 'visible') vl['overflow-x'] = ox;
            if (oy !== 'visible') vl['overflow-y'] = oy;
        }
        cards[i] = { ...card, view_layout: vl };
        this._commit({ ...this.config, cards });
    }

    _onChildConfigChanged(i, ev) {
        ev.stopPropagation();
        const cfg = ev.detail?.config ?? ev.detail?.value;
        if (!cfg?.type) return;
        const cards = this.config?.cards;
        if (!cards?.[i]) return;
        const vl = cards[i].view_layout;
        cards[i] = vl ? { ...cfg, view_layout: vl } : { ...cfg };
        this._commitQuiet();
    }

    async _removeCard(i) {
        const card = this.config?.cards?.[i];
        const label = (card?.type ?? 'card').replace('custom:', '');
        const ok = await showConfirmDeleteDialog({
            title: 'Remove card?',
            message: `Remove the "${label}" card from this layout? Cancel the studio to get it back.`,
            confirmText: 'Remove',
        });
        if (!ok) return;
        const cards = [...(this.config?.cards ?? [])];
        cards.splice(i, 1);
        this._activeTab = cards.length ? `card-${Math.min(i, cards.length - 1)}` : 'layout';
        this._commit({ ...this.config, cards });
    }

    _addCard(areaName) {
        this._openCardPicker((picked) => {
            const view_layout = areaName ? { 'grid-area': areaName } : null;
            const card = view_layout ? { ...picked, view_layout } : { ...picked };
            const cards = [...(this.config?.cards ?? []), card];
            this._activeTab = `card-${cards.length - 1}`;
            this._commit({ ...this.config, cards });
        });
    }

    // ─── HA child picker (element editing is inline; only the picker is a dialog) ──

    _childLovelace() {
        return { views: [{ title: 'Home', path: 'home', cards: [] }] };
    }

    async _openCardPicker(onPick) {
        if (!customElements.get('hui-card-picker')) {
            // HA only registers its card picker after its create-card dialog has been
            // opened once. We can't reliably trigger that load ourselves, so guide
            // the user to prime it (same limitation as the elbow/MSD editors).
            showInfoDialog({
                title: 'Card picker not ready',
                message: 'Home Assistant hasn’t loaded its card picker yet. On any dashboard, '
                    + 'click “Add card” once (you can cancel it), then come back and try again.',
            });
            return;
        }
        this._pickerDialog?.remove();
        const dialog = document.createElement('ha-dialog');
        dialog.headerTitle = 'Select a card';
        this._pickerDialog = dialog;
        mountDialogNearHomeAssistant(dialog, this);
        dialog.open = true;
        await dialog.updateComplete;

        const picker = document.createElement('hui-card-picker');
        picker.hass = this.hass;
        picker.lovelace = this._childLovelace();
        picker.style.cssText = 'padding:24px; display:block;';
        dialog.appendChild(picker);
        await new Promise(r => setTimeout(r, 80));
        picker.requestUpdate?.();

        picker.addEventListener('config-changed', (e) => {
            const selected = e.detail?.config;
            dialog.open = false;
            if (selected) onPick(JSON.parse(JSON.stringify(selected)));
        });
        onDialogClosed(dialog, () => {
            dialog.remove();
            if (this._pickerDialog === dialog) this._pickerDialog = null;
        });
    }

    _handleSave() {
        if (this._handled || this._trying) return;
        this._handled = true;
        this._declareConsoles();
        this.dispatchEvent(new CustomEvent('config-changed', {
            detail: { config: this._workingConfig, saved: true }, bubbles: true, composed: true,
        }));
        this._handleClose();
    }

    /**
     * Only the dialog's own `closed` cancels; closes bubbling from pickers and
     * selects inside it must not close the studio (or reach the card editor).
     * @param {Event} e
     * @private
     */
    _onDialogClosed(e) {
        e.stopPropagation();
        if (e.target === e.currentTarget) this._handleCancel();
    }

    /** Whether closing without Save would lose something: a changed layout, or answers typed for a starter */
    get _changed() {
        return !this._handled && (!!this._trying || (JSON.stringify(this._starterAnswers) !== this._answersAtOpen && Object.values(this._starterAnswers).some((a) => Object.keys(a).length))
            || JSON.stringify(this._workingConfig) !== JSON.stringify(this._initialConfig));
    }

    /**
     * Escape with something to lose asks first (`preventScrimClose` keeps Home Assistant's dialog open for it,
     * and for a click beside the dialog). A menu, a picker or a dialog over this one keeps its own Escape.
     * @param {KeyboardEvent} e
     * @private
     */
    async _onDialogKeydown(e) {
        if (e.key !== 'Escape' || !this._changed || this._asking) return;
        const own = /** @type {any} */ (e.currentTarget);
        const path = /** @type {any[]} */ (e.composedPath());
        const inside = path.slice(0, path.indexOf(own)).filter((n) => n.getRootNode?.() !== own.shadowRoot);
        if (this._pickerDialog?.open || inside.some((n) => /^(ha|wa)-(dialog|dropdown|popup|popover|select|bottom-sheet|generic-picker)$/i.test(n.tagName ?? '') && (n.open || n.active || n._opened))) return;
        e.preventDefault();
        e.stopPropagation();
        await this._leave();
    }

    /**
     * Leave without saving: Cancel, the close button in the header, and Escape. With something to
     * lose it asks first, whichever way was taken (Cancel and the close button left at once before
     * 2026-12-31, and a whole layout's changes went with one click).
     * @returns {Promise<boolean>} whether the Studio was left
     * @private
     */
    async _leave() {
        if (this._handled) return true;
        if (this._asking) return false;
        if (this._changed) {
            this._asking = true;
            const leave = await showConfirmDialog({
                title: 'Leave without saving?',
                message: 'What you changed in the Layout Studio is not saved yet.',
                confirmText: 'Leave', dismissText: 'Stay', destructive: true, startEl: this
            });
            this._asking = false;
            if (!leave) return false;
        }
        this._handleCancel();
        return true;
    }

    _handleCancel() {
        if (this._handled) return;
        this._handled = true;
        // Restore initial config so the card isn't left with any intermediate state
        this.dispatchEvent(new CustomEvent('config-changed', {
            detail: { config: this._initialConfig }, bubbles: true, composed: true,
        }));
        this._handleClose();
    }

    _handleClose() {
        this.dispatchEvent(new CustomEvent('closed', { bubbles: true, composed: true }));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Styles
    // ─────────────────────────────────────────────────────────────────────────

    static get styles() {
        return [
            editorStyles,
            studioDialogStyles,
            entranceSettingsStyles,
            messageStyles,
            starterGalleryStyles,
            css`
                :host { display: block; }

                /* Left config pane ~1/3, preview ~2/3. Explicit row so panels take the
                   full height and scroll internally rather than sizing to content. */
                .studio-layout {
                    grid-template-columns: 1fr 2fr;
                    grid-template-rows: minmax(0, 1fr);
                    min-height: 0;
                }

                ha-tab-group { flex-shrink: 0; }
                ha-tab-group-tab { flex-shrink: 0; white-space: nowrap; }

                /* Preview element wraps the interactive canvas (matches other studios:
                   padded panel + framed inner surface). */
                .preview-panel { overflow: hidden; min-height: 0; }
                .preview-container {
                    flex: 1;
                    min-height: 0;
                    padding: 16px;
                    background: var(--primary-background-color);
                    display: flex;
                }
                /* No fill behind the grid — the user's own cell/area backgrounds
                   (colors, gradients, images) must show as-is. The opaque
                   preview-container behind prevents anything bleeding through. */
                .canvas {
                    flex: 1;
                    position: relative;
                    min-height: 0;
                    border-radius: var(--ha-border-radius-lg, 12px);
                    border: var(--ha-border-width-sm, 1px) solid var(--divider-color);
                    overflow: hidden;
                }
                .canvas lcards-layout-card { display: block; width: 100%; height: 100%; }
                .canvas.dock-open { padding-right: var(--lcards-edit-dock-width, ${EDIT_DOCK_WIDTH}px); }
                @media (max-width: ${DOCK_SHEET_BREAKPOINT}px) {
                    .canvas.dock-open { padding-right: 0; }
                }

                .preview-bar { display: flex; justify-content: flex-end; padding: var(--ha-space-3) var(--ha-space-4) 0; background: var(--primary-background-color); }

                /* What a starter is applied with stays in sight under its questions (over the tab's own 16 px padding) */
                .starter-bar {
                    position: sticky;
                    bottom: calc(-1 * var(--ha-space-4));
                    z-index: 2;
                    margin: 0 calc(-1 * var(--ha-space-4)) calc(-1 * var(--ha-space-4));
                    padding: var(--ha-space-3) var(--ha-space-4);
                    background: var(--primary-background-color);
                    border-top: var(--ha-border-width-sm) solid var(--divider-color);
                }

                .tab-header { display: flex; margin-bottom: var(--ha-space-2); }
                .starter-fields { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--ha-space-3); }
                .starter-link { margin-bottom: var(--ha-space-3); }
                .starter-ticks { margin-bottom: var(--ha-space-3); }
                .starter-tick { display: flex; align-items: center; gap: var(--ha-space-3); padding: var(--ha-space-2) 0; border-bottom: var(--ha-border-width-sm) solid var(--divider-color); cursor: pointer; }
                .starter-tick input { width: 18px; height: 18px; margin: 0; accent-color: var(--primary-color); }
                .starter-tick .what { margin-inline-start: auto; color: var(--secondary-text-color); font-size: var(--ha-font-size-s); }
                .starter-places-note a { color: var(--primary-color); }
                .starter-sources { display: grid; gap: var(--ha-space-2); }
                .starter-chips { display: flex; flex-wrap: wrap; gap: var(--ha-space-2); }
                .starter-pieces { display: grid; gap: var(--ha-space-2); }
                .starter-pieces-head { margin-top: var(--ha-space-2); }
                .starter-piece { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: var(--ha-space-1); border-radius: var(--ha-border-radius-sm); outline: var(--ha-border-width-md) solid transparent; }
                .starter-piece.lit { outline-color: var(--primary-color); }
                /* The pieces of a console marked in the preview: a chip on each, the lit one outlined */
                .preview-container { position: relative; }
                .piece-marks { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
                .piece-chip { position: absolute; transform: translate(-50%, -50%); pointer-events: auto; white-space: nowrap; }
                .piece-box { position: absolute; box-sizing: border-box; border: var(--ha-border-width-md) solid var(--primary-color); border-radius: var(--ha-border-radius-sm); }
                .starter-detail lcards-message { display: block; margin-bottom: var(--ha-space-3); }

                .layout-tab { display: flex; flex-direction: column; gap: 12px; }
                .yaml-tab { display: flex; flex-direction: column; height: 100%; }
                .yaml-tab lcards-studio-yaml-tab { flex: 1; min-height: 0; }

                .card-tab { display: flex; flex-direction: column; gap: 14px; }
                .grid2 { display: grid; grid-template-columns: 92px 1fr; align-items: center; gap: 8px 10px; }
                .grid2 > label { font-size: var(--ha-font-size-s); color: var(--secondary-text-color); }
                .grid2 lcards-color-picker,
                .grid2 ha-input,
                .grid2 ha-selector { min-width: 0; }
                .inline2 { display: flex; gap: 6px; min-width: 0; }
                .inline2 ha-input,
                .inline2 ha-selector { flex: 1; min-width: 0; }
                .ct-remove { display: flex; justify-content: flex-end; margin-bottom: 8px; }
                
                .card-editor-host {
                    border-top: var(--ha-border-width-sm, 1px) solid var(--divider-color);
                    padding-top: 12px;
                }
            `,
        ];
    }
}

if (!customElements.get('lcards-layout-studio-dialog')) {
    customElements.define('lcards-layout-studio-dialog', LCARdSLayoutStudioDialog);
}
