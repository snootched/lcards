/**
 * Layout areas that open and close. An area's `visible` (`layout.areas.<area>.visible`)
 * is `true`, `false` or `{ when: { ... } }` on a console key or an entity, the shape
 * every on/off setting takes. While it is off the area is closed: its cards and its
 * surface are not drawn, and its row or column collapses under the rule Home
 * Assistant's Visibility conditions already follow (resolveVisibilityTracks), so the
 * other tracks take the space. A console of drawers is a layout whose side areas
 * follow keys that buttons write.
 *
 * The tracks glide to their new sizes (not under reduced motion, and not for the
 * state the page opens in). A closing area's cards stay drawn until its track has
 * closed; an opening area's cards are drawn from the start. While its track moves an
 * area's cards keep their open size and are uncovered or covered by the moving edge
 * (areaWipe): text and charts in a drawer are not squeezed on the way.
 *
 * `reset_after` on the layout (seconds) returns every console key its areas follow (or the keys
 * `reset_keys` lists, and no others) to its
 * default once the layout has not been touched for that long: drawers opened by hand close
 * again, and a display on a wall goes back to its resting state.
 *
 * Shared by the layout view and the layout card. Every area is open while editing.
 */
import { css } from 'lit';
import { isWhenValue, resolveWhen, whenItems } from '../core/bindings/dynamic-values.js';
import { followsKey, consoleEntity } from '../core/bindings/follow-value.js';
import { prefersReducedMotion } from '../utils/reduced-motion.js';
import { getAreaBounds } from './layout-grid-utils.js';

/** What counts as a touch on the layout for `reset_after` */
const RESET_EVENTS = /** @type {const} */ (['pointerdown', 'keydown', 'wheel']);
/** On a card or surface of a closed area */
const CLOSED = 'data-lcards-area-closed';
/** On the grid while its tracks glide */
const MOVING = 'data-lcards-areas-moving';

/** The rules both layouts add to their styles (the grid is `#grid-root` in each). */
export const areaVisibleStyles = css`
    #grid-root > [data-lcards-area-closed] {
        display: none !important;
    }
    #grid-root[data-lcards-areas-moving] {
        transition: grid-template-columns var(--ha-animation-duration-slow, 0.3s) ease-in-out,
            grid-template-rows var(--ha-animation-duration-slow, 0.3s) ease-in-out;
    }
`;

/**
 * The areas of a layout with a `visible` that can close them: an entry for each condition
 * (`when` with a list gives several for one area).
 * @param {any} layout - the view's or card's `layout`
 * @param {string | null | undefined} consoleId - the layout's own console
 * @returns {{ area: string, off: boolean, when: Record<string, any> | null, console: string | null }[]}
 */
export function areaVisibleSpecs(layout, consoleId) {
    const areas = layout?.areas;
    if (!areas || typeof areas !== 'object') return [];
    const out = [];
    for (const [area, s] of Object.entries(areas)) {
        const v = s && typeof s === 'object' ? /** @type {any} */ (s).visible : undefined;
        if (v === false) out.push({ area, off: true, when: null, console: null });
        else if (isWhenValue(v)) {
            // (a list of conditions: one entry for each; the area is closed while any of them does not hold)
            for (const when of whenItems(v.when)) {
                const own = typeof when.console === 'string' && when.console ? when.console : null;
                out.push({ area, off: false, when, console: followsKey(when) ? own ?? (typeof consoleId === 'string' && consoleId ? consoleId : null) : null });
            }
        }
    }
    return out;
}

/**
 * The areas that are closed now.
 * @param {ReturnType<typeof areaVisibleSpecs>} specs
 * @param {{ keyValue?: (console: string, key: string) => any, stateOf?: (entityId: string) => any }} read
 * @returns {Set<string>}
 */
