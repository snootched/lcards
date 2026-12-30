---
title: Console State
description: A console is a named set of values that controls write and cards follow, with no helper entities. Buttons and sliders set its keys; any setting that can follow an entity can follow a key.
---

# Console State

**A console is a named set of values that the controls on a dashboard write and its displays follow, without creating a helper entity for each one.** A button switches a layer on, a slider moves a timeline, and every card that names the same console follows along.

- A card joins a console by naming it: `console: weather`. Cards that name the same console share its keys.
- A key holds a number, on or off, or a short text. Keys are named by you, with dots by convention: `layer.clouds.on`, `time.offset`.
- Values are kept per device unless an administrator says otherwise, so the tablet in the hall and the one in the kitchen each keep their own view.
- The LCARdS integration saves the values, so a reload brings them back. Without the integration a console still works until the page is reloaded.
- The details of a [tapped alert area](../cards/astrometrics/objects/surfaces#areas) are an exception: they stay on the display that was tapped, and are not saved.

::: tip The examples on this page
The docs site has no Home Assistant behind it, so the consoles here live in the page: tap and drag freely, and a reload starts them over.
:::

| Page section | What it covers |
|--------------|----------------|
| [Writing a Key](#writing-a-key) | The `set-state` action: set, toggle or step |
| [Following a Key](#following-a-key) | `key` in `map_range` and `when` |
| [A Key in Text](#a-key-in-text) | The `{console:key}` token |
| [A Slider on a Key](#a-slider-on-a-key) | `control.key`, with a default and a return timer |
| [An Entity From a Key](#an-entity-from-a-key) | `entity_key`: a card shows the entity a key names |
| [From an Automation](#from-an-automation) | The `lcards.set_console_state` action |
| [Who Shares a Console](#who-shares-a-console) | Per device, per user or shared by everyone |

## Writing a Key

**The `set-state` action writes one key of the card's console: it sets a value, toggles on and off, or steps a number.** Use it as a `tap_action`, `hold_action` or `double_tap_action` on any card that takes actions.

- Give exactly one of `value`, `toggle` and `step`.
- A toggle or a step on a key that has no value yet starts from the action's `default`.
- `value: null` removes the key, which returns every card that follows it to its own default.
- `values` sets several keys in one press, in place of `key` and `value`: a map of keys to what each is set to.
- The action writes to the card's `console`. Add `console` to the action to write to another one.
- In the card editor, an action has the choice **Console key** beside Home Assistant's own actions: type the key and choose what a press does.

```yaml live
# Tap: steps the level up by 20, and the border grows with it.
# Hold: removes the key, so the border returns to its default.
type: custom:lcards-button
console: demo_write
preset: lozenge
text:
  name:
    content: TAP TO STEP
    show: true
style:
  border:
    color: var(--lcars-orange)
    width:
      map_range:
        key: level
        input: [0, 100]
        output: [0, 16]
        default: 4
tap_action:
  action: set-state
  key: level
  step: 20
  min: 0
  max: 100
  default: 20
hold_action:
  action: set-state
  key: level
  value: null
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `action` | string | required | `set-state` |
| `key` | string | required unless `values` is given | The key to write: lowercase letters, digits, `.`, `-` and `_`, at most 64 |
| `value` | number / boolean / string / null | - | Sets the key to this. `null` removes it |
| `values` | map | - | Several keys set at once, in place of `key` and `value`: `values: { place: cottage, place.name: COTTAGE }`. `null` removes a key |
| `toggle` | boolean | - | `true` switches an on/off key to the other value |
| `step` | number | - | Adds this to a number key; a negative number steps down |
| `min` | number | - | With `step` or `play`: the lowest value the key may reach |
| `max` | number | - | With `step` or `play`: the highest value the key may reach |
| `play` | boolean / string | - | Plays a number key: `true` starts, `false` stops, `toggle` switches. See [Playing a Key](#playing-a-key) |
| `interval` | number | `250` | With `play`: how long each step lasts, ms (at least 50) |
| `default` | number / boolean / string | off for a toggle, `0` for a step | With `toggle` or `step`: where to start from while the key has no value |
| `console` | string | the card's `console` | Another console to write to |

## Following a Key

**Any setting that can [follow an entity](follow-an-entity) can follow a console key: write `key` where you would write `entity`.** Everything else is the same: `input` and `output`, a value per state, `default`, `smooth`.

- A number is used as it is, or mapped from `input` onto `output`.
- On and off read as the states `on` and `off`, so the state words `active` and `inactive` work.
- A text reads as a state: `sea_temperature: 1` gives 1 while the key holds that text.
- In `when`, a key with no value and no `default` is off. It never falls back to the setting's own default.
- `when` takes a list of conditions too, each on its own key or entity: on while every one holds. See [On and Off](follow-an-entity#on-and-off).
- Add `console` beside `key` to follow a key of another console.
- A layout can follow a key too: an area of a [layout view or layout card](../cards/layout-view/#areas-that-open-and-close) opens and closes by one, which makes a drawer.
- In the card editor and the Astrometrics Studio, the link button beside a setting opens the follow panel: choose **Console key** at its top and type the key.

```yaml live
# Tap to toggle the key. The icon shows only while it is on (when),
# and the background takes a colour per state (map_range).
type: custom:lcards-button
console: demo_follow
preset: lozenge
icon: mdi:weather-cloudy
show_icon:
  when:
    key: layer.clouds.on
    state: true
text:
  name:
    content: CLOUDS
    show: true
style:
  card:
    color:
      background:
        map_range:
          key: layer.clouds.on
          active: var(--lcars-orange)
          inactive: var(--lcars-gray)
          default: var(--lcars-gray)
tap_action:
  action: set-state
  key: layer.clouds.on
  toggle: true
```

::: details More about following a key
- **Defaults:** while a key has no value, a console that an administrator declared gives its declared default. Otherwise the binding's own `default` is used, and without one the setting keeps its own default.
- **Gliding:** a number or colour that follows a key glides to its new value as it does for an entity (`smooth`).
- **Rules:** a rule on the same setting still wins over a followed value.
- **Astrometrics:** settings of points and objects follow a key in the same form, and the ones that ease in place for an entity (opacity, radius, size, spin) ease for a key too.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `map_range.key` | string | - | The console key to follow, in place of `entity` |
| `map_range.console` | string | the card's `console` | The console the key belongs to |
| `when.key` | string | - | The console key to compare, in place of `entity` |
| `when.console` | string | the card's `console` | The console the key belongs to |
| `when.default` | boolean | off for a key; the setting's own default for an entity | On or off while nothing can be compared |
| [The other keys](follow-an-entity#numbers-and-colours) | | | `input`, `output`, `clamp`, `smooth`, `default`, a value per state, and the comparisons of `when` |

## A Key in Text

**`{console:key}` in a text shows the value of a key of the card's console, and the text changes when the key does.** Use it for a title that names what is selected, or a readout of a value that a slider on the console sets.

- It is a [token](templates/#token-templates), so it works wherever tokens do: the text of a button, elbow, slider, select menu and data grid.
- A number or a text shows as it is. On and off show as `on` and `off`. A key with no value shows nothing.
- The key is read from the card's `console`, so the card needs one.
- `{console:key:hours_from_now}` reads a key that holds hours from now, as a [timeline](#a-slider-on-a-key) writes them, and shows the moment it stands for: `NOW` at 0 (or with no value), else the weekday, the day and the hour, such as `SUN 27 14:00`.

```yaml live
# Tap to step the level. The label reads the same key.
type: custom:lcards-button
console: demo_text
preset: lozenge
text:
  name:
    content: LEVEL {console:level}
    show: true
tap_action:
  action: set-state
  key: level
  step: 10
  min: 0
  max: 100
  default: 0
hold_action:
  action: set-state
  key: level
  value: null
```

| Token | Shows |
|-------|-------|
| `{console:key}` | The value of `key` in the card's `console`; empty while the key has no value |
| `{console:key:hours_from_now}` | The moment that many hours from now: `NOW`, or the weekday, day and hour |

## A Slider on a Key

**A slider with `control.key` reads and writes a console key in place of an entity.** Use it for a value that only the dashboard cares about: a timeline, a zoom, a layer's opacity.

- The card needs `console` and no `entity`. Both together is a config error.
- No entity supplies the range, so give `min`, `max` and `step`.
- The key follows the handle while it is dragged, so the cards that follow it move with your finger.
- `reset_after` returns the key to `default` once it has not changed for that many seconds, so a display left in the past goes back to now. It counts from any change (this slider, a button, another display), and a key that is being [played](#playing-a-key) is left alone until the play ends.
- In the slider editor these are in the Console key section of the Slider Track tab; the card's `console` is under Card Identification, as on every card.

```yaml live
# Drag it and let go: five seconds later it returns to 0.
type: custom:lcards-slider
console: demo_slider
preset: shaped-horizontal
component: shaped
text:
  name:
    content: OFFSET
control:
  key: time.offset
  min: -24
  max: 24
  step: 1
  default: 0
  reset_after: 5
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `console` | string | required with `control.key` | The console the key belongs to (a card-level key) |
| `control.key` | string | - | The console key to read and write |
| `control.min` | number / object | `0` | Lowest value. With `map_range`, it follows a key or an entity: see the span control below |
| `control.max` | number / object | `100` | Highest value. Follows like `control.min` |
| `control.step` | number | `1` | Step between values |
| `control.default` | number / string | `control.min` | The value shown while the key has no value, and where `reset_after` returns to. With [`control.options`](../cards/slider-card/control#a-list-of-values), one of their values |
| `control.reset_after` | number | - | Seconds without a change before the key returns to `control.default`; never while the key plays. Needs `control.default` |
| `control.detent` | number / object | - | A value the slider settles on: a release within two steps of it lands on it. A number, or the two keys below |
| `control.detent.value` | number | required | The value it settles on |
| `control.detent.steps` | number | `2` | How many steps either side still land on it |

**A timeline.** The `timeline` preset draws the slider as a ruler in hours from now, with its marks on the clock: one at each midnight with its date, smaller ones at whole hours of the day in between, and NOW at zero. With `control.detent: 0` a release near NOW lands on NOW. An astrometrics card whose [`clock.offset`](../cards/astrometrics/scale#the-scene-clock) follows the same key then moves in time with the slider.

```yaml live
# Three days back, a week ahead. Let go near NOW and it snaps to it;
# left alone for a minute it goes back by itself.
type: custom:lcards-slider
console: demo_timeline
preset: timeline
control:
  key: time.offset_h
  min: -72
  max: 168
  step: 1
  default: 0
  detent: 0
  reset_after: 60
```

**A span control.** `control.min` and `control.max` can [follow](follow-an-entity) a console key, so buttons that write the key change how much time the timeline covers. Give each span its low and high end as a value per state.

- The handle keeps its time when the new span still holds it. Otherwise the key returns to `control.default` (now), or to the nearest end without one.
- The ends glide to their new values. A [chart's time window](../cards/chart/series#time-window) can follow the same key, so a chart under the timeline keeps the timeline's span.
- `drag_badge.always` keeps a callout on the handle that names the time it is on. See [Drag value badge](../cards/slider-card/control#drag-value-badge).

```yaml live
# A day or three days: the buttons write time.span, and the ruler follows.
type: custom:lcards-layout-card
layout:
  height: 150px
  grid-gap: 6px
  grid-template-columns: 1fr 1fr 4fr
  grid-template-rows: 48px 96px
cards:
  - type: custom:lcards-button
    console: demo_span
    preset: lozenge
    min_height: 0
    text:
      name:
        content: 24 H
        show: true
    tap_action:
      action: set-state
      key: time.span
      value: 24h
  - type: custom:lcards-button
    console: demo_span
    preset: lozenge
    min_height: 0
    text:
      name:
        content: 3 D
        show: true
    tap_action:
      action: set-state
      key: time.span
      value: 3d
  - type: custom:lcards-slider
    console: demo_span
    preset: timeline
    control:
      key: time.offset_h
      min:
        map_range:
          key: time.span
          24h: -6
          3d: -24
          default: -24
      max:
        map_range:
          key: time.span
          24h: 18
          3d: 48
          default: 48
      step: 1
      default: 0
      detent: 0
    drag_badge:
      enabled: true
      always: true
    view_layout:
      grid-column: 1 / 4
```

## An Entity From a Key

**With `entity_key`, a card's entity is whatever entity id a console key holds, so one card can show the thing you last tapped.** A button writes an entity id to the key with `set-state`, and every card that names that key in `entity_key` follows the new entity: its state, its colours, its text and its actions.

- `entity` stays as it is and is the card's entity while the key has no value. Leave it out for a card that shows nothing until something is chosen.
- The key belongs to the card's `console`, so the card needs one.
- While the key has no value the card shows `entity`. A value that is not an entity id (the word `none`, say) means no entity: the card shows none, which is how a list of places can include one with nothing to show. An id that does not exist shows as unavailable, like a mistyped `entity`.
- It works on the button, elbow, slider, select menu and keypad. A select menu or keypad needs an entity of the kind it takes.
- In the card editor the field is under the entity: **Entity from a console key**.

```yaml live
# Tap a room: the gauge follows that room's sensor.
type: custom:lcards-layout-card
layout:
  height: 190px
  grid-gap: 6px
  grid-template-columns: 1fr 1fr
  grid-template-rows: 48px 130px
cards:
  - type: custom:lcards-button
    console: demo_entity
    preset: lozenge
    min_height: 0
    text:
      name:
        content: TEMPERATURE
        show: true
    tap_action:
      action: set-state
      key: room.sensor
      value: sensor.demo_temperature
  - type: custom:lcards-button
    console: demo_entity
    preset: lozenge
    min_height: 0
    text:
      name:
        content: HUMIDITY
        show: true
    tap_action:
      action: set-state
      key: room.sensor
      value: sensor.demo_humidity
  - type: custom:lcards-slider
    console: demo_entity
    entity: sensor.demo_temperature
    entity_key: room.sensor
    preset: gauge-basic
    view_layout:
      grid-column: 1 / 3
```

::: details More about an entity from a key
- **Templates:** `{entity.state}`, `[[[ entity.state ]]]` and `config.entity` in Jinja2 all read the followed entity.
- **When the page opens:** the card waits a moment for the console's saved value, so it does not show `entity` first and then switch.
- **Visibility:** a Home Assistant visibility condition on "current entity" tests `entity`, not the followed one. Home Assistant cannot read a console key.
- **A slider** takes `entity_key` or `control.key`, not both: one follows an entity, the other is the value itself.
- **Other entities of a card** (a chart's sources, a button segment's own entity) do not take a key.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `entity_key` | string | - | A console key that holds the entity id the card shows and controls |
| `entity` | string | - | The card's entity while the key has no value |
| `console` | string | required with `entity_key` | The console the key belongs to (a card-level key) |

## Playing a Key

**`set-state` with `play` steps a number key on a timer, so one button runs a timeline by itself.** Because it moves the key, everything that follows the key moves with it: the slider's handle, the globe's date, its weather layers.

- Each step adds `step` to the key, every `interval` milliseconds, until the key reaches `max` (or `min` when the step is negative). There it stops.
- Anything else that writes the key stops it too, so a touch on the slider takes over at once.
- While it plays, the key `<key>.playing` is `true`. Let the button's colour follow it to show that it is running.
- Started at the end of the range, it starts over from the other end.
- Two keys beside the played one change how it runs, and can be written while it runs: `<key>.loop` set to `true` starts it over at the end in place of stopping there, and `<key>.rate` sets its speed in the key's units a second (a toggle button and a slider make a LOOP and a speed control).

```yaml live
# PLAY runs the timeline forward an hour every quarter second;
# tap it again, or touch the slider, to stop.
type: custom:lcards-button
console: demo_timeline
preset: lozenge
text:
  name:
    content: PLAY
    show: true
style:
  card:
    color:
      background:
        map_range:
          key: time.offset_h.playing
          active: var(--lcars-orange)
          inactive: var(--lcars-gray)
          default: var(--lcars-gray)
tap_action:
  action: set-state
  key: time.offset_h
  play: toggle
  step: 1
  interval: 250
  min: -72
  max: 168
  default: 0
```

::: details More about playing
- **One page:** the timer runs in the page that started it. Another display on the same console sees the key move only if the console is shared, or kept per user and it is the same user.
- **Saving:** the played key is saved like any other write, unless its console declares it unsaved. The `.playing` flag is never saved, so a reload always starts stopped.
- **Key names:** the flag needs room for `.playing`, so a played key is at most 56 characters long.
- **Rate against interval:** while `<key>.rate` has a value, the time between steps is the step over the rate (a step of 1 at a rate of 4 is a step every quarter second), never less than 50 ms, and `interval` is not used.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `play` | boolean / string | required | `true` starts, `false` stops, `toggle` switches |
| `step` | number | `1` | How far each step goes; negative plays backward |
| `interval` | number | `250` | How long each step lasts, ms |
| `min` | number | - | Where a backward play stops, and where a forward one starts over from |
| `max` | number | - | Where a forward play stops |
| `default` | number | `min`, else `0` | Where to start from while the key has no value |

## From an Automation

**The `lcards.set_console_state` action writes a console's keys from an automation or a script.** For example, switch a wall display to the radar layer when rain starts.

- A console kept per device needs a device target, and one kept per user a user target. With no target the action fails, so a typo never reaches every display.
- A shared console takes no target.

This example is plain YAML for an automation's actions, which cannot run on this site. The fields are on the [Home Assistant Actions](../configuration/ha-actions#console-actions) page.

```yaml
action: lcards.set_console_state
data:
  console: weather
  key: layer.clouds.on
  value: false
  target_device_names:
    - Hallway
```

## Who Shares a Console

**A console keeps its values in one of three places: per device, per user, or shared by everyone.** A console that nobody set up is kept per device, which suits a wall display: what one tablet shows does not change another.

- Per device means per browser. The same person on a phone and on a tablet has two sets of values.
- An administrator can declare a console per user (the values follow the person to every device) or shared (every display shows the same, and any signed-in user may change it). Declaring is done with the integration's `lcards/console/declare` command, described under [Console State](../development/backend-api#console-state) in the developer docs.
- A declaration can also give each key a default, and mark a key as not saved: it is shared between the cards on a page and starts over on a reload. A time offset is a good example, so a display never stays in the past.
- A console holds at most 200 keys, and Home Assistant keeps the declarations of at most 16 consoles.
- **LCARdS Config > Storage** lists the consoles under **Consoles** and deletes one you no longer use: its declaration and every value kept for it. A dashboard that still names the console goes on working, per device and from the defaults in its cards.

| Scope | Values belong to | Who may write |
|-------|------------------|---------------|
| `device` | One browser | Anyone signed in on that browser |
| `user` | One Home Assistant user, on every device | That user |
| `shared` | Everyone | Any signed-in user, once an administrator has declared the console shared |
