---
description: "Chart card series: where the data comes from (entity history, long-term statistics, LCARdS data sources), series options, the time window, grouping into time buckets, state bands behind the series, and several Y axes."
moved_anchors:
  range-charts: /cards/chart/types#range-charts
  mixing-chart-types: /cards/chart/types#mixing-chart-types
  linked-charts: /cards/chart/linked#linked-charts
---

# Series and Time

What each series plots and where its data comes from, how much time the chart shows, how to combine points into time buckets, and how to give series their own Y axes. Chart types and mixing them are on [Chart Types](./types).

## Where the data comes from

**Each entry under `sources` is one series (one line, area or set of columns), and it gets its data from one of three places.** Start with entity history; the table below helps you pick.

- **Entity history** is the simplest and shows exactly what Home Assistant recorded.
- **Long-term statistics** suit charts that span more than a few days, or sensors that change so often that history gets slow. They also last beyond the recorder's history limit.
- **Every entity of a label, area or device** is one source written once with a Home Assistant `target`: it becomes a series per entity, as [Entities from Home Assistant](#entities-from-home-assistant) shows. It works with entity history and long-term statistics.
- **An LCARdS data source** plots a processed value (a smoothed line, a rate of change, a converted unit), or shares one live value between several cards. Data sources keep a limited number of recent points (up to 1,000), so they suit short windows.

| | Entity history | Long-term statistics | LCARdS data source |
|---|---|---|---|
| **Write it as** | `entity: sensor.x` | `entity: sensor.x` plus `statistics:` | `datasource: name` |
| **What it is** | Every state change Home Assistant recorded | Home Assistant's own 5-minute and hourly summaries (mean, min, max, sum) | A live buffer LCARdS keeps in your browser, with optional processing |
| **Stored by** | Home Assistant's recorder database | Home Assistant's recorder database | Your browser, while the dashboard is open |
| **How far back** | As long as the recorder keeps history (10 days by default) | Hourly summaries are kept indefinitely | What was preloaded (6 hours by default, up to 7 days) plus what arrived since the page loaded |
| **Live updates** | Yes | Refreshed every 5 minutes (hourly for daily and longer periods) | Yes |
| **Works for** | Any entity with numeric (or on/off) values | Sensors with a `state_class` (most energy, power and climate sensors) | Any entity |
| **Best for** | Hours to days of detail | Weeks, months, years | Processed values: smoothing, rates, unit conversion, statistics |

## Entity history

**`entity` plots what Home Assistant recorded for that entity over the time window, and keeps the line live as new states arrive.** Add `attribute` to plot one of its attributes instead of its state.

- Charts plot numbers. The states `on`/`off`, `open`/`closed`, `true`/`false` and `active`/`inactive` plot as 1 and 0; `curve: stepline` draws them as steps.
- Other text states (`heat`, `home`, `docked` ...) don't plot. Pick a numeric attribute instead, or use a [data source](#data-sources) with `enum_mapping` to turn each state into a number. Chart Studio warns you when a series won't plot.
- Home Assistant doesn't keep some attributes in its history: a light's brightness, colour, colour temperature and effect, and a media player's position. A chart of one has nothing to draw, so make a template sensor of it (Settings > Devices & services > Helpers) and chart that; it records from the moment it is made.
- Every browser tab that shows the chart downloads every recorded change in the window: about 3 MB a day for a sensor that changes every second. For a window longer than a day, Chart Studio suggests [long-term statistics](#long-term-statistics) with `period: 5minute`, a few hundred points a day. [Grouping](#grouping) smooths the line but happens after the download, so it doesn't make the download smaller.

```yaml live
# an attribute instead of the state
type: custom:lcards-chart
sources:
  - entity: climate.living_room
    attribute: current_temperature
    name: Thermostat reading
```

```yaml live
# an on/off entity drawn as steps
type: custom:lcards-chart
sources:
  - entity: light.living_room
    name: Living room light
    curve: stepline
    type: area
    opacity: 0.4
```

::: details More about entity history
- **Edges of the window:** the last value before the window is drawn from its left edge, and the latest value is carried on to now, so a value that hasn't changed in the window still draws a line (as Home Assistant's history graph does).
- **Units:** the series takes the entity's `unit_of_measurement`, except when it plots an attribute; set `unit` on the series then.
- **Reconnects:** when the connection to Home Assistant drops and comes back, the chart loads the window again.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `entity` | string | required | The entity to plot |
| `attribute` | string | the state | Plot this attribute instead of the state |
| `attribute_key` | string | - | A key of the card's console that holds the attribute to plot. `attribute` is plotted while it has no value. The card needs `console` |

## Long-term statistics

**`statistics` plots Home Assistant's own summaries of a sensor instead of every state change: the average, low or high of each period, or how much a meter went up.** It works for sensors with a `state_class`, and suits charts of weeks, months or years.

- `type` picks which summary to plot. Three series of the same sensor can show each day's low, average and high.
- The chart fetches the statistics again every 5 minutes for `5minute` and `hour` periods, and every hour for `day`, `week` and `month`.

```yaml live
type: custom:lcards-chart
graph_span: 14d
sources:
  - entity: sensor.outdoor_temperature
    name: Low
    color: var(--lcars-blue)
    stroke_dash: 4
    statistics:
      type: min
      period: day
  - entity: sensor.outdoor_temperature
    name: Average
    color: var(--lcars-orange)
    stroke_width: 3
    statistics:
      type: mean
      period: day
  - entity: sensor.outdoor_temperature
    name: High
    color: var(--lcars-red)
    stroke_dash: 4
    statistics:
      type: max
      period: day
style:
  legend:
    show: true
```

| `type` | Each period shows | Typical sensors |
|--------|-------------------|-----------------|
| `mean`, `min`, `max` | The average, lowest or highest value | Temperature, humidity, power (`state_class: measurement`) |
| `change` | How much a meter increased | Energy, water, gas (`total` / `total_increasing`) |
| `sum`, `state` | The meter's running total, or its reading at the end of the period | Same |

::: details More about statistics
- **Grouping or statistics:** for long spans of a sensor with a `state_class`, statistics are usually better: Home Assistant has already done the summarising. [Grouping](#grouping) works on any series, including entity history and data sources.
- **Range areas:** on a `rangeArea` chart, a statistics series without `group_by` plots each period's minimum to maximum as a band, whatever its `type`: see [Range charts](./types#range-charts).
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `statistics.type` | string | `mean` | `mean`, `min`, `max`, `sum`, `state` or `change` |
| `statistics.period` | string | `hour` | `5minute`, `hour`, `day`, `week` or `month` |

## A weather forecast

**A source with `forecast` plots a weather entity's forecast in place of its history: one value for each forecast entry, ahead of now.** It is the forecast Home Assistant's own weather dialog shows.

- `attribute` names the reading to plot, `temperature` by default. Others depend on the integration: `humidity`, `wind_speed`, `precipitation`, `templow` on a daily forecast.
- On a [`rangeBar` timeline](./types#timelines) a forecast is drawn entry by entry: a bar for each entry, as long as the entry lasts, with its temperature, its low (a daily entry) and its condition written on it. With `forecast.type: daily` that is a lane of days. `attribute` is not used there, and a single `color` colours every bar.
- Give the chart a window that runs ahead: `graph_span: 48h` with `span: { start: hour }` starts at the hour that is running.
- `type: hourly` reaches about two days with most integrations, `daily` about a week. The entity has to offer the kind you ask for.
- With `entity_key` in place of (or beside) `entity`, the source plots the entity whose id a [console key](../../core/console-state#an-entity-from-a-key) holds, and loads again when the key names another one. The card needs `console`.

The example needs a weather entity, which this site does not have, so it is YAML only.

```yaml
type: custom:lcards-chart
graph_span: 48h
span:
  start: hour
sources:
  - entity: weather.home
    forecast:
      type: hourly
    attribute: temperature
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `forecast.type` | string | `hourly` | `hourly`, `twice_daily` or `daily` |
| `attribute` | string | `temperature` | The reading of each forecast entry to plot |
| `entity_key` | string | - | A key of the card's console that holds the entity id to plot. Without a value the source plots `entity`, or nothing when it has none. A chart with nothing to plot says "No data" |

## The weather at a place

**A source with `place` plots a reading of a [place of LCARdS Config](../../configuration/weather-sources#places), from every weather source the place links.** Where one source has a gap the next one fills it.

- Without `forecast` it plots what Home Assistant recorded over the chart's window. With `forecast` it plots what is ahead. Two sources, one of each, make one line through now.
- `attribute` names the reading as a weather entity does. `condition` is the sky, for a [`rangeBar` timeline](./types#timelines).
- `place_key` follows a [console key](../../core/console-state) that holds the place's id. The card needs `console`.
- `attribute_key` follows a console key that holds the reading to plot, so buttons can choose between temperature, wind and pressure in one chart.
- `forecast.record: true` starts the forecast with what was recorded, as one series through now: a row of a heatmap, for example. Give it a `group_by` of an hour.
- Long-term statistics do not apply: which sensor gives a reading can change from hour to hour.
- `compare: true` draws a line for each weather source of the place that has the reading, named by the source, in place of the one line made from them all. What is recorded and what is forecast by one source share a colour.

The example needs a place and weather services, which this site does not have, so it is YAML only.

```yaml
# The last day as it was recorded, and the next two as forecast.
type: custom:lcards-chart
graph_span: 72h
span:
  offset: +48h
sources:
  - place: toronto
    attribute: temperature
    name: Recorded
  - place: toronto
    attribute: temperature
    name: Forecast
    forecast:
      type: hourly
```

Two places compared hour by hour, on one scale, showing the reading a button chose:

```yaml
type: custom:lcards-chart
chart_type: heatmap
console: weather
graph_span: 48h
span:
  offset: +24h
sources:
  - place: toronto
    name: Toronto
    attribute: temperature
    attribute_key: reading.shown
    forecast:
      type: hourly
      record: true
    group_by:
      func: avg
      duration: 1h
  - place: ottawa
    name: Ottawa
    attribute: temperature
    attribute_key: reading.shown
    forecast:
      type: hourly
      record: true
    group_by:
      func: avg
      duration: 1h
style:
  heatmap:
    same_scale: true
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `place` | string | - | The id of a place set up in **LCARdS Config > Weather > Places** |
| `place_key` | string | - | A key of the card's console that holds the place's id. `place` is plotted while it has no value |
| `attribute` | string | `temperature` | The reading to plot. On a `rangeBar` timeline the default is `condition` |
| `attribute_key` | string | - | A key of the card's console that holds the reading to plot. `attribute` is plotted while it has no value |
| `forecast.type` | string | `hourly` | `hourly`, `twice_daily` or `daily` |
| `forecast.record` | boolean | `false` | Start with what was recorded, up to now |
| `compare` | boolean / object | `false` | `true` draws each weather source of the place as a line of its own. `{ when: { ... } }` does so while a console key or an entity meets the condition (or every condition of a list) |
| `compare.count_key` | string | - | A key of the card's console that gets how many weather sources the place has for the reading |
| `entity` | string | - | What the source plots while the place is not in the list |

## Data sources

**`datasource` plots an LCARdS data source: a live buffer in your browser that can smooth, convert or otherwise process an entity's values.** Use it to plot a processed value, or to share one value between several cards.

- `buffer` picks one of the data source's processors to plot instead of its raw values.
- Data sources are created when the dashboard loads, preload some history, then follow live changes. See [Data Sources](../../core/datasources/) for the keys and processors.

```yaml live
type: custom:lcards-chart
sources:
  - datasource: living_room
    buffer: smoothed
    name: Smoothed
data_sources:
  living_room:
    entity: sensor.living_room_temperature
    processing:
      smoothed:
        type: smooth
        method: exponential
        alpha: 0.3
```

::: details More about data source series
- **In these docs:** the previews plot the data source's entity; processors only run on a real dashboard.
- **Sources from other cards:** a series can name a data source another card defines. If it doesn't exist yet, the chart tries again after 2 seconds.
- **A missing buffer:** when the data source has no processor called `buffer`, the series plots the raw values and logs a warning.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `datasource` | string | required | The name of a data source, in this card's `data_sources` or defined by another card |
| `buffer` | string | the raw values | The processor whose values to plot |

## Entities from Home Assistant

**A source with a `target` plots every entity of a Home Assistant label, area or device, one series each, so the chart follows what you label in Home Assistant.** Write the source once; each entity it includes becomes a series.

- `target` is Home Assistant's target object: `label_id`, `area_id`, `device_id`, `floor_id`, `entity_id`, each one id or a list. A label counts on the entity, its device or its area.
- `exclude` inside the target leaves some out again, in the same shape (`exclude: { entity_id: light.lamp }`), as Home Assistant's own targets do: every power meter of an area except one.
- Each series is named by its entity's name and takes the next colour of `style.colors.series`. The source's other keys (`statistics`, `attribute`, `type`, `curve`, `stroke_width`, `unit` ...) apply to every series; `name` is not used.
- `sort` orders the series (and so their colours and legend entries): `name` (default), `state` (current value, low to high) or `none`. `max_items` keeps the first ones.
- `filter` keeps only the entities of a kind: an area brings in its lights and switches too, so `device_class: power` keeps its power meters. It takes Home Assistant's filter words `domain`, `device_class` and `integration`, plus `unit_of_measurement`. To cover the whole house, list your floors (`floor_id`) or areas: a target always names something.
- The chart loads again when a label, area or device change in Home Assistant adds or removes an entity, not on every state change.

```yaml live
type: custom:lcards-chart
sources:
  # one line for each entity with the label
  - target:
      label_id: lcards_test_engine
    stroke_width: 2
```

```yaml live
# every battery in two rooms, lowest first, as a bar race
type: custom:lcards-chart
chart_type: barRace
sources:
  - target:
      area_id:
        - kitchen
        - office
    filter:
      device_class: battery
    sort: state
```

```yaml live
type: custom:lcards-chart
sources:
  # a room's meters, but not the lamp, which gets a series of its own
  - target:
      area_id: lcards_test_bridge
      exclude:
        entity_id: light.lcards_test_lamp
  - entity: light.lcards_test_lamp
    attribute: brightness
```

```yaml live
type: custom:lcards-chart
sources:
  # two rooms, but only the readings in percent: the bridge's temperature is left out
  - target:
      area_id:
        - lcards_test_engineering
        - lcards_test_bridge
    filter:
      unit_of_measurement: "%"
```

::: details More about entities from Home Assistant
- **Which entities:** hidden entities and configuration or diagnostic entities are left out unless named in `entity_id`, as in Home Assistant's own sections.
- **Timelines:** on a `rangeBar` timeline, a `color` map (a colour per state) applies to every series. A single `color` is not used.
- **Many entities:** every series is one more history fetch; use `max_items` on a label with many entities.
- **Leaving entities out:** `exclude` takes any target key (`entity_id`, `device_id`, `area_id`, `floor_id`, `label_id`); an entity named both in the target and in `exclude` is left out. Home Assistant's target picker in Chart Studio has the same Exclude choice. On a sankey board, moving one entity of such a series asks whether to move only it: it is then excluded here and given a series of its own.
- **Filter keys:** each takes one value or a list (`device_class: [power, energy]`); an entity is kept when it matches one value of every key given. Entities named in `entity_id` always stay.
- **A sankey by room:** a target over your areas with `filter: { device_class: power }` and `style.sankey.levels: [area]` places every power meter under its room, without labelling each one. See [Sankey](./types#sankey).
- **In Chart Studio:** a series' Entities choice switches between one entity and every entity of a label, area or device.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `sources[].target` | object | - | Home Assistant's target: `label_id`, `area_id`, `device_id`, `floor_id`, `entity_id` (each an id or a list). One series per entity |
| `sources[].target.exclude` | object | - | What to leave out again, in the target's own shape (`entity_id`, `device_id`, `area_id`, `floor_id`, `label_id`) |
| `sources[].filter` | object | - | Keep only the entities that match every key given |
| `sources[].filter.domain` | string / list | - | Entity domains, such as `sensor` |
| `sources[].filter.device_class` | string / list | - | Device classes, such as `power` or `energy` |
| `sources[].filter.unit_of_measurement` | string / list | - | Units, such as `W` or `kWh` |
| `sources[].filter.integration` | string / list | - | Integrations that provide the entity, such as `zha` |
| `sources[].sort` | string | `name` | `name`, `state` or `none` |
| `sources[].max_items` | number | - | At most this many series |

## Series options

**Every series, whatever its data, takes the same keys for its name, colour, line, units and axis.** Set them on the series when one series should look different; `style` sets them for the whole chart.

- `name` is shown in the legend and the tooltip. Without it the series takes the entity's friendly name.
- `type` draws this series as another chart type than the chart's, for a chart of columns and lines: see [Mixing chart types](./types#mixing-chart-types).

```yaml live
type: custom:lcards-chart
sources:
  - entity: sensor.house_power
    name: Power
    color: var(--lcars-orange)
    stroke_width: 3
  - entity: sensor.solar_power
    name: Solar
    type: area
    opacity: 0.3
    curve: straight
style:
  legend:
    show: true
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `name` | string | the entity's friendly name | Name in the legend and tooltip. A data source series is named after the data source (and its buffer) |
| `type` | string | `chart_type` | `line`, `area`, `column` (or `bar`, the same) or `scatter`: draw this series differently from the chart. `auto` picks the drawing by the kind of data: see [Automatic drawing](./types#automatic-drawing). `blocks` and `arrows` are for a series alone: see [Blocks and arrows](./types#blocks-and-arrows) |
| `yaxis_id` | string | the first axis | The `id` of the [Y axis](#y-axes) this series uses |
| `group_by` | object | - | Combine points into time buckets: see [Grouping](#grouping) |
| `visible` | boolean / object | `true` | `false` leaves the series out of the chart. `{ when: { ... } }` draws it while an entity or a [console key](../../core/console-state) meets the condition, so a switch takes one line out of a chart of several and puts it back |
| [Line styles](#line-styles) | | | `color`, `curve`, `stroke_width`, `stroke_dash` and `opacity` |
| [Units and decimals](#units-and-decimals) | | | `unit` and `float_precision` |
| [Stacking](#stacking) | | | `stack` |
| [Colours by value](#colours-by-value) | | | `color` with `above:`, `below:` and `between:` |
| [Marks](#marks) | | | `marks` |
| `echarts_options` | object | - | Apache ECharts series options for this series alone: see [Raw ECharts options](./styling#raw-echarts-options) |

### Line styles

**`curve`, `stroke_width`, `stroke_dash`, `color` and `opacity` style one series' line or fill.** They win over the chart-wide [`style.stroke`](./styling#style-stroke), [`style.fill`](./styling#style-fill) and [`style.colors.series`](./styling#colours) for that series.

```yaml live
# each series averaged over 30 minutes, so the lines are easy to tell apart
type: custom:lcards-chart
graph_span: 12h
sources:
  - entity: sensor.attic_temperature
    name: smooth
    curve: smooth
    group_by:
      duration: 30min
  - entity: sensor.kitchen_temperature
    name: straight, dashed
    curve: straight
    stroke_dash: 6
    group_by:
      duration: 30min
  - entity: sensor.office_temperature
    name: stepline, thick
    curve: stepline
    stroke_width: 4
    group_by:
      duration: 30min
style:
  legend:
    show: true
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `color` | colour | the next colour in `style.colors.series` | Series colour: any colour, `var(--lcars-...)` or `theme:` token. `{ map_range: { key: ... } }` takes the colour from a [console key](../../core/console-state): a colour for each value of the key, with `default` for the rest |
| `curve` | string | `style.stroke.curve` | `smooth`, `straight`, `stepline` or `monotoneCubic` |
| `stroke_width` | number | `style.stroke.width` | Line width, px (0 to 20) |
| `stroke_dash` | number | `style.stroke.dash_array` | Dash length, px; `0` is a solid line (0 to 20) |
| `opacity` | number | `style.fill.opacity` | Fill opacity for areas and columns, 0 to 1 |

### Units and decimals

**`unit` and `float_precision` set how a series' values read in the tooltip (hover the chart).** Without them the entity's own unit is used, and values show up to two decimal places.

- An axis label shows the unit too, when every series on that axis has the same unit.

```yaml live
type: custom:lcards-chart
sources:
  - entity: sensor.house_power
    name: Power
    unit: watts
    float_precision: 0
  - entity: sensor.outdoor_temperature
    name: Outside
    float_precision: 2
    yaxis_id: temperature
yaxis:
  - id: power
  - id: temperature
    opposite: true
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `unit` | string | the entity's unit | Unit in tooltips and axis labels. Not taken from the entity when the series plots an attribute |
| `float_precision` | number | up to 2 places | Decimal places in the tooltip (0 to 6). Without it, `style.yaxis.decimals` applies when set |

### Stacking

**`stack` draws series on top of each other, so the top line is their total: power per circuit, energy per room.** Series with the same `stack` name stack together; give two groups two names, and leave a series out of any stack to draw it on its own.

- Stack series that are [grouped](#grouping) over the same buckets, so their points line up.
- A stacked chart's axis always starts at zero.

```yaml live
type: custom:lcards-chart
chart_type: area
graph_span: 12h
sources:
  - entity: sensor.kitchen_power
    name: Kitchen
    stack: house
    group_by:
      duration: 30min
  - entity: sensor.office_power
    name: Office
    stack: house
    group_by:
      duration: 30min
  - entity: sensor.garage_power
    name: Garage
    stack: house
    group_by:
      duration: 30min
style:
  legend:
    show: true
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `stack` | string | - | Stack name: series with the same name are drawn on top of each other (line, area, column, bar and scatter); `average` also on a `candlestick` and a `boxPlot` |

### Colours by value

**A series `color` can change with the value: red above a limit, orange near it, blue below.** Each stretch of the line takes the colour of the band it is in; an area's fill is banded the same way, by height, and [marks](#marks) take their value's colour.

- The keys are the ones LCARdS uses for state colours: `above:N`, `at_least:N`, `below:N`, `at_most:N`, `between:N:M`, and `default` for everything else.
- A `between` band wins over a wider `above` or `below` that also covers it.

```yaml live
type: custom:lcards-chart
graph_span: 12h
sources:
  - entity: sensor.outdoor_temperature
    name: Outside
    color:
      above:15: var(--lcars-red)
      between:8:15: var(--lcars-orange)
      default: var(--lcars-blue)
style:
  stroke:
    width: 3
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `color.above:N` | colour | - | Values above N (`at_least:N`: N and above) |
| `color.below:N` | colour | - | Values below N (`at_most:N`: N and below) |
| `color.between:N:M` | colour | - | Values from N to M |
| `color.default` | colour | the next series colour | Values no other key covers |

### Marks

**`marks` points out a series' lowest and highest values, its latest value and its average.** Each mark is a small label in the series colour; the average is a dashed line across the chart. On the forecast of a [place](../../configuration/weather-sources#places), `source` marks where another weather source carries the forecast on, with its name.

```yaml live
type: custom:lcards-chart
graph_span: 24h
sources:
  - entity: sensor.outdoor_temperature
    name: Outside
    marks:
      - min
      - max
      - average
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `marks` | list | - | Any of `min`, `max`, `average`, `last` and `source` (line, area, column, bar and scatter) |

## Time window

**`graph_span` sets how much time the chart shows, and `span` lines that window up with the calendar or moves it back in time.** Without `span` the window ends now and moves along as time passes.

- `span.start: day` starts the window at midnight today. With a `24h` span it shows today so far: the window runs to midnight, so the line stops at now.
- `span.offset` moves the window, so `start: day` with `offset: -1d` shows all of yesterday.
- The calendar follows your Home Assistant profile: days start at midnight in the time zone it uses (the server's or your device's), and weeks start on its first weekday.
- Both can [follow](/core/follow-an-entity) an entity or a [console key](/core/console-state#a-slider-on-a-key) with `map_range`, a time span per state: buttons that write the key then change the window, and a timeline on the same key keeps the chart's span.

```yaml live
# all of yesterday
type: custom:lcards-chart
graph_span: 24h
span:
  start: day
  offset: -1d
sources:
  - entity: sensor.outdoor_temperature
    name: Yesterday
```

```yaml live
# this week so far, from daily statistics
type: custom:lcards-chart
chart_type: column
graph_span: 7d
span:
  start: week
sources:
  - entity: sensor.outdoor_temperature
    name: Daily high
    statistics:
      type: max
      period: day
```

::: details More about the time window
- **Durations:** a number and a unit: `s`, `min` (or `m`), `h`, `d`, `w`, `mo` or `y`. Spelled out (`hour`, `day`, `week`, `month`, `year`) and plurals (`2days`) work too, and so do decimals (`1.5h`). A month is 30 days and a year 365 days.
- **Time zone:** days, weeks, months and years line up in the time zone set in your Home Assistant profile (Settings > Profile > Time zone): the server's zone (Settings > System > General) or your device's. A browser in another zone than Home Assistant still shows the same "today", and the axis labels and tooltip times use the same zone.
- **Weeks** start on the first weekday set in your profile: "Language" takes it from your language (Sunday for `en`, Monday for `de` or `en-GB`), or pick a day. Without a profile setting, weeks start on Monday.
- **Hours** line up with the hour in that zone too, so in a zone such as India's (UTC+5:30) `start: hour` begins at half past the UTC hour.
- **Rolling over:** an aligned window (`start` or `end`) is checked every minute; when it rolls over (at midnight for `day`), the chart loads the new window.
- **Both start and end:** when both are set, `start` is used.
- **A window that follows:** write `graph_span` or `span.offset` as `map_range` with a value for each state, such as `24h: 24h` and `3d: 72h`, and a `default`. When the state changes, the chart stays as it is and its series load again for the new window.
:::

```yaml
# The window follows the console key a span control writes:
# a day (6 hours back, 18 ahead) or three days (one back, two ahead).
type: custom:lcards-chart
console: weather
graph_span:
  map_range:
    key: time.span
    24h: 24h
    3d: 72h
    default: 72h
span:
  offset:
    map_range:
      key: time.span
      24h: +18h
      3d: +48h
      default: +48h
sources:
  - entity: sensor.outdoor_temperature
    name: Temperature
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `graph_span` | string / object | `24h` | How much time the chart shows, such as `30min`, `6h`, `2d`, `1w`, `1mo`, `1y`. Or `map_range` with a time span per state |
| `span.start` | string | - | Start the window at the beginning of the current `minute`, `hour`, `day`, `week`, `month` or `year`; it lasts `graph_span` |
| `span.end` | string | - | End the window at the end of the current unit (same units); it starts `graph_span` earlier |
| `span.offset` | string / object | - | Move the window, with a sign: `-1d` (a day earlier) or `+2h`. Or `map_range` with a shift per state |

## Grouping

**`group_by` combines the points in each time bucket into one value.** Use it to smooth out a busy sensor, to show hourly averages over a week, or to turn a meter's readings into totals per hour.

- `func` decides how each bucket is combined; the table below lists them. `minmax`, `box` and `ohlc` build the data the [range charts](./types#range-charts) need.
- `delta` is how much a meter went up within each bucket, so a meter that only counts up gives energy per hour.

```yaml live
type: custom:lcards-chart
graph_span: 12h
sources:
  # the raw readings
  - entity: sensor.house_power
    name: Raw
    stroke_width: 1
    color: var(--lcars-gray)
  # the same sensor, averaged over 30 minutes
  - entity: sensor.house_power
    name: 30 min average
    stroke_width: 3
    group_by:
      func: avg
      duration: 30min
style:
  legend:
    show: true
```

```yaml live
# energy per hour from a meter that only counts up
type: custom:lcards-chart
chart_type: column
graph_span: 24h
sources:
  - entity: sensor.energy_consumption
    name: kWh per hour
    group_by:
      func: delta
      duration: 1h
      fill: zero
```

| `func` | Each bucket shows |
|--------|-------------------|
| `avg` | The average |
| `min`, `max`, `median` | The lowest, highest or middle value |
| `sum` | The total |
| `first`, `last` | The first or last reading |
| `delta` | How much the value changed within the bucket |
| `diff` | How much the value changed since the previous bucket (useful for meters) |
| `minmax` | The low and high value, for [range areas](./types#range-charts) |
| `box` | Min, quartiles, median and max, for [box plots](./types#range-charts) |
| `ohlc` | Open, high, low and close, for [candlesticks](./types#range-charts) |

::: details More about grouping
- **Buckets** of an hour or less, and of whole hours under a day, start on the clock (hourly at :00, every 15 minutes at :00, :15 and so on); longer ones start at the window's start. They stop at now, and each value is drawn at the start of its bucket.
- **Empty buckets with `fill: last`:** `delta`, `diff` and `sum` give `0` (nothing changed); the other functions repeat the last reading.
- **`diff` in the first bucket** compares with the last reading before the window, and is `0` when there is none.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `group_by.duration` | string | required | Bucket length, such as `10min`, `1h` or `1d` |
| `group_by.func` | string | `avg` | How each bucket is combined: see the table above |
| `group_by.fill` | string | `last` | Buckets with no readings: `last` (repeat the last value), `null` (leave a gap) or `zero` |

## State bands

**`state_bands` shades an entity's states behind the series, a band for each stretch of time it held one: a thermostat heating behind its temperature, a window open behind the humidity.**

- Each band is an entity's history, drawn state by state on the chart's time axis. Bands work on time charts: `line`, `area`, `column`, `scatter`, `rangeArea`, `rangeBar`, `candlestick` and `boxPlot`.
- Only active states are shaded unless `states` says otherwise, so an `off` thermostat leaves the chart clear. `states` takes exact states and the words `active`, `inactive` and `unavailable`, as on a [timeline](./types#timelines).
- A thermostat's state is its mode (`heat`), not whether it ran: `attribute: hvac_action` with `states: [heating]` shades the times the heating actually ran.
- For a number (a light's brightness, a power reading), `states` takes a range instead: `above:50`, `below:20`, `between:20:80`, `at_least:50` or `at_most:20` shades the times the value was in it. In Chart Studio, set Shade when to "Its value is in a range".
- Bands take the theme's state colours, as Home Assistant's history does: HA-LCARS shades heating orange and cooling blue. `color` sets one colour or a colour per state, with the same keys as the other cards' state colours.
- `label: true` writes the state at the top of each band.
- A band with `place` instead of `entity` shades the nights at a place of LCARdS Config, worked out from its position, so the hours ahead have theirs too.

```yaml live
# when the thermostat heated and cooled, behind the room's temperature
type: custom:lcards-chart
chart_type: line
graph_span: 24h
sources:
  - entity: sensor.demo_temperature
    name: Hall
state_bands:
  - entity: climate.demo_hall
    states:
      - heat
      - cool
    min_duration: 10min
    label: true
```

```yaml live
# when it was warmer than 15 °C outside, behind the room's temperature
type: custom:lcards-chart
chart_type: line
graph_span: 24h
sources:
  - entity: sensor.demo_temperature
    name: Hall
state_bands:
  - entity: sensor.demo_outdoor_temperature
    states:
      - above:15
    min_duration: 30min
    label: true
```

```yaml
# the nights in Toronto, behind its temperature so far and ahead
type: custom:lcards-chart
chart_type: line
graph_span: 48h
span:
  offset: +24h
sources:
  - place: toronto
    attribute: temperature
    name: Toronto
  - place: toronto
    attribute: temperature
    forecast:
      type: hourly
    name: Forecast
state_bands:
  - place: toronto
```

::: details More about state bands
- **Several bands** overlap where their states do; give each its own `color` and a lower `opacity` to tell them apart.
- **An attribute** can be shaded instead of the state, as `hvac_action` above. A light's brightness can't be: Home Assistant doesn't keep it in its history (see [Entity history](#entity-history)).
- **The last band** runs to now and grows while the state holds.
- **Colours follow the alert mode**, like the rest of the chart.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `state_bands` | list | - | The bands, each with the keys below |
| `state_bands[].entity` | string | required, or a place | The entity whose states are shaded |
| `state_bands[].place` | string | - | The id of a place of LCARdS Config: its nights are shaded. `states` is then `below_horizon` (the nights, the default) or `above_horizon` (the days), and only `color` (one colour) and `opacity` go with it |
| `state_bands[].place_key` | string | - | A [console key](../../core/console-state) that holds the place's id; while it has no value the band is `place`'s |
| `state_bands[].attribute` | string | - | Shade this attribute's values instead of the state |
| `state_bands[].states` | list | `[active]` | The states to shade: exact states and `active`, `inactive`, `unavailable`, or a range of a number (`above:50`, `below:20`, `between:20:80`, `at_least:N`, `at_most:N`) |
| `state_bands[].min_duration` | string | - | A state shorter than this joins the one before it (`30s`, `10min`) |
| `state_bands[].color` | colour / map | the theme's state colours | One colour, or a colour per state (`heat`, `active`, `inactive`, `unavailable`, `default`) |
| `state_bands[].opacity` | number | `0.2` | How strongly the bands are shaded (0 to 1) |
| `state_bands[].label` | boolean | `false` | Write the state at the top of each band |

## Value bands

**`value_bands` shades a range of values across the plot: a comfort zone, or the day's normal temperatures at a place.**

- A band goes from `min` to `max` on the first Y axis, behind the series. The axis stretches so that every band is on the chart.
- `label` is written at the band's right end, followed by its two values ("Comfort 19 TO 22").
- With `place` instead of `min` and `max`, the band is the day's normal low to high temperature at a place of LCARdS Config. It is drawn where a weather integration linked to the place reports normals (Environment Canada does); elsewhere there is no band.

```yaml live
type: custom:lcards-chart
chart_type: line
graph_span: 24h
sources:
  - entity: sensor.demo_temperature
    name: Hall
value_bands:
  - min: 19
    max: 22
    label: Comfort
```

::: details More about value bands
- **A line at one value** is a [reference line](./labels#reference-lines); a band is a stretch between two.
- **Horizontal bars, timelines and heatmaps** have no bands: their scale is not a height.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `value_bands` | list | - | The bands, each with the keys below |
| `value_bands[].min` | number | required, or a place | The band's lower edge |
| `value_bands[].max` | number | required, or a place | The band's upper edge |
| `value_bands[].place` | string | - | The id of a place of LCARdS Config: the band is its normal low to high temperature today |
| `value_bands[].place_key` | string | - | A [console key](../../core/console-state) that holds the place's id; while it has no value the band is `place`'s |
| `value_bands[].label` | string | - | Text at the band's right end, followed by its two values |
| `value_bands[].color` | colour | the theme's grey | The band's colour |
| `value_bands[].opacity` | number | `0.2` | How strongly the band is shaded (0 to 1) |

## Cursor

**`cursor` draws a vertical line across the chart at a time of its own: so many hours from now.** With an offset that follows a [console key](../../core/console-state) the line stands at the hour a timeline is set to, and moves with it.

- `offset` is in hours from now: `0` is now, `-6` is six hours ago, `12` is twelve hours ahead. With `cursor: {}` the line stands at now.
- On a [wind rose](./types#wind-rose) it is a mark at the rim, at the direction the wind blows from at that time.
- It works on charts with a time axis: `line`, `area`, `column`, `scatter`, `rangeArea`, `rangeBar`, `candlestick` and `boxPlot`.
- The line is drawn only while its time is inside the chart's window, so a window that reaches ahead (a forecast, or `span.offset`) is needed for a time ahead of now.
- `offset` can follow a console key like any number setting. The line then moves on its own: the chart is not drawn again each time the key changes.

```yaml live
# a line six hours ago
type: custom:lcards-chart
chart_type: line
graph_span: 24h
sources:
  - entity: sensor.demo_temperature
    name: Hall
cursor:
  offset: -6
```

```yaml
# the last day as recorded and the next two as forecast, with a line at a timeline's hour
type: custom:lcards-chart
console: weather
chart_type: line
graph_span: 72h
span:
  start: hour
  offset: -24h
cursor:
  offset:
    map_range:
      key: time.offset_h
      default: 0
sources:
  - entity: weather.home
    attribute: temperature
    name: Recorded
  - entity: weather.home
    attribute: temperature
    name: Forecast
    forecast:
      type: hourly
```

::: details More about the cursor
- **It is not the hover line.** Hovering the chart still shows its own crosshair and tooltip; the cursor stays where its offset puts it.
- **Past the data** (a forecast that ends before the chart's window does): while the cursor stands after the last point the plot says `NO DATA PAST` and the time of that point, and a linked chart's hover shows no crosshair there.
- **Linked charts** ([`sync_group`](./linked)) each need their own `cursor`.
- **The weather console starter** uses it: its forecast chart shows the timeline's hour.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `cursor` | object | - | A vertical line at a time of its own; on a wind rose a mark at the rim |
| `cursor.offset` | number | `0` | Hours from now where the line stands. Can follow a console key |
| `cursor.color` | colour | the chart's text colour | The line's colour. A wind rose's mark is orange unless you set it |

## Y axes

**`yaxis` gives series their own Y axes, for series with very different ranges such as temperature and humidity.** Without it all series share one axis that scales itself.

- Each series picks an axis by its `id` with `yaxis_id`. Series without one use the first axis.
- `min` and `max` fix the range, so the scale stays steady as values change; leave them out to scale automatically.

```yaml live
type: custom:lcards-chart
yaxis:
  - id: temperature
  # drawn on the right, pinned to 0 to 100
  - id: humidity
    opposite: true
    min: 0
    max: 100
    decimals: 0
sources:
  - entity: sensor.living_room_temperature
    name: Temperature
  - entity: sensor.living_room_humidity
    name: Humidity
    yaxis_id: humidity
```

::: details More about Y axes
- **Labels:** an axis shows the series' unit when every series on it has the same unit. Without `decimals` it uses [`style.yaxis.decimals`](./labels#style-xaxis-and-style-yaxis), or up to two decimal places.
- **Styling** (label visibility, axis line, ticks) is in [`style.yaxis`](./labels#style-xaxis-and-style-yaxis), and applies to every axis.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `yaxis[].id` | string | required | The name series use in `yaxis_id` |
| `yaxis[].show` | boolean | `true` | Show the axis |
| `yaxis[].opposite` | boolean | `false` | Draw it on the right |
| `yaxis[].min` | number | automatic | Fixed lowest value |
| `yaxis[].max` | number | automatic | Fixed highest value |
| `yaxis[].decimals` | number | up to 2 places | Decimal places in the labels (0 to 6) |
| `yaxis[].logarithmic` | boolean | `false` | A logarithmic scale (1, 10, 100, ...), for values that span several orders of magnitude; values must be above 0 |
| `yaxis_id` | string | the first axis | On a series: the axis it uses |
