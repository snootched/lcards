/**
 * Builtin Animation Presets
 *
 * All builtin animation presets for LCARdS cards.
 * These presets are registered during pack loading.
 *
 * Ported from legacy lcards-anim-presets.js with modernizations:
 * - No direct DOM manipulation (handled by AnimationManager target resolution)
 * - Clean separation of anime.js params and element styles
 * - Support for multi-target animations via AnimationManager
 * - Simplified configuration with smart defaults
 *
 * Each preset returns:
 * {
 *   anime: { ...anime.js parameters },
 *   styles: { ...CSS properties to set on target(s) }
 * }
 *
 * @module core/packs/animations/presets
 */

import { registerAnimationPreset as registerPreset } from '../../../animation/presets.js';
import { lcardsLog } from '../../../../utils/lcards-logging.js';
import { resolvePresetParams, getResolvedEasing, presetRandom } from '../../../../utils/lcards-anim-helpers.js';
import { TIMELINE_PRESETS } from './timeline-presets.js';
import { STAGGER_PRESETS } from './stagger-presets.js';
import { TEXT_PRESETS } from './text-presets.js';
import { EFFECT_PRESETS } from './effect-presets.js';

/**
 * Register one built-in preset: every built-in belongs to the `core` pack.
 * @param {string} name - Preset name
 * @param {Function} factory - Preset function that returns {anime, styles}
 * @param {string} [category] - `basic` (this file), `timeline`, `stagger`, `text` or `effect`
 */
function registerAnimationPreset(name, factory, category = 'basic') {
  registerPreset(name, factory, { pack: 'core', category });
}

/**
 * Register all builtin animation presets
 * Called during pack loading to populate the animation preset registry
 */
