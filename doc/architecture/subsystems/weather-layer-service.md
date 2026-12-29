# Weather Layer Service

> **Subsystem**: `window.lcards.core.weatherLayerService`
> **Class**: `WeatherLayerService` (`src/core/services/WeatherLayerService.js`, extends `BaseService`)
> **Uses**: the LCARdS integration's `weather_layers` capability; without it `available` is false and nothing is asked for

---

## Overview

The integration fetches weather pictures once on the server and serves them from a cache ([Weather layers](../ha-integration#weather-layers)). `WeatherLayerService` is the only frontend code that knows that endpoint: it reads the catalogue and the frame lists, loads a frame with an authenticated request, and holds one subscription that names every layer a card on the page is showing. That subscription is what keeps a layer fetched.

```
a sphere layer with `layer: clouds` becomes visible
      ↓  watch('clouds', callback)
lcards/weather/catalogue (once)  +  lcards/weather/frames (per layer)  →  callback
lcards/weather/subscribe { layers: [...] }  →  the integration keeps those layers in use
      ↓  the layer picks a frame from the list for the scene date (layers/frames.js)
loadFrame('clouds', '2026-12-24T09:00:00Z')  →  GET /api/lcards/weather/clouds/<time>
      ↓
weather_frame event (a new frame was stored)  →  the frame list is read again  →  callback
```

- The service never chooses a frame. Which frame a layer shows is decided where it is drawn (`src/core/astrometrics/layers/frames.js`, `pickFrame()`), from the frame list the service holds.
- `layer()` and `frames()` are synchronous, from memory. `watch()` loads them and calls back when either changes.
- One subscription names every watched layer. When that set changes, the new subscription is opened before the old one closes, so a layer in both never falls out of use. Home Assistant's connection sends it again by itself after a reconnect, but not when the integration was not ready yet, or was reloaded under an open page. So `restarted()` opens it again and reads the catalogue, the frame lists and the areas afresh; `IntegrationService` calls it once the backend answers after a reconnect, and the `weather_started` event does the same.
- Events arrive through `IntegrationService` (`weather_frame`, `weather_areas`, `weather_settings`, `weather_started` on the `lcards_event` channel), which calls `handleEvent()`.

---

## API

| Member | Behaviour |
|---|---|
| `available` | Whether the integration advertises `weather_layers` |
| `catalogue(fresh?)` | The catalogue, read once and kept (`fresh` reads it again). Resolves null without the integration |
| `catalogueNow` | The catalogue as last read, or null |
| `resolve(id)` | The catalogue id a written id means: an alias, the hyphen form, any case. Null when the catalogue has no such layer |
| `layer(id)` | The layer with the feed of the source in use: `{ id, name, kind, enabled, available, source, credit, time, refresh, size, extent, default_opacity, legend, unit }`. Null until the catalogue is in |
| `frames(id)` | The layer's frame list as last read (`{ offered, frames }`), or null |
| `watch(id, callback)` | Keeps the layer in use, loads its frame list, calls back on every change. Returns a function that stops it |
| `listen(callback)` | Called on any change (the Weather sources tab). Returns a function that stops it |
| `canPeek`, `peekFrame(id, width)` | Whether the integration answers `?peek=1`, and a layer's newest cached picture as a blob without marking the layer as used (null when there is none): the tab's tiles |
| `canPeekAreas`, `peekAreas(feed)` | Whether the integration answers `?peek=1` on the areas endpoint, and the areas it holds for a feed without marking the feed as used (null when the feed is off or the integration cannot): the Alert feeds tiles |
| `watchAreas(feed, callback)`, `areas(feed)` | The same for an alert feed: `{ status, areas, fetched, error, name, refresh, credit }`. When the integration cannot be reached the areas stay, with `status: 'error'` |
| `watchAreaFeeds(callback)`, `onAreaFeeds()` | Which alert feeds are switched on (ids; null until the list was read), and a call when that changes. It holds no feed in use |
| `restarted()` | The integration started again: hold and read everything the page shows again |
| `loadFrame(id, time, width?, { fresh })` | One frame: `{ status: 'ok', blob, dataTime, basis, run, source, extent }` (`extent`: the box the picture covers, null for the globe), `{ status: 'fetching', retryAfter }` (503), `{ status: 'none', nearest }` (404), `{ status: 'disabled' }` (409) or `{ status: 'error' }`. A null `time` asks for the newest. `fresh` checks with the server past the browser's own copy (a newer model run at the same time) |
| `handleEvent(payload)` | `weather_frame`: reads that layer's frame list again. `weather_settings`: reads the catalogue and every watched list again |

A frame comes back as a `Blob`, not a URL: the caller turns it into an object URL, decodes it with the same loader a `src` picture uses (`createImageBitmap` flipped at decode, an image element where the engine cannot) and revokes the URL. That path is tested on Chromium and WebKit (`tests/browser/astro-weather.spec.js`, "the right way up").

---

## Who Uses It

- **Sphere layers** (`src/core/astrometrics/layers/sphere-layers.js`): the scene gets the service as `options.weather` from the card and passes it to the layer set as `ctx.weather`. A layer watches only while it is visible, so a hidden layer is not in use.
- **The Weather sources tab** (`src/panels/components/lcards-weather-sources-tab.js`): `listen()`, `available`, `peekFrame()` and `loadLegend()`; it sends the administrator's commands itself. Its sub-tabs are Layers (a gallery of tiles and the picked layer's detail; what shows is worked out in `weather-layer-gallery.js`, pure), Alert feeds, Your own layers, Use and Settings and credits; `?tab=weather&sub=<id>` opens one. The detail pane stands beside the gallery from 1100 px of page width (a `ResizeObserver` on the tab), else in the tile grid after the picked tile, spanning the row (`grid-auto-flow: row dense` lets the later tiles fill the picked tile's row).

## A Stand-In for Tests and the Docs

`tests/helpers/sample-weather.js` is a service of the same shape that draws its pictures in the page and answers as the endpoint does (a frame, "being fetched" then the frame, nothing). The browser harness pins it over the core's own with `?weather=1`, and the docs demo runtime always does, because neither has an integration and neither may contact a weather provider.

## Tests

| Test | Covers |
|---|---|
| `tests/core/astro-layer-frames.test.js` | The service against a scripted connection: the catalogue once, ids and aliases, the subscription as the watched set changes, events, every `loadFrame` status, nothing asked without the capability |
| `tests/browser/astro-weather.spec.js` | Catalogue layers end to end on the sample service |
| `tests/ha/weather-layers.spec.js` | The real service against the dev Home Assistant and a fixture provider |
