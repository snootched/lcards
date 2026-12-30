---
description: "Chart card types with examples: time charts (line, area, column, bar, scatter, heatmap), current-value charts (gauges, pie, donut, polar area, radar, treemap), timelines, range charts (range area, box plot, candlestick), the calendar, sankey and chord, needle gauge, bar race, 24-hour clock and wind rose, sunburst, theme river, 3D charts and mixed charts."
---

# Chart Types

Every chart type with an example, the options some of them have, and how to mix types in one chart. `chart_type` sets the type for the whole chart; the full list is on the [Overview](./#chart-types). [Options by Chart Type](./options-by-type) lists each type's own keys in one place, and which shared options (colours, legend, reference lines ...) each type takes.

## Time charts

**Line, area, column, bar, scatter and heatmap charts plot each series over the time window.** Use them for history: how a value moved over hours, days or weeks.

- Columns and heatmaps read best with [grouping](./series#grouping), one column or cell per bucket.
- A heatmap shades each row on its own scale, from faint (that row's lowest value) to full colour (its highest), so rows in different units still show their ups and downs. Each row's lowest to highest value is written at its right end: compare a row with itself, not with the others.
- `style.heatmap.same_scale: true` shades every row on one scale instead, for rows of one unit: which room is the warmest, and when.
- A horizontal `bar` chart draws one bar per point, labelled with its time on the vertical axis, and puts the values along the bottom; group it so there are only a few bars.

```yaml live
# columns of hourly averages
type: custom:lcards-chart
chart_type: column
sources:
  - entity: sensor.house_power
    name: Power
    group_by:
      func: avg
      duration: 1h
```

```yaml live
# a heatmap of several sensors, one row each
type: custom:lcards-chart
chart_type: heatmap
sources:
  - entity: sensor.kitchen_temperature
    name: Kitchen
    group_by:
      func: avg
      duration: 2h
  - entity: sensor.bedroom_temperature
    name: Bedroom
    group_by:
      func: avg
      duration: 2h
  - entity: sensor.outdoor_temperature
    name: Outside
    group_by:
      func: avg
      duration: 2h
```

```yaml live
# the same rooms on one scale: the warmest row is the brightest
type: custom:lcards-chart
chart_type: heatmap
sources:
  - entity: sensor.kitchen_temperature
    name: Kitchen
    group_by:
      func: avg
      duration: 2h
  - entity: sensor.bedroom_temperature
    name: Bedroom
    group_by:
      func: avg
      duration: 2h
  - entity: sensor.outdoor_temperature
    name: Outside
    group_by:
      func: avg
      duration: 2h
style:
  heatmap:
    same_scale: true
```

```yaml live
# individual readings as points
type: custom:lcards-chart
chart_type: scatter
graph_span: 6h
sources:
  - entity: sensor.house_power
    name: Power readings
```

::: details More about time charts
- **Scatter points** are 6 px unless `style.markers.size` says otherwise, and the legend sits at the top unless `style.legend.position` says otherwise.
- **The X axis** shows time. For other kinds of X values set `xaxis_type: category` or `numeric`.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `chart_type` | string | `line` | `line`, `area`, `column`, `bar`, `scatter` or `heatmap` for a time chart |
| `xaxis_type` | string | `category` for `bar`, else `datetime` | `datetime`, `category` or `numeric` |
| `style.heatmap.same_scale` | boolean | `false` | On a heatmap: shade every row on one scale, from the lowest value of them all to the highest |

## Current-value charts

**Gauges (`radialBar`), `pie`, `donut`, `polarArea`, `radar` and `treemap` show the latest value of each series, not its history.** Use them for "right now": battery levels, where the power is going, rooms compared.

- Each series becomes one gauge, slice, spoke or rectangle, named after the series. Pie, donut and polar area charts show their legend unless `style.legend.show` is `false`, because it names the slices; gauges show it when there is more than one.
- Several series read better than one: a pie of one value is a full circle.
- An entity series loads only its current value, not the window's history, so a busy sensor costs no more than a quiet one. While an entity has no number (`unavailable`, say), its value shows as 0.

```yaml live
# a donut of current values
type: custom:lcards-chart
chart_type: donut
sources:
  - entity: sensor.kitchen_power
    name: Kitchen
  - entity: sensor.office_power
    name: Office
  - entity: sensor.garage_power
    name: Garage
```

```yaml live
# room temperatures compared on a radar
type: custom:lcards-chart
chart_type: radar
sources:
  - entity: sensor.kitchen_temperature
    name: Kitchen
  - entity: sensor.bedroom_temperature
    name: Bedroom
  - entity: sensor.office_temperature
    name: Office
  - entity: sensor.outdoor_temperature
    name: Outside
  - entity: sensor.garage_temperature
    name: Garage
```

```yaml live
# where the power is going right now, as a treemap
type: custom:lcards-chart
chart_type: treemap
sources:
  - entity: sensor.kitchen_power
    name: Kitchen
  - entity: sensor.office_power
    name: Office
  - entity: sensor.garage_power
    name: Garage
  - entity: sensor.laundry_power
    name: Laundry
```

```yaml live
# the same four values as polar areas
type: custom:lcards-chart
chart_type: polarArea
sources:
  - entity: sensor.kitchen_power
    name: Kitchen
  - entity: sensor.office_power
    name: Office
  - entity: sensor.garage_power
    name: Garage
  - entity: sensor.laundry_power
    name: Laundry
```

**Slices and rings: gaps, rounded corners, part of a circle, a round radar.** These change the drawing, not the values.

- `style.pie` shapes pie, donut and polar area slices: `gap` (degrees between them), `border_radius` (rounded corners), `start_angle` and `end_angle` (part of a circle, in the gauge's degrees clockwise from the top), and on a donut `hollow` (the hole, in percent).
- A half ring (`start_angle: -90`, `end_angle: 90`) is drawn over the middle of the card and fills its width, like a half gauge.
- `style.radar.shape: circle` draws round rings instead of straight lines, and `style.radar.bands` shades every other ring.
- `style.treemap.gap` and `style.treemap.border_radius` set the space between a treemap's rectangles and their corners: a wider gap and rounded corners read as LCARS blocks.

```yaml live
# a half ring of rounded, separated slices
type: custom:lcards-chart
chart_type: donut
sources:
  - entity: sensor.kitchen_power
    name: Kitchen
  - entity: sensor.office_power
    name: Office
  - entity: sensor.garage_power
    name: Garage
style:
  pie:
    start_angle: -90
    end_angle: 90
    gap: 3
    border_radius: 8
    hollow: 70
```

```yaml live
# a round radar with shaded rings, like a sensor scope
type: custom:lcards-chart
chart_type: radar
sources:
  - entity: sensor.kitchen_temperature
    name: Kitchen
  - entity: sensor.bedroom_temperature
    name: Bedroom
  - entity: sensor.office_temperature
    name: Office
  - entity: sensor.outdoor_temperature
    name: Outside
  - entity: sensor.garage_temperature
    name: Garage
style:
  radar:
    shape: circle
    bands: true
```

::: details More about current-value charts
- **Radar:** the web is sized to fill the card (with room for the axis names) and centred, so a three-axis triangle doesn't leave the bottom empty. There is no line-chart grid behind it.
- **Polar area:** every series gets the same angle and its value sets how far out the slice reaches.
- **Treemap:** each rectangle carries its series name and value. It is coloured by value (below 25 blue, below 50 green, below 75 orange, then red) unless the series has its own `color`.
- **Resizing:** these layouts follow the card when it changes size; raw options still override them.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `chart_type` | string | `line` | `radialBar`, `pie`, `donut`, `polarArea`, `radar` or `treemap` for a current-value chart |
| `style.legend.show` | boolean | on for `pie`, `donut` and `polarArea`; on for `radialBar` with more than one series | Show the legend: see [style.legend](./labels#style-legend) |
| `style.radar.min` | number | `0` | `radar`: the value at the middle, shared by every spoke |
| `style.radar.max` | number | just above the highest value | `radar`: the value at the rim |
| `style.radar.shape` | string | `polygon` | `radar`: `polygon` (straight lines) or `circle` (round rings) |
| `style.radar.bands` | boolean | `false` | `radar`: shade every other ring |
| `style.pie.gap` | number | `0` | `pie`, `donut`, `polarArea`: degrees between the slices (0 to 20) |
| `style.pie.border_radius` | number | `0` | `pie`, `donut`, `polarArea`: corner radius of the slices, px (0 to 50) |
| `style.pie.start_angle` | number | `0` | `pie`, `donut`, `polarArea`: where the slices start, degrees clockwise from the top |
| `style.pie.end_angle` | number | a full circle | `pie`, `donut`, `polarArea`: where they end; part of a circle is fitted to the card |
| `style.pie.hollow` | number | `60` | `donut`: the hole, percent of the radius (0 to 95) |
| `style.treemap.gap` | number | `2` | `treemap`: space between the rectangles, px (0 to 30) |
| `style.treemap.border_radius` | number | `0` | `treemap`: corner radius of the rectangles, px (0 to 40) |

## Gauges

**A `radialBar` chart draws one gauge per series, and a few `style` keys shape the arc and the numbers.** Values from 0 to 100 fill the arc, so it suits percentages such as batteries and humidity.

- One gauge shows its name and value in the middle. Several gauges are rings inside one another, and the legend shows each one's value.
- The arc is fitted to the card: a half-circle gauge (start and end angles within -90 to 90, the default) fills the card's height instead of reserving room for the missing lower half.

```yaml live
type: custom:lcards-chart
chart_type: radialBar
sources:
  - entity: sensor.phone_battery
    name: Phone
  - entity: sensor.tablet_battery
    name: Tablet
style:
  gauge:
    start_angle: -135
    end_angle: 135
    percent: true
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.gauge.start_angle` | number | `-90` | Where the arc starts, degrees (-360 to 360; `0` is the top) |
| `style.gauge.end_angle` | number | `90` | Where the arc ends, degrees (`0` to `360` draws a full ring) |
| `style.gauge.hollow` | number | `65` | The empty middle, percent of the radius (0 to 95); lower makes thicker rings |
| `style.gauge.total` | boolean | `false` | With several gauges: show their sum in the centre |
| `style.gauge.percent` | boolean | `false` | Show each value as a percent: adds a % sign and rounds them |

## Timelines

**A `rangeBar` chart is a timeline: each series is a row, and each stretch of time the entity held one state is a bar in that state's colour.** Use it for anything that changes state rather than value: a thermostat heating and cooling, a media player, doors, a mode selector.

- Each series is an entity's history, drawn state by state (`heat`, `playing`, `on`); statistics and data sources can't feed a timeline, and the card says so.
- Bars take the theme's state colours, as Home Assistant's own history does: HA-LCARS colours heating orange and cooling blue. States the theme leaves out take graph colours, each state keeping its own.
- `color` on a series sets the colours yourself: one colour for every bar, or a colour per state with the same keys as the other cards' state colours (an exact state, then `active`, `inactive`, `unavailable`, then `default`).
- `states` draws only some states and leaves gaps for the rest; `min_duration` hides states shorter than it, such as a thermostat flickering for a few seconds.

```yaml live
# a thermostat and a media player over the last day
type: custom:lcards-chart
chart_type: rangeBar
graph_span: 24h
sources:
  - entity: climate.demo_hall
    name: Hall
    min_duration: 10min
  - entity: media_player.demo_lounge
    name: Lounge
    states:
      - active
```

::: details More about timelines
- **The bar's label** is the state as Home Assistant writes it (translated); labels too long for their bar are hidden. `style.timeline.show_labels: false` hides them all.
- **The tooltip** shows the row, the state, when it started and ended, and how long it lasted.
- **The last bar** runs to now and grows as time passes.
- **Active and inactive** follow Home Assistant's split, which differs from domain to domain: a lock is active when unlocked, a cover when not closed, a climate entity in every mode but `off`. `unavailable` covers `unknown` too.
- **Series with the same name** share a row (`style.timeline.group_rows`): give two series the same `name` to put them on one row.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `color` | colour / map | the theme's state colours | On each series: one colour for every bar, or a colour per state (`heat: var(--lcars-orange)`, `active`, `inactive`, `unavailable`, `default`) |
| `states` | list | every state | On each series: the states to draw, exact states and the words `active`, `inactive` and `unavailable` |
| `min_duration` | string | - | On each series: a state shorter than this joins the one before it (`30s`, `10min`) |
| `style.timeline.group_rows` | boolean | `true` | Series with the same name share one row |
| `style.timeline.show_labels` | boolean | `true` | Show the state on the bars |

## Range charts

**`rangeArea`, `boxPlot` and `candlestick` charts draw several values per point: a low and a high, the spread, or open, high, low and close.** `group_by` builds them from any series, one per time bucket.

- Set the series' `group_by.func` to what the chart needs (table below). Without it, the card shows a message saying which `func` to use.
- A `rangeArea` can also come straight from [long-term statistics](./series#long-term-statistics), with no grouping: the band runs from each period's minimum to maximum.

```yaml live
# open, high, low and close every 3 hours
type: custom:lcards-chart
chart_type: candlestick
graph_span: 2d
sources:
  - entity: sensor.outdoor_temperature
    name: Outside
    group_by:
      func: ohlc
      duration: 3h
```

```yaml live
# the low and high of each day written on its candle, and the week's average across
type: custom:lcards-chart
chart_type: candlestick
graph_span: 7d
style:
  data_labels:
    show: true
sources:
  - entity: sensor.outdoor_temperature
    name: Outside
    marks:
      - average
    group_by:
      func: ohlc
      duration: 1d
```

```yaml live
# the spread of a busy sensor each day
type: custom:lcards-chart
chart_type: boxPlot
graph_span: 7d
sources:
  - entity: sensor.house_power
    name: Power spread per day
    group_by:
      func: box
      duration: 1d
```

```yaml live
# a daily low-to-high band from statistics
type: custom:lcards-chart
chart_type: rangeArea
graph_span: 14d
sources:
  - entity: sensor.outdoor_temperature
    name: Daily range
    statistics:
      type: mean
      period: day
```

| Chart type | Set the series' `group_by.func` to |
|------------|-----------------------------------|
| `rangeArea` | `minmax`. Or use long-term statistics without `group_by` |
| `boxPlot` | `box` |
| `candlestick` | `ohlc` |

::: details More about range charts
- **Candlestick colours:** one series draws green candles for up and red for down. Two or more series draw each series' candles in its own colour (full for up, darker for down), so they match the legend and stay apart. Set `style.colors.candlestick.up` and `down` to choose.
- **Range areas** draw straight edges and a light fill (opacity `0.35`) unless `style.stroke.curve` or `style.fill.opacity` say otherwise.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `group_by.func` | string | `avg` | On each series: `minmax`, `box` or `ohlc` for these charts. See [Grouping](./series#grouping) |
| `style.box_plot.color` | colour | `var(--lcars-blue)` | `boxPlot`: colour of the boxes |
| `style.colors.candlestick.up` | colour | the theme's success colour | `candlestick`: colour of rising candles |
| `style.colors.candlestick.down` | colour | the theme's error colour | `candlestick`: colour of falling candles |

## Calendar

**A `calendar` chart lays out days like a wall calendar, weeks running across, and shades each day by its value.** Use it for daily totals or averages over weeks or months: energy used, rain, how warm each day was.

- Use one series with one value per day: [long-term statistics](./series#long-term-statistics) with `period: day`, or a series [grouped](./series#grouping) by `1d`. A day with several values shows their average.
- The window sets which days show: `graph_span: 90d` is about three months. Weeks start on the day your Home Assistant profile sets.
- `style.calendar.orient: vertical` runs the weeks down the card instead of across, for a tall card.

```yaml live
type: custom:lcards-chart
chart_type: calendar
graph_span: 90d
sources:
  - entity: sensor.house_energy
    name: Energy
    statistics:
      type: change
      period: day
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `chart_type` | string | `line` | `calendar` for a calendar of days |
| `color` | colour | the first series colour | On the series: the colour the busiest days are shaded in |
| `style.calendar.orient` | string | `horizontal` | `horizontal` (weeks across) or `vertical` (weeks down) |

## Sankey

**A `sankey` chart shows where power or energy goes: grid and solar into the house, the house out to its rooms and devices.** Each series is a box as big as its value, and you say where it sits: `part_of` puts it inside another box, `feeds` makes it a supply flowing into one.

- A `part_of` name that no series has makes a box of its own (a room, a circuit), as big as what is inside it. Series left at the top stand side by side under a total box.
- A supply with `feeds: Total` (the total box's name) feeds everything at the top, so solar and grid can supply all your rooms without a House box.
- A box with its own series (a house meter) shows what its parts don't account for as an untracked box.
- With [long-term statistics](./series#long-term-statistics), a box is the total over the window (energy for the day, say); otherwise its latest value.
- The same config draws as a ring of arcs with `chart_variant: chord`: see [Chord](#chord).

```yaml live
type: custom:lcards-chart
chart_type: sankey
sources:
  # supplies, on the left
  - entity: sensor.grid_power
    name: Grid
    feeds: House
  - entity: sensor.solar_power
    name: Solar
    feeds: House
  # the house's parts: the kitchen is a box without a series of its own
  - entity: sensor.fridge_power
    name: Fridge
    part_of: Kitchen
  - entity: sensor.kettle_power
    name: Kettle
    part_of: Kitchen
  - entity: sensor.office_power
    name: Office
    part_of: House
style:
  sankey:
    boxes:
      - name: Kitchen
        part_of: House
```

**From your areas, without listing every meter:** one source covers the rooms, its [`filter`](./series#entities-from-home-assistant) keeps the power meters (a room's lights and thermometers stay out), and `style.sankey.levels` puts each under its room. Grid and solar feed the total, so every room.

```yaml live
type: custom:lcards-chart
chart_type: sankey
sources:
  - entity: sensor.grid_power
    name: Grid
    feeds: Total
  - entity: sensor.solar_power
    name: Solar
    feeds: Total
  # every power meter in the kitchen and the office
  - target:
      area_id:
        - kitchen
        - office
    filter:
      device_class: power
style:
  sankey:
    levels:
      - area
```

**The look: which way the flows run, how the boxes line up and how they are coloured.** These change the drawing, never the flows.

- `orient: vertical` runs the flows top to bottom, each box's label under it.
- `nodes.align` lines the boxes up: `justify` (the default) puts every box without parts in the last column, `left` places each by its depth from the start, `right` by how far it is from the end.
- `nodes.color_by: depth` gives each column one colour, from the palette in order; a series' own `color` still wins.
- `links.color` colours the flows: `gradient` (the default), `source` (the box a flow leaves), `target` (the box it enters), or one colour for all.

```yaml live
type: custom:lcards-chart
chart_type: sankey
sources:
  - entity: sensor.grid_power
    name: Grid
    feeds: House
  - entity: sensor.fridge_power
    name: Fridge
    part_of: Kitchen
  - entity: sensor.kettle_power
    name: Kettle
    part_of: Kitchen
  - entity: sensor.office_power
    name: Office
    part_of: House
style:
  sankey:
    boxes:
      - name: Kitchen
        part_of: House
    # top to bottom, every room's meters in the last row, a colour per row
    orient: vertical
    nodes:
      align: right
      color_by: depth
      width: 24
    links:
      color: source
      curveness: 0.3
```

::: details More about sankey charts
- **Rooms and floors:** `style.sankey.levels` puts series that are part of nothing under their area (and floor) in Home Assistant, without any `part_of`. `style.sankey.boxes` places a box that has no series, such as a room on a floor.
- **Names:** a box is named by its series' `name` (the entity's name when it has none); every `part_of` and `feeds` must spell it the same way. Renaming the total in the chart studio carries its supplies along.
- **Left out:** a box that would end up inside itself, and a series with nothing flowing.
- **In the chart studio:** a sankey's Data tab has two steps. **1. What to measure** is the series list: a series per meter, or one for every entity of a label or area. **2. How it flows** is a board, the one place that sets where each box goes: drag a box into another to make it a part, onto Fed by to make it a supply, onto Top level's Fed by to feed everything, or tap a box for the same choices in a menu (a box without a series can also be renamed or deleted there). The board also groups what's at the top by area or floor. The meters an area series brings in show one by one; moving one asks whether to move only it (the series then leaves it out with `exclude` and it gets a series of its own) or all of them. The Appearance tab's Sankey section has the look.
- **Chord:** the look keys apply to the flow drawing only; [Chord](#chord) draws its own ring.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `part_of` | string | - | On a series: the box it is part of (a flow from that box to this one) |
| `feeds` | string | - | On a series: the box it supplies (a flow from this one into that box) |
| `style.sankey.boxes` | list | - | Boxes without a series: each a `name` with its own `part_of` or `feeds` |
| `style.sankey.levels` | list | - | `area`, `floor`: put series that are part of nothing under their place in Home Assistant |
| `style.sankey.total_name` | string | `Total` | The box that holds the boxes at the top; `feeds` with this name feeds everything |
| `style.sankey.untracked` | boolean | `true` | Show what a box's parts don't account for |
| `style.sankey.untracked_name` | string | `Untracked` | The name of the untracked boxes |
| `style.sankey.orient` | string | `horizontal` | `horizontal` (left to right) or `vertical` (top to bottom) |
| `style.sankey.nodes.align` | string | `justify` | Where boxes line up: `justify`, `left` or `right` |
| `style.sankey.nodes.width` | number | `18` | A box's thickness across the flow, px (2 to 80) |
| `style.sankey.nodes.gap` | number | `12` | Space between the boxes of a column, px (0 to 80) |
| `style.sankey.nodes.color_by` | string | `series` | `series` (each box its series' colour) or `depth` (a colour per column) |
| `style.sankey.links.color` | string | `gradient` | `gradient`, `source`, `target`, or one colour for every flow |
| `style.sankey.links.curveness` | number | `0.5` | How much the flows curve: 0 straight, 1 most |
| `style.fill.opacity` | number | `0.45` | How strongly the flows are coloured |

## Chord

**`chart_variant: chord` draws a sankey as a ring: each box is an arc as big as what flows through it, and each flow a ribbon between two arcs.** It suits power that goes many ways at once, where the sankey's columns get crowded.

- Everything is the sankey's: the same sources, `part_of`, `feeds` and `style.sankey` keys, so switching `chart_variant` redraws the same flows. The colours match too.
- The total box the sankey draws over several boxes at the top is left out, because it would fill half the ring. When a supply feeds it (`feeds: Total`), it stays: it is where the supplies go.
- Point at an arc to bring forward the ribbons that touch it.

```yaml live
type: custom:lcards-chart
chart_type: sankey
chart_variant: chord
sources:
  # supplies
  - entity: sensor.grid_power
    name: Grid
    feeds: House
  - entity: sensor.solar_power
    name: Solar
    feeds: House
  # the house's parts
  - entity: sensor.kitchen_power
    name: Kitchen
    part_of: House
  - entity: sensor.office_power
    name: Office
    part_of: House
  - entity: sensor.garage_power
    name: Garage
    part_of: House
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `chart_variant` | string | `flow` | `chord` for the ring |
| [Sankey keys](#sankey) | | | `part_of`, `feeds` and `style.sankey`, as on the sankey; `style.sankey.total_name` names a total only when a supply feeds it. Of the look keys only `style.sankey.links.color` applies: the ribbons in a gradient, their source's or target's colour, or one colour |
| `style.data_labels.show` | boolean | `true` | The box names round the ring |
| `style.fill.opacity` | number | `0.45` | How strongly the ribbons are coloured |

## Needle gauge

**A `gauge` chart is a dial with ticks and a needle, the value large in the middle: the classic gauge for a level, a speed or a load.** One needle per series.

- A series colour by value (`above:N`, `between:N:M`, `default`, see [Colours by value](./series#colours-by-value)) bands the dial, and the needle takes the colour of the band it points at.
- For rings instead of a needle, see [Gauges](#gauges) (`radialBar`).
- `style.gauge.progress` fills the arc up to the value; with a colour by value, in the band the value is in. `style.gauge.needle` is `needle`, `arrow` (a short wedge at the rim) or `none`, and `style.gauge.ticks: false` leaves out the ticks and numbers: no needle, a filled arc and no ticks make a ring gauge.

```yaml live
type: custom:lcards-chart
chart_type: gauge
sources:
  - entity: sensor.living_room_humidity
    name: Humidity
    unit: "%"
    color:
      above:70: var(--lcars-red)
      between:40:70: var(--lcars-orange)
      default: var(--lcars-blue)
```

```yaml live
# a ring gauge: the arc filled to the value, an arrow at its end, no ticks
type: custom:lcards-chart
chart_type: gauge
sources:
  - entity: sensor.living_room_humidity
    name: Humidity
    unit: "%"
style:
  gauge:
    progress: true
    needle: arrow
    ticks: false
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.gauge.min` | number | `0` | The lowest value on the dial |
| `style.gauge.max` | number | `100` | The highest value on the dial |
| `style.gauge.start_angle` | number | `-135` | Where the dial starts, degrees clockwise from the top |
| `style.gauge.end_angle` | number | `135` | Where the dial ends |
| `style.gauge.needle` | string | `needle` | What points at the value: `needle`, `arrow` or `none` |
| `style.gauge.progress` | boolean | `false` | Fill the arc up to the value |
| `style.gauge.ticks` | boolean | `true` | The ticks and numbers round the arc |

## Bar race

**A `barRace` chart ranks its series: one bar each, highest first, sliding into a new order as the values change.** Good for "who is using the most right now", especially with a [source that targets a label](./series#entities-from-home-assistant).

```yaml live
type: custom:lcards-chart
chart_type: barRace
sources:
  - entity: sensor.kitchen_power
    name: Kitchen
  - entity: sensor.office_power
    name: Office
  - entity: sensor.garage_power
    name: Garage
  - entity: sensor.laundry_power
    name: Laundry
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.bar_race.max_items` | number | every series | Show only the highest few |
| `style.bar.border_radius` | number | `0` | Rounded bar ends, px |

## 24-hour clock

**A `polarBar` chart is a 24-hour clock: a bar for each hour of the day around a dial, midnight at the top, as long as that hour's value over the window.** It shows the daily rhythm: when power is used, when the house is warm.

- Use a window of several days (`graph_span: 7d`) so each hour is an average of many days. A series' `group_by.func` of `sum`, `max`, `min` or `last` changes how the hours are combined.
- Hours are in your Home Assistant time zone; several series stack.
- The scale fits the values, so small differences show (a temperature sits far from 0); the rings are labelled with their values.
- For wind, the same chart type draws a wind rose: see [Wind rose](#wind-rose).

```yaml live
type: custom:lcards-chart
chart_type: polarBar
graph_span: 7d
sources:
  - entity: sensor.house_power
    name: Power
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `chart_type` | string | `line` | `polarBar` for a 24-hour clock |
| `group_by.func` | string | `avg` | On a series: how an hour's values combine (`avg`, `sum`, `max`, `min`, `last`) |

## Wind rose

**`chart_variant: wind_rose` turns the `polarBar` chart into a wind rose: a bar for each compass direction, as long as the share of the time the wind blew from there, split into speed ranges.** It answers where the wind usually comes from and how strong it is from each side.

- The first series is the wind direction in degrees (0 is north, 90 east), the second the wind speed. Both read [entity history](./series#where-the-data-comes-from) as it was recorded: no statistics, data sources or `group_by`.
- Each reading counts for as long as it held, so a sensor that reports more often in gusts does not count twice.
- Use a window of several days (`graph_span: 7d`) for a settled picture. North is at the top and the directions run clockwise.
- A direction sensor that reports text (`NNW`) can't be read yet: the card says so. Use a sensor or attribute in degrees.

```yaml live
type: custom:lcards-chart
chart_type: polarBar
chart_variant: wind_rose
graph_span: 7d
sources:
  # first the direction (degrees), then the speed
  - entity: sensor.wind_direction
    name: Direction
  - entity: sensor.wind_speed
    name: Speed
style:
  wind_rose:
    directions: 16
    speeds: [5, 10, 15, 20]
    calm: 2
```

::: details More about wind roses
- **Speed ranges:** `speeds` lists where each range starts, in the speed sensor's unit; `[5, 10, 15, 20]` makes 0 to 5, 5 to 10, 10 to 15, 15 to 20 and over 20. Without it, the chart splits the highest speed into five even ranges.
- **Calm:** speeds below `calm` are left out of the directions and shown as a share in the middle. With `calm` set, the first range starts at it.
- **Colours:** each speed range takes a colour from `style.colors.series`, in order; `style.theme.monochrome` makes them shades of one colour, the slowest range at full colour.
- **Tooltip:** a direction's total share, then each speed range in it.
- **The wind at one time:** with a [`cursor`](./series#cursor) a mark stands at the rim, at the direction the wind blows from now, or at the hour of a timeline the cursor follows. For a [place](./series#the-weather-at-a-place) that hour can lie ahead; for an entity only in the past.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `chart_variant` | string | `clock` | `wind_rose` for a wind rose |
| `cursor.offset` | number | - | Hours from now: a mark at the rim shows where the wind blows from then |
| `style.wind_rose.directions` | number | `16` | Compass directions: `8`, `16` or `32` |
| `style.wind_rose.speeds` | list | five even ranges | Where each speed range starts, in the speed's unit |
| `style.wind_rose.calm` | number | - | Speeds below this count as calm, shown in the middle |
| `style.legend.show` | boolean | `true` | The speed ranges |
| `style.fill.opacity` | number | `0.9` | How solid the bars are |

## Sunburst

**A `sunburst` chart puts your series in rings by where they are in Home Assistant: floors in the middle, areas around them, each slice as big as its value.** Use it for where the power is going, room by room.

- The rings come from each entity's floor, area and device in Home Assistant; `style.sunburst.levels` picks which. An entity without an area goes under Other.
- A series' own `path` (a list of ring names) wins: use it for data sources or anything without an area.
- Each ring in the middle has its own colour, and the rings around it are lighter shades of it; a series' own `color` colours its slice.
- Click a ring to zoom into it; click the middle to go back.

```yaml live
type: custom:lcards-chart
chart_type: sunburst
sources:
  - entity: sensor.kitchen_power
    name: Kitchen
    path: [Ground floor]
  - entity: sensor.laundry_power
    name: Laundry
    path: [Ground floor]
  - entity: sensor.office_power
    name: Office
    path: [Upstairs]
  - entity: sensor.garage_power
    name: Garage
    path: [Outside]
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.sunburst.levels` | list | `[area]` | The rings from the middle out: any of `floor`, `area`, `device` |
| `path` | list | - | On a series: its rings, from the middle out (instead of Home Assistant's) |
| `style.sunburst.border_radius` | number | `3` | Corner radius of the segments, px (0 to 30) |
| `style.sunburst.labels.rotate` | string | `radial` | Which way the names run: `radial` (outward), `tangential` (round the ring) or `none` (level) |

## Theme river

**A `themeRiver` chart lets every series flow along the time axis as a band, the bands stacked around a middle line.** It shows how a whole is made up over the day: which rooms used the power, and when.

- [Group](./series#grouping) the series over the same buckets so their bands line up.

```yaml live
type: custom:lcards-chart
chart_type: themeRiver
graph_span: 12h
sources:
  - entity: sensor.kitchen_power
    name: Kitchen
    group_by:
      duration: 30min
  - entity: sensor.office_power
    name: Office
    group_by:
      duration: 30min
  - entity: sensor.garage_power
    name: Garage
    group_by:
      duration: 30min
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `chart_type` | string | `line` | `themeRiver` for a theme river |
| `style.fill.opacity` | number | `0.85` | How solid the bands are |

## 3D skyline

**A `bar3D` chart is a 3D block of bars: the hours of the day across, the days back into the scene, each bar as tall as that hour's value.** Days of warm afternoons or busy evenings rise up as ridges. Drag it to turn it.

- Use a window of several days (`graph_span: 7d` or more). One series is shaded from blue (low) through its colour to red (high).
- `style.grid3d.rows: weekday` gives a row for each day of the week instead, every week of the window combined into it: a punch card of the weekly rhythm.
- Several series stack on top of each other, each in its own colour, so the top of each bar is their total.
- `style.grid3d.colors` lists colours of your own from low to high, and `style.grid3d.camera_distance` moves the camera: 0.7 fills more of a wide, low card.
- It draws with WebGL, so it needs a device that has it (any current browser or tablet).

```yaml live
type: custom:lcards-chart
chart_type: bar3D
graph_span: 7d
sources:
  - entity: sensor.demo_outdoor_temperature
    name: Outside
    unit: °C
style:
  grid3d:
    rotate: true
```

This one is a punch card of two weeks of power use, the bars see-through:

```yaml live
type: custom:lcards-chart
chart_type: bar3D
graph_span: 14d
sources:
  - entity: sensor.demo_power
    name: Power
    unit: W
    opacity: 0.6
style:
  grid3d:
    rows: weekday
```

::: details More about the 3D charts
- **Stacking:** a stack lines its series up hour by hour; an hour a series has no value for counts as 0.
- **Days of the week** start on the first day of the week set in your Home Assistant profile.
- **Reduced motion:** `style.grid3d.rotate` does nothing when your device asks for reduced motion.
- **The camera, light and look** are Apache ECharts options: set them under [`style.echarts_options`](./styling#raw-echarts-options) (`grid3D.viewControl`, `grid3D.light`), or on a series under its `echarts_options` (`shading: realistic`).
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `chart_type` | string | `line` | `bar3D` for a 3D skyline |
| `style.grid3d.rotate` | boolean | `false` | Turn slowly by itself (not when your device asks for reduced motion) |
| `style.grid3d.rows` | string | `day` | `day`: a row for each day of the window; `weekday`: a row for each day of the week |
| `style.grid3d.colors` | list | blue, the series' colour, red | The colours from the lowest value to the highest (one series only) |
| `style.grid3d.camera_distance` | number | `1` | How far the camera stands, 0.2 to 4: 2 is twice as far |
| `style.fill.opacity` | number | `1` | How see-through the bars are, 0 to 1 |
| `opacity` | number | `style.fill.opacity` | On a series: how see-through its bars are |
| `group_by.func` | string | `avg` | On a series: how an hour's values combine |

## 3D surface

**A `surface` chart draws the 3D skyline's grid as one smooth sheet: hours across, days back, the height that hour's value.** The daily rhythm shows as hills and valleys, shaded from blue (low) to red (high).

- Use one series over several days (`graph_span: 7d` or more); `style.grid3d.rows: weekday` folds the window into a week, as on the [3D skyline](#_3d-skyline).
- An hour with no value leaves a hole in the sheet, such as the hours still to come today.

```yaml live
type: custom:lcards-chart
chart_type: surface
graph_span: 7d
sources:
  - entity: sensor.demo_outdoor_temperature
    name: Outside
    unit: °C
style:
  grid3d:
    camera_distance: 0.8
    colors:
      - var(--lcars-blue)
      - var(--lcars-orange)
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `chart_type` | string | `line` | `surface` for a 3D surface |
| `style.surface.wireframe` | boolean | `true` | Draw the grid lines on the sheet |
| `style.grid3d.rotate` | boolean | `false` | Turn slowly by itself |
| `style.grid3d.rows` | string | `day` | `day` or `weekday`, as on the 3D skyline |
| `style.grid3d.colors` | list | blue, the series' colour, red | The colours from the lowest value to the highest |
| `style.grid3d.camera_distance` | number | `1` | How far the camera stands, 0.2 to 4: 2 is twice as far |
| `style.fill.opacity` | number | `1` | How see-through the sheet is, 0 to 1 |

## 3D scatter

**A `scatter3D` chart puts three series against each other, the first on the x axis, the second on y and the third on z, with a dot for every moment over the window.** Values that move together show as a shape: here, a day of outside temperature against humidity against power.

- At each moment it takes every series' latest value, so [group](./series#grouping) the series over the same buckets for one dot per bucket.
- A fourth series colours the dots by its value, from blue (low) to red (high). Without one, the dots fade from the oldest to the newest.

```yaml live
type: custom:lcards-chart
chart_type: scatter3D
graph_span: 24h
sources:
  - entity: sensor.demo_outdoor_temperature
    name: Outside
    unit: °C
    group_by:
      duration: 30min
  - entity: sensor.demo_humidity
    name: Humidity
    unit: "%"
    group_by:
      duration: 30min
  - entity: sensor.demo_power
    name: Power
    unit: W
    group_by:
      duration: 30min
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `chart_type` | string | `line` | `scatter3D` for a 3D scatter |
| `style.markers.size` | number | `6` | The size of the dots |
| `style.markers.shape` | string | `circle` | The shape of the dots |
| `style.grid3d.rotate` | boolean | `false` | Turn slowly by itself |
| `style.grid3d.camera_distance` | number | `1` | How far the camera stands, 0.2 to 4: 2 is twice as far |

## Mixing chart types

**A series' `type` overrides the chart type, so one chart can show columns and lines together.** Give the line its own [Y axis](./series#y-axes) when the two have different units.

- In a mixed chart, columns are sized by the closest pair of points in any series. If the line has a reading every few minutes, the columns become thin lines: group the line to the same bucket length as the columns (here `1h`).

```yaml live
type: custom:lcards-chart
chart_type: line
sources:
  - entity: sensor.energy_consumption
    name: Energy per hour
    type: column
    unit: kWh
    group_by:
      func: delta
      duration: 1h
  - entity: sensor.outdoor_temperature
    name: Outside
    yaxis_id: temperature
    group_by:
      func: avg
      duration: 1h
yaxis:
  - id: energy
  - id: temperature
    opposite: true
```

::: details More about mixed charts
- **Scatter series** in a mixed chart get 6 px points unless `style.markers.size` is set.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `type` | string | `chart_type` | On a series: `line`, `area`, `column` (or `bar`, the same), `scatter`, [`blocks` or `arrows`](#blocks-and-arrows), or [`auto`](#automatic-drawing) |

## Blocks and arrows

**Two drawings are for a single series: `type: blocks` for an index such as UV or air quality, and `type: arrows` for a direction such as the wind's.**

- `blocks` draws each value as a block for as long as it held, brighter for a higher value, with the value written where it changes. An index moves in steps, so a line says less.
- `arrows` stands arrows under the plot that point the way the wind blows, from a number of degrees it comes from (0 is north). It goes with a line of the wind's speed.
- `blocks` also draws words: a door's `open` and `closed`, a pump's `on` and `off`. The word stands on its block, and a thing at rest (off, closed, idle) is dark.
- Neither takes part in the Y axis, so the line beside them keeps its own scale.

```yaml live
type: custom:lcards-chart
chart_type: line
graph_span: 24h
height: 180
yaxis:
  - id: index
    min: 0
    max: 11
sources:
  - entity: sensor.demo_uv_index
    type: blocks
    name: UV index
```

```yaml live
type: custom:lcards-chart
chart_type: line
graph_span: 24h
sources:
  - entity: sensor.demo_wind_speed
    name: Wind
  - entity: sensor.demo_wind_direction
    type: arrows
    name: Direction
```

::: details More about blocks and arrows
- **How bright a block is** goes from the Y axis' `min` to its `max`. Without them it goes from 0 to the next round number over the highest value.
- **A `color` by value** (`above:6: red`) colours the blocks by their level instead.
- **Arrows are spaced to the chart's width**: one every hour, or every 2, 3, 6 or more hours when they would touch.
- **A chart of blocks alone** has no axis numbers: the values are on the blocks.
:::

## Automatic drawing

**`type: auto` on a series picks the drawing by the kind of data it has.** It is for a chart whose entity comes from a [console key](../../core/console-state#an-entity-from-a-key), where you can't know which kind it will be.

- **A line** for a number that moves: a temperature, a wind speed, a water level.
- **Columns** for an amount, such as rain. A counter that only climbs (a rain total, energy) is drawn as what each hour added.
- **Blocks** for words (`open`, `on`) and for an index such as air quality or UV.
- **Arrows** for a direction in degrees.

```yaml live
type: custom:lcards-chart
chart_type: line
graph_span: 24h
sources:
  - entity: sensor.demo_temperature
    type: auto
    name: Hall
```

::: details How the kind is found
- **From the entity's own details:** its device class, its state class and its unit. A state that is not a number and has no unit is a word.
- **An attribute is told by its name:** `wind_bearing` is arrows, `uv_index` and `air_quality` are blocks, `precipitation` is columns, `condition` is blocks of words, and any other is a line.
- **A `group_by` you write** is kept; only a counter without one gets hourly differences.
:::