export function registerBuiltinAnimationPresets() {
// ==============================================================================
// CORE ANIMATION PRESETS
// ==============================================================================

/**
 * Pulse - Breathing effect with scale and brightness
 *
 * Pulses FROM normal state TO emphasized state, then back.
 * Uses brightness filter to make element glow brighter (not dimmer).
 *
 * Smart behaviors handled by AnimationManager target resolution:
 * - Text overlays: Animate text element (not wrapper)
 * - Button overlays: Animate entire button (default) or specific text elements
 *
 * Parameters:
 * - max_scale (default: 1.15) or scale - How much to grow
 * - max_brightness (default: 1.4) - How much to brighten (1.0 = normal)
 * - duration (default: 1200)
 * - ease (default: 'inOutSine')
 * - loop (default: true) - Can be true, false, or a number (e.g., 3 for 3 iterations)
 * - alternate (default: true)
 */
registerAnimationPreset('pulse', (def) => {
  const p = resolvePresetParams(def);
  const maxScale = p.max_scale !== undefined ? p.max_scale : (p.scale !== undefined ? p.scale : 1.15);
  const maxBrightness = p.max_brightness !== undefined ? p.max_brightness : 1.4;
  const duration = p.duration || 1200;
  const ease = getResolvedEasing(p) || 'inOutSine'; // v4 easing name (was 'easeInOutSine')
  const loop = p.loop !== undefined ? p.loop : true;
  const alternate = p.alternate !== undefined ? p.alternate : true;

  return {
    anime: {
      scale: [1, maxScale],
      filter: [`brightness(1)`, `brightness(${maxBrightness})`],
      duration,
      ease,
      loop,
      alternate,
      // anime.js v4's real callback name is `onComplete`, not `complete` — the
      // latter isn't a recognized parameter (confirmed via anime.js's own
      // isKey() helper: `a => !globals.defaults.hasOwnProperty(a)`), so it was
      // being silently misinterpreted as a bogus tween property (attempting to
      // animate a function value) instead of ever firing as a callback.
      onComplete: (anim) => {
        // Ensure final values after animation completes: remove the anime-applied
        // inline styles to return to the original CSS (v4: `targets`, not v3 `animatables`)
        for (const target of anim?.targets ?? []) {
          target?.style?.removeProperty('filter');
          target?.style?.removeProperty('transform');
        }
      }
    },
    styles: {
      transformOrigin: 'center',
      transformBox: 'fill-box'
    }
  };
});

/**
 * Fade - Simple opacity transition
 *
 * For change detection (with loop:1, alternate:true), this will:
 * 1. Fade to target opacity (forward)
 * 2. Return to full opacity (alternate/reverse)
 *
 * Parameters:
 * - from (default: 1) - Starting opacity
 * - to (default: 0.3) - Target opacity
 * - duration (default: 1000)
 * - ease (default: 'linear')
 * - loop (default: false) - Can be true, false, or a number (e.g., 3 for 3 iterations)
 * - alternate (default: false)
 */
registerAnimationPreset('fade', (def) => {
  const p = resolvePresetParams(def);
  const from = p.from !== undefined ? p.from : 1;
  const to = p.to !== undefined ? p.to : 0.3;
  const duration = p.duration || 1000;
  const ease = getResolvedEasing(p) || 'linear';
  const loop = p.loop !== undefined ? p.loop : false;
  const alternate = p.alternate !== undefined ? p.alternate : false;

  return {
    anime: {
      opacity: [from, to],
      duration,
      ease,
      loop,
      alternate,
      // anime.js v4's real callback name is `onComplete`, not `complete` — see
      // the `pulse` preset above for why (the latter is silently misinterpreted
      // as a bogus tween property and never fires as a callback).
      // Only a looping alternate comes back: with no loop anime.js plays once,
      // so resetting to `from` would undo a fade-in (an MSD base_svg faded
      // from 0 to 1 vanished at the end, 2026-11-20).
      onComplete: alternate && loop ? (anim) => {
        // Ensure element returns to starting opacity after alternate completes
        for (const target of anim?.targets ?? []) {
          if (target?.style) target.style.opacity = from;
        }
      } : undefined
    },
    styles: {}
  };
});

/**
 * Glow - Animated drop-shadow effect
 *
 * Parameters:
 * - color (default: 'var(--lcars-blue)' or '#66ccff')
 * - glow_color (alias for color)
 * - blur_min (default: 0)
 * - blur_max (default: 10)
 * - duration (default: 1500)
 * - ease (default: 'inOutSine')
 * - loop (default: true) - Can be true, false, or a number (e.g., 3 for 3 iterations)
 * - alternate (default: true)
 */
registerAnimationPreset('glow', (def) => {
  const p = resolvePresetParams(def);
  const color = p.color || p.glow_color || 'var(--lcars-blue, #66ccff)';
  const blurMin = p.blur_min !== undefined ? p.blur_min : 0;
  const blurMax = p.blur_max !== undefined ? p.blur_max : 10;
  const duration = p.duration || 1500;
  const ease = getResolvedEasing(p) || 'inOutSine'; // v4 easing name (was 'easeInOutSine')
  const loop = p.loop !== undefined ? p.loop : true;
  const alternate = p.alternate !== undefined ? p.alternate : true;

  return {
    anime: {
      filter: [
        `drop-shadow(0 0 ${blurMin}px ${color})`,
        `drop-shadow(0 0 ${blurMax}px ${color})`
      ],
      duration,
      ease,
      loop,
      alternate
    },
    styles: {}
  };
});

/**
 * Draw - SVG path drawing animation
 * Uses anime.js v4 createDrawable for robust path animation
 *
 * Parameters:
 * - duration (default: 2000)
 * - ease (default: 'inOutSine')
 * - reverse (default: false) - If true, draws from end to start
 * - loop (default: false)
 * - alternate (default: false)
 * - draw (default: ['0 0', '0 1']) - Draw values or config object
 */
registerAnimationPreset('draw', (def) => {
  const p = resolvePresetParams(def);
  const duration = p.duration || 2000;
  const ease = getResolvedEasing(p) || 'inOutSine'; // v4 easing name (was 'easeInOutSine')
  const reverse = p.reverse || false;
  const loop = p.loop !== undefined ? p.loop : false;
  const alternate = p.alternate !== undefined ? p.alternate : false;

  // Draw-specific config
  const drawCfg = p.draw || {};
  let drawValues;
  if (Array.isArray(drawCfg)) {
    drawValues = drawCfg;
  } else if (drawCfg && Array.isArray(drawCfg.values)) {
    drawValues = drawCfg.values;
  } else {
    // Default: draw from 0% to 100%
    drawValues = reverse ? ['0 1', '0 0'] : ['0 0', '0 1'];
  }

  return {
    anime: {
      duration,
      ease,
      loop,
      alternate,
      draw: drawValues
    },
    styles: {},
    // Setup function to create drawable target
    setup: (element) => {
      if (!element) return;

      // createDrawable's proxy drives the reveal by calling setAttribute()
      // on 'stroke-dasharray'/'stroke-dashoffset' — the XML PRESENTATION
      // ATTRIBUTE, not the CSS property. An element's own inline `style=""`
      // always wins over its presentation attribute for the same property
      // (the mirror image of the transform-attribute-vs-CSS-property bug
      // fixed earlier in _migrateTransformAttrToStyle) — so authoring tools
      // that bake `stroke-dasharray:none` into the inline style (extremely
      // common; confirmed on this SVG's own paths) permanently mask every
      // value the proxy sets, even though the attribute is genuinely
      // changing tick by tick. Strip any inline declaration for these two
      // properties so the attribute-driven animation can actually paint.
      element.style.removeProperty('stroke-dasharray');
      element.style.removeProperty('stroke-dashoffset');

      // Use anime.js v4 createDrawable to prepare the path for animation
      if (window.lcards?.animejs?.svg?.createDrawable) {
        const [drawable] = window.lcards.animejs.svg.createDrawable(element);

        // Store drawable reference for animateElement to use
        element._drawable = drawable;
        lcardsLog.debug('[draw preset] createDrawable succeeded', {
          id: element.id, hasDrawable: !!drawable,
          pathLengthAttr: element.getAttribute('pathLength'),
          strokeDasharray: element.getAttribute('stroke-dasharray'),
          strokeDashoffset: element.getAttribute('stroke-dashoffset')
        });
      } else {
        lcardsLog.warn('[draw preset] window.lcards.animejs.svg.createDrawable not available', {
          id: element.id,
          hasAnimejs: !!window.lcards?.animejs,
          hasSvg: !!window.lcards?.animejs?.svg
        });
      }
    }
  };
});

/**
 * March - CSS-based marching dashed line animation
 * More performant than anime.js for continuous animations
 *
 * Parameters:
 * - dash_length (optional) - Length of each dash (auto-detected from element's stroke-dasharray if not provided)
 * - gap_length (optional) - Length of each gap (auto-detected from element's stroke-dasharray if not provided)
 * - speed (default: 2) - seconds per cycle (takes precedence)
 * - duration (default: 2000) - milliseconds per cycle (used if speed not provided)
 * - direction (default: 'forward') - 'forward' or 'reverse'
 * - loop (default: true) - true = infinite, false = 1, number = specific count
 *
 * Note: The setup function will auto-detect dash values from the element's stroke-dasharray attribute
 */
registerAnimationPreset('march', (def) => {
  const p = resolvePresetParams(def);

  // Support both 'speed' (in seconds) and 'duration' (in ms) params
  let speed;
  if (p.speed !== undefined) {
    speed = p.speed; // seconds
  } else if (p.duration !== undefined) {
    speed = p.duration / 1000; // convert ms to seconds
  } else {
    speed = 2; // default 2 seconds
  }

  const direction = p.direction || 'forward';

  // Handle loop parameter (like anime.js)
  let loopValue = p.loop ?? true;
  const iterationCount = loopValue === true ? 'infinite' :
                        (loopValue === false || loopValue === 0) ? '1' :
                        typeof loopValue === 'number' ? Math.max(1, loopValue) : 'infinite';

  // The keyframes' name is set in setup(), from the pattern length and direction
  // (the only things in them): the same march shares one rule. It was a random name
  // per run, and a rule was added on every run and never removed, so a line that
  // re-renders (state changes, rules) grew its shadow root's stylesheet for good.
  // 2026-11-17
  let animationName = 'lcards-march';

  // Return CSS animation config with setup function
  return {
    anime: {
      // Special marker for CSS animation
      _cssAnimation: true,
      animationName,
      duration: speed * 1000
    },
    styles: {
      // Note: stroke-dasharray will be preserved from element if already set
      // Animation property will be set in setup after detecting dash values
    },
    // Setup function to inject keyframes into the DOM
    setup: (element) => {
      if (!element) return;

      // Auto-detect dash values from element's stroke-dasharray attribute if not explicitly provided
      let dashLength = p.dash_length;
      let gapLength = p.gap_length;
      // Full pattern repeat length, used below for the CSS keyframe's
      // dashoffset cycle so the loop restarts in the same visual phase.
      let totalLength;

      if (!dashLength || !gapLength) {
        // Try getAttribute first (SVG attribute)
        let existingDashArray = element.getAttribute('stroke-dasharray');

        // If not found, try computed style
        if (!existingDashArray) {
          const computedStyle = window.getComputedStyle(element);
          existingDashArray = computedStyle.strokeDasharray;
        }

        if (existingDashArray && existingDashArray !== 'none') {
          const parts = existingDashArray.split(/[,\s]+/).map(v => parseFloat(v)).filter(v => !isNaN(v));
          if (parts.length >= 2) {
            dashLength = dashLength || parts[0];
            gapLength = gapLength || parts[1];
            // The pattern's true repeat length is the sum of EVERY value,
            // not just the first dash+gap pair — a multi-segment dasharray
            // like "33,23,15,6" repeats every 33+23+15+6, not just 33+23.
            // Cycling the CSS keyframe over a shorter length than the real
            // pattern meant each loop restart snapped the dashes to a
            // different phase instead of continuing seamlessly. SVG also
            // duplicates an odd-length dasharray to make it even (e.g.
            // "5,3,2" behaves as "5,3,2,5,3,2"), so double the sum then.
            const sum = parts.reduce((total, v) => total + v, 0);
            totalLength = parts.length % 2 === 0 ? sum : sum * 2;
          }
        }
      }

      // Fallback to defaults if still not set
      dashLength = dashLength || 10;
      gapLength = gapLength || 5;
      if (totalLength === undefined) {
        totalLength = dashLength + gapLength;
      }

      animationName = `lcards-march-${direction === 'reverse' ? 'r' : 'f'}-${String(+Number(totalLength).toFixed(3)).replace(/[^0-9]/g, '_')}`;

      // For seamless infinite loop, animate the full pattern length
      // Start at totalLength and animate to 0 (forward) or start at 0 and animate to totalLength (reverse)
      const keyframesStr = direction === 'reverse'
        ? `@keyframes ${animationName} { from { stroke-dashoffset: 0; } to { stroke-dashoffset: ${totalLength}; } }`
        : `@keyframes ${animationName} { from { stroke-dashoffset: ${totalLength}; } to { stroke-dashoffset: 0; } }`;

      // Set the stroke-dasharray if not already set
      if (!element.getAttribute('stroke-dasharray')) {
        element.style.strokeDasharray = `${dashLength} ${gapLength}`;
      }

      // Apply the animation (starting offset will be set by keyframe 'from')
      // The same name again on this element (a trigger playing it again) would not
      // restart it: the random name used to. Clear it and restyle first.
      if (element.style.animationName === animationName) {
        element.style.animation = 'none';
        void element.getBoundingClientRect();
      }
      element.style.animation = `${animationName} ${speed}s linear ${iterationCount}`;

      // Find the appropriate document to inject styles into
      const targetDoc = element.getRootNode();
      const isInShadowDOM = targetDoc !== document;

      // Inject keyframes
      if (isInShadowDOM && targetDoc.adoptedStyleSheets) {
        // Modern Shadow DOM with Constructable Stylesheets
        try {
          let styleSheet = Array.from(targetDoc.adoptedStyleSheets)
            .find(sheet => sheet.marchAnimations);

          if (!styleSheet) {
            styleSheet = new CSSStyleSheet();
            styleSheet.marchAnimations = true;
            targetDoc.adoptedStyleSheets = [...targetDoc.adoptedStyleSheets, styleSheet];
          }

          if (!styleSheet.marchNames) styleSheet.marchNames = new Set();
          if (!styleSheet.marchNames.has(animationName)) {
            styleSheet.insertRule(keyframesStr, styleSheet.cssRules.length);
            styleSheet.marchNames.add(animationName);
          }
        } catch (e) {
          lcardsLog.error('[march preset] ❌ Failed to add CSS animation to Shadow DOM:', e);
          fallbackStyleInjection();
        }
      } else {
        // Fallback: add <style> element to document/shadowRoot
        fallbackStyleInjection();
      }

      function fallbackStyleInjection() {
        const styleId = 'march-animations';
        let styleEl = targetDoc.getElementById ? targetDoc.getElementById(styleId) : null;

        if (!styleEl) {
          styleEl = document.createElement('style');
          styleEl.id = styleId;
          const target = isInShadowDOM ? targetDoc : document.head;
          target.appendChild(styleEl);
        }

        if (!styleEl.textContent.includes(`@keyframes ${animationName} {`)) {
          styleEl.textContent += keyframesStr;
        }
      }
    }
  };
});

// ==============================================================================
// VISUAL EFFECT PRESETS
// ==============================================================================

/**
 * Blink - Rapid opacity toggle
 *
 * Parameters:
 * - max_opacity (default: 1)
 * - min_opacity (default: 0.3)
 * - duration (default: 1200)
 * - ease (default: 'linear')
 * - loop (default: true)
 * - alternate (default: true)
 */
registerAnimationPreset('blink', (def) => {
  const p = resolvePresetParams(def);
  const maxOpacity = p.max_opacity !== undefined ? p.max_opacity : 1;
  const minOpacity = p.min_opacity !== undefined ? p.min_opacity : 0.3;
  const duration = p.duration || 1200;
  const ease = getResolvedEasing(p) || 'linear';
  const loop = p.loop !== undefined ? p.loop : true;
  const alternate = p.alternate !== undefined ? p.alternate : true;

  return {
    anime: {
      opacity: [maxOpacity, minOpacity],
      duration,
      ease,
      loop,
      alternate
    },
    styles: {}
  };
});

/**
 * Shimmer - Color + opacity animation (works on HTML text elements)
 *
 * Note: For color animation to work, you must provide explicit color values.
 * The 'currentColor' keyword doesn't interpolate well in anime.js.
 *
 * Parameters:
 * - color_from (optional) - Starting color (e.g., '#99ccff'). If omitted, only opacity animates.
 * - color_to (optional) or shimmer_color - Target color (e.g., '#ffffff'). If omitted, only opacity animates.
 * - opacity_from (default: 1)
 * - opacity_to (default: 0.5)
 * - duration (default: 1500)
 * - ease (default: 'inOutSine')
 * - loop (default: true)
 * - alternate (default: true)
 */
registerAnimationPreset('shimmer', (def) => {
  const p = resolvePresetParams(def);
  const colorFrom = p.color_from;
  const colorTo = p.color_to || p.shimmer_color;
  const opacityFrom = p.opacity_from !== undefined ? p.opacity_from : 1;
  const opacityTo = p.opacity_to !== undefined ? p.opacity_to : 0.5;
  const duration = p.duration || 1500;
  const ease = getResolvedEasing(p) || 'inOutSine'; // v4 easing name (was 'easeInOutSine')
  const loop = p.loop !== undefined ? p.loop : true;
  const alternate = p.alternate !== undefined ? p.alternate : true;

  // Build animation params
  const animeParams = {
    opacity: [opacityFrom, opacityTo],
    duration,
    ease,
    loop,
    alternate
  };

  // Only add color animation if both from and to are provided
  if (colorFrom && colorTo) {
    animeParams.color = [colorFrom, colorTo];
  }

  return {
    anime: animeParams,
    styles: {}
  };
});

/**
 * Strobe - Fast opacity strobe effect
 *
 * Parameters:
 * - duration (default: 100)
 * - max_opacity (default: 1)
 * - min_opacity (default: 0)
 * - ease (default: 'linear')
 * - loop (default: true)
 * - alternate (default: true)
 */
registerAnimationPreset('strobe', (def) => {
  const p = resolvePresetParams(def);
  const duration = p.duration || 100;
  const maxOpacity = p.max_opacity !== undefined ? p.max_opacity : 1;
  const minOpacity = p.min_opacity !== undefined ? p.min_opacity : 0;
  const ease = getResolvedEasing(p) || 'linear';
  const loop = p.loop !== undefined ? p.loop : true;
  const alternate = p.alternate !== undefined ? p.alternate : true;

  return {
    anime: {
      opacity: [maxOpacity, minOpacity],
      duration,
      ease,
      loop,
      alternate
    },
    styles: {}
  };
});

/**
 * onLoop for the random presets: re-evaluate their function-based values so each
 * loop draws a new pattern instead of replaying the first one.
 * @param {any} anim
 */
const rerollOnLoop = (anim) => { anim?.refresh?.(); };

/**
 * Flicker - Randomized opacity animation
 *
 * Parameters:
 * - max_opacity (default: 1)
 * - min_opacity (default: 0.3)
 * - duration (default: 1000)
 * - ease (default: 'linear')
 * - loop (default: true)
 * - seed (optional) - Number: the same flicker pattern on every load
 *
 * Each loop draws a new pattern.
 */
registerAnimationPreset('flicker', (def) => {
  const p = resolvePresetParams(def);
  const maxOpacity = p.max_opacity !== undefined ? p.max_opacity : 1;
  const minOpacity = p.min_opacity !== undefined ? p.min_opacity : 0.3;
  const duration = p.duration || 1000;
  const ease = getResolvedEasing(p) || 'linear';
  const loop = p.loop !== undefined ? p.loop : true;

  // Random opacity keyframes: function-based, so rerollOnLoop draws new ones
  const random = presetRandom(p.seed);
  const keyframes = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    keyframes.push({ opacity: () => minOpacity + random() * (maxOpacity - minOpacity) });
  }

  // Always end at max opacity to return to normal when used with alternate
  keyframes.push({ opacity: maxOpacity });

  return {
    anime: {
      keyframes,
      duration,
      ease,
      loop,
      onLoop: rerollOnLoop
    },
    styles: {}
  };
});

