/**
 * @fileoverview lcards-layout-card — a CSS Grid container card.
 *
 * The card version of `lcards-layout-view`: renders a CSS Grid and places its
 * own `cards: []` into named areas via per-card `view_layout`. Use it to build a
 * sub-grid inside a single area of an `lcards-layout-view` (or any view/stack).
 *
 * Schema mirrors the view:
 *
 *   type: custom:lcards-layout-card
 *   layout:
 *     grid-template-columns: "1fr 1fr"
 *     grid-template-rows: "auto auto"
 *     grid-template-areas: |
 *       "a b"
 *       "c c"
 *     grid-gap: "6px"
 *     areas: { ... }          # per-area surfaces (background/border/etc.)
 *   cards:
 *     - type: custom:lcards-button
 *       view_layout: { grid-area: a, place-self: center }
 *
 * Unlike the view, HA does NOT provide pre-built card elements to a card — we
 * build the children ourselves. They are wrapped in HA's `hui-card` so the
 * cards' native Visibility conditions and lifecycle keep working.
 *
 * Visual editing happens in the card's GUI editor (lcards-layout-card-editor),
 * not on the live dashboard — so this element renders read-only. The editor sets
 * the `editing` property to reserve the top/left gutter for the overlay's
 * row/column headers.
 */

import { renderPickerPicture, inCardPicker, fitPickerHost } from '../utils/picker-picture.js';
import { LitElement, html, css } from 'lit';
import { lcardsLog } from '../utils/lcards-logging.js';
import { uixThemeOptOut, restoreUixTheme } from '../utils/uix-theme.js';
import { loadChunk } from '../utils/update-notice.js';
import { visibilityPasses } from '../utils/visibility-conditions.js';
import { parseLayoutConfig, cellHeightDefinite, gridHeightIsDefinite, resolveVisibilityTracks, isAutoPlaced } from '../views/layout-grid-utils.js';
import {
    buildGridStyle,
    applyCardPlacement,
    applyGridItemHeight,
    renderAreaSurfaces,
    placeGridChildren,
    inFittedCell,
} from '../views/layout-render.js';

import { layoutCardSchema } from './schemas/layout-card-schema.js';
import { LayoutEntrance } from '../views/layout-entrance.js';
import { LayoutAreaTargets } from '../views/layout-area-targets.js';
import { LayoutAreaVisible, areaVisibleStyles } from '../views/layout-area-visible.js';
import { LayoutScroll, layoutScrollStyles } from '../views/layout-scroll.js';
import { handHassDown } from '../utils/hass-snapshot.js';

export class LCARdSLayoutCard extends LitElement {

    static CARD_TYPE = 'layout-card';

    static properties = {
        hass:     { attribute: false },
        editing:  { type: Boolean },   // set by the editor to reserve the overlay gutter
        preview:  { type: Boolean },   // set by hui-card in dashboard edit mode
        _config:  { state: true },
        _columns: { state: true },
        _rows:    { state: true },
        _areas:   { state: true },
        _gap:     { state: true },
    };

    constructor() {
        super();
        this._config   = {};
        this._columns  = ['1fr', '1fr'];
        this._rows     = ['1fr'];
        this._areas    = [['.', '.']];
        this._gap      = '5px';
        this.editing   = false;
        this.preview   = false;
        this._cardElements = [];
        /** Its cards are not made yet (_buildChildren) */
        this._buildWaits = false;
        /** Built in idle turns: how many of its cards are placed so far; null: all of them @type {number | null} */
        this._placeUpTo = null;
        /** @type {Promise<void> | null} its cards are being made */
        this._making = null;
        /** @type {MutationObserver | null} watches the closed area above for its opening */
        this._watchClosed = null;
        this._helpers  = null;
        /** @type {{ mql: MediaQueryList, handler: () => void }[]} */
        this._mediaQueryLists = [];
        // A child's hui-card fires a bubbling, composed `card-visibility-changed`
        // when it hides or shows itself: re-resolve the collapsed tracks.
        this._visibilityRaf = 0;
        this._onCardVisibilityChanged = () => {
            cancelAnimationFrame(this._visibilityRaf);
            this._visibilityRaf = requestAnimationFrame(() => this._applyVisibilityTracks());
        };
        this._entrance = new LayoutEntrance(this);
        /** The layout above plays this card's entrance at its cell's turn (holdEntrance()) */
        this._entranceHeld = false;
        this._areaTargets = new LayoutAreaTargets();
        // Areas that open and close by a console key or an entity (layout.areas.<area>.visible)
        this._areaVisible = new LayoutAreaVisible(() => this._onCardVisibilityChanged());
        // The grid scrolls inside the card, with marks at its edges (layout.scroll)
        this._scroll = new LayoutScroll();
    }

