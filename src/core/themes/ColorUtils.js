/**
 * @fileoverview ColorUtils - Complete color manipulation utilities
 *
 * Provides color transformation functions for use in computed tokens.
 * Supports hex, rgb, rgba, hsl, hsla, and CSS variable color formats.
 * Handles CSS variables by using modern CSS color-mix() for runtime computation.
 *
 * @module msd/themes/ColorUtils
 */

import { lcardsLog } from '../../utils/lcards-logging.js';
import { parseColor as parseCssColor, isCssColor } from './color-syntax.js';
import { oklchToRgb } from './themeGeneratorCore.js';

/**
 * ColorUtils - Utilities for color manipulation
 *
 * All methods handle CSS variables using CSS color-mix() for runtime computation.
 * Direct color values (hex, rgb) are computed at load time.
 */
export class ColorUtils {
  /** Lazily created 2D context used to normalise CSS colour names (see _parseColor). @type {CanvasRenderingContext2D | null | undefined} */
  static _probeCtx;

  /**
   * Darken a color by percentage
   *
   * @param {string} color - Color value (hex, rgb, or CSS variable)
   * @param {number} [percent=0.2] - Percentage to darken (0-1)
   * @returns {string} Darkened color
   *
   * @example
   * ColorUtils.darken('#FF9900', 0.2) // Returns 'rgb(204, 122, 0)'
   * ColorUtils.darken('var(--lcars-orange)', 0.3) // Returns 'color-mix(in srgb, var(--lcars-orange) 70%, black 30%)'
   */
  static darken(color, percent = 0.2) {
    // CSS variables (and colours only the browser can read) use color-mix() for runtime computation
    if (this._needsColorMix(color)) {
      const percentage = Math.round(percent * 100);
      return `color-mix(in srgb, ${color} ${100 - percentage}%, black ${percentage}%)`;
    }

    // Handle direct colors - compute at load time
    const rgb = this._parseColor(color);
    if (!rgb) {
      // Check if this looks like an unresolved token reference
      if (typeof color === 'string' && color.includes('.') && !color.startsWith('#') && !color.startsWith('rgb')) {
        lcardsLog.warn(`[ColorUtils] darken() received what appears to be an unresolved token: '${color}' - returning unchanged`);
      }
      return color;
    }

    const darkened = rgb.map(val => Math.max(0, Math.round(val * (1 - percent))));
    return this._formatRgb(darkened, this._parseColorAlpha(color));
  }

  /**
   * Lighten a color by percentage
   *
   * @param {string} color - Color value
   * @param {number} [percent=0.2] - Percentage to lighten (0-1)
   * @returns {string} Lightened color
   *
   * @example
   * ColorUtils.lighten('#FF9900', 0.2) // Returns 'rgb(255, 173, 51)'
   * ColorUtils.lighten('var(--lcars-orange)', 0.2) // Returns 'color-mix(in srgb, var(--lcars-orange) 80%, white 20%)'
   */
  static lighten(color, percent = 0.2) {
    // CSS variables (and colours only the browser can read) use color-mix()
    if (this._needsColorMix(color)) {
      const percentage = Math.round(percent * 100);
      const result = `color-mix(in srgb, ${color} ${100 - percentage}%, white ${percentage}%)`;
      return result;
    }

    // Handle direct colors
    const rgb = this._parseColor(color);
    if (!rgb) {
      // Check if this looks like an unresolved token reference
      if (typeof color === 'string' && color.includes('.') && !color.startsWith('#') && !color.startsWith('rgb')) {
        lcardsLog.warn(`[ColorUtils] lighten() received what appears to be an unresolved token: '${color}' - returning unchanged`);
      }
      lcardsLog.debug(`[ColorUtils.lighten] Unable to parse color, returning unchanged:`, color);
      return color;
    }

    const lightened = rgb.map(val => Math.min(255, Math.round(val + (255 - val) * percent)));
    return this._formatRgb(lightened, this._parseColorAlpha(color));
  }

