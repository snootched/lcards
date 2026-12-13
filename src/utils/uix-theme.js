/**
 * LCARdS cards and the theme's UIX card styles.
 *
 * UIX (the card-mod successor every HA-LCARS installation runs) puts a <uix-node>
 * with a <style> into every card's shadow root and fills it with the theme's card
 * styles: `card-mod-card-yaml` in HA-LCARS, about 36 KB of CSS once its templates
 * are rendered, written for stock `ha-card` cards. LCARdS cards draw themselves and
 * use none of it (they read the theme's CSS variables from the page), yet each one
 * carried that stylesheet: 3.8 MB on a view of 106 cards (2026-12-10).
 *
 * UIX picks the theme whose styles apply from a CSS variable it reads on the card's
 * own element: `--uix-theme`, else `--card-mod-theme`. `uix-theme` is the documented
 * theme variable for this; a name that is no theme yields no theme styles. So a card
 * that sets `--uix-theme` to such a name on its host opts out, with no change to UIX
 * or to the theme:
 *
 * - only the theme's styles go: a `uix:` (or `card_mod:`) block in the card's own
 *   config still applies;
 * - custom properties inherit, so a card that hosts other people's cards must give
 *   them the outer value back (the elbow's symbiont: restoreUixTheme());
 * - a theme that does style LCARdS cards through its card YAML sets
 *   `lcards-uix-theme` to its UIX theme name, and they follow it again.
 *
 * Leaf cards use this (button, elbow, slider, chart, data grid, select menu,
 * astrometrics), and so does the layout card, which gives the cards in its grid the
 * outer value back with restoreUixTheme(). The layout view and the MSD leave the
 * variable alone.
 *
 * @module utils/uix-theme
 */
import { css } from 'lit';

/** Not the name of any theme: UIX finds no theme styles for it. */
export const UIX_NO_THEME = 'lcards-no-uix-theme';

/** For a leaf card's `static get styles()`. */
export const uixThemeOptOut = css`
    :host {
        --uix-theme: var(--lcards-uix-theme, lcards-no-uix-theme);
    }
`;

/**
 * Give the cards inside `container` the UIX theme that applies outside `card`
 * (the opted-out LCARdS card that holds them), so they keep the theme's styles.
 * @param {HTMLElement} container - the element the other cards are mounted in
 * @param {Element} card - the LCARdS card whose shadow root holds `container`
 */
export function restoreUixTheme(container, card) {
    // What the card itself would inherit: its parent's value (the page's, or an
    // ancestor's own theme). Nothing set there: `initial`, and UIX falls back to
    // `--card-mod-theme`, which this module never touches.
    const outside = card.parentElement ?? /** @type {any} */ (card.getRootNode?.())?.host ?? document.documentElement;
    const outer = getComputedStyle(outside).getPropertyValue('--uix-theme').trim();
    const value = outer && outer !== UIX_NO_THEME ? outer : 'initial';
    if (container.style.getPropertyValue('--uix-theme') !== value) container.style.setProperty('--uix-theme', value);
}
