/**
 * @fileoverview LCARdS Core Fonts Pack
 *
 * Registers all built-in LCARdS fonts with AssetManager.
 * Font metadata is sourced from core_fonts.json and converted
 * to the font_assets format expected by PackManager.
 *
 * Pack key:  core_fonts
 * Registry:  AssetManager → font_assets.*
 *
 * Fonts: every key in core_fonts.json. Keys marked byof are not shipped (their
 * licence can't be confirmed): their CSS loads the user's own copy from
 * /config/www/lcards/fonts/ or the fallback (src/assets/fonts/fonts.json,
 * scripts/generate-font-css.js).
 *
 * Pack system guide: doc/architecture/subsystems/pack-system.md
 */

import coreFontsJson from './core_fonts.json';

const font_assets = {};
Object.entries(coreFontsJson.fonts).forEach(([key, fontMeta]) => {
  const fm = /** @type {any} */ (fontMeta);
  font_assets[key] = {
    url:         fm.external ? fm.url : `/lcards/fonts/${fm.cssFile}`,
    displayName: fm.displayName,
    category:    fm.category,
    legacyName:  fm.legacyName,
    description: fm.description,
    external:    fm.external || false,
    autoLoad:    fm.autoLoad || false,
    byof:        fm.byof || false,
    fallback:    fm.fallback
  };
});

export const CORE_FONTS_PACK = {
  id:          coreFontsJson.id,
  name:        coreFontsJson.name,
  version:     coreFontsJson.version,
  description: coreFontsJson.description,
  font_assets
};