/**
 * CRT - an old picture tube switching on or off
 *
 * On: a bright dot spreads into a horizontal line, then the line opens up into the
 * picture and its glare fades. Off: the reverse, the picture collapses to a bright
 * line, the line to a dot, and the dot goes out. Plays once.
 *
 * Parameters:
 * - mode (default: 'power_on') - 'power_on' or 'power_off' (not on/off: Home
 *   Assistant's YAML editor reads those as booleans)
 * - duration (default: 450) - the whole effect, in ms
 * - line_width (default: 0.02) - the dot, as a fraction of the width
 * - glare (default: 3) - brightness of the line at its brightest
 */
registerAnimationPreset('crt', (def) => {
  const p = resolvePresetParams(def);
  const duration = Number(p.duration) > 0 ? Number(p.duration) : 450;
  const dot = Math.min(1, Math.max(0.001, Number(p.line_width) || 0.02));
  const line = 0.005; // the line's height, as a fraction
  const glare = `brightness(${Math.max(1, Number(p.glare) || 3)})`;
  // the dot and line take a third, the opening (or collapse) two thirds
  const a = Math.round(duration / 3);
  const b = duration - a;
  const anime = p.mode === 'power_off'
    ? {
        scaleY: [{ from: 1, to: line, duration: b, ease: 'inExpo' }],
        scaleX: [{ from: 1, to: 1, duration: b }, { to: dot, duration: a, ease: 'inQuad' }],
        filter: [{ from: 'brightness(1)', to: glare, duration: b, ease: 'inQuad' }],
        opacity: [{ from: 1, to: 1, duration: b + Math.round(a * 0.6) }, { to: 0, duration: a - Math.round(a * 0.6) }],
      }
    : {
        opacity: [{ from: 0, to: 1, duration: Math.round(a * 0.3) }],
        scaleX: [{ from: dot, to: 1, duration: a, ease: 'outQuad' }],
        scaleY: [{ from: line, to: line, duration: a }, { to: 1, duration: b, ease: 'outExpo' }],
        filter: [{ from: glare, to: glare, duration: a }, { to: 'brightness(1)', duration: b, ease: 'outQuad' }],
      };
  return {
    anime: { ...anime, loop: false, alternate: false },
    styles: { transformOrigin: 'center', transformBox: 'fill-box' }
  };
});

/**
 * Power fluctuation - the light dims and recovers in uneven surges
 *
 * Opacity between max and min on anime.js's seeded `irregular` ease: the progress
 * stalls and surges at random, the same way on every screen for the same seed
 * (a kiosk wall of tablets flickers together).
 *
 * Parameters:
 * - max_opacity (default: 1), min_opacity (default: 0.35)
 * - steps (default: 16) - how many uneven stretches per dim
 * - randomness (default: 1) - 0 is an even fade, higher is more uneven
 * - seed (default: 1701) - the pattern; the same seed gives the same flicker
 * - duration (default: 1600), loop (default: true), alternate (default: true)
 */
registerAnimationPreset('power-fluctuation', (def) => {
  const p = resolvePresetParams(def);
  const clamp01 = (v, d) => Math.min(1, Math.max(0, Number.isFinite(Number(v)) ? Number(v) : d));
  const maxOpacity = clamp01(p.max_opacity, 1);
  const minOpacity = clamp01(p.min_opacity, 0.35);
  const steps = Math.min(100, Math.max(2, Math.round(Number(p.steps) || 16)));
  const randomness = Math.min(4, Math.max(0, Number.isFinite(Number(p.randomness)) ? Number(p.randomness) : 1));
  const seed = Number.isFinite(Number(p.seed)) ? Number(p.seed) : 1701;
  const irregular = window.lcards?.animejs?.irregular;
  const ease = typeof irregular === 'function' ? irregular(steps, randomness, seed) : 'linear';

  return {
    anime: {
      opacity: [maxOpacity, minOpacity],
      duration: p.duration || 1600,
      ease,
      loop: p.loop !== undefined ? p.loop : true,
      alternate: p.alternate !== undefined ? p.alternate : true
    },
    styles: {}
  };
});

/**
 * Cascade - Staggered animation for multiple targets
 *
 * Parameters:
 * - stagger (default: 100) - ms delay between elements
 * - property (default: 'opacity')
 * - from (default: 0)
 * - to (default: 1)
 * - duration (default: 1000)
 * - ease (default: 'outExpo')
 * - loop (default: false)
 */
registerAnimationPreset('cascade', (def) => {
  const p = resolvePresetParams(def);
  const stagger = p.stagger || 100;
  const property = p.property || 'opacity';
  const from = p.from !== undefined ? p.from : 0;
  const to = p.to !== undefined ? p.to : 1;
  const duration = p.duration || 1000;
  const ease = getResolvedEasing(p) || 'outExpo'; // v4 easing name (was 'easeOutExpo')
  const loop = p.loop !== undefined ? p.loop : false;

  return {
    anime: {
      [property]: [from, to],
      duration,
      ease,
      // The marker (not a ready stagger function) sends multiple targets through
      // animateElement's single-call batch path; per-element calls are all index 0
      delay: { _stagger: true, value: stagger },
      loop
    },
    styles: {}
  };
});

