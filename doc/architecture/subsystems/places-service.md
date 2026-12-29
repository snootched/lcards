# Places Service

> **Subsystem**: `window.lcards.core.placesService`
> **Class**: `PlacesLoader` (`src/core/places/PlacesLoader.js`) in the main chunk, which loads `PlacesService` (`src/core/places/PlacesService.js`, a chunk of its own) when something calls `load()`
> **Uses**: the integration's storage (global key `places`), the [Forecast Service](./forecast-service.md), Home Assistant's `history/history_during_period`

---

## Overview

A place is LCARdS's own container. It says where it is (a zone, person or tracker it follows, or coordinates) and links things of Home Assistant: zones, areas, labels, devices and entities. The service keeps the list and answers one question for tiles, charts and instruments alike: **what is the weather at this place at this time?**

The answer reads like a weather entity's state object, so a template such as `entity.attributes.temperature` works on it unchanged, and it says which source every reading came from.

---

## The Stored List

One global storage key, `places`: `{ version: 1, places: [...] }`. Administrators write it, everyone reads it, and every open page hears of a change ([`onStorageChanged`](./integration-service.md)). `readPlaces()` checks it: unusable rows are left out.

| Field | What it is |
|---|---|
| `id`, `name` | The id comes from the name when the place is made, and stays |
| `position` | `{ entity }` (a zone, person or tracker), `{ latitude, longitude }`, or `null` for its first zone |
| `zones` | Zone entities drawn on its map |
| `areas`, `labels` | Followed: a sensor that joins the area or the label later joins the place |
| `devices`, `entities` | Linked by hand. A weather entity brings its device's sensors along |
| `exclude` | Entities left out of what the links bring |
| `order` | Source ids, the first asked first |
| `readings` | A reading's own first source, now and in the record: `{ wind_speed: '<source id>' }` |
| `forecasts` | The same for its forecast |
| `nearest_km` | For a place that moves: how far the nearest place's weather may come from, km. 50 when not set, 0 for none |

---

## Sources and Readings

- **A source** is a device, or an entity without one. Only sensors, binary sensors and weather entities are taken from an area, a label or a device.
- **The order** is the stored one. Sources it does not name follow it: those without a weather entity (a station of your own) before the providers.
- **A reading** has the name of a weather entity's attribute (`temperature`, `wind_gust_speed`, ...). A few have none and are added: `rain_rate`, `snow_rate`, `air_quality`, `normal_high`, `normal_low`, `pressure_tendency`, `summary`, `observed`.
- **A sensor is recognised** by its translation key. Only a sensor without one is recognised by its device class, since a dew point, a wind chill and a normal high all have the class `temperature`.
- **Several sensors of one source can be one reading** ("feels like" is a humidex in summer and a wind chill in winter): they are asked in the order of the key list, and the first value counts.

The rules are pure, in `readings.js` and `place-record.js`.

---

## The Weather at a Time

| Time | Read from |
|---|---|
| Now (within a minute) | Each source's weather entity, then its sensor. The first source with a value gives the reading |
| Ahead | The forecasts. The finest kind of entry any source has for that time answers for the whole of it: an hour of the second source before the first source's whole day |
| Back | Home Assistant's record: a source's sensor, then its weather entity's attribute, as recorded at or before that time |

- The state object's id is `weather.place_<id>`. It is in no `hass.states`: Home Assistant's formatters write the sky and the units by the domain in it.
- For a status line, the attributes also say `source` (the name of the source that gave the temperature, else of the first reading there is) and, now, `station` (the station its integration names). `latitude` and `longitude` are where the place is.
- Units are the first weather entity's, else Home Assistant's; every value is converted to them.
- The wind's direction comes from the source that gave its speed.
- A place that follows a person or a tracker and links no weather answers with the nearest place that stays where it is and has some, within `nearest_km` (`nearestPlace()`), under its own name: the answer has `near: { id, name, distance }` (km), and the state's attributes `nearest_place`, `nearest_distance` and `distance_unit`. The time does not change which place: its record and forecast are asked too.
- The chance and the amount of precipitation have no value now, since no station reports them: the hour's forecast gives them (`withThisHour()`), or the next hour's where a list starts there. The amount only comes from an hourly forecast.
- A reading of now is never shown as a forecast. With nothing at that time the kind is `none` and the state `unavailable`.

