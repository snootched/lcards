/**
 * @fileoverview AssetManager - Unified asset management singleton
 *
 * Manages all asset types (SVG, components, fonts, audio) with:
 * - Lazy loading for external assets
 * - Validation and sanitization
 * - Pack integration
 * - Runtime discovery
 *
 * @module core/assets/AssetManager
 */

import { BaseService } from '../BaseService.js';
import { installedFontKeys } from '../../utils/font-options.js';
import { sanitizeSvg } from '../../utils/lcards-svg-helpers.js';
import { lcardsLog } from '../../utils/lcards-logging.js';
import { bundleUrl } from '../../utils/bundle-url.js';

/** How long a resolved `media-source://…` URL is trusted before re-resolving. */
const MEDIA_SOURCE_CACHE_TTL_MS = 15 * 60 * 1000;
// Font stylesheets every page links (linkFontSheets()).
const ALL_FONTS_ID = 'lcards-fonts-all';
const USER_SHEET_ID = 'lcards-user-fonts';
/** The integration's user fonts stylesheet (custom_components/lcards/font_views.py). */
const USER_SHEET_URL = '/api/lcards/fonts.css';

/**
 * Asset type definitions with validation rules
 */
const ASSET_TYPES = {
  svg: {
    description: 'SVG templates and graphics',
    sanitize: true,
    cache: true,
    lazyLoad: true,
    maxSize: 2 * 1024 * 1024 // 2 MB
  },
  /**
   * Image assets — URL-only entries (no content is fetched by AssetManager).
   * The browser loads the image natively via ImageLoader (img element + crossOrigin).
   * AssetManager only manages the key → URL mapping so cards can reference images
   * as `builtin:<key>` just like MSD SVGs use `builtin:<key>`.
   */
  image: {
    description: 'Raster and SVG image files (URL registry, no content fetch)',
    sanitize: false,
    cache: false,  // no content to cache — ImageLoader handles its own cache
    lazyLoad: false,
    urlOnly: true  // marker: only url metadata is stored; get() returns null by design
  },
  /**
   * 3D models (glTF / GLB): URL-only like images. The astrometrics card
   * fetches the file itself (`builtin:<key>` in a `model` object's `src`).
   */
  model: {
    description: '3D model files, glTF / GLB (URL registry, no content fetch)',
    sanitize: false,
    cache: false,
    lazyLoad: false,
    urlOnly: true
  },
  font: {
    description: 'Custom font files',
    sanitize: false,
    cache: true,
    lazyLoad: true,
    maxSize: 500 * 1024 // 500 KB per font
  },
  audio: {
    description: 'Sound effects and audio clips',
    sanitize: false,
    cache: true,
    lazyLoad: true,
    maxSize: 1024 * 1024 // 1 MB per audio file
  }
};

/**
 * Individual asset registry for a specific type
 */
class AssetRegistry {
  constructor(type, config) {
    this.type = type;
    this.config = config;
    this.assets = new Map(); // key -> { content, metadata, url }
    this.loadingPromises = new Map(); // key -> Promise (for deduplication)
  }

  /**
   * Register an asset
   * @param {string} key - Asset key
   * @param {*} content - Asset content (null if lazy load)
   * @param {Object} metadata - Asset metadata
   */
  register(key, content, metadata = {}) {
    this.assets.set(key, {
      content,
      metadata: {
        registeredAt: Date.now(),
        size: content ? this._getSize(content) : null,
        ...metadata
      },
      url: metadata.url || null
    });
  }

  /**
   * Get asset content
   * @param {string} key - Asset key
   * @returns {*} Asset content or null
   */
  get(key) {
    return this.assets.get(key)?.content || null;
  }

  /**
   * Get asset metadata
   * @param {string} key - Asset key
   * @returns {Object|null} Asset metadata
   */
  getMetadata(key) {
    return this.assets.get(key)?.metadata || null;
  }

  /**
   * Check if asset exists
   * @param {string} key - Asset key
   * @returns {boolean} True if exists
   */
  has(key) {
    return this.assets.has(key);
  }

  /**
   * List all asset keys
   * @returns {Array<string>} Asset keys
   */
  list() {
    return Array.from(this.assets.keys()).sort();
  }

  /**
   * Get asset size in bytes
   * @private
   */
  _getSize(content) {
    if (!content) return 0;
    if (content instanceof ArrayBuffer) return content.byteLength;
    if (typeof content === 'string') return new Blob([content]).size;
    return 0;
  }
}

/**
 * AssetManager - Unified asset management singleton
 *
 * Manages all asset types (SVG, components, fonts, audio) with:
 * - Lazy loading for external assets
 * - Validation and sanitization
 * - Pack integration
 * - Runtime discovery
 *
 * @extends BaseService
 */
