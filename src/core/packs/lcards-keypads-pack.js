/**
 * LCARdS Keypads Pack
 *
 * Keypad style presets: the whole look of a keypad card (the key button preset,
 * the colours the keys take in turn, settings per key role, the readout).
 *
 * Pack key:  lcards_keypads
 * Registry:  StylePresetManager → style_presets.keypad.*
 *
 * Schema reference:   src/cards/schemas/keypad-schema.js (doc/cards/keypad/index.md)
 * Pack system guide:  doc/architecture/subsystems/pack-system.md
 */

import { KEYPAD_PRESETS } from './style-presets/keypads/index.js';

/**
 * Registered by PackManager → StylePresetManager.
 * The keypad card reads them with:
 *   window.lcards.core.stylePresetManager.getPreset('keypad', 'blocks')
 */
export const LCARDS_KEYPADS_PACK = {
  id:          'lcards_keypads',
  name:        'LCARdS Keypads',
  version:     __LCARDS_VERSION__,
  description: 'Keypad style presets: blocks, pills, outline and tiles',

  style_presets: {
    keypad: KEYPAD_PRESETS
  }
};