---

## API

`const places = await window.lcards.core.placesService.load();`

| Method | What it does |
|---|---|
| `load()` | Reads the list once and returns it; later changes arrive by themselves |
| `places`, `get(id)` | The list, one place |
| `save(places)` | Stores the list; `false` when refused (not an administrator) |
| `onChange(callback)` | The list, or what links hold, changed. Returns the unsubscribe function |
| `draft()`, `replace(places)` | A copy with a list of its own that nothing stores, for an editor. Hand it each new `hass` |
| `forecastSources(id)` | The sources whose forecasts have a reading, by reading |
| `near(id)` | The other place whose weather it shows: `{ id, name, distance }`, or `null` |
| `resolve(id)` | `{ position, zones, sources, entities, missing }`, kept until the registries change |
| `weatherAt(id, time)` | `{ kind, state, from, near }`. The same object while nothing changed |
| `recorded(id, reading)` | A reading over the time followers loaded, as points `{ t, v }` for a chart: a point wherever what gives it changed |
| `forecast(id, reading, type)` | One kind of forecast as a weather entity's list: the first source that forecasts the reading, carried on by the next where it ends. Each entry says its `source` (a chart's `marks: [source]` reads it) |
| `sourcesOf(id, reading)` | The sources that have a reading now or in a forecast, `{ id, name }` in the order they are asked. `recorded()` and `forecast()` take one's id as a last argument and answer from it alone, in the place's units (a chart's `compare`) |
| `sun(id, from, to)` | Day and night there as points in the words of `sun.sun`, from its position (`place-sun.js`, right to about a minute; the same answer for ten minutes) |
| `unitOf(id, reading)`, `entitiesOf(id)` | The unit a reading is in; the entities a place is read from |
| `follow(id, callback, { back })` | Follows the place's states and forecasts, and loads `back` hours of record. Returns the unsubscribe function |

The record of an entity is read once, grows with each new state, is read again after a lost connection, and is dropped a minute after its last follower left.

---

## Who Reads It

- **Cards** (button, elbow, slider): `place` and `place_key`, in `LCARdSCard`. `_placeShown()` is the place's id while it is in the list; `_entityStateNow()` then answers with `weatherAt()`, at the time `forecast.offset` names, and `_followPlace()` follows it with as many hours of record as a negative offset needs. The first render waits for the list (at most 250 ms).
- **Charts**: a source's `place` and `place_key` (`resolveSourceKeys()` in `src/charts/chart-sources.js`), loaded by `ChartSeriesFetcher._startPlace()`. A `state_bands` item with a place shades its nights (`sun()`), a `value_bands` item its `normal_low` to `normal_high`; both are worked out at each draw (`_placeBandsNow()` in `lcards-chart.js`).
- **Astrometrics points**: a point's `place` (`resolvePlacePoints()` in `src/core/astrometrics/place-points.js`). The point stands where the place does and shows `weather.place_<id>`; `zone_radius` draws the place's zones. A tap opens the place's first weather entity, or the point's own `entity`.
- **The weather console starter**: `consolePlaces()` in `src/core/layout-starters/console-weather.js` turns ticked places into points, `place_key` readouts and chart sources, so a change in LCARdS Config reaches a console that is already on a dashboard.
- They hand a change of the place's entities on to the core (`_placesRead()`), since the core takes a new `hass` only from a card that something changed for.

---

## Tests

| Test | Covers |
|---|---|
| `tests/editor/places-view-model.test.js`, `tests/ha/places.spec.js` | The Places sub-tab (`src/panels/components/lcards-places-view.js`): its rows and edits, and the page used with real clicks in Home Assistant |
| `tests/browser/place.spec.js`, `tests/charts/chart-forecast.test.js` | Cards and chart sources that show a place |
| `tests/core/places.test.js` | Which sensor is which reading, units, the stored list, links, now, ahead and back, places from zones, the service and its stand-in |
