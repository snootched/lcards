---
paths:
  - "doc/**"
  - "demo/**"
  - "scripts/dashboard-shots.mjs"
  - "scripts/lib/demo-dashboard.js"
---

# LCARdS Docs Site and Demo Boards Rules

User docs pages are written with the `lcards-docs-writer` project skill; release pages follow `.claude/rules/releases.md`. This file is how the site, its live demos and the demo boards work.

## Live demos

- Live demos (`doc/.vitepress/theme/CardDemo.vue`) mount the real cards from the production bundle at `/lcards/`. `npm run docs:build` copies it into `doc/public/lcards/` (gitignored); the dev server (`docs:serve`) serves `/lcards/` straight from `custom_components/lcards/` (a middleware in `doc/.vitepress/config.mts`), so `npm run build` refreshes it.
- Load the bundle with a module `<script>` tag, never `import()`: the Vite dev server rejects imports from `public/`.
- Every ` ```yaml live ` block for button, elbow, slider, select menu and MSD renders a real card; an alert overlay block shows on the Alert Studio's mock screen (`lcards-alert-preview`, `window.lcards.loadAlertPreview()`). A new card type needs an entry in `LIVE_DEMOS` (`config.mts`) and CardDemo.
- Starters are in `doc/.vitepress/theme/card-demo-starters.js`. `<CardGallery set="..." />` (`CardGallery.vue`) renders one real card per option value from the sets in `card-demo-galleries.js`. Both share `card-demo-runtime.js` (bundle loader, sample hass, sizing: sections-grid rows, at least 3 for an elbow); the harness and demos share `tests/helpers/card-env.js`.
- `tests/docs/card-demo-starters.test.js` schema-checks every starter and gallery tile. Look at a screenshot of any new gallery: the tests check that cards render, not that they look right.
- ` ```yaml lab ` blocks (processor reference page) render `ProcessorLab.vue` over sample history with `src/core/data-sources/processor-preview.js` (pure, lazy-import only); `tests/docs/processor-lab.test.js` runs every lab block in node.

## Versioned site

- `DOCS_BASE` (`/`, `/dev/`, `/v/<version>/`) sets the VitePress base per channel. Docs components never hardcode root-absolute paths: use `withBase()` / `import.meta.env.BASE_URL` (`scripts/check-docs-base.js` fails the build otherwise).
- `.github/workflows/docs.yml` and `scripts/docs-deploy.mjs` publish each channel into the `gh-pages` tree; `theme/VersionSwitcher.vue` and `VersionBanner.vue` read `/versions.json`. The root `lcards/` asset folders are shared by every channel (see the script's header for retired and refreshed files).
- `npm run docs:build` fails on a link to a missing `#anchor` (`scripts/check-doc-anchors.js`).

## Demo boards

- `lcards-demo`, `lcards-demo-2` and `lcards-demo-3` (development, split by topic in `BOARDS`: Home Assistant saves a board in one WebSocket message of at most 4 MiB) and `lcards-demo-public` (users) are built from `demo/views/*.yaml` (one view per feature, LCARdS cards only) and `demo/order.yaml` (release groups, each view's header text and `public` flag) by `npm run demo:push`; headers and the index come from `scripts/lib/demo-dashboard.js`.
- Views are kept, never overwritten; `tests/docs/demo-dashboard.test.js` validates them offline. They use only `lcards_test_*` helpers and `sensor.desk_sensor_temperature`.
- The docs page `getting-started/live-demo` (`DemoBoard.vue`) shows every release's public views by topic. `order.yaml` entries `file: gallery/<name>` put a gallery dashboard on both boards and the page without copies.

## Dashboard gallery

- `doc/gallery/dashboards/*.yaml` (page `doc/getting-started/dashboard-gallery.md`) is built with `scripts/dashboard-shots.mjs`: validate, push to the hidden `lcards-gallery` dashboard, screenshot (`npm run gallery:shots`). Use it to see any dashboard YAML render in the dev Home Assistant.
- Gallery dashboards use only `lcards_test_*` helpers (`GALLERY_HELPERS` in `tests/ha/ha-client.mjs`) and `sensor.desk_sensor_temperature`; `tests/docs/dashboard-gallery.test.js` enforces it.
