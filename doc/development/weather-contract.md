# Weather Layer Contract

Developer reference for the four formats the weather console is built on: the layer catalogue, the layer endpoint, console state and the source tag. They are the only parts other code may rely on. This is contract version 1.

::: warning Being built
The catalogue file and its schema exist. The endpoint, the console state commands and the source tag are specified here and are not in a released version yet. Check the capabilities below before using either feature.
:::

---

## Versioning And Discovery

**The integration says what it supports, and every reply carries the contract version.**

- The `lcards/info` reply lists two capability strings beside the existing ones: `weather_layers` and `console_state`. Frontend code reads them through `window.lcards.core.integrationService.capabilities`.
- The catalogue and every endpoint reply carry `"contract": 1`.
- Adding a field, a layer or a route keeps the version. Removing one, or changing what one means, raises it, and the old version is served for at least one further release.
- A reader ignores fields it does not know.

| Missing capability | What a card does |
| --- | --- |
| `weather_layers` | A catalogue layer does not load and its source tag reads `NO SERVICE` |
| `console_state` | A `key` binding resolves to its `default` |

---

## Layer Catalogue

**One JSON file lists every layer the integration can fetch and every source a layer can come from.**

- It ships with the integration as `custom_components/lcards/weather_layers/catalogue.json`, with its JSON Schema beside it as `catalogue.schema.json`. It is the only place a feed address is written.
- The frontend receives it from the integration. It is not part of the bundle.
- Every layer is off until an administrator enables it, so nothing is fetched for a layer the household does not use. The catalogue has no "enabled by default" field.
- No display contacts a provider. The integration fetches each feed once and serves it from a cache.

```json
{
  "contract": 1,
  "sources": {
    "eccc": {
      "name": "Environment and Climate Change Canada",
      "url": "https://eccc-msc.github.io/open-data/en/",
      "credit": "Data Source: Environment and Climate Change Canada",
      "credit_short": "Environment and Climate Change Canada",
      "licence_url": "https://eccc-msc.github.io/open-data/en/licence/",
      "requires_key": false
    }
  },
  "layers": {
    "air_temperature": {
      "name": "Air temperature",
      "kind": "field",
      "unit": "°C",
      "default_opacity": 0.7,
      "source": "eccc",
      "fetch": {
        "type": "wms",
        "version": "1.3.0",
        "url": "https://geo.weather.gc.ca/geomet",
        "params": { "LAYERS": "GDPS_15km_AirTemp_2m", "TIME": "{time}", "DIM_REFERENCE_TIME": "{run}" },
        "projection": "equirectangular"
      },
      "time": { "mode": "forecast", "basis": "valid", "step": "PT1H", "run_step": "PT12H", "discover": "capabilities", "future": "P10D", "max_gap": "PT3H" },
      "refresh": 3600,
      "history": "P3D",
      "history_step": "PT3H",
      "size": [2048, 1024],
      "coverage": "global"
    }
  }
}
```

### Sources

| Field | Type | Meaning |
| --- | --- | --- |
| `name` | string | The provider's name |
| `url` | string | The provider's page; the credits panel links to it |
| `credit` | string | The exact credit text the provider asks for |
| `credit_short` | string | The line the source tag shows. Where the provider requires particular words on the display, these are those words |
| `licence_url` | string, optional | The licence the data is under |
| `terms_url` | string, optional | The page the credit text and the usage rules were read from |
| `requires_key` | boolean | The user must enter their own key for this source |
| `auth` | `{ "in": "query" or "header", "name" }`, optional | Where a key goes. The request is built when it is sent; a key is never part of an address template |

### Layers

