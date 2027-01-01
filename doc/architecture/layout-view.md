# Layout View and Layout Card

LCARdS has one CSS Grid layout engine with three front ends:

- **The layout view** (`custom:lcards-layout-view`, `src/views/lcards-layout-view.js`): a Lovelace view type (a `LovelaceViewElement`) that renders the grid for a whole view and has an in-view WYSIWYG editor in dashboard edit mode.
- **The layout card** (`custom:lcards-layout-card`, `src/cards/lcards-layout-card.js`): the same grid as a card, to nest a sub-grid in one area of a view (or in any view or stack). It is read-only on the dashboard.
- **The Layout Studio** (`src/editor/dialogs/lcards-layout-studio-dialog.js`): the full-screen dialog the layout card's GUI editor opens, with a live preview and the same grid editor on a large canvas.

This page covers how they are built and the non-obvious constraints behind the design. The user docs are [Layout View](../cards/layout-view/) and [Layout Card](../cards/layout-card/); the [Shell Strategy](shell-strategy.md) generates a whole dashboard on top of both.

The view and the shared pieces live in `src/views/`:

| File | Role |
|------|------|
| `lcards-layout-view.js` | The view element: renders the grid, mounts Home Assistant cards, owns config and persistence, manages the editor overlay. |
| `lcards-grid-edit-overlay.js` | The editor chrome (Layout mode): track handles, headers, area overlays, toolbars, settings panels. A lazy chunk: the view imports it on first edit, the studio imports it with itself. |
| `layout-edit-chrome.js` | Shared edit-mode chrome for the view and the overlay: mdi icon paths, the toolbar strip and panel styles, the Layout / Cards toggle, the dock width and breakpoint. |
| `layout-grid-utils.js` | Pure, DOM-free functions: track-list parsing and serialising, 2D area manipulation, area-settings reconciliation. |
| `layout-render.js` | Shared render helpers (`buildGridStyle`, `applyCardPlacement`, `applyGridItemHeight`, `renderAreaSurfaces`, `measureGridFrame`, `resolveColorValue`) used by the view, the card and the studio. |
| `layout-edit-dialogs.js` | Shared `ha-dialog` helpers: confirm (destructive actions), info and prompt. |

The card side:

| File | Role |
|------|------|
| `cards/lcards-layout-card.js` | Container card (a plain `LitElement`, not an `LCARdSCard`): renders the same grid, builds its own children as `hui-card` wrappers (so native Visibility works) and passes `hass` down. Read-only on the dashboard. |
| `cards/schemas/layout-card-schema.js` | The card's JSON Schema (registered by `LCARdSLayoutCard.registerSchema()`; also the studio's YAML tab schema). |
| `editor/cards/lcards-layout-card-editor.js` | The card's GUI editor: a thin launcher that shows a summary and opens the Layout Studio, then relays the studio's `config-changed` to Home Assistant. |
| `editor/dialogs/lcards-layout-studio-dialog.js` | The full-screen studio: one live preview card plus one grid overlay on a large canvas, a Layout tab (global and per-area settings), a tab per card (inline `hui-card-element-editor` plus placement) and a YAML tab. |

---

## Component model

```mermaid
graph TB
    subgraph View["lcards-layout-view (LovelaceViewElement)"]
        Grid["#grid-root\nreal CSS grid + mounted cards"]
        Surfaces["area surfaces\n(layout.areas backings)"]
        Save["_saveViewConfig\nserialized lovelace save"]
    end
    subgraph Overlay["lcards-grid-edit-overlay (Layout mode)"]
        Ghost["#ghost-grid\n(measurement source)"]
        Chrome["headers · handles · area overlays · panels"]
    end
    HA["Home Assistant: lovelace, hass, pre-built hui-card elements"]

    HA -->|"set lovelace / hass / cards"| View
    View -->|"import() on first edit, then createElement + properties"| Overlay
    Overlay -->|"grid-state-changed, grid-preview-changed,<br/>area-settings-changed, area-renamed, area-cards-changed,<br/>add-card-to-area, layout-settings-changed,<br/>switch-to-cards-mode, dock-changed"| View
    View --> Save -->|"lovelace.saveConfig"| HA

    style View fill:#1c3c55,stroke:#37a6d1,color:#eee
    style Overlay fill:#2f3749,stroke:#52596e,color:#eee
```

The view holds the parsed grid state (`_columns`, `_rows`, `_areas`, `_gap`) and the raw `_config`. The overlay is **stateless about persistence**: it edits a copy of the grid passed in as properties and emits events; the view is the single writer.

---

## Imperative overlay creation (scoped-registry constraint)

