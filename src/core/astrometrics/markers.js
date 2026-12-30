/**
 * Point markers as small inline SVGs in `currentColor` (the label's colour,
 * so a CSS variable colour stays live). `moon_phase` draws the lit part of
 * the moon from its illuminated fraction.
 *
 * @module core/astrometrics/markers
 */

import { MARKERS } from './names.js';

export { MARKERS };

/** @type {Record<string, string>} */
const SHAPES = {
  dot: '<svg width="10" height="10" viewBox="-5 -5 10 10"><circle r="3.5" fill="currentColor"/></svg>',
  triangle: '<svg width="12" height="12" viewBox="-6 -6 12 12"><path d="M0 -5 L5 4 L-5 4Z" fill="currentColor"/></svg>',
  diamond: '<svg width="12" height="12" viewBox="-6 -6 12 12"><path d="M0 -5 L5 0 L0 5 L-5 0Z" fill="currentColor"/></svg>',
  square: '<svg width="10" height="10" viewBox="-5 -5 10 10"><rect x="-3.5" y="-3.5" width="7" height="7" fill="currentColor"/></svg>',
  reticle: '<svg width="22" height="22" viewBox="-11 -11 22 22"><circle r="7" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M0 -11V-4M0 4V11M-11 0H-4M4 0H11" stroke="currentColor" stroke-width="1.5"/></svg>',
  // corner brackets round a centre dot (a targeting frame)
  corners: '<svg width="24" height="24" viewBox="-12 -12 24 24"><path d="M-11 -5V-11H-5M5 -11H11V-5M11 5V11H5M-5 11H-11V5" fill="none" stroke="currentColor" stroke-width="2"/><circle r="1.6" fill="currentColor"/></svg>',
  // two arcs, ( and ), round a centre dot (the bracket arcs of the button component, as a mark)
  brackets: '<svg width="24" height="24" viewBox="-12 -12 24 24"><path d="M-5.5 -10.4A12 12 0 0 0 -5.5 10.4M5.5 -10.4A12 12 0 0 1 5.5 10.4" fill="none" stroke="currentColor" stroke-width="2.2"/><circle r="1.6" fill="currentColor"/></svg>',
  // a dashed ring, dark under the dashes: something that belongs to the point and has no edge of its own (an alert with no outline)
  ring: '<svg width="72" height="72" viewBox="-36 -36 72 72"><circle r="32" fill="none" stroke="var(--primary-background-color, black)" stroke-width="7"/><circle r="32" fill="none" stroke="currentColor" stroke-width="4" stroke-dasharray="9 6.7"/></svg>',
  // a starship from above, bow up: saucer, secondary hull, two nacelles
  ship: '<svg width="16" height="16" viewBox="-8 -8 16 16"><circle cy="-3.6" r="3.6" fill="currentColor"/><ellipse cy="2.4" rx="1.4" ry="2.8" fill="currentColor"/><path d="M-1 2.2L-3.9 3.8M1 2.2L3.9 3.8" stroke="currentColor" stroke-width="1"/><rect x="-5.4" y="0.6" width="1.6" height="7" rx="0.8" fill="currentColor"/><rect x="3.8" y="0.6" width="1.6" height="7" rx="0.8" fill="currentColor"/></svg>',
  // a starbase from the side: Spacedock's dome, stem and base
  starbase: '<svg width="18" height="18" viewBox="-9 -9 18 18"><path d="M-7.5 -0.5C-7.5 -6 7.5 -6 7.5 -0.5Z" fill="currentColor"/><rect x="-1.4" y="-1" width="2.8" height="6.5" fill="currentColor"/><ellipse cy="6.2" rx="3.4" ry="1.4" fill="currentColor"/></svg>'
};

/** Marker size in px (its box is centred on the point) */
export const MARKER_SIZE = { dot: 10, triangle: 12, diamond: 12, square: 10, reticle: 22, corners: 24, brackets: 24, ring: 72, ship: 16, starbase: 18, moon_phase: 16, none: 0 };
/** The size of a marker from a file of the user's (`marker.src`) when `size` is not set, px */
export const MARKER_IMAGE_SIZE = 32;

/**
 * A point's `marker` as it is drawn: a built-in name, or `{ shape, src, size, tint, border }`.
 * `shape` is the built-in drawn (`image` for a file, `none` for nothing), `size` its width
 * and height in px (null: the shape's own), `src` the file, `tint` whether the file is
 * painted in the point's colour (its see-through parts are what shapes it) or keeps its own.
 * `border`: a dark edge round it, so it reads on a bright map.
 * @param {any} marker
 * @returns {{ shape: string, size: number | null, src: string | null, tint: boolean, border: boolean }}
 */
export function markerOf(marker) {
  const none = { shape: 'none', size: null, src: null, tint: true, border: false };
  if (typeof marker === 'string') return /** @type {readonly string[]} */ (MARKERS).includes(marker) ? { ...none, shape: marker } : none;
  if (!marker || typeof marker !== 'object' || Array.isArray(marker)) return none;
  const border = marker.border === true;
  const n = Number(marker.size);
  const size = marker.size !== undefined && marker.size !== null && Number.isFinite(n) && n > 0 ? Math.min(256, Math.max(4, n)) : null;
  if (typeof marker.src === 'string' && marker.src.trim()) return { shape: 'image', size: size ?? MARKER_IMAGE_SIZE, src: marker.src.trim(), tint: marker.tint !== false, border };
  const shape = typeof marker.shape === 'string' && /** @type {readonly string[]} */ (MARKERS).includes(marker.shape) ? marker.shape : 'none';
  return { ...none, shape, size: shape === 'none' ? null : size, border: border && shape !== 'none' };
}

/**
 * The lit part of a moon disc of radius r: the limb half plus the
 * terminator, an ellipse whose half-width is r * |1 - 2 * fraction|.
 * Waxing is lit on the right (as seen from the northern hemisphere).
 * @param {number} fraction - 0 new to 1 full
 * @param {boolean} waxing
 * @param {number} [r]
 */
export function moonPhasePath(fraction, waxing, r = 6) {
  const f = Math.min(1, Math.max(0, fraction));
  const k = +(r * Math.abs(1 - 2 * f)).toFixed(3);
  const limb = waxing ? 1 : 0;
  // Gibbous: the terminator bulges into the dark half
  const term = f > 0.5 ? limb : 1 - limb;
  return `M0 ${-r} A${r} ${r} 0 0 ${limb} 0 ${r} A${k} ${r} 0 0 ${term} 0 ${-r}Z`;
}

/**
 * @param {string} name
 * @param {{ fraction?: number, waxing?: boolean }} [moon]
 * @param {number | null} [size] - width and height in px (default: the shape's own); the lines grow with it
 * @returns {string} SVG markup, '' for none or an unknown name
 */
export function markerSvg(name, moon, size) {
  let svg = SHAPES[name] ?? '';
  if (name === 'moon_phase') {
    const d = moonPhasePath(moon?.fraction ?? 0.5, moon?.waxing ?? true);
    svg = `<svg width="16" height="16" viewBox="-8 -8 16 16"><circle r="6" fill="none" stroke="currentColor" stroke-width="1" opacity="0.45"/><path d="${d}" fill="currentColor"/></svg>`;
  }
  const px = Number(size);
  if (!svg || !Number.isFinite(px) || px <= 0) return svg;
  return svg.replace(/^<svg width="[\d.]+" height="[\d.]+"/, `<svg width="${px}" height="${px}"`);
}
