# Forecast Service

> **Subsystem**: `window.lcards.core.forecastService`
> **Class**: `ForecastLoader` (`src/core/services/ForecastLoader.js`) in the main chunk, which loads `ForecastService` (`src/core/services/ForecastService.js`, a chunk of its own) on first use
> **Uses**: Home Assistant's `weather/subscribe_forecast` WebSocket subscription

---

## Overview

A `weather` entity's state is the weather now. Its forecast is not on the entity: Home Assistant removed the `forecast` attribute in 2024.3 and sends forecasts on a subscription instead, one list per kind (`hourly`, `twice_daily`, `daily`), which is what its own more-info dialog reads. `ForecastService` keeps one subscription per entity and kind, shared by every card that asks, and holds the latest list of each.

The entity's `supported_features` attribute says which kinds it has: 1 is daily, 2 is hourly, 4 is twice daily.

---

## API

| Method | What it does |
|---|---|
| `subscribe(entityId, type, callback)` | Follows one kind of forecast. Opens the subscription on first use; returns the unsubscribe function. The callback is called when a forecast arrives |
| `follow(entityId, callback, type = 'auto')` | Follows every kind the entity offers (`auto`), or one |
| `get(entityId, type)` | The latest list, or `null` |
| `at(entityId, time, type = 'auto')` | `{ entry, type }` for the entry that covers a time in ms, or `null`. `auto` takes the finest kind that reaches that time |
| `isLoaded(entityId, type = 'auto')` | True once every kind asked for has answered, with a forecast or with none |
| `stateAt(entity, time, type = 'auto')` | `{ entry, state }`: the entity as its forecast has it at a time (`forecastState()`); `unavailable` when nothing reaches that time |

- **Loaded on first use.** The core holds `ForecastLoader`: until something subscribes, the service's code is not loaded. Reads then answer "nothing yet" (`get()` null, `isLoaded()` false, `stateAt()` unavailable) and a subscription made meanwhile starts when the chunk arrives.
- A subscription closes `RELEASE_DELAY` (10 s) after its last subscriber leaves, so a card that reconnects or takes its config again finds the list still there.
- A kind the entity refuses counts as answered with no forecast.
- Home Assistant sends the subscription again after a reconnect.

---

## Which Entry Covers a Time

The rules are pure, in `src/core/services/forecast-entries.js`:

- **Hourly:** an entry covers from its `datetime` to the next entry's (an hour for the last one). A time before the first entry or past the last has none.
- **Daily and twice daily:** an entry is stamped somewhere inside its period (daily entries at local noon), so the nearest entry counts, within half a period.
- **The past has none:** a time more than an hour before now returns nothing, whatever the lists hold (today's daily entry would otherwise answer for this morning).
- **`forecastAt(lists, time, 'auto')`** tries hourly, then twice daily, then daily. In practice: hourly for about two days, then the day's entry for about a week.
- **`forecastState(entity, entry)`** gives the entity as it will be at an entry: the entry's `condition` as the state and its fields over the attributes, with the entity's units and name kept. Readings the entry lacks are taken out, so a reading from now is never shown as a forecast. With no entry the state is `unavailable`.

A forecast entry's fields are named as the entity's attributes are (`temperature`, `humidity`, `pressure`, `wind_speed`, ...). Which ones an integration gives varies, and a forecast can lack a field the entity has now.

---

## Tests

| Test | Covers |
|---|---|
| `tests/core/forecast-loader.test.js` | The stand-in: nothing loaded until asked, a subscription made before the service is there, one left meanwhile |
| `tests/charts/chart-forecast.test.js` | The chart's forecast source, a source's entity from a console key, the fetcher's slot replace |
| `tests/browser/forecast.spec.js`, `tests/ha/forecast.spec.js` | A card's `forecast` key: the hour's forecast as the entity, the offset from a console key, the editor fields and Home Assistant's real forecast |
| `tests/core/forecast.test.js` | The kinds an entity offers, which entry covers a time, `auto`, the entity as it will be, the shared subscription, a refused kind, the release delay |

---

## Who Reads It

| Reader | How |
|---|---|
| A card with `forecast` (button, elbow, slider) | `LCARdSCard._entityStateNow()`: with an offset that is not 0, `_entity` is `stateAt()` for that hour, the same object while nothing changed. `_followForecast()` subscribes; `_syncForecastEntity()` runs before each update and, when the entry changed, has the card react as to a state change (`_handleHassUpdate`, a template pass). `_entityWas()` gives a subclass what the card showed before |
| A chart source with `forecast` | `ChartSeriesFetcher._startForecast()`: a point per entry |