/**
 * Cascade Color - Row-by-row color cycling for data grids (ENHANCED)
 *
 * Animates color property through multiple values with authentic LCARS timing.
 * Replicates legacy CB-LCARS cascade effect with distinct color "snap" behavior.
 *
 * Modes:
 * - 'css' (default) - Lightweight CSS keyframes for simple cycling
 * - 'animejs' - Advanced features: custom stagger, interactivity, complex ease
 *
 * Legacy timing behavior:
 * - 0-75%: Stay at start color (blue)
 * - 80-90%: Snap to text color (dark blue) - creates the "flash" effect
 * - 100%: End at end color (moonlight) - brief appearance
 *
 * Parameters:
 * - mode (default: 'css') - 'css' or 'animejs'
 * - colors (required) - Array of 3 colors [start, text, end]
 * - duration (default: 5000) - Duration of full color cycle
 * - ease (default: 'linear')
 * - loop (default: true)
 * - alternate (default: true) - Alternate direction each cycle
 * - property (default: 'color') - CSS property to animate ('color', 'fill', etc.)
 * - delay (default: 0) - Row-level delay for when animation starts (used in timing patterns)
 * - interactive (default: false) - Pause on hover (requires animejs mode)
 * - stagger_from (default: 'first') - 'first', 'last', 'center', 'random' (animejs only)
 * - stagger_delay (default: 100) - Delay between elements in ms (animejs only)
 * - axis (default: 'row') - 'row' or 'column' for stagger direction (animejs only)
 *
 * Note: If interactive, stagger_from, or custom axis is specified, mode is forced to 'animejs'
 *
 * Usage Pattern:
 * Each row should be animated independently with its own duration and delay.
 * Use multiple animation instances (one per row) for authentic LCARS cascade effect.
 *
 * @example Per-Row Animation (Recommended)
 * ```javascript
 * // Row 0: Fast cycle
 * registerAnimation(overlayId, {
 *   preset: 'cascade-color',
 *   targets: '.grid-cell[data-row="0"]',
 *   params: { colors: [...], duration: 2000, delay: 100 }
 * });
 *
 * // Row 1: Slower cycle
 * registerAnimation(overlayId, {
 *   preset: 'cascade-color',
 *   targets: '.grid-cell[data-row="1"]',
 *   params: { colors: [...], duration: 4000, delay: 200 }
 * });
 * ```
 *
 * @example User Config (data-grid)
 * ```yaml
 * type: custom:lcards-data-grid
 * animations:
 *   - trigger: on_load
 *     preset: cascade-color
 *     params:
 *       pattern: default  # The card applies the per-row timing pattern
 *       colors:
 *         start: var(--lcars-blue)
 *         text: var(--lcars-dark-blue)
 *         end: var(--lcards-moonlight)
 * ```
 */
registerAnimationPreset('cascade-color', (def) => {
  const p = resolvePresetParams(def);
  // Resolve default colours from theme tokens so all cascade implementations share
  // the same source of truth (colors.grid.cascadeStart/Mid/End in lcardsDefaultTokens).
  const _tm = window.lcards?.core?.themeManager;
  const _resolveToken = (path, fallback) => (_tm?.getToken?.(path)) || fallback;
  const colors = Array.isArray(p.colors) ? p.colors : [
    _resolveToken('colors.grid.cascadeStart', 'var(--lcards-blue-light, #93e1ff)'),
    _resolveToken('colors.grid.cascadeMid',   'var(--lcards-blue-darkest, #002241)'),
    _resolveToken('colors.grid.cascadeEnd',   'var(--lcards-moonlight, #dfe1e8)'),
  ];
  const duration = p.duration || 5000;
  const ease = getResolvedEasing(p) || 'linear';
  const loop = p.loop !== undefined ? p.loop : true;
  const alternate = p.alternate !== undefined ? p.alternate : true;
  const property = p.property || 'color';

  // Row-level delay from timing pattern (when rows start relative to animation start)
  const rowDelay = p.delay !== undefined ? p.delay : 0;

  // Mode selection
  const interactive = p.interactive !== undefined ? p.interactive : false;
  const staggerFrom = p.stagger_from;
  const staggerDelay = p.stagger_delay !== undefined ? p.stagger_delay : 100;
  const axis = p.axis || 'row';

  // Force anime.js mode if advanced features requested — even if `mode` was set
  // explicitly, since interactive/stagger_from/axis have no effect at all in css
  // mode; silently ignoring them there would be more surprising than overriding
  // an explicit-but-incompatible mode choice.
  const advancedFeatureRequested = interactive || staggerFrom || (axis && axis !== 'row');
  const mode = advancedFeatureRequested ? 'animejs' : (p.mode || 'css');
  const useAnimejs = mode === 'animejs';

  if (!Array.isArray(colors) || colors.length < 3) {
    lcardsLog.warn('[AnimationPresets] cascade-color requires 3 colors [start, text, end]');
    return { anime: {}, styles: {} };
  }

  // Use keyframes to replicate authentic LCARS timing:
  // Legacy CSS percentages:
  // 0-75%: start color (blue) - long dwell
  // 80-90%: text color (dark blue) - snap/flash
  // 95-100%: end color (moonlight) - hold briefly before loop
  //
  // For anime.js keyframes with duration-based progression:
  // We need: blue(75%) → gap(5%) → dark-blue(10%) → transition(5%) → moonlight-hold(5%)
  const keyframes = [
    { [property]: colors[0], duration: 0 },                          // 0% - Start immediately at blue
    { [property]: colors[0], duration: duration * 0.75 },            // 0-75% - Hold blue (long dwell)
    { [property]: colors[1], duration: duration * 0.05 },            // 75-80% - Transition gap to dark-blue
    { [property]: colors[1], duration: duration * 0.10 },            // 80-90% - Hold dark-blue (snap)
    { [property]: colors[2], duration: duration * 0.05 },            // 90-95% - Transition to moonlight
    { [property]: colors[2], duration: duration * 0.05 }             // 95-100% - Hold moonlight before loop
  ];

  // CSS mode (default) - lightweight
  if (!useAnimejs) {
    return {
      anime: {
        keyframes,
        delay: rowDelay,  // All cells in row start together, just delayed by row timing
        loop,
        alternate
      },
      styles: {}
    };
  }

  // Anime.js mode - advanced features
  const animeParams = {
    keyframes,
    loop,
    alternate
  };

  // Add stagger if specified. The default 'row' axis is plain element order; a
  // 'column' axis staggers by layout position (grid: true), row by row downward.
  if (staggerFrom) {
    animeParams.delay = {
      _stagger: true,
      value: staggerDelay,
      from: staggerFrom,
      ...(axis !== 'row' ? { grid: true, axis } : {})
    };
  } else {
    animeParams.delay = rowDelay;
  }

  const result = {
    anime: animeParams,
    styles: {}
  };

  // Add interactive controls if requested
  if (interactive) {
    // setup() runs BEFORE the anime.js instance exists (animateElement() calls
    // it with only `element`, never a second argument), so the pause/resume
    // wiring can't happen here directly. Stash it on the element instead —
    // animateElement() invokes `_pendingInstanceSetup(animeInstance)` itself
    // right after the real instance is created, mirroring the existing
    // _drawable/_animTargets/_motionPath "communicate via element property"
    // convention used elsewhere for preset state that depends on something
    // not available until later in the pipeline.
    result.setup = (element) => {
      if (!element) return;

      element._pendingInstanceSetup = (animeInstance) => {
        if (!animeInstance) return;

        const handleMouseEnter = () => {
          if (animeInstance.pause) animeInstance.pause();
        };

        const handleMouseLeave = () => {
          if (animeInstance.play) animeInstance.play();
        };

        element.addEventListener('mouseenter', handleMouseEnter);
        element.addEventListener('mouseleave', handleMouseLeave);

        // Store cleanup function — consumed by AnimationManager's scope
        // teardown (recreation and destroyOverlayScope) so these listeners
        // don't leak onto a detached element.
        if (!element._cleanupFns) element._cleanupFns = [];
        element._cleanupFns.push(() => {
          element.removeEventListener('mouseenter', handleMouseEnter);
          element.removeEventListener('mouseleave', handleMouseLeave);
        });
      };
    };
  }

  return result;
});

/**
 * Ripple - Expanding scale + opacity effect
 *
 * Parameters:
 * - scale_max (default: 1.5)
 * - opacity_min (default: 0)
 * - duration (default: 1000)
 * - ease (default: 'outExpo')
 * - loop (default: false)
 * - alternate (default: false)
 */
registerAnimationPreset('ripple', (def) => {
  const p = resolvePresetParams(def);
  const scaleMax = p.scale_max !== undefined ? p.scale_max : 1.5;
  const opacityMin = p.opacity_min !== undefined ? p.opacity_min : 0;
  const duration = p.duration || 1000;
  const ease = getResolvedEasing(p) || 'outExpo'; // v4 easing name (was 'easeOutExpo')
  const loop = p.loop !== undefined ? p.loop : false;
  const alternate = p.alternate !== undefined ? p.alternate : false;

  return {
    anime: {
      scale: [1, scaleMax],
      opacity: [1, opacityMin],
      duration,
      ease,
      loop,
      alternate
    },
    styles: {
      transformOrigin: 'center',
      transformBox: 'fill-box'
    }
  };
});

/**
 * Scale - Simple scale transform animation
 * Ideal for button press feedback or hover effects
 *
 * Parameters:
 * - scale (default: 1.1) - Target scale factor
 * - from (default: 1) - Starting scale
 * - duration (default: 200)
 * - ease (default: 'outQuad')
 * - loop (default: false) - Can be true, false, or a number (e.g., 3 for 3 iterations)
 * - alternate (default: false)
 */