export class AssetManager extends BaseService {
  constructor() {
    super();
    this.registries = new Map();
    this.config = ASSET_TYPES;
    this._hass = null;
    /** @type {{at: number, promise: Promise<Set<string>>} | null} listInstalledUserFonts() cache */
    this._userFonts = null;
    // media_content_id -> { url, mimeType, resolvedAt }
    this._mediaSourceCache = new Map();
    // Resolved by fontsRegistered() once the built-in packs are in: a card can ask for
    // a font before then, while the core is still starting.
    /** @type {() => void} */
    this._markFontsRegistered = () => {};
    /** @type {Promise<void>} */
    this._fontsRegistered = new Promise((resolve) => { this._markFontsRegistered = resolve; });
    // The font manager (LCARdS Config > Fonts): in Home Assistant the user fonts
    // stylesheet declares every bring-your-own key and user font (linkFontSheets()).
    this._userSheet = false;
    /** @type {{record: any, files: Record<string, {size: number, mtime: number}>} | null} lcards/fonts/get */
    this._fontSettings = null;
    /** @type {Promise<void> | null} */
    this._fontSettingsLoading = null;

    lcardsLog.debug('[AssetManager] Initialized');
  }

  /**
   * Store the current HASS instance so resolveMediaSourceUrl() can issue
   * websocket calls. Called by LCARdSCore.ingestHass() via BaseService.
   * @param {Object} hass - Home Assistant instance
   */
  updateHass(hass) {
    this._hass = hass;
  }

  /**
   * Initialize asset manager
   * Called by LCARdSCore during singleton initialization
   */
  async initialize() {
    lcardsLog.debug('[AssetManager] Initializing registries for supported types');

    // Create registries for all asset types
    Object.entries(this.config).forEach(([type, config]) => {
      this.registries.set(type, new AssetRegistry(type, config));
    });

    lcardsLog.debug('[AssetManager] Ready - supported types:', Object.keys(this.config));
  }

  /**
   * Get or create registry for asset type
   * @param {string} type - Asset type
   * @returns {AssetRegistry} Registry instance
   */
  getRegistry(type) {
    if (!this.config[type]) {
      throw new Error(`[AssetManager] Unknown asset type: ${type}`);
    }

    if (!this.registries.has(type)) {
      this.registries.set(type, new AssetRegistry(type, this.config[type]));
    }

    return this.registries.get(type);
  }

  /**
   * Register an asset
   * @param {string} type - Asset type
   * @param {string} key - Asset key
   * @param {*} content - Asset content
   * @param {Object} metadata - Asset metadata
   */
  register(type, key, content, metadata = {}) {
    const typeConfig = this.config[type];
    if (!typeConfig) {
      throw new Error(`[AssetManager] Unknown asset type: ${type}`);
    }

    // Sanitize SVG content
    if (typeConfig.sanitize && type === 'svg' && content) {
      content = sanitizeSvg(content);
    }

    // Check size limits
    if (typeConfig.maxSize && content) {
      const size = this._getSize(content);
      if (size > typeConfig.maxSize) {
        throw new Error(`[AssetManager] Asset ${type}:${key} exceeds size limit (${size} > ${typeConfig.maxSize})`);
      }
    }

    const registry = this.getRegistry(type);
    registry.register(key, content, metadata);

    lcardsLog.debug(`[AssetManager] Registered ${type}: ${key}`, {
      hasContent: !!content,
      hasUrl: !!metadata.url,
      pack: metadata.pack
    });
  }

  /**
   * Get an asset (with lazy loading)
   * @param {string} type - Asset type
   * @param {string} key - Asset key
   * @returns {Promise<*>} Asset content
   */
  async get(type, key) {
    const registry = this.getRegistry(type);
    const asset = registry.assets.get(key);

    if (!asset) {
      lcardsLog.warn(`[AssetManager] Asset not found: ${type}:${key}`);
      return null;
    }

    // Return content if already loaded
    if (asset.content) {
      return asset.content;
    }

    // Lazy load if URL provided
    if (asset.url) {
      // Check if already loading (deduplicate)
      if (registry.loadingPromises.has(key)) {
        return registry.loadingPromises.get(key);
      }

      const promise = this._loadExternal(type, key, asset.url);
      registry.loadingPromises.set(key, promise);

      try {
        await promise;
        return registry.assets.get(key)?.content;
      } finally {
        registry.loadingPromises.delete(key);
      }
    }

    lcardsLog.warn(`[AssetManager] Asset ${type}:${key} has no content or URL`);
    return null;
  }

