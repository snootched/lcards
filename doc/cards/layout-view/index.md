---
description: "Layout view: a dashboard view that is one CSS grid, built and edited in place on the dashboard, compatible with lovelace-layout-card's grid-layout."
moved_anchors:
  visibility-driven-row-sizing: /cards/layout-view/#collapsing-rows-and-columns
---

# Layout View

`custom:lcards-layout-view`

<video class="doc-video" src="/img/cards/layout-editing.webm" poster="/img/cards/layout-editing.webp" title="Editing a layout view: the dashboard, then Layout mode with coloured areas and track bands, then Card mode, then back to the dashboard" autoplay loop muted playsinline></video>

**The layout view is a dashboard view type that lays the whole view out as one CSS grid, which you build and edit in place on the dashboard.** Drag track sizes, draw named areas and drop cards into them, the way Home Assistant's sections view works, for LCARS layouts where every panel has its place.

- It reads the same `layout` and `view_layout` keys as lovelace-layout-card's `custom:grid-layout`, so a `grid-layout` view usually moves over by changing only its `type`; see [Compatibility with grid-layout](#compatibility-with-grid-layout).
- The live examples on this page draw the view's grid with the [Layout Card](/cards/layout-card/), which shares its layout code, in a box 320 px tall. On a dashboard the view fills the screen below the header.

::: tip Try it
Add a blank layout view (below), open the dashboard's edit mode and build the grid in place: no YAML needed.
:::

## Quick Start

**A layout view is one entry under `views:` in the dashboard's raw configuration (Edit dashboard, then Raw configuration editor).** The examples on this page show that one entry; it goes in the `views:` list with a dash in front.

- With no `layout` the view is a blank 3 by 3 grid: open edit mode and build it there.
- With `layout`, name the areas in `grid-template-areas` and place each card in one with `view_layout.grid-area`.

```yaml live
# A header, a sidebar and a content area
type: custom:lcards-layout-view
title: Bridge
layout:
  grid-template-columns: 160px 1fr
  grid-template-rows: 60px 1fr
  grid-template-areas: |
    "header header"
    "sidebar content"
  grid-gap: 8px
cards:
  - type: custom:lcards-elbow
    elbow:
      type: header-left
      segment:
        color: var(--lcards-orange)
    view_layout:
      grid-area: header
  - type: custom:lcards-button
    preset: lozenge
    text:
      name:
        content: SIDEBAR
        show: true
    view_layout:
      grid-area: sidebar
  - type: custom:lcards-button
    preset: outline
    text:
      name:
        content: CONTENT
        show: true
    view_layout:
      grid-area: content
```

```yaml
# A blank view: build it in edit mode
views:
  - title: New Layout
    type: custom:lcards-layout-view
```

## Editing in the dashboard

**In the dashboard's edit mode a toolbar above the grid switches between Layout mode (the grid) and Card mode (the cards in it).** The toolbar sits in its own space, so it never covers your cards.

- While editing, cards don't run their tap actions: a click selects or edits a card. Home Assistant's **Undo** button in the dashboard toolbar undoes every change.
- The ⓘ button at the right end of the toolbar shows tips for the current mode.

### Layout mode (the grid)

**Layout mode shapes the grid itself: tracks, areas and their settings.** Column and row headers sit in a gutter above and left of the grid, showing each track's size, and each area is drawn as a coloured outline with its name, so the real cards stay visible.

- Settings open in a side panel on the right (a sheet at the bottom on a phone); the grid narrows while it is open, so the panel never covers a card. Drag the panel's left edge to make it wider or narrower (double-click the edge for the default width); the width is kept on this device, for the Layout Studio too.
- Drag the line between two columns or rows to resize them, and drag a header to reorder. Click a header for its size presets (`1fr`, `auto`, `200px`, `50%`, ...), **Insert left/right** (or above/below) and **Delete**.
- Click an empty cell (or drag across empty cells) to create an area, and click an area to select it: drag its edge grips to resize it or its name to move it. Red cells mean another area is in the way.

