/**
 * @fileoverview LCARS Classic Theme Tokens
 *
 * Minimal, component-driven token schema with HA-LCARS integration and LCARdS fallbacks.
 *
 * Design principles:
 * - Only includes tokens actually used by LCARdS components
 * - Organized per component (button, elbow, slider, chart, dpad, data-grid)
 * - References shared tokens (colors, borders, typography) to avoid duplication
 * - Provides semantic bridge to HA-LCARS variables (--lcars-*) with --lcards-* fallbacks
 * - All color references are validated to exist in either HA-LCARS or injected palette
 * - Supports all typical LCARdS card states (default, active, inactive, unavailable)
 *
 * Color variable convention:
 * - Primary: var(--lcars-*, var(--lcards-*))  // HA-LCARS with LCARdS fallback
 * - Fallback: --lcards-* variables injected by paletteInjector.js
 *
 * Computed tokens:
 * - darken(color, amount), lighten(color, amount), alpha(color, opacity), etc.
 * - These are NOT CSS functions - they are processed at runtime by ThemeTokenResolver
 * - ThemeTokenResolver converts them to valid CSS color-mix() or rgba() expressions
 * - Example: darken(colors.card.button, 0.35) → color-mix(in srgb, <resolved-color> 65%, black 35%)
 *
 * @see ThemeTokenResolver for computed token processing
 * @module core/packs/themes/tokens/lcardsDefaultTokens
 */