  /**
   * Load external asset from URL
   * @param {string} type - Asset type
   * @param {string} key - Asset key
   * @param {string} url - Asset URL
   * @private
   */
  async _loadExternal(type, key, url) {
    const typeConfig = this.config[type];

    lcardsLog.debug(`[AssetManager] Loading external ${type}: ${key} from ${url}`);

    try {
      // built-in /lcards/... URLs resolve against the bundle folder
      const response = await fetch(bundleUrl(url));
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      let content;
      if (type === 'audio' || type === 'font') {
        content = await response.arrayBuffer();
      } else {
        content = await response.text();
      }

      // Get existing metadata before re-registering
      const registry = this.getRegistry(type);
      const existingAsset = registry.assets.get(key);
      const existingMetadata = existingAsset?.metadata || {};

      // Re-register with content, preserving existing metadata
      this.register(type, key, content, {
        ...existingMetadata,  // Preserve all existing metadata
        source: existingMetadata.source || 'external',  // Don't overwrite source if it exists
        url,
        loadedAt: Date.now()
      });

      lcardsLog.debug(`[AssetManager] Loaded ${type}: ${key} (${this._getSize(content)} bytes)`);

      return content;
    } catch (error) {
      lcardsLog.error(`[AssetManager] Failed to load ${type}:${key} from ${url}:`, error);
      throw error;
    }
  }

  /**
   * Preload assets from pack definition
   * @param {Object} packDef - Pack definition
   * @returns {Promise<void>}
   */
  async preloadFromPack(packDef) {
    const packName = packDef.id || packDef.name || 'unknown';
    const promises = [];

    lcardsLog.debug(`[AssetManager] Preloading assets from pack: ${packName}`);

    // SVG assets
    if (packDef.svg_assets) {
      Object.entries(packDef.svg_assets).forEach(([key, def]) => {
        if (typeof def === 'string') {
          // Inline SVG content
          this.register('svg', key, def, {
            pack: packName,
            inline: true
          });
        } else if (def.url) {
          // External SVG (register placeholder, load on demand)
          this.register('svg', key, null, {
            pack: packName,
            url: def.url,
            ...def.metadata  // Flatten metadata into top-level
          });
        } else if (def.content) {
          // Explicit content field
          this.register('svg', key, def.content, {
            pack: packName,
            ...def.metadata  // Flatten metadata into top-level
          });
        }
      });
    }

    // Font assets
    if (packDef.font_assets) {
      Object.entries(packDef.font_assets).forEach(([key, def]) => {
        if (def.url) {
          this.register('font', key, null, {
            pack: packName,
            url: def.url,
            displayName: def.displayName,
            category: def.category,
            legacyName: def.legacyName,
            description: def.description,
            external: def.external,
            autoLoad: def.autoLoad,
            byof: def.byof,
            fallback: def.fallback,
            family: def.family,
            weight: def.weight,
            style: def.style
          });
        }
      });
    }

    // Image assets (URL-only registry — no content fetch)
    if (packDef.image_assets) {
      Object.entries(packDef.image_assets).forEach(([key, def]) => {
        if (def.url) {
          this.register('image', key, null, {
            pack: packName,
            url: def.url,
            description: def.description,
            label: def.label,
            category: def.category
          });
        }
      });
    }

    // Model assets (URL-only registry, like images)
    if (packDef.model_assets) {
      Object.entries(packDef.model_assets).forEach(([key, def]) => {
        if (def.url) {
          this.register('model', key, null, {
            pack: packName,
            url: def.url,
            description: def.description,
            label: def.label,
            parts: def.parts,
            // credit (author, source, license, license_url) for third-party models
            metadata: def.metadata,
            // how the Borg intro shows the model (borg-model-layer.js)
            presentation: def.presentation
          });
        }
      });
    }

    // Audio assets
    if (packDef.audio_assets) {
      Object.entries(packDef.audio_assets).forEach(([key, def]) => {
        if (def.url) {
          this.register('audio', key, null, {
            pack: packName,
            url: def.url,
            description: def.description
          });
        }
      });
    }

    await Promise.all(promises);

    const assetCounts = {
      svg:   packDef.svg_assets   ? Object.keys(packDef.svg_assets).length   : 0,
      font:  packDef.font_assets  ? Object.keys(packDef.font_assets).length  : 0,
      audio: packDef.audio_assets ? Object.keys(packDef.audio_assets).length : 0,
      image: packDef.image_assets ? Object.keys(packDef.image_assets).length : 0,
      model: packDef.model_assets ? Object.keys(packDef.model_assets).length : 0
    };

    lcardsLog.debug(`[AssetManager] Preloaded from pack ${packName}:`, assetCounts);
  }

  /**
   * List all assets of a specific type
   * @param {string} type - Asset type
   * @returns {Array<string>} Asset keys
   */
  listAssets(type) {
    const registry = this.getRegistry(type);
    return registry.list();
  }

  /**
   * List all asset types
   * @returns {Array<string>} Asset types
   */
  listTypes() {
    return Object.keys(this.config);
  }