::: details More about Layout mode
- **Add tracks:** the toolbar's *Column* and *Row* buttons add one at the end; **Insert** in a track's settings adds one next to it.
- **Area menu:** each area's ⋮ button has **Rename**, **Add card**, **Area settings** (its [per-area settings](#per-area-settings)) and **Delete area**.
- **Grid settings:** the toolbar's *tune* button sets `grid-gap`, `height`, `card_margin` and `padding`.
- **Area tint:** the toolbar slider sets how strongly areas are coloured: raise it when an area's colour is close to its cards, lower it to see the cards and backgrounds as they are. It starts at 60% and is kept per browser.
:::

### Card mode

**Card mode places and edits the cards inside the areas, with the same controls as Home Assistant's own views.** Hover or tap a card and click it to open Home Assistant's card editor.

- Every empty area shows an **Add card** tile that opens Home Assistant's card picker; the new card goes in that area.
- Each card's ⋮ button has **Edit**, **Placement & spacing** ([per-card placement](#per-card-placement) in the side panel) and **Delete**; Home Assistant's *Undo* toast can bring a deleted card back.
- When several cards share an area (a frame elbow behind an MSD, say), the area shows a picker with one button per card: pick one to bring its controls to the front.

::: details More about cards in one area
- **Layered, not listed:** cards in the same area are drawn on top of each other, which suits a frame elbow behind another card. To lay cards out one after another in an area, put a `vertical-stack` or `horizontal-stack` card there, or a nested [Layout Card](/cards/layout-card/).
:::

### Starters and the Layout Studio

**The toolbar's Studio button opens the whole view in the Layout Studio, where a starter builds a grid and its cards from a few answers.** On a view with no cards yet the button reads **Start from a starter** and the Studio opens on its Starters tab.

