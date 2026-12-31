---
title: Weather Forecasts
description: A card on a weather entity can show the forecast for a time in place of the weather now, and a chart can plot a forecast. Both read the same forecast Home Assistant's own weather dialog shows.
---

# Weather Forecasts

**A card on a `weather` entity can show the forecast for a time in place of the weather now, and a chart can plot a forecast ahead of now.** Both read the forecast Home Assistant's own weather dialog shows, so they work with any weather integration that gives one.

- A weather entity's state and attributes are the weather now. Its forecast is separate: hourly for about two days and daily for about a week with most integrations.
- A forecast has the readings its integration gives, under the names the entity uses: `temperature`, `humidity`, `wind_speed` and so on. It can lack a reading the entity has now (pressure is a common one).
- A forecast starts at the hour that is running. The past comes from Home Assistant's record, on a card or chart that shows [a place](#the-weather-at-a-place).

| Page section | What it covers |
|--------------|----------------|
| [A Card at a Time](#a-card-at-a-time) | `forecast` on a button, elbow or slider |
| [The Weather at a Place](#the-weather-at-a-place) | `place` and `place_key`: one answer from several weather services, now, recorded and forecast |
| [What a Place Has](#what-a-place-has) | `state_key`: rows and cards that are there only for a place that has the reading or the entity |
| [Following a Timeline](#following-a-timeline) | The offset from a console key |
| [Forecast card](../cards/weather-console/forecast) | The days ahead side by side, a card of its own |
| [A Forecast on a Chart](#a-forecast-on-a-chart) | A chart source that plots a forecast |

## A Card at a Time

**With `forecast`, a card whose entity is a weather entity reads the forecast for a time as if it were the entity.** The condition is the state and the readings are the attributes, so the text and colours you already have show the forecast without any change.

- `offset` is the time, in hours from now. At `0` the card shows the weather now.
- With no forecast for that time (the past, or further than the forecast reaches) the entity reads as unavailable, and a reading the forecast lacks is empty.
- `type: auto` reads the hourly forecast where it reaches and the day's entry after that.
- A forecast adds the attribute `forecast_time`: the time of the entry the card is showing.
- Actions still use the entity itself.
- It works on the button, elbow and slider. In their editors the two fields are under the entity.

This example needs a weather entity, which this site does not have, so it is YAML only.

```yaml
# Tomorrow at this hour: the condition and the temperature.
type: custom:lcards-button
entity: weather.home
preset: lozenge
forecast:
  offset: 24
text:
  name:
    content: "{entity.state} {entity.attributes.temperature}"
    show: true
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `forecast.offset` | number | `0` | Hours from now to show the forecast for. `0` shows the weather now |
| `forecast.type` | string | `auto` | `auto` (hourly where it reaches, then daily), `hourly`, `twice_daily` or `daily` |

## The Weather at a Place

**With `place`, a card's entity is the weather at a [place of LCARdS Config](../configuration/weather-sources#places), put together from every source the place links.** The condition is the state and the readings are the attributes, named as on a weather entity, so a text such as `{entity.attributes.temperature}` works on both.

- `place` is the place's id, which comes from its name when it is made: Toronto is `toronto`, Toronto Islands is `toronto_islands`. The card editor offers a list to pick from.
- `place_key` is a [console key](console-state) that holds the id, so a card can follow the place that is selected. `place` is shown while the key has no value.
- `forecast.offset` moves the card in time, in both directions: a positive number shows the forecast, a negative one what Home Assistant recorded that long ago. `forecast.type` is not read: a place always answers with the finest forecast it has.
- Actions still use `entity`. It is also what the card shows while the place is not in the list.
- `state_key` tells the card's console what the place has, so a layout can open a row only for a place that has the reading: see [What a Place Has](#what-a-place-has).
- A place that follows a person or a tracker and links no weather shows the nearest place's. The card's entity then has the attributes `nearest_place`, `nearest_distance` and `distance_unit`.
- A slider with a place is a gauge: `control.attribute` names the reading, and it cannot be dragged. It takes a place or `control.key`, not both.

```yaml
# The wind at Toronto six hours ago.
type: custom:lcards-button
place: toronto
preset: lozenge
forecast:
  offset: -6
text:
  name:
    content: "{entity.attributes.wind_speed} {entity.attributes.wind_speed_unit}"
    show: true
```

::: details The readings a place has beyond a weather entity's
A place reads these from the sensors its services bring, where they have them: `rain_rate`, `snow_rate`, `air_quality`, `normal_high`, `normal_low`, `pressure_tendency` and `summary` (the forecast in words). The Places page lists what each of your places has.

`next_rising` and `next_setting` are the next sunrise and sunset there after the time the card shows, named as on Home Assistant's `sun.sun`. A text that uses them is worked out again each minute.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `place` | string | - | The id of a place set up in **LCARdS Config > Weather > Places** |
| `place_key` | string | - | A key of the card's `console` that holds the place's id |
| `state_key` | string | - | A name for the console keys that say what the place has |

A chart plots a place too: see [Series](../cards/chart/series#the-weather-at-a-place).

## What a Place Has

**With `state_key`, a card that shows a place writes what that place has to its [console](console-state), so the cards beside it can follow.** One place has a wind sensor and a lake thermometer, the next one neither: an area of a [layout](../cards/layout-card/) that follows the keys is only there when it has something to show.

- `<state_key>.<reading>` is `true` for each reading the place has now, such as `local.wind_speed` or `local.air_quality`. `<state_key>.sun` is `true` while the place's position is known. `<state_key>.daily.<reading>` is `true` for each reading its daily forecast has, such as `local.daily.humidity`.
- `<state_key>.entity.1` to `<state_key>.entity.8` hold the ids of the place's entities that are not weather readings: a water level, a dock's light, a gate. A card shows one with [`entity_key`](console-state#an-entity-from-a-key).
- `<state_key>.entity.count` is how many of them the place has.
- When another place is shown, the keys it has nothing for are cleared. They are kept on this display and never saved.

```yaml
# The place's name, and its first own entity under it, where it has one.
type: custom:lcards-layout-card
console: weather
layout:
  grid-template-columns: 1fr
  grid-template-rows: auto auto
  grid-template-areas: |
    "name"
    "own"
  areas:
    own:
      visible:
        when:
          key: local.entity.count
          above: 0
          default: false
cards:
  - type: custom:lcards-button
    console: weather
    place: toronto
    place_key: place
    state_key: local
    preset: lozenge
    view_layout:
      grid-area: name
  - type: custom:lcards-button
    console: weather
    entity_key: local.entity.1
    preset: lozenge
    view_layout:
      grid-area: own
```

::: details More about what a place has
- **A weather service's extras** (an icon code, a count of warnings) are not among the entities. One you give a tile on the [Places page](../configuration/weather-sources#places) is, and so is any entity you add to the place yourself, unless it is one of the readings.
- **One card is enough.** Give `state_key` to a single card that always shows, such as the one with the place's name.
:::

## Following a Timeline

**`forecast.offset` is a number setting, so it can follow a [console key](console-state#following-a-key): a slider on that key then moves the card through the forecast.** This is how the weather console's readouts show the hour its timeline is at.

- Give the binding `smooth: 0`, so the offset steps with the key and does not glide between hours.
- With [`entity_key`](console-state#an-entity-from-a-key) on the same card, it shows the forecast of whichever weather entity is selected.

```yaml
# The temperature at the hour the console's timeline is at.
type: custom:lcards-button
console: weather
entity: weather.home
preset: lozenge
forecast:
  offset:
    map_range:
      key: time.offset_h
      default: 0
      smooth: 0
text:
  name:
    content: "{entity.attributes.temperature}"
    show: true
```

## A Forecast on a Chart

**A chart source with `forecast` plots a weather entity's forecast: one value for each entry, ahead of now.** The keys are on the chart's [Series](../cards/chart/series#a-weather-forecast) page.

```yaml
# The next two days' temperature, hour by hour.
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
