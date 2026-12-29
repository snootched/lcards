---
description: "Chart card: linked charts that share the hovered moment and the zoom (sync_group), and charts that split into a small chart per series and join back (split)."
---

# Linked and Split Charts

Two ways for charts to work together on a dashboard: linked charts follow each other's hover and zoom, and a split chart breaks into a small chart per series and joins back. Both work on [time charts](./types#time-charts); see [Options by Chart Type](./options-by-type) for exactly which.

## Linked charts

**`sync_group` links chart cards: hovering one shows the same moment on all of them, so a temperature and the thermostat's timeline read together.**

- Give every chart the same `sync_group` name. Hovering one shows the tooltip for that moment on every other chart whose window includes it; a timeline or heatmap shows the moment as a dashed line.
- The plots line up when the cards are stacked: the y-axis labels of linked charts get a column 60 px wide.
- Drag across a chart to zoom in: the other linked charts zoom to the same time, and resetting any of them resets them all. New data keeps the zoom until you reset it.

```yaml live
# hover this chart, then the next one: their tooltips move together; drag across one to zoom both
type: custom:lcards-chart
chart_type: line
graph_span: 12h
sync_group: hall
sources:
  - entity: sensor.demo_temperature
    name: Hall temperature
```

```yaml live
type: custom:lcards-chart
chart_type: area
graph_span: 12h
sync_group: hall
sources:
  - entity: sensor.demo_humidity
    name: Hall humidity
```

::: details More about linked charts
- **Same window** means the same `graph_span` (and `span`, if set). A linked chart's rolling window ends on the next whole minute, so cards that load a few seconds apart still match.
- **Different windows:** a 12 hour chart and a 6 hour one still link; the moment shows only on the charts whose window includes it, and a zoom applies to each chart as far as its window goes.
- **Wider labels:** set [`style.yaxis.labels.width`](./labels#style-xaxis-and-style-yaxis) on every chart in the group for labels wider than 60 px; longer labels are cut.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `sync_group` | string | - | A name shared by the charts that move together |

## split

**`split` lets a chart break into a small chart per series, in the same space, and join back, animated.** Several lines tangle in one chart; split, each gets its own small chart, and a tap brings them back together.

- A **Split** chip on the chart toggles it. A button's [`split-chart` action](/core/actions#action-types) and the [`lcards.split_chart`](/configuration/ha-actions#chart-actions) action from an automation do the same; they find the chart by its `id`.
- It works on line, area, column and scatter charts with two series or more and one y axis. Series that stack draw on top of each other only while joined.
- Every small chart shares one y scale, so levels compare at a glance; `same_scale: false` lets each fit its own values (different units, say).
- The split is not saved: a reload opens the chart as `start` says.

```yaml live
type: custom:lcards-chart
id: deck_temperatures
graph_span: 12h
sources:
  - entity: sensor.living_room_temperature
    name: Living room
  - entity: sensor.outdoor_temperature
    name: Outside
  - entity: sensor.kitchen_temperature
    name: Kitchen
  - entity: sensor.bedroom_temperature
    name: Bedroom
# opens split here (the chip that toggles it shows on a dashboard)
split:
  start: true
  columns: 2
```

::: details More about split charts
- **Narrow cards** get fewer columns than `columns`: each small chart is at least 160 px wide.
- **Hover and zoom** work across the small charts: the moment shows on every one, and a zoom applies to all of them.
- **Thresholds and state bands** show in every small chart. Each small chart is titled with its series' name; the legend is hidden while split.
- **A forecast and its record:** two sources with the same name that read the same reading of one entity or place, one of them with `forecast`, share a small chart. So do the lines of one weather source when a place's sources are [compared](./series#the-weather-at-a-place).
- **Split by a console key:** `split: { start: { when: { key: my_key, state: true } } }` splits the chart while the key is on, wherever it was set.
- **Reduced motion:** the chart switches at once, without the animation.
- **A button that splits it:**

  ```yaml
  type: custom:lcards-button
  preset: lozenge
  text:
    name:
      content: Split
      show: true
  tap_action:
    action: split-chart
    card: deck_temperatures
    split: toggle
  ```
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `split` | object | - | Let the chart split; left out, it can't |
| `split.start` | boolean / `when` | `false` | Open split. `when` with a console key or an entity: split while the condition holds |
| `split.chip` | boolean | `true` | Show the Split / Join chip on the chart (off: only actions split it) |
| `split.columns` | number | `3` | Small charts across, at most (1 to 6); fewer on a narrow card |
| `split.same_scale` | boolean | `true` | One y scale for every small chart; `false`: each fits its own values |
