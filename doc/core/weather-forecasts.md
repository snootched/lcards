---
title: Weather Forecasts
description: A card on a weather entity can show the forecast for a time in place of the weather now, and a chart can plot a forecast. Both read the same forecast Home Assistant's own weather dialog shows.
---

# Weather Forecasts

**A card on a `weather` entity can show the forecast for a time in place of the weather now, and a chart can plot a forecast ahead of now.** Both read the forecast Home Assistant's own weather dialog shows, so they work with any weather integration that gives one.

- A weather entity's state and attributes are the weather now. Its forecast is separate: hourly for about two days and daily for about a week with most integrations.
- A forecast has the readings its integration gives, under the names the entity uses: `temperature`, `humidity`, `wind_speed` and so on. It can lack a reading the entity has now (pressure is a common one).
- Nothing gives the past: a forecast starts at the hour that is running.

| Page section | What it covers |
|--------------|----------------|
| [A Card at a Time](#a-card-at-a-time) | `forecast` on a button, elbow or slider |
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
