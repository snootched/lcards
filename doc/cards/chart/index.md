---
description: "Chart card: plot Home Assistant sensors as lines, areas, columns, gauges, range bands, timelines, a calendar, a sankey of your power, 3D charts and more, from entity history, long-term statistics or LCARdS data sources."
moved_anchors:
  where-the-data-comes-from: /cards/chart/series#where-the-data-comes-from
  gallery: /cards/chart/types
  full-examples: /cards/chart/examples
  weather-panel: /cards/chart/examples#weather-panel
  energy-fortnight: /cards/chart/examples#energy-fortnight
  power-monitor: /cards/chart/examples#power-monitor
  common-properties: /cards/common
---

# Chart Card

`custom:lcards-chart`

![Chart card: a 24-hour temperature history as an orange area with a gradient fill, a blue smoothed line from a data source, and a dashed comfort threshold](/img/cards/chart.webp)

**A chart of your Home Assistant sensors over time: lines, areas, columns, gauges, range bands, candlesticks and more.** It picks up your LCARS theme's colours and fonts, so most charts need nothing more than a list of entities.

- Each entry under `sources` is one series: an entity's history, Home Assistant's long-term statistics, or an LCARdS data source.
- Charts are drawn with [Apache ECharts](https://echarts.apache.org/). You don't need to know ECharts to use the card: these pages cover everything LCARdS sets up for you.
- Drag across a time chart with a mouse (or pinch on a touch screen) to zoom in; charts in the same [`sync_group`](./linked#linked-charts) follow each other's hover and zoom.

::: tip Try it
- In the card editor, **Open Configuration Studio** gives you a live preview while you add series, pick a chart type and adjust colours.
- The [Playground](./playground) lets you edit chart YAML here in the docs and see the result.
:::

The charts on these pages are drawn by the card's own code from generated sample data.

| Page | Covers |
|------|--------|
| [Series and Time](./series) | Where the data comes from, series options, the time window, grouping, state bands, Y axes |
| [Chart Types](./types) | Every chart type with an example, gauges, range charts, mixing types in one chart |
| [Styling](./styling) | Colours, lines, fills, markers, grid, fonts, theme, animation, raw ECharts options |
| [Axes and Labels](./labels) | Reference lines, legend, value labels, axes, formatters, tooltip, zoom and toolbar |
| [Linked and Split Charts](./linked) | Charts that follow each other's hover and zoom, and a chart that splits into a small chart per series |
| [Options by Chart Type](./options-by-type) | Each chart type's own keys (`style.sankey`, `style.gauge` ...) and which shared options work on it |
| [Examples](./examples) | Complete charts to copy |
| [Playground](./playground) | Edit YAML and see the chart live |
| [Upgrading](./upgrading) | Older chart configs (including the move to Apache ECharts), and coming from apexcharts-card |

---

## Quick start

**Three charts to start from: one sensor, two sensors as areas, and a week of daily energy from long-term statistics.**

- Without `graph_span` a chart shows the last 24 hours, and it moves along as time passes.
- Statistics suit long spans: see [Long-term statistics](./series#long-term-statistics).

```yaml live
type: custom:lcards-chart
sources:
  - entity: sensor.living_room_temperature
```

```yaml live
type: custom:lcards-chart
chart_type: area
sources:
  - entity: sensor.living_room_temperature
    name: Living room
  - entity: sensor.outdoor_temperature
    name: Outside
style:
  legend:
    show: true
```

```yaml live
type: custom:lcards-chart
chart_type: column
graph_span: 7d
sources:
  - entity: sensor.energy_consumption
    name: Energy per day
    statistics:
      type: change
      period: day
```

## Chart types

**`chart_type` picks how the series are drawn.** Time charts plot each series over the time window; the round charts, the radar and the treemap show each series' latest value.

- A series can override the chart type with its own `type`, so one chart can show columns and a line together: see [Mixing chart types](./types#mixing-chart-types).
- Every type is shown with an example on [Chart Types](./types). Several have style keys of their own, such as `style.sankey` and `style.gauge`: [Options by Chart Type](./options-by-type) lists them, and which shared options each type takes.
- A few types draw in more than one way, picked with `chart_variant`: the 24-hour clock can be a [wind rose](./types#wind-rose), the sankey a [chord](./types#chord).

```yaml live
type: custom:lcards-chart
chart_type: radialBar
sources:
  - entity: sensor.phone_battery
    name: Phone
  - entity: sensor.living_room_humidity
    name: Humidity
```

| Type | Shows | Data |
|------|-------|------|
| `line` | Values over time as lines | Any series |
| `area` | Lines with the area below filled | Any series |
| `column` | Vertical bars | Any series; works well with [grouping](./series#grouping) |
| `bar` | Horizontal bars, one per point, labelled with its time | Any series; group it so there are only a few bars |
| `scatter` | Individual points | Any series |
| `heatmap` | One row per series, colour by value | Any series; works well with grouping |
| `radialBar` | Circular gauges, one per series | The latest value of each series (0 to 100 works best) |
| `pie`, `donut` | Slices of a whole | The latest value of each series (use two or more) |
| `polarArea` | Slices sized by value | The latest value of each series |
| `radar` | Values around a polygon | The latest value of each series |
| `treemap` | Rectangles sized by value | The latest value of each series |
| `rangeArea` | A shaded band from low to high | See [Range charts](./types#range-charts) |
| `boxPlot` | Spread of values per time bucket | See [Range charts](./types#range-charts) |
| `candlestick` | Open, high, low and close per time bucket | See [Range charts](./types#range-charts) |
| `rangeBar` | A timeline: a row per entity, a bar for each stretch of one state | Entity history, see [Timelines](./types#timelines) |
| `calendar` | A month grid, a cell per day shaded by value | Daily [statistics](./series#long-term-statistics) over the window, see [Calendar](./types#calendar) |
| `sankey` | Where power or energy goes: boxes joined by flows (or, as `chart_variant: chord`, arcs round a ring) | The latest value of each series, or the window's total with statistics, see [Sankey](./types#sankey) and [Chord](./types#chord) |
| `gauge` | A needle on a dial, banded by value | The latest value of one series, see [Needle gauge](./types#needle-gauge) |
| `barRace` | Bars sorted by value, re-sorting as values change | The latest value of each series, see [Bar race](./types#bar-race) |
| `polarBar` | A 24-hour clock, one bar per hour (or, as `chart_variant: wind_rose`, a wind rose) | Over the window, by hour of day, see [24-hour clock](./types#_24-hour-clock); by direction and speed, see [Wind rose](./types#wind-rose) |
| `sunburst` | Rings of places and their parts | The latest value of each series, see [Sunburst](./types#sunburst) |
| `themeRiver` | Stacked flowing bands over time | Over the window, see [Theme river](./types#theme-river) |
| `bar3D`, `surface` | A day-by-hour grid as 3D bars or a surface | Over the window (a week or more), see [3D skyline](./types#_3d-skyline) |
| `scatter3D` | Three series as points in 3D | The window, see [3D scatter](./types#_3d-scatter) |

## Card options

**The chart's own top-level keys.** Each block has its own page; this table links to it.

- The chart also takes the keys every LCARdS card takes (`height`, `width`, `id`, `tags`, `grid_options`, `data_sources` ...): see [Common card properties](../common). Rules can restyle a chart through its `id` and `tags`: see the [Rules Engine](../../core/rules/).
- In a sections view the chart takes 6 columns and 4 rows unless `grid_options` says otherwise, and can't be made smaller than 4 by 2.

```yaml live
type: custom:lcards-chart
chart_type: area
graph_span: 12h
yaxis:
  - id: temperature
    min: -10
    max: 30
sources:
  - entity: sensor.outdoor_temperature
    name: Outside
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `type` | string | required | `custom:lcards-chart` |
| `sources` | list | - | The series: see [Series and Time](./series#where-the-data-comes-from) and [Series options](./series#series-options) |
| `chart_type` | string | `line` | How the series are drawn: see [Chart types](#chart-types) |
| `chart_variant` | string | the type's first | How a type with variants draws: `clock` or `wind_rose` on `polarBar`, `flow` or `chord` on `sankey`; ignored on other types |
| `state_bands` | list | - | An entity's states shaded behind the series: see [State bands](./series#state-bands) |
| `value_bands` | list | - | Ranges of values shaded behind the series: see [Value bands](./series#value-bands) |
| `sync_group` | string | - | Charts that move together when you hover or zoom one: see [Linked charts](./linked#linked-charts) |
| `count_key` | string | - | A [console](../../core/console-state) key that gets how many names the chart draws now: the series whose [`visible`](./series) holds and that have a value in the window. Series of one name (a record and its forecast) count once, and arrows under a line do not count. With it a layout can close the chart's row while it has none. `<count_key>.from_h` gets when the first value drawn is, in hours from now (`-36`: a day and a half of record) |
| `split` | object | - | Let a line, area, column or scatter chart split into a small chart per series: see [split](./linked#split) |
| `graph_span` | string | `24h` | How much time the chart shows: see [Time window](./series#time-window) |
| `span` | object | - | Line the window up with the calendar, or move it back: see [Time window](./series#time-window) |
| `yaxis` | list | one shared axis | Several Y axes: see [Y axes](./series#y-axes) |
| `xaxis_type` | string | `category` for `bar`, else `datetime` | `datetime`, `category` or `numeric` |
| `data_sources` | object | - | LCARdS data sources the series can plot: see [Data Sources](../../core/datasources/) |
| `style` | object | your theme's chart style | Colours, lines, labels and more: see [Styling](./styling) and [Axes and Labels](./labels); a chart type's own keys (`style.sankey` ...) are on [Options by Chart Type](./options-by-type) |

Older options (`source`, `series_names`, `history_hours`, ...) still work: see [Upgrading](./upgrading).
