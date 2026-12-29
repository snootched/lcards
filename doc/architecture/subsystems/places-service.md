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

- Units are the first weather entity's, else Home Assistant's; every value is converted to them.
- The wind's direction comes from the source that gave its speed.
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
| `resolve(id)` | `{ position, zones, sources, entities, missing }`, kept until the registries change |
| `weatherAt(id, time)` | `{ kind, state, from }`. The same object while nothing changed |
| `follow(id, callback, { back })` | Follows the place's states and forecasts, and loads `back` hours of record. Returns the unsubscribe function |

The record of an entity is read once, grows with each new state, is read again after a lost connection, and is dropped a minute after its last follower left.

---

## Tests

| Test | Covers |
|---|---|
| `tests/editor/places-view-model.test.js`, `tests/ha/places.spec.js` | The Places sub-tab (`src/panels/components/lcards-places-view.js`): its rows and edits, and the page used with real clicks in Home Assistant |
| `tests/core/places.test.js` | Which sensor is which reading, units, the stored list, links, now, ahead and back, places from zones, the service and its stand-in |