  /**
   * Adjust alpha/opacity of a color
   *
   * @param {string} color - Color value
   * @param {number} [alpha=1.0] - Alpha value (0-1)
   * @returns {string} Color with alpha
   *
   * @example
   * ColorUtils.alpha('#FF9900', 0.5) // Returns 'rgba(255, 153, 0, 0.5)'
   * ColorUtils.alpha('var(--lcars-orange)', 0.5) // Returns 'color-mix(in srgb, var(--lcars-orange) 50%, transparent)'
   */
  static alpha(color, alpha = 1.0) {
    // CSS variables (and colours only the browser can read) use color-mix()
    if (this._needsColorMix(color)) {
      const percentage = Math.round(alpha * 100);
      return `color-mix(in srgb, ${color} ${percentage}%, transparent)`;
    }

    // Handle direct colors
    const rgb = this._parseColor(color);
    if (!rgb) {
      // Check if this looks like an unresolved token reference
      if (typeof color === 'string' && color.includes('.') && !color.startsWith('#') && !color.startsWith('rgb')) {
        lcardsLog.warn(`[ColorUtils] alpha() received what appears to be an unresolved token: '${color}' - returning unchanged`);
      }
      return color;
    }

    return `rgba(${rgb.join(', ')}, ${alpha})`;
  }

  /**
   * Saturate a color (increase saturation)
   *
   * @param {string} color - Color value
   * @param {number} [percent=0.2] - Saturation increase (0-1)
   * @returns {string} Saturated color
   *
   * @example
   * ColorUtils.saturate('#FF9900', 0.3) // Returns more vibrant orange
   */
  static saturate(color, percent = 0.2) {
    // CSS variables require browser-side computation (future enhancement)
    if (this._isCssVariable(color)) {
      lcardsLog.warn('[ColorUtils] saturate() with CSS variables not yet supported, returning original');
      return color;
    }

    const hsl = this._rgbToHsl(this._parseColor(color));
    if (!hsl) return color;

    hsl[1] = Math.min(100, hsl[1] + (percent * 100));
    return this._withAlpha(this._hslToRgbHex(hsl), this._parseColorAlpha(color));
  }

  /**
   * Desaturate a color (move toward grayscale)
   *
   * @param {string} color - Color value
   * @param {number} [percent=0.2] - Desaturation amount (0-1)
   * @returns {string} Desaturated color
   *
   * @example
   * ColorUtils.desaturate('#FF9900', 0.5) // Returns muted orange
   */
  static desaturate(color, percent = 0.2) {
    // CSS variables require browser-side computation (future enhancement)
    if (this._isCssVariable(color)) {
      lcardsLog.warn('[ColorUtils] desaturate() with CSS variables not yet supported, returning original');
      return color;
    }

    const hsl = this._rgbToHsl(this._parseColor(color));
    if (!hsl) return color;

    hsl[1] = Math.max(0, hsl[1] - (percent * 100));
    return this._withAlpha(this._hslToRgbHex(hsl), this._parseColorAlpha(color));
  }

  /**
   * Mix two colors: the same result as CSS `color-mix(in srgb, color1 weight%, color2)`
   * (channels rounded like the browser), so live and concrete paths agree.
   *
   * @param {string} color1 - First color
   * @param {string} color2 - Second color
   * @param {number} [weight=0.5] - Weight of first color (0-1)
   * @returns {string} Mixed color
   *
   * @example
   * ColorUtils.mix('#FF9900', '#9999FF', 0.5) // Returns color halfway between
   * ColorUtils.mix('var(--lcars-orange)', 'var(--lcars-blue)', 0.5) // Returns 'color-mix(in srgb, var(--lcars-orange) 50%, var(--lcars-blue) 50%)'
   * ColorUtils.mix('rgba(0,0,128,0.18)', '#ff0000', 0.5) // Preserves interpolated alpha
   */
  static mix(color1, color2, weight = 0.5) {
    // CSS variables (and colours only the browser can read) use color-mix()
    if (this._needsColorMix(color1) || this._needsColorMix(color2)) {
      const percentage1 = Math.round(weight * 100);
      const percentage2 = 100 - percentage1;
      return `color-mix(in srgb, ${color1} ${percentage1}%, ${color2} ${percentage2}%)`;
    }

    // Handle direct colors
    const rgb1 = this._parseColor(color1);
    const rgb2 = this._parseColor(color2);
    if (!rgb1 || !rgb2) return color1;

    const mixed = rgb1.map((val, i) =>
      Math.round(val * weight + rgb2[i] * (1 - weight))
    );

    // Preserve alpha channel if either input carries one (from rgba() values).
    // _parseColor() only extracts [r, g, b]; extract alpha separately here.
    const a1 = this._parseColorAlpha(color1);
    const a2 = this._parseColorAlpha(color2);
    if (a1 !== null || a2 !== null) {
      const mixedAlpha = Math.round(((a1 ?? 1) * weight + (a2 ?? 1) * (1 - weight)) * 1000) / 1000;
      return `rgba(${mixed[0]}, ${mixed[1]}, ${mixed[2]}, ${mixedAlpha})`;
    }

    return this._rgbToHex(mixed[0], mixed[1], mixed[2]);
  }