registerAnimationPreset('scale', (def) => {
  const p = resolvePresetParams(def);
  const scale = p.scale !== undefined ? p.scale : 1.1;
  const from = p.from !== undefined ? p.from : 1;
  const duration = p.duration || 200;
  const ease = getResolvedEasing(p) || 'outQuad'; // v4 easing name (was 'easeOutQuad')
  const loop = p.loop !== undefined ? p.loop : false;
  const alternate = p.alternate !== undefined ? p.alternate : false;

  return {
    anime: {
      scale: [from, scale],
      duration,
      ease,
      loop,
      alternate
    },
    styles: {
      transformOrigin: 'center',
      transformBox: 'fill-box'
    }
  };
});

/**
 * Scale Reset - Return element to original scale
 * Use with on_leave trigger to reset hover scale animations
 *
 * Parameters:
 * - duration (default: 200)
 * - ease (default: 'outQuad')
 */
registerAnimationPreset('scale-reset', (def) => {
  const p = resolvePresetParams(def);
  const duration = p.duration || 200;
  const ease = getResolvedEasing(p) || 'outQuad'; // v4 easing name (was 'easeOutQuad')

  return {
    anime: {
      scale: [null, 1], // null means "from current value"
      duration,
      ease,
      loop: false,
      alternate: false
    },
    styles: {
      transformOrigin: 'center',
      transformBox: 'fill-box'
    }
  };
});

// ==============================================================================
// MOTION PRESETS
// ==============================================================================

/**
 * Slide - Translate/position animation for enter/exit effects
 *
 * Parameters:
 * - direction (default: 'up') - 'up', 'down', 'left', 'right'
 * - distance (default: 100) - Distance to slide in pixels
 * - duration (default: 600)
 * - ease (default: 'outQuad')
 * - loop (default: false)
 * - alternate (default: false)
 */
registerAnimationPreset('slide', (def) => {
  const p = resolvePresetParams(def);
  // Support both 'from' (editor) and 'direction' (legacy) parameters
  const from = p.from || p.direction || 'right';
  const distance = p.distance !== undefined ? p.distance : 100;
  const duration = p.duration || 600;
  const ease = getResolvedEasing(p) || 'outQuad'; // v4 easing name (was 'easeOutQuad')
  const loop = p.loop !== undefined ? p.loop : false;
  const alternate = p.alternate !== undefined ? p.alternate : false;

  // Determine if distance is percentage or pixels
  const isPercentage = typeof distance === 'string' && distance.includes('%');
  const distanceValue = isPercentage ? distance : `${distance}px`;

  // Map direction to translateX/Y
  // "from right" means element starts at right (positive X) and slides to 0
  // "from left" means element starts at left (negative X) and slides to 0
  // "from top" means element starts at top (negative Y) and slides to 0
  // "from bottom" means element starts at bottom (positive Y) and slides to 0
  let translateProp;
  let translateValue;

  switch (from) {
    case 'right':
      translateProp = 'translateX';
      translateValue = [distanceValue, 0];
      break;
    case 'left':
      translateProp = 'translateX';
      translateValue = [isPercentage ? `-${distance}` : `-${distance}px`, 0];
      break;
    case 'top':
      translateProp = 'translateY';
      translateValue = [isPercentage ? `-${distance}` : `-${distance}px`, 0];
      break;
    case 'bottom':
      translateProp = 'translateY';
      translateValue = [distanceValue, 0];
      break;
    // Legacy 'direction' parameter support
    case 'up':
      translateProp = 'translateY';
      translateValue = [distanceValue, 0];
      break;
    case 'down':
      translateProp = 'translateY';
      translateValue = [isPercentage ? `-${distance}` : `-${distance}px`, 0];
      break;
    default:
      lcardsLog.warn(`[AnimationPresets] slide: unknown from/direction '${from}', using 'right'`);
      translateProp = 'translateX';
      translateValue = [distanceValue, 0];
  }

  return {
    anime: {
      [translateProp]: translateValue,
      duration,
      ease,
      loop,
      alternate
    },
    styles: {}
  };
});

/**
 * Rotate - Rotation animation
 *
 * Parameters:
 * - from (default: 0) - Starting rotation in degrees
 * - to (default: 360) - Ending rotation in degrees
 * - duration (default: 1000)
 * - ease (default: 'linear')
 * - loop (default: false)
 * - alternate (default: false)
 */
registerAnimationPreset('rotate', (def) => {
  const p = resolvePresetParams(def);

  // Support direction shorthand or explicit from/to
  let from, to;
  if (p.direction) {
    if (p.direction === 'clockwise') {
      from = 0;
      to = 360;
    } else if (p.direction === 'counterclockwise') {
      from = 0;
      to = -360;
    } else {
      lcardsLog.warn(`[AnimationPresets] rotate: unknown direction '${p.direction}', using clockwise`);
      from = 0;
      to = 360;
    }
  } else {
    from = p.from !== undefined ? p.from : 0;
    to = p.to !== undefined ? p.to : 360;
  }

  const duration = p.duration || 1000;
  const ease = getResolvedEasing(p) || 'linear';
  const loop = p.loop !== undefined ? p.loop : false;
  const alternate = p.alternate !== undefined ? p.alternate : false;

  return {
    anime: {
      rotate: [from, to],
      duration,
      ease,
      loop,
      alternate
    },
    styles: {
      transformOrigin: 'center',
      transformBox: 'fill-box'
    }
  };
});

/**
 * Shake - Horizontal shake/vibrate effect
 *
 * Parameters:
 * - intensity (default: 10) - Shake distance in pixels
 * - duration (default: 500)
 * - frequency (default: 4) - Number of shakes
 * - ease (default: 'inOutSine')
 * - loop (default: false)
 */
registerAnimationPreset('shake', (def) => {
  const p = resolvePresetParams(def);
  const intensity = p.intensity !== undefined ? p.intensity : 10;
  const duration = p.duration || 500;
  const frequency = p.frequency !== undefined ? p.frequency : 4;
  const ease = getResolvedEasing(p) || 'inOutSine'; // v4 easing name (was 'easeInOutSine')
  const loop = p.loop !== undefined ? p.loop : false;

  // Generate keyframes for shake effect
  // Create back-and-forth motion based on frequency
  const keyframes = [];
  for (let i = 0; i <= frequency; i++) {
    // Alternate between positive and negative
    const direction = i % 2 === 0 ? 1 : -1;
    keyframes.push({ translateX: direction * intensity });
  }
  // End at 0
  keyframes.push({ translateX: 0 });

  return {
    anime: {
      keyframes,
      duration,
      ease,
      loop
    },
    styles: {}
  };
});

/**
 * Bounce - Bouncing scale effect with elastic ease
 *
 * Parameters:
 * - scale_max (default: 1.2) - Maximum scale factor
 * - duration (default: 800)
 * - bounces (default: 3) - Number of bounces
 * - ease (default: 'outElastic')
 * - loop (default: false)
 * - alternate (default: false)
 */
registerAnimationPreset('bounce', (def) => {
  const p = resolvePresetParams(def);
  const scaleMax = p.scale_max !== undefined ? p.scale_max : 1.2;
  const duration = p.duration || 800;
  const bounces = p.bounces !== undefined ? p.bounces : 3;
  const ease = getResolvedEasing(p) || 'outElastic'; // v4 easing name (was 'easeOutElastic')
  const loop = p.loop !== undefined ? p.loop : false;
  const alternate = p.alternate !== undefined ? p.alternate : false;

  // If multiple bounces requested, generate keyframes
  if (bounces > 1) {
    const keyframes = [];
    for (let i = 0; i < bounces; i++) {
      // Each bounce goes from 1 to scaleMax and back
      // Decrease intensity with each bounce for natural effect
      const intensity = scaleMax - (scaleMax - 1) * (i / bounces) * 0.5;
      keyframes.push({ scale: intensity });
      keyframes.push({ scale: 1 });
    }

    return {
      anime: {
        keyframes,
        duration: duration * bounces,
        ease: 'outQuad', // v4 easing name (was 'easeOutQuad') — simpler easing for keyframes
        loop,
        alternate
      },
      styles: {
        transformOrigin: 'center',
        transformBox: 'fill-box'
      }
    };
  }

  // Single bounce with elastic ease
  return {
    anime: {
      scale: [1, scaleMax],
      duration,
      ease,
      loop,
      alternate
    },
    styles: {
      transformOrigin: 'center',
      transformBox: 'fill-box'
    }
  };
});

/**
 * Color Shift - Pure color animation
 *
 * Parameters:
 * - color_from (required) - Starting color
 * - color_to (required) - Ending color
 * - property (default: 'color') - CSS property to animate ('color', 'fill', 'stroke', 'background-color', etc.)
 * - duration (default: 1000)
 * - ease (default: 'inOutQuad')
 * - loop (default: false)
 * - alternate (default: false)
 */
registerAnimationPreset('color-shift', (def) => {
  const p = resolvePresetParams(def);
  const colorFrom = p.color_from;
  const colorTo = p.color_to;
  const property = p.property || 'color';
  const duration = p.duration || 1000;
  const ease = getResolvedEasing(p) || 'inOutQuad'; // v4 easing name (was 'easeInOutQuad')
  const loop = p.loop !== undefined ? p.loop : false;
  const alternate = p.alternate !== undefined ? p.alternate : false;

  // Validate required parameters
  if (!colorFrom || !colorTo) {
    lcardsLog.warn('[AnimationPresets] color-shift requires color_from and color_to parameters');
    return { anime: {}, styles: {} };
  }

  return {
    anime: {
      [property]: [colorFrom, colorTo],
      duration,
      ease,
      loop,
      alternate
    },
    styles: {}
  };
});

