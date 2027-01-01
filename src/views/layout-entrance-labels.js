/**
 * What the editors call each entrance effect (src/views/layout-entrance.js, ENTRANCE_PRESETS): one list, for
 * the layout's own Entrance section and for a starter that offers the effects. Plain names and nothing else:
 * a layout starter imports it and must stay a module that runs anywhere (scripts, tests).
 * @type {Record<string, string>}
 */
export const ENTRANCE_LABELS = { fade: 'Fade', slide: 'Slide', scale: 'Grow', flicker: 'Flicker', 'power-fluctuation': 'Power surge', glitch: 'Glitch', crt: 'CRT power on' };