  /**
   * Extract the alpha value of a colour (rgba(), hsla(), #RRGGBBAA, ...).
   * Returns null for fully-opaque or non-rgba inputs so callers can
   * distinguish "no alpha specified" from "alpha = 1".
   *
   * @private
   * @param {string} color - Color string
   * @returns {number|null} Alpha (0–1) or null when absent / fully opaque
   */
  static _parseColorAlpha(color) {
    const a = parseCssColor(color)?.a;
    // Treat alpha=1 as "no alpha info" so we don't output redundant rgba() for opaque colors
    return a !== undefined && a < 1 ? a : null;
  }

  /**
   * Resolve all CSS variables in a string to their computed values.
   *
   * Each `var()` in the input is replaced in-place so that multi-value CSS
   * properties — font-family stacks, background shorthands, etc. — are fully
   * preserved.  The previous implementation matched only the **first** `var()`
   * and returned its resolved value, silently discarding the rest of the string.
   *
   * Single-var expressions (e.g. a plain color token) behave identically to
   * before: the resolved value is returned directly.
   *
   * Overloads allow TypeScript to infer the return type from the input type so
   * callers that pass a `string` don't need a cast to re-narrow the result.
   *
   * @overload
   * @param {string} value
   * @param {string|null} [defaultValue]
   * @param {Element|null} [element]
   * @param {number} [_depth] - internal: recursion depth
   * @returns {string}
   */
  /**
   * @overload
   * @param {string[]} value
   * @param {string|null} [defaultValue]
   * @param {Element|null} [element]
   * @param {number} [_depth] - internal: recursion depth
   * @returns {string[]}
   */
  /**
   * @param {string|string[]} value - CSS value that may contain one or more var(), or an array of values
   * @param {string} [defaultValue='#000000'] - Fallback for each var() that cannot be resolved
   * @param {Element|null} [element=null] - Element to read computed styles from. When provided,
   *   CSS custom properties are read from this element's computed context (which inherits from
   *   parent elements, including HA section/view containers that carry per-section theme vars).
   *   Defaults to document.documentElement for backward-compatibility.
   * @returns {string|string[]} Input with every var() replaced by its computed value
   *
   * @example
   * // Single var — unchanged behaviour
   * ColorUtils.resolveCssVariable('var(--primary-color, #ff0000)') // => computed or '#ff0000'
   * ColorUtils.resolveCssVariable('var(--color)')                  // => computed or '#000000'
   * ColorUtils.resolveCssVariable('#ff0000')                       // => '#ff0000' (passthrough)
   *
   * // Multi-value strings — fixed: full string preserved
   * ColorUtils.resolveCssVariable("var(--lcars-font), 'Antonio', sans-serif")
   *   // => "Tungsten, 'Antonio', sans-serif"  (not just "Tungsten")
   *
   * // Arrays
   * ColorUtils.resolveCssVariable(['var(--color1)', 'var(--color2)']) // => [resolved1, resolved2]
   *
   * // Element-scoped (reads from card's inherited CSS context, picks up section-scoped theme vars)
   * ColorUtils.resolveCssVariable('var(--lcars-card-top-color)', '#888', this)
   */
  static resolveCssVariable(value, defaultValue = '#000000', element = null, _depth = 0) {
    // Handle arrays recursively
    if (Array.isArray(value)) {
      return value.map(v => this.resolveCssVariable(v, defaultValue, element, _depth));
    }

    // Non-string or falsy values pass through unchanged
    if (!value || typeof value !== 'string') {
      return value;
    }

    if (!value.includes('var(')) {
      return value;
    }

    // Guard against circular var() references (e.g. --a: var(--b); --b: var(--a)).
    if (_depth > 10) {
      lcardsLog.warn('[ColorUtils] resolveCssVariable: max recursion depth reached, returning default');
      return defaultValue;
    }

    // Replace every top-level var() occurrence in place, matched by balanced
    // parentheses so fallbacks nest to any depth (var(--a, var(--b, var(--c)))).
    // Deep chains (--a: var(--b); --b: #x) are followed by _resolveSingleVar's
    // recursive call into this method when the obtained property value is itself
    // a var() reference.
    let resolved = '';
    let i = 0;
    for (;;) {
      const start = value.indexOf('var(', i);
      if (start < 0) { resolved += value.slice(i); break; }
      let depth = 0, end = -1;
      for (let j = start + 3; j < value.length; j++) {
        if (value[j] === '(') depth++;
        else if (value[j] === ')' && --depth === 0) { end = j; break; }
      }
      if (end < 0) { resolved += value.slice(i); break; } // unbalanced: leave the rest as written
      resolved += value.slice(i, start) + this._resolveSingleVar(value.slice(start, end + 1), defaultValue, element, _depth);
      i = end + 1;
    }

    lcardsLog.trace(`[ColorUtils] resolveCssVariable: ${value} → ${resolved}`);
    return resolved;
  }

