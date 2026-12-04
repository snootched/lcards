/**
 * The font picker's options, in order: Core (Antonio), the shipped Standard and
 * Alien fonts A to Z, the user's own fonts (My fonts, LCARdS Config > Fonts), then
 * the bring-your-own (BYOF) fonts the user has a file for, then the BYOF fonts they
 * don't. Pure: the font list comes from AssetManager.listFonts() (user fonts carry
 * `user`, `installed`, `missingFiles`), the installed keys from listInstalledUserFonts().
 */

const CATEGORY_ORDER = ['Core', 'Standard', 'Alien'];

/** @typedef {{key: string, displayName?: string, category?: string, byof?: boolean, user?: boolean, installed?: boolean, missingFiles?: number}} FontInfo */

/** The display name without its "[Alien] " group prefix (the picker's sections say it) */
const plainName = (/** @type {FontInfo} */ font) => String(font.displayName || font.key).replace(/^\[[^\]]*\]\s*/, '').replace(/\s*\(Default\)$/, '');
const sortName = (/** @type {FontInfo} */ font) => plainName(font).toLowerCase();

/** The picker's section headers, in order */
export const FONT_SECTIONS = Object.freeze({
  Core: 'Default',
  Standard: 'Standard',
  Alien: 'Alien scripts',
  user: 'My fonts',
  installed: 'Bring your own: installed',
  byof: 'Bring your own: not installed',
});

/**
 * @param {FontInfo[]} fonts
 * @param {Set<string>} [installed] - BYOF keys with a copy in the user's fonts folder
 * @returns {Array<{value: string, label: string, name: string, section: string, alien: boolean, missing: boolean}>}
 *   label: the full label ("Handel Gothic (BYOF)"); name: without group prefix or
 *   suffix, for under a section header; section: a FONT_SECTIONS value
 */
export function fontOptions(fonts, installed = new Set()) {
  const rank = (/** @type {FontInfo} */ font) => {
    if (font.user) return 5;
    if (!font.byof) {
      const c = CATEGORY_ORDER.indexOf(font.category ?? '');
      return c < 0 ? CATEGORY_ORDER.length : c;
    }
    return installed.has(font.key) ? 10 : 11;
  };
  return [...fonts]
    .sort((a, b) => rank(a) - rank(b) || sortName(a).localeCompare(sortName(b)))
    .map((font) => {
      const display = font.displayName || font.key;
      if (font.user) {
        // a user font whose files are gone (or not chosen yet) draws as Antonio
        const missing = font.installed === false;
        return { value: font.key, label: missing ? `${display} (file missing)` : display, name: display, section: FONT_SECTIONS.user, alien: false, missing };
      }
      const mine = installed.has(font.key);
      const section = font.byof
        ? (mine ? FONT_SECTIONS.installed : FONT_SECTIONS.byof)
        : FONT_SECTIONS[/** @type {'Core'|'Standard'|'Alien'} */ (font.category)] ?? FONT_SECTIONS.Standard;
      return {
        value: font.key,
        label: font.byof ? `${display} (${mine ? 'BYOF, installed' : 'BYOF'})` : display,
        name: plainName(font),
        section,
        alien: font.category === 'Alien',
        missing: false,
      };
    });
}

/**
 * Font keys in a "My fonts" media-source listing (top-level files named
 * <key>.woff2|.woff|.otf|.ttf).
 * @param {{children?: Array<{media_content_id?: string, can_expand?: boolean}>}} listing
 * @returns {Set<string>}
 */
export function installedFontKeys(listing) {
  const keys = new Set();
  for (const child of listing?.children || []) {
    if (child.can_expand) continue;
    const m = /\/my_fonts\/([^/]+)\.(woff2?|otf|ttf)$/i.exec(child.media_content_id || '');
    if (m) keys.add(m[1]);
  }
  return keys;
}
