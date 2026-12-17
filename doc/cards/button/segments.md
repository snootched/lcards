---
description: "Button card segments and groups: each part of a component or custom SVG takes its own entity, colours and actions, and a group gives several segments one entity, one set of colours and one animation, or lights them in order by value."
---

# Segments and Groups

A component or a custom SVG is made of segments: the shapes of the drawing you can colour and tap one by one. A group is a named list of segments that share one config.

- **Segments** come from the drawing: a [component](./components) names its own (`up`, `center`, `matter_injector`), and in a [custom SVG](./custom-svg) every element with an `id` is one.
- **Groups** are for shapes that mean one thing: all the lamps of a room, the cells of a battery, a stack of the warp core. A drawing can bring its own groups, and you can make more.
- In the card editor, both are on the Segments tab.

## Segment Keys

**A segment takes its own entity, colours and actions, so one drawing can show and control several devices.** Set them under `<component>.segments.<id>` for a component, or `svg.segments.<id>` for a custom SVG.

- A segment follows the card's `entity` unless it sets its own.
- A style colour can be a state map, with `hover` and `pressed` keys for the pointer.
- A `default` entry (`dpad.segments.default`) applies to every segment; a segment's own keys win over it.

```yaml live
type: custom:lcards-button
component: dpad
dpad:
  segments:
    center:
      entity: light.living_room
      tap_action:
        action: toggle
      hold_action:
        action: more-info
      style:
        fill:
          active: var(--lcars-yellow)
          inactive: var(--lcars-gray)
        stroke: var(--lcars-orange)
        stroke-width: 2
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `entity` | string | the card's `entity` | The entity this segment shows and acts on. Its state picks the segment's state colours (exact states, number keys such as `above:70`, classified states) and fills `{entity.state}` in its `text`; the card's `ranges_attribute` and `state_attribute` apply only to segments that follow the card's entity |
| `attribute` | string | - | An attribute of the segment's entity whose value its state colours follow, in place of the state |
| `tap_action` | object | - | What a tap on the segment does: see [Actions](/core/actions) |
| `hold_action` | object | - | What a hold does |
| `double_tap_action` | object | - | What a double tap does |
| `style.fill` | colour / state map | from the component | Fill colour |
| `style.stroke` | colour / state map | from the component | Outline colour |
| `style.stroke-width` | number / string / state map | from the component | Outline width in px (0 to 50), or a CSS length |
| `style.opacity` | number / state map | - | Opacity, 0 to 1 |
| `text` | string | - | Text written into the segment's element, for an SVG `<text>` element. May be a template |
| `animations` | list | - | Animations on this segment only: the same entries as the card's [animations](/core/animations) |
| `selector` | string | `#<segment id>` | CSS selector for the part of the drawing, to target several elements at once |

## Groups

**A group is a named list of segments that share one config: set an entity, state colours and actions once, and every segment in the group follows.** Use it when several shapes mean one thing, such as all the lamps of a room.

