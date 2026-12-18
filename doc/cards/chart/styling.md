---
description: "Chart card styling: colours, lines, fills, markers, grid, fonts, theme, animation presets and raw ECharts options."
moved_anchors:
  raw-apexcharts-options: /cards/chart/styling#raw-echarts-options
  reference-lines: /cards/chart/labels#reference-lines
  lines-and-fills: /cards/chart/styling#style-stroke
  grid-legend-and-labels: /cards/chart/labels
  style-legend: /cards/chart/labels#style-legend
  style-data-labels: /cards/chart/labels#style-data-labels
  style-xaxis-and-style-yaxis: /cards/chart/labels#style-xaxis-and-style-yaxis
  style-display: /cards/chart/labels#style-display
  chart-type-options: /cards/chart/types#gauges
  fitted-by-default: /cards/chart/types#current-value-charts
  formatters: /cards/chart/labels#formatters
  a-complete-example: /cards/chart/examples#smoothed-temperature
---

# Styling

Colours, lines, fills, markers, the grid, fonts and animation for the whole chart. Charts use your theme's colours and fonts without any `style` at all, so everything on this page is optional. The legend, axes, labels and reference lines are on [Axes and Labels](./labels).

Some chart types have style keys of their own, described with the type on [Chart Types](./types): `style.sankey`, `style.gauge`, `style.timeline`, `style.radar`, `style.wind_rose` and more. [Options by Chart Type](./options-by-type) lists every type's own keys, and which of the options on this page each type takes.

For one series' colour and line, the [series options](./series#line-styles) (`color`, `stroke_width`, `curve` ...) are usually simpler than the lists below. Colours accept every format in [Colours](../../core/colours): `var(--lcars-*)`, `theme:` tokens, computed colours like `alpha()`, hex and rgba.

## Colours

**`style.colors` sets the colours of everything on the chart: the series, lines and fills, the background, the text, the grid, the axes and the legend.** The lists (`series`, `stroke`, `fill` ...) give one colour per series, in order.

- Without `style.colors` the chart uses your theme's chart colours: LCARS orange, blue, yellow and green for the series, grey for the grid.
- A series' own `color` wins over `style.colors.series` for that series.

```yaml live
type: custom:lcards-chart
chart_type: area
sources:
  - entity: sensor.attic_temperature
    name: Attic
  - entity: sensor.office_temperature
    name: Office
style:
  colors:
    series:
      - var(--lcars-yellow)
      - var(--lcars-violet)
    grid: var(--lcars-gray)
  fill:
    type: gradient
    gradient:
      opacity_from: 0.5
      opacity_to: 0.05
  legend:
    show: true
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.colors.series` | list | your theme's chart colours | Series colours, used in order |
| `style.colors.stroke` | list | the series colours (on pie, donut and polar area: the background colour, so slices stand apart; the axis colour on box plots) | Line and outline colours; pie, donut and polar area outline every slice in the first |
| `style.colors.fill` | list | the series colours | Area and column fill colours |
| `style.colors.background` | colour | `transparent` | Chart background |
| `style.colors.foreground` | colour | `var(--lcars-text-light)` (`var(--lcars-text-dark)` in light mode) | Default text and label colour |
| `style.colors.grid` | colour | your theme's grid colour | Grid line colour |
| `style.colors.marker.fill` | list | the series colours | Point fill colours |
| `style.colors.marker.stroke` | list | the foreground colour | Point outline colours |
| `style.colors.axis.x` | colour | your theme's axis colour | X axis label colour |
| `style.colors.axis.y` | colour | your theme's axis colour | Y axis label colour |
| `style.colors.axis.border` | colour | the grid colour | Axis line colour |
| `style.colors.axis.ticks` | colour | the grid colour | Tick mark colour |
| `style.colors.legend.default` | colour | the foreground colour | Legend text colour |
| `style.colors.legend.items` | list | - | Legend text colour for each series, in order |
| `style.colors.data_labels` | list | the foreground colour | Value label colours |
| `style.colors.candlestick.up` | colour | the theme's success colour | Rising candles: see [Range charts](./types#range-charts) |
| `style.colors.candlestick.down` | colour | the theme's error colour | Falling candles |

## style.stroke

**`style.stroke` sets how every line is drawn: its width, its curve and its dashes.** It also draws the outline of columns and slices.

```yaml live
type: custom:lcards-chart
graph_span: 12h
sources:
  - entity: sensor.outdoor_temperature
    name: Outside
style:
  stroke:
    width: 3
    dash_array: 8
    curve: straight
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.stroke.width` | number | `2` (`1` on range areas) | Line width, px (0 to 10) |
| `style.stroke.curve` | string | `smooth` (`straight` on range areas) | `smooth`, `straight`, `stepline` or `monotoneCubic` |
| `style.stroke.dash_array` | number | `0` | Dash length, px; `0` is solid (0 to 20) |