  /**
   * Get asset metadata
   * @param {string} type - Asset type
   * @param {string} key - Asset key
   * @returns {Object|null} Asset metadata
   */
  getMetadata(type, key) {
    const registry = this.getRegistry(type);
    return registry.getMetadata(key);
  }

  /**
   * Clear all assets (testing only)
   */
  clear() {
    this.registries.forEach(registry => registry.assets.clear());
    lcardsLog.debug('[AssetManager] Cleared all assets');
  }

  /**
   * Resolve an image asset key to its URL (no I/O).
   *
   * This is the primary API for `builtin:key` resolution in ImageLoader.
   * Returns `null` if the key is not registered.
   *
   * @param {string} key - Asset key (without 'builtin:' prefix).
   * @returns {string|null} URL or null.
   */
  resolveImageUrl(key) {
    try {
      // Check the image registry first
      const imageAsset = this.getRegistry('image').assets.get(key);
      if (imageAsset?.url) return bundleUrl(imageAsset.url);
      // Fall back: SVG assets (ships, backgrounds, etc.) are also usable as <img> sources
      const svgAsset = this.getRegistry('svg').assets.get(key);
      return svgAsset?.url ? bundleUrl(svgAsset.url) : null;
    } catch (_) {
      return null;
    }
  }

  /**
   * Resolve a model asset key (`builtin:<key>` without the prefix) to its URL
   * (no I/O); null when not registered.
   * @param {string} key
   * @returns {string|null}
   */
  resolveModelUrl(key) {
    try {
      const url = this.getRegistry('model').assets.get(key)?.url;
      return url ? bundleUrl(url) : null;
    } catch (_) {
      return null;
    }
  }

  /**
   * Resolve a `media-source://…` content ID to a real, browser-loadable URL
   * via the HA `media_source/resolve_media` websocket command.
   *
   * Results are cached in memory for MEDIA_SOURCE_CACHE_TTL_MS — resolved
   * URLs may carry a signed, expiring token, so this is a short-lived cache
   * rather than a permanent one (unlike the `builtin:` image registry).
   *
   * @param {string} mediaContentId - A `media-source://…` content ID.
   * @returns {Promise<string|null>} Resolved URL, or null on failure.
   */
  async resolveMediaSourceUrl(mediaContentId) {
    if (!mediaContentId) return null;

    const cached = this._mediaSourceCache.get(mediaContentId);
    if (cached && (Date.now() - cached.resolvedAt) < MEDIA_SOURCE_CACHE_TTL_MS) {
      return cached.url;
    }

    // On a cold page load, a card can reach an early, hass-dependent call
    // like this (base_svg loads as part of the card's own _onConnected,
    // before the MSD pipeline even initializes) before LCARdSCore's own
    // HASS-distribution cascade (ingestHass → updateHass on every core
    // singleton, including this one) has run for the first time. Wait
    // briefly for it rather than failing outright — the connection is
    // virtually always available within a beat or two of that.
    if (!this._hass?.connection) {
      await this._waitForHassConnection();
    }

    if (!this._hass?.connection) {
      lcardsLog.warn('[AssetManager] resolveMediaSourceUrl() called with no HASS connection available');
      return null;
    }

    try {
      const result = await this._hass.connection.sendMessagePromise({
        type: 'media_source/resolve_media',
        media_content_id: mediaContentId,
      });
      this._mediaSourceCache.set(mediaContentId, {
        url: result.url,
        mimeType: result.mime_type,
        resolvedAt: Date.now(),
      });
      return result.url;
    } catch (error) {
      lcardsLog.error(`[AssetManager] Failed to resolve media source "${mediaContentId}":`, error);
      return null;
    }
  }

  /**
   * Bounded poll for `this._hass.connection` to become available. Covers
   * the brief window during a cold page load where a card's own lifecycle
   * can reach an async media-resolution call before LCARdSCore's HASS-
   * distribution cascade has run for the first time — stops as soon as the
   * connection appears, or after ~3s if it genuinely never does.
   * @private
   */
  async _waitForHassConnection(maxAttempts = 20, intervalMs = 150) {
    for (let i = 0; i < maxAttempts && !this._hass?.connection; i++) {
      await new Promise(resolve => setTimeout(resolve, intervalMs));
    }
  }

  /**
   * Load SVG content from an HA media library item (`media-source://…`).
   *
   * Unlike `builtin:`/`/local/` SVGs, the content ID isn't a directly
   * fetchable URL — it needs an async `media_source/resolve_media`
   * round-trip first (via `resolveMediaSourceUrl()`) before it can be
   * registered and fetched through the normal `get()` path. Registered
   * and cached under the content ID itself (not a derived filename — media
   * library content IDs don't reliably map to one), so repeat calls for
   * the same item are a plain cache hit and skip re-resolving.
   *
   * @param {string} mediaContentId - A `media-source://…` content ID.
   * @returns {Promise<string|null>} SVG content, or null on failure.
   */
  async loadSvgFromMediaSource(mediaContentId) {
    if (!mediaContentId) return null;

    const registry = this.getRegistry('svg');
    if (!registry.has(mediaContentId)) {
      const url = await this.resolveMediaSourceUrl(mediaContentId);
      if (!url) return null;
      this.register('svg', mediaContentId, null, { url, source: 'media' });
    }

    return this.get('svg', mediaContentId);
  }

