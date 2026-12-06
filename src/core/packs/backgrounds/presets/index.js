/**
 * Background Animation Preset Registry
 *
 * Presets define collections of effects that work together to create
 * background animations. Each preset provides a factory function that
 * creates and configures effect instances.
 *
 * Supports anime.js parameter animation for dynamic effects.
 *
 * @module core/packs/backgrounds/presets
 */
import { GridEffect } from '../effects/GridEffect.js';
import { StarfieldEffect } from '../effects/StarfieldEffect.js';
import { NebulaEffect } from '../effects/NebulaEffect.js';
import { ContourFieldEffect, contourSeedOffset } from '../effects/ContourFieldEffect.js';
import { CascadeEffect } from '../effects/CascadeEffect.js';
import { LevelTextureEffect }    from '../../textures/effects/LevelTextureEffect.js';
import { FluidTextureEffect }    from '../../textures/effects/FluidTextureEffect.js';
import { PlasmaTextureEffect }   from '../../textures/effects/PlasmaTextureEffect.js';
import { FlowTextureEffect }     from '../../textures/effects/FlowTextureEffect.js';
import { ShimmerTextureEffect }  from '../../textures/effects/ShimmerTextureEffect.js';
import { ScanlineTextureEffect } from '../../textures/effects/ScanlineTextureEffect.js';
import { ImageEffect }            from '../effects/ImageEffect.js';
import { SolidEffect }            from '../effects/SolidEffect.js';
import { WarpStarfieldEffect, MatrixScanGLEffect, HelixGLEffect, GridGLEffect, ContourFieldGLEffect, PlasmaGLEffect, FluidGLEffect, HoloSphereGLEffect, NebulaGLEffect } from '../webgl/ThreeSceneEffect.js';
import { HoloSphereEffect } from '../effects/HoloSphereEffect.js';
import { lcardsLog } from '../../../../utils/lcards-logging.js';

/** Guide entries for the view, camera and scan keys every grid preset takes */
const GRID_VIEW_GUIDE = [
  { key: 'view', default: 'flat', description: "'flat' or 'floor' (a perspective floor streaming toward you). Needs WebGL; without it the flat grid is drawn." },
  { key: 'camera_tilt', default: 90, description: 'How far the camera looks down, in degrees: 90 is straight down (flat), low values a floor toward the horizon. Default 90 flat, 10 floor.' },
  { key: 'camera_yaw', default: 0, description: 'Turn the camera around the grid, in degrees.' },
  { key: 'camera_roll', default: 0, description: 'Turn the camera round its line of sight, in degrees (positive: clockwise).' },
  { key: 'camera_distance', default: 1, description: 'Zoom: at 1 the line spacing is true px at the middle of the card; 2 is twice as far away.' },
  { key: 'fov', default: 60, description: 'Field of view in degrees: wider exaggerates the floor perspective.' },
  { key: 'scan_period', default: 0, description: 'Seconds per scan line sweep from the far side to the near side (0 = off). Default 0 flat, 7 floor.' },
  { key: 'scan_color', default: 'var(--lcards-moonlight)', description: 'Scan line color.' },
  { key: 'surface', default: 'plane', description: "'plane', 'cylinder', 'dome', 'sphere' or 'well' (a funnel): the grid on a curved surface (astrometrics wireframes). Needs WebGL; without it the flat grid is drawn." },
  { key: 'surface_size', default: 0.8, description: "Curved surface diameter, as a fraction of the card's shorter side." },
  { key: 'surface_length', default: 1, description: "Cylinder length or well depth, as a fraction of the card's size along its axis (0 = a cylinder runs off the card)." },
  { key: 'well_shape', default: 'trumpet', description: "'trumpet' (the gravity well), 'cone', 'bowl' or 'wormhole' (an hourglass): the well's profile from rim to throat." },
  { key: 'well_throat', default: 0.15, description: 'Throat diameter of a well_shape, as a fraction of its rim (1 = a cylinder).' },
  { key: 'well_profile', description: 'Any well shape: diameters (fractions of surface_size) from the rim down, evenly spaced; a smooth curve passes through them. Replaces well_shape.' },
  { key: 'surface_axis', default: 'vertical', description: "'vertical' or 'horizontal': a cylinder upright or lying across the card; a dome opening down or facing you." },
  { key: 'surface_side', default: 'outside', description: "'outside' or 'inside': look at the surface, or from its centre (a tunnel, a planetarium)." },
  { key: 'back_opacity', default: 0.25, description: 'Opacity of the far side of a curved surface seen from outside (0 hides it).' },
  { key: 'surface_rotate_x', default: 0, description: 'Turn a curved surface itself toward or away from you, in degrees (then _y round the vertical, _z leaning left or right).' },
  { key: 'well_profile_to', description: 'A second well profile; well_morph (0 to 1) blends toward it.' },
  { key: 'well_ripple', default: 0, description: 'Ripples running down the well (fraction of the radius); well_ripple_waves, well_ripple_speed.' }
];

/**
 * The WebGL grid (GridGLEffect) for a grid preset: the Canvas2D GridEffect
 * built from the same options is its model; the view, camera and scan keys
 * are the WebGL effect's own.
 * @param {any} config - the entry's config
 * @param {object} gridConfig - the GridEffect options the preset built
 */
function gridWebGL(config, gridConfig) {
  const floor = config.view === 'floor';
  return [new GridGLEffect({
    model: new GridEffect(gridConfig),
    params: {
      view: floor ? 'floor' : 'flat',
      camera_tilt: config.camera_tilt,
      camera_yaw: config.camera_yaw ?? 0,
      camera_roll: config.camera_roll ?? 0,
      camera_distance: config.camera_distance,
      fov: config.fov ?? 60,
      scan_period: config.scan_period ?? (floor ? 7 : 0),
      surface: config.surface ?? 'plane',
      surface_size: config.surface_size,
      surface_length: config.surface_length,
      surface_axis: config.surface_axis ?? 'vertical',
      surface_side: config.surface_side ?? 'outside',
      back_opacity: config.back_opacity,
      well_throat: config.well_throat,
      well_shape: config.well_shape,
      well_profile: config.well_profile,
      well_profile_to: config.well_profile_to,
      well_morph: config.well_morph,
      well_ripple: config.well_ripple,
      well_ripple_waves: config.well_ripple_waves,
      well_ripple_speed: config.well_ripple_speed,
      surface_rotate_x: config.surface_rotate_x,
      surface_rotate_y: config.surface_rotate_y,
      surface_rotate_z: config.surface_rotate_z
    },
    colors: { scan: [config.scan_color ?? 'var(--lcards-moonlight, #dfe1e8)'] },
    opacity: /** @type {any} */ (gridConfig).opacity
  })];
}

/**
 * Default scroll unless the config sets it: the floor view streams toward the
 * viewer; `pattern: polar` holds still; a curved surface spins round its axis (the coordinate that runs
 * round it: y on a horizontal cylinder, x otherwise) and does not slide.
 * @param {any} config
 * @param {'scroll_speed_x' | 'scroll_speed_y'} key
 * @param {number} fallback - the flat default
 */
const floorScroll = (config, key, fallback) => {
  if (config[key] !== undefined) return config[key];
  // A polar chart holds still unless told to turn or pulse
  if (config.pattern === 'polar') return 0;
  if (config.surface && config.surface !== 'plane') {
    const around = config.surface === 'cylinder' && config.surface_axis === 'horizontal' ? 'scroll_speed_y' : 'scroll_speed_x';
    return key === around ? fallback : 0;
  }
  return config.view === 'floor' ? (key === 'scroll_speed_y' ? 40 : 0) : fallback;
};

/**
 * Built-in background animation presets
 */
