---
paths:
  - "tests/**"
  - "playwright*.js"
  - "scripts/lib/browser-test-select.js"
---

# LCARdS Testing Rules

The commands are in CLAUDE.md ("Build workflow"); every npm script and layer is in `COOKBOOK.md`. This file is how the layers work.

## Node (`npm test`)

- node:test suites under `tests/`: `charts`, `core`, `data-grid`, `docs`, `editor`, `ha-compat`, `layout`, `msd`, `routing`, `support`, `tablet`. (`tests/browser`, `tests/docs-site`, `tests/ha` are Playwright.)
- The `test*` scripts preload `tests/setup/browser-shims.js` (`window`, `__LCARDS_VERSION__`, `requestAnimationFrame`) and `tests/setup/vite-imports.js` (Vite-style `?raw` and `.json` imports for `src/`).
- One file: `node --no-maglev --import ./tests/setup/browser-shims.js --import ./tests/setup/vite-imports.js --test <file>`. Never `node --test` with no file: it also picks up `tools/` scripts.
- `--no-maglev` (on every node script that runs the config checker) keeps V8's Maglev compiler off ajv's huge generated validators; without it the `astro-starters` and `demo-dashboard` tests reach about 10 GB and get killed.
- Helpers: `tests/helpers/fake-hass.js` (browser-safe fake `hass`, service-call spy, scripted connection), `tests/helpers/jsdom-env.js` (a jsdom `document`/window, e.g. for a headless `lcardsCore.initialize()`), `tests/helpers/card-env.js` (shared with the docs demos).
- Python logic in pure modules is tested from node in `python3` (`tests/support/`); see `.claude/rules/integration.md`.

## Browser, Layer A and B (`tests/browser/`)

- Run `npm run build` first: the specs use the built bundle. `tests/browser/serve.mjs` serves `custom_components/lcards/` at `/lcards/`; `tests/browser/www/harness.html?case=<fixture>` mounts one card from `tests/browser/fixtures/<fixture>.yaml`.
- The harness deep-freezes each config as Home Assistant does, so in-place config mutation fails in tests too.
- `window.__setState(id, state)` pushes a state change (new hass snapshot plus `state_changed`); `window.__reconfigure(config)` calls `setConfig` on the live card.
- Cards that size to 100% (charts) need a definite height: `mountCase(page, name, { height: '300' })`.
- Visual tests pin `now=` (sample values follow the time of day) and `seed=` (randomness reseeded before mount). After an intended change: `--update-snapshots=all` (the plain flag keeps baselines within tolerance).
- Always `--workers=2` locally (the machine runs the dev Home Assistant too); one heavy run at a time.
- `npm run test:browser:changed` picks specs from the changed files (`scripts/lib/browser-test-select.js`). A new spec belongs to an area in `AREAS`, `FULL_ONLY` or `ALWAYS` there, or `tests/core/browser-test-select.test.js` fails.
- WebKit (`webkit` project, `npm run test:webkit`) runs the tests tagged `{ tag: '@webkit' }`. Tag a test that checks layout or paint where engines can differ. WebKit bugs are often paint-only (#435: the DOM box was right, the pixels were not), so check pixels: `msd-control-paint.spec.js` compares painted pixels with an element's box. Mark a known WebKit bug with `test.fail(browserName === 'webkit', '#issue')` so its fix shows up. CDP (`newCDPSession`) is Chromium-only. The tagged tests run in CI (the `webkit` job); locally on Manjaro run `npm run test:webkit:setup` once. WebKit is slower to lay out: wait for a layout to hold still over time, not for one equal read.
- Full-run-only failures that pass alone are usually machine load; re-run the spec before chasing them.
- **Astrometrics specs always run on their own locally** (`tests/browser/astro*.spec.js`, WebGL): in a shared run they fail almost every time from load. A local full run is two runs, one after the other: everything else with `--workers=2` (`npx playwright test --project=component --workers=2 $(ls tests/browser/*.spec.js | grep -v '/astro')`), then the astrometrics specs alone with `--workers=1` (`npx playwright test --project=component --workers=1 tests/browser/astro`). CI splits them the same way: `BROWSER_SET=main` on the four shards, `BROWSER_SET=astro` in a job of its own on one worker (2026-12-13).
- **On CI every Playwright job retries a failure twice** and lists the tests that passed only on a retry (flaky) in the job summary and as warnings (`tests/browser/flaky-reporter.mjs`). A flaky entry is a test to look at, not to ignore.

## Real Home Assistant, Layer C (`tests/ha/`)

- `npm run test:ha` drives the dev Home Assistant at `localhost:8123` with a long-lived token in `$HA_TOKEN` or `.ha-token` (gitignored). The config pins one worker (shared state): never pass `--workers`.
- It creates only `lcards_test_*` helpers and the `lcards-test` dashboard (`tests/ha/dashboard.yaml`); helpers and labels come from `tests/ha/ha-client.mjs`.
- The wall tablet in the lab watches the same Home Assistant: odd tablet behaviour during a run is the tests. After a stopped run, clear any alert mode it left.
- **Every open page of that Home Assistant hears the run too**, and it cannot be made silent on a shared server: a browser left open on a dashboard logs what the tests broadcast (`places.spec.js` deletes and restores the stored places, so an open console rebuilds its scene and warns `point ... has no position`; `split-chart: no chart with id 'lcards_test_split'`; alert modes and sounds). Read a console log taken during a run with that in mind (2026-12-31: 208 such warnings were chased as a load problem).
- A Home Assistant restart drops the demo's own states (`ensureDemoTrackers`, `ensureDemoGeo`: `demo:push` makes them): until then the demo consoles warn `Entity ... not found`. `console-quiet.spec.js` makes the trackers first and then expects no LCARdS warning.
- Pages opened by a spec share one LCARdS device id (`storageState` in `playwright.ha.config.js`); a spec that needs its own sets `lcards_device_id` itself. Picture scripts share `TOOLS_DEVICE_ID` (`scripts/lib/ha-browser.mjs`). The teardown removes identity-only headless records of the run. Never open the dev Home Assistant from a new profile without one of these: each left a device record (4,832 by 2026-12-31).
- Python changes need a Home Assistant restart before Layer C sees them.

## Docs site (`tests/docs-site/`)

- `npm run test:docs` runs on the built site (`npm run docs:build` first) and the dev server; GPU-heavy astrometrics tests are tagged `@gpu` and skipped on CI.
- Docs demos and how they mount: `.claude/rules/docs-site.md`.