| Field | Type | Meaning |
| --- | --- | --- |
| `name` | string | Display name |
| `kind` | `field` or `overlay` | A field covers the planet (with two shown, the upper one's opacity decides what is seen); an overlay is mostly transparent |
| `aliases` | list of ids, optional | Other ids that resolve to this layer |
| `unit` | string, optional | The unit of a field's values, for the legend |
| `legend` | object, optional | `{ "stops": [[value, colour], ...] }`, or `{ "image": address }` for a legend picture the integration fetches and caches with the layer |
| `default_opacity` | number, 0 to 1 | Starting opacity in a console |
| `sources` | list, optional | Several ways to fetch the layer; see [Several Sources For One Layer](#several-sources-for-one-layer) |
| `replaces` | id, optional | User layers only: the built-in layer this one becomes a source of |

A layer with one source carries the feed fields directly. A layer with several carries them in each entry of `sources`.

| Feed field | Type | Meaning |
| --- | --- | --- |
| `source` | id | A key of `sources` at the top of the file |
| `opt_in` | boolean, optional | Never chosen automatically: the user must select this source |
| `credit`, `credit_short` | string, optional | This layer's own credit text and tag line, where the provider asks for more than its general credit (the layer's own data source). Shown in place of the source's for this layer |
| `fetch.type` | `image`, `wms` or `xyz` | One whole picture; a WMS GetMap request; a tile pyramid stitched on the server |
| `fetch.version` | `1.1.1` or `1.3.0` | `wms` only. The two versions name the reference system differently and order the box differently; the fetcher builds the request from this |
| `fetch.url`, `fetch.params` | string, object | The request template. Tokens: `{time}` (ISO timestamp, UTC), `{date}` (a day, for daily layers), `{run}` (a forecast's model run), and for tiles `{z}`, `{x}`, `{y}`. A feed uses `{time}` or `{date}`, never both |
| `fetch.index` | string, optional | For a feed that publishes a list of frames: the address of that list. Reserved: the integration does not read it yet |
| `fetch.zoom`, `fetch.tile_size` | whole number, 256 or 512; optional | `xyz` only. The zoom level to fetch (left out: the deepest whose tiles over the picture's box are at most 64 and at most 4096 pixels a side), and the pixels of one tile (256) |
| `fetch.projection` | `equirectangular` or `web_mercator` | What the source returns. The cache always stores equirectangular |
| `time` | object | See [Time](#time) |
| `refresh` | seconds, 60 or more | How often the integration checks for a new frame |
| `history` | duration | How far back fetched frames are kept by default. `history_step` may name a coarser spacing to keep |
| `size` | `[width, height]` | Pixels of the cached picture: 2 to 1 for a picture of the globe, the shape of the box with `extent: coverage` |
| `coverage` | `global` or `[west, south, east, north]` | Where the layer has data |
| `extent` | `global` or `coverage` | What the cached picture covers. `global` (the default): the whole globe, transparent outside the layer's box. `coverage`: the box alone, so every pixel is spent where the layer has data (the radar of one continent). The box must not cross 180 degrees |

Durations are ISO 8601, in days, hours, minutes and seconds: `PT30M`, `P3D`.

### Time

**A frame is one picture of a layer at one time, and for a forecast, from one model run.**

| Field | Type | Meaning |
| --- | --- | --- |
| `mode` | `latest`, `dated` or `forecast` | The source serves only its newest picture; any observed time in range; or forecast times from a model run |
| `basis` | `observed`, `valid`, `published` or `fetched` | What a frame's time means: when it was observed, the time a forecast is valid for, when the source published it, or only when LCARdS fetched it |
| `from` | `last_modified`, `sidecar` or `fetched` | `latest` only: where the frame's time is read. `fetched` sets the basis to `fetched` |
| `sidecar` | `{ "url", "field" }` | With `from: sidecar`: a JSON file and the top-level field in it that holds the picture's time |
| `step` | duration | The finest spacing of frames. Where the source lists its times, that list is what counts: a forecast is often hourly at first and three-hourly later |
| `run_step` | duration | `forecast` only: spacing of model runs |
| `discover` | `capabilities` or `index`, optional | Where the available times are read from the source itself: a per-layer WMS capabilities request, or `fetch.index` |
| `lag` | duration | Used when times cannot be discovered: how long after observation a frame can be expected. A `dated` or `forecast` feed has `discover`, `lag` or both |
| `settle` | duration, optional | An empty picture for a time newer than this is "not published yet" and is asked for again; an older one is recorded as empty |
| `renew` | duration, optional | Dated layers: a frame fetched before its period (`step`) ended is still filling in at the source (a day's picture taken during the day). It is fetched again each `refresh`, until it was fetched this long after the period ended |
| `past`, `future` | duration, optional | How far the source reaches back and ahead |
| `max_gap` | duration | The furthest a frame may lie before the time asked for and still be shown. Beyond it the layer has no data for that time |

- **Forecast layers.** Every request names its model run. The run asked for is the newest run the source lists that covers the valid time. A frame from a newer run replaces the cached one for the same valid time; for a time ahead of now that happens when a display asks for it (`lcards/weather/request`, or a request for the frame), and the old frame is served until the new one is stored. A display that shows such a frame compares the runs in the frame list, asks for its hour again and loads it once the list has the newer run, checking with the server rather than its own HTTP cache.
- **Newest-only sources.** A `latest` source has no history of its own: the cache holds past frames only from the time it began fetching. Where the source publishes no time for its picture, the frame's time is the fetch time, its basis is `fetched`, and the source tag shows it as "RECEIVED".
- **A reply is a frame only if it is a picture.** Some sources answer an error with status 200 and an XML body, and some answer a time they do not have yet with a valid, fully transparent picture.

### Several Sources For One Layer

**A layer id names what the layer shows. Where it comes from is a separate choice.**

- `sources` is an ordered list of feeds. The first entry without `opt_in` is used until the user chooses another.
- An entry with `"opt_in": true` is never chosen automatically.
- Requests name the layer only, so a dashboard never changes when the source does. Frames are cached per layer and source.

```json
"clouds": {
  "name": "Clouds",
  "kind": "overlay",
  "sources": [
    {
      "source": "live_cloud_maps",
      "fetch": { "type": "image", "url": "https://clouds.matteason.co.uk/images/2048x1024/clouds-alpha.png", "projection": "equirectangular" },
      "time": { "mode": "latest", "basis": "fetched", "from": "fetched", "step": "PT3H" },
      "refresh": 10800,
      "history": "P1D",
      "size": [2048, 1024],
      "coverage": "global"
    }
  ]
}
```

### Layer Names

**Layer ids are shared words, so that LCARdS and other projects can exchange layers by name.**

- An id is lowercase words joined by underscores: `sea_temperature`. The hyphen form is read as the same id.
- An id says what the layer shows, never where it comes from: `clouds`, not the name of a satellite operator. A regional variant adds the region: `radar_north_america`.
- `frames`, `latest`, `catalogue` and `legend` are route words and cannot be layer ids.
- The prefix `user_` is kept for user layers.

### User Layers

**A user's own layer is a catalogue entry in the same format, kept in the integration's settings instead of the catalogue file.**

- Its layer id and its source id start with `user_`. The source entry holds the credit text and link the user supplied; both are required.
- It is fetched, cached and served exactly as a built-in layer. In the catalogue a consumer reads, the layer and its source carry `"user": true`.
- Where it is fetched from is not in the catalogue a consumer reads: a user feed there has no `fetch` and no `time.sidecar`, its layer's `legend.image` is `true` (the picture is at the legend route) and no source has `auth`. Everything else a consumer uses is there (`time`, `refresh`, `size`, `coverage`, `extent`, `history`). Only an administrator reads the addresses, in the settings.
- An address a user writes may not hold a key: a query parameter named `key`, `apikey`, `appid`, `token`, `secret`, `password`, `signature` or the like is refused, in `fetch.url`, `fetch.params`, `time.sidecar.url` and `legend.image`. The key goes in the settings, placed by the source's `auth`.
- It exists only while the administrator allows user layers; switched off, the layer is not in the catalogue and its address is never asked for.
- With `replaces` set to a built-in id it becomes one more source of that layer, so an existing console keeps working once it is chosen. It is used only when chosen (`layers.<id>.source`, which the same change may carry): adding it never switches a display's pictures by itself, and the Weather page asks on Save. While it is paused the built-in source steps in. Removing it restores the previous source.

### The Four Layers In The File Today

| Layer | Source | Time | Covers |
| --- | --- | --- | --- |
| `clouds` | Live cloud maps (EUMETSAT data); Cloudy Marble as an opt-in source | Newest only, every 3 hours | Global |
| `precipitation` | NASA GIBS, IMERG half-hourly rate | Observed, every 30 minutes, hours behind | Global |
| `radar_north_america` | Environment and Climate Change Canada, 1 km radar composite | Observed, every 6 minutes, the last 3 hours | 170° W to 50° W, 17° N to 67° N |
| `air_temperature` | Environment and Climate Change Canada, global forecast | Forecast from the global model (physics-based, 15 km): hourly for three and a half days, then every 3 hours to 10 days ahead, a new run every 12 hours | Global |

---

## Layer Endpoint

**The endpoint serves cached frames from the user's own Home Assistant server. Every route needs a signed-in user.**

| Route | Returns |
| --- | --- |
| `GET /api/lcards/weather/catalogue` | The catalogue, with `enabled` and `available` added to each layer |
| `GET /api/lcards/weather/{layer}/frames` | `{ "contract": 1, "layer", "source", "offered": { "from", "to", "step" }, "frames": [{ "time", "run", "basis", "fetched", "bytes", "empty", "extent" }] }`. `extent` is listed only for a picture of a box. `offered` is what the source has; `frames` is what the cache holds. `"failing": true` is added while the last scheduled fetch of the layer failed (never the reason: that is in the status) |
| `GET /api/lcards/weather/{layer}/latest` | The newest cached frame |
| `GET /api/lcards/weather/{layer}/legend` | A field layer's legend picture (`legend.image`), fetched from the source once and kept for 30 days. 404 for a layer without one |
| `GET /api/lcards/weather/{layer}/{time}` | The frame at `time` (ISO 8601, UTC, for example `2026-12-23T12:00Z`), or the nearest earlier one within the layer's `max_gap`. For a forecast the source has an hour nearer to `time` than that one: it is fetched as well, so the same request answers with it a moment later |

- **Query.** `size` returns the frame scaled to that width: 256, 512, 1024, 2048 or the native width. The picture keeps its shape.
- **A look only.** `peek=1` (capability `weather_peek`) answers with the picture the cache holds for now, or 404 when it holds none, whatever time the address names. The layer is not marked as used and nothing is fetched: for a page that lists layers (the Weather page's tiles). A server without the capability ignores the parameter and would count the request as use, so check the capability first (`WeatherLayerService.canPeek`, `peekFrame()`). The areas endpoint has the same look under its own capability, `weather_areas_peek` (`canPeekAreas`, `peekAreas()`): the areas held, and the feed does not come into use.
- **Response headers.** `Content-Type` of the stored picture; `X-LCARdS-Data-Time` (the frame's own time); `X-LCARdS-Time-Basis`; `X-LCARdS-Run` (forecast layers); `X-LCARdS-Source` (the source id); `X-LCARdS-Fetched` (when the integration received this picture: a frame received again keeps its time, so a client that shows it compares this with `fetched` in the frame list and loads it again); `X-LCARdS-Extent` (`west,south,east,north` in degrees, sent only when the picture covers a box and not the globe: place the picture on that box); `ETag` (it includes the run); `Cache-Control: private, max-age=<refresh>`.
- **A time the cache lacks.** If the source offers that time, the request starts a fetch and answers 503 with `Retry-After`. Future forecast frames and older past frames arrive this way, only when a display asks for them.
- **Errors.** 404 for an unknown layer, and for a time with no frame within `max_gap` that the source does not offer; `X-LCARdS-Nearest` then names the nearest available time. 409 when the layer is disabled or missing its key. A wrong frame is never served silently.
- **Authentication.** The LCARdS card loads frames with an authenticated request and decodes the reply itself. Any other consumer sends a long-lived access token in the `Authorization` header. A signed path also works: it covers one exact path and query, lasts 30 seconds unless a longer life is asked for, and stops working when Home Assistant restarts.
- **In use.** A layer is fetched on schedule while it is enabled and in use: while a subscription names it, or it was requested through this endpoint within the longer of 24 hours and three of its steps.

The same data is available over the WebSocket connection:

| Command | Who | Purpose |
| --- | --- | --- |
| `lcards/weather/catalogue` | Any signed-in user | The catalogue with `enabled` and `available` |
| `lcards/weather/frames` | Any signed-in user | The frame list of one layer |
| `lcards/weather/request` | any signed-in user | Asks for the frame at `time` (left out: the newest) without loading it: `{ state: cached, time }`, `{ state: fetching }` (the source offers it; `weather_frame` announces it), `{ state: none }` or `{ state: disabled }`. What a display uses for a time the cache lacks, in place of polling the frame's address |
| `lcards/weather/status` | Any signed-in user | Per layer: last fetch, next fetch, bytes cached, last error. Keys are never included. The error of a user layer can name its host, so anyone but an administrator reads `the last fetch failed` in its place; the same holds for an alert feed of the user's own |
| `lcards/weather/subscribe` | Any signed-in user | Holds the named `layers` in use for as long as the subscription is open |

When a new frame is stored the integration fires `lcards_event` with `action: weather_frame`, `layer`, `time` and `run`, so cards refresh without polling. When a layer's fetch starts to fail, and when it works again, it fires `action: weather_status` with `layer` (once each, not per attempt), and consumers read the layer's frame list again. A layer whose cache was cleared fires it with `time: null`. When an administrator changes the weather settings (a layer enabled, another source chosen) it fires `action: weather_settings`, and consumers read the catalogue again.

---

## Console State

**A console is a named set of key and value pairs. Controls write them and displays follow them.**

| Part | Rule |
| --- | --- |
| Console id | `^[a-z0-9_-]{1,32}$`, for example `weather` |
| Key | `^[a-z0-9_.-]{1,64}$`, dotted by convention: `field`, `layer.clouds.on`, `time.offset_h` |
| Value | A number, a boolean, a string of at most 256 characters, or null, which removes the key |
| Size | At most 200 keys per console |
| Scope | `device`, `user` or `shared`. A console reads and writes in one scope only |

### Declaration

**A console's scope and its keys are declared once, in a record the integration keeps.**

```json
{
  "weather": {
    "scope": "device",
    "keys": {
      "field": { "type": "string", "default": null },
      "layer.clouds.on": { "type": "boolean", "default": true },
      "layer.clouds.opacity": { "type": "number", "default": 0.5 },
      "time.offset_h": { "type": "number", "default": 0, "saved": false }
    }
  }
}
```

- Declaring needs an administrator.
- A key with no stored value takes its declared `default`, for every reader and every writer.
- `"saved": false` keeps a key in memory only: the cards on a page share it and a reload starts from the default.
- Some keys are the page's own whatever the declaration says: the details of a tapped area (`select_key`) and a key's `.playing` flag. They are never sent to the integration, so the 256 characters of a saved value do not limit them.
- A console nobody declared is device scope, with every key saved and no defaults of its own.
- Shared scope exists only for a console an administrator declared `shared`. Any signed-in user may then write its values.
- At most 16 declared consoles, and 16 undeclared consoles per device or user record.

### Commands

| Command | Who | Fields | Effect |
| --- | --- | --- | --- |
| `lcards/console/subscribe` | Any signed-in user | `console`, `device_id` | Sends the declaration and the current values, then each later change, only to subscriptions in its scope |
| `lcards/console/get` | Any signed-in user | `console`, `device_id` | The declaration and values once |
| `lcards/console/set` | Any signed-in user | `console`, `device_id`, `values`, `origin`, `seq` | Validates, merges and saves, then tells the subscribers |
| `lcards/console/declare` | Administrator | `console`, `scope`, `keys` | Creates or replaces a declaration. `null` removes it and its values |
| `lcards/console/list` | Administrator | none | Every console with its scope, its number of declared keys and how many places hold values of it |

- The user id always comes from the connection. The scope comes from the declaration, never from the caller.
- `origin` is an id the page makes for itself and `seq` a number it counts up. Both come back with every change, so a page ignores its own changes and any change older than its last local write to that key.
- Changes are delivered on the subscription, not on `lcards_event`.
- At most 20 writes in 10 seconds per connection.

### From Automations And From Config

- **Automations.** The action `lcards.set_console_state` takes `console`, either `key` and `value` or `values`, and the target fields every LCARdS action has. The scope is the console's declared scope; with no target the action is refused for a device or user console.
- **Reading in config.** A card names its console once, and a setting that can follow an entity can follow a `key` in its place, with the same `input`, `output`, `clamp`, `smooth` and `default`. The `when` form takes `key` too.
- **Writing in config.** The `set-state` action sets a key, toggles a boolean or steps a number inside a range.

The card options for both are documented with the cards when they ship.

---

## Source Tag

**Each visible layer shows one line: its credit line, its name and the time of its data.**

```
NASA GIBS · PRECIPITATION RATE · 23 DEC 14:30
ENVIRONMENT AND CLIMATE CHANGE CANADA · AIR TEMPERATURE · 25 DEC 12:00 · RUN 24 DEC 00Z
CONTAINS MODIFIED EUMETSAT DATA · CLOUDS · RECEIVED 23 DEC 15:10
```

| Part | Rule |
| --- | --- |
| Credit line | The source's `credit_short` |
| Time | The frame's time in the viewer's time zone. With basis `fetched` it is prefixed "RECEIVED". A forecast frame adds its run |
| `· STALE` | The frame is older than twice the layer's `step` plus its delay |
| `· LOADING` | Until a frame arrives |
| `· NO DATA` | The layer has no frame within `max_gap` of the scene time |
| `· UPDATE FAILED` | A layer or an alert feed whose last fetch failed: what is drawn is from the time in the tag. A layer's frame list carries `"failing": true` while that is so |
| `· NO SERVICE` | The integration lacks `weather_layers` |
| `· NOT ENABLED` | The layer is not enabled on the Weather page, or its source needs a key |

The providers and their credit lines are also listed on the [About page](../credits#data-feeds).

A tap on a tag opens a credits panel on the card listing, for every visible layer, the full `credit` text, the provider's page and its licence. The links are also shown as text to copy, so a kiosk is never taken off its dashboard by a tap.

## Alert Feeds

Outlines on a map (weather alert areas and other shapes) are a second kind of entry, in the catalogue's `areas` section. The integration fetches a feed's GeoJSON, reads it into the shape below and serves it thinned.

| Field of a feed | Type | Meaning |
|---|---|---|
| `name` | string | What the feed is called |
| `source` | id | A key of `sources`: who is credited |
| `url`, `params` | address, object of strings | The GeoJSON feature collection and its query parameters |
| `reader` | `eccc_alerts` or `geojson` | How features are read: a provider's own fields, or the usual GeoJSON alert fields |
| `languages` | list of `en`, `fr`; optional | The languages its texts come in |
| `refresh` | whole number | Seconds between checks while a display shows it, until an administrator chooses 300, 600, 900 or 1800 for the feed |
| `coverage` | `[west, south, east, north]`, optional | The box it covers |

`lcards/weather/areas` lists the feeds; each entry's `no_outline` is how many entries of the last answer had no polygon and were left out. A feed of the user's own is checked once when it is added or switched on, with no display showing it.

`GET /api/lcards/weather/areas/{feed}?lang=en` (signed in) answers:

| Field | Type | Meaning |
|---|---|---|
| `feed`, `language`, `fetched`, `dropped` | id, `en` or `fr`, ISO 8601 or null, whole number | The feed, the language of the texts, when it was fetched, how many areas were left out for the limits |
| `name`, `refresh`, `credit` | string, whole number, object | The feed's name, the seconds between checks (the administrator's choice when there is one), and its source's catalogue entry: what a source tag needs |
| `error` | string, optional | Why the last fetch failed. The areas are then the ones from before it |
| `texts` | list of strings | Each text once; an area's `text` is its place in this list |
| `areas[].id`, `severity`, `shape` | string, 0 to 3, polygons | Always there. `shape` is a list of polygons, each a list of rings (the first the outline), each ring `[lon, lat]` pairs |
| `areas[].kind`, `title`, `short`, `area`, `text`, `from`, `until` | optional | `kind`: `warning`, `watch`, `advisory` or `statement`; `short` is the name for a map and says which kind it is ("snow squall watch"); times are ISO 8601 |

The answer carries an `ETag`; a request with `If-None-Match` gets 304 when nothing changed. `X-LCARdS-Fetched` carries the fetch time on both, so a page knows that an unchanged feed was received again. A feed that is off answers 404 with `X-LCARdS-Reason: disabled`, one the integration does not have with `unknown`. `lcards/weather/areas` lists the feeds, `lcards/weather/subscribe` holds a feed in use by its id, and `lcards_event {action: weather_areas, feed}` says it was fetched, or that a fetch failed. `lcards_event {action: weather_started}` says the integration started again: subscriptions made before it hold nothing any more.

An alert feed has a source tag like a layer's, with the time it was received:

```
ENVIRONMENT AND CLIMATE CHANGE CANADA · WEATHER ALERTS, CANADA · RECEIVED 26 DEC 12:10
```

It ends in `· UPDATE FAILED` when the last fetch failed (the areas shown are the ones from before) and in `· STALE` when the feed was last received more than two and a half checks ago.