  /**
   * List registered image asset keys.
   * @returns {Array<string>} Sorted asset keys.
   */
  listImages() {
    try {
      return this.getRegistry('image').list();
    } catch (_) {
      return [];
    }
  }

  /**
   * The SVG registry key for a `base_svg`-style source.
   *
   * - `builtin:<name>`: `<name>` (pack-registered keys)
   * - a path (`/local/...`, `/hacsfiles/...`) or `http(s)://` URL: the whole
   *   source, trimmed, so files with the same name in different folders, or
   *   named like a built-in, get their own entries
   * - `media-source://...`: the content ID itself (see loadSvgFromMediaSource)
   * - anything else: taken as an already registered key
   *
   * Sync readers (MSD render, anchor helpers, editor previews) use this to find
   * what loadSvg() registered.
   *
   * @param {string|null|undefined} source
   * @returns {string|null} Registry key, or null for an empty / 'none' source
   */
  svgKeyForSource(source) {
    if (typeof source !== 'string') return null;
    const s = source.trim();
    if (!s || s === 'none') return null;
    if (s.startsWith('builtin:')) return s.slice('builtin:'.length) || null;
    return s;
  }

  /**
   * True for a source (or key) loadSvg() fetches from a URL itself.
   * @private
   * @param {string} source
   * @returns {boolean}
   */
  _isSvgPathSource(source) {
    return source.startsWith('/') || /^https?:\/\//.test(source);
  }

  /**
   * Load SVG from source with auto-registration
   * Handles builtin, /local/, and external URLs automatically
   *
   * @param {string} source - SVG source ('builtin:name', '/local/path.svg', 'http://...')
   * @returns {Promise<string|null>} SVG content or null
   * @example
   * // Load builtin SVG
   * const svg = await assetManager.loadSvg('builtin:lcars_master_systems_display_002');
   *
   * // Load from /local/
   * const svg = await assetManager.loadSvg('/local/custom.svg');
   *
   * // Load from external URL
   * const svg = await assetManager.loadSvg('https://example.com/graphic.svg');
   */
  async loadSvg(source) {
    if (!source || source === 'none') {
      return null;
    }

    const key = this.svgKeyForSource(source);

    if (key && key === source.trim() && this._isSvgPathSource(key)) {
      // a path Home Assistant serves (/local/ is the www folder) or a full URL:
      // keyed by the whole source, so it never collides with another folder's
      // file of the same name or with a built-in pack key
      const url = key;

      // Auto-register if not already registered
      if (!this.getRegistry('svg').has(key)) {
        this.register('svg', key, null, {
          url,
          source: key.startsWith('/') ? 'user' : 'external'
        });
        lcardsLog.debug(`[AssetManager] Auto-registered SVG: ${key} from ${url}`);
      }
    }

    if (!key) {
      lcardsLog.warn('[AssetManager] Could not determine SVG key from source:', source);
      return null;
    }

    try {
      return await this.get('svg', key);
    } catch (error) {
      lcardsLog.error(`[AssetManager] Failed to load SVG '${key}':`, error);
      return null;
    }
  }

  /**
   * Get asset size in bytes
   * @private
   */
  _getSize(content) {
    if (!content) return 0;
    if (content instanceof ArrayBuffer) return content.byteLength;
    if (typeof content === 'string') return new Blob([content]).size;
    return 0;
  }

  /**
   * Called by the core once the built-in packs (and their fonts) are registered.
   */
  fontsRegistered() {
    this._markFontsRegistered();
  }