    connectedCallback() {
        super.connectedCallback();
        // Home Assistant's card picker shows a picture instead of the grid
        this._inPicker = inCardPicker(this);
        if (this._inPicker) fitPickerHost(this);
        this._setupMediaQueries();

        this.addEventListener('card-visibility-changed', this._onCardVisibilityChanged);
        // Shown (a view switch reconnects its cards): the cells come on in turn
        // (layout.entrance); not while a dashboard or the Layout Studio edits it
        if (!this._inPicker && !this.preview && !this.editing) {
            this._entrance.arm();
            if (this.hasUpdated) this._runEntrance();
        }
        if (this.hasUpdated) this._syncAreaTargets();
        if (this.hasUpdated) this._syncAreaVisible();
        if (this.hasUpdated) this._syncScroll();
        // (the layout above marks a closed area's cards right after it places them: a turn later it is known)
        if (this._buildPending()) queueMicrotask(() => { if (this.isConnected) this._settleBuild(); });
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        this._teardownMediaQueries();
        this.removeEventListener('card-visibility-changed', this._onCardVisibilityChanged);
        cancelAnimationFrame(this._visibilityRaf);
        this._entrance.cancel();
        this._entranceHeld = false;
        this._areaTargets.clear();
        this._areaVisible.clear();
        this._scroll.clear();
        this._watchClosed?.disconnect();
        this._watchClosed = null;
        buildLater.delete(this);
        this._parkCards();
    }

    /**
     * Leaving the page while it sits in a closed area: its cards come out of the grid. Home Assistant takes a
     * view off the page and puts it back (another view and back, a lost connection), and every card in it
     * connects again: it registers for rules, resolves its style and draws. On a console of drawers three
     * cards in four do that for nobody to see (778 cards, 173 showing, 2027-01-01), and it was most of the
     * pause before a view is drawn again. The cards stay made; they are placed again when the area opens or
     * in idle turns, as when they were first built (_settleBuild()).
     * @private
     */
    _parkCards() {
        const cards = this._cardElements ?? [];
        if (!cards.length || this._buildPending() || !this._closedAbove()) return;
        const grid = /** @type {HTMLElement | null} */ (this.renderRoot?.querySelector('#grid-root'));
        if (!grid) return;
        for (const el of cards) if (el.parentElement === grid) el.remove();
        this._placeUpTo = 0;
    }

    /** `layout.scroll`: the marks at the edges and the cards that come into view; not in the picker or the Layout Studio's grid editor. */
    _syncScroll() {
        const grid = /** @type {HTMLElement | null} */ (this.renderRoot?.querySelector('#grid-root'));
        this._scroll.sync(grid, this._cardElements ?? [], this._config?.cards ?? [], this._config?.console,
            this._config?.layout?.scroll === true && this.isConnected && !this._inPicker && !this.editing);
    }

    /** Follow what the areas' `visible` reads; every area is open in the picker, a preview and the Layout Studio. */
    _syncAreaVisible() {
        const live = this.isConnected && !this._inPicker && !this.preview && !this.editing;
        this._areaVisible.sync(this._config?.layout, this._config?.console, live);
        this._areaVisible.setReset(this, live ? this._config?.reset_after : 0, this._config?.reset_keys, this._config?.console);
    }

