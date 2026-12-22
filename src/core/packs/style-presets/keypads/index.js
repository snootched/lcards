/**
 * Keypad Style Presets
 *
 * The whole look of a keypad card (src/cards/lcards-keypad.js): the card's code
 * holds only what the keys do. A preset has:
 *
 * - `key`:    the button config every key starts from (a button preset, text,
 *             animations); the card's `button_template` goes over it. Its `style`
 *             is the shape that goes with its button preset (a border, a radius):
 *             a key given another button preset does not take it.
 * - `colors`: the colours the keys take in turn (a role with a `color` of its own keeps it).
 *             A colour goes on a key's fill, or on its border and text when the key's
 *             button preset has no fill (outline): the card works that out per key.
 * - `roles`:  settings per key role: `label`, `icon` and `color`, and button config
 *             (`style`, `text`, `animations`, `preset`) over `key`. The readout is
 *             a display, not a key: it takes only its role's settings.
 * - `decorations`: whether keys show the small number in their corner (styled by
 *             `key.text.code`); off unless a preset or the card turns it on.
 * - `icon_only`: button config for a key that has an icon and no label (the icon centred, no icon strip).
 * - `grid`:   the grid the built-in key sets use; the card's `grid` goes over it.
 *
 * Colours are theme tokens (components.keypad in lcardsDefaultTokens.js). A key's
 * background is a plain colour, not a state map, so it holds whatever the entity's state.
 *
 * @module core/packs/style-presets/keypads
 */

/** A role's colour as a key background */
const background = (/** @type {string} */ color) => ({ card: { color: { background: color } } });

export const KEYPAD_PRESETS = {
  // =====================================
  // BASE - what every keypad preset builds on
  // =====================================
  base: {
    key: {
      preset: 'keypad',
      // a short brighten and grow on every press
      animations: [
        { trigger: 'on_tap', preset: 'pulse', loop: 1, duration: 140, params: { max_scale: 1.05, max_brightness: 1.35 } }
      ],
      text: {
        // a large label whatever button preset the keys take (the keypad button preset
        // puts it bottom right); a long one (ARM AWAY) shrinks, then wraps
        label: { font_size_percent: 42, fit: true },
        // the small number in the corner (decorations)
        code: { position: 'top-left', font_size_percent: 24 }
      }
    },
    colors: [
      'theme:components.keypad.key.first',
      'theme:components.keypad.key.second',
      'theme:components.keypad.key.third',
      'theme:components.keypad.key.fourth'
    ],
    decorations: false,
    // a key with an icon and an empty label: the icon alone, in the middle of the key
    icon_only: {
      icon_area: 'none',
      icon_style: { position: 'center', size: 32 }
    },
    grid: { columns: 3, gap: '8px' },
    roles: {
      readout: {
        preset: 'keypad',
        style: background('transparent'),
        text: {
          label: { position: 'center-right', font_size_percent: 60, color: 'theme:components.keypad.readout', letter_spacing: '0.1em' }
        },
        // a refused entry shakes; an accepted one brightens once
        animations: [
          { trigger: 'on_denied', preset: 'shake' },
          { trigger: 'on_accepted', preset: 'pulse', loop: 1, duration: 400, params: { max_scale: 1.04, max_brightness: 1.6 } }
        ]
      },
      clear: { label: 'CLR', color: 'theme:components.keypad.clear' },
      backspace: { label: 'DEL', color: 'theme:components.keypad.backspace' },
      enter: { label: 'ENT', color: 'theme:components.keypad.enter' }
    }
  },

  // =====================================
  // BLOCKS - rounded blocks, the label large in the bottom-right corner (the default)
  // =====================================
  blocks: {
    extends: 'keypad.base',
    description: 'Rounded blocks with the label large in the bottom-right corner'
  },

  // =====================================
  // PILLS - lozenge keys, centred labels
  // =====================================
  pills: {
    extends: 'keypad.base',
    description: 'Pill-shaped keys with centred labels',
    key: {
      preset: 'lozenge',
      text: {
        label: { position: 'center', font_size_percent: 50, fit: true }
      }
    }
  },

  // =====================================
  // OUTLINE - outlined keys (the Picard-era look): the colour on the border and the label
  // =====================================
  outline: {
    extends: 'keypad.base',
    description: 'Outlined keys with rounded corners: each key\'s colour is on its border and its label',
    key: {
      preset: 'outline',
      style: { border: { width: 3, radius: 14 } },
      text: {
        label: { position: 'center', font_size_percent: 50, fit: true }
      }
    },
  },

  // =====================================
  // TILES - square tiles set close together, centred labels
  // =====================================
  tiles: {
    extends: 'keypad.base',
    description: 'Square tiles set close together, the label centred',
    key: {
      preset: 'barrel',
      text: {
        label: { position: 'center', font_size_percent: 55, fit: true }
      }
    },
    grid: { columns: 3, gap: '3px' }
  }
};