- A group takes the keys a segment takes (`entity`, `style`, the actions): see [Segment Keys](#segment-keys).
- With an `entity`, a tap on any segment of the group opens the entity's more-info, unless the group has its own `tap_action`.
- A segment's own keys under `segments` win over its group, so one segment can still look different.
- Groups go under `svg.groups` for a custom SVG, or the component's key for a component (`warp_core.groups`, `dpad.groups`). The examples here use a custom SVG.

```yaml live controls
type: custom:lcards-button
svg:
  content: |
    <svg viewBox="0 0 300 80">
      <circle id="lamp_1" cx="50" cy="40" r="30"/>
      <circle id="lamp_2" cx="150" cy="40" r="30"/>
      <circle id="lamp_3" cx="250" cy="40" r="30"/>
    </svg>
  groups:
    # three lamps, one entity and one set of colours
    lamps:
      segments: [lamp_1, lamp_2, lamp_3]
      entity: input_boolean.lcards_test_lights
      style:
        fill:
          active: var(--lcars-orange)
          inactive: var(--lcards-gray-darkest)
grid_options:
  rows: 2
```

::: details More about groups
- **In the editor:** the Segments tab has a Groups section with a row per group, set like a segment's row. Edit groups, under the rows, shows each group's segments: drag one to reorder its group, to another group or out of every group, and make or delete groups there.
- **Finding a segment:** move the mouse over a group, a segment or a name under Edit groups and the preview shows it and dims the rest. Opening a row, or a click under Edit groups, blinks it.
- **An attribute:** `attribute` follows an attribute of the entity (a light's `brightness`) in place of its state.
- **No entity:** a group without an `entity` follows the card's entity, as a segment does.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `groups.<name>.segments` | list | from the drawing | The ids of the segments in the group, in order; replaces the [drawing's own list](./custom-svg#groups-in-the-drawing) |
| `groups.<name>.entity` | string | from the drawing, else the card's | The entity every segment of the group follows |
| `groups.<name>.attribute` | string | - | An attribute of the entity to follow in place of its state |
| `groups.<name>.style` | object | the drawing's colours | The segments' look, as a segment's `style`: `fill`, `stroke`, `stroke-width`, `opacity`, each a value or a state map |
| `groups.<name>.tap_action` | action | more-info with an entity (none on a `level` group) | Tap action for every segment |
| `groups.<name>.hold_action` | action | - | Hold action for every segment |
| `groups.<name>.double_tap_action` | action | - | Double-tap action for every segment |
| `groups.<name>.type` | string | from the drawing, else `state` | `state`: every segment follows the entity's state. `level`: see [Lighting Segments in Order](#lighting-segments-in-order) |

## Lighting Segments in Order

**`type: level` lights a group's segments one by one as a value rises: a row of cells for a battery, a stack for a tank.** The first segment in the list lights first, and all are lit at the top of `input`.

- The colours are the usual state colours. A segment the value has reached counts as `active`, and one it has not reached as `inactive`.
- Number keys still apply to the lit segments, so `above:80` can turn the lit part of the row red.
- A level group needs an `entity`; its value (or `attribute`) must be a number.

```yaml live controls
type: custom:lcards-button
svg:
  content: |
    <svg viewBox="0 0 300 80">
      <rect id="cell_1" x="10" y="10" width="50" height="60" rx="8"/>
      <rect id="cell_2" x="68" y="10" width="50" height="60" rx="8"/>
      <rect id="cell_3" x="126" y="10" width="50" height="60" rx="8"/>
      <rect id="cell_4" x="184" y="10" width="50" height="60" rx="8"/>
      <rect id="cell_5" x="242" y="10" width="50" height="60" rx="8"/>
    </svg>
  groups:
    charge:
      # five cells, lit left to right as the value goes from 0 to 100
      type: level
      segments: [cell_1, cell_2, cell_3, cell_4, cell_5]
      entity: input_number.lcards_test_value
      input: [0, 100]
      style:
        fill:
          # lit segments, unlit segments, and lit segments above 80
          active: var(--lcars-orange)
          inactive: var(--lcards-gray-darkest)
          "above:80": var(--lcars-red)
grid_options:
  rows: 2
```

::: details More about lighting in order
- **When a segment lights:** the range is split evenly. With five segments over `[0, 100]`, the first lights above 0, the second above 20, and the last above 80.
- **High to low:** an `input` written high to low (`[100, 0]`) lights the segments as the value falls.
- **Colours from the drawing:** with no `style.fill`, each lit segment takes its colour from the drawing and the others are dimmed. See [Groups in the Drawing](./custom-svg#groups-in-the-drawing).
- **In the editor:** the group's row has the switch "Light the segments in order by value", with the range under it.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `groups.<name>.type` | string | from the drawing, else `state` | `level` lights the segments in order |
| `groups.<name>.input` | list | `[0, 100]` | The values for none lit and all lit |
| `groups.<name>.style.fill` | colour or state map | the drawing's colours | `active` for lit segments, `inactive` for unlit ones, plus any number keys |

## Animating a Group

**An animation whose `target` is a group's name runs over that group's segments in their order, so a stagger preset sweeps along them.** Nothing else is needed on the group: one with only `segments` is already a target.

- The animation is an ordinary entry under `animations`, with any trigger and preset. See [Animations](/core/animations).
- An animation without a `target` still runs on the whole card.

```yaml live controls
type: custom:lcards-button
svg:
  content: |
    <svg viewBox="0 0 300 80">
      <rect id="cell_1" x="10" y="10" width="50" height="60" rx="8"/>
      <rect id="cell_2" x="68" y="10" width="50" height="60" rx="8"/>
      <rect id="cell_3" x="126" y="10" width="50" height="60" rx="8"/>
      <rect id="cell_4" x="184" y="10" width="50" height="60" rx="8"/>
      <rect id="cell_5" x="242" y="10" width="50" height="60" rx="8"/>
    </svg>
  segments:
    default:
      style:
        fill: var(--lcards-gray-dark)
  groups:
    row:
      segments: [cell_1, cell_2, cell_3, cell_4, cell_5]
animations:
  # a flash runs along the row, faster as the value rises
  - trigger: on_load
    target: row
    preset: stagger-flash
    params:
      property: fill
      lead_color: var(--lcars-orange)
      trail_color: var(--lcards-gray-dark)
      loop: true
      duration:
        map_range:
          entity: input_number.lcards_test_value
          input: [0, 100]
          output: [2400, 600]
          clamp: true
grid_options:
  rows: 2
```

::: details More about animating a group
- **In the editor:** a group's row has an Animations section whose animations are already aimed at the group. On the Effects tab, the Target list offers each group by name.
- **Reduced motion:** a group animation follows reduced motion like any other animation.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `animations[].target` | string | the whole card | A group's name: the animation runs over its segments in order |