    /**
     * Areas with an `id` or `tags` as rule targets (layout-area-targets.js); none in
     * the card picker, a preview or the Layout Studio.
     * @private
     */
    _syncAreaTargets() {
        const grid = /** @type {HTMLElement | null} */ (this.renderRoot?.querySelector('#grid-root'));
        if (!grid || this._inPicker || this.preview || this.editing || !this.isConnected) { this._areaTargets.clear(); return; }
        this._areaTargets.sync(this._config?.layout, grid,
            () => (this._cardElements ?? []).map((el, i) => ({ el, area: this._config?.cards?.[i]?.view_layout?.['grid-area'] ?? null })));
    }

    /**
     * Play the entrance now (the Layout Studio's Play button), whatever `when` says
     * it played already.
     */
    /**
     * @param {Record<string, any> | null} [entrance] - an entrance to play in place of the layout's own (the Studio tries an answer)
     * @param {string[] | null} [only] - the ids of the cards to play it on (the others stay as they are)
     */
    playEntrance(entrance = null, only = null) {
        this._entranceHeld = false;
        this._entrance.arm({ force: true });
        this._runEntrance(entrance ? { ...(this._config?.layout ?? {}), entrance } : null, only);
    }

    /**
     * The layout above plays its entrance and this card has one of its own: it waits for its
     * cell's turn there (LayoutEntrance), so a console comes on piece after piece.
     */
    holdEntrance() {
        this._entranceHeld = true;
        this._entrance.cancel();
    }

    /**
     * Its cell's turn came (`play`), or the layout above stopped before it: it is simply there.
     * @param {boolean} play
     */
    releaseEntrance(play) {
        if (!this._entranceHeld) return;
        this._entranceHeld = false;
        if (play) this.shownAgain();
    }

    /**
     * Play the entrance (layout.entrance) once every child is in the grid.
     * @param {Record<string, any> | null} [layout] - in place of the layout's own config
     * @param {string[] | null} [only] - the ids of the cards to play it on
     * @private
     */
    _runEntrance(layout = null, only = null) {
        const grid = /** @type {HTMLElement | null} */ (this.renderRoot?.querySelector('#grid-root'));
        const cards = this._cardElements ?? [];
        if (!grid || !cards.length || cards.some((c) => c.parentElement !== grid)) return;
        // (the layout above plays it at this card's turn: it stays armed until then)
        if (this._entranceHeld) return;
        // (in a closed area nobody sees it come on: it stays armed for when the area opens, shownAgain())
        if (this._closedAbove()) return;
        if (only) {
            const chosen = cards.map((el, i) => ({ el, area: null, id: this._config?.cards?.[i]?.id })).filter((item) => only.includes(item.id));
            this._entrance.run(layout ?? this._config?.layout, chosen.map(({ el, area }) => ({ el, area })), grid);
            return;
        }
        const items = [
            ...[...grid.querySelectorAll(':scope > .area-surface')].map((el) => ({ el: /** @type {HTMLElement} */ (el), area: /** @type {HTMLElement} */ (el).dataset.area ?? null })),
            ...cards.map((el, i) => {
                const vl = this._config?.cards?.[i]?.view_layout ?? {};
                return { el, area: vl['grid-area'] ?? null, entrance: vl.entrance };
            }),
        ];
        this._entrance.run(layout ?? this._config?.layout, items, grid);
    }

