# Home Assistant Integration Architecture

LCARdS ships as a **HACS integration** (`custom_components/lcards/`). This page is the Python-side view: how the integration boots, what it registers in Home Assistant (static paths, WebSocket commands, actions, the sidebar panel, a media source), how the browser bundle is served and loaded, and how the backend talks to the browser.

The browser side of the same conversation has its own pages; this page links them instead of repeating them:

- [Integration Service](subsystems/integration-service): the `lcards/info` probe, capabilities, the push channel and the event handlers in the browser.
- [Scoped Settings](subsystems/scoped-settings): the per-user and per-device settings built on the storage commands.
- [Connection Overlay](subsystems/connection-overlay) and [Borg Assimilation](subsystems/borg-assimilation): the two features that use `lcards/fire_event` and the Borg actions.
- [Persistent Storage](internals/storage) and [Home Assistant Services: Implementation Notes](internals/ha-services): the storage and action internals of the backend.
- [Backend API](../development/backend-api): calling the WebSocket commands from card code.

---

## Two-Layer Architecture

```mermaid
graph TB
    subgraph HA["Home Assistant"]
        subgraph Integration["custom_components/lcards/ (Python)"]
            Init["__init__.py<br/>async_setup / async_setup_entry<br/>async_unload_entry"]
            Frontend["frontend.py<br/>static paths, JS injection,<br/>Lovelace resource"]
            WS["websocket_api.py<br/>30 lcards/* commands"]
            Services["services.py<br/>18 lcards.* actions"]
            Storage["storage.py<br/>LCARdSStorage"]
            Media["media_source.py<br/>LCARdS media folder"]
            Support["support.py + diagnostics.py"]
        end
        HTTP["Home Assistant HTTP server"]
        WSSrv["Home Assistant WebSocket API"]
        Bus["Home Assistant event bus<br/>(lcards_event)"]
        Lovelace["Lovelace resources"]
        Panels["Sidebar panel registry"]
        Store[".storage/lcards"]
    end

    subgraph Browser["Browser"]
        Stub["/lcards/lcards.js<br/>(loader stub)"]
        Main["chunks/lcards-main-*.js<br/>(core, cards)"]
        IntSvc["IntegrationService<br/>window.lcards.core.integrationService"]
    end

    Init -->|"async_setup"| Frontend
    Init -->|"async_setup"| WS
    Init -->|"async_setup_entry"| Services
    Init -->|"async_setup_entry"| Storage
    Init -->|"async_register_built_in_panel"| Panels
    Frontend -->|"2 StaticPathConfig:<br/>/lcards, /lcards-user"| HTTP
    Frontend -->|"add_extra_js_url"| Stub
    Frontend -->|"module resource (Cast)"| Lovelace
    Storage --> Store
    WS --> WSSrv
    WS --> Storage
    WS --> Support
    Services -->|"async_fire"| Bus
    WS -->|"fire_event: async_fire"| Bus
    Bus -->|"lcards/subscribe forwards"| WSSrv

    Stub -->|"import()"| Main
    Main --> IntSvc
    IntSvc <-->|"lcards/info, lcards/subscribe,<br/>lcards/storage/*"| WSSrv
    HTTP -->|"serves files"| Stub

    style Integration fill:#1c3c55,stroke:#37a6d1,color:#eee
    style Browser fill:#2f3749,stroke:#52596e,color:#eee
    style HA fill:#1e2229,stroke:#2f3749,color:#eee
    style Stub fill:#e7442a,stroke:#ffb399,color:#fff
    style Main fill:#e7442a,stroke:#ffb399,color:#fff
    style IntSvc fill:#6d748c,stroke:#d2d5df,color:#fff
```

`media_source.py` is not wired up by `__init__.py`: Home Assistant's `media_source` integration discovers it (see [Media Source Platform](#media-source-platform)). `diagnostics.py` is discovered the same way by Home Assistant's diagnostics integration.

---

## Python Component Files

