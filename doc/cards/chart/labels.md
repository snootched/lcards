---
description: "Chart card axes and labels: reference lines at fixed values, the legend, value labels, X and Y axis styling, label and tooltip formatters, the tooltip and the toolbar."
---

# Axes and Labels

Everything on a chart that reads as text or marks a value: reference lines, the legend, value labels, the axes, formatters, the tooltip and the toolbar. Several Y axes are on [Series and Time](./series#y-axes).

## Reference lines

**`style.thresholds` draws horizontal lines at fixed values, such as a target, a limit or a comfort band, and `style.zero_line` draws one at 0.** A line with a `label` names itself on the right.

- Reference lines are drawn on line, area, column, scatter, range area, box plot and candlestick charts; horizontal bars, timelines and heatmaps leave them out.
- The label is drawn in dark text on a tab of the line's colour.
- The Y axis stretches to show every line, even one beyond the data: a limit of 30 on readings that stay near 20 still shows. A `min` or `max` you set on the axis wins.

```yaml live
type: custom:lcards-chart
sources:
  - entity: sensor.outdoor_temperature
    name: Outside
style:
  zero_line: true
  thresholds:
    - value: 18
      label: Warm
      color: var(--lcars-red)
    - value: 8
      label: Cold
      color: var(--lcars-blue)
      dash: true
```

::: details More about reference lines
- **The zero line** is a thin dashed line at half opacity, labelled "Zero".
- **Per series:** reference lines belong to the chart, not to a series; with several [Y axes](./series#y-axes) they are measured on the first.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.zero_line` | boolean | `false` | Draw a line at 0 |
| `style.zero_line_color` | colour | `var(--lcars-gray)` | The zero line's colour |
| `style.thresholds` | list | - | Lines at fixed values, each with the keys below |
| `style.thresholds[].value` | number | required | Where the line goes, on the Y axis |
| `style.thresholds[].label` | string | - | Text on the line |
| `style.thresholds[].color` | colour | `var(--lcars-red)` | Line and label colour |
| `style.thresholds[].width` | number | `2` | Line width, px |
| `style.thresholds[].dash` | boolean | `false` | Dashed line |
| `style.thresholds[].opacity` | number | `0.7` | Line opacity, 0 to 1 |

## style.legend

**`style.legend` shows the series names and colours, and sets where they go.** It is on when a chart has more than one series, and always on pie, donut, polar area and theme river charts, where it names the slices and bands. On a calendar it is the colour scale under the days.

- A gauge chart's legend also shows each gauge's value.
- `text_transform: uppercase` writes the names in capitals, for a series named by its entity.
- Timelines, treemaps, sankey and chord charts, bar races, sunbursts, 3D surfaces and 3D scatters draw no legend: their boxes, bars and points carry their own names.

```yaml live
type: custom:lcards-chart
sources:
  - entity: sensor.attic_temperature
    name: Attic
  - entity: sensor.kitchen_temperature
    name: Kitchen
  - entity: sensor.office_temperature
    name: Office
style:
  legend:
    show: true
    position: right
    font_size: 13
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.legend.show` | boolean | `true` with more than one series (always on `pie`, `donut`, `polarArea` and `themeRiver`; off on `radar` and `heatmap` unless set; never on timelines, treemaps, sankeys, bar races, sunbursts and the 3D surface and scatter) | Show the legend; on a `calendar` it shows the colour scale (on unless `false`) |
| `style.legend.position` | string | `bottom` | `top`, `bottom`, `left` or `right`; `inside` puts it over the plot's top corner, where it takes no room |
| `style.legend.align` | string | `center` | Where a legend at the top or bottom sits: `left`, `center` or `right` |
| `style.legend.show_icon` | boolean | `true` | Show the coloured mark beside each name. `false` leaves the names alone, each in its colour (`style.colors.legend.items`): with `position: inside`, a title in the plot's corner; with `position: top`, a title in one line over the plot |
| `style.legend.font_size` | number | font size + 2 | Legend font size, px (8 to 24) |
| `style.legend.text_transform` | string | `none` | The case the legend writes its names in: `none`, `uppercase`, `lowercase` or `capitalize`. Only the legend: a series keeps its own name in the tooltip |

The legend's text colours are [`style.colors.legend`](./styling#colours).

## style.data_labels

**`style.data_labels` writes each value on the chart, on its column or point.** It suits a chart with few values, such as a week of daily columns.

```yaml live
type: custom:lcards-chart
chart_type: column
graph_span: 7d
sources:
  - entity: sensor.outdoor_temperature
    name: Daily high
    statistics:
      type: max
      period: day
style:
  data_labels:
    show: true
    font_size: 11
  yaxis:
    decimals: 0
```

::: details More about value labels
- **Decimals:** `style.yaxis.decimals` rounds the labels too.
- **Treemaps** show their labels (the series names) unless `show` is `false`.
- **Colours** are [`style.colors.data_labels`](./styling#colours).
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.data_labels.show` | boolean | `false` (`true` on `treemap`, `sankey` and `sunburst`) | Show value labels (a slice's percentage on pies; the highest over and the lowest under each `candlestick` and `boxPlot`) |
| `style.data_labels.offset_y` | number | `0` | Move the labels down (or up, negative), px (-50 to 50) |
| `style.data_labels.font_size` | number | the base font size | Label font size, px (8 to 24) |
| `style.data_labels.end` | boolean | `false` | Each line's name and newest value where it ends: see [End labels](#style-data-labels-end) |

## style.data_labels.end

**`style.data_labels.end` writes each line's name and newest value where the line ends, in the line's colour.** It names the lines without a legend and shows the current reading at a glance.

- It works on line and area series (also a line series on a column or scatter chart).
- The plot leaves room on the right for the longest label, at most 40% of the chart's width.
- With [`style.markers.live`](./styling#style-markers-live) on, the label stands clear of the ripple.

```yaml live
type: custom:lcards-chart
graph_span: 6h
sources:
  - entity: sensor.living_room_temperature
    name: Inside
  - entity: sensor.outdoor_temperature
    name: Outside
style:
  data_labels:
    end: true
  legend:
    show: false
```

::: details More about end labels
- **Font:** the size is `style.data_labels.font_size`, else the base font size.
- **Decimals:** a series' `float_precision`, else `style.yaxis.decimals`, rounds the value.
- **Updates:** the number counts to its new value as the line moves (not with reduced motion).
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.data_labels.end` | boolean | `false` | Each line and area series' name and newest value where it ends |

## style.xaxis and style.yaxis

**`style.xaxis` and `style.yaxis` show or hide each axis's labels, line and tick marks, and `style.yaxis.decimals` rounds the values.** The X axis shows time by default.

- `style.yaxis.decimals` rounds the Y axis labels, the tooltip and the value labels together. Without it labels show up to two decimal places.
- Set `xaxis_type: category` or `xaxis_type: numeric` at the top level for other kinds of X values. For several Y axes, use [`yaxis`](./series#y-axes); `style.yaxis` styles them all.

```yaml live
type: custom:lcards-chart
graph_span: 48h
sources:
  - entity: sensor.outdoor_temperature
    name: Outside
style:
  xaxis:
    border:
      show: true
    ticks:
      show: true
  yaxis:
    decimals: 1
    border:
      show: true
```

::: details More about axes
- **Time labels:** the X axis picks its own time format to suit the window. Times show in the time zone and clock (12 or 24 hour) set in your Home Assistant profile, the same zone the [time window](./series#time-window) uses; the tooltip time too. Set your own format with [`style.formatters.xaxis_label`](#formatters).
- **Crowded labels** are skipped where they would overlap, so a narrow card shows fewer.
- **Colours** are [`style.colors.axis`](./styling#colours).
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.xaxis.labels.show` | boolean | `true` (`false` on a bar race) | Show the X axis labels (the spoke names on a radar) |
| `style.xaxis.labels.rotate` | number | `0` | Label rotation, degrees (-90 to 90) |
| `style.xaxis.border.show` | boolean | `false` | Show the X axis line |
| `style.xaxis.ticks.show` | boolean | `false` | Show the X axis tick marks |
| `style.yaxis.labels.show` | boolean | `true` | Show the Y axis labels |
| `style.yaxis.show_range` | boolean | `false` | Write the scale's range in the plot's top right corner (its lowest and highest value, with the unit when every series has the same one; beside the names when they stand over the plot with no marks), for a chart whose axis numbers are off |
| `style.yaxis.labels.width` | number | as wide as the labels (`60` in a `sync_group`) | Room for the Y axis labels, px (0 to 300); longer labels are cut |
| `style.yaxis.decimals` | number | up to 2 places | Decimal places for the labels, the tooltip and value labels (0 to 10) |
| `style.yaxis.border.show` | boolean | `false` | Show the Y axis line |
| `style.yaxis.ticks.show` | boolean | `false` | Show the Y axis tick marks |

## Formatters

**`style.formatters` sets the text of the axis labels and the tooltip with short format strings.** They use a small chart-only syntax; they are not LCARdS templates.

- An X axis format without `{` is a date format: `HH:mm`, `MMM DD`, `ddd HH:mm`. A Y axis format puts the value into text: `{value}°C`.
- A tooltip format replaces the whole tooltip: `{seriesName}: {y}`, or `{x|MMM DD HH:mm}: {y}°C` to format the time.
- Units and decimal places usually need no formatter: set `unit` and `float_precision` on the [series](./series#units-and-decimals).

```yaml live
type: custom:lcards-chart
sources:
  - entity: sensor.outdoor_temperature
    name: Outside
style:
  formatters:
    xaxis_label: ddd HH:mm
    yaxis_label: "{value}°"
    tooltip: "{x|ddd [at] HH:mm}: {y}°C"
```

::: details More about formatters
- **Date tokens:** `YYYY`, `YY`, `MMMM` (October), `MMM` (Oct), `MM`, `M`, `dddd` (Tuesday), `ddd` (Tue), `DD`, `D`, `HH`, `H`, `hh`, `h`, `mm`, `m`, `ss`, `s`, `A` (PM), `a` (pm). Month and day names follow your Home Assistant language. Put literal text in square brackets: `[at] HH:mm`.
- **Time zone:** date formats show times in the time zone set in your Home Assistant profile, like the axis.
- **Values:** `{value}` in axis labels; `{y}`, `{x}`, `{x|format}` and `{seriesName}` in tooltips. `{value}` and `{y}` show up to one decimal place, and a plain `{x}` reads like `Oct 07 14:30`.
- **Quote** a format that starts with `{`, or YAML reads it as a map.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.formatters.xaxis_label` | string | a time format to suit the window | X axis labels: a date format, or text with `{value}` |
| `style.formatters.yaxis_label` | string | - | Y axis labels: text with `{value}`. Applies to every axis in [`yaxis`](./series#y-axes) |
| `style.formatters.tooltip` | string | the standard tooltip | The tooltip's whole text, with `{x}`, `{x\|format}`, `{y}` and `{seriesName}` |

## style.display

**`style.display` turns the hover tooltip and the toolbar (zoom, back, reset zoom, save as image) on or off.** The toolbar is off, because most dashboards don't need it: you can zoom a time chart without it.

- **Zoom:** drag across a time chart with a mouse or pen to zoom into that stretch; pinch on a touch screen, or hold Ctrl and use the mouse wheel. A plain wheel or a swipe still scrolls the dashboard.
- **Reset:** a zoomed chart keeps its zoom while new data arrives. With the toolbar off, a **Reset zoom** button appears in the chart's corner; with it on, use the toolbar's reset button.
- **Zoom slider:** `zoom_slider: true` adds a strip under a time chart with the whole window drawn small; drag its handles to zoom and its middle to pan.

```yaml live
type: custom:lcards-chart
graph_span: 6h
sources:
  - entity: sensor.house_power
    name: Power
style:
  display:
    toolbar: true
    zoom_slider: true
    tooltip:
      theme: light
```

::: details More about zoom
- **Timelines and heatmaps** show a tooltip for the bar or cell under the pointer, so a drag doesn't zoom them; pinch, Ctrl and the wheel, or a zoom in their [`sync_group`](./linked#linked-charts) does.
- **Charts without a time axis** (pie, gauge, radar, treemap, horizontal bars) don't zoom.
- **Save as image** saves a PNG of the chart as it is drawn.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.display.toolbar` | boolean | `false` | Show the toolbar: zoom by selection, back, reset zoom, save as image |
| `style.display.zoom_slider` | boolean | `false` | A slider under a time chart to zoom and pan (not on horizontal bars or theme rivers) |
| `style.display.tooltip.show` | boolean | `true` | Show the tooltip on hover |
| `style.display.tooltip.theme` | string | `style.theme.mode` (`dark`) | The tooltip box: `dark` (black, your text colour) or `light` (white, black text) |
