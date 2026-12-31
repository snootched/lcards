/**
 * A layout card that scrolls inside itself (`layout.scroll: true`): cells that do not fit are
 * reached by a swipe or the wheel, and a mark at each edge says how many are past it. A tap on a
 * mark moves the grid that way by what fits. A card in it with `view_layout.scroll_into_view`
 * (`{ when: { ... } }`, the shape every on/off setting takes) comes into view by itself when its
 * condition starts to hold: a strip of places follows the selected one, wherever it was selected.
 *
 * The marks lie over the grid's edges, so they take no room from the cells and the plots of a
 * column of charts stay in line. Nothing here runs while the layout is edited.
 */
import { css } from 'lit';
import { resolveWhen } from '../core/bindings/dynamic-values.js';
import { followsKey, consoleEntity } from '../core/bindings/follow-value.js';
import { prefersReducedMotion } from '../utils/reduced-motion.js';
import { areaVisibleSpecs } from './layout-area-visible.js';

/** A cell lower or narrower than this is not counted: a divider, a heading, a slider's row, px */
const COUNTED = 32;
/** Cells that start this close together are one (a bar over a tile, a tab beside a pane), px */
const TOGETHER = 8;
/** How far a cell has to be past an edge to be off it, px */
const SLACK = 4;
/** How long after a selection the grid's room may still change (a drawer that opens with it), ms */
const MOVING_MS = 1500;
/** The room a mark takes of the view, px: a block over the side edges, a tab at the top and foot */
export const MARK_ROOM = Object.freeze({ x: 34, y: 24 });
/** A list narrower than this has its up and down marks across its whole width, from this height on; both at once from the last, px */
const STRIP = Object.freeze({ width: 160, height: 52, both: 140 });

export const layoutScrollStyles = css`
    #grid-root[data-lcards-scroll] {
        position: relative;
        overflow: auto !important;
        overscroll-behavior: contain;
        /* (the marks say where there is more; a bar would take its width from the cells) */
        scrollbar-width: none;
    }
    .scroll-mark {
        position: absolute;
        z-index: 2;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        margin: 0;
        padding: 0;
        border: 0;
        cursor: pointer;
        font-family: var(--lcars-font, var(--lcars-fallback-font, 'Antonio')), 'Antonio', sans-serif;
        font-size: var(--ha-font-size-l);
        line-height: 1;
        text-transform: uppercase;
        white-space: nowrap;
        color: var(--lcars-card-top-text, var(--primary-text-color));
        background: var(--lcars-card-top-color, var(--lcards-gray-dark));
        -webkit-tap-highlight-color: transparent;
    }
    .scroll-mark[hidden] { display: none; }
    .scroll-mark:focus-visible {
        outline: var(--ha-border-width-md) solid var(--primary-text-color);
        outline-offset: -4px;
    }
    .scroll-mark.left, .scroll-mark.right { top: 0; bottom: 0; width: 34px; }
    .scroll-mark.left { left: 0; }
    .scroll-mark.right { right: 0; }
    .scroll-mark.up, .scroll-mark.down {
        height: 24px;
        padding: 0 var(--ha-space-3);
    }
    .scroll-mark.up { top: 0; left: 50%; transform: translateX(-50%); }
    .scroll-mark.down { bottom: 0; right: 0; }
    /* a narrow list (a rail): over the whole of its last row, or the tab stood on a row's number and left its name */
    .scroll-mark.strip { left: 0; right: 0; transform: none; padding: 0; }
`;

/**
 * The cells along one axis: cards that start together are one cell, as large as the smallest of
 * them that counts (a bracket down several rows does not make its first row that high).
 * @param {{ start: number, size: number }[]} items - the grid items that are drawn, px in the grid's content
 * @returns {{ start: number, end: number, counted: boolean }[]} in order
 */
export function scrollCells(items) {
    /** @type {{ start: number, size: number, counted: boolean }[]} */
    const cells = [];
    for (const { start, size } of [...items].sort((a, b) => a.start - b.start)) {
        if (!(size > 0)) continue;
        const counted = size >= COUNTED;
        const last = cells[cells.length - 1];
        if (!last || start - last.start > TOGETHER) { cells.push({ start, size, counted }); continue; }
        if (counted && (!last.counted || size < last.size)) Object.assign(last, { start, size, counted });
        else if (!counted && !last.counted) last.size = Math.max(last.size, size);
    }
    return cells.map(({ start, size, counted }) => ({ start, end: start + size, counted }));
}

