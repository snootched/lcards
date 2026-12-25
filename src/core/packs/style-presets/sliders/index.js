/**
 * Slider Style Presets
 *
 * Complete slider presets for LCARdS cards.
 * Provides pills (segmented), gauge (ruler), and shaped (clip-path fill) visual styles.
 *
 * PRESET STRUCTURE
 * ──────────────────────────────────────────────────────────────────────────
 * Presets are written exactly like card config YAML — same schema, same
 * field locations.  CoreConfigManager strips the registry-only metadata
 * (extends, description, compatibleComponents) and deep-merges the rest
 * directly into the card config with no further transformation.
 *
 *   style.*        → config.style.*   (visual properties)
 *   text           → config.text      (text field definitions)
 *   component      → config.component (component selector)
 *
 * @module core/packs/style-presets/sliders
 */

export const SLIDER_PRESETS = {
  // =====================================
  // BASE SLIDER - Foundation
  // =====================================
  base: {
    style: {
      track: {
        orientation: 'horizontal',
        height:      'theme:components.slider.track.height',
        background:  'theme:components.slider.track.background',
        margin:      'theme:components.slider.track.margin',
      },

      border: {
        left: {
          enabled: false,
          size: 0,
          color: {
            default:     'theme:components.slider.border.color.default',
            active:      'theme:components.slider.border.color.active',
            inactive:    'theme:components.slider.border.color.inactive',
            unavailable: 'theme:components.slider.border.color.unavailable',
            hover:       'theme:components.slider.border.color.hover',
            pressed:     'theme:components.slider.border.color.pressed'
          }
        },
        top: {
          enabled: false,
          size: 0,
          color: {
            default:     'theme:components.slider.border.color.default',
            active:      'theme:components.slider.border.color.active',
            inactive:    'theme:components.slider.border.color.inactive',
            unavailable: 'theme:components.slider.border.color.unavailable',
            hover:       'theme:components.slider.border.color.hover',
            pressed:     'theme:components.slider.border.color.pressed'
          }
        },
        right: {
          enabled: false,
          size: 0,
          color: {
            default:     'theme:components.slider.border.color.default',
            active:      'theme:components.slider.border.color.active',
            inactive:    'theme:components.slider.border.color.inactive',
            unavailable: 'theme:components.slider.border.color.unavailable',
            hover:       'theme:components.slider.border.color.hover',
            pressed:     'theme:components.slider.border.color.pressed'
          }
        },
        bottom: {
          enabled: false,
          size: 0,
          color: {
            default:     'theme:components.slider.border.color.default',
            active:      'theme:components.slider.border.color.active',
            inactive:    'theme:components.slider.border.color.inactive',
            unavailable: 'theme:components.slider.border.color.unavailable',
            hover:       'theme:components.slider.border.color.hover',
            pressed:     'theme:components.slider.border.color.pressed'
          }
        }
      },

      gauge: {
        scale: {
          tick_marks: {
            major: {
              color: {
                default:     'theme:components.slider.gauge.tick.major.color.default',
                active:      'theme:components.slider.gauge.tick.major.color.active',
                inactive:    'theme:components.slider.gauge.tick.major.color.inactive',
                unavailable: 'theme:components.slider.gauge.tick.major.color.unavailable'
              }
            },
            minor: {
              color: {
                default:     'theme:components.slider.gauge.tick.minor.color.default',
                active:      'theme:components.slider.gauge.tick.minor.color.active',
                inactive:    'theme:components.slider.gauge.tick.minor.color.inactive',
                unavailable: 'theme:components.slider.gauge.tick.minor.color.unavailable'
              }
            }
          },
          labels: {
            color: {
              default:     'theme:components.slider.gauge.label.color.default',
              active:      'theme:components.slider.gauge.label.color.active',
              inactive:    'theme:components.slider.gauge.label.color.inactive',
              unavailable: 'theme:components.slider.gauge.label.color.unavailable'
            }
          }
        }
      }
    },  // end style

    text: {
      default: {
        font_family: 'theme:typography.fontFamily.primary',
        font_size: 'theme:typography.fontSize.base',
        text_transform: 'uppercase',
        color: {
          default: 'theme:components.button.text.color.active',
          active: 'theme:components.button.text.color.active',
          inactive: 'theme:components.button.text.color.inactive',
          unavailable: 'theme:components.button.text.color.unavailable'
        }
      },
      name: {
        content: "[[[return entity ? entity.attributes.friendly_name : null]]]",
        show: false
      },
      // The value as Home Assistant formats it for the user's locale (18,8 not 18.8), without its unit
      state: {
        content: "[[[if (!entity) return null; if (entity.entity_id.split('.')[0] === 'light' && entity.attributes.brightness != null) return Math.round(entity.attributes.brightness / 2.55) + '%'; const parts = hass && hass.formatEntityStateToParts ? hass.formatEntityStateToParts(entity) : null; const value = parts && parts.find((p) => p.type === 'value'); return value ? value.value : entity.state;]]]",
        show: false
      }
    }
  },

  // =====================================
  // PILLS PRESET - Segmented slider
  // =====================================
  'pills-basic': {
    extends: 'slider.base',
    description: 'Segmented pill slider',
    compatibleComponents: ['default'],

    style: {
      track: {
        type:   'pills',
        margin: { top: 5, left: 5, right: 0, bottom: 0 },
        segments: {
          enabled: true,
          gap:  'theme:components.slider.pills.gap',
          size: { width: 'theme:components.slider.pills.segment.width' },
          shape:    { radius: 'theme:components.slider.pills.radius' },
          gradient: {
            start: 'theme:components.slider.pills.gradient.start',
            end:   'theme:components.slider.pills.gradient.end'
          },
          appearance: {
            unfilled: { opacity: 0.2 },
            filled:   { opacity: 1.0 }
          }
        }
      }
    }
  },

  // =====================================
  // PILLS PRESET - Pills with left border
  // =====================================
  'pills-left-border': {
    extends: 'slider.pills-basic',
    description: 'Left border with pills slider.',
    compatibleComponents: ['default'],

    style: {
      border: {
        top:  { enabled: true, size: 10 },
        left: { enabled: true, size: 120 }
      }
    }
  },

  // =====================================
  // GAUGE PRESET - Ruler style
  // =====================================
  'gauge-basic': {
    extends: 'slider.base',
    description: 'Ruler-style gauge for displays and controls',
    compatibleComponents: ['default'],

    style: {
      track: {
        type:   'gauge',
        margin: 0
      },
      gauge: {
        progress_bar: {
          color: {
            default:     'theme:components.slider.gauge.progress_bar.color.default',
            active:      'theme:components.slider.gauge.progress_bar.color.active',
            inactive:    'theme:components.slider.gauge.progress_bar.color.inactive',
            unavailable: 'theme:components.slider.gauge.progress_bar.color.unavailable'
          }
        }
      }
    }
  },

  // =====================================
  // TIMELINE PRESET - A ruler in hours from now
  // =====================================
  // For a slider whose value is an offset in hours (control.key with min below 0 and max
  // above it): a tick every six hours, a taller one each day labelled with its weekday and
  // day, and NOW at zero. Pair it with control.detent: 0 so a release near NOW lands on it.
  'timeline': {
    extends: 'slider.gauge-basic',
    description: 'A timeline in hours from now: a tick a day with its date, NOW at zero',
    compatibleComponents: ['default'],

    style: {
      gauge: {
        // a thin strip along the top edge from the start to the time shown, and a line at that time
        progress_bar: { height: 6, align: 'start' },
        indicator: { enabled: true, type: 'line' },
        scale: {
          tick_marks: {
            major: { enabled: true, interval: 24 },
            minor: { enabled: true, interval: 6 }
          },
          labels: { enabled: true, format: 'hours_from_now', show_unit: false, font_size: 12 }
        }
      }
    }
  },

  // =====================================
  // GAUGE PRESET - Ruler style with left border
  // =====================================
  'gauge-left-border': {
    extends: 'slider.gauge-basic',
    description: 'Left border with gauge slider.',
    compatibleComponents: ['default'],

    style: {
      border: {
        top:  { enabled: true, size: 10 },
        left: { enabled: true, size: 120 }
      },
      gauge: {
        // Horizontal gauge: offset.y = minorHeight(10) + top-border(10) = 20
        // so the marker tip aligns with the outer edge of the minor ticks.
        marker_indicator: {
          align:  'start',
          offset: { y: 20 }
        }
      }
    }
  },

  // =====================================
  // PILLS PRESET - Pills with rounded corners (LCARS end-cap style)
  // =====================================
  'pills-left-border-rounded': {
    extends: 'slider.pills-left-border',
    description: 'Pills slider with left border and rounded free-end corners. The left (bordered) end stays flat; only the right end is rounded, classic LCARS end-cap look. Override style.border.radius for a different radius or per-corner control.',
    compatibleComponents: ['default'],

    style: {
      border: {
        radius: { top_left: 0, bottom_left: 0, top_right: 12, bottom_right: 12 }
      }
    }
  },

  // =====================================
  // GAUGE PRESET - Gauge with rounded corners (LCARS end-cap style)
  // =====================================
  'gauge-left-border-rounded': {
    extends: 'slider.gauge-left-border',
    description: 'Gauge slider with left border and rounded free-end corners. The left (bordered) end stays flat; only the right end is rounded. Override style.border.radius for a different radius or per-corner control.',
    compatibleComponents: ['default'],

    style: {
      border: {
        radius: { top_left: 0, bottom_left: 0, top_right: 12, bottom_right: 12 }
      }
    }
  },

  // =====================================
  // SHAPED PRESETS — Generic clip-path fill
  // =====================================
  //
  // Both presets default to shape type 'lozenge' but the user can override
  // style.shaped.type to any supported shape (rect, rounded, diamond, etc.).
  // component and text stay at the preset root — same as they'd appear in card YAML.

  /**
   * shaped-vertical: Vertical shaped slider.  Fill rises from the bottom.
   * Text: state value at top-center, entity name at bottom-center.
   */
  'shaped-vertical': {
    extends: 'slider.base',
    description: 'Vertical shaped slider with exterior text labels. Change style.shaped.type for different shapes (lozenge, rounded, diamond…).',
    compatibleComponents: ['shaped'],

    component: 'shaped',

    style: {
      track: {
        type:        'shaped',
        orientation: 'vertical',
        invert_fill: false,
        margin:      0
      },
      shaped: {
        type: 'lozenge',
        text_bands: {
          top:    { size: 36 },
          bottom: { size: 36 },
          left:   { size: 0 },
          right:  { size: 0 }
        },
        fill: { color: 'theme:components.slider.shaped.fill.color' },
        track: { background: 'theme:alpha(colors.card.buttonOff, 0.2)' }
      }
    },

    text: {
      name:  {
        zone: 'bottom',
        position: 'center',
        show: true,
        font_size: 'theme:typography.fontSize.2xl',
        padding: 0,
        color: {
          default: 'theme:colors.text.onDark',
          active: 'theme:lighten(colors.text.onDark, 0.2)',
          inactive: 'theme:darken(colors.text.onDark, 0.2)',
          unavailable: 'theme:darken(colors.text.onDark, 0.3)',
        }
      },
      state: {
        zone: 'top',
        position: 'center',
        show: true,
        font_size: 'theme:typography.fontSize.2xl',
        padding: 0,
        color: {
          default: 'theme:colors.text.onDark',
          active: 'theme:lighten(colors.text.onDark, 0.2)',
          inactive: 'theme:darken(colors.text.onDark, 0.2)',
          unavailable: 'theme:darken(colors.text.onDark, 0.3)',
        }
      }
    }
  },

  /**
   * shaped-horizontal: Horizontal shaped slider.  Fill grows from the left.
   * Text: entity name at center-left, state value at center-right.
   */
  'shaped-horizontal': {
    extends: 'slider.base',
    description: 'Horizontal shaped slider with exterior text labels. Change style.shaped.type for different shapes (lozenge, rounded, diamond…).',
    compatibleComponents: ['shaped'],

    component: 'shaped',

    style: {
      track: {
        type:        'shaped',
        orientation: 'horizontal',
        invert_fill: false,
        margin:      0
      },
      shaped: {
        type: 'lozenge',
        text_bands: {
          top:    { size: 0 },
          bottom: { size: 0 },
          left:   { size: 60 },
          right:  { size: 60 }
        },
        fill: { color: 'theme:components.slider.shaped.fill.color' },
        track: { background: 'theme:alpha(colors.card.buttonOff, 0.2)' }
      }
    },

    text: {
      name:  {
        zone: 'left',
        position: 'center',
        show: true,
        font_size: 'theme:typography.fontSize.2xl',
        padding: 0,
        color: {
          default: 'theme:colors.text.onDark',
          active: 'theme:lighten(colors.text.onDark, 0.2)',
          inactive: 'theme:darken(colors.text.onDark, 0.2)',
          unavailable: 'theme:darken(colors.text.onDark, 0.3)',
        }
      },
      state: {
        zone: 'right',
        position: 'center',
        show: true,
        font_size: 'theme:typography.fontSize.2xl',
        padding: 0,
        color: {
          default: 'theme:colors.text.onDark',
          active: 'theme:lighten(colors.text.onDark, 0.2)',
          inactive: 'theme:darken(colors.text.onDark, 0.2)',
          unavailable: 'theme:darken(colors.text.onDark, 0.3)',
        }
      }
    }
  },

  // =====================================
  // RING PRESETS: circular gauge (component: ring)
  // =====================================
  //
  // Text sits in the ring's centre zones: label (top), value (middle),
  // sublabel (bottom). font_size_percent is a percentage of the text zone's
  // height, so the text scales with the ring. Put the name underneath with
  // text.name.zone: sublabel.

  /**
   * ring: 270 degree ring with the gap at the bottom, round caps, the name small
   * above a large value.
   */
  'ring': {
    extends: 'slider.base',
    description: 'Ring gauge: a 270 degree value arc around a large state value, the name above it. Drag around the ring to set the value.',
    compatibleComponents: ['ring'],

    component: 'ring',

    style: {
      ring: {
        start_angle: -135,
        end_angle: 135,
        thickness: '12%',
        cap: 'round'
      }
    },

    text: {
      name: {
        zone: 'label',
        position: 'bottom',
        show: true,
        font_size_percent: 60,
        padding: 0,
        color: {
          default: 'theme:colors.text.onDark',
          inactive: 'theme:darken(colors.text.onDark, 0.2)',
          unavailable: 'theme:darken(colors.text.onDark, 0.3)'
        }
      },
      state: {
        zone: 'value',
        position: 'center',
        show: true,
        font_size_percent: 85,
        padding: 0,
        color: {
          default: 'theme:colors.text.onDark',
          active: 'theme:lighten(colors.text.onDark, 0.2)',
          inactive: 'theme:darken(colors.text.onDark, 0.2)',
          unavailable: 'theme:darken(colors.text.onDark, 0.3)'
        }
      }
    }
  },

  /**
   * picard-ring: the M148 (Protostar.NX) look: a near-full thick ring with flat
   * ends, a small label over the number.
   */
  'picard-ring': {
    extends: 'slider.base',
    description: 'Picard-era ring: a near-full thick ring with flat ends, a small label over a large value (Protostar.NX zone gauges).',
    compatibleComponents: ['ring'],

    component: 'ring',

    style: {
      ring: {
        start_angle: -165,
        end_angle: 165,
        thickness: '20%',
        cap: 'flat',
        fill: { color: 'theme:components.slider.ring.fill.color' },
        track: { color: 'theme:alpha(colors.card.buttonOff, 0.5)' }
      }
    },

    text: {
      name: {
        zone: 'label',
        position: 'bottom',
        show: true,
        font_size_percent: 55,
        text_transform: 'uppercase',
        padding: 0,
        color: {
          default: 'theme:components.slider.ring.fill.color',
          unavailable: 'theme:darken(colors.text.onDark, 0.3)'
        }
      },
      state: {
        zone: 'value',
        position: 'center',
        show: true,
        font_size_percent: 90,
        padding: 0,
        color: {
          default: 'theme:colors.text.onDark',
          inactive: 'theme:darken(colors.text.onDark, 0.2)',
          unavailable: 'theme:darken(colors.text.onDark, 0.3)'
        }
      }
    }
  },

  // =====================================
  // PICARD PRESET - Picard-style vertical slider
  // =====================================

  'picard-gauge-vertical': {
    extends: 'slider.gauge-basic',
    description: 'Picard-style vertical slider',
    compatibleComponents: ['picard'],

    component: 'picard',

    style: {
      track: {
        orientation: 'vertical',
        invert_fill: false
      },
      gauge: {
        indicator: {
          enabled: true,
          size:    { height: 20, width: 52 },
          type:    'round',
          border:  { enabled: true }
        },
        // Default shape for value-marker indicators on the Picard component.
        // align: 'start' pins the marker to the left edge of the track zone (where ticks live).
        // offset.x = minorHeight + trimWidth (10 + 10 = 20px): shifts the triangle centre
        // rightward so the tip lands at the outer edge of the minor ticks. Scale-independent.
        marker_indicator: {
          type:     'triangle',
          size:     { width: 20, height: 20 },
          rotation: 180,
          align:    'start',
          border:   { enabled: true },
          offset:   { x: 20 }
        }
      }
    }
  },

  // =====================================
  // PICARD COLUMN GAUGE - the Picard-era upright gauge of the reference consoles:
  // a number cap at each end, a thin value bar on a dark track, short ticks,
  // plain scale numbers and a small oval thumb. Structure roles for the caps and
  // track, so a bank of them reads as structure, not as a block of accent.
  // =====================================

  'picard-gauge-column': {
    extends: 'slider.gauge-basic',
    description: 'Picard Titan column gauge: number caps at both ends, a bracket line, a thin value bar, a range strip, short ticks with their numbers beside them and a small oval thumb',
    compatibleComponents: ['picard'],

    component: 'picard',
    shape: 'column',

    style: {
      track: {
        orientation: 'vertical'
      },
      border: {
        top:    { color: 'theme:colors.card.topColor' },
        bottom: { color: 'theme:colors.card.topColor' }
      },
      gauge: {
        progress_bar: {
          radius:  0,
          background: { color: 'theme:colors.card.topColor', radius: 0 }
        },
        scale: {
          tick_marks: {
            major: { interval: 10, height: 10, width: 2, color: 'theme:colors.ui.secondary' },
            minor: { interval: 2, height: 5, width: 1, color: 'theme:colors.card.topColor' }
          },
          labels: { show_unit: false, font_size: 11, align: 'start', padding: 3, color: 'theme:colors.ui.secondary' }
        },
        indicator: {
          enabled: true,
          type:    'round',
          color:   'theme:colors.ui.secondary',
          size:    { width: 28, height: 11 }
        },
        // Value markers point left at the bar from the tick side
        marker_indicator: {
          type:     'triangle',
          size:     { width: 10, height: 10 },
          rotation: 180,
          align:    'start',
          border:   { enabled: false }
        }
      }
    },

    // The value in the top cap, the entity's name in the bottom one
    text: {
      state: {
        zone: 'top',
        position: 'center-right',
        show: true,
        font_size: 14,
        color: {
          default: 'theme:colors.ui.secondary',
          unavailable: 'theme:darken(colors.ui.secondary, 0.3)'
        }
      },
      name: {
        zone: 'bottom',
        position: 'center-right',
        show: true,
        font_size: 14,
        color: {
          default: 'theme:colors.ui.secondary',
          unavailable: 'theme:darken(colors.ui.secondary, 0.3)'
        }
      }
    }
  }
};