    /**
     * Collapse the row or column of a hidden child (resolveVisibilityTracks, the
     * layout view's rule): a track goes to 0 when every child with a Visibility
     * condition that sits in it alone is hidden, and the `fr` tracks take the
     * space. Written on the grid node after Lit's own style, so it survives
     * re-renders (updated() calls it again). Every track is open while the
     * dashboard or the Layout Studio is editing.
     */
    _applyVisibilityTracks() {
        const grid = /** @type {HTMLElement | null} */ (this.renderRoot?.querySelector('#grid-root'));
        if (!grid) return;
        const closed = this._areaVisible.closed();
        const cards = (this._config?.cards ?? []).flatMap((cfg, i) => {
            const area = cfg?.view_layout?.['grid-area'];
            if (!area) return [];
            const conditional = !!cfg?.visibility?.length;
            const h = cfg.layout?.height;
            // a card in a closed area counts as one its Visibility conditions hide
            if (closed.has(area)) return [{ area, conditional: true, hidden: true, targetHeight: null }];
            return [{ area, conditional, hidden: conditional && !!this._cardElements?.[i]?.hidden, targetHeight: h && h !== 'auto' && h !== '100%' ? h : null }];
        });
        cards.push(...this._areaVisible.bare(closed, cards.map((c) => c.area)));
        if (!cards.some((c) => c.conditional) && !this._areaVisible.active && !this._areaVisible.pending) return;
        const active = this._activeGrid();
        const { rows, columns } = resolveVisibilityTracks(active, cards, !!(this.preview || this.editing));
        this._areaVisible.apply(grid, (this._cardElements ?? []).map((el, i) => ({ el, area: this._config?.cards?.[i]?.view_layout?.['grid-area'] })), closed, { rows, columns, areas: active.areas });
        grid.style.gridTemplateRows = rows.join(' ');
        grid.style.gridTemplateColumns = columns.join(' ');
        const opened = this._areaVisible.takeOpened();
        if (opened.length) this._areasOpened(opened);
    }

    /**
     * Areas of this layout opened: what is in them comes on as the layout does when it is shown.
     * A layout card in one of them is told that it shows again (shownAgain()), so its own cells
     * come on with its own entrance. The cells themselves play this layout's entrance only when
     * the layout does not glide its changes (`glide_changes: false`): with the glide an opening
     * area is uncovered already, and areas that only swap two states of one thing (a word for
     * another, a row lit or not) would play the effect at every change.
     * @param {string[]} areas
     * @private
     */
    _areasOpened(areas) {
        if (this._inPicker || this.preview || this.editing || !this.isConnected) return;
        const grid = /** @type {HTMLElement | null} */ (this.renderRoot?.querySelector('#grid-root'));
        const cards = this._cardElements ?? [];
        const inThem = cards.map((el, i) => ({ el, area: this._config?.cards?.[i]?.view_layout?.['grid-area'] ?? null, entrance: this._config?.cards?.[i]?.view_layout?.entrance }))
            .filter((item) => item.area && areas.includes(item.area) && item.el.parentElement === grid);
        if (grid && inThem.length && this._config?.layout?.entrance && this._config.layout.glide_changes === false) {
            this._entrance.arm();
            this._entrance.run(this._config.layout, [
                ...[...grid.querySelectorAll(':scope > .area-surface')].map((el) => ({ el: /** @type {HTMLElement} */ (el), area: /** @type {HTMLElement} */ (el).dataset.area ?? null })).filter((item) => item.area && areas.includes(item.area)),
                ...inThem,
            ], grid);
        }
        for (const { el } of inThem) layoutCardIn(el)?.shownAgain();
    }

    /**
     * The area this card sits in opened (the layout above says so): its cells come on again, and so
     * do those of the layout cards in its own open areas.
     */
    shownAgain() {
        if (this._inPicker || this.preview || this.editing || !this.isConnected) return;
        this._entrance.arm();
        this._runEntrance();
        const closed = this._areaVisible.closed();
        (this._cardElements ?? []).forEach((el, i) => {
            const area = this._config?.cards?.[i]?.view_layout?.['grid-area'];
            if (!area || !closed.has(area)) layoutCardIn(el)?.shownAgain();
        });
    }

    /** Re-render when a `layout.mediaquery` query starts or stops matching. */
    _setupMediaQueries() {
        this._teardownMediaQueries();
        if (!this.isConnected) return;
        for (const query of Object.keys(this._config?.layout?.mediaquery ?? {})) {
            try {
                const mql = window.matchMedia(query);
                const handler = () => this.requestUpdate();
                mql.addEventListener('change', handler);
                this._mediaQueryLists.push({ mql, handler });
            } catch { /* ignore invalid queries */ }
        }
    }

    _teardownMediaQueries() {
        for (const { mql, handler } of this._mediaQueryLists) mql.removeEventListener('change', handler);
        this._mediaQueryLists = [];
    }

