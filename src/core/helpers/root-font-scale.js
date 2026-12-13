/**
 * The HA-LCARS text size on the page's root element.
 *
 * HA-LCARS has an optional LCARS Font Scale helper (input_number.lcars_font_scale,
 * 1 is the normal size). The theme scales what it can reach through UIX: the text
 * Home Assistant sizes with its --ha-font-size-* variables. But Home Assistant also
 * sizes text in rem (the rows of every settings table, filters, search boxes), and
 * a rem follows the font size of the root element, which no theme can set. HA-LCARS's
 * own lcars.js sets it; LCARdS is on every page too and does the same, so the helper
 * reaches all text whether or not that script is installed. Both write the same two
 * values from the same helper, so they agree.
 *
 * Only under an HA-LCARS theme (one that defines --lcars-ui-primary) and only when
 * the helper exists; at a scale of 1 nothing is set.
 *
 * @module core/helpers/root-font-scale
 */

/** Home Assistant's root font size (frontend typography.globals.ts: `html { font-size: 14px }`). */
export const ROOT_FONT_PX = 14;
export const FONT_SCALE_MIN = 0.5;
export const FONT_SCALE_MAX = 2;

/**
 * The scale to apply for a helper state: 1 when there is no usable value.
 * @param {unknown} state - the helper's state, or null / undefined when it does not exist
 * @returns {number}
 */
export function fontScaleFromState(state) {
    if (state === null || state === undefined || state === '') return 1;
    const value = Number(state);
    if (!Number.isFinite(value) || value <= 0) return 1;
    return Math.min(FONT_SCALE_MAX, Math.max(FONT_SCALE_MIN, value));
}

/**
 * Whether an HA-LCARS theme is applied to the page (its variables are on the root).
 * @param {HTMLElement|undefined} [root]
 * @returns {boolean}
 */
export function haLcarsThemeActive(root = globalThis.document?.documentElement) {
    if (!root || typeof getComputedStyle !== 'function') return false;
    return getComputedStyle(root).getPropertyValue('--lcars-ui-primary').trim() !== '';
}

/**
 * Set (or, at 1, remove) the root font size and Home Assistant's font scale.
 * @param {number} scale
 * @param {HTMLElement|undefined} [root]
 */
export function applyRootFontScale(scale, root = globalThis.document?.documentElement) {
    if (!root) return;
    if (scale === 1) {
        root.style.removeProperty('font-size');
        root.style.removeProperty('--ha-font-size-scale');
        return;
    }
    root.style.setProperty('font-size', `${ROOT_FONT_PX * scale}px`);
    root.style.setProperty('--ha-font-size-scale', String(scale));
}
