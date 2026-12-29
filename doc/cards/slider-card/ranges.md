---
description: "Slider card ranges: coloured value bands and live value markers with captions, on pill bars, gauges and ring gauges."
---

# Ranges and Markers

**`style.ranges` is a list of coloured bands and live markers drawn on the track.** Use a band to show a comfort zone or a danger zone, and a marker to show a second value, such as the room temperature next to the thermostat setting. An item with `min` and `max` is a band; an item with `value` is a marker.

```yaml live
type: custom:lcards-slider
entity: climate.living_room
preset: gauge-basic
control:
  min: 10
  max: 30
style:
  gauge:
    progress_bar:
      height: 8 # a thin fill, so the bands show
      align: end
  ranges:
    # three bands: cold, comfortable, hot
    - min: 10
      max: 17
      color: var(--lcards-blue)
      opacity: 0.5
    - min: 17
      max: 24
      color: theme:colors.status.success
      opacity: 0.5
    - min: 24
      max: 30
      color: theme:colors.status.error
      opacity: 0.5
    # a marker at the room temperature, with a caption
    - value: "{entity.attributes.current_temperature}"
      color: var(--lcars-orange)
      label:
        text: NOW
```

## Range band fields

**A band colours the stretch of the track between `min` and `max`.** On a gauge it is a coloured block behind the scale; on pills it recolours the pills inside it; on a [ring](./components#ring-gauge) it colours that part of the ring, and on a [shaped](./components#shaped-component) slider that part of the shape.

- Bands sit under the fill, so a full-height fill hides them. Use a thin fill (`style.gauge.progress_bar.height`) or a low `opacity` to keep them visible.
- `min` and `max` can follow other entities, so a band can show a range that changes, such as a target set elsewhere.

```yaml live
type: custom:lcards-slider
entity: sensor.temperature
preset: gauge-basic
style:
  track:
    display:
      min: -10
      max: 40
      unit: "°C"
  gauge:
    progress_bar:
      height: 8
      align: end
  ranges:
    - min: -10
      max: 0
      color: var(--lcards-blue)
    - min: 30
      max: 40
      color: theme:colors.status.error
      opacity: 0.6
```

::: details More about bands
- **Templates:** `min` and `max` take only the quick template kinds: tokens such as `{entity.state}`, `{entity.attributes.x}`, `{states.domain.object_id.state}`, `{datasource:name}`, `{config.x}`, `{variables.x}`, and `[[[JavaScript]]]`. Jinja2 is not supported there, because positions are worked out again on every state change.
- **Scale:** `min` and `max` are measured on the scale the track shows (`style.track.display`), not on the range the slider sets.
- **A console key:** `min: "{console:alert.from_h}"` reads a number from a key of the card's [console](../../core/console-state), and the band moves when the key changes. A band is not drawn while one of its ends has no value.
- **A colour from a console key:** `color: { map_range: { key: alert.severity, "above:2.5": ..., default: ... } }` gives the band a colour for each state or range of a key of the card's console, and the band changes colour when the key does: an alert's band in the colour of its severity. The same works on a marker's `color`.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `min` | number / string | required | Where the band starts: a number or a quick [template](/core/templates/) |
| `max` | number / string | required | Where the band ends, as `min` |
| `lane` | number | - | Gauge only: the row across the track the band lies in. See [Lanes](#lanes) |
| `color` | colour / object | - | Band colour; a [state map](/core/colours) works, and so does `{ map_range: { key, ... } }` to follow a [console](../../core/console-state) key |
| `opacity` | number | `0.3` on a gauge, `1` on a ring or shaped slider | Band opacity, 0 to 1. On pills it sets the pills' opacity inside the band; without it they keep their usual opacity |

### Lanes

**`lane` puts a band in a row of its own across a gauge's track, so bands that cover the same values can each be seen.** A timeline uses them: one row for what was recorded, one for what is forecast, one for an alert.

- The track has as many rows as the highest `lane` used. Lane 1 is the top row of a level track and the left one of an upright track.
- A band without `lane` fills the track as before, behind the rows.
- With `style.gauge.lanes.height` the lanes are thin rows of that height under the marks, so a track holds many of them and its marks stay clear.
- A band's `label.text` names its lane: it is written in the lane at the band's start, in capitals (on a level gauge). On a solid band (`opacity: 1`) the name is dark and is cut at the band's end.
- `hatch: true` fills a band with slanted lines in place of a solid colour, for what is expected and not measured.
- `border` draws an outline round a band, to mark one among others in the same lane.

```yaml live
# A timeline in hours from now: recorded data, the forecast, and a warning from 6 to 30 hours ahead
type: custom:lcards-slider
console: docs_timeline
preset: timeline
control:
  key: time.offset_h
  min: -24
  max: 72
  step: 1
  default: 0
  detent: 0
style:
  gauge:
    lanes:
      height: 10
  ranges:
    - min: -24
      max: 0
      lane: 1
      color: var(--lcards-blue)
      opacity: 0.7
      label:
        text: RECORDED
    - min: 0
      max: 48
      lane: 2
      color: var(--lcards-orange)
      opacity: 0.7
      hatch: true
      label:
        text: FORECAST
    - min: 6
      max: 30
      lane: 3
      color: theme:colors.status.error
      opacity: 0.7
      border:
        color: var(--lcars-text-light)
        width: 2
      label:
        text: WARNING
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `lane` | number | - | The band's row, `1` the first. Left out, the band fills the track |
| `hatch` | boolean | `false` | Fill the band with slanted lines in its colour (a level gauge) |
| `border.color` | color | `var(--lcars-text-light)` | An outline round the band, inside its edge and at full strength whatever the band's `opacity` (a level gauge) |
| `border.width` | number | `2` | The outline's width, px; `0` draws none |
| `label.text` | string | - | On a band with a `lane`: the lane's name, written at the band's start. `label.color`, `label.font_size` and `label.offset` apply as on a [value marker](#value-marker-fields) |
| `style.gauge.lanes.height` | number | - | The height of each lane, px. Left out, the lanes share the track's height |
| `style.gauge.lanes.gap` | number | `2` | The space between two lanes, px, when `height` is set |
| `style.gauge.lanes.offset` | number | under the marks | Where the first lane starts, px from the top of the track, when `height` is set |

## Value marker fields

**A marker points at one value on the track and moves when that value changes.** On a gauge it is a triangle at the value; on pills the pill at the value is filled and outlined; on a [ring](./components#value-markers) it sits on the band. A [shaped](./components#shaped-component) slider draws bands only, no markers.

- A marker's `color` colours it on every look: the marked pill, or the gauge or ring marker. `indicator.color` wins over it when both are set.
- Defaults for every marker on the card go in [`style.gauge.marker_indicator`](./styles#style-gauge); a marker's own `indicator` keys win.

```yaml live
type: custom:lcards-slider
entity: light.bedroom
preset: pills-left-border
style:
  ranges:
    # pills: the pill at 75 is filled with this colour and outlined
    - value: 75
      color: var(--lcars-orange)
      pill_style:
        stroke_color: var(--lcars-yellow)
        stroke_width: 3
```

```yaml live
type: custom:lcards-slider
entity: sensor.temperature
preset: gauge-basic
style:
  track:
    display:
      min: -10
      max: 40
      unit: "°C"
  ranges:
    # gauge: a round marker at 20 and a line marker at 30
    - value: 20
      color: var(--lcars-yellow)
      indicator:
        type: round
        size:
          width: 12
    - value: 30
      color: theme:colors.status.error
      indicator:
        type: line
        size:
          width: 3
          height: 24
```

::: details More about markers
- **Templates:** `value` takes the same quick template kinds as a band's `min`, so a marker can follow another entity's state or attribute.
- **On a ring:** markers size themselves by type (`round` uses `width` only), `rotation` is not used, and `offset` takes `y` only, which moves the marker outward.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `value` | number / string | required | Where the marker sits: a number or a quick [template](/core/templates/), as a band's `min` |
| `color` | colour / object | pills: `var(--lcars-text-light)`, gauge and ring: `marker_indicator.color`, else the theme | The marker's colour; a [state map](/core/colours) works |
| `indicator.type` | string | `triangle` (`line` on a ring) | `line`, `round` or `triangle` |
| `indicator.align` | string | `start` | Where across the track: `start`, `center` or `end`. On a ring: `start` for `line`, `end` for `triangle`, `center` for `round` |
| `indicator.color` | colour / object | the marker's `color` | Wins over `color` |
| `indicator.size.width` | number | `20` | Width, px |
| `indicator.size.height` | number | `20` | Height, px |
| `indicator.rotation` | number | `180` | Turn, degrees (not on a ring) |
| `indicator.offset.x` | number | `0` (`20` on `picard-gauge-vertical`) | Nudge right, px |
| `indicator.offset.y` | number | `10` on a flat gauge (`20` with the left-border gauge presets), else `0` | Nudge down, px (on a ring: outward) |
| `indicator.border.enabled` | boolean | `false` | Outline the marker |
| `indicator.border.color` | colour / object | theme | Outline colour |
| `indicator.border.width` | number | `1` | Outline width, px |
| `pill_style.stroke` | boolean | `true` | Pills: outline the marked pill |
| `pill_style.stroke_width` | number | `2` | Pills: outline width, px |
| `pill_style.stroke_color` | colour / object | the marker's `color` | Pills: outline colour |

## Label fields

**A label is a caption on a marker, such as NOW or TARGET, or the value itself.** It sits beside the marker on a gauge, beside the marked pill on pills, and outside the scale on a ring. Nothing shows unless `label.text` is set.

- On a flat track the caption sits above the marker, or below it when the card has no room above (a flat gauge's marker is at the top of the track). On an upright track it sits beside the marker.
- Captions don't move out of the way of tick labels, the value text or each other: use `offset` to place one exactly.

```yaml live
type: custom:lcards-slider
entity: sensor.temperature
preset: gauge-basic
style:
  track:
    display:
      min: -10
      max: 40
      unit: "°C"
  ranges:
    - value: 25
      color: var(--lcars-orange)
      label:
        text: TARGET 25
        color: var(--lcars-orange)
        font_size: 16
        offset:
          x: 50 # right of the marker
          "y": 16 # level with the marker
```

::: details More about labels
- **Templates:** `label.text` takes every [template](/core/templates/) kind, Jinja2 and data sources included, unlike a marker's `value`.
- **Offsets replace the default spot:** setting `offset.y` on a flat track (or `offset.x` on an upright one) replaces the default distance from the marker, so the number you give is measured from the marker itself.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `label.text` | string | - | The caption: any [template](/core/templates/), Jinja2 and data sources included |
| `label.color` | colour / object | theme | Caption colour; a [state map](/core/colours) works |
| `label.font_size` | number | `14` (`12` on a ring) | Size, px |
| `label.offset.x` | number | beside the marker | Nudge sideways, px |
| `label.offset.y` | number | above the marker (below when there is no room) | Nudge down, px |