    /**
     * The grid tracks, areas and gap to draw: the editor state, or with
     * `layout.mediaquery` overrides matching (as the layout view applies them)
     * the layout with those overrides merged in. The studio always edits the base.
     */
    _activeGrid() {
        const base = { columns: this._columns, rows: this._rows, areas: this._areas, gap: this._gap };
        const { mediaquery, ...layout } = this._config?.layout ?? {};
        if (!mediaquery || typeof mediaquery !== 'object' || this.editing) return base;
        let merged = null;
        for (const [query, override] of Object.entries(mediaquery)) {
            try {
                if (override && window.matchMedia(query).matches) merged = { ...(merged ?? layout), ...override };
            } catch { /* ignore invalid queries */ }
        }
        return merged ? parseLayoutConfig(merged) : base;
    }

    static getStubConfig() {
        return {
            layout: {
                'grid-template-columns': '1fr 1fr',
                'grid-template-rows': 'auto',
            },
            cards: [],
        };
    }

    static async getConfigElement() {
        // Editors load on demand (HA awaits getConfigElement), keeping them out of
        // the bundle every dashboard loads.
        await loadChunk(() => import('../editor/cards/lcards-layout-card-editor.js'));
        return document.createElement('lcards-layout-card-editor');
    }

    /** Register the config schema with CoreConfigManager (called from lcards.js). */
    static registerSchema() {
        const configManager = window.lcards?.core?.configManager;
        if (!configManager) {
            lcardsLog.error('[LCARdSLayoutCard] CoreConfigManager not available for schema registration');
            return;
        }
        configManager.registerCardSchema('layout-card', layoutCardSchema);
        lcardsLog.debug('[LCARdSLayoutCard] Schema registered with CoreConfigManager');
    }

    // ─────────────────────────────────────────────────────────────────────────
    // HA card interface
    // ─────────────────────────────────────────────────────────────────────────

    setConfig(config) {
        const next = JSON.parse(JSON.stringify(config ?? {}));
        const cardsChanged =
            JSON.stringify(next.cards ?? []) !== JSON.stringify(this._config?.cards ?? []);
        this._config = next;

        const { columns, rows, areas, gap } = parseLayoutConfig(this._config.layout);
        this._columns = columns;
        this._rows    = rows;
        this._areas   = areas;
        this._gap     = gap;
        this._setupMediaQueries();

        // Only rebuild child elements when the cards list actually changed — layout
        // edits (resize/areas) just re-place the existing children.
        if (cardsChanged || !this._cardElements?.length) {
            this._buildChildren();
        } else {
            this.requestUpdate();
            this.updateComplete.then(() => this._placeCards());
        }
    }

    set hass(hass) {
        this._hass = hass;
        this._areaVisible.setHass(hass);
        this._scroll.setHass(hass);
        this._propagateHass();
    }
    get hass() { return this._hass; }

