---
description: "Button card custom SVG: draw the button from your own SVG markup or a file; every element with an id is a tappable segment, and groups give several segments one entity, one set of colours and one animation."
---

# Custom SVG

Your own drawing as a button: inline SVG markup or an SVG file. Each element with an `id` is a segment you can colour and tap, and groups give several segments one entity, one set of colours and one animation: see [Segments and Groups](./segments). For a ready-made drawing, such as the warp core, see [Components](./components).

## svg

**`svg` draws the button from your own SVG, and elements with an `id` become segments with their own entity, colours and actions.** Use it for a floor plan of switches, a ship schematic or any control the presets and components don't cover.

- Configure a segment under `svg.segments.<id>` with the same [segment keys](./segments#segment-keys) as a component. With a `default` entry, every element that has an `id` becomes a segment; without one, only the ids you list do.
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
- **Files:** `src` takes a file under `/local/`, a media browser item (`media-source://...`), a URL or a `data:` URI.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `svg.content` | string | - | Inline SVG markup |
| `svg.src` | string | - | The drawing instead of `content`: a file under `/local/`, a `media-source://` item, a URL or a `data:` URI |
| `svg.viewBox` | string | the SVG's own, else `0 0 100 100` | The drawing's coordinate box |
| `svg.preserveAspectRatio` | string | `xMidYMid meet` | How the drawing fits the card |
| `svg.enable_tokens` | boolean | `true` | Replace `{{entity...}}` and `theme:` tokens in the markup |
| `svg.allow_scripts` | boolean | `false` | Keep `<script>` elements in the SVG |
| `svg.segments.default` | object | - | [Segment keys](./segments#segment-keys) for every element with an `id` |
| `svg.segments.<id>` | object | - | [Segment keys](./segments#segment-keys) for the element with that `id` |
| `svg.groups.<name>` | object | - | One config shared by several segments: see [Groups](./segments#groups) |

## Groups in the Drawing

**A drawing can carry its own groups and colours, so it works with one line of YAML per group.** Add `data-lcards-*` attributes to the SVG in any editor, Inkscape included; the button reads them, and [`svg.groups`](./segments#groups) only needs the entity. The [warp core](./components#warp-core) is made this way.

- Put `data-lcards-group` on an element with an `id` to make it a member, or on a `<g>` to make every child a member. A segment can join several groups (`data-lcards-group="tank alarm"`).
- `data-lcards-type` and `data-lcards-dim` on any member or `<g>` describe the whole group. `data-lcards-order` gives a segment its place, so the first to light need not be the first drawn.
- `data-lcards-fill` gives a segment its default colour, which is also its lit colour in a level group. Palette variables such as `var(--lcards-blue-light)` follow alert modes.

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
| `data-lcards-group` | a segment, or a `<g>` for its children | The groups it joins, separated by spaces |
| `data-lcards-type` | any member or `<g>` | `level` or `state` for the groups it names (default `state`) |
| `data-lcards-order` | a segment | Its place in the group (1 first); otherwise the drawing's order |
| `data-lcards-dim` | any member or `<g>` | A level group's colour for unlit segments (its `inactive` colour) |
| `data-lcards-entity` | any member or `<g>` | A default entity for the group, for a drawing made for one home |
| `data-lcards-fill` | a segment | The segment's default fill |