## style.fill

**`style.fill` sets how areas and columns are filled: solid, a gradient, or a pattern.** A gradient that fades out towards the bottom is the classic look for an area chart.

- A gradient's `opacity_from` and `opacity_to` fade the fill from the line down to the axis.
- Columns and bars can have rounded corners with `style.bar.border_radius`.
- `style.bar.track` draws a full-length rail behind each column or bar, as a slider's track: `true` (the grid's colour, faint) or `{ color, opacity }`. It runs the whole value axis, so give the axis a fixed range (`yaxis: [{ id: level, min: 0, max: 100 }]`) for the track to show the room left. Segmented bars draw no track.

```yaml live
type: custom:lcards-chart
chart_type: area
graph_span: 12h
sources:
  - entity: sensor.outdoor_temperature
    name: Outside
style:
  fill:
    type: gradient
    gradient:
      shade: dark
      type: vertical
      opacity_from: 0.7
      opacity_to: 0.05
```

::: details More about fills
- **Pattern and image:** `pattern` draws diagonal stripes over the fill. `image` fills with the picture in `style.fill.image`, repeated: a built-in image (`builtin:stars_blue`), a path or URL (`/local/stripes.png`), or a Home Assistant media item (`media-source://...`). Chart Studio picks it with the same file picker as the other editors.
- **Per series:** a series' own `opacity` wins over `style.fill.opacity` for that series.
- **Chart types with their own fill:** range areas and radars use opacity `0.35`, polar areas `0.8`, theme rivers `0.85`, 24-hour clocks `0.9`, sankey flows `0.45`, and timelines, bar races and 3D charts `1`, unless `style.fill.opacity` is set.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.fill.type` | string | `solid` | `solid`, `gradient`, `pattern` or `image` |
| `style.fill.opacity` | number | `0.7` | Fill opacity, 0 to 1 |
| `style.fill.image` | string | - | With `type: image`: the picture: `builtin:<name>`, a path or URL, or `media-source://...` |
| `style.fill.gradient.shade` | string | - | `light` or `dark`: the gradient ends lighter or darker than it starts |
| `style.fill.gradient.type` | string | `vertical` | `vertical` (top to bottom), `horizontal`, `diagonal1` or `diagonal2` |
| `style.fill.gradient.shade_intensity` | number | `0.5` | How much lighter or darker the end is, 0 to 1 |
| `style.fill.gradient.opacity_from` | number | `style.fill.opacity` | Opacity where the gradient starts, 0 to 1 |
| `style.fill.gradient.opacity_to` | number | `0.1` with `opacity_from` set, else the fill opacity × 0.15 | Opacity where the gradient ends, 0 to 1 |
| `style.bar.border_radius` | number | `0` | Corner radius of columns and bars, px (0 to 50) |
| `style.bar.track` | boolean or object | off | A rail behind each column or bar: `true`, or `{ color, opacity }` (default the grid's colour at `0.25`) |

## style.bar.segments

**`style.bar.segments` draws columns and bars as a row of blocks, like an LCARS level meter.** The blocks line up from bar to bar, and the last one is cut at the value.

- Set it to turn it on; `size` and `gap` are the block and the space between blocks, in px. Left out, the bars are plain.
- Bars that stack (a series `stack`) stay plain, because one bar's blocks would run into the next. The config checker warns about it.
- On a chart that mixes columns with a line, the columns are blocks and the line is unchanged.

```yaml live
type: custom:lcards-chart
chart_type: column
graph_span: 12h
sources:
  - entity: sensor.house_power
    name: Power
    group_by:
      func: avg
      duration: 1h
style:
  bar:
    segments:
      size: 6
      gap: 2
```

::: details More about segmented bars
- **Rounded blocks:** with `style.bar.border_radius` above 0, every block gets rounded corners.
- **Even spacing:** the gap is evened out so the blocks fill the axis exactly, so it can be a fraction of a pixel off the number you set.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.bar.segments` | object | - | Draw columns and bars as blocks; left out, plain bars |
| `style.bar.segments.size` | number | `6` | Each block's length along the value, px (1 to 100) |
| `style.bar.segments.gap` | number | `2` | The space between blocks, px (0 to 100) |

## style.markers

**`style.markers` draws a point on each value.** Points are off on line and area charts; they help on a grouped series with few values.

- Points take the series colours unless [`style.colors.marker`](#colours) says otherwise.

```yaml live
type: custom:lcards-chart
graph_span: 12h
sources:
  - entity: sensor.outdoor_temperature
    name: Outside
    group_by:
      func: avg
      duration: 1h
style:
  markers:
    size: 6
    shape: diamond
    stroke:
      width: 1
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.markers.size` | number | `0` (`6` on scatter) | Point size, px (0 to 20); `0` hides them |
| `style.markers.shape` | string | `circle` | `circle`, `square`, `rect`, `diamond`, `rhombus`, `triangle`, `star`, `cross`, `plus` or `line` |
| `style.markers.stroke.width` | number | `2` (`0` on scatter) | Point outline width, px (0 to 10) |
| `style.markers.live` | boolean | `false` | A rippling point on each series' newest value: see [Live point](#style-markers-live) |
| `style.markers.tracer` | boolean / object | - | A dot that runs along the end of each line on a new value: see [Tracer](#style-markers-tracer) |

## style.markers.live

**`style.markers.live` puts a rippling point on each line's newest value, so the chart reads as live.** It suits a chart that follows a sensor in real time, next to [end labels](./labels#style-data-labels-end).

- It works on line, area and scatter series (also a line series on a column chart).
- With reduced motion it is a plain dot.
- The ripple redraws its own layer of the chart every frame while the chart is on screen, and stops off screen. Keep it for a chart or two on a dashboard, not every chart on a tablet.

```yaml live
type: custom:lcards-chart
graph_span: 6h
sources:
  - entity: sensor.outdoor_temperature
    name: Outside
style:
  markers:
    live: true
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.markers.live` | boolean | `false` | A rippling point on each line, area and scatter series' newest value |

## style.markers.tracer

**`style.markers.tracer` runs a dot with a fading tail along the end of each line when a new value arrives, like a heart monitor.** It says "a reading just came in" without anything running the rest of the time.

- It runs once per new value, along the last quarter of the time window back from the newest point (`length`). The chart's first draw, a resize or the chart moving on with the clock don't run it.
- `repeat` runs it on a beat as well, like a monitor. A beat only runs the dot (the chart isn't redrawn), and there are no beats while the chart is off screen.
- It works on line and area series (also a line series on a column or scatter chart). With reduced motion it doesn't run.
- The dot is a lighter shade of its line's colour. It is drawn over the chart on a small layer of its own, so a run costs little and nothing runs at rest.

```yaml live
type: custom:lcards-chart
graph_span: 6h
sources:
  - entity: sensor.outdoor_temperature
    name: Outside
style:
  markers:
    tracer:
      length: 0.25
      duration: 1500
      tail: 0.4
      repeat: 5000
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.markers.tracer` | boolean / object | - | `true` for the defaults, or the keys below; left out: off |
| `style.markers.tracer.length` | number | `0.25` | How much of the line the dot runs along, back from the newest point, as a share of the window (0.02 to 1) |
| `style.markers.tracer.duration` | number | `1500` | How long one run takes, ms (200 to 10000) |
| `style.markers.tracer.tail` | number | `0.3` | The fading tail behind the dot, as a share of the run: `0` a bare dot, `1` as long as the run |
| `style.markers.tracer.repeat` | number | - | Run again every this many ms as well as on new values (1000 to 600000); left out, only on new values |

## style.grid

**`style.grid` draws the dashed lines behind the chart, and can shade alternate rows or columns.** Its colour is [`style.colors.grid`](#colours).

```yaml live
type: custom:lcards-chart
chart_type: column
sources:
  - entity: sensor.house_power
    name: Power
    group_by:
      func: avg
      duration: 2h
style:
  grid:
    stroke_dash_array: 0
    row_colors:
      - var(--lcars-gray)
      - transparent
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.grid.show` | boolean | `true` | Show the grid lines |
| `style.grid.stroke_dash_array` | number | `4` | Dash length, px; `0` is solid (0 to 20) |
| `style.grid.row_colors` | list | - | Background colours for alternate rows, repeated in turn (not on horizontal bars) |
| `style.grid.column_colors` | list | - | Background colours for alternate columns, repeated in turn (not on horizontal bars) |

## style.typography

**`style.typography` sets the font and base size of all the chart's text.** Without it the chart uses your theme's LCARS font at 12 px.

- The legend is 2 px larger than the base size, and reference line labels 2 px smaller.

```yaml live
type: custom:lcards-chart
sources:
  - entity: sensor.outdoor_temperature
    name: Outside
style:
  typography:
    font_size: 16
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.typography.font_family` | string | your theme's font | Font for all chart text |
| `style.typography.font_size` | number | `12` | Base font size, px (8 to 24) |

## style.theme

**`style.theme` sets light or dark mode, and a monochrome palette made from shades of one colour.** Explicit colours take priority.

- Light mode is for a chart on a light card: its text and tooltip default to dark on light.

- Monochrome suits a donut or pie of several parts that belong together.

```yaml live
type: custom:lcards-chart
chart_type: donut
sources:
  - entity: sensor.kitchen_power
    name: Kitchen
  - entity: sensor.office_power
    name: Office
  - entity: sensor.garage_power
    name: Garage
  - entity: sensor.laundry_power
    name: Laundry
style:
  theme:
    monochrome:
      enabled: true
      color: var(--lcars-orange)
      shade_to: dark
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.theme.mode` | string | `dark` | `dark` or `light`: light makes the text and the tooltip dark on light |
| `style.theme.monochrome.enabled` | boolean | `false` | Colour the series in shades of one colour |
| `style.theme.monochrome.color` | colour | the first series colour | The base colour |
| `style.theme.monochrome.shade_to` | string | `dark` | `dark` or `light` |
| `style.theme.monochrome.shade_intensity` | number | `0.65` | How far the shades spread, 0 to 1 |

## Animation

**`style.animation.preset` picks how the chart animates in when it first draws, and how it moves when its look changes.** Without a preset charts animate like `lcars_standard`.

- When your device asks for reduced motion, charts draw without animation.
- New data from the chart's sources draws at once, so a live chart keeps up with its sensor; [`value_tween`](#live-updates) makes it glide instead.

The chart below uses `lcars_dramatic`; reload the page to see it again.

```yaml live
type: custom:lcards-chart
chart_type: column
sources:
  - entity: sensor.house_power
    name: Power
    group_by:
      func: avg
      duration: 1h
style:
  animation:
    preset: lcars_dramatic
```

| Preset | Entrance | Updates |
|--------|----------|---------|
| `lcars_standard` | Smooth, 800 ms, series one after another | 350 ms |
| `lcars_dramatic` | Slower and more theatrical, 1200 ms | 500 ms |
| `lcars_minimal` | Quick and subtle, 400 ms, all at once | 200 ms |
| `lcars_realtime` | None | 100 ms, for live data |
| `lcars_alert` | Fast, 600 ms, for alert displays | 250 ms |
| `none` | None | None |

The Updates column is how long a change of look animates (an alert colour, a rule, a resize), and how long each live update glides when `value_tween` is on.

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.animation.preset` | string | - | One of the presets above |

### Live updates

**`style.animation.value_tween` makes each new value glide into place instead of drawing at once.** Off by default: a live chart draws a new point the moment it arrives, with one repaint, which keeps it current and light on a wall tablet.

- With `enabled: true` every update animates for the preset's update time, or for `duration` when you set it. The chart repaints on every frame of that animation, so keep it short on a busy sensor.
- Gauges, dials and bar races always animate their updates: the moving needle, ring or ranking is the point of them.
- The first draw still animates the way the preset says.

```yaml live
type: custom:lcards-chart
graph_span: 1h
sources:
  - entity: sensor.house_power
    name: Power
style:
  animation:
    preset: lcars_standard
    value_tween:
      enabled: true
      duration: 300
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.animation.value_tween.enabled` | boolean | `false` | Animate each live data update; off, new points draw at once |
| `style.animation.value_tween.duration` | number | the preset's update time | Length of each update animation, in milliseconds (0 to 5000) |

## style.renderer

**`style.renderer` picks how the chart is drawn: on a canvas, or as SVG.** Canvas is the default and suits almost every dashboard, including long histories and wall tablets.

- SVG keeps lines sharp when the page is zoomed in, and the toolbar's save button then saves the drawing as it is.

```yaml live
type: custom:lcards-chart
graph_span: 6h
sources:
  - entity: sensor.outdoor_temperature
    name: Outside
style:
  renderer: svg
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.renderer` | string | `canvas` | `canvas` or `svg` |

## Raw ECharts options

**`style.echarts_options` passes options straight to Apache ECharts, for anything LCARdS doesn't cover.** It overrides everything else on these pages: see the [ECharts option reference](https://echarts.apache.org/en/option.html).

- Only plain values work here; ECharts options that expect JavaScript functions can't be written in YAML.

```yaml live
type: custom:lcards-chart
chart_type: column
sources:
  - entity: sensor.house_power
    name: Power
    group_by:
      func: avg
      duration: 2h
style:
  bar:
    border_radius: 6
  echarts_options:
    yAxis:
      min: 0
```

- An option that ECharts keeps in a list (`yAxis`, `xAxis`) applies to every item when you give one object, so `yAxis: { min: 0 }` sets every Y axis. A list sets them one by one.
- For one series, put the options on that source: `echarts_options` under the entry in [`sources`](./series#series-options).

::: details More about raw options
- **Series data** always comes from `sources`. `series` here sets options on every series (an object) or on each in order (a list); the data stays.
- **Colours** here can be `var(--lcars-*)` names and `theme:` tokens too: they are made concrete before the chart draws.
- **Before 2026.12.1** this was `style.chart_options`, with ApexCharts options (stacking among them, now [`stack`](./series#stacking)); see [Charts before 2026.12.1](./upgrading#charts-before-2026-12-1) for what converts.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.echarts_options` | object | - | Apache ECharts options, deep-merged over everything LCARdS sets |