export function closedAreas(specs, { keyValue, stateOf } = {}) {
    /** @type {Set<string>} */
    const out = new Set();
    for (const { area, off, when, console: id } of specs) {
        if (off) { out.add(area); continue; }
        if (!when) continue;
        const entity = followsKey(when)
            ? consoleEntity(id ? keyValue?.(id, when.key) : undefined)
            : typeof when.entity === 'string' ? stateOf?.(when.entity) : undefined;
        // nothing to compare and no default: an entity leaves the area open, a console key closes it
        if (resolveWhen(when, entity) === false) out.add(area);
    }
    return out;
}

/**
 * How an area's cards hold still while its one row or column opens or closes: the axis
 * that moves, the edge they stay on (the grid's outer edge for a first or last track),
 * and the track's place in its list. The open size itself is measured (any unit: fr,
 * %, clamp(), viewport units).
 *
 * An area alone in its row and in its column moves both (a list whose every row closes: its one
 * column closes with them). It wipes along the axis with more tracks and is held across too
 * (`cross`, the other track's place): the track across cannot glide from nothing to `1fr`, it
 * jumps half way, and a card that followed it had no width until then.
 * @param {string} area
 * @param {string[][]} areas - the area matrix
 * @param {{ rows: string[], columns: string[] }} before - the tracks as they were
 * @param {{ rows: string[], columns: string[] }} after - the tracks they glide to
 * @returns {{ axis: 'x' | 'y', anchor: 'start' | 'end', opening: boolean, index: number, cross?: number } | null} null
 *   when no single track of the area opens or closes
 */
export function areaWipe(area, areas, before, after) {
    const b = getAreaBounds(areas ?? [], area);
    if (!b) return null;
    const moves = (/** @type {string[]} */ was, /** @type {string[]} */ now, /** @type {number} */ i) =>
        was?.length === now?.length && i < now.length && (was[i] === '0px') !== (now[i] === '0px');
    const x = b.c2 - b.c1 === 1 && moves(before.columns, after.columns, b.c1);
    const y = b.r2 - b.r1 === 1 && moves(before.rows, after.rows, b.r1);
    if (!x && !y) return null;
    const both = x && y;
    // (both, and they must go the same way: an area cannot open along one and close along the other)
    if (both && (before.columns[b.c1] === '0px') !== (before.rows[b.r1] === '0px')) return null;
    const alongX = both ? after.columns.length > after.rows.length : x;
    const [was, now, i] = alongX ? [before.columns, after.columns, b.c1] : [before.rows, after.rows, b.r1];
    return {
        axis: alongX ? 'x' : 'y', anchor: i === now.length - 1 && i > 0 ? 'end' : 'start', opening: was[i] === '0px', index: i,
        ...(both ? { cross: alongX ? b.r1 : b.c1 } : {})
    };
}

export class LayoutAreaVisible {
    /** @param {() => void} onChange - an area opened or closed: the host writes its tracks again */
    constructor(onChange) {
        this._onChange = onChange;
        /** @type {ReturnType<typeof areaVisibleSpecs>} */
        this._specs = [];
        this._signature = '';
        /** @type {(() => void)[]} */
        this._offs = [];
        /** @type {any} */
        this._hass = null;
        /** @type {string[]} the states the `when`s on entities read, to tell a change */
        this._entityStates = [];
        /** @type {Set<string> | null} what the grid was last given */
        this._applied = null;
        /** every console read had its saved values when the grid was last given its areas */
        this._ready = false;
        /** `layout.glide_changes`: an area that opens or closes glides (false: it changes at once) */
        this._glides = true;
        /** @type {any} */
        this._timer = null;
        /** @type {{ rows: string[], columns: string[] } | null} the tracks the grid was last given */
        this._tracks = null;
        /** @type {Set<string>} the areas that opened and nobody asked about yet (takeOpened()) */
        this._opened = new Set();
        /** @type {Map<HTMLElement, { styles: Record<string, string>, animation: Animation | null }>} cards held at their open size while a track moves */
        this._held = new Map();
        /** `reset_keys`: the keys `reset_after` returns, of the layout's own console; null: every key the areas follow @type {{ console: string, keys: string[] } | null} */
        this._resetKeys = null;
        /** `reset_after`: seconds without a touch before the keys return to their defaults (0: never) */
        this._resetAfter = 0;
        /** @type {any} */
        this._resetTimer = null;
        /** @type {HTMLElement | null} the layout whose touches count */
        this._resetHost = null;
        this._onTouch = () => this._armReset();
    }

