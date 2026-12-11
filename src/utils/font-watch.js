/**
 * One font watcher for every card on the page.
 *
 * Cards measure text (text fit, text backgrounds) with whatever font is available at
 * the time; when a font finishes loading they must measure again. Each card used to
 * keep its own `loadingdone` listener, wait for `document.fonts.ready` on every
 * connect (reading it brings the document's style up to date, once per card) and, on
 * the button family, wait for Antonio and render again whether or not anything had
 * loaded. A view of 110 cards did all of that 110 times while it was being built.
 *
 * Here: one `loadingdone` listener for the page. When fonts finish loading, the text
 * measurement cache is cleared once and every watching card renders once.
 */
import { lcardsLog } from './lcards-logging.js';

/** @type {Set<{ isConnected: boolean, requestUpdate: () => void }>} */
const watchers = new Set();
let listening = false;

/** Fonts finished loading: measure again, once for the page. */
function onFontsLoaded() {
    /** @type {any} */ (window).lcards?.clearTextMeasureCache?.();
    lcardsLog.debug(`[font-watch] Fonts loaded, ${watchers.size} card(s) render again`);
    for (const card of watchers) {
        if (card.isConnected) card.requestUpdate();
    }
}

/**
 * Render `card` again whenever fonts finish loading, until the returned function is
 * called (on disconnect).
 * @param {{ isConnected: boolean, requestUpdate: () => void }} card
 * @returns {() => void} stop watching
 */
export function watchFonts(card) {
    if (typeof document === 'undefined' || !document.fonts) return () => {};
    if (!listening) {
        listening = true;
        // Loads already under way when this is added still end in `loadingdone`
        document.fonts.addEventListener('loadingdone', onFontsLoaded);
    }
    watchers.add(card);
    return () => { watchers.delete(card); };
}

/** Font specs that are loaded, or being loaded right now. @type {Map<string, true|Promise<void>>} */
const ensured = new Map();

/**
 * Ask the browser for a font the cards measure with before it is painted (`spec` as
 * for `document.fonts.load()`, e.g. `'100 56px Antonio'`). Once per page while it
 * loads and after it has loaded; the cards render again through `loadingdone`, and
 * not at all when the font was there already. A family the page does not know yet
 * (its stylesheet has not arrived) is asked for again by the next card.
 * @param {string} spec
 */
export function ensureFont(spec) {
    if (typeof document === 'undefined' || !document.fonts?.load) return;
    if (ensured.has(spec)) return;
    const loading = document.fonts.load(spec).then((faces) => {
        if (faces.length) ensured.set(spec, true);
        else ensured.delete(spec);
    }, (error) => {
        ensured.delete(spec);
        lcardsLog.debug(`[font-watch] Font check failed for ${spec}: ${error?.message}`);
    });
    ensured.set(spec, loading);
}