export const lcardsDefaultTokens = {
  // ==========================================================================
  // TYPOGRAPHY
  // ==========================================================================
  typography: {
    fontFamily: {
      primary: "var(--lcars-font, var(--lcars-fallback-font, 'Antonio')), 'Antonio', 'Segoe UI Variable Static Text', 'Segoe UI', sans-serif"
    },
    fontSize: {
      sm: 12,
      base: 14,
      lg: 16,
      xl: 18,
      '2xl': 22,
      '3xl': 24
    },
    fontWeight: {
      normal: 'normal',
      bold: 'bold'
    },
    textTransform: {
      none: 'none',
      uppercase: 'uppercase'
    }
  },

  // ==========================================================================
  // EFFECTS
  // Opacity and visual effect scales. Referenced by overlay/animation components.
  // ==========================================================================
  effects: {
    opacity: {
      base:        1,    // fully opaque — explicit no-dimming sentinel
      inactive:    0.7,  // entity off/inactive state
      unavailable: 0.5,  // entity unavailable state
      disabled:    0.3,  // UI element disabled
      overlay:     0.8,  // overlay/modal backdrops
    }
  },

  // ==========================================================================
  // BORDERS
  // ==========================================================================
  borders: {
    width: {
      none: 0,
      thin: 1,
      base: 2,
      thick: 4
    },
    radius: {
      none: 0,
      sm: 2,
      base: 4,
      lg: 8,
      xl: 12,
      full: 9999
    }
  },

  // ==========================================================================
  // COLORS (Shared palette with HA-LCARS integration)
  // ==========================================================================
  colors: {
    // Text colors
    text: {
      onLight: 'black',
      onDark: 'var(--lcards-gray-medium, var(--lcards-moonlight))',
      disabled: 'var(--lcards-gray-medium-dark)'
    },

    // UI semantic colors (from HA-LCARS theme or fallback)
    ui: {
      primary: 'var(--lcars-ui-primary, var(--lcards-gray-medium))',
      secondary: 'var(--lcars-ui-secondary, var(--lcards-gray-medium-light))',
      tertiary: 'var(--lcars-ui-tertiary, var(--lcards-orange-medium-dark))',
      quaternary: 'var(--lcars-ui-quaternary, var(--lcards-gray-dark))'
    },

    // Card-specific colors (HA-LCARS variables with LCARdS fallbacks)
    // Note: HA-LCARS 25C themes + Picard provide button-off/unavailable explicitly
    // Note: HA-LCARS defines --lcars-card-button-color (with -color suffix), not --lcars-card-button
    card: {
      button: 'var(--lcars-card-button-color, var(--lcards-gray-medium))',
      buttonOn: 'var(--lcars-ui-tertiary, var(--lcards-gray-medium-light))',
      buttonOff: 'var(--lcars-card-button-off, var(--lcards-gray-medium-dark))',
      buttonUnavailable: 'var(--lcars-card-button-unavailable, var(--lcards-gray-dark))',
      topColor: 'var(--lcars-card-top-color, var(--lcards-gray-dark))',
      bottomColor: 'var(--lcars-card-bottom-color, var(--lcards-gray-dark))'
    },

    // Status colors
    status: {
      success: 'var(--lcards-green-medium)',
      warning: 'var(--lcards-orange-medium)',
      error: 'var(--lcards-orange-dark)',
      unknown: 'var(--lcards-gray-medium)'
    },

    // Chart colors
    chart: {
      series: [
        'var(--lcars-orange, var(--lcards-orange-medium))',
        'var(--lcars-blue, var(--lcards-blue-medium))',
        'var(--lcards-yellow-medium)',
        'var(--lcards-green-medium)',
        'var(--lcards-orange-light)',
        'var(--lcards-blue-light)'
      ],
      grid: 'var(--lcars-gray, var(--lcards-gray-medium))',
      axis: 'var(--lcars-text-gray, var(--lcards-moonlight))',
      stroke: 'var(--lcards-moonlight)',
      background: 'black'          // SVG/canvas-safe named colour ≡ #000000
    },

    // Alert colors (LCARS alert symbol component)
    alert: {
      red: 'var(--lcars-alert-red, var(--lcards-orange-dark))',         // Critical/Emergency
      blue: 'var(--lcars-alert-blue, var(--lcards-blue))',       // Security/Tactical
      green: 'var(--lcars-green, #33cc99)',    // Normal/All Clear
      yellow: 'var(--lcars-alert-yellow, var(--lcards-yellow))', // Caution/Warning
      gray: 'var(--lcards-gray)',       // Standby/Inactive
      black: 'var(--lcards-blue-lightest)'        // System Critical
    },

    // Data-grid cascade animation colours
    // Shared by both the anime.js cascade-color preset and the canvas CascadeEffect.
    // Override in card config (animations[].params.colors) or via a custom theme.
    grid: {
      cascadeStart: 'var(--lcards-blue-light, #93e1ff)',          // Bright dominant hold colour
      cascadeMid:   'var(--lcards-blue-darkest, #002241)', // Dark snap-to colour
      cascadeEnd:   'var(--lcards-moonlight, #dfe1e8)'      // Pale fade-out colour
    }
  },

  // ==========================================================================
  // COMPONENT TOKENS
  // ==========================================================================
  components: {
    // ------------------------------------------------------------------------
    // BUTTON COMPONENT
    // ------------------------------------------------------------------------
    //  active: 'lighten(colors.card.button, 0.1)',

    button: {
      background: {
        default: 'colors.card.button',
        active: 'colors.card.buttonOn',
        inactive: 'colors.card.buttonOff',
        unavailable: 'colors.card.buttonUnavailable',
        hover: 'lighten(colors.card.button, 0.15)',
        pressed: 'darken(colors.card.button, 0.1)',
        transparent: 'transparent'
      },
      border: {
        width: 'borders.width.thick',
        radius: 'borders.radius.lg',
        color: {
          default: 'colors.card.button',
          active: 'colors.card.buttonOn',
          inactive: 'colors.card.buttonOff',
          unavailable: 'colors.card.buttonUnavailable',
          hover: 'lighten(colors.card.button, 0.15)',
          pressed: 'darken(colors.card.button, 0.1)'
        }
      },
      text: {
        color: {
          default: 'colors.text.onLight',
          active: 'colors.text.onLight',
          inactive: 'colors.text.onLight',
          unavailable: 'colors.status.error'
        },
        font_size: 'typography.fontSize.lg',
        font_weight: 'typography.fontWeight.normal',
        font_family: 'typography.fontFamily.primary',
        text_transform: 'typography.textTransform.uppercase',
        // Cap-height ratio for the primary font family (Antonio). Used by font_size_percent
        // to scale font-size so visible cap glyphs match the requested % of zone height,
        // and to position the alphabetic baseline so those glyphs are optically centred.
        // 0.86 = Antonio: caps fill exactly the zone height at font_size_percent: 100.
        // Override per card or text field when using a different font family.
        cap_height_ratio: 0.86
      },
      icon: {
        size: 24,
        layout_spacing: 4,
        color: {
          default: 'colors.text.onLight',
          active: 'colors.text.onLight',
          inactive: 'colors.text.onLight',
          unavailable: 'colors.text.onLight'
        },
        divider: {
          width: 5,
          color: {
            default: 'colors.text.onLight',
            active: 'colors.text.onLight',
            inactive: 'colors.text.onLight',
            unavailable: 'colors.text.onLight'
          }
        }
      },
      layout: {
        height: {
          standard: 45,
          icon: 45
        },
        minHeight: 56,
        minWidth: 0
      },
      radius: {
        none: 'borders.radius.none',
        large: 'borders.radius.lg',
        // 'full' follows the HA theme's --ha-card-border-radius (34px in HA-LCARS) rather
        // than using 9999 clamped to height/2.  This means shaped presets (lozenge, bullet,
        // capped, barrel) produce arcs that match what the HA theme designer intended and
        // never blow up on tall cards.  The Math.min(height/2, width/2) safety clamp in
        // _generateButtonSVG still prevents overflow on very narrow/short cards.
        // To restore the old "perfectly round ends" behaviour for a specific card, set:
        //   style.border.radius: 9999
        full: 'var(--ha-card-border-radius, 34px)'
      }
    },

    // ------------------------------------------------------------------------
    // ELBOW COMPONENT
    // ------------------------------------------------------------------------
    elbow: {
      header: {
        background: {
          default: 'colors.card.topColor',
          active: 'lighten(colors.card.topColor, 0.1)',
          inactive: 'darken(colors.card.topColor, 0.2)',
          unavailable: 'darken(colors.card.topColor, 0.4)',
          hover: 'lighten(colors.card.topColor, 0.15)',
          pressed: 'darken(colors.card.topColor, 0.1)'
        }
      },
      footer: {
        background: {
          default: 'colors.card.bottomColor',
          active: 'lighten(colors.card.bottomColor, 0.1)',
          inactive: 'darken(colors.card.bottomColor, 0.2)',
          unavailable: 'darken(colors.card.bottomColor, 0.4)',
          hover: 'lighten(colors.card.bottomColor, 0.15)',
          pressed: 'darken(colors.card.bottomColor, 0.1)'
        }
      },
      stroke: {
        width: 'borders.width.thick',
        color: {
          default: 'colors.card.button',
          active: 'colors.card.button',
          inactive: 'colors.card.buttonOff',
          unavailable: 'colors.card.buttonUnavailable',
          hover: 'lighten(colors.card.button, 0.15)',
          pressed: 'darken(colors.card.button, 0.1)'
        }
      },
      text: 'components.button.text'
    },

    // ------------------------------------------------------------------------
    // KEYPAD (the keypad card's presets: src/core/packs/style-presets/keypads)
    // ------------------------------------------------------------------------
    keypad: {
      // the colours the typing keys take in turn
      key: {
        first: 'var(--lcars-ui-accent-color, var(--lcards-orange))',
        second: 'var(--lcars-ui-secondary, var(--lcards-blue-medium))',
        third: 'var(--lcars-ui-primary, var(--lcards-orange-medium))',
        fourth: 'var(--lcards-blue-light)'
      },
      // the keys that edit and send the entry
      clear: 'var(--lcars-ui-tertiary, var(--lcards-orange-dark))',
      backspace: 'var(--lcars-ui-quaternary, var(--lcards-gray))',
      enter: 'var(--lcars-ui-accent-color, var(--lcards-orange))',
      // the entry, on the card's background
      readout: 'var(--lcars-ui-accent-color, var(--lcards-orange))'
    },

    // ------------------------------------------------------------------------
    // SLIDER COMPONENT
    // ------------------------------------------------------------------------
    slider: {
      track: {
        height: 40,
        background: {
          default: 'colors.card.buttonOff',
          active: 'colors.card.button'
        },
        margin: 0
      },
      border: {
        width: 'borders.width.thick',
        radius: 'borders.radius.lg',
        color: {
          default: 'colors.card.button',
          active: 'lighten(colors.card.button, 0.1)',
          inactive: 'colors.card.buttonOff',
          unavailable: 'colors.card.buttonUnavailable',
          hover: 'lighten(colors.card.button, 0.15)',
          pressed: 'darken(colors.card.button, 0.1)'
        }
      },
      pills: {
        gap: 4,
        radius: 0,
        segment: {
          width: 10
        },
        gradient: {
          start: 'colors.status.success',
          end: 'colors.status.error'
        }
      },
      gauge: {
        progress_bar: {
          color: {
            default: 'var(--lcards-blue-light)',
            active: 'var(--lcards-blue-light)',
            inactive: 'var(--lcards-blue-light)',
            unavailable: 'var(--lcards-blue-light)'
          }
        },
        tick: {
          major: {
            color: {
              default: 'colors.card.button',
              active: 'lighten(colors.card.button, 0.1)',
              inactive: 'colors.card.buttonOff',
              unavailable: 'colors.card.buttonUnavailable'
            }
          },
          minor: {
            color: {
              default: 'colors.card.button',
              active: 'lighten(colors.card.button, 0.1)',
              inactive: 'colors.card.buttonOff',
              unavailable: 'colors.card.buttonUnavailable'
            }
          }
        },
        label: {
          color: {
            default: 'colors.card.button',
            active: 'lighten(colors.card.button, 0.1)',
            inactive: 'colors.card.buttonOff',
            unavailable: 'colors.card.buttonUnavailable'
          }
        }
      },
      // Shaped clip-path variant
      shaped: {
        fill: {
          // Uses HA primary colour with LCARS blue-light as fallback — same as shipped preset default
          color: 'var(--primary-color, var(--lcards-blue-light))'
        }
      },
      // Ring gauge (component: ring)
      ring: {
        fill: { color: 'var(--lcards-orange, var(--lcards-orange-medium))' },
        track: { color: 'alpha(colors.card.buttonOff, 0.35)' }
      },
      // Range band / indicator defaults
      range: {
        border: { color: 'black' },          // SVG-safe 'black' ≡ #000000
        color: 'var(--lcards-gray-medium, #cccccc)' // neutral fallback for unstyled ranges
      },
      // Gauge / value-marker indicator (arrow, dot, line on the gauge track)
      // Intentionally at slider.indicator (not gauge.indicator) because these
      // tokens are shared by the main gauge indicator, value-marker indicators,
      // and the Picard animation dot — all three use the same visual language.
      indicator: {
        color: 'var(--lcars-text-light, var(--lcards-moonlight))',
        border: { color: 'black' },
        // Value-marker label text (range.label.color fallback)
        label: { color: 'var(--lcars-text-light, var(--lcards-moonlight))' }
      },
      // Animated indicator (pulsing dot on Picard-style components)
      animation: {
        indicator: { color: 'var(--lcards-blue, var(--lcards-blue-medium))' }
      },
      text: 'components.button.text'
    },

    // ------------------------------------------------------------------------
    // CHART COMPONENT
    // ------------------------------------------------------------------------
    chart: {
      colors: 'colors.chart.series',
      strokeWidth: 2,
      gridColor: 'colors.chart.grid',
      axisColor: 'colors.chart.axis',
      fontFamily: 'typography.fontFamily.primary',
      fontSize: 'typography.fontSize.sm'
    },

    // ------------------------------------------------------------------------
    // LINE OVERLAY COMPONENT
    // Used by LineOverlay (MSD). Values reference the colors.* palette so that
    // theme variants automatically apply without per-component overrides.
    // ------------------------------------------------------------------------
    line: {
      defaultColor:   'colors.ui.tertiary',
      defaultWidth:   2,
      defaultOpacity: 1,
      defaultLineCap:  'round',
      defaultLineJoin: 'round'
    },

    // ------------------------------------------------------------------------
    // MAP (the astrometrics card's regional map and street map)
    // Each part is a CSS variable of its own, so a theme or a user sets the map's
    // colours without touching a card; left unset it is the palette colour the map
    // always had (alert modes recolour it through the palette). Land is a dark shade
    // of the primary colour, darker than the water's fill.
    // ------------------------------------------------------------------------
    map: {
      land:    'var(--lcards-map-land, color-mix(in srgb, var(--lcars-ui-primary, var(--lcards-gray-medium)) 10%, black))',
      water:   'var(--lcards-map-water, var(--lcars-ui-primary, var(--lcards-gray-medium)))',
      fill:    'var(--lcards-map-water-fill, color-mix(in srgb, var(--lcars-ui-primary, var(--lcards-gray-medium)) 25%, black))',
      rivers:  'var(--lcards-map-rivers, var(--lcars-ui-primary, var(--lcards-gray-medium)))',
      borders: 'var(--lcards-map-borders, var(--lcars-ui-tertiary, var(--lcards-orange-medium-dark)))',
      states:  'var(--lcards-map-states, var(--lcars-ui-secondary, var(--lcards-gray-medium-light)))',
      roads:   'var(--lcards-map-roads, var(--lcars-ui-tertiary, var(--lcards-orange-medium-dark)))',
      names:   'var(--lcards-map-names, var(--lcars-ui-secondary, var(--lcards-gray-medium-light)))'
    },

    // ------------------------------------------------------------------------
    // ALERT COMPONENT
    // Flat structure (v2): shape fill, bars stroke, text fills.
    // Color-keyed overrides come from the preset system (condition_red, etc.)
    // — these are the theme defaults (gray/standby state).
    // ------------------------------------------------------------------------
    alert: {
      shape: {
        fill: {
          default: 'colors.ui.primary',
          active: 'lighten(colors.ui.primary, 0.1)',
          inactive: 'darken(colors.ui.primary, 0.25)',
          unavailable: 'darken(colors.ui.primary, 0.45)',
          hover: 'lighten(colors.ui.primary, 0.15)',
          pressed: 'darken(colors.ui.primary, 0.1)'
        }
      },
      bars: {
        stroke: { default: 'colors.ui.primary' }
      },
      text: {
        alert_text: {
          fill: { default: 'colors.status.error' }
        },
        sub_text: {
          fill: { default: 'colors.text.onDark' }
        }
      }
    },

    // ------------------------------------------------------------------------
    // DPAD COMPONENT
    // ------------------------------------------------------------------------
    dpad: {
      // Colours by role, from the theme: the arm tips in the theme's button
      // (accent) colour, the centre and corners in its UI greys/colours; a
      // press flashes the accent colour. Gaps between segments in the
      // background colour, marks in dark text (LCARS black on colour).
      segment: {
        // the four arm tips
        directional: {
          fill: {
            default: 'colors.card.button',
            active: 'lighten(colors.card.button, 0.2)',
            inactive: 'colors.card.buttonOff',
            hover: 'lighten(colors.card.button, 0.2)',
            pressed: 'lighten(colors.card.button, 0.35)',
            unavailable: 'colors.card.buttonUnavailable',
            unknown: 'colors.card.buttonUnavailable'
          },
          // the background colour between segments: LCARS gaps, not outlines
          stroke: {
            default: 'var(--lcars-background-color, black)',
            active: 'var(--lcars-background-color, black)',
            inactive: 'var(--lcars-background-color, black)',
            hover: 'var(--lcars-background-color, black)',
            pressed: 'var(--lcars-background-color, black)',
            unavailable: 'var(--lcars-background-color, black)',
            unknown: 'var(--lcars-background-color, black)'
          },
          'stroke-width': {
            default: 1,
            active: 1,
            inactive: 1,
            hover: 1,
            pressed: 1,
            unavailable: 1,
            unknown: 1
          },
          // marks drawn on the segment (the astrometrics camera pad's arrows, plus and minus)
          glyph: {
            default: 'colors.text.onLight'
          }
        },
        // the four corners
        diagonal: {
          fill: {
            default: 'colors.ui.secondary',
            active: 'lighten(colors.ui.secondary, 0.2)',
            inactive: 'colors.card.buttonOff',
            hover: 'lighten(colors.ui.secondary, 0.2)',
            pressed: 'colors.card.button',
            unavailable: 'colors.card.buttonUnavailable',
            unknown: 'colors.card.buttonUnavailable'
          },
          // the background colour between segments: LCARS gaps, not outlines
          stroke: {
            default: 'var(--lcars-background-color, black)',
            active: 'var(--lcars-background-color, black)',
            inactive: 'var(--lcars-background-color, black)',
            hover: 'var(--lcars-background-color, black)',
            pressed: 'var(--lcars-background-color, black)',
            unavailable: 'var(--lcars-background-color, black)',
            unknown: 'var(--lcars-background-color, black)'
          },
          'stroke-width': {
            default: 1,
            active: 1,
            inactive: 1,
            hover: 1,
            pressed: 1,
            unavailable: 1,
            unknown: 1
          },
          // marks drawn on the segment (the astrometrics camera pad's arrows, plus and minus)
          glyph: {
            default: 'colors.text.onLight'
          }
        },
        // the centre (the plus)
        center: {
          fill: {
            default: 'colors.ui.primary',
            active: 'lighten(colors.ui.primary, 0.2)',
            inactive: 'colors.card.buttonOff',
            hover: 'lighten(colors.ui.primary, 0.2)',
            pressed: 'colors.card.button',
            unavailable: 'colors.card.buttonUnavailable',
            unknown: 'colors.card.buttonUnavailable'
          },
          // the background colour between segments: LCARS gaps, not outlines
          stroke: {
            default: 'var(--lcars-background-color, black)',
            active: 'var(--lcars-background-color, black)',
            inactive: 'var(--lcars-background-color, black)',
            hover: 'var(--lcars-background-color, black)',
            pressed: 'var(--lcars-background-color, black)',
            unavailable: 'var(--lcars-background-color, black)',
            unknown: 'var(--lcars-background-color, black)'
          },
          'stroke-width': {
            default: 1,
            active: 1,
            inactive: 1,
            hover: 1,
            pressed: 1,
            unavailable: 1,
            unknown: 1
          },
          // marks drawn on the segment (the astrometrics camera pad's arrows, plus and minus)
          glyph: {
            default: 'colors.text.onLight'
          }
        },
        // Secondary/decorative ring & accent segments (e.g. dpad_voyager's
        // surrounding sensor-ring texture, top bar, and bottom accent cluster).
        // Subdued relative to directional/diagonal/center so the primary
        // 9-zone controls still read as the main interactive elements.
        ring: {
          fill: {
            default: 'darken(colors.card.buttonOff, 0.45)',    // at-rest = inactive
            active: 'var(--lcars-gray, var(--lcards-gray-medium-light))',
            inactive: 'darken(colors.card.buttonOff, 0.45)',
            hover: 'lighten(colors.card.buttonOff, 0.15)',
            pressed: 'darken(colors.card.buttonOff, 0.2)',
            unavailable: 'var(--lcards-gray-medium)',
            unknown: 'var(--lcards-gray-medium)'
          },
          stroke: {
            active: 'var(--lcars-text-light, var(--lcards-moonlight))',
            inactive: 'var(--lcards-gray-medium)',
            hover: 'var(--lcars-text-light, var(--lcards-moonlight))',
            pressed: 'var(--lcars-text-light, var(--lcards-moonlight))',
            unavailable: 'var(--lcards-gray-medium)',
            unknown: 'var(--lcards-gray-medium)'
          },
          'stroke-width': {
            active: 0.25,
            inactive: 0.25,
            hover: 0.5,
            pressed: 0.75,
            unavailable: 0.25,
            unknown: 0.25
          }
        }
      }
    },

    // ------------------------------------------------------------------------
    // BACKGROUND ANIMATION COMPONENT
    // ------------------------------------------------------------------------
    backgroundAnimation: {
      grid: {
        line: {
          color: 'alpha(colors.ui.primary, 0.3)',
          colorMajor: 'alpha(colors.ui.primary, 0.6)',
          width: 1,
          widthMajor: 2
        },
        fill: {
          color: 'alpha(colors.ui.primary, 0.05)'
        },
        spacing: {
          default: 40,
          diagonal: 30,
          hexRadius: 40,
          filled: 50
        },
        scroll: {
          speedX: 20,
          speedY: 20,
          speedDiagonal: 15,
          speedFilled: 25
        },
        intervals: {
          majorRow: 3,
          majorCol: 3
        }
      },
      starfield: {
        star: {
          count: 150,
          minRadius: 0.5,
          maxRadius: 2,
          minOpacity: 0.3,
          maxOpacity: 1.0,
          color: 'var(--lcars-text-light, var(--lcards-moonlight))'
        },
        scroll: {
          speedX: 30,
          speedY: 0
        },
        parallax: {
          layers: 3,
          depthFactor: 0.5
        }
      },
      nebula: {
        cloud: {
          count: 4,
          minRadius: 0.15,
          maxRadius: 0.4,
          minOpacity: 0.3,
          maxOpacity: 0.8,
          colors: [
            'var(--lcards-blue-medium)',
            'var(--lcards-orange)',
            'var(--lcards-blue-light)'
          ]
        },
        turbulence: {
          intensity: 0.5,
          noiseScale: 0.003
        },
        scroll: {
          speedX: 5,
          speedY: 5
        }
      }
    }
  }
};