    /** True when the layout has an area that can close. */
    get active() {
        return this._specs.length > 0;
    }

    /**
     * The areas that open and close and hold no card, as cards for resolveVisibilityTracks: such an area
     * closes its row or column too (a row that is only there for a card spanning into it to grow over).
     * @param {Set<string>} closed @param {(string | null | undefined)[]} held - the areas the cards sit in
     */
    bare(closed, held) {
        return [...new Set(this._specs.map((s) => s.area))].filter((area) => !held.includes(area))
            .map((area) => ({ area, conditional: true, hidden: closed.has(area), targetHeight: null }));
    }

    /** True while the grid still shows an area closed (the host applies once more after the areas stop following). */
    get pending() {
        return !!this._applied?.size;
    }

    /**
     * Read the layout's areas and follow what they read. Call after each config change
     * and on connect; `live` is false while editing (every area open, nothing followed).
     * @param {any} layout
     * @param {string | null | undefined} consoleId
     * @param {boolean} live
     */
    sync(layout, consoleId, live) {
        this._glides = layout?.glide_changes !== false;
        const specs = live ? areaVisibleSpecs(layout, consoleId) : [];
        const signature = JSON.stringify(specs);
        if (signature === this._signature && (this._offs.length || !specs.some((s) => s.console))) return;
        this._unfollow();
        this._specs = specs;
        this._signature = signature;
        const service = /** @type {any} */ (window).lcards?.core?.consoleStateService;
        /** @type {Map<string, Set<string>>} */
        const byConsole = new Map();
        for (const s of specs) {
            if (!s.console || !s.when) continue;
            if (!byConsole.has(s.console)) byConsole.set(s.console, new Set());
            byConsole.get(s.console)?.add(s.when.key);
        }
        // (something opened from elsewhere stays as long as something opened here: a key that leaves its default starts
        // the idle time again. One that returns to it does not, nor one that `reset_keys` leaves out: a timeline that
        // goes back by itself, or a feed's own keys, would else keep the drawers open)
        if (service) this._offs = [...byConsole].map(([id, keys]) => service.subscribe(id, [...keys], (/** @type {string[]} */ changed) => {
            const returns = this._resetKeys;
            if ((changed ?? []).some((k) => keys.has(k) && !service.atDefault(id, k) && (!returns || (returns.console === id && returns.keys.includes(k))))) this._armReset();
            this._onChange();
        }));
        this._entityStates = this._readEntityStates();
    }

    /**
     * `reset_after`: return the keys the areas follow to their defaults once the layout has not been
     * touched (a press, a key, the wheel) for that many seconds. Call with the layout's own element
     * after `sync()`; 0 or no keys followed turns it off. With `keys` (`reset_keys`) only those keys
     * of the layout's own console return, whatever the areas follow: a console whose drawers close
     * while its selected place and its switches stay as they were left.
     * @param {HTMLElement} host
     * @param {any} seconds
     * @param {any} [keys] - `reset_keys`: a list of console keys; left out: every key the areas follow
     * @param {string | null} [consoleId] - the layout's own console (for `keys`)
     */
    setReset(host, seconds, keys, consoleId = null) {
        const n = Number(seconds);
        const listed = Array.isArray(keys) ? keys.filter((k) => typeof k === 'string' && k) : null;
        this._resetKeys = listed && typeof consoleId === 'string' && consoleId ? { console: consoleId, keys: listed } : null;
        const any = this._resetKeys ? this._resetKeys.keys.length > 0 : this._specs.some((s) => s.console && s.when);
        const after = any && Number.isFinite(n) && n > 0 ? n : 0;
        if (this._resetHost && (this._resetHost !== host || !after)) {
            for (const type of RESET_EVENTS) this._resetHost.removeEventListener(type, this._onTouch, true);
            this._resetHost = null;
        }
        this._resetAfter = after;
        if (!after) { clearTimeout(this._resetTimer); this._resetTimer = null; return; }
        if (!this._resetHost) {
            this._resetHost = host;
            for (const type of RESET_EVENTS) host.addEventListener(type, this._onTouch, { capture: true, passive: true });
        }
        this._armReset();
    }

