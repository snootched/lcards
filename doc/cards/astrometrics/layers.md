---
title: Sphere Layers
description: Pictures wrapped round a sphere over its map on the astrometrics card - clouds, a field of data, a loop of frames - with opacity and visibility that follow an entity or a console key.
---

# Sphere Layers

**A sphere takes a list of `layers`: pictures wrapped round the body over its map, blended in list order with the first at the bottom.** Use them for anything that lies on a planet and comes and goes: clouds, a temperature field, a radar picture.

- A layer is an equirectangular picture like the sphere's `image` (longitude 0 in the middle), see-through where the body should show.
- Layers turn with the sphere, with `spin` or `body`, and hide with it.
- Switching a layer on and off or changing its opacity only fades it. Nothing is rebuilt, so buttons and sliders can drive layers freely.

| Page section | What it covers |
|--------------|----------------|
| [layers](#layers) | A picture over the map, its opacity and how it blends |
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
| `layers[].id` | string | `layer#N` | The layer's name on its sphere. Rules target `<sphere id>.<layer id>` |
| `layers[].src` | string | - | The picture: `builtin:<name>`, `/local/...` or `media-source://...`. Give `src` or `frames` |
| `layers[].opacity` | number | `1` | Layer opacity, `0` to `1` |
| `layers[].visible` | boolean | `true` | `false` hides the layer |
| `layers[].blend` | string | `normal` | `normal` covers what is under it, `add` adds its light, `screen` lightens without burning out |
| `layers[].tags` | list | - | Tags for rules (`tag:<name>`) |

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