- A starter is an empty LCARS frame or a whole console, such as the weather console. Each has a picture, a few settings and the YAML it builds; **Try in the preview** shows it without changing anything.
- A starter replaces the view's grid and its cards and asks first when the view already has cards. The view's title, path, theme and other settings stay.
- The result is ordinary cards, yours to edit afterwards on the dashboard or in the Studio. **Save** in the Studio writes the view; **Cancel** changes nothing.
- The view keeps the starter's id, your answers and a mark of what was built in its `starter` key, so the Studio shows the answers when you open the view again and can say whether the view was changed by hand since. See [Starters](/cards/layout-card/#starters).
- The Studio is the same one the [Layout Card](/cards/layout-card/#starters) uses; that page lists the starters.

## Layout properties

**`layout` holds the grid itself, in CSS Grid's own property names: the column and row tracks, the named areas and the gap between cells.** Set only what you need; a view with no `layout` is 3 by 3.

- `grid-template-areas` names the cells: one quoted string per row, one name per column, and `.` for a cell with no area. A name repeated across neighbouring cells makes one larger area.
- Track sizes take any CSS value: `1fr` shares the free space, `auto` fits the content, and px, % and `vh` are fixed.
- A button, elbow or slider placed straight in a cell of a fixed height fills that cell even when it is shorter than the button's usual 56 px. Fixed means px or `vh` rows and sizes built from them (`clamp(25px, 5vh, 95px)`), or `fr` rows and `minmax(40px, 1fr)` in a grid with a height. This holds for cards placed by area and for cards placed in order, for rows written with `repeat()`, inside a layout card that fills a fixed cell, and in a Home Assistant sections card given a number of rows. In an `auto` or `max-content` row a card keeps that minimum so it stays visible.

```yaml live
# Three columns, the middle one twice as wide; a button-high top row
type: custom:lcards-layout-view
layout:
  grid-template-columns: 1fr 2fr 1fr
  grid-template-rows: 56px 1fr
  grid-template-areas: |
    "bar bar bar"
    "left middle right"
  grid-gap: 6px
  padding: 4px
cards:
  - type: custom:lcards-button
    preset: lozenge
    text:
      name:
        content: OPERATIONS
        show: true
    view_layout:
      grid-area: bar
  - type: custom:lcards-button
    preset: outline
    view_layout:
      grid-area: left
  - type: custom:lcards-button
    preset: outline
    view_layout:
      grid-area: middle
  - type: custom:lcards-button
    preset: outline
    view_layout:
      grid-area: right
```

::: details More about layout
- **Grid-wide gap:** `grid-gap` is the same between every pair of cells; CSS grid has no gap per cell. Use a card's `view_layout.margin` or an area's `margin` to space one card.
- **Passed through:** `place-items`, `place-content`, `grid-auto-flow`, `grid-auto-columns` and `grid-auto-rows` go to the grid as they are.
- **Height:** with a `height` other than `auto` the grid scrolls when its content is taller.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `layout.grid-template-columns` | string | `1fr 1fr 1fr` | Column track sizes, such as `160px 1fr 1fr` |
| `layout.grid-template-rows` | string | `1fr 1fr 1fr` | Row track sizes |
| `layout.grid-template-areas` | string | - | Area names: one quoted string per row |
| `layout.grid-gap` | string | `5px` | Gap between cells; `gap` is read too |
| `layout.height` | string | `calc(100dvh - var(--header-height, 56px))` | The grid's height: the screen below the header |
| `layout.margin` | string | - | Space outside the grid |
| `layout.padding` | string | - | Space inside the grid, round the cells |
| `layout.card_margin` | string | - | Space round every card in its cell |
| `layout.card_overflow` | string | `visible` | Overflow for every card: `visible`, `hidden` or `auto` |
| `layout.place-items` | string | - | Passed to the grid as it is; so is `place-content` |
| `layout.grid-auto-flow` | string | - | Passed to the grid as it is; so are `grid-auto-columns` and `grid-auto-rows` |
| `layout.mediaquery` | object | - | Grid changes for a screen size; see [below](#responsive-layouts-mediaquery) |
| `layout.areas` | object | - | Settings per area; see [Per-area settings](#per-area-settings) |

### Responsive layouts (mediaquery)

**`mediaquery` changes the grid for a screen size: a different set of columns, rows, areas or gap while a CSS media query matches.** Use it to stack the areas in one column on a phone.

- Each key is a media query (`"(max-width: 768px)"`) and its value the grid keys to use while it matches. When several match, the later ones win.
- Cards keep their `grid-area`, so name the same areas in every arrangement.

```yaml live
# Side by side on a wide screen, stacked below 768 px (narrow your window to see it)
type: custom:lcards-layout-view
layout:
  grid-template-columns: 1fr 1fr
  grid-template-rows: 1fr
  grid-template-areas: |
    "first second"
  grid-gap: 6px
  mediaquery:
    "(max-width: 768px)":
      grid-template-columns: 1fr
      grid-template-rows: 1fr 1fr
      grid-template-areas: |
        "first"
        "second"
cards:
  - type: custom:lcards-button
    preset: outline
    text:
      name:
        content: FIRST
        show: true
    view_layout:
      grid-area: first
  - type: custom:lcards-button
    preset: outline
    text:
      name:
        content: SECOND
        show: true
    view_layout:
      grid-area: second
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `layout.mediaquery.<query>` | object | - | While the query matches: `grid-template-columns`, `grid-template-rows`, `grid-template-areas` and `grid-gap` to use instead |

## Placing cards (view_layout)

**Each card's `view_layout` says where it goes in the grid: usually the name of an area, or grid lines for a card that spans cells without one.** A card with no `view_layout` takes the next free cell.

- `grid-area` is the usual way; `grid-column` and `grid-row` place a card by line numbers instead (`1 / 3` spans the first two columns).

```yaml live
# By area, and by grid lines
type: custom:lcards-layout-view
layout:
  grid-template-columns: 1fr 1fr 1fr
  grid-template-rows: 1fr 1fr
  grid-template-areas: |
    "top top top"
    ". . ."
cards:
  - type: custom:lcards-button
    preset: outline
    text:
      name:
        content: AREA TOP
        show: true
    view_layout:
      grid-area: top
  - type: custom:lcards-button
    preset: outline
    text:
      name:
        content: LINES 2 TO 4
        show: true
    view_layout:
      grid-column: 2 / 4
      grid-row: "2"
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `view_layout.grid-area` | string | - | The area to place the card in |
| `view_layout.grid-column` | string | - | Column lines instead of an area, such as `1 / 3` |
| `view_layout.grid-row` | string | - | Row lines instead of an area |

### Per-card placement

**`place-self`, `margin`, `overflow` and `z-index` set how one card sits in its cell.** Card mode's **Placement & spacing** panel writes them.

- By default a card stretches to fill its cell; `place-self: center` keeps its own size in the middle instead (a card needs a size of its own for that, such as a `height` and `width`).

```yaml live
# A smaller card centred in its area, with a margin round another
type: custom:lcards-layout-view
layout:
  grid-template-columns: 1fr 1fr
  grid-template-rows: 1fr
  grid-template-areas: |
    "left right"
cards:
  - type: custom:lcards-button
    preset: lozenge
    width: 160
    height: 56
    text:
      name:
        content: CENTRED
        show: true
    view_layout:
      grid-area: left
      place-self: center
  - type: custom:lcards-button
    preset: outline
    text:
      name:
        content: MARGIN
        show: true
    view_layout:
      grid-area: right
      margin: 24px
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `view_layout.place-self` | string | `stretch` | `stretch`, `start`, `center` or `end`, both ways; `align-self` and `justify-self` set one way |
| `view_layout.margin` | string | the area's, else `card_margin` | Space round the card in its cell |
| `view_layout.overflow` | string | the area's, else `card_overflow` | `visible`, `hidden` or `auto` (scroll) |
| `view_layout.z-index` | number | - | Stacking order where cards overlap |

### Conditional cards

**Use Home Assistant's own card visibility to show a card only sometimes: open the card's editor and its Visibility tab.** It has screen size presets (mobile, tablet, desktop) and state, user, numeric, time, `and` and `or` conditions, and follows them live.

- The layout view has no `view_layout.show` key: a pasted `grid-layout` config that uses it ignores it, so move the condition to the Visibility tab. To change the grid itself by screen size, use [`mediaquery`](#responsive-layouts-mediaquery).

### Collapsing rows and columns

**When a card with a Visibility condition is hidden, its row or column collapses to 0 and the `fr` rows and columns take the space; it comes back when the card shows again.** The view keeps its size and only changes shape inside, as an LCARS screen does: use it for a top bar, a sidebar or a navigation column that appears only sometimes.

- A row collapses when every card that sits in that row alone is hidden; the same goes for columns. A card without a condition keeps its row and column open, and a card that spans several rows (or columns) doesn't hold one of them open: it just gets smaller.
- Fixed (`60px`), `fr` and `auto` rows and columns all collapse. The grid gap beside a collapsed one stays.
- A shown [Layout Card](/cards/layout-card/) with a definite `layout.height` (such as `10vh`) sizes its row; any other card leaves the row at its configured size.
- In edit mode every row and column shows, as Home Assistant shows every card while editing.

The example is plain YAML: Home Assistant decides visibility, and the docs have no dashboard to do it.

```yaml
# A top bar row and a navigation column that collapse while their helpers are off;
# the main area grows into the space and the screen keeps its size.
type: custom:lcards-layout-view
layout:
  grid-template-columns: 180px 1fr
  grid-template-rows: 60px 1fr
  grid-template-areas: |
    "top top"
    "nav main"
cards:
  - type: custom:lcards-button
    preset: lozenge
    view_layout:
      grid-area: top
    visibility:
      - condition: state
        entity_id: input_boolean.show_top_bar
        state: "on"
  - type: custom:lcards-button
    preset: lozenge
    view_layout:
      grid-area: nav
    visibility:
      - condition: state
        entity_id: input_boolean.show_navigation
        state: "on"
  - type: custom:lcards-button
    preset: lozenge
    view_layout:
      grid-area: main
```

::: details More about collapsing
- **Any condition:** every Visibility condition type works (`state`, `numeric_state`, `screen`, `user`, `template`, `and`, `or`, `not`): the view follows whether Home Assistant hid the card rather than checking the condition itself. The older `entity:` key in a state condition works too.
- **The screen keeps its size:** the `fr` rows share the view's height (`layout.height`, by default the screen below the header), so collapsing never makes the view scroll. With `layout.height: auto` the view grows and shrinks with its content instead.
- **Media queries:** the rows and columns of a matching `mediaquery` entry collapse the same way.
:::

## Per-area settings

**`layout.areas` styles an area itself, whatever card is in it: a background, a border, and default spacing for its card.** An empty area still shows its background, so it can be an LCARS panel on its own, and the styling stays when you swap the card.

- Settings are per area name; the keys are CSS property names.
- A card's own `view_layout` wins over its area's settings, which win over the grid-wide `card_margin` and `card_overflow`.
- The area's backing sits behind the card and takes no taps. For LCARS chrome you can tap (elbows, buttons, frames), place an `lcards-elbow` or `lcards-button` card in the area instead.

```yaml live
# A coloured header panel, a bordered sidebar with an inset card, an empty gradient panel
type: custom:lcards-layout-view
layout:
  grid-template-columns: 160px 1fr
  grid-template-rows: 48px 1fr
  grid-template-areas: |
    "header header"
    "sidebar content"
  grid-gap: 8px
  areas:
    header:
      background: var(--lcards-orange)
      border-radius: var(--ha-border-radius-lg)
    sidebar:
      border-width: 2px
      border-style: solid
      border-color: theme:colors.ui.secondary
      margin: 8px
    content:
      background-image: linear-gradient(135deg, var(--lcards-blue-darkest), transparent)
cards:
  - type: custom:lcards-button
    preset: lozenge
    text:
      name:
        content: INSET
        show: true
    view_layout:
      grid-area: sidebar
```

::: details More about area settings
- **Portable:** `layout.areas` is an LCARdS addition. `custom:grid-layout` ignores it, so a config still works there, just without the area surfaces.
- **Images:** a `background-image` can be a `url(/local/...)` image of your own as well as a gradient.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `layout.areas.<area>.background` | string | - | Colour, `var(...)`, gradient or `theme:` token |
| `layout.areas.<area>.background-image` | string | - | `url(...)` or a CSS gradient |
| `layout.areas.<area>.background-size` | string | `cover` | `cover`, `contain`, `100% 100%` (stretch) or `auto` |
| `layout.areas.<area>.background-position` | string | `center` | `center`, `top`, `bottom`, `left` or `right` |
| `layout.areas.<area>.background-repeat` | string | `no-repeat` | `no-repeat`, `repeat`, `repeat-x` or `repeat-y` |
| `layout.areas.<area>.border-width` | string | - | Border round the area, such as `2px` |
| `layout.areas.<area>.border-style` | string | - | `solid`, `dashed` and the other CSS border styles |
| `layout.areas.<area>.border-color` | string | - | Border colour; takes `theme:` tokens |
| `layout.areas.<area>.border-radius` | string | - | Corner rounding |
| `layout.areas.<area>.place-self` | string | - | Default placement for the area's card |
| `layout.areas.<area>.margin` | string | - | Default space round the area's card |
| `layout.areas.<area>.overflow` | string | - | Default overflow for the area's card |
| `layout.areas.<area>.z-index` | number | - | Stacking order of the area's backing |
| `layout.areas.<area>.id` | string | - | Names the area for [rules](#areas-as-rule-targets) |
| `layout.areas.<area>.tags` | list | - | Tags for [rules](#areas-as-rule-targets) |
| `layout.areas.<area>.visible` | boolean or `when` | `true` | [Opens and closes the area](#areas-that-open-and-close) by a console key or an entity; `when` with a list of conditions opens it while every one holds |

## Areas as rule targets

**Give an area an `id` or `tags` and a rule can animate the whole area: its background and every card in it flicker, pulse or power down together.** Home Assistant's own cards in the area take part too.

- A rule's `apply.animations` item names the area like a card: `overlay: <id>`, or `tag: <tag>` for every area and card with that tag. The rule itself sits on any LCARdS card on the page.
- The animation plays on the area as it is, any preset: `flicker`, `power-fluctuation`, `glitch`, `blink`, `pulse`. A looping one stops when the rule stops matching.
- Areas take animations only; style changes (`apply.overlays`) are for cards.
- While you edit the layout, areas are not targets. In the editor, an area's settings have a **Rules** section for its ID and tags.

```yaml live controls
# Switch the toggle on: the whole status area flickers until it goes off
type: custom:lcards-layout-card
layout:
  height: 180px
  grid-template-columns: 1fr 2fr
  grid-template-rows: 1fr 1fr
  grid-template-areas: |
    "switch status"
    "switch status"
  grid-gap: 8px
  areas:
    status:
      background: var(--lcards-blue-darkest)
      border-radius: var(--ha-border-radius-lg)
      id: status-area
cards:
  - type: custom:lcards-button
    preset: lozenge
    entity: input_boolean.lcards_test_toggle
    tap_action:
      action: toggle
    text:
      name:
        content: ALERT
        show: true
    view_layout:
      grid-area: switch
    rules:
      - id: docs-area-flicker
        when:
          entity: input_boolean.lcards_test_toggle
          state: "on"
        apply:
          animations:
            - overlay: status-area
              preset: flicker
              loop: true
  - type: custom:lcards-button
    preset: bar-label-left
    text:
      label:
        content: DECK 4
    view_layout:
      grid-area: status
      align-self: start
```

::: details More about area targets
- **Tags only:** an area with `tags` and no `id` gets an id of its own, so `tag:` finds it; give it an `id` to name it on its own.
- **Ids:** letters, digits, `_` and `-`, like a card's `id`. Use an id no card or other area on the page uses.
- **The layout card** takes the same `layout.areas.<area>.id` and `tags`.
:::

## Areas that open and close

**An area's `visible` opens and closes it by a [console key](../../core/console-state) or an entity: a drawer of controls beside a map, a panel that shows only at one zoom level.** While it is off the area's cards and its background are not drawn, its row or column closes and the others take the space.

- The value is `true`, `false` or `when`, the form every on/off setting takes: `when` with a `key` reads the layout's `console`, with an `entity` it reads that entity.
- A row or column closes under the same rule as for [hidden cards](#collapsing-rows-and-columns): it closes when every card that sits in it alone is hidden, so a drawer is an area one column wide or one row high.
- In the Layout Studio the tab of a card has **Area shown** for the card's area (Always, While a condition holds, Never), and the Layout tab has **Console** with the console's id and **Reset after**.
- The rows and columns glide to their new sizes. The cards in the area keep their size and are uncovered by the moving edge, so text and charts are not squeezed on the way. `glide_changes: false` on the layout changes them at once, for areas that swap two states of one thing: a lit button and a dark one.
- An area with `visible` and no card of its own opens and closes its row or column too, so it can hold a gap that comes and goes.
- `reset_after` on the layout returns the keys its areas follow to their defaults once the layout has not been touched for that many seconds: drawers opened by hand close again.
- `reset_keys` names the keys that return, and no others, when the areas also follow keys that should stay as they were left: a selected place, a switch.
- While you edit the layout every area is open.

```yaml live
# LAYERS writes the key drawer.layers; the area named layers follows it
type: custom:lcards-layout-card
console: docs_drawers
layout:
  height: 200px
  grid-template-columns: 150px minmax(0, 1fr)
  grid-template-rows: 56px minmax(0, 1fr)
  grid-template-areas: |
    "layers bar"
    "layers main"
  grid-gap: 8px
  areas:
    layers:
      background: var(--lcards-blue-darkest)
      visible:
        when:
          key: drawer.layers
          state: "on"
          default: false
cards:
  - type: custom:lcards-button
    preset: lozenge
    console: docs_drawers
    text:
      name:
        content: LAYERS
        show: true
    tap_action:
      action: set-state
      key: drawer.layers
      toggle: true
      default: false
    view_layout:
      grid-area: bar
  - type: custom:lcards-button
    preset: bar-label-left
    text:
      label:
        content: MAIN VIEWER
    view_layout:
      grid-area: main
  - type: custom:lcards-button
    preset: lozenge
    height: 56
    text:
      name:
        content: CLOUDS
        show: true
    view_layout:
      grid-area: layers
      margin: 8px
```

::: details More about areas that open and close
- **A key with no value:** it counts as off, so the area starts closed; give `when` a `default: true` for an area that starts open.
- **Numbers:** `when` compares numbers too (`above`, `below`, `at_least`, `at_most`), so an area can show only at one step of a key that a slider writes.
- **Reduced motion:** the rows and columns change at once.
- **Closed cards keep working:** a card in a closed area stays loaded and up to date, so the area opens at once.
- **The layout card** takes the same `console` and `layout.areas.<area>.visible`.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `console` | string | - | The console whose keys the layout's own settings read. The cards in the layout name their console themselves |
| `glide_changes` | boolean | `true` | Rows and columns glide when an area opens or closes. `false`: they change at once |
| `reset_after` | number | - | Seconds without a touch on the layout before every key its areas follow returns to its default. Left out: they stay as they were left |
| `reset_keys` | list | every key the areas follow | With `reset_after`: the keys of the layout's `console` that return to their defaults, and no others |
| `layout.areas.<area>.visible` | boolean or `when` | `true` | `false` closes the area. `when` opens it while a console key or an entity meets every comparison given |
| `layout.areas.<area>.visible.when.key` | string | - | The console key to compare; `true` and `false` read as `on` and `off` |
| `layout.areas.<area>.visible.when.console` | string | the layout's `console` | The console the key belongs to |
| `layout.areas.<area>.visible.when.entity` | string | - | An entity to compare in place of a key |
| `layout.areas.<area>.visible.when.attribute` | string | - | Compare this attribute of the entity instead of its state |
| `layout.areas.<area>.visible.when.state` | string | - | Open while the value is this text |
| `layout.areas.<area>.visible.when.not_state` | string | - | Open while the value is not this text |
| `layout.areas.<area>.visible.when.above` | number | - | Open while the number is above this; `below`, `at_least` and `at_most` work the same way |
| `layout.areas.<area>.visible.when.default` | boolean | `false` for a key, `true` for an entity | Open or closed while there is nothing to compare |

## Entrance

**`layout.entrance` makes the screen power up when it opens: its cells come on one after another instead of all at once.** It plays each time the view is shown, and works for any card in a cell, not only LCARdS cards.

- Everything in one grid area comes on together: its area settings (background, border) and every card in it. A card placed without an area comes on by itself.
- `order` decides the sequence: `reading` (rows, left to right), `columns` (columns, top to bottom), `outward` (nearest the centre first, or nearest the area named in `from`) or `random`.
- An area can take its own turn: `layout.areas.<area>.entrance.order` puts it first (lowest number first), and `skip: true` leaves it out, so a frame is simply there while its content comes on. A card's `view_layout.entrance` does the same for that card.
- `preset` is the effect: `fade`, `slide`, `scale`, `flicker`, `power-fluctuation`, `glitch`, or `crt`, an old picture tube switching on from a bright line. They are the card animation presets of the same names, made to start hidden and end shown.
- A layout card with an entrance of its own, in a cell of a layout that has one, waits for its cell's turn and comes on with its own effect: the layout above plays nothing on it. So a screen can come on piece after piece, each piece its own way (a large part fades, a block of buttons comes on one after another).
- It plays again for an area that [opens](#areas-that-open-and-close), when the layout has `glide_changes: false`: the area is there at once and its cards come on with the layout's entrance. With the glide, the opening area is uncovered by the glide alone. Either way, a layout card in the area plays its own entrance for its cells.
- A map (an Astrometrics card) in the layout draws its scene once the entrance is over, so the entrance plays smoothly; the map's cell is empty until then.
- When the device asks for reduced motion, and while you edit the layout, there is no entrance.

```yaml live
# Header first, then the panels outward from the centre, each like a picture tube switching on
type: custom:lcards-layout-view
layout:
  grid-template-columns: 1fr 1fr 1fr
  grid-template-rows: 48px 1fr
  grid-template-areas: |
    "header header header"
    "left centre right"
  grid-gap: 8px
  areas:
    header:
      background: var(--lcards-orange)
      border-radius: var(--ha-border-radius-lg)
      entrance:
        order: 1
  entrance:
    preset: crt
    order: outward
    step: 120
cards:
  - type: custom:lcards-button
    preset: lozenge
    text:
      name:
        content: LEFT
        show: true
    view_layout:
      grid-area: left
  - type: custom:lcards-button
    preset: lozenge
    text:
      name:
        content: CENTRE
        show: true
    view_layout:
      grid-area: centre
  - type: custom:lcards-button
    preset: lozenge
    text:
      name:
        content: RIGHT
        show: true
    view_layout:
      grid-area: right
```

::: details More about the entrance
- **Editing:** in layout mode, **Grid settings** has an **Entrance** section with the effect, order, step and a **Play** button to watch it. Under the effect, **Effect options** (collapsed) sets its duration, easing and own settings, such as where a slide comes from or how bright the CRT line flares; it writes `params`, and **Reset to the defaults** clears them. Its **Entrance order** list shows every area, and every card outside an area (marked with a card icon), in the order they come on: drag one (or use its arrows) to set the order, the eye turns its entrance off so it is simply there, pointing at a row outlines it on the grid (the rest dim) and clicking its name makes it pulse; **Automatic order** goes back to the order above. An area's order is kept in its area settings, a card's in its `view_layout.entrance`.
- **Effect options:** `params` takes the preset's own options, as in a card's [animations](/core/animations/preset-reference), such as `duration`, or `from` and `distance` for `slide`.
- **Once only:** `when: first` plays it the first time the view opens after the page loads, not on every return to it.
- **Cards' own animations:** a card with its own `on_show` animation plays it as usual, while its cell is still coming on.
- **Dashboard strategies:** the LCARS shell strategies take the same block as `entrance:` in their `strategy:` config.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `layout.entrance.preset` | string | `fade` | The effect: `fade`, `slide`, `scale`, `flicker`, `power-fluctuation`, `glitch` or `crt` |
| `layout.entrance.params` | object | - | The preset's own options, over the entrance defaults |
| `layout.entrance.order` | string | `reading` | `reading`, `columns`, `outward` or `random` |
| `layout.entrance.from` | string | the centre | With `order: outward`, the area it spreads from |
| `layout.entrance.step` | number | `60` | ms between one cell and the next (0 to 2000) |
| `layout.entrance.when` | string | `always` | `always`: each time the view opens; `first`: once per page load |
| `layout.entrance.enabled` | boolean | `true` | `false` turns it off and keeps its settings |
| `layout.areas.<area>.entrance.order` | number | - | This area's turn: numbered areas come on first, lowest first |
| `layout.areas.<area>.entrance.skip` | boolean | `false` | `true`: this area is there from the start |
| `view_layout.entrance.order` / `skip` | number / boolean | - | The same for one card |

## Layout Card

**The [Layout Card](/cards/layout-card/) (`custom:lcards-layout-card`) is the card version of the layout view: the same `layout`, `view_layout` and `areas`, in one card.** Use it for a grid inside one area of a layout view, or for a grid panel on any dashboard.

## Notes & limitations

**A few things the grid can't do, and what to use instead.**

- One card per area is the usual layout: use a stack card (or a nested Layout Card) to group several in one area.
- `grid-gap` is grid-wide: CSS grid has no gap per cell.
- Per-card conditions use Home Assistant's [Visibility](#conditional-cards), not a `view_layout.show` key.

## Compatibility with grid-layout

**The `layout` and `view_layout` keys are the same as lovelace-layout-card's grid view (`custom:grid-layout`), so a config moves between the two by changing only its `type`.** Grid templates, gaps, sizes, spacing, `mediaquery` and `view_layout` placement behave the same in both.

- `layout.areas` is LCARdS only: in `custom:grid-layout` everything else works and the area surfaces are not drawn. A `grid-layout` config pasted into LCARdS works fully.
- `view_layout.show` is not supported: per-card conditions use Home Assistant's [Visibility](#conditional-cards) instead, and a pasted config ignores the key.
