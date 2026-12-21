---
title: Follow an Entity
description: Make a card setting follow an entity. A number, a colour or an on/off switch takes its value from an entity, from the editor's link button or in YAML.
---

# Follow an Entity

**Most number, colour and on/off settings of a card can take their value from an entity, so the card changes as your home does: a border that grows with a power reading, a background that warms with the temperature, a warning that shows only when it is needed.** You link the setting to the entity right where you edit it; there is nothing else to set up.

- In a card editor, click the link button (a chain-link icon to the right of a field). That is all most people need.
- In YAML, write the setting as `map_range` (numbers and colours), as `when` (on and off), or as a JavaScript template.
- A linked number or colour glides to its new value instead of jumping (on a chart it changes at once).
- It works on the button, elbow, slider, chart, data grid and select menu.

::: tip Try it
Open any button in the editor, go to the Config tab and click the link button beside Height. Pick an entity, and the button's height follows it.
:::

| Page section | What it covers |
|--------------|----------------|
| [In the Editor](#in-the-editor) | The link button and the panel it opens |
| [Numbers and Colours](#numbers-and-colours) | `map_range`: a value between two ends |
| [On and Off](#on-and-off) | `when`: a switch that is on while a condition holds |
| [Templates](#templates) | A JavaScript template, for anything else |
| [Gliding](#gliding) | `smooth`: how fast a value moves to its new one |
| [Follow or Rule](#follow-or-rule) | When to use a rule instead |
| [Where It Works](#where-it-works) | The cards and settings that can follow, and the ones that cannot |

## In the Editor

**A field that can follow an entity has a link button beside it: a chain-link icon to the right of the field.** Click it and the field turns into a small panel; click the unlink button (a crossed-out link) in the panel's header to go back to a plain value. What the panel writes is the YAML described in the sections below.

- A number or a colour shows the entity, the range the entity moves over, and the setting's value at each end of that range.
- For an entity that is on or off (a switch, a door, a media player), the panel asks for the value when off and the value when on in place of the range.
- A switch shows the entity and a comparison: is, is not, is above, is at least, is below, is at most, or is between (above one number and below another).
- Leave the entity empty to follow the card's own entity.
- A number or a switch has two choices at the top of its panel, Entity and Template. Template swaps the fields for a code box holding a [JavaScript template](#templates), and you can go back and forth without losing either one. Emptying the code box gives the field its plain value back.
- The link button appears on the fields of the card editors, on colour states, borders, paddings and zone bounds, on the segments and groups of a button's drawing (the Segments tab), in the Chart Studio, and on the parameters of animations and background effects.
- Unlinking puts back the value the field had before you linked it.

## Numbers and Colours

**Write a number or colour setting as `map_range` and it moves between two values as the entity moves between two numbers.** `input` is the range the entity's number moves over, and `output` is what the setting should be at each end.

- Two numbers in `output` are mapped in between: with `input: [0, 100]` and `output: [2, 10]`, an entity at 50 gives 6.
- Two colours in `output` are blended. A colour can follow as a whole, or as one state of a [state colour](colours/state-maps).
- Without `entity`, the card's own entity is followed.
- While the entity has no number and is not on or off (`unavailable`, say), the setting falls back to its default.
- To follow another entity than the card's own, add `entity: sensor.grid_power` inside `map_range`.

```yaml live controls
# Drag the slider: the icon turns from 0 to 360 degrees,
# the border grows from 2 to 10 px and the background
# goes from blue to red
type: custom:lcards-button
entity: input_number.lcards_test_value
preset: lozenge
show_icon: true
icon: mdi:navigation
text:
  name:
    content: HEADING
    show: true
icon_style:
  rotation:
    map_range:
      input: [0, 100]
      output: [0, 360]
style:
  card:
    color:
      background:
        map_range:
          input: [0, 100]
          output: [var(--lcars-blue), var(--lcars-red)]
  border:
    color: var(--lcars-orange)
    width:
      map_range:
        input: [0, 100]
        output: [2, 10]
```

::: details More about map_range
- **Past the ends:** the value stops at the ends of `output` when the entity leaves `input`. Set `clamp: false` to let a number carry on past them; a colour always stops at its two ends.
- **An attribute:** set `attribute` to follow an attribute of the entity (a light's `brightness`) in place of its state.
- **Colours and alerts:** a followed colour is a blend of the two colours as you wrote them, so theme variables in it still change with an alert mode.
- **Elsewhere:** [animations](animations/timing-and-easing), [background animations](effects/background-animations/binding-and-animation) and a [shape texture](/cards/button/textures)'s `config` take `map_range` in the same form.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `map_range.entity` | string | the card's `entity` | The entity to follow |
| `map_range.attribute` | string | - | Follow this attribute instead of the state. `brightness_pct` reads a light's brightness as `0` to `100` (`0` while it is off) |
| `map_range.input` | `[low, high]` | required | The range the entity's number moves over |
| `map_range.output` | `[low, high]` | required | The setting's value at each end of `input`: two numbers or two colours |
| `map_range.clamp` | boolean | `true` | Hold the value at the ends of `output` when the number leaves `input`; `false` lets it run on |
| `map_range.smooth` | number | `300` | How long the value glides to a new one, in ms; `0` changes it at once. See [Gliding](#gliding) |

### An Entity That Is On or Off

**An entity with no number, such as a switch, a door or a media player, counts as 1 while it is on and 0 while it is off.** Give `input: [0, 1]`, and `output` is the setting's value when off and when on.

- "On" is any active state: `on`, `open`, `playing`, `home`, `locked` and the like, the same list the [state colours](colours/state-maps) use. Every other state is off.
- A card's own `state_classification` changes what counts as on for it.
- `unavailable` and `unknown` are neither: the setting falls back to its default.
- A number or colour still glides between the two values.

```yaml live controls
# Toggle the switch: the border goes from 2 to 10 px
# and the background from blue to orange
type: custom:lcards-button
entity: input_boolean.lcards_test_toggle
preset: lozenge
text:
  name:
    content: BY SWITCH
    show: true
style:
  card:
    color:
      background:
        map_range:
          input: [0, 1]
          output: [var(--lcars-blue), var(--lcars-orange)]
  border:
    color: var(--lcars-red)
    width:
      map_range:
        input: [0, 1]
        output: [2, 10]
```

## On and Off

**Write an on/off setting as `when` and it is on while the entity meets a comparison, and off otherwise.** Use it to show part of a card only when it matters: an icon while a door is open, a warning text above a temperature.

- `state` and `not_state` compare the entity's state as text; `above`, `at_least`, `below` and `at_most` compare it as a number.
- Give two bounds for a range (`above: 20` with `below: 80`). Every comparison you give must hold.
- Write a state in quotes: `state: "on"`. A bare `on` or `off` is read as true or false by YAML; LCARdS takes those as on and off here, but other words (`yes`, `no`) need the quotes.
- A number comparison is off while the entity has no number (`unavailable`, say). `state` and `not_state` compare the text `unavailable` like any other state.
- Without `entity`, the card's own entity is followed.

```yaml live controls
# Drag the slider: the icon shows above 20, and the
# warning text shows above 70
type: custom:lcards-button
entity: input_number.lcards_test_value
preset: lozenge
icon: mdi:alert
show_icon:
  when:
    above: 20
text:
  name:
    content: LEVEL
    show: true
  warning:
    content: TOO HIGH
    position: top-right
    show:
      when:
        above: 70
```

::: details More about when
- **Which switches:** the ones that change what a card shows: `show_icon`, a text field's `show`, a slider's tick marks, scale labels, border caps and indicator borders, the decorations of a slider component, an elbow frame's sides, a chart's grid, legend, data labels, axis parts and zero line.
- **Which do not:** the ones that change how a card behaves (sounds, tweens, the slider's drag badge), with one exception: a slider's `control.locked` takes `when`, so a slider can be read-only while a condition holds. A slider on a sensor is always read-only, whatever the condition gives.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `when.entity` | string | the card's `entity` | The entity to follow |
| `when.attribute` | string | - | Compare this attribute instead of the state. `brightness_pct` reads a light's brightness as `0` to `100` |
| `when.state` | string | - | On while the state is this text |
| `when.not_state` | string | - | On while the state is not this text |
| `when.above` | number | - | On while the number is above this |
| `when.at_least` | number | - | On while the number is this or more |
| `when.below` | number | - | On while the number is below this |
| `when.at_most` | number | - | On while the number is this or less |

## Templates

**A number or on/off setting also takes a JavaScript template, for anything a range or a comparison cannot say.** Write the template as the whole value; it returns the number, or `true` or `false`.

- The template runs again when the card's entity changes. To read another entity, use `states['sensor.grid_power'].state`, and list that entity under `triggers_update` at the top level of the card so the template runs again when it changes.
- A result that is not a number (or not `true` or `false`) leaves the setting's default; so does a template that reads an entity that is not there.
- Only JavaScript templates (`[[[ ]]]`) are taken here. Jinja2 templates (`{{ }}`) and tokens such as `{entity.state}` are not: the setting keeps its default, and the config checker warns about one.

```yaml live controls
# Toggle the switch: the template gives the border 12 px
# while it is on and 2 px while it is off, and turns
# the icon a quarter
type: custom:lcards-button
entity: input_boolean.lcards_test_toggle
preset: lozenge
show_icon: true
icon: mdi:navigation
text:
  name:
    content: BY TEMPLATE
    show: true
icon_style:
  rotation: "[[[ return entity.state === 'on' ? 90 : 0 ]]]"
style:
  border:
    color: var(--lcars-orange)
    width: "[[[ return entity.state === 'on' ? 12 : 2 ]]]"
```

| Setting | The template returns |
|---------|----------------------|
| A number (a width, a size, a rotation) | A number |
| An on/off setting (`show_icon`, a text field's `show`) | `true` or `false` |
| A colour, a text | Every kind of template: see [Templates](templates/) |

## Gliding

**A number or colour that follows through `map_range` glides to its new value over 300 ms, so a card changes smoothly when its entity jumps.** Set `smooth` for another time, or `0` to change at once.

- A change that arrives during a glide carries on from where the value is.
- The first value after a card loads is set at once.
- Animations, background effects and text on the card carry on through a glide.

```yaml live controls
# Drag the slider and let go: the border takes
# a second and a half to reach its new width
type: custom:lcards-button
entity: input_number.lcards_test_value
preset: lozenge
text:
  name:
    content: SLOW GLIDE
    show: true
style:
  border:
    color: var(--lcars-orange)
    width:
      map_range:
        input: [0, 100]
        output: [0, 16]
        smooth: 1500
```

::: details More about gliding
- **What does not glide:** values from a template, on/off settings and chart settings change at once. A chart is drawn again for a followed setting at most four times a second.
- **Reduced motion:** with reduced motion on in your system, nothing glides.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `map_range.smooth` | number | `300` | How long the value glides to a new one, in ms; `0` changes it at once |

## Follow or Rule

**Following an entity is for one setting on one card; a [rule](rules/) is for anything bigger.** Both change a card from an entity, and a rule on the same setting wins while it matches.

| You want | Use |
|----------|-----|
| One setting on one card to change with an entity | Follow an entity |
| A setting that moves smoothly between two values | Follow an entity (`map_range`) |
| One condition to change several settings, or several cards | A rule |
| Conditions combined, or by time, sun, area or label | A rule |
| A change to a card you do not want to edit | A rule |

## Where It Works

**The button, elbow, slider, chart, data grid and select menu take followed settings, however deep the setting sits in the card's config: `height`, `style.border.width`, a text field's `font_size`, a chart's `style.stroke.width`.** A few settings and places do not.

| Where | Follows |
|-------|---------|
| Number and colour settings of those six cards | Yes: `map_range`, and a template on numbers |
| The on/off settings that change what a card shows | Yes: `when`, and a template |
| The parts of a button's drawing (a D-pad, brackets, a warp core or your own SVG): the fill and stroke colours of a segment or a group, the stroke width and opacity of a group, and those of a segment of your own SVG | Yes: `map_range` |
| Inside lists (a slider's `ranges`, a chart's `sources`) | No |
| Actions | No |
| Structure, timing and formatting (`grid_options`, `z_index`, a slider's `control` range, tween and tracer durations, decimals, dash patterns, column and row counts) | No |
| The astrometrics card | No: it has its own way to follow entities, see [Data](/cards/astrometrics/data) |
| The master systems display card | No |
