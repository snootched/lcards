---
description: "Forecast card: the days ahead of a weather entity or a place, a column each, with sky, high and low, rain and the readings you pick."
---

# Forecast Card

`custom:lcards-forecast`

::: info Internal card
The [Weather Console](./) builds this card and sets it up for you. It is not in the card picker: to use it on its own, add it to a dashboard in YAML.
:::

**The days ahead side by side: each day has its sky, its high and low, its rain, and a line for each reading you pick.** It shows the daily forecast of a `weather` entity, or of a [place of LCARdS Config](../../configuration/weather-sources#places).

- The bar in the middle of a day runs from its low to its high. All days share one scale, so you can see at a glance which day is warmer. A thin line marks freezing when it is on the scale.
- The rain says DRY, or its chance and its amount, whichever the forecast gives. A day whose sky is rain or snow and that has neither says RAIN or SNOW.
- Where the forecast has no entry left for today (some services drop it in the evening), the first column is NOW: the weather as it is at this moment, with its sky in a word.
- With nothing to show, the day blocks stay unlit and two lines say what is wrong: no weather chosen, an entity that is not there or not available, a place that is not in the list, or a weather with no daily forecast.

The examples need a weather entity, which this site does not have, so they are YAML only.

---

## Quick Start

**Name a weather entity that has a daily forecast.** A tap on a day opens the entity's own dialog.

```yaml
type: custom:lcards-forecast
entity: weather.home
readings:
  - attribute: wind_speed
  - attribute: humidity
```

---

## Days

**`days` sets how many days there are, today first.** Most weather services forecast six to eight days.

- Without `days` the card shows the days the forecast has, 10 at most.
- With a number the card keeps that many columns, so they stand still when the weather changes to another place's. A day the forecast does not reach says NO FORECAST.

```yaml
type: custom:lcards-forecast
entity: weather.home
days: 5
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `days` | number | what the forecast has, 10 at most | How many days, 1 to 14. A day the forecast does not reach says so |

---

## Readings

**`readings` adds lines under every day: wind, humidity, pressure and whatever else the forecast has.** The sky, the temperatures and the rain are always there.

- Which readings a daily forecast has depends on the weather service. One that no day has takes no line.
- A day gets as many lines as the card's height has room for; the bar between the high and the low gives its room first. The readings that do not fit are named in one line under the days (`2 MORE: FROM, HUMIDITY`).
- With `visible` a line can follow an entity or a [console key](../../core/console-state), so a switch elsewhere on the dashboard adds it and takes it away.

```yaml
# The gusts are there while a switch on the same console is on
type: custom:lcards-forecast
entity: weather.home
console: weather
max_readings: 3
readings:
  - attribute: wind_speed
  - attribute: humidity
    name: Damp
  - attribute: wind_gust_speed
    visible:
      when:
        key: show.gusts
        state: true
        default: false
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `readings[].attribute` | string | required | The forecast's name for the reading: `wind_speed`, `wind_gust_speed`, `wind_bearing`, `humidity`, `pressure`, `cloud_coverage`, `dew_point`, `uv_index` and so on |
| `readings[].name` | string | a short name | The word before the value |
| `readings[].visible` | boolean / object | `true` | `false` leaves the line out; `when` shows it while a condition holds |
| `max_readings` | number | as many as fit | The most lines a day has: the first ones of those that are shown |

---

## Follow a Timeline

**With `control.key` the days and a timeline move together: the day the timeline stands on is lit, and a tap on a day moves the timeline there.** The key holds hours from now, as the key of a [timeline slider](../../core/weather-forecasts#following-a-timeline) does.

- A tap writes 24 hours for each day from today, so it lands on the same time of that day. Today is `0`.
- The card needs `console`, the console the key belongs to. A tap then writes the key and `tap_action` is not used.

```yaml
type: custom:lcards-forecast
entity: weather.home
console: weather
control:
  key: time.offset_h
  values:
    time.span: 10d
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `control.key` | string | - | The console key that holds the hours from now |
| `control.values` | object | - | More console keys a tap on a day writes, with their values |

---

## Look

**`style` sets the size of the text and the colours; without it the card takes the theme's colours.** The name of a day and its high grow with the text.

```yaml
type: custom:lcards-forecast
entity: weather.home
style:
  font_size: 18
  gap: 10
  colors:
    day: var(--lcars-ui-secondary)
    high: var(--lcars-orange)
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.font_size` | number | `16` | Size of the text, px |
| `style.gap` | number | `6` | Space between the days, px |
| `style.colors.day` | string | the theme's | The block with a day's name, and the line beside a day |
| `style.colors.day_text` | string | the theme's | The name on that block |
| `style.colors.selected` | string | the theme's | The block and the underline of the lit day |
| `style.colors.selected_text` | string | the theme's | The name on the lit day's block |
| `style.colors.text` | string | the theme's | The high and the values of the readings |
| `style.colors.label` | string | the theme's | The low, the sky, the names of the readings and the freezing line |
| `style.colors.high` | string | the theme's | The bar at the warmest of the days shown |
| `style.colors.low` | string | the theme's | The bar at the coldest of the days shown |
| `style.colors.rain` | string | the theme's | The rain and its bar |

---

## Card Options

**The card's own top-level keys, with links to their sections.** The card also takes the keys every LCARdS card takes (`height`, `width`, `grid_options`, `id`, `tags` ...): see [Common card properties](../common).

```yaml
# The weather at a place of LCARdS Config
type: custom:lcards-forecast
place: toronto
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `type` | string | required | `custom:lcards-forecast` |
| `entity` | string | - | A weather entity with a daily forecast |
| `place`, `place_key` | string | - | A place in its stead, by its id or from a console key: see [The Weather at a Place](../../core/weather-forecasts#the-weather-at-a-place) |
| `entity_key` | string | - | The console key the entity comes from: see [Console State](../../core/console-state) |
| `days` | number | what the forecast has | See [Days](#days) |
| `readings`, `max_readings` | | | See [Readings](#readings) |
| `control` | object | - | See [Follow a Timeline](#follow-a-timeline) |
| `tap_action`, `hold_action`, `double_tap_action` | object | a tap opens the entity | [Actions](../../core/actions) on a day |
| `style` | object | - | See [Look](#look) |