/**
 * How many cells are past each edge, null where none is (no mark). 0 when only cells that are not
 * counted are (a mark without a number).
 * @param {ReturnType<typeof scrollCells>} cells
 * @param {number} pos - where the grid is scrolled to, px
 * @param {number} size - the grid's own size along the axis, px
 * @param {number} [cover] - how much of the view a mark hides from a cell under it, px
 * @returns {{ before: number | null, after: number | null }}
 */
export function scrollMarks(cells, pos, size, cover = 0) {
    const off = (/** @type {(c: typeof cells[number], room: number) => boolean} */ past) => (
        cells.some((c) => past(c, 0)) ? cells.filter((c) => c.counted && past(c, cover)).length : null);
    return {
        before: off((c, room) => c.start < pos + room - SLACK),
        after: off((c, room) => c.end > pos + size - room + SLACK),
    };
}

/**
 * Where to scroll to for a cell to be in view clear of the marks: `pos` when it is already.
 * @param {{ start: number, size: number }} item
 * @param {number} pos @param {number} size
 * @param {number} content - the whole length of the grid's content, px
 * @param {number} room - a mark's room
 */
export function scrollTarget(item, pos, size, content, room) {
    const max = Math.max(0, content - size);
    const clamp = (/** @type {number} */ v) => Math.min(max, Math.max(0, v));
    // (at an end there is no mark on that side)
    const lead = pos > SLACK ? room : 0;
    const tail = pos < max - SLACK ? room : 0;
    const end = item.start + item.size;
    if (item.start < pos + lead || item.size > size - lead - tail) return clamp(item.start - room);
    if (end > pos + size - tail) return clamp(end - size + room);
    return pos;
}

/**
 * Where a tap on a mark scrolls to: the first cell that is not whole at that edge comes to the
 * other one; a cell larger than the view moves by the view.
 * @param {ReturnType<typeof scrollCells>} cells
 * @param {number} pos @param {number} size @param {number} content @param {number} room
 * @param {1 | -1} way
 */
export function scrollStep(cells, pos, size, content, room, way) {
    const max = Math.max(0, content - size);
    const clamp = (/** @type {number} */ v) => Math.min(max, Math.max(0, v));
    const page = Math.max(SLACK, size - 2 * room);
    const cell = way > 0 ? cells.find((c) => c.end > pos + size - room + SLACK) : [...cells].reverse().find((c) => c.start < pos + room - SLACK);
    const to = cell ? clamp(way > 0 ? cell.start - room : cell.end - size + room) : pos;
    return way > 0 ? (to > pos + SLACK ? to : clamp(pos + page)) : (to < pos - SLACK ? to : clamp(pos - page));
}

/** The four marks: the axis and the way each one scrolls */
const MARKS = /** @type {const} */ ([
    { name: 'left', axis: 'x', way: -1 }, { name: 'right', axis: 'x', way: 1 },
    { name: 'up', axis: 'y', way: -1 }, { name: 'down', axis: 'y', way: 1 },
]);
const ARROW = { left: '◂', right: '▸', up: '▴', down: '▾' };

/** The scrolling of one layout card; the host calls `sync()` after each placement. */
export class LayoutScroll {
    constructor() {
        /** @type {HTMLElement | null} */
        this._grid = null;
        /** @type {(HTMLElement | null | undefined)[]} */
        this._items = [];
        /** @type {ReturnType<typeof areaVisibleSpecs>} the conditions, `area` being the card's index */
        this._specs = [];
        this._signature = '';
        /** @type {(() => void)[]} */
        this._offs = [];
        /** @type {Map<string, HTMLButtonElement>} */
        this._marks = new Map();
        /** @type {Set<string>} the cards whose condition held when last looked at */
        this._held = new Set();
        /** @type {string | null} the card that was selected last: a grid shown again goes back to it */
        this._latest = null;
        /** @type {string | null} the card to bring into view once the grid can be measured */
        this._pending = null;
        /** a condition has been looked at with its console's values there: what changes after that is a selection */
        this._settled = false;
        /** @type {{ area: string, until: number, box: string } | null} the card that was just selected, while the layout round it may still move */
        this._moving = null;
        this._drawn = false;
        this._raf = 0;
        /** @type {any} */
        this._hass = null;
        /** @type {ResizeObserver | null} */
        this._observer = null;
        this._onScroll = () => this._queue();
    }

