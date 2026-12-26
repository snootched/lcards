---
paths:
  - "custom_components/lcards/**"
---

# LCARdS Integration (Python) Rules

The Home Assistant custom integration in `custom_components/lcards/`: it serves the bundle, the asset folders and the user folder, and owns storage, WebSocket commands, services and the media source. Architecture: `doc/architecture/ha-integration.md` (keep it current when a module changes).

## Modules

- `__init__.py` setup and options; `frontend.py` static paths (`/lcards/` cached, `/lcards-user/` uncached) and the resource; `websocket_api.py` the `lcards/*` commands; `services.py` + `services.yaml` the `lcards.*` actions; `storage.py` persisted data; `media_source.py` the LCARdS media folder (bundled roots, My models, My fonts); `config_flow.py`, `diagnostics.py`, `support.py`.
- Pure logic with no Home Assistant imports lives in its own module (`device_access.py`, `palette.py`) so node tests can run it in `python3` (`tests/support/device-access.test.js`, `palette.test.js`; skipped without python3). Put new decision logic there too, not inside a handler.
- `weather_layers/` is the weather layer package (catalogue, fetch schedule, frame cache, endpoint views, `lcards/weather/*` commands): `doc/architecture/ha-integration.md#weather-layers`. Decisions go in `policy.py` and file work in `cache.py` (both pure, `tests/support/weather-policy.test.js`); a user layer's address is fetched only through `async_get_guarded()` on the guarded session (`manager._send()` chooses), never the shared one; nothing from Home Assistant is imported at the top of `__init__.py`. Check the manager without a restart with `docker exec -i -w /workspaces/homeassistant-core/config <container> python3 - < tests/ha/weather_smoke.py`. Tests never contact a provider: the Home Assistant suite points test layers at `tests/ha/weather-fixture.mjs` through `lcards_weather_dev.json` in the config folder.
- After a build the folder also holds generated, gitignored files (`lcards.js`, `chunks/`, the asset folders, `THIRD_PARTY_NOTICES.txt`): never edit them; edit `src/` and `src/assets/`.

## Conventions

- **Version:** `package.json` is the only source. `npm run build` (`scripts/set-version.js`) writes `manifest.json` (CalVer, no `-dev` suffix) and `const.py` `DOMAIN_VERSION`; never edit them by hand.
- **Minimum Home Assistant** is in three places that must agree: `const.py` `MIN_HA_VERSION`, `hacs.json` and `src/utils/support-info-format.js` (`tests/support/min-ha-version.test.js`).
- **WebSocket commands:** `@websocket_api.websocket_command` with a voluptuous schema, listed in `async_setup_ws()`. Admin-only commands call `_require_admin(connection, msg)` first; errors go back with `connection.send_error(msg["id"], code, message)`. A new capability the frontend feature-detects goes in `lcards/info` `capabilities`.
- **Text:** `services.yaml`, `strings.json` and `translations/en.json` say "Home Assistant" in full (`tests/docs/home-assistant-name.test.js`) and use no em dashes; `doc/configuration/ha-actions.md` documents every service in `services.yaml` (`tests/docs/llms-txt.test.js`).
- **User folder:** files users add (`www/lcards/models/`, `www/lcards/fonts/`) are outside `custom_components/` so HACS updates never touch them; the integration creates the folders at start. The only writes into them are the font manager's admin upload and delete (`font_views.py`, `lcards/fonts/delete`), always through `fonts.safe_file_name()` / `fonts.inside()`.
- **Fonts:** the record rules live in `fonts.py` and are mirrored in `src/utils/font-settings.js`; change both together (`tests/support/fonts.test.js` runs the same cases on each).
- **No linter or pytest.** CI runs hassfest, the HACS action and CodeQL (Python) on the integration (`.github/workflows/validate-integration.yml`, `codeql.yml`). WebSocket and service wiring is tested against the dev Home Assistant in Layer C (`tests/ha/`, `npm run test:ha`).
- Python changes need a Home Assistant restart to load; the dev container bind-mounts this folder.