  /**
   * Resolve a single, complete `var(--name, fallback)` expression.
   *
   * @private
   * @param {string} varExpr - A complete `var(...)` token
   * @param {string} defaultValue - Last-resort value if the var is undefined and has no fallback
   * @param {Element|null} [element=null] - Element to read computed styles from (threaded through
   *   from resolveCssVariable). Falls back to document.documentElement when null.
   * @param {number} [_depth=0] - Recursion depth counter (internal use only).
   * @returns {string} Resolved value
   */
  static _resolveSingleVar(varExpr, defaultValue, element = null, _depth = 0) {
    const el = element || document.documentElement;

    // Extract --custom-property-name and optional fallback.
    // The fallback capture group is greedy so it picks up everything after the
    // first comma, including nested var() expressions.
    const match = varExpr.match(/^var\(\s*(--[^,)]+?)\s*(?:,\s*([\s\S]+))?\s*\)$/);
    if (!match) {
      // Malformed var() — attempt a best-effort extraction
      const nameMatch = varExpr.match(/var\(\s*(--[^,)]+)/);
      if (nameMatch) {
        try {
          const computed = getComputedStyle(el)
            .getPropertyValue(nameMatch[1].trim()).trim();
          if (computed) return computed;
        } catch (_) { /* ignore */ }
      }
      return defaultValue;
    }

    const varName = match[1].trim();
    const fallback = match[2]?.trim();

    try {
      const computed = getComputedStyle(el)
        .getPropertyValue(varName).trim();
      if (computed) {
        lcardsLog.trace(`[ColorUtils] ✅ Resolved ${varName} → ${computed}`);
        // HA themes commonly chain vars (--a: var(--b); --b: #hex).
        // getPropertyValue returns the raw token value, not the fully computed
        // colour, so follow the chain until we reach a concrete value.
        if (computed.includes('var(')) {
          return String(this.resolveCssVariable(computed, defaultValue, element, _depth + 1));
        }
        return computed;
      }
    } catch (e) {
      lcardsLog.trace(`[ColorUtils] ⚠️ getComputedStyle failed for ${varName}:`, e.message);
    }