    /**
     * Follow the grid and what its cards' `scroll_into_view` read. `on` is false while editing,
     * and for a layout that does not scroll.
     * @param {HTMLElement | null} grid
     * @param {(HTMLElement | null | undefined)[]} items - the grid items, in the order of `cards`
     * @param {any[]} cards - the cards' configs
     * @param {string | null | undefined} consoleId
     * @param {boolean} on
     */
    sync(grid, items, cards, consoleId, on) {
        if (!on || !grid) { this.clear(); return; }
        if (this._grid !== grid) {
            this.clear();
            this._grid = grid;
            grid.addEventListener('scroll', this._onScroll, { passive: true });
            this._observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => this._queue()) : null;
            this._observer?.observe(grid);
            this._drawMarks(grid);
        }
        grid.setAttribute('data-lcards-scroll', '');
        if (items.length !== this._items.length || items.some((el, i) => el !== this._items[i])) {
            for (const el of this._items) if (el) this._observer?.unobserve(el);
            for (const el of items) if (el) this._observer?.observe(el);
            this._items = [...items];
        }
        const areas = Object.fromEntries(cards.map((c, i) => [String(i), { visible: c?.view_layout?.scroll_into_view }]));
        const specs = areaVisibleSpecs({ areas }, consoleId).filter((s) => s.when);
        const signature = JSON.stringify(specs);
        if (signature !== this._signature) {
            this._unfollow();
            this._specs = specs;
            this._signature = signature;
            const service = /** @type {any} */ (window).lcards?.core?.consoleStateService;
            /** @type {Map<string, Set<string>>} */
            const byConsole = new Map();
            for (const s of specs) {
                if (!s.console || !s.when) continue;
                byConsole.set(s.console, (byConsole.get(s.console) ?? new Set()).add(s.when.key));
            }
            if (service) this._offs = [...byConsole].map(([id, keys]) => service.subscribe(id, [...keys], () => this._follow()));
            this._held = new Set();
            this._settled = false;
            this._follow();
        }
        this._queue();
    }

    /** @param {any} hass - a condition may read an entity */
    setHass(hass) {
        const was = this._hass;
        this._hass = hass;
        if (this._specs.some((s) => !s.console && typeof s.when?.entity === 'string' && was?.states?.[s.when.entity] !== hass?.states?.[s.when.entity])) this._follow();
    }

    /** The card whose condition started to hold comes into view. @private */
    _follow() {
        const service = /** @type {any} */ (window).lcards?.core?.consoleStateService;
        /** @type {Map<string, boolean>} */
        const holds = new Map();
        for (const { area, when, console: id } of this._specs) {
            if (!when) continue;
            const entity = followsKey(when)
                ? consoleEntity(id ? service?.get(id, when.key) : undefined)
                : typeof when.entity === 'string' ? this._hass?.states?.[when.entity] : undefined;
            holds.set(area, (holds.get(area) ?? true) && resolveWhen(when, entity) === true);
        }
        const now = new Set([...holds].filter(([, yes]) => yes).map(([area]) => area));
        const started = [...now].find((area) => !this._held.has(area));
        this._held = now;
        const smooth = this._settled;
        this._settled = this._specs.every((s) => !s.console || !service || service.isLoaded(s.console));
        if (started === undefined) return;
        this._latest = started;
        this._pending = started;
        this._moving = { area: started, until: Date.now() + MOVING_MS, box: '' };
        this._show(smooth);
    }

    /** @param {boolean} smooth @private */
    _show(smooth) {
        const el = this._pending === null ? null : this._items[Number(this._pending)];
        const grid = this._grid;
        if (!grid || !el || !grid.clientWidth || !grid.clientHeight || !el.offsetWidth || !el.offsetHeight) return;
        this._pending = null;
        this._scrollTo({
            left: scrollTarget({ start: el.offsetLeft, size: el.offsetWidth }, grid.scrollLeft, grid.clientWidth, grid.scrollWidth, MARK_ROOM.x),
            top: scrollTarget({ start: el.offsetTop, size: el.offsetHeight }, grid.scrollTop, grid.clientHeight, grid.scrollHeight, MARK_ROOM.y),
        }, smooth);
    }

    /** @param {ScrollToOptions} to @param {boolean} smooth @private */
    _scrollTo(to, smooth) {
        this._grid?.scrollTo({ ...to, behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'instant' });
    }

    /** @param {HTMLElement} grid @private */
    _drawMarks(grid) {
        for (const { name, axis, way } of MARKS) {
            const mark = document.createElement('button');
            mark.type = 'button';
            mark.className = `scroll-mark ${name}`;
            mark.hidden = true;
            mark.addEventListener('click', (e) => {
                e.stopPropagation();
                const { cells, pos, size, content } = this._measure(axis);
                const to = scrollStep(cells, pos, size, content, MARK_ROOM[axis], way);
                this._scrollTo(axis === 'x' ? { left: to } : { top: to }, true);
            });
            grid.after(mark);
            this._marks.set(name, mark);
        }
    }

    /** @param {'x' | 'y'} axis @private */
    _measure(axis) {
        const grid = /** @type {HTMLElement} */ (this._grid);
        const x = axis === 'x';
        const items = this._items.filter((el) => el && el.offsetWidth && el.offsetHeight).map((el) => {
            const item = /** @type {HTMLElement} */ (el);
            return x ? { start: item.offsetLeft, size: item.offsetWidth } : { start: item.offsetTop, size: item.offsetHeight };
        });
        return {
            cells: scrollCells(items),
            pos: x ? grid.scrollLeft : grid.scrollTop,
            size: x ? grid.clientWidth : grid.clientHeight,
            content: x ? grid.scrollWidth : grid.scrollHeight,
        };
    }

    /** @private */
    _queue() {
        if (this._raf) return;
        this._raf = requestAnimationFrame(() => { this._raf = 0; this._update(); });
    }

    /** Write the marks for where the grid is. @private */
    _update() {
        const grid = this._grid;
        if (!grid) return;
        const drawn = !!(grid.clientWidth && grid.clientHeight);
        // (a drawer that opens starts at its top: the selected card comes into view again)
        if (drawn && !this._drawn && this._pending === null) this._pending = this._latest !== null && this._held.has(this._latest) ? this._latest : [...this._held][0] ?? null;
        this._drawn = drawn;
        if (!drawn) return;
        // (what selected a card can take room from the grid as well, a moment later: the card stays in view)
        if (this._moving && (Date.now() > this._moving.until || !this._held.has(this._moving.area))) this._moving = null;
        if (this._moving) {
            const el = this._items[Number(this._moving.area)];
            const box = [grid.clientWidth, grid.clientHeight, el?.offsetTop, el?.offsetHeight].join();
            if (this._moving.box && this._moving.box !== box) this._pending = this._moving.area;
            this._moving.box = box;
        }
        if (this._pending !== null) this._show(false);
        const counts = {};
        for (const axis of /** @type {const} */ (['x', 'y'])) {
            const { cells, pos, size } = this._measure(axis);
            // (a tab at the foot covers a corner, a block at the side and a strip the whole of what is under it)
            const { before, after } = scrollMarks(cells, pos, size, axis === 'x' ? MARK_ROOM.x : grid.clientWidth < STRIP.width && size >= STRIP.height ? MARK_ROOM.y : 0);
            Object.assign(counts, axis === 'x' ? { left: before, right: after } : { up: before, down: after });
        }
        for (const { name, axis, way } of MARKS) {
            const mark = this._marks.get(name);
            const n = counts[name];
            if (!mark) continue;
            // (a narrow list low enough for few rows has one mark at a time: the way on, then the way back)
            const strip = axis === 'y' && grid.clientWidth < STRIP.width && grid.clientHeight >= STRIP.height;
            if (axis === 'y') mark.classList.toggle('strip', strip);
            if (strip && name === 'up' && counts.down !== null && grid.clientHeight < STRIP.both) { mark.hidden = true; continue; }
            mark.hidden = n === null;
            if (n === null) continue;
            const text = axis === 'x' ? (way < 0 ? [ARROW[name], n || ''] : [n || '', ARROW[name]]) : [n || '', 'more', ARROW[name]];
            const label = text.filter((t) => t !== '').join(' ');
            if (mark.textContent === label) continue;
            mark.textContent = label;
            mark.setAttribute('aria-label', `${n || ''} more ${{ left: 'to the left', right: 'to the right', up: 'above', down: 'below' }[name]}`.trim());
        }
    }

    /** @private */
    _unfollow() {
        this._offs.forEach((off) => off());
        this._offs = [];
    }

    /** Stop (disconnect, edit mode, `scroll` taken out). */
    clear() {
        this._unfollow();
        this._signature = '';
        this._specs = [];
        this._held = new Set();
        this._latest = null;
        this._pending = null;
        this._drawn = false;
        cancelAnimationFrame(this._raf);
        this._raf = 0;
        this._observer?.disconnect();
        this._observer = null;
        this._items = [];
        this._marks.forEach((mark) => mark.remove());
        this._marks.clear();
        this._grid?.removeEventListener('scroll', this._onScroll);
        this._grid?.removeAttribute('data-lcards-scroll');
        this._grid = null;
    }
}
