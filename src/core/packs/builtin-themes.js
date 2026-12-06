/**
 * Builtin Themes Pack
 *
 * Contains all builtin LCARS theme definitions with token-based styling.
 * Also includes the chart card's animation presets.
 *
 * @module core/packs/themes/builtin-themes
 */

import { lcardsDefaultTokens } from './themes/tokens/lcardsDefaultTokens.js';

/**
 * Builtin Themes Pack
 * Provides theme tokens and chart animation presets
 */
export const BUILTIN_THEMES_PACK = {
  id: 'builtin_themes',
  version: __LCARDS_VERSION__,

  // Token-based themes
  themes: {
    'lcards-default': {
      id: 'lcards-default',
      name: 'LCARdS Default',
      description: 'Default LCARdS theme with HA-LCARS integration',
      tokens: lcardsDefaultTokens
    }
  },

  // Default theme
  defaultTheme: 'lcards-default',

  /**
   * Chart Animation Presets (style.animation.preset on the chart card)
   *
   * duration: first draw (ms); easing: an Apache ECharts easing name;
   * stagger: delay between series (ms); update_duration: data updates (ms).
   */
  chartAnimationPresets: {
    /** LCARS Standard: smooth and professional; the default look */
    lcars_standard: { enabled: true, duration: 800, easing: 'cubicInOut', stagger: 150, update_duration: 350 },

    /** LCARS Dramatic: slow, sweeping entrance for showcase displays */
    lcars_dramatic: { enabled: true, duration: 1200, easing: 'cubicOut', stagger: 200, update_duration: 500 },

    /** LCARS Minimal: quick and subtle */
    lcars_minimal: { enabled: true, duration: 400, easing: 'cubicIn', stagger: 0, update_duration: 200 },

    /** LCARS Realtime: no entrance, fast data updates for live sensors */
    lcars_realtime: { enabled: true, duration: 0, easing: 'linear', stagger: 0, update_duration: 100 },

    /** LCARS Alert: quick and attention-grabbing for alerts and warnings */
    lcars_alert: { enabled: true, duration: 600, easing: 'cubicOut', stagger: 100, update_duration: 250 },

    /** None: no animation (performance, accessibility) */
    none: { enabled: false, duration: 0, easing: 'linear', stagger: 0, update_duration: 0 }
  }
};