export const BACKGROUND_PRESETS = {
  /**
   * Grid effect with major/minor line divisions
   * Unified preset combining basic and enhanced grid functionality
   */
  'grid': {
    name: 'Grid',
    description: 'Configurable grid with major/minor line divisions',
    guide: {
      summary: 'Orthogonal grid of scrolling lines, with optional emphasised "major" lines every N rows/columns. Supports both spacing-based sizing (line_spacing) and explicit cell counts (num_rows/num_cols), plus an optional cell fill color.',
      params: [
        { key: 'line_spacing', default: 40, description: 'Pixel spacing between minor lines.' },
        { key: 'line_width_minor', default: 1, description: 'Minor line thickness in px.' },
        { key: 'line_width_major', default: 2, description: 'Major (emphasised) line thickness in px.' },
        { key: 'color', default: 'rgba(255, 153, 102, 0.3)', description: 'Minor line color.' },
        { key: 'color_major', description: 'Major line color: falls back to color if unset.' },
        { key: 'major_row_interval', default: 0, description: 'Draw a major line every N rows (0 = disabled).' },
        { key: 'major_col_interval', default: 0, description: 'Draw a major line every N columns (0 = disabled).' },
        { key: 'scroll_speed_x', default: 20, description: 'Horizontal scroll speed in px/s.' },
        { key: 'scroll_speed_y', default: 20, description: 'Vertical scroll speed in px/s.' },
        { key: 'pattern', default: 'both', description: "Line pattern: 'both' | 'horizontal' | 'vertical' | 'diagonal' | 'hexagonal' | 'dots' | 'polar'. The diagonal/hexagonal presets below hardcode this; set it directly here if you want it combined with grid's other options (num_rows/num_cols, major/minor intervals)." },
        { key: 'dot_radius', default: 2, description: "Dot radius in px: only used when pattern is 'dots'." },
        { key: 'hex_radius', default: 40, description: "Hexagon size in px: only used when pattern is 'hexagonal'." },
        { key: 'spoke_count', default: 12, description: "Spokes round the centre when pattern is 'polar' (rings every line_spacing px); 0 = rings only." },
        { key: 'polar_x', default: 0.5, description: "Polar centre across the card (0 left, 1 right)." },
        { key: 'polar_y', default: 0.5, description: "Polar centre down the card (0 top, 1 bottom)." },
        { key: 'fill_color', default: 'transparent', description: 'Solid fill painted behind each cell.' },
        ...GRID_VIEW_GUIDE,
        { key: 'opacity', default: 1, description: 'Overall effect opacity.' }
      ],
      example: "background_animation:\n  - preset: grid\n    config:\n      line_spacing: 40\n      color: 'rgba(255,153,102,0.3)'\n      major_row_interval: 5\n      major_col_interval: 5"
    },

    /** @param {object} config @param {{getThemeToken?: Function}|null} [cardInstance] the card, for theme tokens */
    // WebGL when available (createWebGLEffects), this Canvas2D effect otherwise
    renderer: 'webgl',

    createEffects(config, cardInstance = null) {
      lcardsLog.debug('[Preset:grid] Creating grid effect');
      return [new GridEffect(this.options(config, cardInstance))];
    },

    /** @param {any} config @param {{getThemeToken?: Function}|null} [cardInstance] */
    createWebGLEffects(config, cardInstance = null) {
      return gridWebGL(config, this.options(config, cardInstance));
    },

    /**
     * GridEffect options with defaults and theme tokens, for both tiers.
     * @param {any} config
     * @param {{getThemeToken?: Function}|null} [cardInstance]
     */
    options(config, cardInstance = null) {
      // Helper function to resolve theme token or use fallback
      const resolveToken = (tokenPath, fallback) => {
        if (cardInstance && cardInstance.getThemeToken) {
          return cardInstance.getThemeToken(tokenPath, fallback);
        }
        return fallback;
      };

      const gridConfig = /** @type {any} */ ({
        // Sizing - supports both cell-based and spacing-based
        numRows: config.num_rows,
        numCols: config.num_cols,
        lineSpacing: config.line_spacing ?? resolveToken('components.backgroundAnimation.grid.spacing.default', 40),

        // Line styling - resolve from theme tokens
        lineWidthMinor: config.line_width_minor ?? config.line_width ?? resolveToken('components.backgroundAnimation.grid.line.width', 1),
        lineWidthMajor: config.line_width_major ?? resolveToken('components.backgroundAnimation.grid.line.widthMajor', 2),
        color: config.color ?? resolveToken('components.backgroundAnimation.grid.line.color', 'rgba(255, 153, 102, 0.3)'),
        colorMajor: config.color_major ?? config.color ?? resolveToken('components.backgroundAnimation.grid.line.colorMajor', null),

        // Major line intervals (0 = no major lines)
        majorRowInterval: config.major_row_interval ?? resolveToken('components.backgroundAnimation.grid.intervals.majorRow', 0),
        majorColInterval: config.major_col_interval ?? resolveToken('components.backgroundAnimation.grid.intervals.majorCol', 0),

        // Scrolling
        scrollSpeedX: floorScroll(config, 'scroll_speed_x', resolveToken('components.backgroundAnimation.grid.scroll.speedX', 20)),
        scrollSpeedY: floorScroll(config, 'scroll_speed_y', resolveToken('components.backgroundAnimation.grid.scroll.speedY', 20)),
        pattern: config.pattern ?? 'both',
        showBorderLines: config.show_border_lines ?? true,
        fillColor: config.fill_color ?? 'transparent',
        dotRadius: config.dot_radius,
        hexRadius: config.hex_radius ?? resolveToken('components.backgroundAnimation.grid.spacing.hexRadius', 40),
        spokeCount: config.spoke_count,
        polarX: config.polar_x,
        polarY: config.polar_y,

        opacity: config.opacity ?? 1
      });
      return gridConfig;
    }
  },

  /**
   * Diagonal hatched grid
   */
  'grid-diagonal': {
    name: 'Diagonal Grid',
    description: 'Diagonal hatched grid pattern',
    guide: {
      summary: 'A 45-degree hatched variant of the grid effect: same scrolling-line mechanism as Grid, fixed to a diagonal pattern.',
      params: [
        { key: 'line_spacing', default: 30, description: 'Pixel spacing between lines.' },
        { key: 'line_width', default: 1, description: 'Line thickness in px.' },
        { key: 'color', default: 'rgba(255, 153, 102, 0.25)', description: 'Line color.' },
        { key: 'scroll_speed_x', default: 15, description: 'Horizontal scroll speed in px/s.' },
        { key: 'scroll_speed_y', default: 15, description: 'Vertical scroll speed in px/s.' },
        { key: 'fill_color', default: 'transparent', description: 'Solid fill painted behind each cell.' },
        ...GRID_VIEW_GUIDE,
        { key: 'opacity', default: 1, description: 'Overall effect opacity.' }
      ],
      example: "background_animation:\n  - preset: grid-diagonal\n    config:\n      line_spacing: 30\n      color: 'rgba(255,153,102,0.25)'"
    },

    /** @param {object} config @param {{getThemeToken?: Function}|null} [cardInstance] the card, for theme tokens */
    // WebGL when available (createWebGLEffects), this Canvas2D effect otherwise
    renderer: 'webgl',

    createEffects(config, cardInstance = null) {
      lcardsLog.debug('[Preset:grid-diagonal] Creating diagonal grid effect');
      return [new GridEffect(this.options(config, cardInstance))];
    },

    /** @param {any} config @param {{getThemeToken?: Function}|null} [cardInstance] */
    createWebGLEffects(config, cardInstance = null) {
      return gridWebGL(config, this.options(config, cardInstance));
    },

    /**
     * GridEffect options with defaults and theme tokens, for both tiers.
     * @param {any} config
     * @param {{getThemeToken?: Function}|null} [cardInstance]
     */
    options(config, cardInstance = null) {
      // Helper function to resolve theme token or use fallback
      const resolveToken = (tokenPath, fallback) => {
        if (cardInstance && cardInstance.getThemeToken) {
          return cardInstance.getThemeToken(tokenPath, fallback);
        }
        return fallback;
      };

      const gridConfig = /** @type {any} */ ({
        lineSpacing: config.line_spacing ?? resolveToken('components.backgroundAnimation.grid.spacing.diagonal', 30),
        lineWidthMinor: config.line_width ?? resolveToken('components.backgroundAnimation.grid.line.width', 1),
        color: config.color ?? resolveToken('components.backgroundAnimation.grid.line.color', 'rgba(255, 153, 102, 0.25)'),
        scrollSpeedX: floorScroll(config, 'scroll_speed_x', resolveToken('components.backgroundAnimation.grid.scroll.speedDiagonal', 15)),
        scrollSpeedY: floorScroll(config, 'scroll_speed_y', resolveToken('components.backgroundAnimation.grid.scroll.speedDiagonal', 15)),
        pattern: 'diagonal',
        fillColor: config.fill_color ?? 'transparent',
        opacity: config.opacity ?? 1
      });
      return gridConfig;
    }
  },

  /**
   * Hexagonal grid pattern
   */
  'grid-hexagonal': {
    name: 'Hexagonal Grid',
    description: 'Honeycomb hexagonal grid with major/minor divisions',
    guide: {
      summary: 'A honeycomb hex-grid variant of the grid effect, with the same major/minor emphasis and scrolling mechanism, sized by hex radius instead of line spacing.',
      params: [
        { key: 'hex_radius', default: 40, description: 'Hexagon size in px.' },
        { key: 'line_width_minor', default: 1, description: 'Minor line thickness in px.' },
        { key: 'line_width_major', default: 2, description: 'Major line thickness in px.' },
        { key: 'color', default: 'rgba(255, 153, 102, 0.3)', description: 'Minor line color.' },
        { key: 'color_major', default: 'rgba(255, 153, 102, 0.6)', description: 'Major line color.' },
        { key: 'major_row_interval', default: 3, description: 'Draw a major line every N rows.' },
        { key: 'major_col_interval', default: 3, description: 'Draw a major line every N columns.' },
        { key: 'scroll_speed_x', default: 20, description: 'Horizontal scroll speed in px/s.' },
        { key: 'scroll_speed_y', default: 20, description: 'Vertical scroll speed in px/s.' },
        { key: 'fill_color', default: 'transparent', description: 'Solid fill painted behind each cell.' },
        ...GRID_VIEW_GUIDE,
        { key: 'opacity', default: 1, description: 'Overall effect opacity.' }
      ],
      example: "background_animation:\n  - preset: grid-hexagonal\n    config:\n      hex_radius: 40\n      color: 'rgba(255,153,102,0.3)'"
    },

    /** @param {object} config @param {{getThemeToken?: Function}|null} [cardInstance] the card, for theme tokens */
    // WebGL when available (createWebGLEffects), this Canvas2D effect otherwise
    renderer: 'webgl',

    createEffects(config, cardInstance = null) {
      lcardsLog.debug('[Preset:grid-hexagonal] Creating hexagonal grid effect');
      return [new GridEffect(this.options(config, cardInstance))];
    },

    /** @param {any} config @param {{getThemeToken?: Function}|null} [cardInstance] */
    createWebGLEffects(config, cardInstance = null) {
      return gridWebGL(config, this.options(config, cardInstance));
    },

    /**
     * GridEffect options with defaults and theme tokens, for both tiers.
     * @param {any} config
     * @param {{getThemeToken?: Function}|null} [cardInstance]
     */
    options(config, cardInstance = null) {
      // Helper function to resolve theme token or use fallback
      const resolveToken = (tokenPath, fallback) => {
        if (cardInstance && cardInstance.getThemeToken) {
          return cardInstance.getThemeToken(tokenPath, fallback);
        }
        return fallback;
      };

      const gridConfig = /** @type {any} */ ({
        hexRadius: config.hex_radius ?? resolveToken('components.backgroundAnimation.grid.spacing.hexRadius', 40),
        lineWidthMinor: config.line_width_minor ?? resolveToken('components.backgroundAnimation.grid.line.width', 1),
        lineWidthMajor: config.line_width_major ?? resolveToken('components.backgroundAnimation.grid.line.widthMajor', 2),
        color: config.color ?? resolveToken('components.backgroundAnimation.grid.line.color', 'rgba(255, 153, 102, 0.3)'),
        colorMajor: config.color_major ?? resolveToken('components.backgroundAnimation.grid.line.colorMajor', 'rgba(255, 153, 102, 0.6)'),
        majorRowInterval: config.major_row_interval ?? resolveToken('components.backgroundAnimation.grid.intervals.majorRow', 3),
        majorColInterval: config.major_col_interval ?? resolveToken('components.backgroundAnimation.grid.intervals.majorCol', 3),
        scrollSpeedX: floorScroll(config, 'scroll_speed_x', resolveToken('components.backgroundAnimation.grid.scroll.speedX', 20)),
        scrollSpeedY: floorScroll(config, 'scroll_speed_y', resolveToken('components.backgroundAnimation.grid.scroll.speedY', 20)),
        pattern: 'hexagonal',
        fillColor: config.fill_color ?? 'transparent',
        opacity: config.opacity ?? 1
      });
      return gridConfig;
    }
  },

  /**
   * Starfield effect with parallax scrolling
   */
  'starfield': {
    name: 'Starfield',
    description: 'Scrolling starfield with parallax depth layers',
    guide: {
      summary: 'Randomly-placed stars that scroll across the canvas, split into parallax layers so nearer "layers" drift faster than farther ones for a sense of depth.',
      params: [
        { key: 'seed', description: 'Random seed: same seed always generates the same star layout.' },
        { key: 'count', default: 150, description: 'Number of stars.' },
        { key: 'min_radius', default: 0.5, description: 'Smallest star radius in px.' },
        { key: 'max_radius', default: 2, description: 'Largest star radius in px.' },
        { key: 'min_opacity', default: 0.3, description: 'Dimmest star opacity.' },
        { key: 'max_opacity', default: 1.0, description: 'Brightest star opacity.' },
        { key: 'colors', default: ['#ffffff'], description: 'Star color(s); also accepts a single color.' },
        { key: 'scroll_speed_x', default: 30, description: 'Horizontal scroll speed in px/s.' },
        { key: 'scroll_speed_y', default: 0, description: 'Vertical scroll speed in px/s.' },
        { key: 'parallax_layers', default: 3, description: 'Number of depth layers: more layers = more depth.' },
        { key: 'depth_factor', default: 0.5, description: 'Speed variation between layers.' },
        { key: 'opacity', default: 1, description: 'Overall effect opacity.' }
      ],
      example: 'background_animation:\n  - preset: starfield\n    config:\n      count: 200\n      scroll_speed_x: 30'
    },

    /** @param {object} config @param {{getThemeToken?: Function}|null} [cardInstance] the card, for theme tokens */
    createEffects(config, cardInstance = null) {
      lcardsLog.debug('[Preset:starfield] Creating starfield effect');

      // Helper function to resolve theme token or use fallback
      const resolveToken = (tokenPath, fallback) => {
        if (cardInstance && cardInstance.getThemeToken) {
          return cardInstance.getThemeToken(tokenPath, fallback);
        }
        return fallback;
      };

      const starfieldConfig = {
        // Star generation
        seed: config.seed ?? Math.floor(Math.random() * 1e9), // Random seed by default
        count: config.count ?? resolveToken('components.backgroundAnimation.starfield.star.count', 150),
        minRadius: config.min_radius ?? resolveToken('components.backgroundAnimation.starfield.star.minRadius', 0.5),
        maxRadius: config.max_radius ?? resolveToken('components.backgroundAnimation.starfield.star.maxRadius', 2),
        minOpacity: config.min_opacity ?? resolveToken('components.backgroundAnimation.starfield.star.minOpacity', 0.3),
        maxOpacity: config.max_opacity ?? resolveToken('components.backgroundAnimation.starfield.star.maxOpacity', 1.0),

        // Support both 'colors' (array) and 'color' (single) - prefer colors if present
        colors: config.colors ?? (config.color ? [config.color] : [resolveToken('components.backgroundAnimation.starfield.star.color', '#ffffff')]),

        // Scrolling
        scrollSpeedX: config.scroll_speed_x ?? resolveToken('components.backgroundAnimation.starfield.scroll.speedX', 30),
        scrollSpeedY: config.scroll_speed_y ?? resolveToken('components.backgroundAnimation.starfield.scroll.speedY', 0),

        // Parallax
        parallaxLayers: config.parallax_layers ?? resolveToken('components.backgroundAnimation.starfield.parallax.layers', 3),
        depthFactor: config.depth_factor ?? resolveToken('components.backgroundAnimation.starfield.parallax.depthFactor', 0.5),

        opacity: config.opacity ?? 1
      };

      return [new StarfieldEffect(starfieldConfig)];
    }
  },

  /**
   * Nebula clouds with Perlin noise turbulence
   */
  'nebula': {
    name: 'Nebula',
    description: 'Layered nebula clouds with organic turbulence',
    guide: {
      summary: 'Soft, drifting cloud blobs built from Perlin-noise turbulence, layered and scrolled to give an organic nebula look.',
      params: [
        { key: 'seed', description: 'Random seed: same seed always generates the same cloud layout.' },
        { key: 'cloud_count', default: 4, description: 'Number of cloud blobs.' },
        { key: 'min_radius', default: 0.15, description: 'Smallest cloud radius, as a fraction of canvas size (0-1).' },
        { key: 'max_radius', default: 0.4, description: 'Largest cloud radius, as a fraction of canvas size (0-1).' },
        { key: 'min_opacity', default: 0.3, description: 'Dimmest cloud opacity.' },
        { key: 'max_opacity', default: 0.8, description: 'Brightest cloud opacity.' },
        { key: 'colors', default: ['#FF00FF'], description: 'Cloud color(s); also accepts a single color.' },
        { key: 'turbulence', default: 0.5, description: 'How ragged/organic the cloud edges are.' },
        { key: 'noise_scale', default: 0.003, description: 'Noise detail: lower = larger, smoother features.' },
        { key: 'scroll_speed_x', default: 5, description: 'Horizontal scroll speed in px/s.' },
        { key: 'scroll_speed_y', default: 5, description: 'Vertical scroll speed in px/s.' },
        { key: 'volumetric', default: false, description: 'On: the same clouds shaded with drifting noise on the GPU (wisps, a turbulent edge) instead of smooth gradients. Needs WebGL; without it the plain clouds are drawn.' },
        { key: 'opacity', default: 1, description: 'Overall effect opacity.' }
      ],
      example: "background_animation:\n  - preset: nebula\n    config:\n      colors: ['#8000ff', '#ff0080']\n      cloud_count: 5"
    },

    // volumetric: true draws on WebGL (createWebGLEffects); plain clouds stay Canvas2D
    renderer: 'webgl',

    /** @param {object} config @param {{getThemeToken?: Function}|null} [cardInstance] the card, for theme tokens */
    createEffects(config, cardInstance = null) {
      lcardsLog.debug('[Preset:nebula] Creating nebula effect');
      return [new NebulaEffect(this.options(config, cardInstance))];
    },

    /** @param {any} config @param {{getThemeToken?: Function}|null} [cardInstance] */
    createWebGLEffects(config, cardInstance = null) {
      if (config.volumetric !== true) return null;
      const o = this.options(config, cardInstance);
      return [new NebulaGLEffect({ model: new NebulaEffect(o), opacity: o.opacity })];
    },

    /**
     * Config with defaults and theme tokens, for both tiers.
     * @param {any} config
     * @param {{getThemeToken?: Function}|null} [cardInstance]
     */
    options(config, cardInstance = null) {
      // Helper function to resolve theme token or use fallback
      const resolveToken = (tokenPath, fallback) => {
        if (cardInstance && cardInstance.getThemeToken) {
          return cardInstance.getThemeToken(tokenPath, fallback);
        }
        return fallback;
      };

      const nebulaConfig = {
        // Cloud generation
        seed: config.seed ?? Math.floor(Math.random() * 1e9), // Random seed by default
        cloudCount: config.cloud_count ?? resolveToken('components.backgroundAnimation.nebula.cloud.count', 4),
        minRadius: config.min_radius ?? resolveToken('components.backgroundAnimation.nebula.cloud.minRadius', 0.15),
        maxRadius: config.max_radius ?? resolveToken('components.backgroundAnimation.nebula.cloud.maxRadius', 0.4),
        minOpacity: config.min_opacity ?? resolveToken('components.backgroundAnimation.nebula.cloud.minOpacity', 0.3),
        maxOpacity: config.max_opacity ?? resolveToken('components.backgroundAnimation.nebula.cloud.maxOpacity', 0.8),

        // Support both 'colors' (array) and 'color' (single)
        colors: config.colors ?? (config.color ? [config.color] : resolveToken('components.backgroundAnimation.nebula.cloud.colors', ['#FF00FF'])),

        // Turbulence
        turbulence: config.turbulence ?? resolveToken('components.backgroundAnimation.nebula.turbulence.intensity', 0.5),
        noiseScale: config.noise_scale ?? resolveToken('components.backgroundAnimation.nebula.turbulence.noiseScale', 0.003),
        scrollSpeedX: config.scroll_speed_x ?? resolveToken('components.backgroundAnimation.nebula.scroll.speedX', 5),
        scrollSpeedY: config.scroll_speed_y ?? resolveToken('components.backgroundAnimation.nebula.scroll.speedY', 5),

        opacity: config.opacity ?? 1
      };
      return nebulaConfig;
    }
  },

  /**
   * Topographic-style banded noise field (LCARS star-chart contour look)
   */
  'contour-field': {
    name: 'Contour Field',
    description: 'Topographic-style banded noise field (LCARS star-chart contour look)',
    guide: {
      summary: 'Paints a drifting noise field, then slices it into color bands, like a topographic map. Noise shapes the raw terrain (how big and rough the features are). Contour Bands controls how that terrain is sliced into rings: the full peaks-and-valleys range, always present underneath. Fill floods/drains a waterline over that terrain without changing it, for empty "space" between blobs. Colour sets what fills each ring.',
      params: [
        { key: 'seed', description: 'Random seed: same seed + settings always generates the same field.' },
        { key: 'noise_scale', default: 0.005, description: 'Smaller = a few large drifting blobs; larger = many small, busy ripples.' },
        { key: 'num_octaves', default: 2, description: 'Layers of fine detail: 1 = smooth blobs, 8 = rough, cloud-like fuzz.' },
        { key: 'num_bands', default: 5, description: 'Low = bold stepped contour rings; high = a smooth, near-continuous gradient.' },
        { key: 'cell_size', default: 1, description: 'Sample resolution: larger is blockier/cheaper, smaller is crisper/costlier.' },
        { key: 'fill_level', default: 0.45, description: '0 = no water, full terrain visible; raise it to flood the lowest rings.' },
        { key: 'fill_color', description: 'Color painted over flooded rings: leave empty for literal transparency.' },
        { key: 'blend_colors', default: true, description: 'On = colors fade smoothly between rings; off = hard-cutoff flat rings.' },
        { key: 'colors', description: 'One color, or several stops spread across the full contour range.' },
        { key: 'scroll_speed_x', default: -3, description: 'Horizontal scroll speed in px/s.' },
        { key: 'scroll_speed_y', default: 0.45, description: 'Vertical scroll speed in px/s.' },
        { key: 'opacity', default: 1, description: 'Overall effect opacity.' }
      ],
      example: "background_animation:\n  - preset: contour-field\n    config:\n      num_bands: 8\n      colors: ['#130b81']",
      tip: 'Lower Band Count + Cell Size for a blocky, retro-LCARS look; raise them for a smooth, photographic nebula look.'
    },

    // WebGL when available (createWebGLEffects), this Canvas2D effect otherwise
    renderer: 'webgl',

    /** @param {object} config @param {{getThemeToken?: Function}|null} [cardInstance] the card, for theme tokens */
    createEffects(config, cardInstance = null) {
      lcardsLog.debug('[Preset:contour-field] Creating contour field effect');
      return [new ContourFieldEffect(this.options(config, cardInstance))];
    },

    /** @param {object} config @param {{getThemeToken?: Function}|null} [cardInstance] */
    createWebGLEffects(config, cardInstance = null) {
      const o = this.options(config, cardInstance);
      const start = contourSeedOffset(o.seed);
      return [new ContourFieldGLEffect({
        params: {
          noise_scale: o.noiseScale,
          num_octaves: o.numOctaves,
          num_bands: o.numBands,
          cell_size: o.cellSize,
          fill_level: o.fillLevel,
          blend_colors: o.blendColors,
          scroll_speed_x: o.scrollSpeedX,
          scroll_speed_y: o.scrollSpeedY
        },
        colors: { stops: Array.isArray(o.colors) ? o.colors : [o.colors], fill: o.fillColor ? [o.fillColor] : [] },
        opacity: o.opacity,
        offsetX: start.x,
        offsetY: start.y
      })];
    },

    /**
     * Config with defaults and theme tokens, for both tiers.
     * @param {object} config
     * @param {{getThemeToken?: Function}|null} [cardInstance]
     */
    options(config, cardInstance = null) {
      const resolveToken = (tokenPath, fallback) => {
        if (cardInstance && cardInstance.getThemeToken) {
          return cardInstance.getThemeToken(tokenPath, fallback);
        }
        return fallback;
      };

      return {
        seed: config.seed ?? Math.floor(Math.random() * 1e9), // Random seed by default
        noiseScale: config.noise_scale ?? resolveToken('components.backgroundAnimation.contourField.noise.scale', 0.005),
        numOctaves: config.num_octaves ?? resolveToken('components.backgroundAnimation.contourField.noise.octaves', 2),
        numBands: config.num_bands ?? resolveToken('components.backgroundAnimation.contourField.bands.count', 5),
        cellSize: config.cell_size ?? resolveToken('components.backgroundAnimation.contourField.bands.cellSize', 1),
        fillLevel: config.fill_level ?? resolveToken('components.backgroundAnimation.contourField.bands.fillLevel', 0.45),
        fillColor: config.fill_color ?? resolveToken('components.backgroundAnimation.contourField.bands.fillColor', 'alpha(var(--lcars-midnight-blue, var(--lcards-blue-darkest)), 0.30)'),
        blendColors: config.blend_colors ?? resolveToken('components.backgroundAnimation.contourField.bands.blendColors', true),

        // Support both 'colors' (array) and 'color' (single)
        colors: config.colors ?? (config.color ? [config.color] : resolveToken('components.backgroundAnimation.contourField.colors', [
          'alpha(#130b81, 0.08)',
          'alpha(#130b81, 0.25)',
          'alpha(#130b81, 0.42)',
          'alpha(#130b81, 0.62)',
          'alpha(#130b81, 0.80)',
        ])),

        scrollSpeedX: config.scroll_speed_x ?? resolveToken('components.backgroundAnimation.contourField.scroll.speedX', -3),
        scrollSpeedY: config.scroll_speed_y ?? resolveToken('components.backgroundAnimation.contourField.scroll.speedY', 0.45),

        opacity: config.opacity ?? 1
      };
    }
  },

  /**
   * LCARS waterfall colour-cycling data grid (decorative)
   */
  'cascade': {
    name: 'Data Cascade',
    description: 'LCARS waterfall colour-cycling data grid (decorative)',
    guide: {
      summary: 'A grid of characters that color-cycle from a start color through to an end color, evoking a Matrix-style/LCARS data waterfall. Purely decorative: the characters themselves are randomized, not meaningful data.',
      params: [
        { key: 'format', default: 'hex', description: "Character set: 'digit' | 'float' | 'alpha' | 'hex' | 'mixed'." },
        { key: 'pattern', default: 'default', description: "Row timing pattern: 'default' (authentic LCARS rhythm) | 'niagara' (uniform waterfall) | 'fast' | 'custom' (use the timing param below)." },
        { key: 'timing', description: "Only used when pattern is 'custom': an array of { duration, delay } objects, one per row, applied round-robin if there are more rows than entries. duration is in milliseconds; delay is in SECONDS (converted ×1000 internally); easy to mix up since duration is not." },
        { key: 'speed_multiplier', default: 1.0, description: 'Overall cycling speed multiplier.' },
        { key: 'colors.start', default: 'var(--lcards-blue-light)', description: 'Color a cell starts at.' },
        { key: 'colors.text', default: 'var(--lcards-blue-darkest)', description: 'Color a cell settles at mid-cycle.' },
        { key: 'colors.end', default: 'var(--lcards-moonlight)', description: 'Color a cell ends at.' },
        { key: 'font_size', default: 10, description: 'Character font size in px.' },
        { key: 'gap', default: 4, description: 'Spacing between cells in px.' },
        { key: 'refresh_interval', default: 0, description: 'How often cells re-randomize, ms (0 = never).' },
        { key: 'opacity', default: 1, description: 'Overall effect opacity.' }
      ],
      example: "background_animation:\n  - preset: cascade\n    config:\n      format: hex\n      speed_multiplier: 1.5"
    },

    /** @param {object} config @param {{getThemeToken?: Function}|null} [cardInstance] the card, for theme tokens */
    createEffects(config = {}, cardInstance = null) {
      lcardsLog.debug('[Preset:cascade] Creating cascade effect');

      const resolveToken = (tokenPath, fallback) => {
        if (cardInstance?.getThemeToken) return cardInstance.getThemeToken(tokenPath, fallback);
        return fallback;
      };

      const cascadeConfig = {
        numRows:          config.num_rows        ?? null,
        numCols:          config.num_cols        ?? null,
        format:           config.format          ?? 'hex',
        pattern:          config.pattern         ?? 'default',
        timing:           config.timing,
        duration:         config.duration        ?? null,
        speedMultiplier:  config.speed_multiplier ?? 1.0,
        colors: {
          start: config.colors?.start ?? resolveToken('colors.grid.cascadeStart', 'var(--lcards-blue-light, #93e1ff)'),
          text:  config.colors?.text  ?? resolveToken('colors.grid.cascadeMid',   'var(--lcards-blue-darkest, #002241)'),
          end:   config.colors?.end   ?? resolveToken('colors.grid.cascadeEnd',   'var(--lcards-moonlight, #dfe1e8)')
        },
        fontSize:        config.font_size    ?? resolveToken('components.backgroundAnimation.cascade.font.size', 10),
        fontFamily:      config.font_family  ?? resolveToken('components.backgroundAnimation.cascade.font.family', "'Antonio', monospace"),
        gap:             config.gap          ?? 4,
        refreshInterval: config.refresh_interval ?? 0,
        opacity:         config.opacity      ?? 1
      };

      return [new CascadeEffect(cascadeConfig)];
    }
  },

  // Future presets will be added here:
  // 'geometric-array': { ... },
  // etc.

  'level': {
    name: 'Level',
    description: 'Animated fill-bar with gradient, dual wave, sloshing physics and bloom glow',
    guide: {
      summary: 'An animated tank/gauge-style fill bar: the fill level rises to fill_pct, with an optional gradient, a wavy top edge (up to two overlapping waves), sloshing physics, and an edge glow.',
      params: [
        { key: 'color_a', default: 'rgba(0,200,100,0.7)', description: 'Primary fill color (or gradient start).' },
        { key: 'color_b', description: 'Gradient end color: omit for a flat fill.' },
        { key: 'gradient_crossover', default: 80, description: 'Percent of fill height where the gradient crosses over.' },
        { key: 'fill_pct', default: 50, description: 'Fill level, 0-100.' },
        { key: 'direction', default: 'up', description: "Fill direction: 'up' | 'down' | 'left' | 'right'." },
        { key: 'edge_glow', default: true, description: 'Whether to draw a glow along the fill edge.' },
        { key: 'wave_height', default: 4, description: 'Primary wave amplitude in px.' },
        { key: 'wave_speed', default: 20, description: 'Primary wave speed.' },
        { key: 'wave_count', default: 4, description: 'Primary wave count across the width.' },
        { key: 'wave2_height', default: 0, description: 'Secondary wave amplitude in px (0 = disabled).' },
        { key: 'slosh_amount', default: 0, description: 'Sloshing displacement amount (0 = disabled).' },
        { key: 'slosh_period', default: 3, description: 'Sloshing cycle period in seconds.' },
        { key: 'opacity', default: 1, description: 'Overall effect opacity.' }
      ],
      example: "background_animation:\n  - preset: level\n    config:\n      fill_pct: 65\n      color_a: 'rgba(0,200,100,0.7)'"
    },

    /** @param {object} config @param {{getThemeToken?: Function}|null} [cardInstance] the card, for theme tokens */
    createEffects(config, cardInstance = null) {
      lcardsLog.debug('[Preset:level] Creating level effect');

      return [new LevelTextureEffect({
        color:              config.color              ?? 'rgba(0,200,100,0.7)',
        color_a:            config.color_a            ?? config.color ?? 'rgba(0,200,100,0.7)',
        color_b:            config.color_b            ?? null,
        gradient_crossover: config.gradient_crossover ?? 80,
        fill_pct:           config.fill_pct           ?? 50,
        direction:          config.direction          ?? 'up',
        edge_glow:          config.edge_glow          ?? true,
        edge_glow_color:    config.edge_glow_color    ?? 'rgba(255,255,255,0.7)',
        edge_glow_width:    config.edge_glow_width    ?? 6,
        wave_height:        config.wave_height        ?? 4,
        wave_speed:         config.wave_speed         ?? 20,
        wave_count:         config.wave_count         ?? 4,
        wave2_height:       config.wave2_height       ?? 0,
        wave2_count:        config.wave2_count        ?? 5,
        wave2_speed:        config.wave2_speed        ?? -15,
        slosh_amount:       config.slosh_amount       ?? 0,
        slosh_period:       config.slosh_period       ?? 3,
        opacity:            config.opacity            ?? 1,
      })];
    }
  },

  'fluid': {
    name: 'Fluid',
    description: 'Swirling noise field: organic, continuously morphing colour wash',
    guide: {
      summary: 'A single-color noise-driven wash that continuously swirls and morphs, like flowing liquid or smoke.',
      params: [
        { key: 'color', default: 'rgba(100,180,255,0.8)', description: 'Wash color.' },
        { key: 'base_frequency', default: 0.010, description: 'Noise detail: lower = larger features.' },
        { key: 'num_octaves', default: 4, description: 'Layers of noise detail.' },
        { key: 'scroll_speed_x', default: 7, description: 'Horizontal drift speed.' },
        { key: 'scroll_speed_y', default: 10, description: 'Vertical drift speed.' },
        { key: 'opacity', default: 1, description: 'Overall effect opacity.' }
      ],
      example: "background_animation:\n  - preset: fluid\n    config:\n      color: 'rgba(100,180,255,0.8)'"
    },
    // WebGL when available (createWebGLEffects), this Canvas2D effect otherwise
    renderer: 'webgl',
    createEffects(config) {
      return [new FluidTextureEffect(this.options(config))];
    },
    createWebGLEffects(config) {
      const { color, opacity, ...params } = this.options(config);
      return [new FluidGLEffect({ params, colors: { wash: [color] }, opacity })];
    },
    /** @param {object} config */
    options(config) {
      return {
        color:          config.color          ?? 'rgba(100,180,255,0.8)',
        base_frequency: config.base_frequency ?? 0.010,
        num_octaves:    config.num_octaves    ?? 4,
        scroll_speed_x: config.scroll_speed_x ?? 7,
        scroll_speed_y: config.scroll_speed_y ?? 10,
        opacity:        config.opacity        ?? 1,
      };
    }
  },

  'plasma': {
    name: 'Plasma',
    description: 'Two-colour plasma bands: vivid alternating colour field',
    guide: {
      summary: 'A classic two-color "plasma" noise field, alternating vividly between Color A and Color B as it drifts.',
      params: [
        { key: 'color_a', default: 'rgba(80,0,255,0.9)', description: 'First plasma color.' },
        { key: 'color_b', default: 'rgba(255,40,120,0.9)', description: 'Second plasma color.' },
        { key: 'base_frequency', default: 0.012, description: 'Noise detail: lower = larger features.' },
        { key: 'scroll_speed_x', default: 8, description: 'Horizontal drift speed.' },
        { key: 'scroll_speed_y', default: 5, description: 'Vertical drift speed.' },
        { key: 'opacity', default: 1, description: 'Overall effect opacity.' }
      ],
      example: "background_animation:\n  - preset: plasma\n    config:\n      color_a: 'rgba(80,0,255,0.9)'\n      color_b: 'rgba(255,40,120,0.9)'"
    },
    // WebGL when available (createWebGLEffects), this Canvas2D effect otherwise
    renderer: 'webgl',
    createEffects(config) {
      return [new PlasmaTextureEffect(this.options(config))];
    },
    createWebGLEffects(config) {
      const { color_a, color_b, opacity, ...params } = this.options(config);
      // num_octaves: PlasmaTextureEffect's default (the preset never set it)
      return [new PlasmaGLEffect({ params: { num_octaves: 3, ...params }, colors: { a: [color_a], b: [color_b] }, opacity })];
    },
    /** @param {object} config */
    options(config) {
      return {
        color_a:        config.color_a        ?? 'rgba(80,0,255,0.9)',
        color_b:        config.color_b        ?? 'rgba(255,40,120,0.9)',
        base_frequency: config.base_frequency ?? 0.012,
        scroll_speed_x: config.scroll_speed_x ?? 8,
        scroll_speed_y: config.scroll_speed_y ?? 5,
        opacity:        config.opacity        ?? 1,
      };
    }
  },

  'flow': {
    name: 'Flow',
    description: 'Directional streaming streaks',
    guide: {
      summary: 'Noise-driven streaks that stream in one direction, like flowing energy conduits or data streams.',
      params: [
        { key: 'color', default: 'rgba(0,200,255,0.7)', description: 'Streak color.' },
        { key: 'base_frequency', default: 0.012, description: 'Noise detail: lower = larger features.' },
        { key: 'wave_scale', default: 8, description: 'Streak waviness.' },
        { key: 'scroll_speed_x', default: 50, description: 'Horizontal stream speed.' },
        { key: 'scroll_speed_y', default: 0, description: 'Vertical stream speed.' },
        { key: 'opacity', default: 1, description: 'Overall effect opacity.' }
      ],
      example: "background_animation:\n  - preset: flow\n    config:\n      color: 'rgba(0,200,255,0.7)'\n      scroll_speed_x: 60"
    },
    createEffects(config) {
      return [new FlowTextureEffect({
        color:          config.color          ?? 'rgba(0,200,255,0.7)',
        base_frequency: config.base_frequency ?? 0.012,
        wave_scale:     config.wave_scale     ?? 8,
        scroll_speed_x: config.scroll_speed_x ?? 50,
        scroll_speed_y: config.scroll_speed_y ?? 0,
        opacity:        config.opacity        ?? 1,
      })];
    }
  },

  'shimmer': {
    name: 'Shimmer',
    description: 'Sweeping highlight band across the full background',
    guide: {
      summary: 'A single highlight band that periodically sweeps across the canvas at an angle, like light catching a metallic surface.',
      params: [
        { key: 'color', default: 'rgba(255,255,255,0.55)', description: 'Highlight color.' },
        { key: 'highlight_width', default: 0.35, description: 'Band width as a fraction of canvas size.' },
        { key: 'speed', default: 6, description: 'Sweep speed, px per second along the diagonal.' },
        { key: 'angle', default: 30, description: 'Sweep angle in degrees.' },
        { key: 'opacity', default: 1, description: 'Overall effect opacity.' }
      ],
      example: "background_animation:\n  - preset: shimmer\n    config:\n      color: 'rgba(255,255,255,0.55)'\n      speed: 6"
    },
    createEffects(config) {
      return [new ShimmerTextureEffect({
        color:           config.color           ?? 'rgba(255,255,255,0.55)',
        highlight_width: config.highlight_width ?? 0.35,
        speed:           config.speed           ?? 6,
        angle:           config.angle           ?? 30,
        opacity:         config.opacity         ?? 1,
      })];
    }
  },

  'scanlines': {
    name: 'Scanlines',
    description: 'CRT-style scanline overlay',
    guide: {
      summary: 'A static CRT-style scanline pattern: evenly spaced horizontal or vertical lines overlaid on the canvas.',
      params: [
        { key: 'color', default: 'rgba(0,0,0,0.25)', description: 'Scanline color.' },
        { key: 'line_spacing', default: 4, description: 'Pixel spacing between lines.' },
        { key: 'line_width', default: 1.5, description: 'Line thickness in px.' },
        { key: 'direction', default: 'horizontal', description: "'horizontal' | 'vertical'." },
        { key: 'opacity', default: 1, description: 'Overall effect opacity.' }
      ],
      example: "background_animation:\n  - preset: scanlines\n    config:\n      line_spacing: 4\n      direction: horizontal"
    },
    createEffects(config) {
      return [new ScanlineTextureEffect({
        color:          config.color          ?? 'rgba(0,0,0,0.25)',
        line_spacing:   config.line_spacing   ?? 4,
        line_width:     config.line_width     ?? 1.5,
        direction:      config.direction      ?? 'horizontal',
        scroll_speed_x: config.scroll_speed_x ?? 0,
        scroll_speed_y: config.scroll_speed_y ?? 0,
        opacity:        config.opacity        ?? 1,
      })];
    }
  },

  /**
   * Static (or entity-reactive) image rendered behind the full card area.
   * Supports /local/ paths, external HTTPS URLs, and builtin:key references.
   * source supports template syntax for entity-reactive images, e.g.
   *   '{entity.attributes.entity_picture}'
   */
  'image': {
    name: 'Background Image',
    description: 'User-supplied image rendered behind the entire card',
    guide: {
      summary: 'Renders a static or entity-reactive image behind the whole card. Accepts /local/ paths, builtin:key references, and external https:// URLs. Source also supports template syntax for entity-reactive images (e.g. an entity_picture).',
      params: [
        { key: 'source', description: '/local/ path, builtin:key, https:// URL, or a template string.' },
        { key: 'size', default: 'cover', description: "'cover' | 'contain' | 'stretch'." },
        { key: 'position', default: 'center', description: 'CSS background-position keyword.' },
        { key: 'repeat', default: false, description: 'Tile the image instead of scaling it.' },
        { key: 'opacity', default: 1, description: 'Overall effect opacity.' }
      ],
      example: "background_animation:\n  - preset: image\n    config:\n      source: '/local/images/bridge.jpg'\n      size: cover"
    },

    createEffects(config) {
      return [new ImageEffect({
        source:   config.source   ?? '',
        size:     config.size     ?? 'cover',
        position: config.position ?? 'center',
        repeat:   config.repeat   ?? false,
        opacity:  config.opacity  ?? 1,
      })];
    }
  },

  /**
   * Flat, single-colour fill rendered behind the card SVG.
   * Tints the layer behind base_svg without touching base_svg's own artwork.
   */
  'solid': {
    name: 'Solid Colour',
    description: 'Flat colour fill rendered behind the card SVG',
    guide: {
      summary: 'A single flat color, filling the whole background canvas. Renders behind base_svg: the tint shows through any transparent regions of the SVG artwork on top, without touching the artwork itself. The cheapest, simplest background_animation preset: a single fill per frame, no procedural noise.',
      params: [
        { key: 'color', default: 'rgba(0, 0, 0, 0.4)', description: 'Fill color: the alpha channel controls how much shows through base_svg.' },
        { key: 'opacity', default: 1, description: 'Overall effect opacity, multiplies with any alpha already in color.' }
      ],
      example: "background_animation:\n  - preset: solid\n    config:\n      color: 'rgba(180, 0, 0, 0.35)'"
    },

    createEffects(config = {}) {
      lcardsLog.debug('[Preset:solid] Creating solid fill effect');

      return [new SolidEffect({
        color:   config.color   ?? 'rgba(0, 0, 0, 0.4)',
        opacity: config.opacity ?? 1,
      })];
    }
  },

  /**
   * three.js tier (C2 spike): renders on the page's shared WebGL context and
   * falls back to the named Canvas2D preset without WebGL. `renderer` and
   * `fallback` are internal, not YAML keys.
   */
  'warp-starfield': {
    name: 'Warp Starfield',
    description: 'Stars flying at the viewer in 3D; streaks at speed (WebGL, falls back to starfield)',
    renderer: 'webgl',
    fallback: 'starfield',
    guide: {
      summary: 'A starfield with real depth, drawn with three.js: stars fly toward the viewer and stretch into streaks as speed rises above 1, so a speed animation reads as going to warp. Needs WebGL; without it the plain starfield preset is drawn with the same config.',
      params: [
        { key: 'seed', description: 'Random seed: same seed always generates the same star layout.' },
        { key: 'count', default: 600, description: 'Number of stars.' },
        { key: 'min_radius', default: 0.5, description: 'Smallest star size.' },
        { key: 'max_radius', default: 2, description: 'Largest star size.' },
        { key: 'colors', default: ['var(--lcards-moonlight)'], description: 'Star color(s); also accepts a single color. The default follows the alert palette.' },
        { key: 'streak', default: 1, description: 'How long the streaks grow per unit of speed above 1 (0 = always dots).' },
        { key: 'spectrum', default: false, description: "Streaks split into colour along their length: a Doppler shift of each star's own colour, violet toward the tail and red toward the head (fades in as the dots stretch)." },
        { key: 'spectrum_direction', default: 'doppler', description: "'doppler' (violet toward the tail) or 'reverse' (violet toward the head)." },
        { key: 'camera_tilt', default: 0, description: 'Look down (positive) or up from the direction of travel, in degrees (-40 to 40): the stars stream from a point higher or lower on the card.' },
        { key: 'camera_yaw', default: 0, description: 'Look right (positive) or left of the direction of travel, in degrees (-40 to 40), as when turning at warp.' },
        { key: 'camera_roll', default: 0, description: 'Bank the view round its line of sight, in degrees (positive: clockwise).' },
        { key: 'fov', default: 70, description: 'Field of view in degrees: wider makes a deeper tunnel of streaks.' },
        { key: 'opacity', default: 1, description: 'Overall effect opacity.' }
      ],
      example: 'background_animation:\n  - preset: warp-starfield\n    config:\n      count: 800\n      speed: 1'
    },

    /** @param {object} config */
    createEffects(config) {
      // Moonlight: near-white that follows the alert palette (a fixed #ffffff would not)
      const colors = config.colors ?? (config.color ? [config.color] : ['var(--lcards-moonlight, #ffffff)']);
      return [new WarpStarfieldEffect({
        params: {
          seed: config.seed ?? 1,
          count: config.count ?? 600,
          min_radius: config.min_radius ?? 0.5,
          max_radius: config.max_radius ?? 2,
          streak: config.streak ?? 1,
          spectrum: config.spectrum === true,
          spectrum_direction: config.spectrum_direction === 'reverse' ? 'reverse' : 'doppler',
          camera_tilt: config.camera_tilt ?? 0,
          camera_yaw: config.camera_yaw ?? 0,
          camera_roll: config.camera_roll ?? 0,
          fov: config.fov ?? 70
        },
        colors: { stars: Array.isArray(colors) ? colors : [colors] },
        opacity: config.opacity ?? 1
      })];
    }
  },

  // From the Kiosk Satellite voice skin's matrix scan, redrawn on WebGL
  'matrix-scan': {
    name: 'Matrix Scan',
    description: 'Glowing blocks clustered in a bracketed grid; the spread follows a value (WebGL)',
    renderer: 'webgl',
    guide: {
      summary: 'A scan readout: translucent blocks cluster about the centre of a bracketed grid and glow where they overlap. `value` (0 to 1) spreads the cluster; `busy` makes it breathe with a ring running out from the centre. Needs WebGL.',
      params: [
        { key: 'value', default: 0.4, description: 'How far the cluster spreads, 0 to 1 (bind it to an entity with map_range).' },
        { key: 'busy', default: false, description: 'Breathing spread and a ring from the centre (bind it to a state, e.g. processing).' },
        { key: 'color', default: 'var(--lcards-blue-light)', description: 'Block colour.' },
        { key: 'grid_color', default: 'var(--lcards-gray-dark)', description: 'Grid line colour.' },
        { key: 'bracket_color', default: 'var(--lcards-gray-medium-light)', description: 'Bracket colour.' },
        { key: 'ring_color', default: 'var(--lcards-moonlight)', description: 'Busy ring colour.' },
        { key: 'label_color', default: 'var(--lcards-gray-medium)', description: 'Axis number and code colour.' },
        { key: 'glow', default: 0.15, description: 'Strength of the soft glow around the cluster (0 = none).' },
        { key: 'cross', default: 0.18, description: 'Strength of the cross bars through the centre (0 = none).' },
        { key: 'grid_lines', default: 6, description: 'Major grid divisions each way.' },
        { key: 'minor_lines', default: 4, description: 'Minor divisions between major lines (1 = none).' },
        { key: 'labels', default: true, description: 'Numbers up the right edge and codes along the bottom.' },
        { key: 'cell_size', description: 'Block cell size in px (default: from the card size).' },
        { key: 'seed', description: 'Random seed: the same seed always gives the same block layout and codes.' },
        { key: 'opacity', default: 1, description: 'Overall effect opacity.' }
      ],
      example: 'background_animation:\n  - preset: matrix-scan\n    config:\n      value: 0.6'
    },
    /** @param {object} config */
    createEffects(config) {
      return [new MatrixScanGLEffect({
        params: {
          value: config.value ?? 0.4,
          busy: config.busy === true || Number(config.busy) > 0 ? 1 : 0,
          glow: config.glow ?? 0.15,
          cross: config.cross ?? 0.18,
          grid_lines: config.grid_lines ?? 6,
          minor_lines: config.minor_lines ?? 4,
          labels: config.labels !== false,
          cell_size: config.cell_size ?? 0,
          seed: config.seed ?? 7
        },
        colors: {
          blocks: [config.color ?? 'var(--lcards-blue-light, #9ac8ff)'],
          grid: [config.grid_color ?? 'var(--lcards-gray-dark, #3d3d55)'],
          brackets: [config.bracket_color ?? 'var(--lcards-gray-medium-light, #9ea5ba)'],
          ring: [config.ring_color ?? 'var(--lcards-moonlight, #dfe1e8)'],
          labels: [config.label_color ?? 'var(--lcards-gray-medium, #6d748c)']
        },
        opacity: config.opacity ?? 1
      })];
    }
  },

  // DNA helix displays in flat LCARS styles, on WebGL
  'helix': {
    name: 'Helix',
    description: 'DNA helix displays in five flat LCARS styles: ribbon, chain, lens, nodes, pairs (WebGL)',
    renderer: 'webgl',
    guide: {
      summary: 'A DNA display as LCARS screens draw it: flat strands, lenses filled with bars, stripes, numbers or base-pair letters. `style` picks the look; `value` (0 to 1) drives its measure (bar lengths, the highlighted oval or pair, the big number in `lens`); `busy` scrolls or turns it faster. Runs vertically in a tall card. Needs WebGL.',
      params: [
        { key: 'style', default: 'ribbon', description: "'ribbon' (strands with barred lenses and numbers), 'chain' (striped ovals with base pairs), 'lens' (one big lens with the value between brackets), 'nodes' (ball and stick), 'pairs' (base-pair blocks turning)." },
        { key: 'value', default: 0.5, description: 'The measure, 0 to 1 (bind it to an entity with map_range).' },
        { key: 'busy', default: false, description: 'Scroll or turn faster (bind it to a state, e.g. processing).' },
        { key: 'number', description: "The big number in 'lens' (default: value x 100)." },
        { key: 'scroll_speed', default: 0.25, description: 'Lenses (or turns, in pairs) per second; negative runs the other way.' },
        { key: 'amplitude', default: 0.36, description: 'Strand swing as a share of the card thickness.' },
        { key: 'wavelength', default: 1.6, description: 'Lens length, in card thicknesses.' },
        { key: 'thickness', default: 1, description: 'Stroke width multiplier.' },
        { key: 'orientation', default: 'auto', description: "'horizontal', 'vertical' or 'auto' (vertical in a card clearly taller than wide)." },
        { key: 'mirror', default: false, description: "A second, mirrored helix (ribbon and nodes): a comparison." },
        { key: 'scales', default: true, description: "Scales down both sides (ribbon)." },
        { key: 'labels', default: 'auto', description: "'letters', 'numbers' or 'none' across the ovals (chain); 'none' hides the lens numbers (ribbon)." },
        { key: 'alt_share', default: 0.3, description: "Share of ovals in the alternate colour (chain)." },
        { key: 'color', default: 'var(--lcards-blue-light)', description: 'Strands and outlines.' },
        { key: 'accent_colors', default: ['var(--lcards-orange-medium)', 'var(--lcards-orange-light)', 'var(--lcards-blue)', 'var(--lcards-moonlight)'], description: 'Bars, stripes, nodes and base letters (A, C, G, T in this order).' },
        { key: 'text_color', default: 'var(--lcards-moonlight)', description: 'Numbers and highlights.' },
        { key: 'alt_color', default: 'var(--lcards-orange-medium-dark)', description: 'Alternate ovals and scale blocks.' },
        { key: 'frame_color', default: 'var(--lcards-gray-medium-light)', description: 'Scales, rails and rungs.' },
        { key: 'mirror_color', default: 'var(--lcards-moonlight)', description: 'The mirrored helix.' },
        { key: 'seed', description: 'Random seed: the same seed always gives the same bars, numbers and letters.' },
        { key: 'opacity', default: 1, description: 'Overall effect opacity.' }
      ],
      example: "background_animation:\n  - preset: helix\n    config:\n      style: chain\n      value: 0.6"
    },
    /** @param {object} config */
    createEffects(config) {
      const list = (v, d) => (Array.isArray(v) ? (v.length ? v : d) : v ? [v] : d);
      return [new HelixGLEffect({
        params: {
          style: config.style ?? 'ribbon',
          value: config.value ?? 0.5,
          busy: config.busy === true || Number(config.busy) > 0 ? 1 : 0,
          number: config.number ?? null,
          scroll_speed: config.scroll_speed ?? 0.25,
          amplitude: config.amplitude ?? 0.36,
          wavelength: config.wavelength ?? 1.6,
          thickness: config.thickness ?? 1,
          mirror: config.mirror === true,
          scales: config.scales !== false,
          labels: config.labels ?? 'auto',
          orientation: config.orientation ?? 'auto',
          alt_share: config.alt_share ?? 0.3,
          seed: config.seed ?? 1
        },
        colors: {
          strands: [config.color ?? 'var(--lcards-blue-light, #9ac8ff)'],
          accents: list(config.accent_colors, ['var(--lcards-orange-medium, #ff9c50)', 'var(--lcards-orange-light, #ffc890)', 'var(--lcards-blue, #4a90e2)', 'var(--lcards-moonlight, #dfe1e8)']),
          text: [config.text_color ?? 'var(--lcards-moonlight, #dfe1e8)'],
          alt: [config.alt_color ?? 'var(--lcards-orange-medium-dark, #e0703a)'],
          frame: [config.frame_color ?? 'var(--lcards-gray-medium-light, #9ea5ba)'],
          mirror: [config.mirror_color ?? 'var(--lcards-moonlight, #dfe1e8)']
        },
        opacity: config.opacity ?? 1
      })];
    }
  },

  'holo-sphere': {
    name: 'Holo Sphere',
    description: 'Rotating latitude/longitude wireframe planet with a scan band (WebGL, Canvas2D without it)',
    // WebGL when available (createWebGLEffects), this Canvas2D effect otherwise
    renderer: 'webgl',
    guide: {
      summary: 'An LCARS planetary display: a wireframe sphere of latitude rings and meridians turning slowly on a tilted axis, with its far side dimmed and a scan band sweeping up it. Size and position place it anywhere on the card; rotate_speed, tilt, size and position can be animated or bound like any other key. Drawn with three.js where WebGL is available, on Canvas2D otherwise (same look).',
      params: [
        { key: 'color', default: 'var(--lcards-blue-light)', description: 'Wireframe color.' },
        { key: 'scan_color', default: 'var(--lcards-moonlight)', description: 'Scan band color.' },
        { key: 'rotate_speed', default: 1, description: 'Revolutions per minute; negative turns the other way.' },
        { key: 'tilt', default: 20, description: 'Axis tilt in degrees: positive leans the north pole toward the viewer.' },
        { key: 'latitude_lines', default: 7, description: 'Rings between the poles.' },
        { key: 'longitude_lines', default: 12, description: 'Meridians around the sphere.' },
        { key: 'size', default: 0.8, description: "Diameter as a fraction of the card's shorter side." },
        { key: 'position_x', default: 0.5, description: 'Centre across the card, 0 (left) to 1 (right).' },
        { key: 'position_y', default: 0.5, description: 'Centre down the card, 0 (top) to 1 (bottom).' },
        { key: 'back_opacity', default: 0.2, description: 'Brightness of the far side, 0 (hidden) to 1.' },
        { key: 'line_width', default: 1, description: 'Wireframe line width in px.' },
        { key: 'scan_period', default: 6, description: 'Seconds per scan sweep (0 = no band).' },
        { key: 'opacity', default: 1, description: 'Overall effect opacity.' }
      ],
      example: 'background_animation:\n  - preset: holo-sphere\n    config:\n      size: 0.9\n      tilt: 25'
    },

    createEffects(config) {
      return [new HoloSphereEffect(this.options(config))];
    },
    createWebGLEffects(config) {
      const { color, scan_color, opacity, ...params } = this.options(config);
      return [new HoloSphereGLEffect({ params, colors: { lines: [color], scan: [scan_color] }, opacity })];
    },
    /** @param {object} config */
    options(config) {
      return {
        color: config.color ?? 'var(--lcards-blue-light, #93e1ff)',
        scan_color: config.scan_color ?? 'var(--lcards-moonlight, #dfe1e8)',
        rotate_speed: config.rotate_speed ?? 1,
        tilt: config.tilt ?? 20,
        latitude_lines: config.latitude_lines ?? 7,
        longitude_lines: config.longitude_lines ?? 12,
        size: config.size ?? 0.8,
        position_x: config.position_x ?? 0.5,
        position_y: config.position_y ?? 0.5,
        back_opacity: config.back_opacity ?? 0.2,
        line_width: config.line_width ?? 1,
        scan_period: config.scan_period ?? 6,
        opacity: config.opacity ?? 1
      };
    }
  },
};