/**
 * Skew - Skew/slant transformation
 *
 * Parameters:
 * - skewX (default: 0) - Horizontal skew in degrees
 * - skewY (default: 0) - Vertical skew in degrees
 * - from_skewX (default: 0) - Starting horizontal skew
 * - from_skewY (default: 0) - Starting vertical skew
 * - duration (default: 600)
 * - ease (default: 'inOutQuad')
 * - loop (default: false)
 * - alternate (default: false)
 */
registerAnimationPreset('skew', (def) => {
  const p = resolvePresetParams(def);
  const duration = p.duration || 600;
  const ease = getResolvedEasing(p) || 'inOutQuad'; // v4 easing name (was 'easeInOutQuad')
  const loop = p.loop !== undefined ? p.loop : false;
  const alternate = p.alternate !== undefined ? p.alternate : false;

  // Support both from/to syntax and direct target values
  let skewXValue, skewYValue;

  if (p.from_skewX !== undefined || p.from_skewY !== undefined) {
    // Use from/to syntax
    const fromX = p.from_skewX !== undefined ? p.from_skewX : 0;
    const toX = p.skewX !== undefined ? p.skewX : 0;
    const fromY = p.from_skewY !== undefined ? p.from_skewY : 0;
    const toY = p.skewY !== undefined ? p.skewY : 0;

    skewXValue = [fromX, toX];
    skewYValue = [fromY, toY];
  } else {
    // Use direct target values (from current to target)
    const targetX = p.skewX !== undefined ? p.skewX : 0;
    const targetY = p.skewY !== undefined ? p.skewY : 0;

    skewXValue = [0, targetX];
    skewYValue = [0, targetY];
  }

  return {
    anime: {
      skewX: skewXValue,
      skewY: skewYValue,
      duration,
      ease,
      loop,
      alternate
    },
    styles: {
      transformOrigin: 'center',
      transformBox: 'fill-box'
    }
  };
});

/**
 * Glitch - Random position/color shifts for malfunction effects
 *
 * Parameters:
 * - intensity (default: 5) - Maximum pixel displacement
 * - frequency (default: 10) - Number of glitch steps
 * - duration (default: 1000)
 * - loop (default: false)
 * - seed (optional) - Number: the same glitch pattern on every load
 *
 * Each loop draws a new pattern.
 */
registerAnimationPreset('glitch', (def) => {
  const p = resolvePresetParams(def);
  const intensity = p.intensity !== undefined ? p.intensity : 5;
  const frequency = p.frequency !== undefined ? p.frequency : 10;
  const duration = p.duration || 1000;
  const loop = p.loop !== undefined ? p.loop : false;

  // Random keyframes: function-based, so rerollOnLoop draws new ones
  const random = presetRandom(p.seed);
  const keyframes = [];
  for (let i = 0; i < frequency; i++) {
    keyframes.push({
      translateX: () => (random() - 0.5) * 2 * intensity,
      translateY: () => (random() - 0.5) * 2 * intensity,
      // Occasional hue shift for a more intense glitch
      filter: () => (random() > 0.7 ? `hue-rotate(${random() * 360}deg)` : 'hue-rotate(0deg)')
    });
  }

  // Return to normal at the end
  keyframes.push({
    translateX: 0,
    translateY: 0,
    filter: 'hue-rotate(0deg)'
  });

  return {
    anime: {
      keyframes,
      duration,
      ease: 'linear', // Use linear for chaotic glitch effect
      loop,
      onLoop: rerollOnLoop
    },
    styles: {}
  };
});

// ==============================================================================
// UTILITY PRESETS
// ==============================================================================

/**
 * Set - Immediately set properties without animation
 *
 * Parameters:
 * - properties (object) - CSS properties to set
 *
 * Example:
 *   { preset: 'set', properties: { opacity: 0.5, fill: 'red' } }
 */
registerAnimationPreset('set', (def) => {
  const p = resolvePresetParams(def);
  const properties = p.properties || {};

  return {
    anime: {
      // Duration 0 = immediate
      duration: 0,
      ...properties
    },
    styles: {}
  };
});

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Builds a raw SVG shape element centered on its own local origin (0,0), for
 * motionpath's self-contained "tracer" mode — deliberately NOT the same geometry
 * as LineOverlay._createMarkerDefinition() (which centers shapes in a vb×vb box
 * for use inside an SVG <marker> viewBox/refX/refY wrapper); a free-floating
 * element positioned via anime.js translateX/translateY needs to be centered at
 * 0,0 instead, so there's no marker-specific wrapping to reuse here — only the
 * same field vocabulary (type/size/fill/stroke/stroke_width), reused deliberately
 * to match line markers' styling options.
 * @param {{type?: string, size?: number, width?: number, height?: number, fill?: string, stroke?: string, stroke_width?: number}} shapeConfig
 * @returns {SVGElement}
 */
function _buildMotionpathTracerShape(shapeConfig) {
  const size = shapeConfig.size || 10;
  const fill = shapeConfig.fill || 'currentColor';
  const stroke = shapeConfig.stroke || 'none';
  const strokeWidth = shapeConfig.stroke_width || 0;

  let el;
  switch (shapeConfig.type) {
    case 'rect': {
      const w = shapeConfig.width || size;
      const h = shapeConfig.height || size;
      el = document.createElementNS(SVG_NS, 'rect');
      el.setAttribute('x', String(-w / 2));
      el.setAttribute('y', String(-h / 2));
      el.setAttribute('width', String(w));
      el.setAttribute('height', String(h));
      break;
    }
    case 'diamond': {
      const half = size / 2;
      el = document.createElementNS(SVG_NS, 'path');
      el.setAttribute('d', `M 0 ${-half} L ${half} 0 L 0 ${half} L ${-half} 0 Z`);
      break;
    }
    case 'circle':
    default:
      el = document.createElementNS(SVG_NS, 'circle');
      el.setAttribute('cx', '0');
      el.setAttribute('cy', '0');
      el.setAttribute('r', String(size / 2));
      break;
  }
  el.setAttribute('fill', fill);
  el.setAttribute('stroke', stroke);
  el.setAttribute('stroke-width', String(strokeWidth));
  return el;
}

/**
 * Motionpath - Follow SVG path animation
 * Uses anime.js v4 createMotionPath() for smooth path following
 *
 * Parameters:
 * - path (required) - CSS selector for path element or path string
 * - duration (default: 4000)
 * - ease (default: 'linear')
 * - loop (default: false)
 * - alternate (default: false)
 * - rotate (default: true) - Auto-rotate element along path
 * - anchor (default: '50% 50%') - Transform origin for rotation
 * - shape (optional) - { type: 'circle'|'rect'|'diamond', size, width, height, fill,
 *   stroke, stroke_width }. When set, motionpath creates and animates its own shape
 *   element (a "tracer") instead of moving `target`/`targets` — for cases like a
 *   traveling dot suggesting energy flow along a line. Mutually exclusive with
 *   target/targets (shape wins if both are set). Field names deliberately match
 *   line markers' (marker_start/marker_end) styling options.
 *
 * Example (move an existing target):
 * {
 *   preset: 'motionpath',
 *   targets: '.follower',
 *   params: { path: '#circuit-path', duration: 3000, rotate: true }
 * }
 *
 * Example (self-contained tracer, no separate target needed):
 * {
 *   preset: 'motionpath',
 *   params: { path: '#line_2', duration: 3000, shape: { type: 'circle', size: 10, fill: 'var(--lcards-orange)' } }
 * }
 */
