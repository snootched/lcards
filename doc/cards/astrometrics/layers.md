---
title: Sphere Layers
description: Pictures wrapped round a sphere over its map on the astrometrics card - live weather layers from the LCARdS catalogue, pictures of your own, a loop of frames - with opacity and visibility that follow an entity or a console key.
---

# Sphere Layers

**A sphere takes a list of `layers`: pictures wrapped round the body over its map, blended in list order with the first at the bottom.** Use them for anything that lies on a planet and comes and goes: clouds, a temperature field, a radar picture.

- A layer is an equirectangular picture like the sphere's `image` (longitude 0 in the middle), see-through where the body should show.
- Layers turn with the sphere, with `spin` or `body`, and hide with it.
- Switching a layer on and off or changing its opacity only fades it. Nothing is rebuilt, so buttons and sliders can drive layers freely.
- A layer is a picture of your own (`src`), or a live weather layer that LCARdS fetches for you (`layer`).

| Page section | What it covers |
|--------------|----------------|
| [layers](#layers) | A picture over the map, its opacity and how it blends |
| [Weather Layers](#weather-layers) | `layer`: clouds, rain, radar and forecasts from the LCARdS catalogue, kept up to date |
| [Source Tags](#source-tags) | The credit line each weather layer shows, and the credits panel |
| [Field Legend](#field-legend) | The colour scale and unit of a layer that covers the planet |
| [Showing and Hiding](#showing-and-hiding) | `opacity` and `visible` that follow an entity or a console key, and rules |
| [A Loop of Pictures](#a-loop-of-pictures) | `frames`: several pictures played in turn |

## layers

**Each entry of `layers` is one picture over the body, with an opacity and a way of blending.** The examples on this page use the built-in planet maps as stand-ins for weather pictures, because they are the pictures this site has; your own would be mostly see-through.

- The list order is the drawing order: the first layer is the lowest.
- `blend: screen` lightens what is under it, which suits clouds and haze. `blend: add` adds light, for glows.
- A sphere draws its map and up to eight layers in one pass. More than eight still work, at the cost of a second pass.

```yaml live
# Mars's map at half strength over the Earth, then Venus's
# radar map screened on top as a stand-in for clouds.
type: custom:lcards-astrometrics-card
height: 300
camera:
  views:
    v:
      target: [0, 0, 0]
      yaw: 20
      tilt: 15
      distance: 60
objects:
  - type: sphere
    id: world
    radius: 14
    spin: 6
    line_width: 0
    image: builtin:earth_blue_marble
    layers:
      - id: field
        src: builtin:mars_viking
        opacity: 0.5
      - id: clouds
        src: builtin:venus_magellan
        blend: screen
        opacity: 0.4
```

::: details More about layers
- **Your own pictures:** a path such as `/local/clouds.png`, or a Home Assistant media item (`media-source://...`). A PNG or WebP with transparency works best. Pictures wider than 2048 pixels are scaled down to that.
- **With `fill.effect`:** the effect paints the body and the layers are drawn over it.
- **Looks:** in the diagram look the mapped body is hidden, and its layers with it; the mixed look keeps them.
- **Memory:** every layer picture on the page counts against one budget of 256 MB of graphics memory (a 2048 by 1024 picture takes about 11 MB, whatever its file size). When the page is over it, pictures of hidden layers are let go first.
:::

| Key | Type | Default | Description |
|---|---|---|---|
| `layers` | list | - | The layers of a [sphere](./objects/surfaces#sphere), the first at the bottom |
| `layers[].id` | string | the `layer` it shows, else `layer#N` | The layer's name on its sphere. Rules target `<sphere id>.<layer id>` |
| `layers[].src` | string | - | The picture: `builtin:<name>`, `/local/...` or `media-source://...`. Give `src`, `frames` or [`layer`](#weather-layers) |
| `layers[].opacity` | number | `1` | Layer opacity, `0` to `1` |
| `layers[].visible` | boolean | `true` | `false` hides the layer |
| `layers[].blend` | string | `normal` | `normal` covers what is under it, `add` adds its light, `screen` lightens without burning out |
| `layers[].lit` | boolean | `false` | On a sphere with [`lighting: sun`](./objects/surfaces#day-night-and-atmosphere): the layer darkens on the night side with the body |
| `layers[].tags` | list | - | Tags for rules (`tag:<name>`) |

## Weather Layers

**With `layer` a sphere layer shows a live weather layer from the LCARdS catalogue: clouds, rain, radar or a forecast.** The LCARdS integration fetches the pictures once on your Home Assistant server and every display shows them from there, so a tablet never contacts a weather service itself.

- Every weather layer is off until an administrator enables it on the Weather page of LCARdS Config. A layer that is not enabled shows nothing and says so on its tag.
- A layer shows the picture for the [scene clock](./scale#the-scene-clock)'s date, so it follows the time slider: the past as far back as pictures were kept, and a forecast ahead. A new picture fades in when it arrives.
- A picture that is not on the server yet (a forecast a few days ahead) is fetched when a display asks for it. Until it arrives the last picture stays up, dimmed, and the tag reads LOADING.
- While a timeline is played, each layer gets its next picture ready before the date reaches it, so pictures follow one another without a pause, and the last few stay ready for stepping back. The first pass through a forecast still waits on the server for pictures it has never fetched.
- Where a layer has nothing for the scene date, its last picture is held: it stays up grey and dimmed, and its tag reads HELD after the time of that picture. A layer that never had a picture shows nothing and reads NO DATA.

The pictures in the examples on this page are drawn by this site as stand-ins: the docs have no Home Assistant to ask.

```yaml live
# Clouds over a temperature field, both for the scene date.
type: custom:lcards-astrometrics-card
height: 320
clock:
  date: now
  rate: live
camera:
  views:
    v:
      target: [0, 0, 0]
      yaw: 20
      tilt: 15
      distance: 60
objects:
  - type: sphere
    id: earth
    radius: 14
    spin: 5
    line_width: 0
    image: builtin:earth_blue_marble
    layers:
      # a field covers the planet: show one at a time
      - layer: air_temperature
      # an overlay is mostly see-through
      - layer: clouds
        blend: screen
```

| Layer | Shows | Covers | Time |
|---|---|---|---|
| `clouds` | Clouds, from satellite pictures | The globe | The newest picture, every 3 hours |
| `precipitation` (also `rain`) | Rain and snowfall rate | The globe | Half-hourly, some hours behind |
| `radar_north_america` | Rain radar | Canada and the United States | Every 6 minutes, the last 3 hours |
| `air_temperature` | Air temperature at 2 m, a forecast | The globe | Hourly, now to 10 days ahead |
| `pressure` | Sea level pressure, a forecast | The globe | Hourly, now to 10 days ahead |
| `wind` | Wind at 10 m as arrows, a forecast | The globe | Hourly, now to 10 days ahead |
| `air_quality` (also `pollution`) | Fine particles in the air, a forecast | North America | Hourly, now to 3 days ahead |
| `sea_temperature` | Sea surface temperature | The oceans | Daily, a day or two behind |
| `true_colour` (also `true_color`) | The Earth as a satellite saw it | The globe, in strips | Daily, a day or two behind |
| `radar_snow_north_america` | Snow radar | Canada and the United States | Every 6 minutes, the last 3 hours |
| `lightning_canada` | Lightning flash density | Canada and the northern United States | Every 10 minutes, the last 3 hours |
| `cloud_forecast` | Cloud cover, a forecast | The globe | Hourly then 3-hourly, now to 6 days ahead |
| `precipitation_forecast` | Chance of precipitation, a forecast | The globe | Hourly then 3-hourly, now to 6 days ahead |
| `wave_height` | Height of waves and swell, a forecast | The oceans | 3-hourly, now to 10 days ahead |
| `fires` | Heat spots: wildfires, farm burning, gas flares | The globe | A picture a day; today's fills in through the day |
| `sea_ice` | Share of the sea covered by ice | The polar oceans | Daily, a day or two behind |
| `snow` | Snow on the ground | The globe | The newest clear daytime view of the last 8 days |
| `water_vapour` (also `water_vapor`) | Moisture high in the air, which shows the jet streams | The globe, to about 70 degrees north and south | The newest picture, every 3 hours |
| `smoke` | Smoke and soot in the air, from a forecast model | The globe | The newest picture, every 6 hours |
| `dust` | Desert dust in the air, from a forecast model | The globe | The newest picture, every 6 hours |

::: details More about weather layers
- **Names:** an id may be written with hyphens (`radar-north-america`), and a layer may have other names (`rain`). They all mean the same layer.
- **Layers that run behind:** some sources publish hours after the fact (the rain layer is about eight hours behind). At the present their newest picture stands, and the tag shows its real time.
- **Which picture:** `time: clock` (the default) follows the scene clock. `time: latest` always shows the newest picture, whatever the clock says. A fixed time such as `2026-12-23T12:00Z` shows that picture.
- **Opacity:** left out, a weather layer uses its own opacity from the catalogue (clouds are half see-through, radar nearly solid).
- **Fields and overlays:** a field (air temperature) covers the whole planet, so show one at a time. An overlay (clouds, rain, radar) is mostly see-through and stacks freely.
- **Without the integration,** or with one older than this feature, a weather layer shows nothing and its tag reads NO SERVICE.
- **A newest-only layer** (clouds) has no past of its own: the past you can scroll back to is what your server has kept since the layer was enabled.
- **Memory:** a weather layer keeps the picture it shows and one spare, so stepping back and forth between two times does not load again.
:::

| Key | Type | Default | Description |
|---|---|---|---|
| `layers[].layer` | string | - | A weather layer from the catalogue, by its id. Give `layer`, `src` or `frames` |
| `layers[].time` | string | `clock` | `clock`: the picture for the scene clock's date. `latest`: always the newest. Or a fixed ISO 8601 time in UTC |
| `layers[].crossfade` | number | `800` | How long an old picture fades into a new one, ms. `0` cuts |
| `layers[].opacity` | number / follow form | the layer's own | As for any layer; see [Showing and Hiding](#showing-and-hiding) |

## Source Tags

**Each visible weather layer shows one line over the scene: the credit its provider asks for, the layer's name and the time of its data.** The tags are on by default as soon as a sphere shows a weather layer, because the providers require the credit wherever their pictures are shown.

- A tap on the tags opens a panel on the card with each provider's full credit, its page and its licence. Nothing opens outside the dashboard unless you tap a link in the panel.
- The time is in your own time zone. RECEIVED before it means the provider gives no time for its picture, so it is the time your server fetched it. A forecast adds its model run.
- The end of a line tells you when something is off: STALE (the data is older than it should be), UPDATE FAILED (your server could not fetch the layer the last time it tried: the picture is the last good one, from the time in the line), LOADING, HELD (no data for the time shown: the picture is the last there was), NO DATA, NOT ENABLED or NO SERVICE. An administrator reads why a fetch failed on the Weather page.
- An [alert feed](./objects/surfaces#areas) has a line too, above the layers. It ends in UPDATE FAILED when your server could not fetch the feed: the areas you see are from the time in the line.

```yaml live
# Tags in the top left; three weather layers, so three lines.
type: custom:lcards-astrometrics-card
height: 320
clock:
  date: now
  rate: live
source_tags:
  position: top-left
camera:
  views:
    v:
      target: [0, 0, 0]
      yaw: -100
      tilt: 30
      distance: 60
objects:
  - type: sphere
    id: earth
    radius: 14
    line_width: 0
    image: builtin:earth_blue_marble
    layers:
      - layer: precipitation
      - layer: radar_north_america
      - layer: clouds
        blend: screen
```

::: details More about source tags
- **Hiding them:** `source_tags: false` hides the tags but not the duty: show the providers' credit somewhere on the dashboard instead. The Weather page lists every credit. For a map that is "© OpenStreetMap contributors", linked to https://www.openstreetmap.org/copyright.
- **Many layers:** with more lines than `max`, the last line counts the rest (`+ 2 MORE`); the panel still lists every source.
- **One line:** `mode: sources` shows each source's credit once on one line, with a mark at its end. The panel a tap opens lists each layer with the time of its data and its state, then whose it is. The mark is an "i"; it becomes an exclamation mark when a layer has no data, is out of date or failed to update.
- **In the panel** each source lists its layers first, then its name, its full credit and its links.
- **On another card:** `state_key: layer` writes what each tag says to the card's `console`: `layer.<layer id>.state` (`ok`, `loading`, `held`, `nodata`, `stale`, `failing`, `noservice`, `off`) and `layer.<layer id>.status` (the tag's words, such as `23 DEC 14:30 · HELD`). A button beside the map can show `{console:layer.clouds.status}`. The keys belong to the display they were written on, and a layer that stops showing loses its keys. `layer.<layer id>.source` is the id of the source a layer that shows is using now. For every catalogue layer of the scene, shown or not, `layer.<layer id>.enabled` says whether the layer is switched on in LCARdS Config > Weather: a row of controls can follow it, so it is there only for a layer that has pictures.
- **Only what is late:** with `state_key: layer`, `layer.late.count` is the number of layers and alert feeds that are out of date, failed to update or have no picture for the time shown. The first six are listed as `layer.late.<n>.name`, `.state` (`stale`, `failing`, or `held` and `nodata` for a layer with no picture for the time) and `.status` (`30 DEC 03:00 · STALE`), from 1. A card can then stay empty until something is wrong.
- **Text sizes:** `font_size` for the tags and `credits.font_size` for the panel, for a card read from across a room.
- **A map's credit** ("© OpenStreetMap contributors") is always the first line, so it shows however short the list is.
- **Pictures of your own** (`src`, `frames`) show no tag.
:::

| Key | Type | Default | Description |
|---|---|---|---|
| `source_tags` | boolean / object | `true` | `false` hides the tags; an object places them |
| `source_tags.position` | string | `bottom-left` | `top-left`, `top-center`, `top-right`, `center-left`, `center`, `center-right`, `bottom-left`, `bottom-center`, `bottom-right` |
| `source_tags.mode` | string | `layers` | `layers`: a line for each layer. `sources`: one line with each source's credit once |
| `source_tags.max` | number | `4` | With `mode: layers`: how many lines show, `1` to `12` |
| `source_tags.font_size` | number | `12` | Text size of the tags, px, `8` to `48` |
| `source_tags.credits` | boolean / object | `true` | A tap opens the credits panel. `false`: plain text |
| `source_tags.credits.font_size` | number | `12` | Text size of the panel, px, `8` to `48` |
| `source_tags.state_key` | string | | Writes each tag's state and words to console keys under this name, `<name>.count` (how many layers show) and `<name>.<layer id>.enabled` (the layer is switched on on the Weather page) |

## Field Legend

**A weather layer that covers the planet with colour (a field, such as air temperature) shows its legend over the scene: its name, its unit and its provider's colour scale.** Without it the colours would mean nothing.

- It shows while the field layer is visible and goes when the layer is hidden. With several fields visible it is the topmost one's that has a picture for the time shown.
- The colour scale is the provider's own picture, fetched once by the integration with the layer. A field without one shows its name and unit only.
- Overlays (clouds, rain, radar) have no legend.

```yaml live
# The temperature field's legend, moved to the top right.
type: custom:lcards-astrometrics-card
height: 320
clock:
  date: now
  rate: live
legend:
  position: top-right
camera:
  views:
    v:
      target: [0, 0, 0]
      yaw: -100
      tilt: 30
      distance: 60
objects:
  - type: sphere
    id: earth
    radius: 14
    line_width: 0
    image: builtin:earth_blue_marble
    layers:
      - layer: air_temperature
```

| Key | Type | Default | Description |
|---|---|---|---|
| `legend` | boolean / object | `true` | `false` hides the legend; an object places and sizes it |
| `legend.position` | string | `bottom-right` | `top-left`, `top-center`, `top-right`, `center-left`, `center`, `center-right`, `bottom-left`, `bottom-center`, `bottom-right` |
| `legend.height` | number | - | How tall the provider's picture is drawn, px. Without it: its own size, at most 120 |

## Showing and Hiding

**A layer's `opacity` and `visible` can follow an entity or a console key, and they fade in place.** This is what makes a layer switchable from a button, or its strength adjustable from a slider.

- Write them as any [setting that follows an entity](./data#settings-from-entities): `map_range` for `opacity`, `when` for `visible`. A [console key](../../core/console-state) works in place of the entity.
- A hidden layer loads nothing until it is first shown, and gives its picture back after a minute hidden.
- A rule targets a layer as `<sphere id>.<layer id>` and sets `opacity` or `visible` under `apply.overlays`. A rule wins over a followed value.

```yaml live controls
# The toggle shows and hides the clouds; the slider sets how strong the field is.
type: custom:lcards-astrometrics-card
height: 300
camera:
  views:
    v:
      target: [0, 0, 0]
      yaw: 20
      tilt: 15
      distance: 60
objects:
  - type: sphere
    id: world
    radius: 14
    spin: 6
    line_width: 0
    image: builtin:earth_blue_marble
    layers:
      - id: field
        src: builtin:mars_viking
        opacity:
          map_range:
            entity: input_number.lcards_test_shields
            output: [0, 1]
      - id: clouds
        src: builtin:venus_magellan
        blend: screen
        opacity: 0.5
        visible:
          when:
            entity: input_boolean.lcards_test_visible
            state: "on"
```

::: details More about showing and hiding
- **The fade** takes 600 ms, or `smooth` on the `map_range`. Under reduced motion it lands at once.
- **Before the first value:** a layer whose `visible` follows something stays hidden until that value is known, so it never flashes on at load.
- **A console key with no value** is off, as everywhere: add `default: true` to the `when` to start shown.
:::

| Key | Type | Default | Description |
|---|---|---|---|
| `layers[].opacity` | number / follow form | `1` | A number, or `map_range` to follow an entity or a console key |
| `layers[].visible` | boolean / follow form | `true` | `true`, `false`, or `when` to follow an entity or a console key |

## A Loop of Pictures

**With `frames` a layer holds several pictures and plays them in turn, fading from one to the next.** Use it for a short animation of real pictures, such as the last few radar frames.

- The loop starts once every picture is loaded, so it never stutters while it plays. Until then the first picture stands.
- It plays only while the layer is visible, and holds still under reduced motion.
- A long loop is loaded at 1024 pixels wide when it would not fit the memory budget at 2048.

```yaml live
# Eight moons in turn, as a stand-in for eight frames of a weather loop.
type: custom:lcards-astrometrics-card
height: 300
camera:
  views:
    v:
      target: [0, 0, 0]
      yaw: 20
      tilt: 15
      distance: 60
objects:
  - type: sphere
    id: world
    radius: 14
    line_width: 0
    image: builtin:earth_blue_marble
    layers:
      - id: loop
        opacity: 0.7
        interval: 900
        crossfade: 600
        frames:
          - builtin:io_galileo
          - builtin:europa_galileo
          - builtin:ganymede_galileo
          - builtin:callisto_galileo
          - builtin:titan_cassini
          - builtin:triton_voyager
          - builtin:pluto_new_horizons
          - builtin:charon_new_horizons
```

| Key | Type | Default | Description |
|---|---|---|---|
| `layers[].frames` | list | - | The pictures of the loop, in order, each like `src`. `frames` wins over `src` |
| `layers[].interval` | number | `400` | How long each picture shows, ms (at least 50) |
| `layers[].crossfade` | number | `800` | How long one picture fades into the next, ms, at most `interval`. `0` cuts |