  /**
   * Load fonts: one font key, or a CSS font stack (`lcards_swiss_911, Antonio, sans-serif`).
   * The only font loader (window.lcards.loadFont points here). For each name:
   * - an `http(s)` URL is linked as a stylesheet, once;
   * - an `lcards_*` key (or a legacy `cb-lcars_*` name) links its font CSS, once,
   *   with `?v=<version>` so an update never reuses a cached CSS that names deleted files;
   * - another registered key (`Antonio`, a pack's own font) the same way;
   * - anything else (a theme's own family, `sans-serif`) is left alone.
   *
   * @param {string} input - Font key, CSS font stack or stylesheet URL
   * @returns {Promise<void>}
   */
  async loadFont(input) {
    if (typeof input !== 'string' || typeof document === 'undefined') return;
    const names = input.split(',').map((f) => f.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
    await Promise.all(names.map((name) => {
      if (/^https?:\/\//.test(name)) return this._linkFontStylesheet(name);
      if (name.startsWith('lcards_') || name.startsWith('cb-lcars_')) return this._loadFontKey(name);
      // A registered key without the prefix (Antonio, a pack's own font).
      if (this.getRegistry('font').assets.has(name)) return this._loadFontKey(name);
      return undefined;
    }));
  }

  /**
   * Link a remote font stylesheet once.
   * @param {string} href
   * @private
   */
  _linkFontStylesheet(href) {
    const existing = [...document.querySelectorAll('link[rel="stylesheet"]')].some((l) => l.getAttribute('href') === href);
    if (existing) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    this._addFontLink(link);
    lcardsLog.debug(`[AssetManager] Loaded font stylesheet: ${href}`);
  }

  /**
   * Link one font key's CSS (`lcards-font-<key>`, one link per key).
   * @param {string} fontKey - Font key (e.g., 'lcards_borg' or 'cb-lcars_borg')
   * @private
   */
  async _loadFontKey(fontKey) {
    try {
      let fontAsset = this.getRegistry('font').assets.get(this._migrateLegacyFontName(fontKey));
      if (!fontAsset) {
        // Asked before the packs are in (a card mounting while the core starts): wait
        // for them, but not forever (a page whose core never finishes starting).
        /** @type {ReturnType<typeof setTimeout> | undefined} */
        let timer;
        await Promise.race([this._fontsRegistered, new Promise((r) => { timer = setTimeout(r, 10000); })]);
        clearTimeout(timer);
        fontAsset = this.getRegistry('font').assets.get(this._migrateLegacyFontName(fontKey));
      }
      const key = this._migrateLegacyFontName(fontKey);
      if (!fontAsset) {
        // A user font (lcards_user_*) is declared by the user fonts stylesheet; the
        // registry knows it only once the fonts record is read.
        if (key.startsWith('lcards_user_') && this._userSheet) return;
        lcardsLog.warn(`[AssetManager] Font not found: ${key}`);
        return;
      }

      // In Home Assistant the user fonts stylesheet declares every bring-your-own key
      // and user font once; a second rule for the same family would compete with it.
      if (fontAsset.metadata?.user || (this._userSheet && fontAsset.metadata?.byof)) return;

      const linkId = `lcards-font-${key}`;
      if (document.getElementById(linkId)) return;

      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      // ?v=: /lcards/ is served with cache headers, so after an update the
      // browser could keep an old font CSS that names deleted files.
      const href = bundleUrl(fontAsset.url);
      link.href = fontAsset.external ? fontAsset.url
        : `${href}${href.includes('?') ? '&' : '?'}v=${encodeURIComponent(__LCARDS_VERSION__)}`;
      this._addFontLink(link);

      lcardsLog.debug(`[AssetManager] Loaded font: ${key} from ${fontAsset.url}`);
    } catch (error) {
      lcardsLog.error(`[AssetManager] Failed to load font ${fontKey}:`, error);
    }
  }

  /**
   * Load a font and download its face now, not when text first uses it.
   * loadFont() only links the stylesheet: the browser fetches a font file when
   * something on the page is drawn in it, which for the connection overlay can be
   * after Home Assistant became unreachable. A name that isn't in the registry
   * (a theme's own font) is still asked for through document.fonts.
   *
   * @param {string} fontKey - Font key or CSS family name
   * @returns {Promise<boolean>} true when the face is ready (false: try again later)
   */
  async preloadFont(fontKey) {
    if (!fontKey || typeof document === 'undefined') return false;
    const key = this._migrateLegacyFontName(fontKey);
    const asset = this.getRegistry('font').assets.get(key);
    if (asset) {
      await this._loadFontKey(key);
      const link = /** @type {HTMLLinkElement|null} */ (document.getElementById(`lcards-font-${key}`))
        ?? (this._userSheet && (asset.metadata?.byof || asset.metadata?.user) ? this._userSheetLink() : null);
      if (link && !link.sheet) {
        // A link that failed before never fires again: give up after a while.
        const loaded = await new Promise((resolve) => {
          const timer = setTimeout(() => resolve(false), 15000);
          const done = (/** @type {boolean} */ ok) => { clearTimeout(timer); resolve(ok); };
          link.addEventListener('load', () => done(true), { once: true });
          link.addEventListener('error', () => done(false), { once: true });
        });
        if (!loaded) {
          // Drop the failed link so the next loadFont() adds it again.
          link.remove();
          return false;
        }
      }
    }
    if (!document.fonts?.load) return true;
    const family = String(asset?.metadata?.family ?? key).replace(/["\\]/g, '');
    try {
      const faces = await document.fonts.load(`16px "${family}"`);
      return faces.length > 0;
    } catch (error) {
      lcardsLog.debug(`[AssetManager] Font face did not load: ${key}`, error);
      return false;
    }
  }

  /**
   * Migrate legacy CB-LCARS font names to new lcards_ prefix
   * @private
   * @param {string} fontKey - Font key (may be legacy name)
   * @returns {string} Migrated font key
   */
  _migrateLegacyFontName(fontKey) {
    const fontRegistry = this.getRegistry('font');

    // Find font by legacy name
    for (const [key, asset] of fontRegistry.assets.entries()) {
      if (asset.metadata.legacyName === fontKey) {
        lcardsLog.debug(`[AssetManager] Migrating font: ${fontKey} → ${key}`);
        return key;
      }
    }

    return fontKey;
  }

  /**
   * A font link goes before the user fonts stylesheet, so the user's rules (the later
   * ones) win when two declare the same family.
   * @param {HTMLLinkElement} link
   * @private
   */
  _addFontLink(link) {
    const user = document.getElementById(USER_SHEET_ID);
    if (user) document.head.insertBefore(link, user);
    else document.head.appendChild(link);
  }

  /** @returns {HTMLLinkElement | null} @private */
  _userSheetLink() {
    return /** @type {HTMLLinkElement | null} */ (document.getElementById(USER_SHEET_ID));
  }

  /**
   * Declare every font on the page at startup (any Home Assistant page, not only
   * dashboards), so an lcards_* family works in other cards, theme variables and UIX
   * styles too. The browser downloads a file only when text uses it.
   * - `lcards-fonts.css` (?v=): every font LCARdS ships.
   * - With the integration (it injected the bundle, `__LCARDS_BOOT__.log` is set): the
   *   user fonts stylesheet `/api/lcards/fonts.css`, last, so its rules win. It declares
   *   every bring-your-own key (the user's file, else Antonio) and the user's own fonts
   *   with their other names, so loadFont() adds no BYOF CSS of its own.
   * Called by the core once the font packs are registered.
   * @param {{userSheet?: boolean}} [opts]
   */
  linkFontSheets({ userSheet = false } = {}) {
    if (typeof document === 'undefined') return;
    if (!document.getElementById(ALL_FONTS_ID)) {
      const all = document.createElement('link');
      all.id = ALL_FONTS_ID;
      all.rel = 'stylesheet';
      const href = bundleUrl('/lcards/fonts/lcards-fonts.css');
      all.href = `${href}?v=${encodeURIComponent(__LCARDS_VERSION__)}`;
      this._addFontLink(all);
    }
    if (userSheet && !this._userSheetLink()) {
      const link = document.createElement('link');
      link.id = USER_SHEET_ID;
      link.rel = 'stylesheet';
      link.href = USER_SHEET_URL;
      document.head.appendChild(link);
      this._userSheet = true;
    }
  }

  /**
   * Read the fonts record (lcards/fonts/get) and register the user's own fonts
   * (lcards_user_*) so listFonts() and the pickers know them. Once per page; again
   * after a fonts_changed event (reloadUserFonts). Without the integration's font
   * manager it does nothing.
   * @param {any} hass
   * @returns {Promise<void>}
   */
  loadUserFontSettings(hass) {
    if (this._fontSettingsLoading) return this._fontSettingsLoading;
    if (typeof hass?.callWS !== 'function') return Promise.resolve();
    /** @type {Promise<void>} */
    const loading = hass.callWS({ type: 'lcards/fonts/get' })
      .then((/** @type {any} */ result) => this._applyFontSettings(result))
      .catch((/** @type {any} */ err) => {
        lcardsLog.debug('[AssetManager] Fonts record not read:', err?.message || err);
        this._fontSettingsLoading = null;
      });
    this._fontSettingsLoading = loading;
    return loading;
  }

  /**
   * The fonts changed (lcards_event fonts_changed): fetch the user fonts stylesheet
   * again and the record, then tell the pickers (`lcards-fonts-changed` on window).
   * Cards re-render on document.fonts loadingdone.
   * @param {any} hass
   * @param {number} [revision]
   */
  async reloadUserFonts(hass, revision) {
    const link = this._userSheetLink();
    if (link) link.href = `${USER_SHEET_URL}?r=${encodeURIComponent(String(revision ?? Date.now()))}`;
    this._fontSettingsLoading = null;
    this._userFonts = null;
    await this.loadUserFontSettings(hass);
  }

  /**
   * @param {any} result - lcards/fonts/get
   * @private
   */
  _applyFontSettings(result) {
    const record = result?.record?.version === 1 ? result.record : { version: 1, revision: 0, fonts: {} };
    this._fontSettings = { record, files: result?.files ?? {} };
    const registry = this.getRegistry('font');
    for (const [key, asset] of [...registry.assets.entries()]) {
      if (asset.metadata?.user && !record.fonts[key]) registry.assets.delete(key);
    }
    for (const [key, entry] of Object.entries(record.fonts ?? {})) {
      if (!key.startsWith('lcards_user_')) continue;
      registry.register(key, null, { user: true, displayName: entry.name || key, category: 'User', aliases: entry.aliases ?? [] });
    }
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('lcards-fonts-changed', { detail: { revision: record.revision } }));
    lcardsLog.debug('[AssetManager] Fonts record read', { revision: record.revision, fonts: Object.keys(record.fonts ?? {}).length });
  }

  /**
   * What the fonts record says about one key (for the pickers and listFonts()).
   * @param {string} key
   * @returns {{assigned: boolean, installed: boolean, missingFiles: number}}
   */
  fontStatus(key) {
    const settings = this._fontSettings;
    if (!settings) return { assigned: false, installed: false, missingFiles: 0 };
    const fonts = settings.record.fonts ?? {};
    let entry = fonts[key];
    // a bring-your-own key one of the user's fonts stands in for draws with that font's files
    const standIn = !entry?.faces?.length && Object.values(fonts).find((/** @type {any} */ e) => (e.stands_in_for ?? []).includes(key));
    if (standIn) entry = standIn;
    const faces = entry?.faces ?? [];
    const present = faces.filter((/** @type {any} */ f) => settings.files[f.file]).length;
    const ownFile = ['woff2', 'otf', 'ttf'].some((ext) => settings.files[`${key}.${ext}`]);
    return { assigned: faces.length > 0, installed: present > 0 || (!faces.length && ownFile), missingFiles: faces.length - present };
  }

  /**
   * Get all available fonts
   * @returns {Array<Object>} Font metadata array
   */
  listFonts() {
    const fontRegistry = this.getRegistry('font');
    const fonts = [];

    for (const [key, asset] of fontRegistry.assets.entries()) {
      fonts.push({
        key,
        displayName: asset.metadata.displayName,
        category: asset.metadata.category,
        legacyName: asset.metadata.legacyName,
        description: asset.metadata.description,
        pack: asset.metadata.pack,
        byof: asset.metadata.byof || false,
        fallback: asset.metadata.fallback,
        user: asset.metadata.user || false,
        ...(this._fontSettings && (asset.metadata.byof || asset.metadata.user) ? this.fontStatus(key) : {})
      });
    }

    return fonts;
  }

  /**
   * The bring-your-own font keys the user has a copy of in /config/www/lcards/fonts/
   * (the LCARdS media source's "My fonts" folder). One media_source call, kept for a
   * short while so several pickers on one editor share it. Empty without Home
   * Assistant (docs, tests) or on any error.
   * @param {any} hass
   * @returns {Promise<Set<string>>}
   */
  async listInstalledUserFonts(hass) {
    if (typeof hass?.callWS !== 'function') return new Set();
    // With the font manager, the record and the folder listing say it (no media scan).
    if (this._userSheet) {
      await this.loadUserFontSettings(hass);
      if (this._fontSettings) {
        return new Set(this.listFonts().filter((f) => f.byof && /** @type {any} */ (f).installed).map((f) => f.key));
      }
    }
    const now = Date.now();
    if (this._userFonts && now - this._userFonts.at < 10_000) return this._userFonts.promise;
    const promise = hass.callWS({ type: 'media_source/browse_media', media_content_id: 'media-source://lcards/my_fonts' })
      .then((/** @type {any} */ listing) => installedFontKeys(listing))
      .catch((/** @type {any} */ err) => {
        lcardsLog.debug('[AssetManager] My fonts not listed:', err?.message || err);
        return new Set();
      });
    this._userFonts = { at: now, promise };
    return promise;
  }

  /**
   * Get fonts grouped by category
   * @returns {Object<string, Array>} Fonts grouped by category
   */
  getFontsByCategory() {
    const fonts = this.listFonts();
    return fonts.reduce((acc, font) => {
      const cat = font.category || 'Other';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(font);
      return acc;
    }, {});
  }

  /**
   * Get debug information about the asset manager state
   * @returns {Object} Debug information
   */
  getDebugInfo() {
    try {
      const registries = {};
      this.listTypes().forEach(type => {
        const registry = this.getRegistry(type);
        registries[type] = {
          assetCount: registry.assets?.size || 0,
          loadingCount: registry.loadingPromises?.size || 0,
          assets: registry.list()
        };
      });
      return {
        type: 'AssetManager',
        registriesCount: this.registries?.size || 0,
        supportedTypes: this.listTypes(),
        registries
      };
    } catch (error) {
      return { type: 'AssetManager', error: error.message };
    }
  }

  /**
   * Cleanup on destroy
   */
  async destroy() {
    this.clear();
    lcardsLog.debug('[AssetManager] Destroyed');
  }
}

export default AssetManager;