    // Var is undefined — recurse into the CSS-level fallback if one exists.
    // String() cast: resolveCssVariable returns string|string[] depending on
    // input type, but fallback is always a string here so the result is always
    // a string. The cast keeps _resolveSingleVar's return type consistent.
    if (fallback) {
      return String(this.resolveCssVariable(fallback, defaultValue, element, _depth + 1));
    }

    lcardsLog.trace(`[ColorUtils] ⚠️ Using default for ${varExpr}: ${defaultValue}`);
    return defaultValue;
  }

  // ─── Public primitives ────────────────────────────────────────────────────

  /**
   * Parse color string to RGB array
   *
   * @param {string} color - Color string (hex, rgb, rgba)
   * @returns {Array<number>|null} [r, g, b] or null if unparseable
   *
   * @example
   * ColorUtils.parseColor('#FF9900') // Returns [255, 153, 0]
   */
  static parseColor(color) {
    return this._parseColor(color);
  }

  /**
   * Hex form of any CSS colour. Parsed directly when possible; otherwise
   * (var(), color-mix(), lab(), ...) the browser computes it on a probe element.
   *
   * @param {string} color - Concrete CSS colour or var() expression
   * @param {Object} [options]
   * @param {boolean} [options.withAlpha=false] - Return #rrggbbaa
   * @param {Element|null} [options.element=null] - Parent for the probe, so section-scoped vars apply
   * @returns {string|null} '#rrggbb' / '#rrggbbaa', or null when the browser cannot read it either
   */
  static toHex(color, { withAlpha = false, element = null } = {}) {
    let c = parseCssColor(color);
    if (!c && typeof color === 'string' && typeof document !== 'undefined') {
      const probe = document.createElement('div');
      probe.style.color = color;
      if (probe.style.color) {
        // Inside a shadow host only the shadow root renders (unslotted light
        // children get no computed style); it still inherits the host's vars.
        (element?.shadowRoot ?? element ?? document.body).appendChild(probe);
        c = parseCssColor(getComputedStyle(probe).color);
        probe.remove();
      }
    }
    if (!c) return null;
    const h = (n) => Math.round(n).toString(16).padStart(2, '0');
    return `#${h(c.r)}${h(c.g)}${h(c.b)}${withAlpha ? h(c.a * 255) : ''}`;
  }

  /**
   * Convert RGB values to hex string
   *
   * @param {number} r - Red (0-255)
   * @param {number} g - Green (0-255)
   * @param {number} b - Blue (0-255)
   * @returns {string} Hex color (#RRGGBB)
   *
   * @example
   * ColorUtils.rgbToHex(255, 153, 0) // Returns '#ff9900'
   */
  static rgbToHex(r, g, b) {
    return this._rgbToHex(r, g, b);
  }

  /**
   * Convert RGB values to HSL array
   *
   * @param {number} r - Red (0-255)
   * @param {number} g - Green (0-255)
   * @param {number} b - Blue (0-255)
   * @returns {Array<number>} [h, s, l] where h=0-360, s=0-100, l=0-100
   *
   * @example
   * ColorUtils.rgbToHsl(255, 153, 0) // Returns approximately [36, 100, 50]
   */
  static rgbToHsl(r, g, b) {
    return /** @type {number[]} */ (this._rgbToHsl([r, g, b])); // non-null input
  }

  /**
   * Convert HSL values to hex color string
   *
   * @param {number} h - Hue (0-360)
   * @param {number} s - Saturation (0-100)
   * @param {number} l - Lightness (0-100)
   * @returns {string} Hex color (#RRGGBB)
   *
   * @example
   * ColorUtils.hslToRgb(36, 100, 50) // Returns '#ff8000'
   */
  static hslToRgb(h, s, l) {
    return this._hslToRgbHex([h, s, l]);
  }

  /**
   * Convert RGB to OKLCH (Björn Ottosson's OKLab, in cylindrical form)
   *
   * Perceptually-uniform lightness/chroma/hue space — matches the interpolation
   * space HA's own OKLCH-based palette generation uses, so ramps built with this
   * conversion track HA's tone-lightness progression more faithfully than HSL.
   *
   * @param {number} r - Red (0-255)
   * @param {number} g - Green (0-255)
   * @param {number} b - Blue (0-255)
   * @returns {Array<number>} [L, C, H] where L=0-1, C~0-0.4, H=0-360 (0 if achromatic)
   *
   * @example
   * ColorUtils.rgbToOklch(255, 153, 0) // Returns approximately [0.75, 0.17, 55]
   */
  static rgbToOklch(r, g, b) {
    const toLinear = (c) => {
      c /= 255;
      return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };
    const lr = toLinear(r), lg = toLinear(g), lb = toLinear(b);

    const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
    const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
    const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;

    const l_ = Math.cbrt(l), m_ = Math.cbrt(m), s_ = Math.cbrt(s);

    const L = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_;
    const a = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_;
    const bLab = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_;

    const C = Math.sqrt(a * a + bLab * bLab);
    let H = Math.atan2(bLab, a) * 180 / Math.PI;
    if (H < 0) H += 360;

    return [L, C, C < 1e-6 ? 0 : H];
  }

  /**
   * Convert OKLCH back to RGB (inverse of {@link ColorUtils.rgbToOklch}).
   *
   * @param {number} L - Lightness (0-1)
   * @param {number} C - Chroma (~0-0.4)
   * @param {number} H - Hue (0-360)
   * @returns {Array<number>} [r, g, b] integers clamped to 0-255
   *
   * @example
   * ColorUtils.oklchToRgb(0.75, 0.17, 55) // Returns approximately [255, 153, 0]
   */
  static oklchToRgb(L, C, H) {
    return oklchToRgb(L, C, H).map(Math.round);
  }

  /**
   * Convert HS (Hue/Saturation) + brightness to RGB
   *
   * Used for converting Home Assistant light entity hs_color attributes.
   * This is an HSV-style conversion where the third parameter is brightness (value),
   * not HSL lightness.
   *
   * @param {number} h - Hue (0-360)
   * @param {number} s - Saturation (0-100)
   * @param {number} [brightness=255] - Brightness / Value (0-255)
   * @returns {Array<number>} [r, g, b]
   *
   * @example
   * ColorUtils.hsToRgb(30, 100, 255) // Returns [255, 128, 0]
   */
  static hsToRgb(h, s, brightness = 255) {
    h = h / 360;
    s = s / 100;
    const v = brightness / 255;

    let r, g, b;

    const i = Math.floor(h * 6);
    const f = h * 6 - i;
    const p = v * (1 - s);
    const q = v * (1 - f * s);
    const t = v * (1 - (1 - f) * s);

    // Wrap into 0..5 so a negative hue lands on a sector (JS % keeps the sign;
    // -30° used to fall through every case and return NaN).
    switch (((i % 6) + 6) % 6) {
      case 0: r = v; g = t; b = p; break;
      case 1: r = q; g = v; b = p; break;
      case 2: r = p; g = v; b = t; break;
      case 3: r = p; g = q; b = v; break;
      case 4: r = t; g = p; b = v; break;
      default: r = v; g = p; b = q; break; // 5
    }

    return [
      Math.round(r * 255),
      Math.round(g * 255),
      Math.round(b * 255)
    ];
  }

  /**
   * Convert a colour temperature in Kelvin to an approximate RGB value.
   *
   * Uses Tanner Helland's piecewise algorithm which gives visually accurate
   * results for the 1000–40000 K range used by smart-home lighting.
   *
   * @param {number} kelvin - Colour temperature in Kelvin (clamped to 1000–40000)
   * @returns {[number, number, number]} [r, g, b] integers in 0–255 range
   *
   * @example
   * ColorUtils.kelvinToRgb(2700) // Returns approximately [255, 169, 87] — warm white
   * ColorUtils.kelvinToRgb(6500) // Returns approximately [255, 249, 253] — daylight
   */
  static kelvinToRgb(kelvin) {
    // Algorithm works in units of 100 K
    const temp = Math.max(1000, Math.min(40000, kelvin)) / 100;

    let r, g, b;

    // Red channel
    if (temp <= 66) {
      r = 255;
    } else {
      r = 329.698727446 * Math.pow(temp - 60, -0.1332047592);
      r = Math.max(0, Math.min(255, r));
    }

    // Green channel
    if (temp <= 66) {
      g = 99.4708025861 * Math.log(temp) - 161.1195681661;
      g = Math.max(0, Math.min(255, g));
    } else {
      g = 288.1221695283 * Math.pow(temp - 60, -0.0755148492);
      g = Math.max(0, Math.min(255, g));
    }

    // Blue channel
    if (temp >= 66) {
      b = 255;
    } else if (temp <= 19) {
      b = 0;
    } else {
      b = 138.5177312231 * Math.log(temp - 10) - 305.0447927307;
      b = Math.max(0, Math.min(255, b));
    }

    return [Math.round(r), Math.round(g), Math.round(b)];
  }

  /**
   * Calculate relative luminance (WCAG formula)
   *
   * @param {string} color - Color value (hex, rgb, rgba)
   * @returns {number} Luminance value (0-1), or 0.5 if unparseable
   *
   * @example
   * ColorUtils.luminance('#ffffff') // Returns 1
   * ColorUtils.luminance('#000000') // Returns 0
   */
  static luminance(color) {
    const rgb = this._parseColor(color);
    if (!rgb) return 0.5;

    const [r, g, b] = rgb.map(val => {
      val = val / 255;
      return val <= 0.03928
        ? val / 12.92
        : Math.pow((val + 0.055) / 1.055, 2.4);
    });

    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  /**
   * Get high-contrast text color for a given background
   *
   * @param {string} bgColor - Background color
   * @returns {string} 'black' or 'white'
   *
   * @example
   * ColorUtils.contrastColor('#ffffff') // Returns 'black'
   * ColorUtils.contrastColor('#000000') // Returns 'white'
   */
  static contrastColor(bgColor) {
    return this.luminance(bgColor) > 0.5 ? 'black' : 'white';
  }

  /**
   * Calculate WCAG contrast ratio between two colors
   *
   * @param {string} color1 - First color (hex, rgb, rgba)
   * @param {string} color2 - Second color (hex, rgb, rgba)
   * @returns {number} Contrast ratio, 1 (no contrast) to 21 (max contrast)
   *
   * @example
   * ColorUtils.wcagContrast('#ffffff', '#000000') // Returns 21
   */
  static wcagContrast(color1, color2) {
    const l1 = this.luminance(color1);
    const l2 = this.luminance(color2);
    const [lighter, darker] = l1 > l2 ? [l1, l2] : [l2, l1];
    return (lighter + 0.05) / (darker + 0.05);
  }

  /**
   * Check if value is a CSS variable reference
   *
   * @private
   * @param {string} value - Value to check
   * @returns {boolean} True if CSS variable
   */
  static _isCssVariable(value) {
    return typeof value === 'string' && value.includes('var(');
  }

  /**
   * True when a colour must be manipulated with CSS color-mix() at render time
   * rather than computed here: CSS variables, and valid CSS colours this class
   * cannot parse (a concrete color-mix(), lab(), color(display-p3 ...)).
   *
   * @private
   * @param {string} value
   * @returns {boolean}
   */
  static _needsColorMix(value) {
    return this._isCssVariable(value) || (isCssColor(value) && !this._parseColor(value));
  }

  /**
   * `#rrggbb`, or `rgba()` when the source colour had an alpha channel.
   * @private
   * @param {number[]} rgb
   * @param {number|null} alpha - From _parseColorAlpha (null when opaque)
   * @returns {string}
   */
  static _formatRgb(rgb, alpha) {
    return alpha !== null ? `rgba(${rgb.join(', ')}, ${alpha})` : this._rgbToHex(rgb[0], rgb[1], rgb[2]);
  }

  /** @private Re-apply a source alpha to a hex result. */
  static _withAlpha(hex, alpha) {
    // `hex` is our own '#rrggbb' output, so it always parses.
    return alpha !== null ? this._formatRgb(/** @type {number[]} */ (this._parseColor(hex)), alpha) : hex;
  }

  /**
   * Parse color string to RGB array
   *
   * Everything color-syntax.js parseColor() reads (hex, named, rgb/hsl in
   * comma or space syntax, oklch), then any other CSS colour the browser can
   * normalise through a canvas (lab(), color(), concrete color-mix()).
   *
   * @internal
   * @param {string} color - Color string
   * @returns {Array<number>|null} [r, g, b] or null if unparseable
   */
  static _parseColor(color) {
    if (!color || typeof color !== 'string') return null;
    color = color.trim();

    // Hex, named colours, rgb()/hsl() (comma or space syntax) and oklch():
    // parsed without a DOM by the shared colour grammar. oklch() matters here:
    // getComputedStyle() serializes a color-mix() result in whichever space its
    // `in <space>` argument named, and ha-lcars uses `color-mix(in oklch, ...)`.
    const parsed = parseCssColor(color);
    if (parsed) return [parsed.r, parsed.g, parsed.b];

    // Fallback — let the browser resolve named colors (and any other valid
    // CSS color syntax) via a throwaway canvas; ctx.fillStyle normalizes
    // whatever it accepts down to '#rrggbb', which the hex branch above
    // can then parse on a recursive call.
    if (typeof document !== 'undefined' && (typeof CSS === 'undefined' || CSS.supports?.('color', color))) {
      try {
        // A fresh canvas always has a 2D context.
        const ctx = (ColorUtils._probeCtx ??= /** @type {CanvasRenderingContext2D} */ (document.createElement('canvas').getContext('2d')));
        ctx.fillStyle = '#000000';
        ctx.fillStyle = color;
        const normalized = ctx.fillStyle;
        if (normalized && normalized !== color) {
          return this._parseColor(normalized);
        }
      } catch (_) { /* not a valid CSS color */ }
    }

    return null;
  }

  /**
   * Convert RGB values to hex string
   *
   * @private
   * @param {number} r - Red (0-255)
   * @param {number} g - Green (0-255)
   * @param {number} b - Blue (0-255)
   * @returns {string} Hex color (#RRGGBB)
   */
  static _rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(x => {
      const hex = Math.max(0, Math.min(255, x)).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    }).join('');
  }

  /**
   * Convert RGB to HSL
   *
   * @private
   * @param {Array<number>|null} rgb - [r, g, b] values (0-255); null returns null
   * @returns {Array<number>|null} [h, s, l] where h=0-360, s=0-100, l=0-100
   */
  static _rgbToHsl(rgb) {
    if (!rgb) return null;

    let [r, g, b] = rgb;
    r /= 255;
    g /= 255;
    b /= 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h, s;
    const l = (max + min) / 2;

    if (max === min) {
      h = s = 0; // Achromatic
    } else {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

      switch (max) {
        case r:
          h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
          break;
        case g:
          h = ((b - r) / d + 2) / 6;
          break;
        default: // max === b
          h = ((r - g) / d + 4) / 6;
          break;
      }
    }

    return [h * 360, s * 100, l * 100];
  }

  /**
   * Convert HSL to RGB hex
   *
   * @private
   * @param {Array<number>} hsl - [h, s, l] where h=0-360, s=0-100, l=0-100
   * @returns {string} Hex color (#RRGGBB)
   */
  static _hslToRgbHex(hsl) {
    if (!hsl) return '#000000';

    let [h, s, l] = hsl;
    h /= 360;
    s /= 100;
    l /= 100;

    let r, g, b;

    if (s === 0) {
      r = g = b = l; // Achromatic
    } else {
      const hue2rgb = (p, q, t) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1/6) return p + (q - p) * 6 * t;
        if (t < 1/2) return q;
        if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
        return p;
      };

      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;

      r = hue2rgb(p, q, h + 1/3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1/3);
    }

    return this._rgbToHex(
      Math.round(r * 255),
      Math.round(g * 255),
      Math.round(b * 255)
    );
  }
}