registerAnimationPreset('motionpath', (def) => {
  const p = resolvePresetParams(def);
  const path = p.path; // Required
  const duration = p.duration || 4000;
  const ease = getResolvedEasing(p) || 'linear';
  const loop = p.loop !== undefined ? p.loop : false;
  const alternate = p.alternate !== undefined ? p.alternate : false;
  const rotate = p.rotate !== undefined ? p.rotate : true;
  const anchor = p.anchor || '50% 50%';

  if (!path) {
    lcardsLog.warn('[motionpath preset] Missing required "path" parameter');
    return { anime: {}, styles: {} };
  }

  return {
    anime: {
      duration,
      ease,
      loop,
      alternate
      // translateX/translateY/(rotate) are added by animateElement() itself, reading
      // element._motionPath (set below in setup()) — createMotionPath() needs a real,
      // shadow-DOM-resolved path element, which only exists once `element` is known,
      // not at preset-factory time. See the `_motionPath` check in lcards-anim-helpers.js.
    },
    styles: {
      transformOrigin: anchor
    },
    setup: (element) => {
      if (!element || !path) return;

      // Resolve path element or string
      let pathElement = path;
      if (typeof path === 'string' && (path.startsWith('#') || path.startsWith('.'))) {
        // Try to find path in same root (shadow-DOM aware — a plain global
        // querySelector, which is all anime.js's own getPath() does internally,
        // would miss elements inside the card's shadow root).
        const root = element.getRootNode();
        pathElement = root.querySelector(path);
        if (!pathElement) {
          lcardsLog.warn(`[motionpath preset] Path element not found: ${path}`);
          return;
        }
      }

      const shapeConfig = (p.shape && typeof p.shape === 'object') ? p.shape : null;

      // Self-reference is only nonsensical in "move an existing target" mode. In
      // tracer mode, `element` is just the scope owner used for path resolution —
      // pointing `path` at that same overlay (e.g. a tracer animation declared
      // directly on line_2's own `animations:`, with `path: "#line_2"`) is the
      // expected, common case, not a mistake.
      if (!shapeConfig && pathElement === element) {
        lcardsLog.warn('[motionpath preset] `path` resolves to the same element being animated — ' +
          'the animated element (`target`/`targets`) and the route it follows (`params.path`) must be ' +
          'two different elements (e.g. animate a control along a line\'s id, not a line along itself). ' +
          'Set `params.shape` instead if you want motionpath to create its own traveling shape.');
        return;
      }

      // `path` commonly resolves to a wrapper (e.g. an MSD line overlay's own
      // <g id="line_2">, LineOverlay.js — the actual <path class="line-path"> geometry
      // lives nested inside it) rather than a real SVGGeometryElement. anime.js's
      // createMotionPath() needs the latter (it calls $path.getTotalLength(), which
      // only exists on path/circle/rect/ellipse/line/polyline/polygon) — drill down
      // to find it rather than crash lazily the first time the tween is evaluated.
      if (pathElement && typeof (/** @type {any} */ (pathElement)).getTotalLength !== 'function') {
        // Prefer the dedicated `.line-path` class (MSD's actual drawable route)
        // explicitly, before falling back to a generic direct-child search. A plain
        // comma-separated `path, circle, ...` selector matches the FIRST element in
        // document order across all of them — which can be a marker's own decorative
        // arrowhead <path> nested in <defs>/<marker> (document order puts <defs>
        // before the real path), not the line itself. `:scope > ...` also keeps the
        // fallback from ever recursing into <defs>/<marker> content, which sits two
        // levels deep, not as a direct child.
        const geometryChild = /** @type {any} */ (pathElement).querySelector?.('.line-path')
          || /** @type {any} */ (pathElement).querySelector?.(
            ':scope > path, :scope > circle, :scope > rect, :scope > ellipse, :scope > line, :scope > polyline, :scope > polygon'
          );
        if (!geometryChild) {
          lcardsLog.warn(`[motionpath preset] "${path}" has no path/shape geometry to follow ` +
            '(resolved to a <g> or similar wrapper with no path/circle/etc. child).');
          return;
        }
        pathElement = geometryChild;
      }

      if (shapeConfig) {
        if (def.target || def.targets) {
          lcardsLog.warn('[motionpath preset] `params.shape` and `target`/`targets` were both set — ' +
            'shape wins, the explicit target is ignored.');
        }

        // Deterministic id so a re-trigger reuses/repositions the same tracer
        // instead of piling up duplicate shapes on every animation restart.
        const root = element.getRootNode();
        const tracerId = `__motionpath-tracer-${p.id || `${element.id || 'anim'}-${p.trigger || 'on_load'}`}`;
        const existingTracer = root.querySelector(`#${tracerId}`);
        if (existingTracer) existingTracer.remove();

        if (!pathElement.parentNode) {
          lcardsLog.warn('[motionpath preset] Could not insert tracer shape — path element has no parent.');
          return;
        }

        const shapeEl = _buildMotionpathTracerShape(shapeConfig);
        shapeEl.setAttribute('id', tracerId);
        /** @type {any} */ (shapeEl).style.pointerEvents = 'none';
        // Sibling of the path, same coordinate space/viewBox — no extra transform
        // ancestors to throw off the translateX/translateY math.
        pathElement.parentNode.appendChild(shapeEl);

        element._animTargets = shapeEl;
      }

      // Use anime.js v4 createMotionPath
      if (window.lcards?.animejs?.svg?.createMotionPath) {
        try {
          const motionPath = window.lcards.animejs.svg.createMotionPath(pathElement);
          if (!motionPath) {
            lcardsLog.warn(`[motionpath preset] createMotionPath() failed — is "${path}" a valid SVG geometry element (path/circle/line/etc.)?`);
            return;
          }
          // rotate:false means "translate only" — omit the rotate tween property
          // entirely so anime.js never touches the element's rotation.
          element._motionPath = rotate ? motionPath : { translateX: motionPath.translateX, translateY: motionPath.translateY };
        } catch (e) {
          lcardsLog.error('[motionpath preset] Failed to create motion path:', e);
        }
      } else {
        lcardsLog.warn('[motionpath preset] createMotionPath not available - anime.js v4 SVG features required');
      }
    }
  };
});

const MORPHABLE = /^(path|polygon|polyline)$/i;

/**
 * Morph - change one SVG shape into another (anime.js v4 morphTo)
 *
 * The animated shape (the target, or the first path/polygon/polyline inside it, so an
 * MSD shape overlay's group works) takes the geometry of the `to` shape, found in the
 * same card. Stopping puts the original geometry back. `loop` + `alternate` flips
 * between the two, e.g. an MSD status indicator going from a circle to a warning
 * triangle.
 *
 * Parameters:
 * - to (required) - CSS selector of the shape to become (often a hidden path in the
 *   base SVG or an MSD shape overlay: `[data-overlay-id="warn_shape"]`)
 * - precision (default 0.33) - points sampled per SVG unit of length; 0 interpolates
 *   the raw `d`/`points` (only works when both shapes have the same commands)
 * - duration (default 800), ease (default 'inOutQuad'), loop, alternate
 * - morph_to_selector - old name for `to`
 */
registerAnimationPreset('morph', (def) => {
  const p = resolvePresetParams(def);
  const to = p.to ?? p.morph_to_selector ?? def.morph_to_selector;
  const precision = typeof p.precision === 'number' && p.precision >= 0 ? p.precision : 0.33;

  return {
    anime: {
      duration: p.duration || 800,
      ease: getResolvedEasing(p) || 'inOutQuad',
      loop: p.loop !== undefined ? p.loop : false,
      alternate: p.alternate !== undefined ? p.alternate : false,
    },
    styles: {},
    setup: (element) => {
      if (!to || typeof to !== 'string') {
        lcardsLog.warn('[morph preset] Missing the `to` selector of the shape to morph into');
        element._animTargets = null;
        return;
      }
      const findShape = (/** @type {Element|null} */ el) => (!el ? null
        : MORPHABLE.test(el.tagName) ? el
          // The visible MSD geometry first (shapes and lines also carry a wider hit-area path)
          : el.querySelector('.shape-path, .line-path')
            ?? el.querySelector('path:not(.shape-hit-area):not(.line-hit-area), polygon, polyline'));
      const source = findShape(element);
      const root = /** @type {ParentNode} */ (element.getRootNode());
      const target = findShape(root.querySelector?.(to) ?? null);
      if (!source || !target) {
        lcardsLog.warn('[morph preset] Needs a <path>, <polygon> or <polyline> to animate and to morph into', {
          to, hasSource: !!source, hasTarget: !!target,
        });
        element._animTargets = null; // nothing to animate
        return;
      }
      if (source !== element) element._animTargets = source;
      const attribute = source.tagName.toLowerCase() === 'path' ? 'd' : 'points';
      element._presetTweens = { [attribute]: window.lcards.anim.animejs.morphTo(target, precision) };
    }
  };
});

// ==============================================================================
// ADVANCED PRESETS
// ==============================================================================

/**
 * Sequence - Multi-step coordinated animation using anime.js timeline
 *
 * Creates complex multi-step animations where each step can have independent
 * timing, ease, and properties. Uses anime.js v4 timeline for precise control.
 *
 * Parameters:
 * - steps (array, required) - Array of animation step configs
 *   Each step: { ...animeParams, at: position }
 *   'at' can be:
 *     - absolute time in ms (e.g., 500)
 *     - relative offset (e.g., '+=500')
 *     - '<<' together with the previous step (its start), '<' after it (its end)
 * - duration (default: 2000) - Not used if steps have individual durations
 * - loop (default: false) - Loop entire sequence
 * - ease (default: 'outQuad') - Default easing for steps without ease
 *
 * Example:
 * {
 *   preset: 'sequence',
 *   params: {
 *     steps: [
 *       { opacity: [0, 1], duration: 500, at: 0 },
 *       { scale: [1, 1.2], duration: 300, at: 500 },
 *       { rotate: [0, 360], duration: 1000, at: '<<' }   // with the scale
 *     ]
 *   }
 * }
 */
registerAnimationPreset('sequence', (def) => {
  const p = resolvePresetParams(def);
  const steps = p.steps;
  const defaultDuration = p.duration || 2000;
  const loop = p.loop !== undefined ? p.loop : false;
  const defaultEasing = getResolvedEasing(p) || 'outQuad'; // v4 easing name (was 'easeOutQuad')

  if (!Array.isArray(steps) || steps.length === 0) {
    lcardsLog.warn('[AnimationPresets] sequence requires steps array with at least one step');
    return { anime: {}, styles: {} };
  }

  // Mark this as a timeline animation for AnimationManager
  // AnimationManager will use window.lcards.animejs.createTimeline() instead of animate()
  return {
    _timeline: true,
    anime: {
      loop,
      defaultEasing,
      steps: steps.map(step => {
        // `at` was the originally-documented step-positioning field, but the shared
        // timeline consumer (_processAnimationMarkers, lcards-anim-helpers.js) only
        // ever reads `offset` — `at` silently did nothing. Translate it here rather
        // than just renaming the field, so existing configs using `at` start working
        // instead of staying silently broken; `offset` wins if a step sets both.
        const { at, ...rest } = step;
        return {
          ...rest,
          offset: step.offset !== undefined ? step.offset : at,
          duration: step.duration || defaultDuration,
          ease: step.ease || defaultEasing
        };
      })
    },
    styles: {}
  };
});

