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
| [Following a Timeline](#following-a-timeline) | The offset from a console key |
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
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `place` | string | - | The id of a place set up in **LCARdS Config > Weather > Places** |
| `place_key` | string | - | A key of the card's `console` that holds the place's id |

A chart plots a place too: see [Series](../cards/chart/series#the-weather-at-a-place).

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
