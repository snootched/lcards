---
description: "The LCARdS Layout Card (custom:lcards-layout-card): a CSS Grid of cards inside one card, with the Layout Studio visual editor. Also the replacement for custom:layout-card."
---

# Layout Card

`custom:lcards-layout-card`

![Layout card: an LCARS frame of header and footer elbows around three buttons, a block of data cascade numbers and a vertical Picard-style slider](/img/cards/layout-card.webp)

A grid of cards inside one card. Use it to build a sub-grid in one area of a [Layout View](../layout-view/), or a whole LCARS panel on any dashboard. It uses the same `layout`, `view_layout` and `areas` options as the Layout View.

- **CSS Grid with named areas:** place each card by area name.
- **Layout Studio:** a full-screen visual editor to size tracks, draw areas and place cards.
- **Nestable:** put layout cards inside layout cards for deeper sub-grids.
- **Visibility:** child cards keep Home Assistant's own Visibility conditions, and `conditional` cards work too (see [Showing cards only sometimes](#showing-cards-only-sometimes)).

## Quick start

A standalone panel needs a height, so its `fr` rows have something to divide:

```yaml
type: custom:lcards-layout-card
layout:
  height: 320px
  grid-gap: 6px
  grid-template-columns: 180px minmax(0, 1fr)
  grid-template-rows: 1fr 1fr 1fr
  grid-template-areas: |
    "b1 main"
    "b2 main"
    "b3 main"
cards:
  - type: custom:lcards-button
    preset: lozenge
    view_layout: { grid-area: b1 }
  - type: custom:lcards-button
    preset: lozenge
    view_layout: { grid-area: b2 }
  - type: custom:lcards-button
    preset: lozenge
    view_layout: { grid-area: b3 }
  - type: custom:lcards-data-grid
    data_mode: decorative
    view_layout: { grid-area: main }
```

## Inside a layout view

Most often the layout card fills one area of a [Layout View](../layout-view/) to hold several cards. There it defaults to `height: 100%` and fills the area:

```yaml
# A layout view whose "controls" area holds a 2×2 sub-grid of buttons
type: custom:lcards-layout-view
layout:
  grid-template-areas: |
    "header"
    "controls"
cards:
  - type: custom:lcards-elbow
    view_layout: { grid-area: header }
  - type: custom:lcards-layout-card        # sub-grid in the "controls" area
    view_layout: { grid-area: controls }
    layout:
      grid-template-columns: "1fr 1fr"
      grid-template-rows: "1fr 1fr"
      grid-gap: "6px"
    cards:
      - type: custom:lcards-button
      - type: custom:lcards-button
      - type: custom:lcards-button
      - type: custom:lcards-button
```

## Showing cards only sometimes

**A child card's Visibility conditions and Home Assistant's `conditional` card work inside a layout card as they do on a view: each child is wrapped in Home Assistant's own card wrapper, which decides whether it shows.**

- A hidden card's row or column collapses and the `fr` rows and columns take the space, as in a [Layout View](../layout-view/#collapsing-rows-and-columns): a row (column) collapses when every card that sits in it alone is hidden, and a card without a condition keeps its row and column open.
- In an `auto` row a card takes its own natural height, which can be taller than a layout card with a fixed `height`, so it spills out of the card. Use `minmax(0, max-content)` to size the row to the card but never past the layout card, or `1fr` to share the height.

The example is plain YAML: Home Assistant decides visibility, and the docs have no dashboard to do it.

```yaml
# A row of two buttons; the second shows only while the helper is on, and its
# column collapses while it is hidden. minmax(0, max-content) keeps the row
# inside the 120 px card.
type: custom:lcards-layout-card
layout:
  height: 120px
  grid-template-columns: 1fr 1fr
  grid-template-rows: minmax(0, max-content)
  grid-template-areas: |
    "main extra"
cards:
  - type: custom:lcards-button
    preset: lozenge
    view_layout:
      grid-area: main
  - type: conditional
    conditions:
      - condition: state
        entity: input_boolean.show_extra
        state: "on"
    card:
      type: custom:lcards-button
      preset: lozenge
    view_layout:
      grid-area: extra
```

## Options

The layout card takes the same options as the Layout View:

- [Layout properties](../layout-view/#layout-properties): `grid-template-*`, `grid-gap`, `height`, `padding`, `card_margin`, `mediaquery` and more.
- [Placing cards](../layout-view/#placing-cards-view-layout): each child card's `view_layout` (`grid-area`, alignment, margin, overflow).
- [Per-area settings](../layout-view/#per-area-settings): backgrounds and borders for an area itself.
- [Areas as rule targets](../layout-view/#areas-as-rule-targets): an area with an `id` or `tags` that a rule animates as a whole.
- [Areas that open and close](../layout-view/#areas-that-open-and-close): an area whose `visible` follows a console key or an entity, such as a drawer; the card's own `console` names the console.
- [Entrance](../layout-view/#entrance): the card's cells come on one after another each time it is shown. In the Layout Studio the **Layout** tab has an **Entrance** section with a **Play** button and the **Entrance order** list to drag the areas and cards into order.

| Option | Default | Notes |
|--------|---------|-------|
| `layout.height` | `100%` | Fills the area it's placed in. Set a fixed height (e.g. `320px`, `40vh`) when it stands alone, e.g. in a masonry view. |
| `cards` | - | The child cards. Each places itself with `view_layout`. |
| `starter` | - | Written by a [starter](#starters): its `id`, the `version` of its questions, your `answers` and `built`, a short mark of what it built. The dashboard does not read it; without it the Studio begins with the starter's own defaults. |

## Scrolling inside the card

**`layout.scroll: true` lets a layout card hold more cells than fit: it scrolls inside its own space, with a mark at each edge that says how many are past it.** Use it for a strip of places, a column of charts or a drawer of switches.

- It scrolls whichever way the cells run out: a row of tiles sideways, a column of panes up and down. A swipe or the wheel moves it, and so does a tap on a mark.
- The marks lie over the edges and are there only while something is past that edge, so the cells keep their full width. There is no scroll bar.
- A card with `view_layout.scroll_into_view` comes into view by itself when its condition starts to hold: the strip moves to the tile of the selected item, wherever it was selected. The condition is `when`, on a [console key](../../core/console-state) or an entity, as for [areas that open and close](../layout-view/#areas-that-open-and-close).
- Give the tracks a least size, such as `170px` or `minmax(72px, 1fr)`. With `minmax(0, 1fr)` alone the cells shrink until they all fit.
- In the Layout Studio the **Layout** tab has **Scroll inside the card**, and then each card's tab has **Scroll into view**.

```yaml live
# Six tiles in a row; EARTH and BAJOR select one, and the strip moves to it
type: custom:lcards-layout-card
layout:
  height: 120px
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr)
  grid-template-rows: 48px 56px
  grid-template-areas: |
    "earth bajor"
    "strip strip"
  grid-gap: 8px
cards:
  - type: custom:lcards-button
    preset: lozenge
    console: docs_strip
    text:
      name:
        content: EARTH
        show: true
    tap_action:
      action: set-state
      key: place
      value: earth
    view_layout:
      grid-area: earth
  - type: custom:lcards-button
    preset: lozenge
    console: docs_strip
    text:
      name:
        content: BAJOR
        show: true
    tap_action:
      action: set-state
      key: place
      value: bajor
    view_layout:
      grid-area: bajor
  - type: custom:lcards-layout-card
    console: docs_strip
    view_layout:
      grid-area: strip
      overflow: hidden
    layout:
      scroll: true
      grid-template-columns: 170px 170px 170px 170px 170px 170px
      grid-template-rows: minmax(0, 1fr)
      grid-gap: 4px
    cards:
      - type: custom:lcards-button
        preset: outline
        text:
          name:
            content: EARTH
            show: true
        view_layout:
          scroll_into_view:
            when:
              key: place
              state: earth
      - type: custom:lcards-button
        preset: outline
        text:
          name:
            content: VULCAN
            show: true
      - type: custom:lcards-button
        preset: outline
        text:
          name:
            content: ANDORIA
            show: true
      - type: custom:lcards-button
        preset: outline
        text:
          name:
            content: TRILL
            show: true
      - type: custom:lcards-button
        preset: outline
        text:
          name:
            content: BAJOR
            show: true
        view_layout:
          scroll_into_view:
            when:
              key: place
              state: bajor
      - type: custom:lcards-button
        preset: outline
        text:
          name:
            content: RISA
            show: true
```

::: details More about scrolling
- **What is counted:** cells of at least 32 px along the way it scrolls. A divider, a heading or a slider's row is not; when nothing else is past the edge the mark has no number. Cards that start together count as one cell.
- **A cell cut by the edge** counts as past it.
- **When a selected card moves the grid:** when its condition starts to hold, when the page opens, and when the card is shown again (in a drawer that opens). Scrolling by hand after that is left alone.
- **Reduced motion:** the grid moves at once.
- **In a narrow column** (under 160 px, such as a rail) the mark at the foot goes across the whole width, so it never covers half a row.
- **While you edit the areas** in the Layout Studio nothing scrolls and there are no marks.
- **The layout view** does not take `scroll`: a view already scrolls. Put a layout card in one of its areas.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `layout.scroll` | boolean | `false` | Scroll inside the card, with marks at the edges |
| `view_layout.scroll_into_view.when` | `when` | - | On a card in the grid: the grid scrolls until the card is in view when the condition starts to hold. It takes the same keys as an area's `visible.when` (`key`, `console`, `entity`, `state` and the rest) |

## Editing

The layout card is edited in its card editor. **Open Layout Studio** launches a full-screen workspace:

![Layout Studio: the grid in Layout mode, with coloured areas over the cards, track sizes on the edges and the grid settings beside it](/img/cards/layout-studio.webp)

- a large **canvas** with a grid overlay: size tracks, draw, rename and delete areas, and style area backgrounds and borders;
- a **Layout** tab for global settings (gap, height, card margin, padding);
- a **tab per card** with an inline card editor and placement controls (area, align, margin, overflow), plus **Add card** and **Remove**.

> **Card picker:** the first time you use **Add card** in a session, Home Assistant may not have loaded its card picker yet. If you see a "Card picker not ready" message, click **Add card** once on any dashboard view (you can cancel it) to load it, then come back. This is a Home Assistant limitation shared by other cards' editors.

On a [Layout View](../layout-view/) the same grid is edited right on the dashboard; that page shows it in motion.

## Starters

**A starter builds a grid and its cards from a few answers: an empty LCARS frame, or a whole console with the wiring between its cards.** Open the Layout Studio and choose the **Starters** tab; a card with no cards yet opens there.

- Each starter has a picture, a few settings, and the YAML it builds. **Try in the preview** shows it without changing anything; **Keep** or **Use this starter** puts it into the layout.
- The result is ordinary cards. They are yours to edit afterwards in the Studio's other tabs, and nothing refers back to the starter.
- A starter replaces the card's grid and its cards, and asks first when the card already has cards. Nothing is saved until you save the Studio and the card.
- The layout remembers the starter it was made with and your answers (its `starter` key). Open the Studio on it again and the starter shows those answers; change one and choose **Use again** to build the layout anew. That replaces what you changed in its cards by hand and the cards you added, so the Studio asks first, and says whether anything was changed by hand since the starter built the layout (it tells by the mark in `starter.built`).
- A console starter also sets up its console with the integration when you save: where control values are kept (per device, per user or shared) and each control's starting value. That needs an administrator; for anyone else the console still works, kept per device.

| Starter | Builds |
|---|---|
| Classic: bracket, sweep console, data screen, list, wings | An empty frame of a classic LCARS screen from the [Dashboard Gallery](../../getting-started/dashboard-gallery): its sweeps, bars and sidebar blocks, a heading you type, and named empty areas (such as `display`, `readings`, `controls`) for your cards |
| Picard: display over controls, display with side columns, operations, portrait panel, split screen | The same for the Picard-era screens: thin sweeps, block columns and pill columns around empty areas |
| [Weather console](../weather-console/) | For a tablet or a larger screen. A globe with real day and night and the [weather layers](../astrometrics/layers#weather-layers) that are switched on (or a list of your own) as the main viewer, with a mark and a card for each of your [places](../../configuration/weather-sources). The rail at the left opens [drawers](../layout-view/#areas-that-open-and-close) that make room for themselves: the layers, the marks on the map, the selected place and the alerts in force. The place opens on its days ahead; tabs beside it show charts on the timeline's own hours, the past week, every place side by side and the sky. Tap a mark to select its place, hold it to go a level closer. The levels on the rail go from the globe down to a [regional map, an area map and a street map](../astrometrics/objects/surfaces#map) of the place, and a [timeline](../../core/console-state#a-slider-on-a-key) with PLAY and NOW moves everything in time. The maps use Home Assistant's own map tiles (its Map tiles integration); without it the starter offers the globe alone. **Alert areas** draws [alert areas](../astrometrics/objects/surfaces#areas) on the globe and the maps and lists them in the alert drawer. **Lightning and other events** draws the [geo_location entities](../astrometrics/objects/surfaces#geo-locations) of the sources you tick, each in its own colour. Standard or large text. Set up your places, and switch the layers and alert feeds on, in [Weather Sources](../../configuration/weather-sources) first |

## Coming from custom:layout-card

The LCARdS Layout Card replaces [`custom:layout-card`](https://github.com/thomasloven/lovelace-layout-card) for LCARdS dashboards. Inside `custom:layout-card`, LCARdS cards shrink to their minimum height and `card_margin` is ignored; the layout card has neither problem.

To move a card over, change its `type` to `custom:lcards-layout-card` and remove `layout_type`. The `layout` keys and each card's `view_layout` stay the same.

## Notes

- **One card per area:** nest another layout card (or a stack card) to group several.
- **`grid-gap` is grid-wide:** CSS grid has no per-cell gap.