/**
 * Custom - raw anime.js v4 animation properties, passed through to animate()
 *
 * `params` holds any anime.js v4 animation properties (opacity, scale, translateX,
 * keyframes, loop, alternate, ease, ...). The target comes from the animation's own
 * `target`/`targets`, so a `targets` key inside params is ignored. Colours and the
 * reduced-motion gate apply as for every preset.
 *
 * Legacy: the animation editor used to write `type: custom` with the properties in
 * `animejs:`; that shape is read too (the editor rewrites it to this one on edit).
 */
registerAnimationPreset('custom', (def) => {
  const raw = (def.animejs && typeof def.animejs === 'object') ? def.animejs : (def.params || {});
  const { targets: _targets, target: _target, ...props } = raw;
  if (props.ease !== undefined) props.ease = getResolvedEasing(props);
  return { anime: props, styles: {} };
});

/**
 * Chaos - Randomized multi-property animation for glitch/malfunction effects
 *
 * Creates unpredictable, chaotic motion by randomizing multiple properties
 * simultaneously. Perfect for error states, alerts, or sci-fi malfunction effects.
 *
 * Parameters:
 * - properties (default: ['x', 'y', 'rotate']) - Properties to randomize
 * - range (default: { x: [-50, 50], y: [-50, 50], rotate: [-15, 15] }) - Min/max for each property
 * - duration_min (default: 200) - Minimum animation duration
 * - duration_max (default: 800) - Maximum animation duration
 * - ease (default: 'inOutQuad')
 * - loop (default: true)
 * - composition (default: 'blend') - 'blend' or 'replace'
 * - seed (optional) - Number: the same motion on every load
 *
 * Each loop moves to new random values.
 */
registerAnimationPreset('chaos', (def) => {
  const p = resolvePresetParams(def);
  const properties = p.properties || ['x', 'y', 'rotate'];
  const defaultRange = { x: [-50, 50], y: [-50, 50], rotate: [-15, 15] };
  const range = { ...defaultRange, ...(p.range || {}) };
  const durationMin = p.duration_min !== undefined ? p.duration_min : 200;
  const durationMax = p.duration_max !== undefined ? p.duration_max : 800;
  const ease = getResolvedEasing(p) || 'inOutQuad'; // v4 easing name (was 'easeInOutQuad')
  const loop = p.loop !== undefined ? p.loop : true;
  const composition = p.composition || 'blend';
  const random = presetRandom(p.seed);

  // Build animation parameters with function-based random values
  const animeParams = {
    ease,
    loop,
    composition,
    // Randomize duration for each element
    duration: () => durationMin + random() * (durationMax - durationMin),
    onLoop: rerollOnLoop
  };

  // Add randomized properties
  properties.forEach(prop => {
    const propRange = range[prop];
    if (propRange && Array.isArray(propRange) && propRange.length === 2) {
      // Map property names (x/y shorthand to translateX/translateY)
      const animeProp = prop === 'x' ? 'translateX' : prop === 'y' ? 'translateY' : prop;

      // Use function to generate random value for each element
      animeParams[animeProp] = () => {
        return propRange[0] + random() * (propRange[1] - propRange[0]);
      };
    }
  });

  return {
    anime: animeParams,
    styles: {
      transformOrigin: 'center',
      transformBox: 'fill-box'
    }
  };
});

/**
 * Physics Spring - Spring-physics based animation using anime.js v4 springs
 *
 * Creates natural, physics-based motion using spring dynamics. Provides more
 * organic movement than traditional easing functions.
 *
 * Parameters:
 * - property (default: 'scale') - Property to animate
 * - from (required) - Starting value
 * - to (required) - Target value
 * - stiffness (default: 100) - Spring stiffness (higher = snappier)
 * - damping (default: 10) - Spring damping (higher = less bounce)
 * - mass (default: 1) - Spring mass (higher = slower)
 * - velocity (default: 0) - Initial velocity
 * - duration (optional) - Settle in this many ms, keeping the bounce (anime.js 5 stretch)
 * - loop (default: false)
 */
registerAnimationPreset('physics-spring', (def) => {
  const p = resolvePresetParams(def);
  const property = p.property || 'scale';
  const from = p.from;
  const to = p.to;
  const stiffness = p.stiffness !== undefined ? p.stiffness : 100;
  const damping = p.damping !== undefined ? p.damping : 10;
  const mass = p.mass !== undefined ? p.mass : 1;
  const velocity = p.velocity !== undefined ? p.velocity : 0;
  const loop = p.loop !== undefined ? p.loop : false;

  if (from === undefined || to === undefined) {
    lcardsLog.warn('[AnimationPresets] physics-spring requires from and to parameters');
    return { anime: {}, styles: {} };
  }

  // Use anime.js v4 spring as easing function. `spring` and `createSpring` are
  // both real exports on the raw anime.js module and construct the identical
  // Spring instance — `createSpring` is just a deprecated alias that logs a
  // console warning on every call, so use `spring` directly.
  const springEasing = window.lcards?.animejs?.spring?.({
    stiffness,
    damping,
    mass,
    velocity
  }) || 'outElastic'; // v4 easing name (was 'easeOutElastic')
  // duration (anime.js 5 stretch()): settle in exactly that time with the same bounce,
  // so the spring fits a sequence; without one its physics decide how long it runs
  if (typeof springEasing === 'object' && typeof springEasing.stretch === 'function' &&
      Number.isFinite(p.duration) && p.duration > 0) {
    springEasing.stretch(p.duration);
  }

  return {
    anime: {
      [property]: [from, to],
      ease: springEasing,
      loop
    },
    styles: {
      transformOrigin: 'center',
      transformBox: 'fill-box'
    }
  };
});

/**
 * Timed springs - snap, overshoot, settle: spring motion that ends in a set time
 *
 * A spring ease (anime.js 5 `spring({ bounce })`) stretched to `duration`, so the
 * cue keeps its bounce and still finishes on schedule (tap and state-change cues,
 * sequences). They differ only in their defaults.
 *
 * Parameters:
 * - property ('scale' | 'rotate' | 'opacity' | 'translateX' | 'translateY')
 * - from, to - start and end value
 * - bounce (0-0.9) - 0 glides in without overshoot, higher swings past the end more
 * - duration - ms until it has settled
 * - loop (default: false)
 */
const TIMED_SPRINGS = {
  snap: { property: 'scale', from: 0.92, to: 1, bounce: 0.15, duration: 300 },
  overshoot: { property: 'scale', from: 0.8, to: 1, bounce: 0.45, duration: 600 },
  settle: { property: 'rotate', from: -4, to: 0, bounce: 0.7, duration: 1000 }
};
const TIMED_SPRING_PROPERTIES = new Set(['scale', 'rotate', 'opacity', 'translateX', 'translateY']);

Object.entries(TIMED_SPRINGS).forEach(([name, defaults]) => {
  registerAnimationPreset(name, (def) => {
    const p = resolvePresetParams(def);
    const property = TIMED_SPRING_PROPERTIES.has(p.property) ? p.property : defaults.property;
    const from = Number.isFinite(Number(p.from)) && p.from !== null && p.from !== '' ? Number(p.from) : defaults.from;
    const to = Number.isFinite(Number(p.to)) && p.to !== null && p.to !== '' ? Number(p.to) : defaults.to;
    const bounce = Math.min(0.9, Math.max(0, Number.isFinite(Number(p.bounce)) ? Number(p.bounce) : defaults.bounce));
    const duration = Number.isFinite(p.duration) && p.duration > 0 ? p.duration : defaults.duration;
    const loop = p.loop !== undefined ? p.loop : false;

    // stretch() refuses a time below the spring's minimum; it then keeps its own length
    const springFn = window.lcards?.animejs?.spring;
    let ease = /** @type {any} */ ('outBack');
    if (typeof springFn === 'function') {
      ease = springFn({ bounce });
      if (typeof ease?.stretch === 'function') ease.stretch(duration);
    }

    return {
      anime: {
        [property]: [from, to],
        duration,
        ease,
        loop
      },
      styles: {
        transformOrigin: 'center',
        transformBox: 'fill-box'
      }
    };
  });
});

// ==============================================================================
// TIMELINE PRESETS
// ==============================================================================

Object.entries(TIMELINE_PRESETS).forEach(([name, factory]) => {
  registerAnimationPreset(name, factory, 'timeline');
});

// ==============================================================================
// STAGGER PRESETS
// ==============================================================================

Object.entries(STAGGER_PRESETS).forEach(([name, factory]) => {
  registerAnimationPreset(name, factory, 'stagger');
});

// ==============================================================================
// TEXT ANIMATION PRESETS
// ==============================================================================

Object.entries(TEXT_PRESETS).forEach(([name, factory]) => {
  registerAnimationPreset(name, factory, 'text');
});

// ==============================================================================
// EFFECT PRESETS (boot-sequence, sensor-sweep)
// ==============================================================================

Object.entries(EFFECT_PRESETS).forEach(([name, factory]) => {
  registerAnimationPreset(name, factory, 'effect');
});

}