    /** Count the idle time from now (a touch, or a key that left its default). @private */
    _armReset() {
        clearTimeout(this._resetTimer);
        this._resetTimer = null;
        if (!this._resetAfter) return;
        this._resetTimer = setTimeout(() => {
            this._resetTimer = null;
            const service = /** @type {any} */ (window).lcards?.core?.consoleStateService;
            // (a list of keys: those and no others)
            if (this._resetKeys) {
                service?.set(this._resetKeys.console, Object.fromEntries(this._resetKeys.keys.map((k) => [k, null])));
                return;
            }
            /** @type {Map<string, Record<string, null>>} */
            const byConsole = new Map();
            for (const s of this._specs) {
                if (!s.console || !s.when) continue;
                byConsole.set(s.console, { ...(byConsole.get(s.console) ?? {}), [s.when.key]: null });
            }
            // (no value: each key is at its default again, declared or the `when`'s own)
            for (const [id, values] of byConsole) service?.set(id, values);
        }, this._resetAfter * 1000);
    }

    /** @param {any} hass - an entity a `when` reads changed: the host writes its tracks again */
    setHass(hass) {
        this._hass = hass;
        if (!this._specs.some((s) => s.when && !s.console)) return;
        const now = this._readEntityStates();
        if (now.join('\n') === this._entityStates.join('\n')) return;
        this._entityStates = now;
        this._onChange();
    }

    /** @returns {string[]} @private */
    _readEntityStates() {
        return this._specs.filter((s) => s.when && !s.console && typeof s.when.entity === 'string')
            .map((s) => { const e = this._hass?.states?.[/** @type {any} */ (s.when).entity]; return e ? `${e.state}|${e.last_updated ?? ''}` : ''; });
    }

    /**
     * The areas that opened since this was last asked (apply() gathers them), and no more of them.
     * @returns {string[]}
     */
    takeOpened() {
        const opened = [...this._opened];
        this._opened.clear();
        return opened;
    }

    /** @returns {Set<string>} the areas closed now */
    closed() {
        if (!this._specs.length) return new Set();
        const service = /** @type {any} */ (window).lcards?.core?.consoleStateService;
        return closedAreas(this._specs, {
            keyValue: (id, key) => service?.get(id, key),
            stateOf: (id) => this._hass?.states?.[id]
        });
    }

