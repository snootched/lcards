/**
 * @fileoverview LCARdS Built-in Sound Pack
 *
 * Provides the default "lcards_default" audio scheme and associated audio assets.
 *
 * Source audio files live in src/assets/sounds/lcards_default/ and are copied to
 * custom_components/lcards/sounds/lcards_default/ by the build's copy-assets step.
 * Served at runtime from /lcards/sounds/lcards_default/<asset>.mp3
 *
 * Asset key conventions:
 *   lcards_default_<event>   e.g. lcards_default_tap, lcards_default_nav
 *
 * To replace a placeholder with real audio:
 *   1. Drop the .mp3 into src/assets/sounds/lcards_default/ (same filename)
 *   2. Run npm run build:integration and hard-refresh HA.
 *
 * Sound scheme format (sound_schemes):
 *   { schemeName: { eventKey: assetKey | null } }
 *   null  = silence that event within this scheme
 *   omitting a key = fall through to silence
 *
 * Audio asset format (audio_assets):
 *   { assetKey: { url: string, description: string } }
 */

const BASE_URL = '/lcards/sounds/lcards_default';

// ──────────────────────────────────────────────────────────────
// AUDIO ASSET REGISTRY
// Each entry is registered with AssetManager under the given key.
// ──────────────────────────────────────────────────────────────
const AUDIO_ASSETS = {
  // ── Card interactions ──
  lcards_default_tap: {
    url: `${BASE_URL}/tap.mp3`,
    description: 'Short single-beep for card taps',
  },
  lcards_default_hold: {
    url: `${BASE_URL}/hold.mp3`,
    description: 'Low confirmation tone for hold actions',
  },
  lcards_default_double_tap: {
    url: `${BASE_URL}/double_tap.mp3`,
    description: 'Two-note beep for double-tap',
  },
  lcards_default_hover: {
    url: `${BASE_URL}/hover.mp3`,
    description: 'Subtle hover tick (desktop only)',
  },

  // ── Toggle / slider ──
  lcards_default_toggle_on: {
    url: `${BASE_URL}/toggle_on.mp3`,
    description: 'Rising tone for toggle → on',
  },
  lcards_default_toggle_off: {
    url: `${BASE_URL}/toggle_off.mp3`,
    description: 'Falling tone for toggle → off',
  },
  lcards_default_slider_grab: {
    url: `${BASE_URL}/slider_grab.mp3`,
    description: 'Soft click when grabbing a slider',
  },
  lcards_default_slider_release: {
    url: `${BASE_URL}/slider_release.mp3`,
    description: 'Soft click on slider release',
  },

  // ── Navigation ──
  lcards_default_nav: {
    url: `${BASE_URL}/nav.mp3`,
    description: 'Page / view navigation',
  },
  lcards_default_menu_expand: {
    url: `${BASE_URL}/menu_expand.mp3`,
    description: 'Sidebar hamburger expand / collapse',
  },
  lcards_default_dialog_open: {
    url: `${BASE_URL}/dialog_open.mp3`,
    description: 'Dialog open chime',
  },
  lcards_default_dialog_close: {
    url: `${BASE_URL}/dialog_close.mp3`,
    description: 'Dialog close / dismiss',
  },
  lcards_default_dashboard_edit_start: {
    url: `${BASE_URL}/dashboard_edit_start.mp3`,
    description: 'Dashboard edit mode entered',
  },
  lcards_default_dashboard_edit_save: {
    url: `${BASE_URL}/dashboard_edit_save.mp3`,
    description: 'Dashboard edit mode saved / exited',
  },

  // ── Alerts ──
  lcards_default_alert_red: {
    url: `${BASE_URL}/alert_red.mp3`,
    description: 'Alert activation klaxon',
  },
  lcards_default_alert_yellow: {
    url: `${BASE_URL}/alert_yellow.mp3`,
    description: 'Alert activation klaxon',
  },
  lcards_default_alert_blue: {
    url: `${BASE_URL}/alert_blue.mp3`,
    description: 'Alert activation klaxon',
  },
  lcards_default_alert_gray: {
    url: `${BASE_URL}/alert_gray.mp3`,
    description: 'Alert activation klaxon',
  },
  lcards_default_alert_black: {
    url: `${BASE_URL}/alert_black.mp3`,
    description: 'Alert activation klaxon',
  },
  lcards_default_alert_clear: {
    url: `${BASE_URL}/alert_clear.mp3`,
    description: 'Alert cleared: all-clear tone',
  },
  lcards_default_system_ready: {
    url: `${BASE_URL}/system_ready.mp3`,
    description: 'LCARdS system ready chime',
  },
  lcards_default_error: {
    url: `${BASE_URL}/error.mp3`,
    description: 'System error tone',
  },
  lcards_default_notification: {
    url: `${BASE_URL}/notification.mp3`,
    description: 'General notification tone',
  },
};

// ──────────────────────────────────────────────────────────────
// SOUND SCHEME DEFINITION
// Maps every SoundManager event type to an audio asset key.
// null  = explicitly silence that event.
// Omitted events fall through to silence.
// ──────────────────────────────────────────────────────────────
const LCARDS_DEFAULT_SCHEME = {
  // Card interactions
  card_tap:          'lcards_default_tap',
  card_hold:         'lcards_default_hold',
  card_double_tap:   'lcards_default_double_tap',
  card_hover:        'lcards_default_hover',
  card_denied:       'key_ok_6',   // an action that could not run (asset from the lcards_beeps pack)
  toggle_on:         'lcards_default_toggle_on',
  toggle_off:        'lcards_default_toggle_off',
  slider_drag_start: 'lcards_default_slider_grab',
  slider_drag_end:   'lcards_default_slider_release',
  slider_change:     null,      // No sound on every value tick (too noisy)
  more_info_open:    'lcards_default_dialog_open',
  keypad_accept:     'computer_activate',       // the keypad's entry was accepted (lcards_beeps)
  keypad_denied:     'lcards_default_error',    // Home Assistant refused the entry
  keypad_clear:      'screen_scroll_1',         // CLR (lcards_beeps)

  // UI navigation
  nav_page:             'lcards_default_nav',
  menu_expand:          'lcards_default_menu_expand',
  dialog_open:          'lcards_default_dialog_open',
  dialog_close:         'lcards_default_dialog_close',
  dashboard_edit_start: 'lcards_default_dashboard_edit_start',
  dashboard_edit_save:  'lcards_default_dashboard_edit_save',

  // Alerts & system — per alert level
  alert_red:         'lcards_default_alert_red',
  alert_yellow:      'lcards_default_alert_yellow',
  alert_blue:        'lcards_default_alert_blue',
  alert_gray:        'lcards_default_alert_gray',
  alert_black:       'lcards_default_alert_black',
  alert_clear:       'lcards_default_alert_clear',
  system_ready:      'lcards_default_system_ready',
  error:             'lcards_default_error',
  notification:      'lcards_default_notification',
};

// ──────────────────────────────────────────────────────────────
// PACK EXPORT
// ──────────────────────────────────────────────────────────────
export const BUILTIN_SOUNDS_PACK = {
  id:          'lcards_sounds_default',
  version:     __LCARDS_VERSION__,
  name:        'LCARdS Default Sounds',
  description: 'Default LCARS-inspired sound scheme for LCARdS UI interactions',

  /** Registered with AssetManager → accessible as audio assets in override picker */
  audio_assets: AUDIO_ASSETS,

  /** Registered with SoundManager → available in the Sound Scheme dropdown */
  sound_schemes: {
    lcards_default: LCARDS_DEFAULT_SCHEME,
  },
};