The view does **not** put `<lcards-grid-edit-overlay>` in its Lit template. Home Assistant builds custom view elements through a *scoped* custom-element registry (`create-view-element.ts`). A globally-registered element nested via a Lit template tag inside that view throws:

> `Failed to construct 'HTMLElement': This instance is already constructed`

So `_syncEditOverlay()` (called from `updated()`) starts `import('./lcards-grid-edit-overlay.js')` (the overlay and the editor components it uses are a lazy chunk, which keeps them out of the main chunk's size budget), creates the overlay with `document.createElement('lcards-grid-edit-overlay')` (the **global** registry; the element upgrades when its definition arrives and keeps the properties set before then), wires events with `addEventListener`, sets state via properties, and appends it to `renderRoot`. It is removed when leaving Layout mode and on disconnect.

The **layout card** uses the same imperative pattern, but inside the **Layout Studio** dialog rather than Home Assistant's cramped card-edit dialog: the studio creates a single preview card *and* a single grid overlay via `document.createElement` on a large canvas. Because the studio owns one of each for its lifetime (and is destroyed on close), the duplicate-overlay/alignment problems of in-dialog editing don't arise. Editing needs **no edit-mode detection** and no nested-path `saveConfig`; overlay events update the studio's working config, and **Save** fires one `config-changed`, which the card's GUI editor relays to Home Assistant (see [The Layout Studio](#the-layout-studio)).

---

## The ghost-grid measurement pattern

The editor chrome is **not** laid out with CSS grid. Instead the overlay renders a transparent `#ghost-grid` with the same `grid-template-*`, and after each render `_measure()` (in a `requestAnimationFrame`) calls `getBoundingClientRect()` on every ghost cell to build `_cells[r][c]` pixel rects. All chrome (column/row headers, resize handles, area overlays, cell targets, popovers) is then **positioned absolutely** from those measurements via `_positionElements()`.

This avoids the offset bug that occurs when header/ruler tracks consume grid space. A `ResizeObserver` on the overlay re-measures whenever the view resizes (e.g. the Home Assistant sidebar expands/collapses), keeping the chrome aligned with the real grid.

### Header gutter

In edit mode the grid reserves room for the editor chrome so it never covers cards: `buildGridStyle(..., { editMode })` pads `#grid-root` by `editReserve(mode)` (`layout-grid-utils.js`): `EDIT_BAR_HEIGHT` (48px) on top for the toolbar strip in both modes, plus `GRID_EDIT_GUTTER` (28px) on top and left in Layout mode for the column/row headers. The view passes its edit sub-mode; the layout card passes `'grid'` while the Layout Studio sets `editing`. `_applyVisibilityRowHeights()` subtracts the grid's padding before sizing `fr` rows.

The overlay's ghost grid starts where the real grid's first cell starts: the parent calls `measureGridFrame(grid, overlay)` (`layout-render.js`), which returns the resolved px tracks (`measureColumns` / `measureRows`) and the first cell's offset (`measureOffset`, covering the reserve, `padding`, `margin` and border). Headers are positioned in the gutter (`cell.top - GUTTER`), so they cannot overlap area controls.

### Stacking order and hit targets

The overlay keeps one z-index scale (`Z` at the top of the file): cell targets < area tiles < resize segments < headers < gutter resize segment < area grips < selection / area preview < toolbar < dock and popups < drag chip. Resize handles are split into one segment per cell along a boundary plus one in the gutter (inserting a track is in the track menu, so nothing covers the handle); a segment whose two cells belong to the same area is hidden, so the middle of a spanning area stays the area. Menus (`ha-dropdown`) render in the top layer, so the host's `overflow: hidden` never clips them; `ha-dropdown` is `display: contents`, so the trigger `ha-icon-button` is what gets positioned.

### Docked inspector

Grid settings, a track's settings and an area's settings share one `.edit-dock` (`editDockStyles` in `layout-edit-chrome.js`): `_openDock({ settings | track | area })` shows one subject and replaces any other; while it shows an area it follows `_selectArea()`. The overlay fires `dock-changed` (`{ open }`) when it opens or closes. The view sets its `dock-open` attribute (`:host([dock-open])` pads the host by `EDIT_DOCK_WIDTH`, so `#grid-root` narrows) and the layout studio toggles `.dock-open` on its canvas; below `DOCK_SHEET_BREAKPOINT` the dock is a bottom sheet over the grid instead. In card mode the view shows a card's placement in its own dock (`_renderPlacementPanel`). The overlay's ResizeObserver re-measures when the grid narrows.

### Area move and resize

The selected area gets four edge grips (`_renderAreaGrips`), and its name chip is a move handle. `_areaDragStart/Move/End` hit-test cells with `_cellAtPoint`, build the target bounds (edges clamp to at least one cell; a move clamps to the grid) and validate them with `setAreaBounds()` (`layout-grid-utils.js`: frees the area's own cells, refuses overlaps with other areas). `.area-preview` shows the target, `.blocked` in the error colour. Only a drag that ends on a valid target commits (`grid-state-changed`); cards and `layout.areas` refer to the area by name, so they follow it unchanged.

### Stacked cards (card mode)

When several cards share a `grid-area`, `_placeCards()` adds a `.stack-picker` (one pill per card) to that area. The picked card (`_stackFocus[area]`, default the top one) gets a z-index above the stack's own and the others `pointer-events: none`, so its edit controls can be reached.

### Unified pointer dispatch

`connectedCallback` binds `pointermove` / `pointerup` / `pointercancel` to the overlay element (not `document`, because of shadow-DOM boundaries). Every drag captures its pointer (`setPointerCapture`), so a release outside the view still arrives and ends the drag; `pointercancel` ends any drag (a resize keeps the size reached). `_onAnyPointerMove`/`_onAnyPointerUp`/`_onAnyPointerCancel` route to whichever drag is active: track resize, header reorder, rubber-band area selection, or an area move / resize. The rubber-band hit-tests the measured cell rects (`_cellAtPoint`), so capturing on the first cell is safe; a click without a drag on an empty cell creates a one-cell area (handled in `_selUp`, since the captured pointer sends the click to the cell).

---

## Card placement & per-area surfaces

`_placeCards()` runs whenever cards or layout change. Outside Card mode it keeps cards that are already in place (`placeGridChildren()`, `layout-render.js`): Home Assistant assigns `cards` several times while it builds a view, often the same elements, and re-appending a card disconnects and reconnects it, so every LCARdS card tore down and rendered again and an MSD could stick on "Initializing MSD..." (#409). Only cards out of order move, and only cards that left are removed; Card mode wraps every card in edit controls, so it rebuilds the grid (`tests/browser/layout-view-cards.spec.js`, `tests/layout/place-grid-children.test.js`).

1. **Area surfaces** (`renderAreaSurfaces()`, from `layout-render.js`): for each entry in `layout.areas`, a non-interactive `.area-surface` div goes first (so cards paint above it by DOM order), styled by `applyAreaSurfaceStyle()`. `theme:` tokens in colors are resolved via `window.lcards.core.themeManager.resolver`.
2. **Cards**: each Home Assistant card element gets placement applied by `applyCardPlacement(gridItem, cardEl, viewLayout, cardMargin, cardOverflow, areaSettings, { cellFits })` (also from `layout-render.js`). `cellFits` comes from `cellHeightDefinite()` (`layout-grid-utils.js`): when the card's cell has a definite height (by area, or by auto-placement order in a grid without areas; lengths, `clamp()` / `calc()` / `minmax()` of lengths, and `fr` / `%` in a grid of definite height), the grid item gets `data-lcards-cell-fits` and an LCARdS button or slider in it follows the cell instead of its preset's minimum height (`inFittedCell()`). Rows are indexed per grid track (`expandTracks()` expands `repeat(N, ...)`; the visibility collapse uses it too). `inFittedCell()` also accepts a Home Assistant sections grid cell with a number of rows (`div.card.fit-rows`, through `hui-card` and `hui-card-edit-mode`). A layout card with a % height counts as definite when its own grid item is marked, and re-places its children when that mark changes. `applyGridItemHeight()` forwards a card's own `height` to the grid item.

**Precedence:** global (`card_margin` / `card_overflow`) → per-area (`layout.areas[name]`) → per-card (`view_layout`). Grid placement and alignment land on the *grid item* (the card, or its edit-mode wrapper); `overflow` lands on the card so content clips regardless of the wrapper.

In edit mode every card element is `inert` (as Home Assistant does in its own views), so a click never runs a card's tap action. In Card mode each card is wrapped in a `.card-edit-wrap` (the grid item, `isolation: isolate`) with Home Assistant's `hui-card-edit-mode` controls rendered by `_renderCardControls()`: the whole card is the edit target (scrim + pencil, `ll-edit-card`), and a ⋮ `ha-dropdown` offers Edit, Placement & spacing and Delete (`ll-delete-card`, so Home Assistant shows its *Undo* toast). Controls show on hover, focus, or a first tap on touch screens (`_onDocPointerDown`). Empty areas get an **Add card** placeholder.

Every edit is a `lovelace.saveConfig`, and Home Assistant's `hui-root` commits each config change to its undo stack, so the dashboard toolbar's Undo / Redo covers the view's edits. Multi-key changes (alignment, overflow, per-area settings) are sent as one patch, so each is one save and one undo step.

Saves are serialized by `_saveViewConfig()`, which also waits for the previous config change's `lovelace_updated` event before saving (`_waitForSaveEvent()`, 2s fallback) and merges saves requested in the same tick. Home Assistant's panel ignores only **one** update event per `saveConfig` (a boolean flag); two saves before the first event arrives make the second event look external, and Home Assistant shows "Dashboard updated in another session". The classic trigger is saving from the `lovelace` setter right after Home Assistant saved a card (adding `grid-area` to a new card, restoring a stripped `view_layout`).

Cards are **always placed**; per-card visibility is not the view's concern. Home Assistant hands the view `hui-card` wrappers, which evaluate each card's native **Visibility** conditions and hide themselves reactively. The view therefore implements no `view_layout.show` handling (unlike upstream layout-card, whose card mode bypasses the `hui-card` wrapper).

---

## Entrance

`layout.entrance` (`src/views/layout-entrance.js`, shared by the view and the layout card) plays the grid cells' entrance when the layout is shown.

- **When:** `connectedCallback()` arms a `LayoutEntrance` (a view switch disconnects and reconnects the view, and a card with it); the next placement runs it. The view runs only once every configured card is in the grid (Home Assistant hands cards over in steps, #409), so a late card can't pop in. Edit mode, a card in a dashboard edit preview and reduced motion play nothing; `when: first` plays once per host element per page load.
- **Groups:** the grid items (cards, and area surfaces, which carry `data-area`) are grouped by `grid-area`; a card without one is its own group. A group's own `entrance` (area settings, merged with a card's `view_layout.entrance`) gives it an explicit `order` or `skip`.
- **Order:** `orderEntranceGroups()` is pure (`tests/layout/layout-entrance.test.js`): rows or columns with a 4 px tolerance, `outward` by distance from the grid centre or a named area, `random`; numbered groups first.
- **Playing:** every group's elements are hidden with `visibility` and `opacity` synchronously (opacity because a descendant can set `visibility: visible`: Home Assistant's light card ring did) (before the next paint); the next frame measures each group's box once, then each group is shown and the next one scheduled `step` ms after it started (chained, so a busy main thread delays the sequence instead of bunching it); each group and plays the entrance preset through `window.lcards.anim.animateElement`. `ENTRANCE_PRESETS` maps each name to a card animation preset with entrance defaults (from hidden to shown, once); each anime.js instance is reverted when it ends, so the cell is left exactly as it was. Disconnect, edit mode or a new run cancels it and shows everything.
- **A layout inside, with its own entrance (2027-01-01):** a grid item that is, or wraps, a layout card whose `layout.entrance` is set (`ownEntranceIn()`) is not played on by the layout above. `run()` holds that card's entrance before the next paint (`holdEntrance()`: it cancels one that started and makes `_runEntrance()` wait), shows the item at its group's turn and lets the card go (`releaseEntrance(true)`, which is `shownAgain()`), so the card's cells come on with its own effect from then; a group that only holds such cards settles at once. An entrance that stops early lets its held cards go without playing (`releaseEntrance(false)`), and a card that leaves the page drops the hold. A skipped group holds nothing: its layout card plays by itself. This is how a console comes on piece after piece: the weather console starter gives every piece its own layout entrance (`withEntrances()` in `src/core/layout-starters/console-weather.js`), numbers the view's cells (the large parts first) and skips the rest. `playEntrance(entrance, only)` plays a given entrance, on the cards of the given ids alone: the Layout Studio's play button of a piece. Tests: `tests/browser/layout-entrance.spec.js`.
- **What is heavy waits (2027-01-01):** `entrancesOver(el, maxMs)` resolves once no entrance is to come above `el` (`LayoutEntrance.toCome()`: armed with an effect, where it is seen) and none plays on the page, at most 3 s later; with nothing to come it resolves at once. The astrometrics card awaits it at the top of `_startScene()`: a scene is about a second and a half of work on the main thread (one block of 410 to 570 ms to build it, then two or three first frames of 250 to 390 ms), and an entrance that played through it stuttered (on the weather console the entrance ran from 1.5 to 4.5 s with eight to ten frames of 170 to 570 ms inside; now from about 1.8 to 2.6 s with none, and the globe is there about a second later). Test: `tests/browser/astro-entrance.spec.js`.
- **Editing:** `renderEntranceSettings()` (`layout-entrance-settings.js`) is the one section for the grid edit overlay's Grid settings and the Layout Studio's Layout tab; its collapsed **Effect options** renders `ENTRANCE_OPTION_FIELDS[preset]` (a hand-picked subset of each preset's params: no loops, nothing that ends the cell hidden), showing the entrance default over the preset's schema default, saving only changed values in `params` (another effect clears them); Play sends `play-entrance` (view) or calls `playEntrance()` on the studio's preview card. Area settings have order and skip. The section's **Entrance order** list (`lcards-entrance-area-order.js`, lazy with both editors) lists every area and every card outside an area in play order (`entranceList()` in `layout-entrance-areas.js`, keys: the area's name, `#<card index>`): positions from the overlay's `entranceRects()` (area cells, the card elements' boxes from the host's `getCardElements()`, so auto-placed cards are read where they are drawn), else the grid template and a card's `grid-column` / `grid-row`; explicit orders first, `random` shown in reading order, skipped last. A drag or an arrow numbers every playing item 1..N (`withEntranceOrder()`: areas in `layout.areas`, cards in `view_layout.entrance`), the eye sets `skip`, **Automatic order** removes the numbers; `entrance-order-changed` carries layout and cards to one save (the view's `_onEntranceOrderChanged`, the Studio's `_commit`). Its `area-highlight` event (`{ key, pulse }`) reaches the overlay's `highlightArea()`: an area gets `highlighted` / `pulsed`, a card a `.card-spot` ring over its box, and the overlay's `spotlight` attribute dims the areas.
- **Strategies:** the shell strategies copy their `entrance` config into the view's `layout`.

---

## The edit dock's width

The dock (`.edit-dock`, `layout-edit-chrome.js`) is `var(--lcards-edit-dock-width, 340px)` wide, and the view (`:host([dock-open])`) and the Layout Studio's canvas (`.canvas.dock-open`) leave that much room. `followDockWidth(el)` keeps the variable on the view host and the studio canvas in step with `dockWidth()` (localStorage `lcards-edit-dock-width`, clamped 280 to 720 px and 60% of the window). `renderDockResizeHandle()` is the dock's left edge: while dragging only the dock's inline width changes; on release `setDockWidth()` saves it and fires a window event, so the grid reflows once. Double-click resets, arrow keys step 20 px; hidden in the phone sheet. Tests: `tests/browser/layout-edit-dock.spec.js`.

---

## Areas as rule targets

`layout-area-targets.js` (main chunk, shared by the view and the layout card). After each placement outside edit mode (`_syncAreaTargets()`; the layout card also skips the picker, previews and the Studio), every area whose `layout.areas.<area>` has an `id` or `tags` (tags only: a generated `layout-N-area-<name>` id) is registered like a card:

- `systemsManager.registerOverlay(id, { type: 'layout-area', tags, animationScope: id })`, so the rules engine's `overlay`, `tag` and `pattern` selectors find it.
- `animationManager.onOverlayRendered(id, element, { animations: [], targets })`: the scope's element is the area surface (else its first card); `targets()` returns the area's surface and its cards, read live at play time. `playAnimation()` uses a scope's `targets` when an animation names no `target`, so one rule animation runs on every element of the area together.
- Re-registered only when the surface element changes (a placement rebuilds surfaces; `onOverlayRendered` carries running loops over); dropped on disconnect, in edit mode and when the area loses its `id`/`tags` (`destroyOverlayScope`, `unregisterOverlay`).
- Animations only: no card listens for `apply.overlays` patches on an area id.

Tests: `tests/browser/layout-area-rule.spec.js`.

---

## Collapsing rows and columns

An LCARS screen keeps its size and only changes shape inside it: a card hidden by its Visibility condition collapses its row or column to `0px` and the `fr` tracks take the space. CSS does the sizing; the view only rewrites the tracks of hidden cards (`reports/shell-collapse-plan.md`, 2026-11-15).

Until 2026-11-15 the view resolved `fr` rows in JavaScript (`_applyVisibilityRowHeights()`): it wrote every `fr` row as `0px`, measured the others and wrote the `fr` rows back as pixels, because Home Assistant's layout gave the grid no definite height. The grid has had one since 2026-11-08 (the view's `layout.height`, by default `calc(100dvh - var(--header-height, 56px))`, on the host; `#grid-root` is `100%` of it), so CSS shares the space itself. The measuring also broke any view with an `auto` row next to an `fr` row: the `auto` row grew into the space the `0px` freed and the `fr` row was left at 0 px (`tests/browser/layout-collapse.spec.js`, `tests/ha/collapse.spec.js`).

### The rule: `resolveVisibilityTracks()`

`resolveVisibilityTracks({ rows, columns, areas }, cards, editMode)` in `layout-grid-utils.js` (pure, shared with the layout card; `tests/layout/visibility-rows.test.js`) takes every placed card as `{ area, conditional, hidden, targetHeight }`:

- A row collapses to `0px` when it has a card with a Visibility condition and every card that sits in that row **alone** (its area spans one row) is hidden. Columns the same.
- A card without a condition is never hidden, so it keeps its row and column open. A card spanning several rows (columns) is ignored for them: it narrows when one collapses.
- While a row is open, a shown conditional card with a definite `targetHeight` (a layout card's `layout.height`, not `auto` or `100%`) sizes it.
- Edit mode opens every track at its configured size.
- `auto` tracks would collapse natively (a `display: none` item adds nothing); rewriting them to `0px` is harmless and keeps one rule.

The view never evaluates conditions. Home Assistant's `hui-card` owns that (since Home Assistant 2026.10 stateful conditions are evaluated by core over a `subscribe_condition` websocket subscription, and the Visibility editor rewrites `state`/`numeric_state` conditions from lovelace `entity` shape into core `entity_id` shape). The view reads the outcome: `hui-card` toggles its `hidden` attribute and fires a bubbling, composed `card-visibility-changed` event, the same signal `hui-section` uses.

### `_collectVisibilityCards()` and `_applyVisibilityTracks()`

After every placement `_collectVisibilityCards()` records each placed card's `{ area, cardEl, conditional, targetHeight }`. `_applyVisibilityTracks()` takes the active tracks (`_activeTracks()`: the editor state, with a matching `layout.mediaquery` entry's tracks, areas and gap over it), resolves them and writes `grid-template-columns`, `grid-template-rows`, `grid-template-areas` and `gap` on `#grid-root` directly (no Lit re-render).

Called from: the end of `_placeCards()`, every `updated()` (Lit wrote the configured tracks back), media query changes (`_applyMediaQueryOverrides()`), and, rAF-debounced via `_scheduleTrackUpdate()`, every `card-visibility-changed` event. Not from `set hass()`: entity updates reach it only through hui-card's event, so ordinary state changes cost nothing. There is no host `ResizeObserver` any more: nothing is measured.

Nested `hui-card`s (inside an MSD control, an `lcards-layout-card` child, or an elbow symbiont) never reach the view's listener: the enclosing top-level `hui-card` catches and stops `card-visibility-changed` from its own inner element. A layout card listens on its own host, so its children's events reach it first.

### Debugging row sizing

`scripts/lcards-layout-debug.js` is a console paste script: run it on a dashboard with a layout view (or with the view selected in the DevTools Elements panel) to print each row and column's configured track against its computed size, the cards with a Visibility condition and whether each is hidden, and unexpected `0px` tracks.

---

## Persistence & event flow

Home Assistant hands the view three inputs via setters: `hass`, `lovelace`, and `cards` (pre-built card elements). The view never pushes config to Home Assistant except through one funnel.

### Serialized saves

`_saveViewConfig()` coalesces concurrent edits into a single in-flight chain and **always rebases on the latest `lovelace.config`** at the moment each write runs. This prevents the *"Dashboard updated in another session"* error that stale-snapshot saves caused when several edits (resize commit, area create, card add) fired in quick succession.

### Card add / edit interception

Home Assistant's create-card and edit-card dialogs save **directly via `lovelace.saveConfig()`**, bypassing events. The view's `lovelace` setter diffs `prevCards` against the new cards:

- **Add** (length grew) with a pending area → injects `view_layout.grid-area` into the new card, then re-saves.
- **Edit** (same length) with a pending edit → restores `view_layout` if Home Assistant stripped it.

### Area lifecycle reconciliation

Per-area settings (`layout.areas`) are keyed by area name, so they must track renames and deletions:

- **Rename**: the overlay emits `area-renamed {from,to}` *before* `grid-state-changed`; the view migrates the key (`renameAreaSettings`) without saving, and the following grid-state save persists it.
- **Delete / track removal**: `_onGridStateChanged` prunes orphans via `pruneAreaSettings` against the current area names.

All of these route back through `_saveViewConfig`.

---

## The layout card

`LCARdSLayoutCard` (`src/cards/lcards-layout-card.js`) is a plain `LitElement` with `CARD_TYPE = 'layout-card'`, a schema, a lazy `getConfigElement()` and no `LCARdSCard` features (no rules, templates or entity subscriptions of its own; its children have theirs).

- **Children.** Home Assistant gives a *view* pre-built card elements, but not a card, so the card builds them. `setConfig()` deep-clones the config, parses the layout (`parseLayoutConfig()`) and rebuilds the children only when `cards` changed (a layout-only change re-places the existing ones). `_createChild()` prefers a `hui-card` wrapper (native Visibility, lifecycle, `preview`), falls back to `loadCardHelpers().createCardElement()`, then to a registered `custom:` element (outside Home Assistant: docs live demos and the browser test harness), and finally to `hui-error-card`.
- **A glide holds the cards at their open size.** While a track opens or closes, `LayoutAreaVisible._hold()` gives each card of the area its open size (as `height` or `width` and the same as least and most size, on the grid item) on the edge that stays (`areaWipe()`), and a clip uncovers or covers it with the track: text and charts are drawn once, not squeezed on the way. An area alone in its row and in its column moves both tracks (a list whose every row closes: its one column closes with them). It is wiped along the axis with more tracks and held across too (`cross`): the track across cannot glide from `0px` to `1fr`, the browser switches it half way, and a card that followed its cell had no width until then (the weather console's list of places opened stretched and torn, 2026-12-31). A card's own margins come off the track's size. A card the glide cannot hold (it spans several tracks, or sits in no area) follows its cell frame by frame for half a second (the card base, "Off the page, a card waits").
- **Entrance when an area opens (2026-12-31).** `LayoutAreaVisible.apply()` gathers the areas that opened (`takeOpened()`). The layout card then plays its own `layout.entrance` for the items of those areas (`_areasOpened()`), only when it does not glide its changes (`glide_changes: false`; since 2027-01-01: with the glide the area is uncovered already, and areas that swap two states of one thing, a word for another or a row lit or not, would play the effect at every change), and tells each layout card in them that it shows again (`shownAgain()`): that one plays its entrance for all its cells and tells the layout cards in its own open areas. The layout view does the same for a layout card in a drawer that opens. `_runEntrance()` does nothing while the card sits in a closed area (`_closedAbove()`): it stays armed, so an entrance is never spent where nobody sees it (a `when: first` one would have been used up by the idle build). The weather console starter uses it for its deck: when a view's tiles or its large part come on with an effect, its two pane layouts get `glide_changes: false`, and the tile layouts and the pane layout an `entrance`.
- **Built later in a closed area (2026-12-31).** A layout card that sits in a closed area of the layout above it (a drawer, a view of a deck: its grid item carries `data-lcards-area-closed`) shows nothing, so `_buildChildren()` does not build its cards then. `_settleBuild()` decides once the card is placed: it builds at once where it shows, and otherwise waits for one of two things. A `MutationObserver` on the closed grid item sees the area open; and the card joins `buildLater`, a queue worked through in idle turns (`requestIdleCallback`, first after 1.2 s without a new card joining). A turn is one step of one card (`_buildStep()`): the first makes its card elements, each one after places three more of them in the grid (`_placeUpTo`), where they build what they hold. So a drawer is ready before it is first opened, no frame of the load is spent on it, and no frame is long while the rest comes in (a whole drawer at once was a frame of half a second). The closed area is looked for through every layout above (`_closedAbove()`), so a layout card in an open area of a closed drawer waits too. An area that opens while its cards still come in gets the rest at once (`_finishBuild()`). `preview` or `editing` builds at once: every area is open then. Measured on the world weather console: 644 cards, 40 on the screen at load, the rest in drawers. Code that reads `_cardElements` must expect it empty for a while. A card that Home Assistant built itself (a view's own cards) is not held back: only what a layout card builds.
- **Off the page while its area is closed (2027-01-01).** Home Assistant takes a view off the page and puts it back (another view and back, a lost connection), and every card in it connects again: it registers for rules, resolves its style and draws. On a console of drawers three cards in four did that for nobody to see (the world weather console: 778 cards, 173 showing), and it was most of the pause before a view is drawn again. So a layout card that leaves the page while it sits in a closed area takes its cards out of its grid (`_parkCards()` in `disconnectedCallback()`: the closed marks of the layout above are still there then). The cards stay made (`_cardElements`); with `_placeUpTo = 0` they count as built and not placed, so the return goes the way of the first build: placed at once when the area opens (`_settleBuild()` watches the closed mark), else a few at a time in idle turns. A layout card that shows, or is edited, keeps its cards where they are. Measured on the laptop, the world console, a return to its view, four rounds each, turn about: the first block 800 to 1,075 ms without, 177 to 208 ms with; the console all on after 2.0 to 6.0 s without, 0.94 to 1.0 s with. What it costs: a drawer opened within the first seconds after a return places all its cards at that moment. Tests: `tests/browser/layout-build-later.spec.js`.
- **HASS.** The `hass` setter passes the object to every child (`_propagateHass()`).
- **Placement.** `updated()` calls `_placeCards()` when the config, the grid state or `editing` changed: it applies `applyCardPlacement()` and `applyGridItemHeight()` to every child, then `placeGridChildren()` puts the area surfaces (`renderAreaSurfaces()`) first and the children after them, without moving a child that is already in place. The host height mirrors `layout.height` (default `100%`), because a percentage host in a content-sized row would collapse to 0.
- **Media queries.** `layout.mediaquery` overrides are matched with `matchMedia()` listeners (`_setupMediaQueries()`) and merged into the drawn grid by `_activeGrid()`; while `editing` is set (in the studio) the base layout is always drawn, because that is what the studio edits.
- **Edit mode.** `preview` (set by `hui-card` in dashboard edit mode) is passed to the children, so like `hui-stack-card` they stay visible when their Visibility conditions are not met. `editing` (set by the studio) reserves the overlay gutter (`buildGridStyle(..., { editMode: 'grid' })`).
- **Collapsing:** the layout card applies the view's rule (`resolveVisibilityTracks()`) to its own grid in `_applyVisibilityTracks()`, after placement and every `updated()`, and on its children's `card-visibility-changed` events (rAF-debounced). Every track is open while the dashboard or the Layout Studio is editing (`preview` or `editing`).
- **Not in the card:** the view's in-place editor.

---

## The Layout Studio

```mermaid
sequenceDiagram
    participant HA as Home Assistant card editor
    participant Ed as lcards-layout-card-editor
    participant St as lcards-layout-studio-dialog
    participant Pv as preview lcards-layout-card
    participant Ov as lcards-grid-edit-overlay
    HA->>Ed: setConfig(config)
    Ed->>St: createElement, hass, config (deep copy), mountDialogNearHomeAssistant()
    St->>Pv: createElement('lcards-layout-card'), editing = true, setConfig(working copy)
    St->>Ov: createElement('lcards-grid-edit-overlay'), hideCardMode, hideSettings, grid state
    Ov->>St: grid-state-changed, area-*, layout-settings-changed, add-card-to-area
    St->>St: _commit(new working config)
    St->>Pv: setConfig(working copy)
    St->>Ov: columns, rows, areas, gap, cardConfigs, layout
    Note over St: Save: config-changed with the working config. Cancel or close: config-changed with the initial config
    St->>Ed: config-changed
    Ed->>HA: config-changed (fireEvent)
```

- **Mounting.** The editor creates the dialog on **Open Layout Studio** and mounts it with `mountDialogNearHomeAssistant()` (inside `home-assistant`, so Home Assistant's Lit contexts reach `ha-dialog` and the pickers). The editor removes it on `closed` and on its own disconnect.
- **Working copy.** The `config` setter keeps `_initialConfig` and `_workingConfig` (both deep copies). Overlay events (`grid-state-changed`, `area-renamed`, `area-settings-changed`, `layout-settings-changed`, `area-cards-changed`, `add-card-to-area`) and the tabs change the working copy through `_commit()`, which re-renders the studio and pushes the copy to the preview and the overlay (`_syncCanvas()`). `grid-preview-changed` (a drag in progress) only writes the preview's `grid-template-*` styles.
- **Save and Cancel.** Nothing reaches Home Assistant while you edit. **Save** dispatches one `config-changed` with the working config; **Cancel**, Escape or closing the dialog dispatches `config-changed` with the initial config, so the card is never left in an intermediate state. `_handled` makes sure only the first of them fires (the dialog's asynchronous `closed` event follows a save).
- **Measuring.** A `ResizeObserver` on the preview's `#grid-root` feeds `measureGridFrame()` (resolved px tracks and the first cell's offset) to the overlay, so its ghost grid matches content-sized (`auto`) rows; the overlay is refreshed again one frame and 250 ms after opening, after the dialog animation.
- **Tabs.** *Layout*: grid and per-area settings (the overlay's own settings panel is hidden with `hideSettings`). *One tab per card*: placement (area, alignment, overflow, written to `view_layout`) and an inline `hui-card-element-editor`; its changes are committed quietly (`_commitQuiet()`, the preview updates without re-rendering the studio, so the editor keeps its input state). *YAML*: `lcards-studio-yaml-tab` with the layout card schema.
- **Adding cards.** The overlay's per-area **Add card** opens Home Assistant's `hui-card-picker` in an `ha-dialog`. Home Assistant registers the picker only after its own create-card dialog has opened once; when it is missing the studio shows an info dialog instead.
- **Removing cards** asks first (`showConfirmDeleteDialog()`) and can be undone by cancelling the studio.

---

## Drop-in compatibility

The schema mirrors `custom:grid-layout` (lovelace-layout-card): `layout.{grid-template-*, grid-gap, height, margin, padding, card_margin, card_overflow, mediaquery}` plus flat `cards[]` with `view_layout`. The grid renderer is ~50 lines of CSS plumbing replicated trivially; the value-add is the visual editor. Two intentional differences:

- **`layout.areas`** (surface decoration) is an LCARdS-only, optional, additive namespace that `custom:grid-layout` ignores, so configs stay portable in both directions.
- **`view_layout.show` is not implemented.** Per-card conditions defer to Home Assistant's native card Visibility (`hui-card`); a migrated config using `show` ignores that key.
