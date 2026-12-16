---
description: "Button card custom SVG: draw the button from your own SVG markup, a file or a built-in drawing such as the warp core; every element with an id is a tappable segment, and groups of parts follow one value each."
---

# Custom SVG

Your own drawing as a button: inline SVG markup, an SVG file or a built-in drawing, with parts you can tap and groups of parts that follow one value.

## svg

**`svg` draws the button from your own SVG, and elements with an `id` become segments with their own entity, colours and actions.** Use it for a floor plan of switches, a ship schematic or any control the presets and components don't cover.

- Configure a segment under `svg.segments.<id>` with the same [segment keys](./components#segment-keys) as a component. With a `default` entry, every element that has an `id` becomes a segment; without one, only the ids you list do.
- The SVG is drawn to fit the card, keeping its proportions (`xMidYMid meet`), from its own `viewBox` (or `0 0 100 100` when it has none).

```yaml live
type: custom:lcards-button
svg:
  content: |
    <svg viewBox="0 0 200 100">
      <rect id="btn-a" x="10" y="10" width="80" height="80" rx="8"/>
      <rect id="btn-b" x="110" y="10" width="80" height="80" rx="8"/>
    </svg>
  segments:
    default:
      style:
        fill:
          active: var(--lcars-orange)
          inactive: var(--lcars-gray)
          hover: var(--lcars-yellow)
    btn-a:
      entity: light.zone_a
      tap_action:
        action: toggle
    btn-b:
      entity: light.zone_b
      tap_action:
        action: toggle
grid_options:
  rows: 2
```

::: details More about svg
- **Tokens in the markup:** `{{entity.state}}` and `{{entity.attributes.<name>}}` are replaced with the card entity's values, `{{entity.state == 'on' ? 'a' : 'b'}}` picks one of two words, and `theme:<token path>` is replaced with the theme's value. `enable_tokens: false` turns this off.
- **Colours in the markup:** CSS variables in an SVG `fill` attribute are not read the same way in every browser. Colours set in a segment's `style` always work, because the card resolves them.
- **Scripts:** `<script>`, `<iframe>`, `<embed>` and `<object>` elements are removed unless `allow_scripts: true`. Event attributes (`onclick` ...) and `javascript:` or `data:` links are always removed.
- **Text:** `<text>` elements in the SVG let taps through to the segment beneath them.
- **Files:** `src` takes a built-in drawing (`builtin:warp_core`), a file under `/local/`, a media browser item (`media-source://...`), a URL or a `data:` URI.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `svg.content` | string | - | Inline SVG markup |
| `svg.src` | string | - | The drawing instead of `content`: `builtin:<name>`, a file under `/local/`, a `media-source://` item, a URL or a `data:` URI |
| `svg.viewBox` | string | the SVG's own, else `0 0 100 100` | The drawing's coordinate box |
| `svg.preserveAspectRatio` | string | `xMidYMid meet` | How the drawing fits the card |
| `svg.enable_tokens` | boolean | `true` | Replace `{{entity...}}` and `theme:` tokens in the markup |
| `svg.allow_scripts` | boolean | `false` | Keep `<script>` elements in the SVG |
| `svg.segments.default` | object | - | [Segment keys](./components#segment-keys) for every element with an `id` |
| `svg.segments.<id>` | object | - | [Segment keys](./components#segment-keys) for the element with that `id` |
| `svg.groups.<name>` | object | - | A group of parts that follows one value: see [Groups](#groups) |

## Groups

**`svg.groups` binds one value to several parts at once: a row of cells lights up as a level rises, or a set of parts follows a switch.** Name a group, list its parts in order and give it an entity.

- `type: level` lights the parts one by one, from the first in the list, as the value rises from the low to the high end of `input`. Lit parts take `color` (or each part's colour from the drawing); unlit ones are dimmed.
- `type: state` makes the parts follow the entity's state with your state colours, and a tap opens its more-info.
- `type: pulse` runs a glow along the parts in order, faster as the value rises.
- A part's own keys under `segments` win over its group, so one part can still look different.

```yaml live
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
  # five cells, lit left to right as the value rises
  groups:
    charge:
      type: level
      segments: [cell_1, cell_2, cell_3, cell_4, cell_5]
      color: var(--lcars-orange)
      entity: input_number.lcards_test_value
grid_options:
  rows: 2
```

::: details More about groups
- **Animations on a group:** an animation with `target: <group name>` runs over the group's parts in their order, so a stagger preset sweeps along them. See [Animations](/core/animations).
- **An attribute:** `attribute` follows an attribute of the entity (a light's `brightness`) in place of its state.
- **High to low:** an `input` written high to low (`[100, 0]`) lights the parts as the value falls.
- **The order:** the first part in `segments` lights first. For a pulse, the glow runs from the first part to the last.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `svg.groups.<name>.type` | string | from the drawing, else `state` | `level`, `state` or `pulse` |
| `svg.groups.<name>.segments` | list | from the drawing | The part ids in the group, in order; replaces the drawing's own list |
| `svg.groups.<name>.color` | colour | each part's drawing colour, else orange | A level group: the colour of its lit parts |
| `svg.groups.<name>.entity` | string | from the drawing | The entity whose value drives the group |
| `svg.groups.<name>.attribute` | string | - | An attribute of the entity to follow in place of its state |
| `svg.groups.<name>.input` | list | `[0, 100]` | The values for none lit and all lit (or the slowest and the fastest pulse) |
| `svg.groups.<name>.output` | list | `[2400, 600]` | A pulse: the length of one sweep at the low and the high end of `input`, ms |
| `svg.groups.<name>.enabled` | boolean | `true` | A pulse: `false` stops it |

## Groups in the Drawing

**A drawing can carry its own groups and colours, so it works with one line of YAML per group.** Add `data-lcards-*` attributes in any editor, Inkscape included; the button reads them, and `svg.groups` only needs the entity.

- Put `data-lcards-group` on a part with an `id` to make it a member, or on a `<g>` to make every child a member. A part can join several groups (`data-lcards-group="tank alarm"`).
- `data-lcards-type` and `data-lcards-dim` on any member or `<g>` describe the whole group. `data-lcards-order` gives a part its place, so the first to light need not be the first drawn.
- `data-lcards-fill` gives a part its default colour. Palette variables such as `var(--lcards-blue-light)` follow alert modes.

```yaml live
type: custom:lcards-button
svg:
  content: |
    <svg viewBox="0 0 300 80">
      <g data-lcards-group="charge" data-lcards-type="level" data-lcards-dim="var(--lcards-gray-darkest)">
        <rect id="cell_5" x="10" y="10" width="50" height="60" rx="8" data-lcards-order="5" data-lcards-fill="var(--lcards-green)"/>
        <rect id="cell_4" x="68" y="10" width="50" height="60" rx="8" data-lcards-order="4" data-lcards-fill="var(--lcards-green)"/>
        <rect id="cell_3" x="126" y="10" width="50" height="60" rx="8" data-lcards-order="3" data-lcards-fill="var(--lcards-green)"/>
        <rect id="cell_2" x="184" y="10" width="50" height="60" rx="8" data-lcards-order="2" data-lcards-fill="var(--lcards-green)"/>
        <rect id="cell_1" x="242" y="10" width="50" height="60" rx="8" data-lcards-order="1" data-lcards-fill="var(--lcards-green)"/>
      </g>
    </svg>
  # the drawing says which cells, in what order and in which colours: only the entity is left
  groups:
    charge:
      entity: input_number.lcards_test_shields
grid_options:
  rows: 2
```

| Attribute | On | Description |
|-----------|----|-------------|
| `data-lcards-group` | a part, or a `<g>` for its children | The groups it joins, separated by spaces |
| `data-lcards-type` | any member or `<g>` | `level`, `state` or `pulse` for the groups it names |
| `data-lcards-order` | a part | Its place in the group (1 first); otherwise the drawing's order |
| `data-lcards-dim` | any member or `<g>` | A level group's colour for unlit parts |
| `data-lcards-entity` | any member or `<g>` | A default entity for the group, for a drawing made for one home |
| `data-lcards-fill` | a part with an `id` | The part's default fill |

## Built-in Drawings

**`svg.src: builtin:warp_core` draws the Enterprise-D warp core, with its groups ready: bind four values and it lights, pulses and taps through.** It is our own drawing; its parts and groups are below.

- `matter` and `antimatter` light their eight constriction segments from the chamber out. `pulse` is the glow running along both stacks towards the chamber: it runs at its own pace, and faster as its entity's value rises. `hatch` makes the dilithium hatch follow an entity and open its more-info on a tap.
- The drawing is tall: give the card about 8 rows in a sections view.

```yaml live
type: custom:lcards-button
svg:
  src: builtin:warp_core
  groups:
    # light the stacks from the chamber out
    matter:
      entity: input_number.lcards_test_power
    antimatter:
      entity: input_number.lcards_test_shields
    # the glow runs faster as power rises
    pulse:
      entity: input_number.lcards_test_power
    # tap the hatch for more-info
    hatch:
      entity: input_number.lcards_test_power
grid_options:
  rows: 8
```

::: details More about the warp core
- **The parts:** top to bottom, `matter_injector`, `upper_mcs_cap`, `matter_constrictor_8` to `matter_constrictor_1`, `upper_collar`, `reaction_chamber` with `dilithium_housing`, `dilithium_hatch`, `chamber_windows_left` and `chamber_windows_right`, the conduits `power_transfer_left` and `power_transfer_right`, `lower_collar`, `antimatter_constrictor_1` to `antimatter_constrictor_8`, `lower_mcs_cap` and `antimatter_injector`. The constriction segments are numbered from the chamber out. Each is a segment under `svg.segments`.
- **The drawing:** our own drawing of the warp core of the U.S.S. Enterprise NCC-1701-D, after the design seen in Star Trek: The Next Generation. Star Trek is owned by CBS Studios Inc.; LCARdS draws it as part of a non-commercial fan production.
- **Colours:** LCARdS palette colours, so alert modes recolour the core. The tension posts, coil lines and bands are decoration, not segments.
- **Reduced motion:** the pulse does not run.
:::

| Group | Type | Parts |
|-------|------|-------|
| `matter` | `level` | `matter_constrictor_1` to `matter_constrictor_8`, from the chamber out |
| `antimatter` | `level` | `antimatter_constrictor_1` to `antimatter_constrictor_8`, from the chamber out |
| `pulse` | `pulse` | the glow over both stacks, running towards the chamber |
| `hatch` | `state` | `dilithium_hatch` |