| File | Responsibility |
|------|---------------|
| `__init__.py` | Entry point: the minimum Home Assistant version gate, static paths and WebSocket commands (`async_setup`), then log level, storage, actions, JS injection, sidebar panel and the options listener (`async_setup_entry`), and the matching cleanup (`async_unload_entry`) |
| `frontend.py` | Registers the two static paths, injects `lcards.js?v=<version>&log=<level>` with `add_extra_js_url`, keeps one Lovelace module resource for Cast, and removes legacy resource entries |
| `config_flow.py` | Single-instance setup flow (no input) and the options flow (panel, title, icon, log level, preview features) |
| `websocket_api.py` | Registers the 43 `lcards/*` WebSocket commands (probe, global storage, push channel, scoped storage, event relay, device palettes, fonts, diagnostics, the console commands from `console.py` and the weather commands from `weather_layers/ws.py`) |
| `console.py` | Console state: the four `lcards/console/*` commands, their store (`.storage/lcards_console`, saved after a short delay) and delivery to the subscriptions in a change's scope. The store is read once, on first use, and every command that arrives meanwhile waits for it (`tests/support/console-load.test.js`) |
| `console_rules.py` | Pure rules for console state: names, scopes, declarations, what a write stores and who hears of it, the limits ([Weather Layer Contract](../development/weather-contract#console-state)) |
| `weather_layers/` | Weather layers: the catalogue (`catalogue.json`, its JSON Schema), the fetch schedule, the frame cache, the layer endpoint and the `lcards/weather/*` commands. See [Weather layers](#weather-layers) |
| `fonts.py` | Pure rules for the font manager: file names and formats, font metadata (family, weight, style from TTF, OTF, WOFF and WOFF2), the fonts record and the user fonts stylesheet ([Font Manager](#font-manager)) |
| `font_store.py` | The fonts record in storage, the fonts folder listing, the `fonts_changed` event |
| `font_views.py` | HTTP views: the user fonts stylesheet (`/api/lcards/fonts.css`) and the admin upload (`/api/lcards/fonts/upload`) |
| `palette.py` | Pure rules for device palettes: cleaning, lookup by device name, when a write announces `palette_changed` ([Kiosk Satellite Bridge](subsystems/kiosk-satellite-bridge.md)) |
| `services.py` | Registers the 22 `lcards.*` actions: alert modes, frontend control, screen effects, sound, astrometrics, charts, console state, weather layers, portal overlays and the Borg Easter egg |
| `services.yaml` | Action names, descriptions and field selectors shown in Developer tools > Actions and the automation editor |
| `storage.py` | `LCARdSStorage`: a flat key/value store on Home Assistant's `Store` helper (`.storage/lcards`), with the `_user_<id>` / `_device_<id>` record helpers |
| `media_source.py` | `LCARdSMediaSource`: a read-only "LCARdS" folder in Home Assistant's media browser (bundled images, sounds, ship blueprints, models, and the user's own models) |
| `support.py` | `async_collect_backend_diagnostics()`: the backend facts shared by `lcards/diagnostics` and Download diagnostics |
| `diagnostics.py` | `async_get_config_entry_diagnostics()`: Home Assistant's Download diagnostics for the config entry, returns the `support.py` facts |
| `const.py` | `DOMAIN`, `MIN_HA_VERSION`, `DOMAIN_VERSION`, the user folder paths, option keys and defaults, storage namespaces, `_LOG_LEVEL_MAP` |
| `manifest.json` | Domain, version (Home Assistant CalVer, no suffix), `dependencies: [http, lovelace]`, `after_dependencies: [media_source]`, `single_config_entry: true`, `iot_class: local_push` |
| `strings.json`, `translations/en.json` | Text of the setup and options dialogs |
| `THIRD_PARTY_NOTICES.txt` | Licence notices of the libraries built into the bundle (generated, see [Bundle and loading](#bundle-and-loading)) |

`hacs.json` (repository root) tells HACS to install the release asset `lcards.zip` (`zip_release`, `filename`) and sets the minimum Home Assistant version HACS checks before installing (`"homeassistant": "2026.11.0"`).

---

## Minimum Home Assistant Version

LCARdS needs **Home Assistant 2026.11** or newer. The value lives in three places that must agree:

| Where | Value | Effect |
|---|---|---|
| `const.py:9` `MIN_HA_VERSION` | `(2026, 11)` | `async_setup()` compares it with `homeassistant.const` `MAJOR_VERSION, MINOR_VERSION` and, when the running version is older, logs an error ("LCARdS requires Home Assistant 2026.11 or newer ...") and returns `False` (`__init__.py:61-67`). Nothing is registered: no static paths, no WebSocket commands, and the config entry does not set up |
| `hacs.json` `homeassistant` | `2026.11.0` | HACS refuses to install or update on an older Home Assistant |
| `src/utils/support-info-format.js:16` `MIN_HA_VERSION` | `[2026, 11]` | The Welcome tab health check marks an older Home Assistant as an error (see [Support and diagnostics](#support-and-diagnostics)) |

`tests/support/min-ha-version.test.js` fails when the three differ (and when `manifest.json` grows a `homeassistant` key of its own: custom integrations cannot declare a minimum there). `support.py` reports the Python value as `versions.min_home_assistant`.

---

## Boot Sequence

Home Assistant calls the integration in two phases.

```mermaid
sequenceDiagram
    participant Core as Home Assistant
    participant Init as __init__.py
    participant FE as frontend.py
    participant WS as websocket_api.py
    participant ST as storage.py
    participant SV as services.py

    Core->>Init: async_setup(hass, config)
    Init->>Init: version gate (MIN_HA_VERSION), return False if older
    Init->>FE: async_register_static_path()
    FE->>Core: async_register_static_paths([/lcards, /lcards-user])
    Init->>WS: async_setup_ws() (30 commands)
    Init->>Init: hass.data.setdefault("lcards", {})
    Core->>Init: async_setup_entry(hass, entry)
    Init->>Init: set custom_components.lcards log level
    Init->>ST: LCARdSStorage(hass).async_load()
    Init->>Init: hass.data["lcards"]["storage"] = storage
    Init->>SV: async_setup_services() (18 actions)
    Init->>FE: async_register_frontend_script_resource(log_level)
    FE->>Core: add_extra_js_url + Lovelace resource
    Init->>Core: async_register_built_in_panel (if show_panel)
    Init->>Init: entry.add_update_listener(reload on options change)
```

### Phase 1: `async_setup()` (Home Assistant start, before the config entry)

`__init__.py:54-76`. Runs once per Home Assistant start, whether or not the integration has been set up yet:

1. **Version gate**: returns `False` below `MIN_HA_VERSION` (see above).
2. **Static paths**: `async_register_static_path(hass)` registers `/lcards` and `/lcards-user` (see [Static Paths](#static-paths)). It creates `<config>/www/lcards/models` first if it is missing.
3. **WebSocket commands**: `async_setup_ws(hass)` registers all 30 `lcards/*` commands (`websocket_api.py:123-164`), so `lcards/info` answers even before a config entry exists. Commands that need storage answer `storage_unavailable` until Phase 2 has run.
4. **Font views**: `async_register_font_views(hass)` registers the user fonts stylesheet and the upload view (see [Font Manager](#font-manager)).
5. **`hass.data["lcards"]`** is created (`setdefault`), so storage and `frontend.py` can write into it later.

### Phase 2: `async_setup_entry()` (config entry active)

`__init__.py:133-176`. Runs after the setup flow and on every start or reload with the entry configured:

1. **Log level**: maps the `log_level` option through `_LOG_LEVEL_MAP` and calls `setLevel()` on the `custom_components.lcards` logger, so every child logger follows.
2. **Storage**: `await LCARdSStorage(hass).async_load()` reads `.storage/lcards`; the instance goes to `hass.data["lcards"]["storage"]`.
3. **Actions**: `await async_setup_services(hass)` registers the 18 `lcards.*` actions.
4. **JS injection**: `async_register_frontend_script_resource(hass, log_level)` (`frontend.py:82-163`):
   - builds `resource_url = /lcards/lcards.js?v=<DOMAIN_VERSION>&log=<level>` and keeps it in `hass.data["lcards"]["resource_url"]` (unload needs the exact string);
   - `add_extra_js_url(hass, resource_url)` loads the script on every Home Assistant page;
   - in the Lovelace resources collection: deletes legacy entries whose URL starts with `/hacsfiles/lcards/lcards.js` or `/local/community/lcards/lcards.js` (the old HACS frontend-plugin install, which would load the bundle twice); updates an existing `/lcards/lcards.js...` entry when its URL differs (new version or log level); otherwise creates one `module` resource. The resource is there for Cast and kiosk views that do not run `extra_js_url`.
5. **Sidebar panel**: when `show_panel` is on, `_register_panel()` registers a `custom` panel at `/lcards-config` with the configured title and icon, element `lcards-config-panel`, `module_url` = the same `resource_url`, and `require_admin=False` (`__init__.py:79-119`). The panel reuses the injected URL on purpose: a different URL (for example the bare `/lcards/lcards.js`) is a different ES module to the browser, which would run a second copy of the bundle with its own singletons.
6. **Options listener**: `entry.add_update_listener(_async_options_updated)` reloads the entry when options are saved, so changes apply without a restart.

### Unload: `async_unload_entry()`

`__init__.py:179-197`. Called on restart, on reload (including an options change) and before removal:

1. `async_remove_services(hass)` removes the 18 actions.
2. `async_remove_frontend_script_resource(hass)` calls `remove_extra_js_url` with the stored URL, clears it from `hass.data`, and deletes every `/lcards/lcards.js...` Lovelace resource (it loops over a copy of the items: in YAML resource mode `async_items()` is the collection's own list, and removing from it while looping skipped the next entry).
3. `async_remove_panel(hass, "lcards-config")` (errors ignored during shutdown).

The static paths, the WebSocket commands and the storage instance in `hass.data` stay until Home Assistant stops: Home Assistant cannot unregister them. A reload creates a fresh `LCARdSStorage` from disk and overwrites the stored instance. `async_remove_entry()` does nothing.

---

## Static Paths

`frontend.py:43-79` registers two paths in one `hass.http.async_register_static_paths()` call (a `RuntimeError` for an already registered path, after removing and re-adding the integration without a restart, is ignored):

| URL | Folder | Cache headers | Purpose |
|---|---|---|---|
| `/lcards` | `<config>/custom_components/lcards/` | yes (`public, max-age` of 31 days) | The whole integration folder: the bundle and everything it loads |
| `/lcards-user` | `<config>/www/lcards/` (`USER_DIR`) | no | The LCARdS user folder: files users add themselves, `models/` (`MY_MODELS_URL` = `/lcards-user/models`) and `fonts/` (`MY_FONTS_URL` = `/lcards-user/fonts`, bring-your-own fonts named after their key, which the font CSS tries before its fallback) |

What `/lcards` serves (everything except the Python files, `brand/` and `translations/` is build output and gitignored, so a fresh checkout has none of it until `npm run build` runs):

| URL | From | Notes |
|---|---|---|
| `/lcards/lcards.js` (+ `.br`, `.gz`) | Vite entry `src/lcards.js` | Loader stub, under 2 KB (see [Bundle and loading](#bundle-and-loading)) |
| `/lcards/chunks/*.js` (+ `.br`, `.gz`, `.map`) | Vite chunks | `lcards-main-<hash>.js` plus every lazy chunk |
| `/lcards/lcards.js.map`, `chunks/*.js.map` | Vite | Source maps; left out of stable release zips |
| `/lcards/fonts/`, `/lcards/sounds/`, `/lcards/msd/`, `/lcards/images/`, `/lcards/models/` | `src/assets/<dir>/` copied by `scripts/copy-assets.js` | Fonts, sound packs, ship blueprint SVGs, the image library, built-in GLB models |
| `/lcards/brand/` | committed | Integration icons and logo |
| `/lcards/THIRD_PARTY_NOTICES.txt` | `scripts/generate-third-party-notices.js` | Licence texts |

Static paths in Home Assistant are served without authentication, so everything in both folders can be fetched by anyone who can reach the Home Assistant HTTP server (including the Python sources in the integration folder). The user folder is also public on `/local/lcards/...`, since it is inside `<config>/www`, whenever `www` existed at Home Assistant start. The user folder is outside `custom_components/` on purpose: HACS replaces `custom_components/lcards/` on every update, but never touches `www/`, so no `persistent_directory` is needed (`const.py:12-23`). It has its own path instead of `/local/lcards` because `/local/` only exists if `<config>/www` existed when Home Assistant started. The `/lcards-user` path is not registered (and "My models" and "My fonts" are unavailable) when the models or fonts folder cannot be created; a warning is logged.

---

## Bundle and Loading

The frontend is one Vite library build (`vite.config.js`), written straight into `custom_components/lcards/` by `vite build --mode integration` (other modes write to the gitignored `tmp/vite-build/`; there is no `dist/`).

```mermaid
sequenceDiagram
    participant Page as Home Assistant page
    participant Stub as /lcards/lcards.js?v=..&log=..
    participant Main as chunks/lcards-main-HASH.js
    participant Lazy as lazy chunks

    Page->>Stub: extra_js_url module load
    Stub->>Stub: read ?log= and its folder from import.meta.url,<br/>window.__LCARDS_BOOT__ = { log, base }
    Stub->>Main: import('./lcards-main.js')
    Main->>Main: apply log level, define custom elements,<br/>initialize core
    Main-->>Lazy: import() on first use<br/>(editor, panel, chart, WebGL scene ...)
```

**Loader stub.** `src/lcards.js` (the Vite entry, about 30 lines) reads `log` and its own folder from its URL, stores them on `window.__LCARDS_BOOT__`, and dynamically imports `./lcards-main.js`, which Vite emits as `chunks/lcards-main-<hash>.js`. `src/lcards-main.js` then applies the level (and the `?lcards_log_level=` page URL override), registers every card element and initializes the core. The split exists because lazy chunks import shared code from the main chunk by its plain URL: if that code lived in the entry, they would request `lcards.js` without `?v=&log=`, a second module URL, and the browser would run a second copy of the bundle (a second core).

**Built-in asset URLs resolve against the bundle folder.** The stub also records the folder it was loaded from as `window.__LCARDS_BOOT__.base` (the path, or a full URL when the bundle is on another origin; `/lcards/` when its URL cannot be read). Packs, docs examples and configs write built-in asset URLs as `/lcards/...` (fonts, sounds, MSD SVGs, images, models, the brand icon); every place that fetches, links or plays one passes it through `bundleUrl()` (`src/utils/bundle-url.js`), which swaps the leading `/lcards/` for that base. Other URLs (`/lcards-user/...`, `/local/...`, `http(s)://`, `builtin:` keys, `data:`) are untouched. In Home Assistant the base is `/lcards/`, so the URLs are identical; the versioned docs site serves the bundle from `/dev/lcards/` or `/v/<version>/lcards/`, where a root-absolute `/lcards/...` would load the latest channel's copy. The font stylesheets in `src/assets/fonts/` use `url()`s relative to their own folder for the same reason. `tests/core/bundle-url.test.js` fails on a literal `/lcards/` URL in `src/` that is used without `bundleUrl()`, and `tests/browser/bundle-base.spec.js` loads the bundle from `/base-test/lcards/` and checks that no request goes to `/lcards/`.

**Lazy chunks.** Rarely needed code is split out with native `import()`, resolved relative to the importing chunk (no global chunk registry that could collide with other bundled cards). `chunkFileNames: 'chunks/[name]-[hash].js'`. The main ones:

| Chunk(s) | Loaded by |
|---|---|
| Card editors (`lcards-*-editor-*.js`, shared editor components) | each card's `static async getConfigElement()` (`await loadChunk(() => import('../editor/cards/...'))`, which asks for a refresh when the chunk is gone) |
| Studio dialogs (for example `lcards-alert-overlay-studio-dialog-*.js`) | their editors |
| Config panel (`lcards-config-panel-*.js`) | `lcards-config-panel` is a light shell element in the main chunk (`src/panels/lcards-config-panel-shell.js`) that imports the real panel on first connect |
| Grid edit overlay (`lcards-grid-edit-overlay-*.js`) | `src/views/lcards-layout-view.js` when dashboard edit mode starts |
| Theme generator (`lcards-theme-generator-view-*.js`) | the theme token browser tab |
| Alert preview (`lcards-alert-preview-*.js`) | `window.lcards.loadAlertPreview()` (docs demos, Alert Studio) |
| Apache ECharts (`echarts-*.js`) and the chart option builders (`chart-options-builder-*.js`) | `src/cards/lcards-chart.js` when a chart renders (one chunk per chart family, `src/charts/echarts/loader.js`), the processor preview |
| three.js and WebGL scenes (`three.module-*`, `three-runtime-*`, `warp-starfield-*`, `holo-sphere-*`, `nebula-*`, ...) | `ThreeSceneEffect` (`src/core/packs/backgrounds/webgl/`) for WebGL background presets |
| Astrometrics runtime and schema (`scene-runtime`, `astrometrics-schema-*`, ...) | `src/cards/lcards-astrometrics-card.js` (`import('../core/astrometrics/index.js')`) |

**Minification and maps.** esbuild minify with `keepNames: true` (logs and `BaseService` use `constructor.name`), plus a post pass that strips whitespace (`minifyWhitespace` plugin; Vite does not in library mode). Source maps map back to `src/`; with `LCARDS_SOURCEMAP=hidden` (stable releases) they are written but not referenced.

**Pre-compression.** The `lcards-precompress` plugin writes `.br` (quality 11) and `.gz` (level 9) next to `lcards.js` and every `chunks/*.js`. Home Assistant's static handler (aiohttp `FileResponse`) sends the compressed sibling when the browser accepts it. `lcards-clean-chunks` deletes `chunks/` and the old `lcards.js.br/.gz` at build start (`emptyOutDir` is off because the Python files live in the same folder).

**Why a hard refresh.** `/lcards` is served with month-long cache headers. The stub URL changes only with `DOMAIN_VERSION`, but every build deletes the previous chunks, so after a rebuild with the same version a cached stub (or cached main chunk) points at chunk files that no longer exist (404). Hashed chunk names make everything else safe to cache. After `npm run build` during development, reload with Ctrl+Shift+R. Users who update LCARdS with a tab left open get a toast with a Refresh button instead of a failing editor ([Integration Service: Update notice](subsystems/integration-service#update-notice)).

**Size budget.** `tests/browser/bundle.spec.js` (Layer A, after a build) checks that the stub is loaded once with its query and the main chunk once, that loading an editor reuses the same core, that rendering cards loads no editor code, and the budgets: `lcards.js` at most 2 KB, the main chunk at most 2,300,000 bytes raw and 500,000 bytes Brotli, three.js and the anime.js three adapter out of the main chunk, and the astrometrics runtime and schema in chunks of their own. Raise a ceiling only for a deliberate addition, with a dated comment as the test does.

**Licence notices.** `scripts/generate-third-party-notices.js` runs after the Vite build in `npm run build`, `build:integration` and `docs:bundle`, and writes `custom_components/lcards/THIRD_PARTY_NOTICES.txt` from the packages found in the build and the non-npm material that ships in the bundle (`scripts/data/third-party-material.json`), so the release zip carries the licence texts. The release workflow fails without it. `tests/docs/third-party.test.js` keeps `scripts/data/third-party.json` in step with the imports in `src/`.

---

## Media Source Platform

`media_source.py` exposes bundled assets and the user's own models as a browsable, read-only **"LCARdS"** folder in Home Assistant's media browser: the Media sidebar panel, media picker dialogs, and every `ha-selector` of type `media` (including the ones LCARdS editors use, see [Asset Manager: media-source:// Resolution Flow](subsystems/asset-manager#media-source-resolution-flow)).

**Discovery is automatic.** Home Assistant's `media_source` integration scans loaded integrations for a `media_source.py` with `async_get_media_source(hass)` (`async_process_integration_platforms`). `manifest.json` lists `media_source` under `after_dependencies` only to order setup.

```mermaid
graph LR
    Discover["media_source integration<br/>async_process_integration_platforms()"] -->|"finds media_source.py"| Get["async_get_media_source(hass)"]
    Get --> Src["LCARdSMediaSource"]
    Src -->|"async_browse_media()"| Browse["LCARdS > Images, Sounds, Ship Blueprints,<br/>Models, My models, My fonts > files"]
    Src -->|"async_resolve_media()"| Resolve["PlayMedia(url)"]
    Resolve -->|"bundled roots"| Static["/lcards/&lt;identifier&gt;"]
    Resolve -->|"my_models, my_fonts"| User["/lcards-user/models|fonts/&lt;path&gt;"]
```

| Root (identifier prefix) | Folder | Title | Lists files whose MIME type starts with |
|---|---|---|---|
| `images` | `custom_components/lcards/images/` | Images | `image` |
| `sounds` | `custom_components/lcards/sounds/` | Sounds | `audio` |
| `msd` | `custom_components/lcards/msd/` | Ship Blueprints | `image` |
| `models` | `custom_components/lcards/models/` | Models | `model` |
| `my_models` | `<config>/www/lcards/models/` | My models | `model` |
| `my_fonts` | `<config>/www/lcards/fonts/` | My fonts | `font` |

(`media_source.py`, `_ROOT_DIRS` and `_USER_ROOTS`.) `.glb`, `.gltf`, `.ttf`, `.otf`, `.woff` and `.woff2` get their `model/*` and `font/*` types by extension because not every Python's `mimetypes` table knows them; everything else uses `mimetypes.guess_type`. `async_resolve_media()` does not serve files: it returns a URL on one of the two static paths. Browsing and resolving run in the executor and resolve the requested path, then check it stays under its root (`Path.relative_to()`), the same traversal guard as Home Assistant core's `local_source.py`. The media source has no upload or delete: users copy their models into `www/lcards/models/` themselves (File editor, Samba); fonts are added and deleted in LCARdS Config > Fonts (see [Font Manager](#font-manager)) or copied in the same way. The font picker reads My fonts (`AssetManager.listInstalledUserFonts()`) to mark the bring-your-own fonts a user has installed.

---

## Config and Options Flow

`config_flow.py`. `LCARdSConfigFlow.async_step_user()` enforces one instance (`async_set_unique_id(DOMAIN)`, and `single_config_entry` in the manifest) and creates the entry with no input. Options are edited under **Settings > Devices & services > LCARdS > Configure** (`LCARdSOptionsFlow.async_step_init`):

| Option key | `const.py` constant | Default | Effect |
|------------|---------------------|---------|--------|
| `show_panel` | `CONF_SHOW_PANEL` | `True` | Register the sidebar panel or not |
| `sidebar_title` | `CONF_SIDEBAR_TITLE` | `"LCARdS Config"` | Sidebar label |
| `sidebar_icon` | `CONF_SIDEBAR_ICON` | `"mdi:space-invaders"` | Sidebar icon |
| `log_level` | `CONF_LOG_LEVEL` | `"warn"` | Frontend and backend verbosity (`off`, `error`, `warn`, `info`, `debug`, `trace`), see [Logging](#logging) |
| `enable_previews` | `CONF_ENABLE_PREVIEWS` | `False` | Preview features in the frontend; read from `lcards/info` `options` (for example `integrationService.options.enable_previews` in the sound tab) |

Saving reloads the entry (unload, then setup), so every option applies without a restart. `lcards/info` returns the current values with defaults filled in.

---

## WebSocket API

`async_setup_ws()` (`websocket_api.py:123-164`) registers 30 commands in `async_setup()`. Each handler is `@websocket_api.async_response`; schemas use `probatio` (imported as `vol`, the voluptuous successor Home Assistant uses since 2026.10). Two error codes are LCARdS's own: `unauthorized` ("Admin access required", from `_require_admin()`) and `storage_unavailable` ("LCARdS storage is not initialised", from `_check_storage()`, before `async_setup_entry` has run). Admin checks always run before the storage check.

| Command | Auth | Handler (`websocket_api.py`) | Request fields | Result |
|---|---|---|---|---|
| `lcards/info` | any user | `ws_lcards_info` (`:167-217`) | none | `{ available, version, storage_key_count, options, capabilities }` |
| `lcards/diagnostics` | admin | `ws_lcards_diagnostics` (`:220-238`) | none | `async_collect_backend_diagnostics()` (see [Support and diagnostics](#support-and-diagnostics)) |
| `lcards/subscribe` | any user | `ws_subscribe` (`:407-436`) | none | empty result, then one event message per `lcards_event` |
| `lcards/fire_event` | admin; non-admin: own-user `reload_connection_config` only | `ws_fire_event` (`:467-510`) | `action`, `target_device_ids?`, `target_user_ids?`, `data?` | empty result |
| `lcards/storage/get` | any user for plain (global) keys; a `_device_*` key as `device/get`; admin for the full store (no `key`) and `_user_*` keys | `ws_storage_get` (`:245-274`) | `key?` | `{ key, value }` |
| `lcards/storage/set` | admin | `ws_storage_set` (`:277-300`) | `data` | `{ ok, keys }` |
| `lcards/storage/delete` | admin | `ws_storage_delete` (`:303-325`) | `key` | `{ ok, existed }` |
| `lcards/storage/delete_many` | admin | `ws_storage_delete_many` (`:328-351`) | `keys` | `{ ok, removed }` (count) |
| `lcards/storage/get_many` | any user; `_user_*` and `_device_*` keys read as `null` | `ws_storage_get_many` | `keys` | `{ values }` |
| `lcards/storage/reset` | admin | `ws_storage_reset` (`:354-375`) | none | `{ ok }` |
| `lcards/storage/dump` | admin | `ws_storage_dump` (`:378-400`) | none | `{ version, data }` |
| `lcards/storage/user/get` | any user (own record) | `ws_storage_user_get` (`:518-545`) | `key?` | `{ user_id, key, value }` |
| `lcards/storage/user/set` | any user (own record) | `ws_storage_user_set` (`:548-574`) | `data`, `replace?` | `{ ok, user_id, keys }` |
| `lcards/storage/user/delete` | any user (own record) | `ws_storage_user_delete` (`:577-600`) | `key` | `{ ok, user_id, existed }` |
| `lcards/storage/users/list` | admin | `ws_storage_users_list` (`:607-633`) | none | `{ users: { <id>: { key_count } } }` |
| `lcards/storage/users/get` | admin | `ws_storage_users_get` (`:636-661`) | `user_id` | `{ user_id, value }` |
| `lcards/storage/users/set` | admin | `ws_storage_users_set` (`:664-693`) | `user_id`, `data`, `replace?` | `{ ok, user_id, keys }` |
| `lcards/storage/users/clear` | admin | `ws_storage_users_clear` (`:783-807`) | `user_id` | `{ ok, removed, user_id }` |
| `lcards/storage/device/get` | admin, or the record's current owner (a record with no owner: any user) | `ws_storage_device_get` (`:704-735`) | `device_id`, `key?` | `{ device_id, key, value }` |
| `lcards/storage/device/set` | any user (a non-admin becomes the owner; an admin claims only an unowned record) | `ws_storage_device_set` (`:738-776`) | `device_id`, `data`, `replace?` | `{ ok, device_id, keys }` (without `owner_user_id`) |
| `lcards/storage/devices/list` | admin | `ws_storage_devices_list` (`:840-874`) | none | `{ devices: { <id>: { display_name, last_seen, user_agent, owner_user_id, key_count } } }` |
| `lcards/storage/devices/get` | admin | `ws_storage_devices_get` (`:877-902`) | `device_id` | `{ device_id, value }` |
| `lcards/storage/devices/set` | admin (`data.owner_user_id` sets the owner) | `ws_storage_devices_set` (`:905-934`) | `device_id`, `data`, `replace?` | `{ ok, device_id, keys }` |
| `lcards/palette/get` | any user (only the cleaned palette) | `ws_palette_get` | `device_name` | `{ device_name, palette, last_seen }` (see [Kiosk Satellite Bridge](subsystems/kiosk-satellite-bridge.md)) |
| `lcards/storage/devices/clear` | admin | `ws_storage_devices_clear` (`:810-834`) | `device_id` | `{ ok, removed, device_id }` |
| `lcards/fonts/get` | any user | `ws_fonts_get` | none | `{ record, files: { <name>: { size, mtime } }, css_url }` |
| `lcards/fonts/scan` | admin | `ws_fonts_scan` | none | `{ record, files: [ { file, size, mtime, kind, valid, native, family, subfamily, weight, style, error?, used_by } ], missing, max_bytes }` |
| `lcards/fonts/save` | admin | `ws_fonts_save` | `fonts` | `{ record }`; `bad_record` with the reason |
| `lcards/fonts/delete` | admin | `ws_fonts_delete` | `file`, `force?` | `{ ok, file, used_by, revision }`; `invalid_file`, `not_found`, `in_use` (without `force`) |
| `lcards/fonts/native` | any user | `ws_fonts_native` | none | `{ revision, fonts: [ { key, name, group, faces: [ { url, weight, style } ], size_adjust } ] }`: the fonts an Android app can draw (TTF/OTF), resolved like the stylesheet; for the LCARdS Voice Skin's Font setting (`fonts.native_fonts()`) |
| `lcards/console/subscribe` | any user | `console.ws_console_subscribe` | `console`, `device_id?` | empty result, then `snapshot` and `change` messages in the caller's scope |
| `lcards/console/get` | any user | `console.ws_console_get` | `console`, `device_id?` | `{ console, scope, declaration, values }` |
| `lcards/console/set` | any user (20 writes in 10 seconds per connection) | `console.ws_console_set` | `console`, `device_id?`, `values`, `origin?`, `seq?` | `{ console, scope }`; `invalid_format`, `rate_limited` |
| `lcards/console/declare` | admin | `console.ws_console_declare` | `console`, `scope` (`null` removes), `keys?` | `{ console, changed, declaration }` |
| `lcards/console/list` | admin | `console.ws_console_list` | none | `{ limit, consoles: [ { console, scope, keys, held } ] }` |
| `lcards/weather/catalogue` | any user | `weather_layers.ws` | none | the catalogue with `enabled`, `available` and `source` on each layer |
| `lcards/weather/frames` | any user | `weather_layers.ws` | `layer` | `{ contract, layer, source, offered, frames }` |
| `lcards/weather/request` | any user | `weather_layers.ws` | `layer`, `time?` | `{ state }` (`cached` with `time`, `fetching`, `none`, `disabled`); starts an on-demand fetch |
| `lcards/weather/status` | any user | `weather_layers.ws` | none | per layer: in use, last and next fetch, frames, bytes, last error. Never a key |
| `lcards/weather/subscribe` | any user | `weather_layers.ws` | `layers` | empty result; the layers stay in use while the subscription is open |
| `lcards/weather/settings/get` | admin | `weather_layers.ws` | none | the settings record; a key is reported only as `has_key` |
| `lcards/weather/settings/set` | admin | `weather_layers.ws` | `changes` | the merged record, keys masked; `invalid_format` names the field |
| `lcards/weather/clear` | admin | `weather_layers.ws` | `layer?`, `source?` | deletes cached frames of one layer (of one of its sources, with `source`), or of all |
| `lcards/weather/stats` | admin | `weather_layers.ws` | - | `{ limits, feed_fields, host_fields, feeds, hosts, host_sources, cache, left_over }`: the counters per feed (`<layer>\|<source>`, `areas\|<feed>`) and per provider host (`last_day`, `hours`, `days`), each feed's cache now and what it needs when full, the limits, cache folders that belong to no feed, and `host_sources` (host to the source last asked there since the start, kept in memory: the Usage tiles' names) |
| `lcards/weather/stats/subscribe` | admin | `weather_layers.ws` | - | a subscription: the answer of `stats` at once, again about two seconds after anything in it changes (`manager._stats_changed()`: one message for a burst, such as a frame of 64 tiles) and once a minute while nothing does. The Weather page's Use section is drawn from it (`lcards-weather-sources-tab.js` `_watchStats()`, option builders in `weather-use-charts.js`, the chart element `lcards-weather-use-chart.js` on `ChartHost`) |
| `lcards/weather/cache/delete_left_over` | admin | `weather_layers.ws` | `layer`, `source` | deletes a cache folder that belongs to no feed any more; any other folder is refused |
| `lcards/weather/refresh` | admin | `weather_layers.ws` | `layer?` | `{ layers }`: the layers a fetch was started for |
| `lcards/weather/areas` | any | `weather_layers.ws` | - | `{ contract, feeds }`: the alert feeds, each with `enabled`, `language`, `refresh` (seconds between checks), its source's credit, `coverage`, `count`, `fetched`, `error`, and with `weather_areas_peek` `in_use`, `displays` (open subscriptions naming it) and `next_fetch` (while in use) |
| `lcards/weather/user_layer/test` | admin | `weather_layers.ws` | `layer`, `entry`, `key` (optional: a key to test with, sent and kept nowhere) | a user layer as written (`{ layer, source }`), fetched once and not stored: `{ ok: true, picture, width, height, bytes, requests, seconds, time, extent }` (`picture`: a PNG data URL at most 1024 wide) or `{ ok: false, error }` |

The user commands always take the user ID from `connection.user.id`, never from the request. A device ID is a routing key the browser chooses (a UUID in `localStorage`), not a credential. What each storage command does to the store, and the `replace` semantics, are in [Persistent Storage](internals/storage); the client wrapper is [Scoped Settings](subsystems/scoped-settings#websocket-commands); call examples are in [Backend API](../development/backend-api).

### `lcards/info`

The backend probe. `IntegrationService` sends it on the first HASS update with a connection, retries after 1, 3 and 8 seconds, and settles into degraded mode only when all four attempts fail (see [Integration Service: Lifecycle](subsystems/integration-service#lifecycle)). It asks again after every reconnect, and for 10 minutes after a degraded start, until the integration answers ([Integration Service: Reconnects](subsystems/integration-service#reconnects)).

| Field | Value |
|---|---|
| `available` | always `true` (a failed or missing command is how "not available" shows) |
| `version` | `DOMAIN_VERSION`, the full version with any `-dev.N` suffix |
| `storage_key_count` | number of top-level keys in the store (scoped records included), or `null` before `async_setup_entry` |
| `options` | the five options with defaults filled in, or `null` when there is no config entry |
| `capabilities` | `["scoped_storage", "scoped_storage_replace", "own_user_reload", "storage_get_many", "storage_events", "kiosk_palette", "fonts", "fonts_native", "console_state", "weather_layers", "weather_peek", "weather_areas_peek", "weather_areas_entity"]` |

| Capability | Meaning |
|---|---|
| `scoped_storage` | The `storage/user/*`, `users/*`, `device/*` and `devices/*` commands exist |
| `scoped_storage_replace` | The four scoped `set` commands accept `replace: true`; `ScopedSettingsService.write()` sends it only when this is advertised |
| `storage_get_many` | `lcards/storage/get_many` reads several global keys in one call; `IntegrationService.readStorageMany()` falls back to one `storage/get` per key without it. `ScopedSettingsService.readMany()` uses it to read the connection overlay's settings in one call per scope (2026-11-18) |
| `storage_events` | `storage/set`, `delete`, `delete_many` and `reset` fire `lcards_event` with `{ action: "storage_changed", keys }`: the names of the global keys that changed, never a value; a user's or a device's record is left out; `all: true` after a reset |
| `own_user_reload` | A non-admin may send `reload_connection_config` to their own sessions through `lcards/fire_event` |
| `fonts` | The font manager: `lcards/fonts/*`, `/api/lcards/fonts.css` and the upload view |
| `fonts_native` | `lcards/fonts/native`, the font list for native apps |
| `console_state` | The `lcards/console/*` commands |
| `weather_layers` | The layer endpoint (`/api/lcards/weather/*`) and the `lcards/weather/*` commands |
| `weather_peek` | The layer endpoint takes `?peek=1`: the picture the cache holds, without marking the layer as used or fetching (`manager.async_frame(..., peek=True)`); the Weather page's tiles |
| `weather_areas_entity` | `settings/set` takes `entity_areas` (a feed made of an entity's alerts); the feed list has `waiting`, `min_refresh`, `entity` and `place`; the Alert feeds tiles of the Weather page |
| `weather_areas_peek` | The areas endpoint takes `?peek=1` too: the areas held, without marking the feed as used (`manager.area_answer(..., peek=True)`), and the feed list says `in_use`, `displays` and `next_fetch`; the Alert feeds tiles of the Weather page |

Capabilities let a newer frontend run against an older backend: the frontend checks for a capability before using the feature ([Integration Service: capabilities](subsystems/integration-service#capabilities)).

### `lcards/subscribe`

`ws_subscribe` listens on the Home Assistant event bus for `lcards_event` and forwards each event's `data` dict as an event message on the subscription (`websocket_api.event_message(msg["id"], event.data)`). The bus listener's unsubscribe function goes into `connection.subscriptions[msg["id"]]`, so Home Assistant removes it when the client unsubscribes or the WebSocket closes. It exists because Home Assistant's own `subscribe_events` is admin-only for custom event types; this one is open to every user. See [Python to JS Push Channel](#python-to-js-push-channel).

### `lcards/fire_event`

Relays an event from one browser to every subscribed browser: it fires `lcards_event` with `{ action, ...data }` plus `target_device_ids` / `target_user_ids` when given. Admin only, because the event can act on other users' sessions. The single non-admin exception (`_own_user_event_allowed()`, `websocket_api.py:450-464`, capability `own_user_reload`) requires all of:

- `action` is `reload_connection_config`;
- `target_user_ids` is exactly `[<caller's user id>]`;
- no `target_device_ids` (a device ID is not tied to a user);
- `data` has only `origin_device_id`, with string values (data is spread into the payload, so any other key could widen the targets).

`ConnectionOverlayService.saveConfig()` uses it after an own-user save, and the connectivity tab sends `reload_connection_config` and `reload` broadcasts (admin). See [Connection Overlay: Remote Config Sync](subsystems/connection-overlay#remote-config-sync). Layer C tests: `tests/ha/ha.spec.js` "a non-admin may relay reload_connection_config to their own sessions only".

### Storage commands

Global (`storage/*`) and scoped (`storage/user/*`, `users/*`, `device/*`, `devices/*`) commands are in the table above. Since 2026-11 (D3a) every global write, the full read and `dump` are admin-only, and `storage/get` refuses non-admins for `_user_*` keys; non-admins keep their own user record and device records. Layer C: "global storage is admin-only; a non-admin keeps their own user and device storage" and "storage/delete_many removes the given keys with one call and leaves the rest" in `tests/ha/ha.spec.js`. Details: [Persistent Storage](internals/storage).

Device records are tidied at setup (`device_access.stale_device_ids()`, 2026-12-31): a record that holds nothing but who the device is (`display_name`, `last_seen`, `user_agent`, `owner_user_id`) and was last seen more than 90 days ago is removed, in one save. Every new browser profile, private window and test run leaves such a record, and every write saves the whole file. A record with any setting in it is kept however old; a browser that comes back writes its record again on its next page load.

### Font Manager

The fonts the user adds (LCARdS Config > Fonts) live in two places: the files in `<config>/www/lcards/fonts/` (served without login at `/lcards-user/fonts/`, no cache headers), and the fonts record in LCARdS storage under the key `fonts`, which says which file is which font:

```json
{ "version": 1, "revision": 7, "fonts": {
    "lcards_tungsten": { "aliases": ["Tungsten"],
      "faces": [{ "file": "Tungsten-Medium.woff2", "weight": 400, "style": "normal" }],
      "metrics": { "size_adjust": 120, "ascent": 96, "descent": 12.5 } },
    "lcards_user_okuda": { "name": "Okuda", "aliases": [],
      "faces": [{ "file": "Okuda.otf", "weight": 400, "style": "normal" }] } } }
```

- **Keys:** a bring-your-own key from `fonts/fonts.json` (read once by `font_store.async_manifest()`), or `lcards_user_<slug>` (`fonts.slug_key()`, made once by the Fonts tab, never changed).
- **Stand-ins:** a user font's `stands_in_for` lists bring-your-own keys it also draws (`"stands_in_for": ["lcards_swiss_911"]`): the stylesheet declares each with that font's files and metrics. A bring-your-own key has one stand-in at most, and none while it has files of its own.
- **Checks** (`fonts.clean_record()`, mirrored in `src/utils/font-settings.js` for the tab): bare file names inside the folder; weight 1 to 1000 and `normal`/`italic`, one file per weight and style; aliases of 1 to 40 letters, digits, spaces and hyphens, not `lcards_*`, not a CSS keyword, not a font LCARdS includes (`reserved_family_names()`), unique; `metrics` (`size_adjust` 50 to 200, `ascent`, `descent`, `line_gap` 0 to 150, percent). A record of another version, or one changed by hand that fails the checks, reads as empty (`read_record()`).
- **The stylesheet** `GET /api/lcards/fonts.css` (`FontsCssView`, no login like the font files themselves) is made from the record and the folder on each request (`fonts.fonts_css()`): an `@font-face` per face, under the key and under each alias, with the metrics as `size-adjust` / `ascent-override` / `descent-override` / `line-gap-override`, and `?m=<mtime>` on the file URL so a replaced file is fetched again. A face whose file is gone is left out; a user font with no file left is declared as Antonio, so it never falls to the browser default; a bring-your-own key with none keeps its built-in CSS. `Cache-Control: no-cache` and an ETag (SHA-256 of the CSS): browsers check on each load and get a 304 when nothing changed.
- **Upload** `POST /api/lcards/fonts/upload` (`FontUploadView`, admin, else 403 `not_admin`): multipart field `file`, `?overwrite=1` to replace. The name goes through `safe_file_name()` (base name, `[A-Za-z0-9 ._-]`, at most 100 characters, `.ttf .otf .woff .woff2`); the body is read up to 10 MB (`MAX_FONT_BYTES`, 413 `too_large` beyond), checked by its first bytes (`not_a_font`, `collection` for `.ttc`) and written to a temporary file in the folder, then renamed into place. 409 `exists` without `overwrite`. Returns the file's `describe_file()` info.
- **Metadata** (`read_font_meta()`): family and subfamily from the `name` table (IDs 16/17, else 1/2), weight from `OS/2.usWeightClass`, italic from `OS/2.fsSelection` or `head.macStyle`. WOFF needs only `zlib`; WOFF2 needs the `brotli` module, which Home Assistant installs (`package_constraints.txt`); without it the values are `null`. Results are cached per file name, size and mtime.
- **Changes** (save, upload, delete) bump `revision` and fire `lcards_event {action: fonts_changed, revision}` to every dashboard.
- **Diagnostics** (`support.py`) list which keys use which files, the folder's file names and sizes, and missing files.

Layer C: `tests/ha/fonts.spec.js`. The rules in node: `tests/support/fonts.test.js`.

---

## Weather Layers

`weather_layers/` fetches pictures of the weather once on the server and serves them to every display from a cache, so no display contacts a weather provider. The formats other code may rely on (the catalogue, the endpoint, the frame list) are the [Weather Layer Contract](../development/weather-contract); this section is how the package is built.

| Module | Holds |
|---|---|
| `policy.py` | Every decision, as pure functions with no Home Assistant imports: reading the catalogue and the settings, what a source offers, the model run that covers a time, the request for a frame, what a reply means, which frame to fetch next, in use, the request budget, eviction, which frame the endpoint serves. Run from `tests/support/weather-policy.test.js` |
| `cache.py` | The files: one per frame, named by data time and run, an `index.json` per layer and source, scaled copies, the rebuild from file names. Synchronous, always called in an executor job. Pillow is imported only where a picture is opened |
| `catalogue.py` | Loads `catalogue.json` once at start in an executor job; a bad entry is logged and left out |
| `store.py` | The settings store, `.storage/lcards_weather` |
| `fetcher.py` | `async_get()`: sends a request it was handed on Home Assistant's shared session and returns the reply. `async_get_guarded()` does the same for a user layer on a session of its own (`guarded_session()`): redirects one hop at a time, each judged like the first address, and a resolver that refuses a host whose address is not public |
| `reproject.py` | Tile stitching and Web Mercator to equirectangular, with Pillow, in an executor job. Which row goes where is `policy.row_edges()` |
| `manager.py` | The running state: subscriptions, the 15 second tick, at most two fetches at once, storing, the `weather_frame` event, status, the administrator's commands |
| `stats.py` | The counters (pure; `tests/support/weather-stats.test.js`): per feed and hour `requests`, `bytes`, `stored`, `unchanged`, `failed`; per host and hour `requests` and the alert checks among them. Two days by the hour, then a total a day for 30 (`roll()`). Counted in `manager._send()`, the one place every request passes (a request that is refused before it is sent is not counted; a test of a user layer counts for its host and for no feed), and where a fetch's outcome is known. Which feed a request belongs to is a context variable set by the fetch (`_count()`): each task has its own, and the tiles of one frame share their frame's. Kept in `stats.json` beside the cache, written every ten minutes and at stop. It decides nothing, with one exception: at start `host_times()` gives the last day's requests back to the budget, so a restart does not reset a host's daily limit |
| `views.py` | The four endpoint views |
| `ws.py` | The nine `lcards/weather/*` commands |

- **Registered once, started with the entry.** The views and commands are registered in `async_setup` and look the manager up in `hass.data` per request, because `async_setup_entry` runs again on every options change and a view cannot be registered twice. The manager starts in `async_setup_entry` and stops in `async_unload_entry`. A failure to start is logged and never stops the cards from loading.
- **Everything starts off.** A layer is fetched only while it is enabled (an administrator, on the Weather page), available (a source that needs a key has one) and in use: a `lcards/weather/subscribe` subscription names it, one closed within the last ten minutes, or it was requested through the endpoint within the longer of 24 hours and three of its steps. Last-use times are written to the index, so they survive a restart.
- **The schedule.** Each layer in use is looked at every `refresh` seconds plus up to 10%. One look fetches at most one frame: the newest if the cache lacks it, else one older frame back to the layer's history. A forecast keeps the frame for the valid time now, from the newest listed run that covers it; future frames are fetched only when a display asks (`lcards/weather/request`, or a request for the frame itself), paced by the host's request budget, with at most 24 of a layer waiting at once. A cached future frame that a newer run covers is fetched again when a display asks for it (`policy.newer_run()`, `WeatherManager._renew()`), and the old frame is served until the new one is stored.
- **Provider rules.** Every request sets `User-Agent: LCARdS/<version> (+https://lcards.unimatrix01.ca)`, sends no `Cache-Control` or `Pragma` header and no cache-busting value, and is conditional where the source gave an `ETag` or `Last-Modified`. Sources that list their times are asked with a per-layer capabilities request. Each host has a budget of 30 requests a minute and 2,000 a day; a fetch over it waits for the next cycle. A check of an alert feed does not wait for that budget (`policy.alert_allows()`): it goes through and counts, so pictures make room for it, under a ceiling of its own of 600 checks a day to a host. `tests/support/weather-policy.test.js` asserts each of these on the requests `policy.py` builds and runs the schedule for a simulated 48 hours.
- **A reply is a frame only if it is a picture.** A WMS can answer status 200 with an XML error. `policy.classify_reply()` reads the first bytes, and `cache.inspect()` decodes the picture with Pillow. A fully transparent picture for a time newer than the layer's `settle` is "not published yet" and is not stored.
- **A day's picture fills in.** A dated layer with `time.renew` (fires: both VIIRS satellites, a picture a UTC day, the newest one today's from three hours in) has frames that are unfinished while they were fetched before their period ended plus `renew`. `policy.next_fetch()` takes the rule (`policy.renew_rule()`) and fetches such a frame again: once a refresh has passed when nothing is missing, once two have when the history still has frames to fill, so the two take turns. The frame keeps its time; its `fetched` moves, the frame list and the `X-LCARdS-Fetched` header carry it, and a display that shows the frame loads it again (`renewal()` in `layers/frames.js`).
- **Failures** back off 1, 2, 4 minutes and so on to an hour, with one warning in the log per streak. Error text has stored keys taken out before it is kept or logged.
- **Keys.** The settings store is not the LCARdS settings store, which any signed-in user can read. `lcards/weather/settings/get` reports a key only as `has_key`, and diagnostics leave the store out.
- **The cache** is `hass.config.cache_path("lcards", "weather")` (`.cache/lcards/weather/`), which Home Assistant leaves out of backups. Anything in it can vanish. After each store, frames older than a layer's history go first (and those off its kept spacing once they are more than one kept step in the past; frames ahead of now are never thinned), then the frames furthest from now across all layers while the total is over the size cap; the newest frame of a layer in use, and its frame for now, always stay.
- **Layers with a box.** A feed with `extent: coverage` (the North American radar) is asked for its coverage box alone at the cached size, so every pixel is where the data is. The frame record keeps the box (`extent`), the endpoint sends it as `X-LCARdS-Extent` and the card places the picture on it. Without `extent` a layer with a box is asked for the whole globe and comes back transparent outside it. Nothing is composed on the server either way.
- **Alert feeds** (`areas.py`, pure; `tests/support/weather-areas.test.js`). Outlines on a map: the catalogue's `areas` section (`alerts_canada`, the weather alerts of api.weather.gc.ca) and feeds of the user's own (`settings.areas.user`, added with `user_areas` under the user layer switches and the guarded session). A feed is a GeoJSON address fetched whole (`WeatherManager._check_areas`, while a subscription names it or a page asked within 15 minutes, every `areas.refresh_of()` seconds: `settings.areas.feeds.<id>.refresh`, one of `REFRESH_CHOICES`, else the 600 of the feed), read by `areas.digest()` into one shape (`id`, `kind`, `severity`, `title`, `short`, `text`, `area`, `from`, `until`, `shape`: polygons of rings of `[lon, lat]`), ended ones left out, rings thinned (Douglas-Peucker, about 500 m), at most 500 areas and 30,000 points, kept in `<cache>/areas/<id>.json`. `GET /api/lcards/weather/areas/{feed}?lang=` serves `areas.public()` (one language: the feed's setting, else the page's; each text once in `texts`) with an `ETag` that leaves out the fetch time, which travels in `X-LCARdS-Fetched` (on a 304 too). Asking counts as use, except with `?peek=1` (capability `weather_areas_peek`): the areas held, for a page that lists feeds. Every fetch fires `lcards_event {action: weather_areas, feed}`, changed or not, and so does a new failure: the card's source tag says when the feed was received and that it fails. When the manager has started, `lcards_event {action: weather_started}` tells open pages to hold their layers again: a hold lives in the manager, which a reload of the entry replaces. `areas` is a route word, so no layer can take the name. **Built-in feeds** each have a reader (`READERS`: `eccc_alerts`, `dwd`, `metno`, `nws`; `geojson` for a feed of the user's own, whose property names are matched without regard to capitals) and what their source allows: `max_mb` (the largest answer read), `min_refresh` (Norway: 600), `language_param` (a source that answers in one language at a time is asked in the feed's). A request is conditional where the last answer gave an `ETag` or `Last-Modified`, and the next check never comes before the answer's `Expires` (`areas.next_after()`, held to an hour). **Zones:** most alerts of the United States have no geometry and name zones (`affectedZones`). `read_answer()` keeps the zone names, `WeatherManager._fetch_zones()` asks for the missing ones ten at a time, two seconds apart, inside the host's ordinary budget and only while a display shows the feed, in the order of `areas.zone_order()` (one of each state, then the states nearest home; home stays on the server), and keeps them in `<cache>/areas/_zones.json` for 120 days. `areas.settle()` joins them: an alert is served once all its zones are here, and `waiting` counts the others. Only addresses of the form `https://api.weather.gov/zones/<type>/<id>` are asked for. **Alerts from an entity** (capability `weather_areas_entity`; `settings.areas.entities.<id>`: `name`, `entity`, `place`, set with `entity_areas`, ids start with `entity_`): nothing is fetched, so the user layer switch does not hold them. `_watch_entities()` follows the entity and the place, `areas.entity_areas()` reads the alerts by the form of the attributes, and each area has an empty `shape` and `at: [lon, lat]`, which the `areas` object draws as a dashed ring.
- **User layers.** A layer of the user's own is a catalogue entry kept in the settings (`user.layers`, `user.sources`), added through `settings/set` (`user_layers.<id>`, with `confirm_rights`). `manager.base` is the built-in catalogue and `manager.catalogue` the one in use: `policy.effective_catalogue()` adds the user's layers while `allow_user_layers` is on, as layers of their own or, with `replaces`, as one more feed of a built-in layer that `feed_of()` then selects. A user feed is marked `user`, and only such a feed is held to the guards: `url_problem()` on every address when it is saved (https only, no host on the local network by name or literal address), the guarded session when it is fetched, 300 seconds at least between checks, `user_budget_allows()` (60 frames and 1,000 requests an hour to one host across all user layers) and a pause after a day of failures (`settings.paused`, lifted with `resume`), when a replacing feed steps aside for the source it replaced. `allow_local_sources` lets plain http and local addresses through, for someone's own tile server; changing it closes the guarded session so no pooled connection outlives the answer. `WeatherManager.async_try()` tests one before it is kept: the entry is checked by `read_user_layer`, its newest picture is fetched through the same guarded session and budgets under the scratch layer name `TRIAL`, and `_store`, `_index` and `_st` hand it scratch records, so nothing reaches the cache, the settings or the catalogue. A test has its own key and key place (`_auth()` answers from the trial, never the saved source): the key passed with the command, else `policy.trial_key()`, the stored key only while the written address is on the host it was stored for; a source that needs a key and has none is not asked at all. **What leaves the server:** `policy.public_catalogue()` is what every signed-in user reads, and for a user feed it leaves out `fetch` and `time.sidecar`, turns `legend.image` into `true` and drops every source's `auth`; `status()`, `area_list()` and `area_answer()` take `admin` and give anyone else `HIDDEN_ERROR` in place of a user layer's or feed's error, which can name its host. An address a user writes may not name a key (`policy.key_problem()`, with `written_problem()` for alert feeds); a redirect is not judged that way. Error texts are cleaned of every stored key, and of a test's key, whether raised or returned (`policy.redact()`, also in the form an address carries it), and a test logs no traceback. **Off and on:** `merge_settings()` and `read_settings()` judge what they keep against the catalogue with the user's layers counted in, so a layer's switch, history, source choice and key survive `allow_user_layers` going off, and a restart while it is off; they are ignored meanwhile because `manager.catalogue` does not hold them. `url_problem()` also refuses a host whose last label is a number (`127.1`, `0177.0.0.1`, `0x7f.1`), so the first check does not lean on the resolver.
- **Tiles and Web Mercator.** An `xyz` feed's frame is its tiles: `policy.tile_plan()` picks the zoom (the deepest with at most 64 tiles and 4096 pixels a side over the picture's box, or `fetch.zoom`), `tile_requests()` builds one request a tile, four are fetched at a time, a 204 or 404 leaves its tile clear, any other failure of a tile fails the whole frame (`policy.tiles_problem()`: a hole from an error looks like a clear tile, and a stored frame is not fetched again, so nothing is stored and the layer retries with its usual waits), and `reproject.tiles_to_frame()` stitches them and moves the rows to the equirectangular PNG the cache keeps. A `wms` or `image` feed with `projection: web_mercator` is asked in EPSG:3857 (`picture_plan()`) and re-projected the same way. No built-in layer uses either.
- **A development catalogue.** `lcards_weather_dev.json` in the Home Assistant config folder, in the catalogue's format, is added to the shipped catalogue at start (logged as a warning). Its `limits` (`requests_per_day`, `alert_checks_per_day`, to one host) take the place of the integration's own 2,000 and 600: a development Home Assistant is tested all day and spends them (`policy.dev_limits()`). The Home Assistant test suite uses it to point test layers at a local fixture server (`tests/ha/weather-fixture.mjs`), because tests never contact a provider.

**Checking a change.** The pure modules run from node (`tests/support/weather-policy.test.js`). The manager can be driven end to end without the running Home Assistant by `tests/ha/weather_smoke.py`, which runs inside the dev container's Python against a fixture source of its own. The views, commands and actions need a restart and are covered by the Home Assistant suite. The guarded fetch runs against a server on the laptop in `tests/support/weather-fetcher.test.js` (needs aiohttp in `python3`) and the re-projection in `weather-policy.test.js` (needs Pillow); CI has neither and skips both, and the smoke script covers them inside the container.

---

## Logging

All Python files use `logging.getLogger(__name__)` under `custom_components.lcards`.

The `log_level` option controls both sides:

- **Frontend**: `frontend.py` appends `&log=<level>` to the injected URL; the loader stub reads it from `import.meta.url` before it imports the main chunk, and `src/lcards-main.js` applies it before the banner. Static imports are hoisted, so the modules `lcards-main.js` imports are evaluated first: their few module-level logs use the level saved in `localStorage` (else `info`); everything after that, core init included, uses the new level. The page URL parameter `?lcards_log_level=` overrides it for that page load.
- **Backend**: `async_setup_entry()` maps the level through `_LOG_LEVEL_MAP` (`const.py:54-61`) and calls `setLevel()` on `custom_components.lcards`.

| LCARdS level | Python level |
|---|---|
| `off` | `CRITICAL + 1` (silent, without touching `logging.disable()`) |
| `error` | `ERROR` |
| `warn` | `WARNING` |
| `info` | `INFO` |
| `debug` | `DEBUG` |
| `trace` | `DEBUG` (Python has no TRACE) |

The `lcards.set_log_level` action changes both at runtime without saving the option: the Python level (process-wide, even for a targeted call; a target that matches nobody fails the call and leaves it unchanged) until the next entry reload, and the browsers it reaches until their next page load. Home Assistant's `logger:` configuration can also set `custom_components.lcards` directly.

---

## Home Assistant Services (Actions)

`async_setup_services()` (`services.py:255-696`) registers 20 actions in `async_setup_entry()`; `async_remove_services()` removes the names in `_ALL_SERVICES` on unload. Field schemas use `probatio`.

| Action | Fields (besides targeting) | Without targeting | With targeting |
|---|---|---|---|
| `lcards.set_alert_mode` | `mode` (one of the six alert modes) | `input_select.select_option` on `input_select.lcards_alert_mode` | `lcards_event` `set_alert_mode` |
| `lcards.red_alert`, `yellow_alert`, `blue_alert`, `gray_alert`, `black_alert` | none | sets that mode on the helper | `set_alert_mode` event |
| `lcards.clear_alert` | none | sets `green_alert` on the helper | `set_alert_mode` event with `green_alert` |
| `lcards.reload` | none | `lcards_event` `reload` to all | same, targeted |
| `lcards.set_log_level` | `level` | Python level plus `set_log_level` event | same, event targeted |
| `lcards.trigger_effect` | `layers`, `duration?` (ms, at least 100) | `trigger_effect` event | same, targeted |
| `lcards.clear_effect` | `slot?` (`backdrop`, `canvas`, `color`; empty = all) | `clear_effect` event | same, targeted |
| `lcards.play_sound` | `event_type` or `asset_key` (one is required) | `play_sound` event | same, targeted |
| `lcards.fly_to` | `card_id`, `view` or `point`, `duration?`, `warp?` | `fly_to` event | same, targeted |
| `lcards.split_chart` | `card_id`, `split?` (`toggle`, `split`, `join`) | `split_chart` event | same, targeted |
| `lcards.set_clock` | `card_id`, `date`, `rate` and/or `offset` | `set_clock` event | same, targeted |
| `lcards.set_console_state` | `console`, `key` and `value`, or `values` | writes a shared console; refused for a device or user console | writes each targeted device's or user's record of the console. No event: subscribers hear on `lcards/console/subscribe` |
| `lcards.weather_refresh` | `layer?` | fetches one layer, or every layer in use, now. No event until a frame is stored (`weather_frame`) | not targeted |
| `lcards.weather_clear_cache` | `layer?` | deletes cached frames of one layer, or of all | not targeted |
| `lcards.show_portal_card` | `content`, `layers?`, `position?`, `width?`, `height?`, `duration?`, `dismiss?` | `show_portal_card` event | same, targeted |
| `lcards.clear_portal_card` | none | `clear_portal_card` event | same, targeted |
| `lcards.borg_assimilate` | `intro_duration?`, `transition_style?`, `site_count?`, `tendrils_per_site?`, `tendril_length?`, `particle_count?`, `renderer?`, `cube?`, `corruption?`, `overrun?`, `suppress_persistent?`, `font_swap?`, `palette_hue?` (0-359), `sound?`, `intro_layers?`, `persistent_layers?` | `borg_assimilate` event | same, targeted |
| `lcards.borg_deassimilate` | `with_outro?`, `outro_layers?`, `revert_transition_style?`, `sound?` | `borg_deassimilate` event | same, targeted |

Per-field validation, the payload each handler builds and every error are in [Home Assistant Services: Implementation Notes](internals/ha-services). The user reference with examples is [Home Assistant Actions](/configuration/ha-actions).

### Targeting (all services)

Every action accepts four optional list fields, resolved in `_async_resolve_targets()` (`services.py:105-168`) and combinable:

| Field | Resolves to |
|---|---|
| `target_device_ids` | Browser device UUIDs (the `lcards_device_id` `localStorage` key), used as given |
| `target_device_names` | Device display names (config panel or `?lcards_device=`), matched case-insensitively against `display_name` in the `_device_*` storage records; a name shared by several devices hits all of them |
| `target_user_ids` | Home Assistant user IDs, used as given |
| `target_user_names` | Home Assistant user names, matched case-insensitively against `hass.auth.async_get_users()` |

- **No targeting fields**: a broadcast (or, for the alert actions, the shared helper write).
- **Targeting that resolves to at least one ID**: the event carries `target_device_ids` / `target_user_ids` and each browser keeps only events addressed to it (union of both lists).
- **Targeting that matches nobody** (for example a misspelt name): `ServiceValidationError` ("LCARdS: no device or user matches the target (names: [...])"). It never falls back to a broadcast.

The alert actions write `input_select.lcards_alert_mode` only without targeting: that helper is the shared alert state, and the browsers follow it through their HelperManager subscriptions. A targeted alert is a transient, local change on the matched browsers (`setAlertMode(mode, { skipHelperSync: true })`). Without targeting and without the helper, the call fails with `ServiceValidationError` telling the user to create the LCARdS helpers. How a browser then applies the mode: [Theme System: Alert Mode Integration](subsystems/theme-system.md#alert-mode-integration).

---

## Python to JS Push Channel

Twelve actions (`reload`, `set_log_level`, `trigger_effect`, `clear_effect`, `play_sound`, `fly_to`, `set_clock`, `split_chart`, `show_portal_card`, `clear_portal_card`, `borg_assimilate`, `borg_deassimilate`) always reach the browsers through `_fire_targeted_event()` (`services.py:171-188`). The seven alert actions use it only when targeting is given. `lcards/fire_event` puts browser-originated events on the same channel. A device write that changes a stored palette fires `palette_changed` (`device_name`) on it too, for native Kiosk Satellite apps; dashboards ignore it ([Kiosk Satellite Bridge](subsystems/kiosk-satellite-bridge.md)).

```mermaid
sequenceDiagram
    participant Auto as Automation / Developer tools
    participant PY as services.py
    participant Bus as Home Assistant event bus
    participant WS as websocket_api.py (ws_subscribe)
    participant JS as IntegrationService (each browser)

    Auto->>PY: lcards.reload (target_user_names: [Kiosk])
    PY->>PY: _async_resolve_targets() to user_ids
    PY->>Bus: async_fire("lcards_event", {action: "reload", target_user_ids: [...]})
    Bus-->>WS: _forward(event) for every subscription
    WS-->>JS: event_message(id, event.data)
    JS->>JS: _isEventTargetedAtMe(payload)?
    JS->>JS: yes: window.location.reload(), no: drop
```

Transport is always a broadcast to every subscription; the targeting is enforced in the browser. Payloads leave the target keys out when they are empty.

| `action` | Fired by | Extra payload fields |
|---|---|---|
| `reload` | `lcards.reload`, connectivity tab (`lcards/fire_event`) | none |
| `set_log_level` | `lcards.set_log_level` | `level` |
| `set_alert_mode` | targeted alert actions | `mode` |
| `trigger_effect` | `lcards.trigger_effect` | `layers`, `duration?` |
| `clear_effect` | `lcards.clear_effect` | `slot?` (left out for all slots) |
| `play_sound` | `lcards.play_sound` | `event_type` or `asset_key` |
| `fly_to` | `lcards.fly_to` | `card_id`, `view?`, `point?`, `duration?`, `warp?` |
| `split_chart` | `lcards.split_chart` | `card_id`, `split` |
| `set_clock` | `lcards.set_clock` | `card_id`, `date?`, `rate?` |
| `show_portal_card` | `lcards.show_portal_card` | `content`, `layers`, `position`, `width`, `height`, `duration`, `dismiss` (always all keys; `null` when not given) |
| `clear_portal_card` | `lcards.clear_portal_card` | none |
| `borg_assimilate` | `lcards.borg_assimilate` | normalised options: `intro_duration`, `transition_style`, `intro_layers`, `persistent_layers`, `fontSwap`, `paletteHue`, `sound` |
| `borg_deassimilate` | `lcards.borg_deassimilate` | `with_outro`, `outro_layers`, `revert_transition_style`, `sound` |
| `reload_connection_config` | `lcards/fire_event` only (`ConnectionOverlayService`, connectivity tab) | `origin_device_id?` |

What each browser does with each action is the [Integration Service: Handled actions](subsystems/integration-service#handled-actions) table.

### Subscription lifecycle

```
Browser                                      Home Assistant
-------                                      --------------
first HASS update with a connection
  IntegrationService.updateHass()
    initialize() ----- lcards/info --------> ws_lcards_info()
    <------------------ { available, ... } --
    _startEventListener()
      subscribeMessage(cb) - lcards/subscribe -> ws_subscribe():
                                                 hass.bus.async_listen("lcards_event", _forward)
                                                 connection.subscriptions[id] = unsub
      _eventUnsubscribe = unsub fn

lcards_event fired (action or fire_event)
    <------------- event_message(id, data) -- _forward(event)
    _handleLcardsEvent(data)

WebSocket closes (tab closed, page reload, connection lost)
                                             Home Assistant calls every
                                             connection.subscriptions[...] unsub
```

The probe and the first subscription happen once per page load (the `_probed` and `_eventUnsubscribe` guards in `src/core/services/IntegrationService.js`). After a lost connection (a Home Assistant restart, for example) `IntegrationService` subscribes again itself on the connection's `ready` event, retrying until `lcards/info` answers: the page often reconnects before the integration has registered its commands, and `home-assistant-js-websocket`'s own resubscribe tries once and drops a failure (#426), so the subscription is made with `{ resubscribe: false }`. Unloading the config entry does not touch existing subscriptions: `ws_subscribe` is registered in `async_setup()` and stays.

---

## Support and Diagnostics

One collector, two consumers: `async_collect_backend_diagnostics(hass)` in `support.py` serves both the `lcards/diagnostics` WebSocket command (admin) and Home Assistant's **Download diagnostics** for the config entry (`diagnostics.py`, `async_get_config_entry_diagnostics`; Home Assistant adds its own system information to that file). It reports environment facts only; stored data is reported as counts, never contents.

| Field | Content |
|---|---|
| `versions` | `integration` (`DOMAIN_VERSION`), `home_assistant`, `min_home_assistant` (`"2026.11"`) |
| `safe_mode`, `recovery_mode` | from `hass.config` |
| `resources` | Lovelace resource `mode`, and only the LCARdS and card-mod `entries` (`url`, `type`, `legacy`), `lcards_count`, `legacy_lcards` (an entry on the old `/hacsfiles/lcards/` or `/local/community/lcards/` path), `card_mod` |
| `extra_module_urls` | `frontend: extra_module_url` entries, minus LCARdS's own URL |
| `card_mod_in_extra_module_url` | whether one of those is card-mod |
| `components` | whether `uix`, `hacs` and `card_mod` are loaded |
| `config_entry` | `present`, `options` |
| `storage` | `schema_version`, `key_count` |

**Welcome tab health check.** The config panel's Welcome tab (`src/panels/components/lcards-about-tab.js`, Support and system info section) calls `buildSupportReport()` (`src/utils/support-info.js`). `collectSupportInfo()` waits for the `lcards/info` probe, gathers browser-side facts (versions, capabilities, options, theme, UIX and card-mod detection, recent log entries) and, for admins, the `lcards/diagnostics` result; a non-admin, or an `unauthorized` reply, gives `backend.status: 'admin_required'`. `evaluateSupportChecks()` (`src/utils/support-info-format.js`) turns that into checks:

| Check `id` | Uses the backend facts? | Flags |
|---|---|---|
| `ha_version` | no (`hass.config.version`) | Home Assistant older than 2026.11 (error) |
| `integration` / `version_match` | no (`lcards/info`) | integration not responding (error); frontend and integration versions differ (warn: hard refresh) |
| `safe_mode` | `safe_mode`, `recovery_mode` | safe or recovery mode (warn) |
| `styling` | `components`, `resources.card_mod`, `card_mod_in_extra_module_url` | UIX and card-mod together (error), card-mod (warn), HA-LCARS without UIX (warn) |
| `extra_module_url` | `extra_module_urls` | card-mod left in `extra_module_url` (warn) |
| `layout_card` | `resources.entries` | `custom:layout-card` installed (info) |
| `resources` | `resources` | a legacy LCARdS resource, or more than one LCARdS resource (warn) |
| `backend` | status | backend checks skipped (needs an admin) or unavailable (info) |
| `ha_lcars` | no | HA-LCARS theme active or not (info) |

The tab can copy the report as Markdown or open a prefilled GitHub issue (`openIssueForReport()`); the console has the same through `window.lcards.support.collect/report/copy/openIssue` (`src/lcards-main.js:142-147`). The user-facing side is described in [Troubleshooting](/getting-started/getting-help).

---

## Build and Dev Workflow

Use `npm run build` for every build, development included. It runs the validators first (doc examples, schema descriptions, em dashes, "Home Assistant" naming, CSS variables, Home Assistant compatibility lint, `tsc`), then `scripts/set-version.js` (copies `package.json`'s version into `manifest.json` as Home Assistant CalVer and into `const.py` in full), `vite build --mode integration`, `scripts/copy-assets.js` and `scripts/generate-third-party-notices.js`. `npm run build:integration` is the last three steps only, for CI and the release workflow.

Output in `custom_components/lcards/`:

```
lcards.js, lcards.js.br, lcards.js.gz, lcards.js.map   loader stub
chunks/*.js (+ .br, .gz, .map)                         main chunk and lazy chunks
fonts/ msd/ sounds/ images/ models/                    from src/assets/ (copy-assets.js)
THIRD_PARTY_NOTICES.txt                                licence notices
```

In the devcontainer `custom_components/lcards/` is bind-mounted into Home Assistant, so a build is live after a hard refresh (Ctrl+Shift+R, see [Bundle and loading](#bundle-and-loading)). Python changes need a Home Assistant restart. The maintainer runbook for every script and workflow is `COOKBOOK.md` in the repository root.

---

## CI and Release Pipeline

`.github/workflows/validate-integration.yml` runs on pushes and pull requests to `main`, `dev` and `develop`, nightly, and as the release gate: the CSS variable validator, the strict doc-example validator, the schema description and em-dash checks, `npm test`, `npm run typecheck`, `npm run test:browser` on a `build:integration` bundle, and a plain build. `.github/workflows/release.yml` is started by hand (`workflow_dispatch`): `main` gives a stable release, any other branch a pre-release (overridable).

1. Runs the validate workflow first.
2. Reads the version from `package.json` and exports the release notes from `doc/releases/<version>.md` (`scripts/release-notes.mjs export`) as the release body, with links to the schema and skill assets. A stable release fails without the page or while it is still `status: testing`; a pre-release without a page gets GitHub's generated notes only. This runs before tagging, so a failed check leaves no tag.
3. Creates and pushes the tag if it does not exist.
4. Stamps the version: `manifest.json` gets Home Assistant CalVer (suffix stripped, no leading zero in the month), `const.py` the full string.
5. `npm run build:integration` with `LCARDS_SOURCEMAP=hidden` for stable releases (maps written, not referenced) and linked maps for pre-releases, then checks the output: `lcards.js` and its `.br`/`.gz`, compressed chunks, the main chunk, `THIRD_PARTY_NOTICES.txt`, and the `fonts`, `msd` and `sounds` folders.
6. Zips `custom_components/lcards/` as `lcards.zip` (without `__pycache__`, `*.pyc`, and for stable releases without `*.map`; it fails if a stable zip holds a map or a stable file still points at one).
7. Builds `lcards-schema.json`, `lcards-schema.zip`, `lcards-validate.mjs`, `lcards-skill.zip` and `lcards-plugin.zip`, and creates the GitHub release with all six files. The unpacked plugin in `plugins/lcards/` (the repo-root marketplace that claude.ai reads from `main`) is not built here: the release steps rebuild it after the stable bump (`npm run plugin:tree`), so it arrives on `main` with the release pull request.
8. For a stable release, archives that version's docs (`docs.yml`, `/v/<version>/`).

HACS downloads `lcards.zip` and unpacks it into `custom_components/lcards/`.
