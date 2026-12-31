---
description: "Sky card: a day of the sky over a place, with the way of the sun and the moon, cloud and UV by the hour, daylight, and when it is dark and clear."
---

# Sky Card

`custom:lcards-sky`

::: info Internal card
The [Weather Console](./) builds this card and sets it up for you. It is not in the card picker: to use it on its own, add it to a dashboard in YAML.
:::

**A day of the sky over a place, midnight to midnight: the way of the sun and the moon over one horizon, and the cloud and the UV index of every hour under them.** Beside the picture stand the daylight, the sun at its highest, the moon, and the hours that are dark and clear.

- The sun and the moon are worked out from the position alone, so they need no integration.
- Night is shaded, twilight a little lighter. The moon is drawn in its phase.
- The times are those of the clock you read the card with, also for a place in another time zone.
- A `place` that is not in the list of LCARdS Config, or one with no position, has no sky: the card says PLACE NOT FOUND or NO POSITION and never draws the sky of somewhere else.

The examples need a weather entity, which this site does not have, so they are YAML only.

---

## Quick Start

**Name a weather entity with an hourly forecast, or none at all.** The entity fills the strips and says which hours are clear. Without one the card shows the sun and the moon where Home Assistant is.

```yaml
type: custom:lcards-sky
entity: weather.home
```

```yaml
# A place of LCARdS Config: its own position, and what was recorded there today
type: custom:lcards-sky
place: tromso
```

---

## Strips

**`readings` picks the strips under the horizon: a reading's 24 hours, fuller the higher it is.** Without it the card shows the cloud and the UV index.

- The hours to come are from the hourly forecast. The hours gone by are what was recorded, which only a [place](../../configuration/weather-sources#places) has.
- Days ahead, where a place's forecast has no hours, the strip shows the day's own value and says so.
- An hour nothing is known of is an empty frame. A reading with no hour known at all has no strip: one line under the picture says so (`NO CLOUD OR UV BY THE HOUR FOR THIS PLACE`), and the picture takes the room.
- With the sun down the UV index is 0, whatever the source says.
- Percentages are full at 100, the UV index at 6 or the day's highest, and other readings at the day's highest.

```yaml
type: custom:lcards-sky
entity: weather.home
readings:
  - attribute: cloud_coverage
  - attribute: precipitation_probability
    name: Rain
    color: var(--lcars-blue)
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `readings[].attribute` | string | required | The forecast's name for the reading: `cloud_coverage`, `uv_index`, `precipitation_probability`, `wind_speed` and so on |
| `readings[].name` | string | a short name | The word over the strip |
| `readings[].color` | string | the label colour, for the UV index the sun's | The strip's colour |

---

## Blocks

**`facts` picks the blocks beside the picture and their order.** An empty list leaves them out, and the picture takes the whole width.

- `daylight` is how long the sun is up, and how much longer or shorter than the day before.
- `noon` is how high the sun gets, and when.
- `moon` is how much of it is lit, whether that grows, and when it rises or sets next.
- `dark` is the longest stretch of the coming night that is fully dark (the sun 18° under the horizon) with at most 30 % cloud. It is lit while there is one, and says so when a bright moon is up in those hours.

```yaml
type: custom:lcards-sky
entity: weather.home
facts:
  - daylight
  - dark
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `facts` | list | all four | Any of `daylight`, `noon`, `moon` and `dark` |

---

## Follow a Timeline

**`cursor.offset` says where the line stands, in hours from now, and the picture is of the day it stands on.** Linked to the console key of a [timeline slider](../../core/weather-forecasts#following-a-timeline), the card shows the timeline's hour.

```yaml
type: custom:lcards-sky
entity: weather.home
console: weather
cursor:
  offset:
    map_range:
      key: time.offset_h
      default: 0
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `cursor.offset` | number | `0` | Hours from now: `24` is this time tomorrow |
| `cursor.color` | string | the theme's text colour | The line's colour |

---

## Look

**`style` sets the size of the text and the colours; without it the card takes the theme's colours.** The values, the sun, the moon and the strips grow with the text.

```yaml
type: custom:lcards-sky
entity: weather.home
style:
  font_size: 18
  colors:
    sun: var(--lcars-yellow)
    fact: var(--lcars-ui-secondary)
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `style.font_size` | number | `16` | Size of the text, px |
| `style.colors.sun` | string | the theme's | The sun and its way, sunrise and sunset, and the UV strip |
| `style.colors.moon` | string | the theme's | The moon and its way |
| `style.colors.night` | string | the theme's | Behind the hours of the night (thinned) |
| `style.colors.twilight` | string | the theme's | Behind twilight (thinned) |
| `style.colors.fact` | string | the theme's | Behind the name of a block |
| `style.colors.fact_text` | string | the theme's | The name on a block |
| `style.colors.selected` | string | the theme's | Behind the name of the `dark` block while there are dark and clear hours |
| `style.colors.selected_text` | string | the theme's | The name on that block |
| `style.colors.hours` | string | the theme's | The hours under the strips |
| `style.colors.text` | string | the theme's | The values and the times |
| `style.colors.label` | string | the theme's | The names of the strips, the words under the values, the horizon and the cloud strip |

---

## Card Options

**The card's own top-level keys, with links to their sections.** The card also takes the keys every LCARdS card takes (`height`, `width`, `grid_options`, `id`, `tags` ...): see [Common card properties](../common).

```yaml
type: custom:lcards-sky
entity: weather.home
height: 400
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `type` | string | required | `custom:lcards-sky` |
| `entity` | string | - | A weather entity with an hourly forecast |
| `place`, `place_key` | string | - | A place in its stead, by its id or from a console key: see [The Weather at a Place](../../core/weather-forecasts#the-weather-at-a-place) |
| `entity_key` | string | - | The console key the entity comes from: see [Console State](../../core/console-state) |
| `readings` | list | cloud and UV index | See [Strips](#strips) |
| `facts` | list | all four | See [Blocks](#blocks) |
| `cursor` | object | - | See [Follow a Timeline](#follow-a-timeline) |
| `style` | object | - | See [Look](#look) |