    getCardSize() {
        return Math.max(1, this._rows.length);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Children
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Build the cards, now or later: later while the card sits in a closed area of a layout above
     * it (buildLater). Never while a dashboard or the Layout Studio edits it, where every area is open.
     */
    _buildChildren() {
        this._buildWaits = true;
        this._placeUpTo = null;
        if (this.isConnected) this._settleBuild();
        // (not placed yet: whether its area is closed is known once it is, connectedCallback)
    }

    /**
     * The closed area of a layout above that holds this card, however many layouts up: a layout card
     * in an open area of a closed drawer shows as little as the drawer.
     * @returns {Element | null}
     * @private
     */
    _closedAbove() {
        if (this.preview || this.editing || this._inPicker) return null;
        for (let el = /** @type {Element | null} */ (this); el;) {
            const closed = el.closest('[data-lcards-area-closed]');
            if (closed) return closed;
            const root = el.getRootNode();
            el = root instanceof ShadowRoot ? root.host : null;
        }
        return null;
    }

    /** Whether cards of it are still to be made or placed @returns {boolean} @private */
    _buildPending() {
        return this._buildWaits || this._placeUpTo !== null || !!this._making;
    }

    /** Build now where the card shows; where it does not, when its area opens or in idle turns @private */
    _settleBuild() {
        this._watchClosed?.disconnect();
        this._watchClosed = null;
        if (!this._buildPending()) { buildLater.delete(this); return; }
        const closed = this._closedAbove();
        if (!closed) { this._finishBuild(); return; }
        this._watchClosed = new MutationObserver(() => this._settleBuild());
        this._watchClosed.observe(closed, { attributes: true, attributeFilter: ['data-lcards-area-closed'] });
        buildLater.add(this);
        queueBuildLater(BUILD_LATER_AFTER_MS);
    }

    /** Everything that waited, at once: the card shows now */
    _finishBuild() {
        buildLater.delete(this);
        this._watchClosed?.disconnect();
        this._watchClosed = null;
        if (this._buildWaits) {
            this._buildWaits = false;
            this._buildChildrenNow();
            return;
        }
        const place = () => { if (this._placeUpTo !== null) { this._placeUpTo = null; this._placeCards(); } };
        if (this._making) this._making.then(place);
        else place();
    }

    /**
     * One step of building in idle turns: the first makes the cards (a wrapper each, nothing built in
     * it yet), each one after places a few more in the grid, where they build what they hold.
     * @returns {boolean} whether every card is placed
     */
    _buildStep() {
        if (this._buildWaits) {
            this._buildWaits = false;
            this._placeUpTo = 0;
            this._making = this._makeChildren().then(() => { this._making = null; });
            return false;
        }
        if (this._making) return false;
        if (this._placeUpTo === null) return true;
        this._placeUpTo += BUILD_LATER_STEP;
        if (this._placeUpTo >= (this._cardElements?.length ?? 0)) this._placeUpTo = null;
        this._placeCards();
        if (this._placeUpTo !== null) return false;
        this._watchClosed?.disconnect();
        this._watchClosed = null;
        return true;
    }

    /** Make a card element for each card of the config (not placed yet) @private */
    async _makeChildren() {
        if (!this._helpers && window.loadCardHelpers) {
            try { this._helpers = await window.loadCardHelpers(); } catch { /* ignore */ }
        }
        const cards = this._config?.cards ?? [];
        this._cardElements = cards.map((cfg) => this._createChild(cfg));
        this._propagateHass();
    }

    async _buildChildrenNow() {
        await this._makeChildren();
        this.requestUpdate();
        this.updateComplete.then(() => this._placeCards());
    }

    /**
     * Build a single child element. Prefer HA's `hui-card` wrapper so the card's
     * native Visibility conditions and lifecycle are honoured; fall back to a raw
     * card element (or error card) if hui-card isn't available.
     */
    _createChild(cardConfig) {
        try {
            if (customElements.get('hui-card')) {
                const el = document.createElement('hui-card');
                el.config = cardConfig;
                el.preview = this.preview;
                if (this._hass) handHassDown(el, this._hass);
                return el;
            }
            if (this._helpers?.createCardElement) {
                const el = this._helpers.createCardElement(cardConfig);
                el.preview = this.preview;
                if (this._hass) el.hass = this._hass;
                return el;
            }
            // Outside HA's frontend (docs live demos, the browser test harness) there is
            // neither: build a registered custom card directly.
            const tag = typeof cardConfig?.type === 'string' && cardConfig.type.startsWith('custom:') ? cardConfig.type.slice(7) : null;
            if (tag && customElements.get(tag)) {
                const el = /** @type {any} */ (document.createElement(tag));
                el.setConfig?.(cardConfig);
                el.preview = this.preview;
                // hui-card checks Visibility conditions; without it, this card does
                // (_applyFallbackVisibility, on every hass update)
                if (Array.isArray(cardConfig.visibility) && cardConfig.visibility.length) el._lcardsVisibility = cardConfig.visibility;
                if (this._hass) el.hass = this._hass;
                return el;
            }
        } catch (e) {
            lcardsLog.warn('[LCARdSLayoutCard] Failed to build child card', { error: e?.message });
        }
        const err = document.createElement('hui-error-card');
        try { err.setConfig?.({ type: 'error', error: 'Unable to build card', origConfig: cardConfig }); } catch { /* ignore */ }
        return err;
    }

    _propagateHass() {
        if (!this._hass) return;
        // (a hui-card takes a batch of state changes from Home Assistant itself: handHassDown)
        for (const el of this._cardElements ?? []) {
            try { handHassDown(el, this._hass); } catch { /* ignore */ }
        }
        this._applyFallbackVisibility();
    }

    /**
     * Outside Home Assistant's frontend (no hui-card: the docs, the browser test
     * harness) a child built directly carries its Visibility conditions here: hide it
     * as hui-card would (`hidden`, plus display none, since a card's own :host display
     * outranks the attribute), show every child while editing, and collapse its
     * track as for a hui-card child.
     */
    _applyFallbackVisibility() {
        let changed = false;
        for (const el of /** @type {any[]} */ (this._cardElements ?? [])) {
            if (!el?._lcardsVisibility) continue;
            const hide = !(this.preview || this.editing) && !visibilityPasses(el._lcardsVisibility, this._hass);
            if (!!el.hidden !== hide) {
                el.hidden = hide;
                el.style.display = hide ? 'none' : '';
                changed = true;
            }
        }
        if (changed) {
            cancelAnimationFrame(this._visibilityRaf);
            this._visibilityRaf = requestAnimationFrame(() => this._applyVisibilityTracks());
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Render / placement
    // ─────────────────────────────────────────────────────────────────────────

    updated(changed) {
        // Mirror the grid height onto the host. Default is 100% (fill the area),
        // but a percentage height collapses to 0 in a content-sized (minmax(0,auto))
        // grid row — so when the user sets layout.height: auto, the host must be
        // 'auto' too (not just #grid-root) or it contributes 0 to the row's
        // max-content and the whole card collapses.
        this.style.height = this._config?.layout?.height ?? '100%';

        // Like hui-stack-card: in edit mode, children stay visible even when their
        // Visibility conditions are not met.
        if (changed.has('preview')) {
            for (const el of this._cardElements ?? []) el.preview = this.preview;
        }
        if (changed.has('preview') || changed.has('editing')) this._applyFallbackVisibility();
        // (edited: every area is open, so cards that waited for theirs are built)
        if ((changed.has('preview') || changed.has('editing')) && this._buildPending()) this._settleBuild();
        if (changed.has('_config') || changed.has('preview') || changed.has('editing')) this._syncAreaVisible();

        // The parent grid's fitted-cell mark (inFittedCell) changed since the last
        // placement: applyCardPlacement asked for this update.
        const fitChanged = this._placedInFittedCell !== undefined && this._placedInFittedCell !== inFittedCell(this);
        if (fitChanged || changed.has('_config') || changed.has('_columns') || changed.has('_rows')
            || changed.has('_areas') || changed.has('_gap') || changed.has('editing')) {
            this._placeCards();
        }
        // Lit wrote the configured tracks back with the style attribute
        this._applyVisibilityTracks();
    }

    render() {
        if (this._inPicker) return renderPickerPicture('layout-card', 'A layout: the Bridge screen, a chart, readouts and rows of controls in an LCARS frame');
        const layout = this._config?.layout ?? {};
        const { columns, rows, areas, gap } = this._activeGrid();
        const gridStyle = buildGridStyle(layout, columns, rows, areas, gap, {
            // The layout studio sets `editing` while its grid editor is on the canvas.
            editMode: this.editing ? 'grid' : null,
            defaultHeight: '100%',
        });
        return html`<div id="grid-root" style="${gridStyle}"></div>`;
    }

    _placeCards() {
        const grid = /** @type {HTMLElement | null} */ (this.renderRoot?.querySelector('#grid-root'));
        if (!grid) return;
        // The card opts out of the theme's UIX card styles (utils/uix-theme.js); the
        // cards it holds keep them. Before they are attached: UIX reads the variable
        // when it styles a card.
        restoreUixTheme(grid, this);
        const layout       = this._config?.layout ?? {};
        const cardMargin   = layout.card_margin ?? null;
        const cardOverflow = layout.card_overflow ?? 'visible';

        const active = this._activeGrid();
        const surfaces = document.createDocumentFragment();
        renderAreaSurfaces(surfaces, layout, active.areas);
        // A % height (100% by default) is definite when this card's own cell is: a
        // layout card filling a fixed cell gives its fr and % rows a definite height.
        const height = layout.height ?? '100%';
        const gridDefinite = gridHeightIsDefinite(height)
            || (String(height).trim().endsWith('%') && inFittedCell(this));
        this._placedInFittedCell = inFittedCell(this);

        const autoRows = layout['grid-auto-rows'] ?? null;
        let autoIndex = 0;
        (this._cardElements ?? []).forEach((cardEl, i) => {
            const childCfg     = this._config?.cards?.[i];
            const viewLayout   = childCfg?.view_layout ?? {};
            const areaSettings = layout.areas?.[viewLayout['grid-area']] ?? {};
            const auto         = isAutoPlaced(viewLayout)
                ? { index: autoIndex++, columns: active.columns?.length ?? 1, autoRows } : null;
            const cellFits     = cellHeightDefinite(active.rows, active.areas, viewLayout, gridDefinite, auto);
            applyCardPlacement(cardEl, cardEl, viewLayout, cardMargin, cardOverflow, areaSettings, { cellFits });
            applyGridItemHeight(cardEl, childCfg);
        });
        // cards already in place stay put (no disconnect and reconnect, #409)
        // (built in idle turns: only the cards placed so far, _buildStep)
        placeGridChildren(grid, this._placeUpTo === null ? this._cardElements ?? [] : (this._cardElements ?? []).slice(0, this._placeUpTo), surfaces);
        this._applyVisibilityTracks();
        if (this.preview || this.editing) this._entrance.cancel();
        else this._runEntrance();
        this._syncAreaTargets();
        this._syncScroll();
    }

    static styles = [uixThemeOptOut, areaVisibleStyles, layoutScrollStyles, css`
        :host {
            display: block;
            position: relative;
            box-sizing: border-box;
            height: 100%;
        }
        #grid-root {
            display: grid;
            box-sizing: border-box;
            /* grid-template-* / gap / height set inline via buildGridStyle */
        }
        .area-surface {
            box-sizing: border-box;
            min-width: 0;
            min-height: 0;
            pointer-events: none;
            z-index: 0;
        }
    `];
}
/**
 * The layout card a grid item is or holds (Home Assistant wraps each card in a hui-card), if any.
 * @param {Element} el
 * @returns {any}
 */
function layoutCardIn(el) {
    return el.localName === 'lcards-layout-card' ? el : el.querySelector?.('lcards-layout-card') ?? null;
}

/**
 * Layout cards whose own cards are built later: a layout card in a closed area (a drawer, a view
 * of a deck) shows nothing, and building what is in it at load was most of what a console of
 * drawers cost to open (644 cards, 40 on the screen, 2026-12-31). Such a card builds when its
 * area opens, or here: a few cards at a time while the page has nothing else to do, so a drawer
 * is ready before it is first opened and the first frames belong to what shows.
 * @type {Set<LCARdSLayoutCard>}
 */
const buildLater = new Set();
/** @type {any} */
let buildLaterTimer = 0;
/** After the last card joined: the page's own load comes first, ms */
const BUILD_LATER_AFTER_MS = 1200;
/** How many cards a step places: a few, so no frame is long while the rest of the console is in use */
const BUILD_LATER_STEP = 3;

function buildNextLater() {
    buildLaterTimer = 0;
    const next = buildLater.values().next().value;
    if (!next) return;
    // a step: its cards are made, then a few of them are placed (what a placed card builds comes in the turns after)
    if (next._buildStep()) buildLater.delete(next);
    if (buildLater.size) requestAnimationFrame(() => queueBuildLater(0));
}

/** @param {number} after - ms to wait first */
function queueBuildLater(after) {
    clearTimeout(buildLaterTimer);
    buildLaterTimer = setTimeout(() => {
        const idle = /** @type {any} */ (window).requestIdleCallback;
        if (typeof idle === 'function') idle(buildNextLater, { timeout: 2000 });
        else buildNextLater();
    }, after);
}

