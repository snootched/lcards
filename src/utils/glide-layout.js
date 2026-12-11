/**
 * glide_changes: elements that move to a new place in a card (data grid rows sorted
 * by state, select menu options when the entity's option list changes) glide there
 * with anime.js createLayout instead of jumping.
 *
 * The card renders its moving elements keyed (Lit `repeat`), so a moved element is
 * the same node in its new place. Before a render that changes the order, `before()`
 * records where every element is; after it, `after()` animates them from there.
 * Recording measures every element, so it only happens when the keys change.
 *
 * @module utils/glide-layout
 */

import { prefersReducedMotion } from './reduced-motion.js';

/**
 * Properties anime.js createLayout records and animates by default that a glide
 * leaves alone: it only moves. createLayout puts each one back by writing the
 * shorthand it read from the inline style, which wipes longhands such as a data
 * grid header's border-bottom-*; colours belong to the card's own styles.
 */
/** Class on the root while a glide runs (cards style their moving elements border-box under it). */
export const GLIDING_CLASS = 'lcards-gliding';

const DROPPED_PROPERTIES = ['fontSize', 'color', 'backgroundColor', 'borderRadius', 'border', 'filter', 'clipPath'];

/**
 * The glide_changes config: true or unset (on, the defaults), false (off), or
 * { duration, ease }.
 * @param {unknown} value
 * @returns {{ duration: number, ease: string } | null}
 */
export function glideConfig(value) {
    if (value === false) return null;
    const o = /** @type {Record<string, any>} */ (value && typeof value === 'object' ? value : {});
    const duration = Math.max(0, Math.min(5000, Number.isFinite(Number(o.duration)) ? Number(o.duration) : 350));
    return { duration, ease: typeof o.ease === 'string' ? o.ease : 'outQuad' };
}

/**
 * Keys that stay unique when a value repeats: the value, then how often it was seen.
 * @param {Array<string>} values
 * @returns {Array<string>}
 */
export function uniqueKeys(values) {
    const seen = new Map();
    return values.map((v) => {
        const n = seen.get(v) ?? 0;
        seen.set(v, n + 1);
        return n ? `${v}#${n}` : v;
    });
}

/** One card's glide: the keys of its last render and the layout over its elements. */
export class GlideLayout {
    constructor() {
        /** @type {string[] | null} */
        this._keys = null;
        /** @type {any} */
        this._layout = null;
        this._pending = false;
        /** @type {Element | null} */
        this._root = null;
        this._selector = '';
        /** glides started: only the latest one's end takes the gliding class off */
        this._run = 0;
    }

    /**
     * Call from willUpdate(): records the elements when this render moves them.
     * @param {Element | null | undefined} root - the element whose children move
     * @param {string} children - selector for the moving elements
     * @param {string[]} keys - the keys this render will show, in order
     * @param {{ duration: number, ease: string } | null} config - glideConfig()
     */
    before(root, children, keys, config) {
        const previous = this._keys;
        this._keys = keys;
        this._pending = false;
        if (!config || !previous || !root || prefersReducedMotion()) return;
        if (previous.length === keys.length && previous.every((k, i) => k === keys[i])) return;
        const createLayout = /** @type {any} */ (window).lcards?.anim?.animejs?.createLayout;
        if (typeof createLayout !== 'function') return;
        // anime.js looks a children selector up from the document, which can't see into
        // a card's shadow root: hand it the elements, taken again before each step
        const elements = () => Array.from(root.querySelectorAll(children));
        if (this._layout?.root !== root) {
            this._layout?.revert();
            this._layout = createLayout(root, { children: elements(), duration: config.duration, ease: config.ease });
            for (const set of [this._layout.properties, this._layout.recordedProperties]) {
                for (const prop of DROPPED_PROPERTIES) set.delete(prop);
            }
        }
        // createLayout pins each element to its measured (border-box) width and height
        // while it glides; on content-box elements that adds the padding again and every
        // cell swells for the length of the glide. The card's CSS makes its moving
        // elements border-box under this class.
        root.classList.add(GLIDING_CLASS);
        this._layout.children = elements();
        this._layout.record();
        this._root = root;
        this._selector = children;
        this._pending = true;
    }

    /**
     * Call from updated(): glides the recorded elements to where the render put them.
     * @param {{ duration: number, ease: string } | null} config - glideConfig()
     */
    after(config) {
        if (!this._pending) return;
        this._pending = false;
        const root = this._root;
        if (!config || !this._layout || !root) {
            root?.classList.remove(GLIDING_CLASS);
            return;
        }
        // the render may have added elements: they enter
        this._layout.children = Array.from(root.querySelectorAll(this._selector));
        const run = ++this._run;
        const done = () => { if (run === this._run) root.classList.remove(GLIDING_CLASS); };
        const timeline = this._layout.animate({ duration: config.duration, ease: config.ease });
        if (typeof timeline?.then === 'function') timeline.then(done); else done();
    }

    /** Stop a glide and forget the layout (disconnect). */
    stop() {
        this._root?.classList.remove(GLIDING_CLASS);
        this._layout?.revert();
        this._layout = null;
        this._keys = null;
        this._pending = false;
        this._root = null;
    }
}