    /**
     * Draw or hide what sits in the areas, for the tracks the host is about to write.
     * A change glides: an opening area is drawn at once, a closing one stays drawn
     * until the tracks have closed (then the host is called back and applies again).
     * @param {HTMLElement} grid
     * @param {{ el: HTMLElement | null | undefined, area: string | null | undefined }[]} items - the grid items of the cards
     * @param {Set<string>} closed
     * @param {{ rows: string[], columns: string[], areas: string[][] }} tracks - the tracks the host writes next
     */
    apply(grid, items, closed, tracks) {
        const was = this._tracks;
        this._tracks = { rows: [...tracks.rows], columns: [...tracks.columns] };
        if (!this._specs.length && !this._applied?.size) return;
        const service = /** @type {any} */ (window).lcards?.core?.consoleStateService;
        const ready = this._specs.every((s) => !s.console || !service || service.isLoaded(s.console));
        const before = this._applied;
        const changed = !!before && (before.size !== closed.size || [...closed].some((a) => !before.has(a)));
        // (the areas that opened just now: their cells can come on with the layout's entrance, takeOpened())
        if (before && this._ready && ready) for (const area of before) if (!closed.has(area)) this._opened.add(area);
        // entering or leaving edit mode (nothing followed) changes at once
        const glide = changed && this._glides && this._ready && ready && this._specs.length > 0 && !prefersReducedMotion();
        this._applied = new Set(closed);
        this._ready = ready;

        const all = [
            ...items,
            ...[...grid.querySelectorAll(':scope > .area-surface')].map((el) => ({ el: /** @type {HTMLElement} */ (el), area: /** @type {HTMLElement} */ (el).dataset.area }))
        ];
        const waiting = glide || this._timer !== null;
        for (const { el, area } of all) {
            if (!el) continue;
            if (!area || !closed.has(area)) el.removeAttribute(CLOSED);
            // a closing area's cards stay until its track has closed
            else if (!waiting) el.setAttribute(CLOSED, '');
        }
        if (!glide) return;
        clearTimeout(this._timer);
        this._release();
        /** @type {{ area: string, wipe: NonNullable<ReturnType<typeof areaWipe>> }[]} */
        const wipes = [];
        if (was) {
            for (const area of new Set([...closed, .../** @type {Set<string>} */ (before)])) {
                if (closed.has(area) === /** @type {Set<string>} */ (before).has(area)) continue;
                const wipe = areaWipe(area, tracks.areas, was, tracks);
                if (wipe) wipes.push({ area, wipe });
            }
        }
        // before the grid can glide: reading the tracks' sizes writes them for a moment
        const open = wipes.some(({ wipe }) => wipe.opening) ? this._measure(grid, tracks) : null;
        grid.setAttribute(MOVING, '');
        const ms = (parseFloat(getComputedStyle(grid).transitionDuration) || 0) * 1000;
        if (ms > 0) {
            for (const { area, wipe } of wipes) {
                const [along, across] = wipe.axis === 'x' ? /** @type {const} */ (['columns', 'rows']) : /** @type {const} */ (['rows', 'columns']);
                const size = wipe.opening ? open?.[along][wipe.index] : undefined;
                const cross = wipe.opening && wipe.cross !== undefined ? open?.[across][wipe.cross] : undefined;
                for (const item of all) if (item.el && item.area === area) this._hold(item.el, wipe, ms, size, cross);
            }
        }
        this._timer = setTimeout(() => {
            this._timer = null;
            grid.removeAttribute(MOVING);
            this._release();
            this._onChange();
        }, ms + 30);
    }

    /**
     * Hold a card at its open size on its edge while its track moves, and cover or uncover
     * it with the track (a clip that runs with the grid's own transition).
     * @param {HTMLElement} el
     * @param {NonNullable<ReturnType<typeof areaWipe>>} wipe
     * @param {number} ms
     * @param {number} [open] - an opening area's size, px (a closing one is measured as it stands)
     * @param {number} [openAcross] - with `wipe.cross`: its size across, px
     * @private
     */
    _hold(el, wipe, ms, open, openAcross) {
        const rect = el.getBoundingClientRect();
        const x = wipe.axis === 'x';
        // (a track's size holds the card's own margins too: a list's rows keep a gap that way)
        const computed = wipe.opening ? getComputedStyle(el) : null;
        const room = (/** @type {number | undefined} */ track, /** @type {boolean} */ wide) => track === undefined || !computed ? track
            : track - (parseFloat(wide ? computed.marginLeft : computed.marginTop) || 0) - (parseFloat(wide ? computed.marginRight : computed.marginBottom) || 0);
        const size = wipe.opening ? room(open, x) : x ? rect.width : rect.height;
        if (!size || !Number.isFinite(size) || size <= 0) return;
        /** @type {Record<string, string>} */
        const styles = {};
        // The size, and the same as its least and its most. The size itself is what a card inside
        // (height: 100% in a hui-card) fills. The other two keep the hold on a card that is its own
        // grid item (no hui-card round it: the docs demos): it writes its own inline height.
        const keep = (/** @type {boolean} */ wide, /** @type {number} */ px, /** @type {string} */ edge) => {
            const length = wide ? 'width' : 'height';
            for (const [name, value] of [[length, `${px}px`], [`min-${length}`, `${px}px`], [`max-${length}`, `${px}px`], [wide ? 'justify-self' : 'align-self', edge]]) {
                styles[name] = el.style.getPropertyValue(name);
                el.style.setProperty(name, value);
            }
        };
        keep(x, size, wipe.anchor);
        if (wipe.cross !== undefined) {
            // The track across moves too and cannot be followed: the card keeps its size there as well
            const across = wipe.opening ? room(openAcross, !x) : x ? rect.height : rect.width;
            if (across && Number.isFinite(across) && across > 0) keep(!x, across, 'start');
        }
        // the side the moving edge is on
        const inset = (/** @type {number} */ n) => {
            const sides = [0, 0, 0, 0];
            sides[wipe.axis === 'x' ? (wipe.anchor === 'start' ? 1 : 3) : (wipe.anchor === 'start' ? 2 : 0)] = n;
            return `inset(${sides.map((v) => `${v}px`).join(' ')})`;
        };
        const frames = wipe.opening ? [inset(size), inset(0)] : [inset(0), inset(size)];
        const animation = typeof el.animate === 'function'
            ? el.animate(frames.map((clipPath) => ({ clipPath })), { duration: ms, easing: 'ease-in-out', fill: 'forwards' })
            : null;
        this._held.set(el, { styles, animation });
    }

    /**
     * The sizes the tracks are about to have, in px, as the browser lays them out: an
     * opening area's cards are held at theirs. The tracks are written, read and put
     * back in one step (the grid has no transition yet), so nothing is drawn of it.
     * @param {HTMLElement} grid
     * @param {{ rows: string[], columns: string[] }} tracks
     * @returns {{ rows: number[], columns: number[] }}
     * @private
     */
    _measure(grid, tracks) {
        const keep = [grid.style.gridTemplateColumns, grid.style.gridTemplateRows];
        grid.style.gridTemplateColumns = tracks.columns.join(' ');
        grid.style.gridTemplateRows = tracks.rows.join(' ');
        const computed = getComputedStyle(grid);
        const sizes = (/** @type {string} */ list) => list.split(/\s+/).map(parseFloat);
        const out = { columns: sizes(computed.gridTemplateColumns), rows: sizes(computed.gridTemplateRows) };
        [grid.style.gridTemplateColumns, grid.style.gridTemplateRows] = keep;
        // the glide starts from the tracks as they were
        void grid.offsetWidth;
        return out;
    }

    /** Give the held cards their own sizes back. @private */
    _release() {
        for (const [el, { styles, animation }] of this._held) {
            animation?.cancel();
            for (const [name, value] of Object.entries(styles)) {
                if (value) el.style.setProperty(name, value);
                else el.style.removeProperty(name);
            }
        }
        this._held.clear();
    }

    /** @private */
    _unfollow() {
        this._offs.forEach((off) => off());
        this._offs = [];
    }

    /** Stop following (disconnect). The areas stay as they are until the next sync. */
    clear() {
        this._unfollow();
        this._signature = '';
        clearTimeout(this._timer);
        this._timer = null;
        this._release();
        if (this._resetHost) for (const type of RESET_EVENTS) this._resetHost.removeEventListener(type, this._onTouch, true);
        this._resetHost = null;
        clearTimeout(this._resetTimer);
        this._resetTimer = null;
    }
}
