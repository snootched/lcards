---
description: "Astrometrics card surfaces: grids (plane, disc, dome, sphere, cylinder, wells and wormholes, deformed grids, sector maps), planets with built-in maps, territory volumes, rings, pictures (image), maps, live events from Home Assistant (geo_locations) and outlined areas such as weather alerts (areas)."
---

# Grids, Spheres and Volumes

Surfaces and regions: wireframe grids of every shape, planets and globes, see-through territories, rings, and your own pictures on the plane. The keys every object takes (`id`, `at`, `rotation`, `spin`, `opacity`, `visible` ...) are on the [Objects](../objects#keys-every-object-takes) page.

## grid

**A see-through wireframe surface: a flat map, a galaxy disc, a sky dome, a tube or a funnel.** `shape` picks the surface, and each shape has its own size keys.

- On the curved shapes (`dome`, `sphere`, `cylinder` and `well`), `line_spacing_deg` is easier than `line_spacing`: it puts rings and meridians every N degrees, and always fits a whole number round, so there is no seam.
- A disc with `radius: [inner, outer]` has a hole in the middle.
- Any shape can be [deformed](#deformed-grids), and a plane can be a lettered [sector map](#sector-maps). A funnel is a [well](#wells-and-wormholes).

```yaml live
type: custom:lcards-astrometrics-card
height: 320
camera:
  views:
    v:
      target: [0, 20, 0]
      yaw: 30
      tilt: 25
      distance: 230
objects:
  # a polar disc with bearing labels round its rim
  - type: grid
    shape: disc
    radius: 60
    at: [-70, 0, 0]
    pattern: polar
    line_spacing: 10
    spoke_count: 24
    ring_labels:
      step: 45
      style: tiny
  # a dome, lines every 15 degrees
  - type: grid
    shape: dome
    radius: 45
    at: [50, 0, 0]
    line_spacing_deg: 15
    color: var(--lcars-blue)
  # a cylinder
  - type: grid
    shape: cylinder
    radius: 15
    height: 60
    at: [0, 30, -70]
    line_spacing_deg: 30
    color: var(--lcars-orange)
```

::: details More about grid
- **The same names as the background grid:** `pattern`, `line_spacing`, `line_width`, `color`, `major`, `spoke_count`, `hex_radius`, `dot_radius` and `back_opacity` mean what they mean on the [background grid](/core/effects/background-animations/preset-reference#grid), measured in scene units instead of px (widths stay in px).
- **Edges:** `edges` outlines the open edges: the rim of a disc, dome or well, the ends of a cylinder, the frame of a plane. A grid sphere has no open edge.
- **Polar lines on a curved shape:** with `pattern: polar`, `spoke_count` sets how many meridians go round; without it, there is one every `line_spacing_deg`.
- **A solid planet** is a [sphere](#sphere): a grid with `shape: sphere` is a see-through wireframe ball.
- **Fills and scan bands:** `fill.effect` paints an [animated fill](../effects#animated-surface-fills) under the lines, and `scan` sends a [scan band](../effects#scan-bands) across them.
:::

| Key | Type | Default | Description |
|---|---|---|---|
| `shape` | string | `plane` | `plane`, `disc`, `dome` (a half sphere), `sphere`, `cylinder` or `well` (a funnel) |
| `size` | number / `[w, d]` | `200` | `plane`: width and depth, scene units. One number is a square |
| `radius` | number / `[inner, outer]` | `100` | Every shape but `plane`: the radius (a well's rim), scene units. A disc also takes `[inner, outer]` for a hole |
| `height` | number | the radius | `cylinder`: its height, scene units |
| `depth` | number | the radius | `well`: how far down it goes from the rim, scene units |
| `well` | object | trumpet | `well`: the funnel's profile, see [Wells and wormholes](#wells-and-wormholes) |
| `pattern` | string | `both`; `polar` on a disc | `both` (rows and columns), `horizontal`, `vertical`, `diagonal`, `hexagonal`, `dots` or `polar` (rings and spokes) |
| `line_spacing` | number | plane `10`, disc radius / 10, curved 15 degrees of arc | Distance between lines, scene units |
| `line_spacing_deg` | number | `15` on curved shapes | Curved shapes: rings and meridians every N degrees. Disc: a spoke every N degrees (wins over `spoke_count`) |
| `spoke_count` | number | disc `36`, plane `12`, curved one every `line_spacing_deg` | `pattern: polar`: spokes round the centre (meridians on a curved shape) |
| `hex_radius` | number | `line_spacing` | `pattern: hexagonal`: hexagon size, scene units |
| `dot_radius` | number | 8% of `line_spacing` | `pattern: dots`: dot radius, scene units |
| `line_width` | number | `1` | Line width, px |
| `color` | colour | `theme:colors.ui.tertiary` | Line colour |
| `major.row_interval` | number | `0` | A brighter, wider line every N rows (rings on a disc). `0`: none |
| `major.col_interval` | number | `0` | The same every N columns (spokes on a disc) |
| `major.line_width` | number | 1.5 x `line_width`, at least `1.5` | Major line width, px |
| `major.color` | colour | `color`, brighter | Major line colour |
| `back_opacity` | number | plane and disc `1`, curved `0.25` | Opacity of the far side seen through the surface, `0` to `1`. `0` hides it |
| `fill.color` | colour | none | A colour behind the lines |
| `fill.effect` | object | - | An [animated fill](../effects#animated-surface-fills) under the lines |
| `edges` | boolean / object | `true` | Outline the open edges. `false` for none, or the keys below |
| `edges.width` | number | `major.line_width` | Edge width, px |
| `edges.color` | colour | `major.color`, else `color` | Edge colour |
| `ring_labels.step` | number | `10` | Every shape but `plane`: a bearing label every N degrees round it, in the object's level plane (the rim of a disc, dome or well, a sphere's equator, the middle of a cylinder) |
| `ring_labels.radius` | number | 1.06 x `radius` | How far out the labels sit, scene units |
| `ring_labels.start` | number | `0` | The first bearing labelled, degrees |
| `ring_labels.alt` | number | `0` | Height of the labels above the plane, scene units |
| `ring_labels.style` | string | `minor` | Label style (built in or from `labels.styles`) |
| `ring_labels.color` | colour | - | Label colour |
| `ring_labels.text` | object | - | Text keys for every label, under `text.default` (font, size, background ...) |
| `blend` | string | `normal` | `add`: light adds up where lines cross, so they glow |
| `scan` | object | off | A [scan band](../effects#scan-bands) sweeping across the lines: `scan.period` (seconds per sweep) and `scan.color` |
| `deform` | list | - | Warps of the surface, see [Deformed grids](#deformed-grids) |
| `axis_labels`, `cells` | object, list | - | `plane`: a lettered map, see [Sector maps](#sector-maps) |

### Wells and wormholes

**`shape: well` is a funnel down from its rim: a gravity well, a cone, a bowl or a wormhole.** The rim sits at the object's position and the funnel goes down `depth` from there.

- `well.shape` picks a named profile and `well.throat` sets how narrow it gets. For any other profile, list its widths from the rim down in `well.profile`.
- `edges` draws the rim and, when the bottom is open, the bottom opening too.

```yaml live
type: custom:lcards-astrometrics-card
height: 320
camera:
  views:
    v:
      target: [0, -40, 0]
      yaw: 20
      tilt: 25
      distance: 260
objects:
  # a disc with a hole, and a gravity well hanging from it
  - type: grid
    shape: disc
    radius: [50, 60]
    at: [-65, 0, 0]
    pattern: polar
    spoke_count: 24
    line_spacing: 5
  - type: grid
    shape: well
    radius: 50
    depth: 60
    at: [-65, 0, 0]
    line_spacing_deg: 15
  # a wormhole: two trumpets throat to throat
  - type: grid
    shape: well
    well:
      shape: wormhole
      throat: 0.25
    radius: 40
    depth: 110
    at: [65, 0, 0]
    line_spacing_deg: 20
    color: var(--lcars-blue)
```

::: details More about wells
- **Any profile:** a profile can narrow several times, and values above `1` bulge past the rim. `[0.1, 0.7, 1, 0.85, 0.45, 0.1]` is a rounded lobe with a neck at each end; the [Bajoran wormhole starter](../starters#bajoran-wormhole) chains three.
- **Even rings:** the rings are spaced evenly along the surface, however steep it gets.
- **The named shapes never bulge:** they stay inside the rim all the way down.
:::

| Key | Type | Default | Description |
|---|---|---|---|
| `radius` | number | `100` | The rim's radius, scene units |
| `depth` | number | the radius | How far down it goes, scene units |
| `well.shape` | string | `trumpet` | `trumpet` (a gravity well: flat at the rim, plunging to the throat), `cone`, `bowl` (round at the bottom) or `wormhole` (two trumpets throat to throat, the throat halfway down) |
| `well.throat` | number | `0.15` | The throat's width as a fraction of the rim, `0.02` to `1` |
| `well.profile` | list | - | Any profile: widths as fractions of the rim, from the rim down, evenly spaced along the depth (2 to 32 values). A smooth curve passes through each. `[1, 0.2, 1]` is an hourglass. Replaces `well.shape` |

#### Opening and closing

**`well.to` is a second shape and `well.morph` how far the well has changed into it, from `0` to `1`: a wormhole that opens and closes.** Bind `well.morph` to an entity and the funnel eases between the two shapes in place, without being rebuilt.

- A needle, `well.to` with `profile: [0.02, 0.02]`, closes the well: the funnel draws into its centre, which stays put.
- `depth` follows an entity in place too, so a well can sink or flatten as it opens.
- A `deform` (a twist, a wobble) follows the new shape as it changes.

```yaml live controls
type: custom:lcards-astrometrics-card
height: 320
camera:
  views:
    v:
      target: [0, -30, 0]
      yaw: 20
      tilt: 20
      distance: 180
objects:
  - type: grid
    shape: well
    radius: 50
    # deeper as power rises
    depth:
      map_range:
        entity: input_number.lcards_test_power
        input: [0, 100]
        output: [20, 70]
        smooth: 800
    well:
      shape: trumpet
      throat: 0.1
      # closed: a needle
      to:
        profile: [0.02, 0.02]
      # power 100 % is open, 0 closed
      morph:
        map_range:
          entity: input_number.lcards_test_power
          input: [0, 100]
          output: [1, 0]
          smooth: 800
    deform:
      - type: twist
        angle: 60
        anchor: top
    color: var(--lcars-blue)
```

::: details More about morphing wells
- **Both shapes have the same rings:** the rim, the throat and every ring between them move to their place in the other shape, so a trumpet can morph into a bowl or a cone as well as close.
- **The swirl fill** of a `fill.effect` follows the new depth (it thins out down the throat).
:::

| Key | Type | Default | Description |
|---|---|---|---|
| `well.to` | object | - | The shape it morphs toward |
| `well.to.shape` | string | the well's shape | `trumpet`, `cone`, `bowl` or `wormhole` |
| `well.to.throat` | number | the well's throat | Its throat's width as a fraction of the rim, `0.02` to `1` |
| `well.to.profile` | list | - | Its profile: widths as fractions of the rim from the rim down. Replaces `well.to.shape` |
| `well.morph` | number | `0` | How far the well has changed into `well.to`, `0` to `1`. Eases in place when it follows an entity |
| `depth` | number | the radius | Eases in place when it follows an entity |

#### Two mouths, one wormhole

**Two wells [facing](../objects#facing-a-point) each other make one wormhole: a mouth at each end, and a line from throat to throat as the throat stretched thin between them.** Each end of the line is a point standing on its well at `[0, -depth, 0]`, the bottom of the well's axis.

```yaml live
type: custom:lcards-astrometrics-card
height: 320
camera:
  views:
    v:
      target: [0, 0, 0]
      yaw: 0
      tilt: 25
      distance: 340
points:
  - id: alpha
    xyz: [-110, 0, 0]
  - id: gamma
    xyz: [110, 0, 0]
  # the bottom of each well
  - id: alpha_throat
    object: mouth_alpha
    xyz: [0, -50, 0]
  - id: gamma_throat
    object: mouth_gamma
    xyz: [0, -50, 0]
objects:
  - type: grid
    id: mouth_alpha
    shape: well
    well:
      throat: 0.1
    radius: 40
    depth: 50
    at: alpha
    face: gamma
    line_spacing_deg: 20
    color: var(--lcars-blue)
  - type: grid
    id: mouth_gamma
    shape: well
    well:
      throat: 0.1
    radius: 40
    depth: 50
    at: gamma
    face: alpha
    line_spacing_deg: 20
    color: var(--lcars-blue)
  # the throat between them
  - type: path
    points: [alpha_throat, gamma_throat]
    dash:
      pattern: [6, 4]
      speed: 30
    color: var(--lcars-yellow)
    width: 2
```

::: details Lining a mouth up with an arched path
- **Where an arch points:** an arched path (`arc`) leaves each end rising. It climbs about 3.14 times its `arc` over the distance between the ends.
- **Aiming the mouth:** to line a mouth up with it, face a point that much above the far end. For an `arc` of 4000, that is a point `aim` with `at: gamma` and `offset: [0, 12566, 0]`. The [Star Trek galaxy starter](../starters#star-trek-galaxy)'s Bajoran wormhole is built this way.
:::

### Deformed grids

**`deform` warps a grid's surface: a wobbling jelly, a tornado, a whirlpool, rolling hills.** It is a list of deformations applied in order, on any grid shape and on a [sphere](#sphere).

- On a cylinder, sphere, dome or well a deformation works round the axis; on a plane or disc it moves the surface up and down.
- `wobble` sends bulges round (ripples across a flat grid), `bend` bends the axis (a flat sheet curls), `twist` turns the far end more than the near one (a whirlpool on a flat grid), and `noise` adds smooth lumps.
- A deformation stands still until you give it a `period` (seconds per cycle) or, for `noise`, a `drift`.
- The lines are painted on the surface and stretch with it. Edges, cell fills and points standing on the grid (`object: <grid>`) move with it too.

```yaml live
type: custom:lcards-astrometrics-card
height: 340
camera:
  views:
    v:
      target: [0, 30, 0]
      yaw: 15
      tilt: 15
      distance: 300
objects:
  # jelly: a wobbling cylinder
  - id: jelly
    type: grid
    shape: cylinder
    radius: 25
    height: 70
    at: [-85, 35, 0]
    line_spacing_deg: 20
    color: var(--lcars-orange)
    deform:
      - type: wobble
        amplitude: 0.15
        lobes: 3
        waves: 1
        period: 4
  # a tornado: a twisted well whose bend turns round
  - id: tornado
    type: grid
    shape: well
    well:
      profile: [1, 0.35, 0.15, 0.08]
    radius: 40
    depth: 110
    at: [0, 110, 0]
    line_spacing_deg: 20
    color: var(--lcars-blue)
    deform:
      - type: twist
        angle: 120
        anchor: top
      - type: bend
        amplitude: 0.5
        motion: circle
        period: 7
        anchor: top
  # a whirlpool: a twisted disc with ripples
  - id: whirlpool
    type: grid
    shape: disc
    radius: 45
    at: [85, 0, 0]
    pattern: polar
    spoke_count: 18
    line_spacing: 6
    deform:
      - type: twist
        angle: 150
      - type: wobble
        amplitude: 0.06
        lobes: 0
        waves: 3
        period: 2.5
```

::: details More about deformed grids
- **Sizes:** amplitudes are fractions of the grid's size: its radius, or half a plane's longer side.
- **Picking in the Studio:** picking a point on a deformed grid gives its place on the undeformed grid.
- **Reduced motion:** moving deformations run on the scene clock and hold still under reduced motion.
- **Cost:** a deformed grid is drawn with finer patches than a plain one and is moved on the processor each frame while it moves; drifting `noise` costs the most.
:::

| Key | Type | Default | Description |
|---|---|---|---|
| `type` | string | required | `wobble`, `bend`, `twist` or `noise` |
| `amplitude` | number | wobble `0.08`, bend `0.25`, noise `0.05` | How far the surface moves, a fraction of the grid's size |
| `period` | number | `0` | `wobble`, `bend`, `twist`: seconds per cycle (a bulge travels round once, a sway goes to and fro, the bend turns once, the twist swings). `0`: a still shape |
| `lobes` | number | `3` | `wobble`: bulges round the circumference. `0` swells the whole ring at once; on a flat grid, ripples ring out from the centre |
| `waves` | number | `1` | `wobble`: waves along the axis (out from the centre of a flat grid), so the bulges spiral |
| `bearing` | number | `0` | `bend`: the direction it bends toward, degrees (0 north, clockwise from above) |
| `motion` | string | `sway` | `bend`: `sway` (to and fro), `circle` (the bend turns round, a tornado) or `none` (a still bend) |
| `angle` | number | `90` | `twist`: degrees turned at the far end (at the centre of a flat grid). With a `period`, the twist swings between plus and minus this |
| `anchor` | string | `bottom` | `bend`, `twist` round an axis: the end that stays put, `bottom`, `top` or `middle` (both ends move) |
| `base_frequency` | number | about 3 lumps across the grid's size | `noise`: detail per scene unit; lower is larger lumps, as on [fills](../effects#animated-surface-fills) |
| `num_octaves` | number | `2` | `noise`: layers of finer detail, `1` to `6` |
| `drift` | number | `0` | `noise`: how fast the lumps drift through the grid, scene units per second |
| `seed` | number | `0` | `noise`: changes the pattern |

### Sector maps

**A plane grid with named columns and rows, like a printed map: AF3 is column AF, row 3.** Use it for a sector chart with filled territories and places named by their cell.

- `axis_labels` writes the column names along the top (north) edge and the row names down the left edge.
- `cells` fills ranges of cells: each entry fills a rectangle `from` one corner cell `to` the other, or one `cell`.
- A point stands in the middle of a cell with `cell: AF3` and `object: <the grid's id>`. The [sector map starter](../starters#sector-map) shows a full map.

```yaml live
type: custom:lcards-astrometrics-card
height: 340
camera:
  view: map
  views:
    map:
      target: [0, 0, 0]
      tilt: 90
      distance: 300
      projection: orthographic
points:
  - id: outpost
    cell: AF3
    object: sectors
    marker: diamond
    label: OUTPOST
objects:
  - type: grid
    id: sectors
    shape: plane
    size: [240, 160]
    line_spacing: 20
    axis_labels:
      column_start: AD
    cells:
      # a territory with a shaded, outlined look
      - from: AE2
        to: AG5
        color: var(--lcars-blue)
        opacity: 0.3
        shade: 0.4
        edges: true
      # one cell
      - cell: AK7
        color: var(--lcars-orange)
        opacity: 0.4
```

::: details More about sector maps
- **Without `axis_labels`:** cells and `cell:` points still work, named from A1 in the top left; only the labels are missing.
- **Shading:** with `shade`, each cell is a little lighter or darker than its neighbours. The same cell always gets the same shade, and `seed` picks a different set.
- **Out of range:** a range that runs past the edge of the grid is cut at the edge.
:::

| Key | Type | Default | Description |
|---|---|---|---|
| `axis_labels.columns` | string | `letters` | How columns are named: `letters` or `numbers` |
| `axis_labels.rows` | string | `numbers` | How rows are named: `letters` or `numbers` |
| `axis_labels.column_start` | string / number | `A` or `1` | The first column's name, such as `AD` |
| `axis_labels.row_start` | string / number | `1` or `A` | The first row's name |
| `axis_labels.pad` | number | the widest label, at least 2 | Zero-pad numbers to this many digits (01, 02 ...). `0` turns it off |
| `axis_labels.every` | number | `1` | Label every Nth column and row |
| `axis_labels.offset` | number | 0.6 x `line_spacing` | How far outside the edge the labels sit, scene units |
| `axis_labels.style` | string | `tiny` | Label style (built in or from `labels.styles`) |
| `axis_labels.color` | colour | - | Label colour |
| `axis_labels.text` | object | - | Text keys for every label, under `text.default` |
| `cells[].from` | string | - | The first corner cell of a range, such as `AF3` |
| `cells[].to` | string | `from` | The opposite corner cell |
| `cells[].cell` | string | - | One cell, instead of `from` and `to` |
| `cells[].color` | colour | `var(--lcars-blue)` | Fill colour |
| `cells[].opacity` | number | `0.25` | Fill opacity, `0` to `1` |
| `cells[].shade` | number | `0` | How much each cell's brightness varies, `0` to `1` |
| `cells[].seed` | number | `0` | Changes which cells are lighter and darker with `shade` |
| `cells[].edges` | boolean / object | off | An outline round the range: `true`, or the keys below |
| `cells[].edges.width` | number | `1.5` | Outline width, px |
| `cells[].edges.color` | colour | the fill colour | Outline colour |
| `cells[].edges.opacity` | number | `0.9` | Outline opacity, `0` to `1` |

## volume

**A see-through box of grid cells: a territory, a sector of space, a restricted zone.** Its faces are grids, its edges are drawn brighter, and you can see through it.

- `shape: sector` is a slice of a disc round the object's place: between two radii, two bearings and two heights. A sector's second bearing may pass 360, so it can cross north.
- `shape: box` is a box of `size` centred on `at`. `shape: prism` is any border you draw (`outline`) between two heights, for territories that are not pie slices.
- In the Astrometrics Studio you can [draw and drag a prism's outline on the preview](../start#the-studio).

```yaml live
type: custom:lcards-astrometrics-card
height: 300
camera:
  views:
    v:
      target: [0, 5, 0]
      yaw: 200
      tilt: 30
      distance: 215
objects:
  - type: grid
    shape: disc
    radius: 80
    pattern: polar
    line_spacing: 20
    spoke_count: 12
  # a sector, with its own cell sizes
  - type: volume
    shape: sector
    radius: [30, 75]
    angle: [100, 170]
    height: [0, 20]
    cells:
      ring: 9
      angle: 10
      layer: 10
    color: var(--lcars-blue)
  # a box
  - type: volume
    shape: box
    at: [-40, 10, -30]
    size: [30, 20, 20]
    color: var(--lcars-orange)
  # a prism with a drawn border
  - type: volume
    shape: prism
    at: [-35, 0, 35]
    height: [0, 12]
    outline:
      - [-20, -10]
      - [5, -18]
      - [22, -2]
      - [12, 16]
      - [-14, 14]
    color: var(--lcars-green)
```

::: details More about volume
- **The outline:** a prism's `outline` needs at least three `[x, z]` points, in order round the border and measured from `at`. -z is north. A prism without a usable outline is drawn as a sector.
- **Wireframe by default:** `back_opacity` is `1`, so the far faces show as brightly as the near ones. Lower it to dim the far faces, so the near ones stand out.
- **Scan bands:** `scan` sweeps a [scan band](../effects#scan-bands) down the walls, top to bottom.
:::

| Key | Type | Default | Description |
|---|---|---|---|
| `shape` | string | `sector` | `sector`, `box` or `prism` |
| `radius` | `[inner, outer]` | `[50, 100]` | `sector`: the two radii, scene units |
| `angle` | `[from, to]` | `[0, 90]` | `sector`: the two bearings, degrees clockwise from north |
| `height` | `[bottom, top]` | `[0, 10]` | `sector` and `prism`: the floor and the ceiling, scene units |
| `size` | number / `[w, h, d]` | `20` | `box`: width, height and depth, scene units. One number is a cube |
| `outline` | list | - | `prism`: the border as `[x, z]` points from `at`, scene units |
| `cells.ring` | number | a quarter of the depth | `sector`: cell size outward, scene units |
| `cells.angle` | number | `10` | `sector`: cell width round, degrees |
| `cells.layer` | number | half the height | `sector`: cell height, scene units |
| `cells.width` | number | box a quarter of the width, prism an eighth | `box` and `prism`: cell size across (along a prism's walls), scene units |
| `cells.height` | number | box a quarter of the height, prism half | `box` and `prism`: cell size up, scene units |
| `cells.depth` | number | box a quarter of the depth, prism an eighth | `box` and `prism`: cell size along z, scene units |
| `color` | colour | `var(--lcars-blue)` | Colour of the faces, and of the edges unless `edges.color` is set |
| `line_width` | number | `1` | Face line width, px |
| `faces.opacity` | number | `0.45` | Opacity of the face lines, `0` to `1`. The edges stay brighter |
| `edges` | boolean / object | `true` | Draw the outline edges. `false` for none, or the keys below |
| `edges.width` | number | `1.5` | Edge width, px |
| `edges.color` | colour | `color` | Edge colour |
| `back_opacity` | number | `1` | Opacity of the far faces, `0` to `1`. `1` is a wireframe with nothing hidden |
| `blend` | string | `normal` | `add`: light adds up where lines cross |
| `scan` | object | off | A [scan band](../effects#scan-bands) down the walls: `scan.period` and `scan.color` |

## sphere

**A planet or globe: latitude and longitude lines over a solid body.** The body hides the lines and objects behind it, so a sphere reads as a solid world.

- `image` wraps a map round the body: one of the [built-in planet maps](#built-in-planet-maps), or your own picture. With no map (or for a made-up planet), a [`fill.effect` preset](../effects#planet-types) paints a planet type.
- `body: earth` (or any [real body](../scale#the-real-solar-system)) turns the sphere as that body really is at the scene date.
- Points with `latlon` and `object: <the sphere's id>` stand on it and turn with its `spin`.

```yaml live
type: custom:lcards-astrometrics-card
height: 300
camera:
  views:
    v:
      target: [0, 0, 0]
      yaw: 0
      tilt: 15
      distance: 60
points:
  - id: base
    latlon: [15, -20]
    object: world
    alt: 0.3
    marker: dot
    label: BASE CAMP
    color: var(--lcars-orange)
objects:
  - type: sphere
    id: world
    radius: 14
    spin: 12
    lat_step: 15
    lon_step: 20
    color: var(--lcars-blue)
```

::: details More about sphere
- **Your own map** is an equirectangular picture, longitude 0 in the middle: a path such as `/local/mars.jpg`, or a Home Assistant media item (`media-source://...`).
- **A real body:** with `body`, the axis is tilted where the real pole points, the sphere turns once a real sidereal day, and longitude 0 of its map is where the body's prime meridian is, so `latlon` points stand over the real places. `spin` and `rotation` do not apply then.
- **Deforming it:** `deform` works as on a [grid](#deformed-grids) sphere, and the body, lines and points on it move together.
- **A see-through ball** with no body is a [grid](#grid) with `shape: sphere`.
:::

| Key | Type | Default | Description |
|---|---|---|---|
| `radius` | number | `10` | Radius, scene units |
| `line_spacing_deg` | number | `15` | A latitude and a longitude line every N degrees (longitude rounded to fit round) |
| `lat_step` | number | `line_spacing_deg` | Latitude lines every N degrees, when different |
| `lon_step` | number | `line_spacing_deg` | Longitude lines every N degrees, when different |
| `color` | colour | `theme:colors.ui.tertiary` | Line colour |
| `line_width` | number | `1` | Line width, px |
| `pattern`, `major`, `blend` | | | As on a [grid](#grid) |
| `back_opacity` | number | `0` | Opacity of the lines on the far side |
| `fill.color` | colour | `black` | The body's colour |
| `fill.opacity` | number | `0.85` | The body's opacity, `0` to `1` |
| `fill.effect` | object | - | An [animated fill](../effects#animated-surface-fills) or [planet type](../effects#planet-types) painted on the body, in place of `image` |
| `image` | string / object | - | A map on the body instead of `fill.color`: the picture, or the two keys below |
| `image.src` | string | - | The map: `builtin:<name>`, `/local/...` or `media-source://...` |
| `image.opacity` | number | `1` | Map opacity, `0` to `1` |
| `layers` | list | - | [Pictures over the map](../layers): live weather layers, pictures of your own, a loop of frames |
| `atmosphere`, `lighting`, `night` | | | [Day, night and atmosphere](#day-night-and-atmosphere) |
| `occlude` | boolean | `true` | Hide labels behind the sphere. `false` shows them through it |
| `body` | string | - | A [real body](../scale#the-real-solar-system): turn the sphere as it really is at the scene date |
| `turn` | boolean | `true` | With `body`: `false` holds the globe still, so [day and night sweep across it](#day-night-and-atmosphere) |
| `deform` | list | - | Warps of the planet, as on a [grid](#deformed-grids) |
| `scan` | object | off | A [scan band](../effects#scan-bands) from pole to pole: `scan.period` and `scan.color` |

**The Earth, with your home on it.** `zone.home` has your latitude and longitude, so a point that follows it stands where you live:

```yaml live
type: custom:lcards-astrometrics-card
height: 320
camera:
  views:
    v:
      target: [0, 0, 0]
      yaw: -40
      tilt: 30
      distance: 55
points:
  - id: home
    entity: zone.home
    latlon:
      entity: zone.home
    object: earth
    alt: 0.3
    marker: reticle
    label: HOME
    overlap: true
  - id: greenwich
    latlon: [51.48, 0]
    object: earth
    marker: dot
    label: Greenwich
    style: tiny
objects:
  - type: sphere
    id: earth
    radius: 15
    image: builtin:earth_blue_marble
    line_spacing_deg: 30
    color: var(--lcars-blue)
```

### Day, night and atmosphere

**`lighting: sun` lights the side of a planet that faces the Sun and leaves the other side in shade, at the scene clock's date.** The line between day and night is the real one: it sits where dawn and dusk are right now, and it moves when the clock does. `night.image` shows a map of its own on the dark side, and `atmosphere` adds a rim of air.

- Lighting needs `body`: the Sun's direction is worked out for that body. It works for any real body, not only the Earth.
- A sphere with `body` is turned as the real planet is, so the Sun stays on one side of the scene and the planet turns under it, once a day. Which side you see depends on the date and on the view's `yaw`.
- `turn: false` holds the globe still instead: the map stays put and day and night sweep across it, like a world clock. Use it when the view should stay on one place, such as your home.
- The atmosphere is dim on the night side when the planet is lit. Its `intensity` can follow an entity or a console key and changes in place.
- [Layers](../layers) stay bright all round unless they set `lit: true`. Clouds look right lit; data such as a temperature field stays readable unlit.

```yaml live
# Starting at the June solstice, an hour of the day each second: the Earth
# turns under the line, and city lights come on as places cross into night.
type: custom:lcards-astrometrics-card
height: 340
clock:
  date: "2026-06-21T12:00:00Z"
  # an hour of the day each second: the Earth turns under the line
  rate: 1 h/s
camera:
  views:
    v:
      target: [0, 0, 0]
      yaw: 115
      tilt: 20
      distance: 60
objects:
  - type: sphere
    id: earth
    body: earth
    radius: 14
    line_width: 0
    image: builtin:earth_blue_marble
    lighting: sun
    night:
      image: builtin:earth_night_lights
    atmosphere:
      color: var(--lcars-blue)
```

::: details More about day, night and atmosphere
- **How exact:** the Sun's place over the planet is within half a degree of the real one, about 50 km on the Earth, which is far inside the soft edge.
- **The soft edge:** `night.terminator` is its width in degrees. The real twilight band is about 6 degrees wide.
- **The night map** shows only where it is brighter than the shaded day map, so city lights sit on a dark planet without a seam at the edge.
- **With `fill.effect`:** the effect paints the body and is not shaded; the atmosphere still shows.
- **Without `body`:** `lighting: sun` does nothing, and the checker says so.
- **Looks:** in the diagram look the mapped body is hidden, and the atmosphere with it.
:::

| Key | Type | Default | Description |
|---|---|---|---|
| `lighting` | string | `none` | `sun`: day and night as they are at the scene clock's date. Needs `body` |
| `night.shade` | number | `0.75` | How dark the unlit side is, `0` (as bright as day) to `1` (black) |
| `night.image` | string | - | A map for the unlit side, like `image`. `builtin:earth_night_lights` is the Earth at night |
| `night.terminator` | number | `6` | Width of the soft edge between day and night, degrees |
| `atmosphere` | boolean / object | off | A glowing rim of air and a tint toward the limb. `true` for the defaults |
| `atmosphere.color` | colour | `theme:colors.ui.tertiary` | The air's colour |
| `atmosphere.thickness` | number | `0.04` | How far the rim reaches past the body, as a fraction of its radius |
| `atmosphere.intensity` | number / follow form | `1` | How bright, `0` to `2` |
| `layers[].lit` | boolean | `false` | The [layer](../layers) darkens on the night side with the body |

**A steady globe.** With `turn: false` the camera stays over one part of the world and the day moves across it:

```yaml live
# The map holds still, facing Africa and Europe. An hour each second:
# night crosses them from the east.
type: custom:lcards-astrometrics-card
height: 340
clock:
  date: "2026-06-21T12:00:00Z"
  rate: 1 h/s
camera:
  views:
    v:
      target: [0, 0, 0]
      yaw: 0
      tilt: 20
      distance: 60
objects:
  - type: sphere
    id: earth
    body: earth
    turn: false
    radius: 14
    line_width: 0
    image: builtin:earth_blue_marble
    lighting: sun
    night:
      image: builtin:earth_night_lights
    atmosphere: true
```

### Built-in planet maps

**Planet and moon maps that ship with LCARdS, for a sphere's `image`.** Each is 2048 x 1024 with longitude 0 in the middle, and all are public domain: NASA and USGS imagery is not subject to copyright in the United States.

- Saturn, Uranus and Neptune have no public-domain global maps, so use the `ringed_giant`, `ice_giant` and `storm_giant` [planet types](../effects#planet-types) for them. Saturn's rings are a [ring band](#ring-band).
- Venus as seen from space (a cloud deck) is the `clouds` planet type; the Venus map shows the surface under the clouds. Deimos has no global map, so give it a grey `fill.color`.

```yaml live
type: custom:lcards-astrometrics-card
height: 300
camera:
  views:
    v:
      target: [0, 0, 0]
      yaw: 0
      tilt: 12
      distance: 120
objects:
  - type: sphere
    at: [-45, 0, 0]
    radius: 9
    image: builtin:mercury_messenger
    line_width: 0.5
    spin: 10
  - type: sphere
    at: [-22, 0, 0]
    radius: 9
    image: builtin:venus_magellan
    line_width: 0.5
    spin: 10
  - type: sphere
    at: [0, 0, 0]
    radius: 9
    image: builtin:moon_lroc
    line_width: 0.5
    spin: 10
  - type: sphere
    at: [22, 0, 0]
    radius: 9
    image: builtin:mars_viking
    line_width: 0.5
    spin: 10
  - type: sphere
    at: [45, 0, 0]
    radius: 9
    image: builtin:jupiter_cassini
    line_width: 0.5
    spin: 10
```

::: details More about the maps
- **No Saturn map:** a 2025 Cassini global map of Saturn exists, but it has gaps at the poles and the rings' shadow across the south, and no clear licence.
:::

| `image` | Planet | Source |
|---|---|---|
| `builtin:earth_blue_marble` | Earth | NASA Earth Observatory, Blue Marble: Next Generation (July 2004) |
| `builtin:earth_night_lights` | Earth at night, for [`night.image`](#day-night-and-atmosphere) | NASA Earth Observatory, Black Marble 2016 (Suomi NPP VIIRS) |
| `builtin:moon_lroc` | Moon | NASA Scientific Visualization Studio, CGI Moon Kit (Lunar Reconnaissance Orbiter colour) |
| `builtin:mercury_messenger` | Mercury | USGS Astrogeology, MESSENGER MDIS colour global mosaic |
| `builtin:venus_magellan` | Venus (the surface under its clouds) | USGS Astrogeology, Magellan radar mosaic in synthetic colour |
| `builtin:mars_viking` | Mars | USGS Astrogeology, Viking global colour mosaic |
| `builtin:jupiter_cassini` | Jupiter | NASA/JPL/Space Science Institute, Cassini map PIA07782 (December 2000) |
| `builtin:pluto_new_horizons` | Pluto | USGS Astrogeology, New Horizons global mosaic (July 2017); the far south was never seen and is grey |
| `builtin:sun_sdo` | Sun (extreme ultraviolet, the chromosphere; Carrington longitude 0 in the middle) | NASA Scientific Visualization Studio 30362, STEREO EUVI and SDO AIA 304 Å map (2012) |
| `builtin:phobos_viking` | Phobos | USGS Astrogeology, Viking orbiter global mosaic |
| `builtin:ceres_dawn` | Ceres | USGS Astrogeology, Dawn Framing Camera global mosaic (October 2015) |
| `builtin:io_galileo` | Io | USGS Astrogeology, Galileo SSI and Voyager colour merge mosaic |
| `builtin:europa_galileo` | Europa | USGS Astrogeology, Voyager and Galileo SSI global mosaic |
| `builtin:ganymede_galileo` | Ganymede | USGS Astrogeology, Voyager and Galileo SSI colour mosaic |
| `builtin:callisto_galileo` | Callisto | USGS Astrogeology, Voyager and Galileo SSI global mosaic |
| `builtin:titan_cassini` | Titan (the surface under its haze, near infrared) | USGS Astrogeology, Cassini ISS global mosaic |
| `builtin:triton_voyager` | Triton | USGS Astrogeology, Voyager 2 colour mosaic; most of the north was never seen and is grey |
| `builtin:charon_new_horizons` | Charon | USGS Astrogeology, New Horizons global mosaic (July 2017); the far south was never seen and is grey |

## ring

**A circle or ellipse: an orbit, a rim, a range ring.** It is a line, drawn with the same [line keys](./lines#line-keys) as a path, so it can be dashed, glow or carry pulses.

- `at` is its centre. With a point id the ring follows that point.
- `inclination` tilts the ring about its line of nodes, and `node` turns that line: the bearing where an inclined ring crosses the plane.
- `orbit: mars` draws a [real body's](../scale#the-real-solar-system) orbit at the scene date instead of a circle you size yourself, and `satellite: iss` an [Earth satellite's](../scale#earth-satellites).

```yaml live
type: custom:lcards-astrometrics-card
height: 300
camera:
  views:
    v:
      target: [0, 0, 0]
      yaw: 20
      tilt: 30
      distance: 170
points:
  - id: star
    xyz: [0, 0, 0]
    marker: reticle
    label: STAR
objects:
  # a range ring
  - type: ring
    at: star
    radius: 30
    color: var(--lcars-blue)
  # an inclined, dashed ellipse
  - type: ring
    at: star
    radius: [60, 45]
    inclination: 20
    node: 40
    dash: [8, 6]
    color: var(--lcars-orange)
  # a quarter arc, glowing
  - type: ring
    at: star
    radius: 75
    arc: [0, 90]
    width: 3
    glow: true
    color: var(--lcars-yellow)
```

::: details More about ring
- **Orbits:** an `orbit` is an ellipse with its parent at a focus, tilted and turned as it really is, in the frame's units. Leave `at` out for a planet (the Sun sits at the origin) and put a moon's at its planet (`orbit: io`, `at: jupiter`). `radius`, `inclination`, `node`, `arc` and `band` do not apply then.
- **In a body's equator:** `body: saturn` lays the ring in that body's equator at the scene date; `inclination` and `node` tilt it from there, and `rotation` does not apply.
- **Looks:** a ring drawn as a line is part of the diagram look; the realistic [look](../scene#looks-diagram-and-realistic) hides it. A ring with a band picture stays.
:::

| Key | Type | Default | Description |
|---|---|---|---|
| `radius` | number / `[a, b]` | `100` | Radius, scene units, or `[a, b]` for an ellipse (`a` along the line of nodes) |
| `inclination` | number | `0` | Tilt of the ring's plane about the line of nodes, degrees |
| `node` | number | `0` | Bearing of the line of nodes, degrees |
| `arc` | `[from, to]` | whole ring | Only part of the ring, degrees round it |
| `orbit` | string | - | A real body's name: draw its orbit at the scene date |
| `satellite` | string | - | A satellite point's id: draw that [Earth satellite's](../scale#earth-satellites) orbit |
| `body` | string | - | A real body's name: lay the ring in its equator |
| `band` | object | - | A flat band with a picture, see [Ring band](#ring-band) |
| `color` | colour | `theme:colors.ui.secondary` | Line colour |
| [Line keys](./lines#line-keys) | | | `width`, `dash`, `colors`, `glow`, `line_look`, `blend` and `pulse` |

### Ring band

**`band` turns a ring into a flat band with a picture laid across it: planetary rings, an accretion disc.** `builtin:saturn_rings` is Saturn's rings.

- The band runs from `band.inner_radius` out to the ring's `radius`. The picture lies across its width: its left edge on the inner rim, its right edge on the outer; its height is not used.
- A planet in the middle hides the far side of the band, and the near side passes in front of the planet.
- With a band, the ring's own line is drawn only when you set `width`.

```yaml live
type: custom:lcards-astrometrics-card
height: 300
camera:
  views:
    v:
      target: [0, 0, 0]
      yaw: 25
      tilt: 18
      distance: 50
objects:
  - type: sphere
    id: saturn
    radius: 8
    fill:
      effect:
        preset: ringed_giant
    line_width: 0.5
    spin: 12
  - type: ring
    radius: 18.6
    band:
      image: builtin:saturn_rings
      inner_radius: 8.9
    inclination: 27
```

::: details More about ring bands
- **Saturn's rings to scale:** `builtin:saturn_rings` runs from the D ring to the F ring, drawn from their published radii. Use a `radius` of 2.33 and a `band.inner_radius` of 1.11 times the planet's radius.
:::

| Key | Type | Default | Description |
|---|---|---|---|
| `band.image` | string | - | The picture: `builtin:saturn_rings`, `/local/...` or `media-source://...` |
| `band.inner_radius` | number / `[a, b]` | half the radius | The band's inner edge, scene units, or `[a, b]` for an ellipse |
| `band.opacity` | number | `1` | The band's opacity, `0` to `1` |
| `band.color` | colour | none | A tint the picture is multiplied by. Without it, the picture's own colours |

## image

**Your own picture lying flat on the scene plane: a galaxy photo under a map, a chart, a floor plan.** Grids drawn at the same height draw over it, so it works as a backdrop for a grid.

- The picture sits just under the plane by default (`alt: -0.01`), so a grid at height 0 draws its lines on top.
- `blend: add` makes black in the picture see-through, which suits a photo of space on black.

```yaml live
type: custom:lcards-astrometrics-card
height: 300
camera:
  views:
    v:
      target: [0, 0, 0]
      yaw: 20
      tilt: 50
      distance: 260
objects:
  # a nebula photo, black made see-through
  - type: image
    src: builtin:nebula_orange_red
    size: 160
    shape: disc
    blend: add
    opacity: 0.8
  # a grid drawn over it
  - type: grid
    shape: disc
    radius: 80
    pattern: polar
    line_spacing: 20
    spoke_count: 12
    color: var(--lcars-blue)
```

| Key | Type | Default | Description |
|---|---|---|---|
| `src` | string | - | The picture: `builtin:<name>`, a path or URL (`/local/galaxy.jpg`), or a Home Assistant media item (`media-source://...`) |
| `size` | number / `[w, d]` | `200` | Width and depth, scene units. One number is a square; a disc takes the width as its diameter |
| `shape` | string | `plane` | `plane` (a rectangle) or `disc` |
| `alt` | number | `-0.01` | Height above the plane, scene units |
| `blend` | string | `normal` | `add`: black in the picture becomes see-through |
| `opacity` | number | `1` | Opacity, `0` to `1` |

## map

**A flat map of a region, drawn in the theme's colours: sea and lakes, borders, rivers, roads and place names.** LCARdS draws it itself from the map tiles Home Assistant already serves for its own map, so it recolours with an alert mode and you choose what it shows.

- `latlon` is the map's centre and `span` how much ground its width covers, in kilometres. `size` is how big it lies on the scene plane.
- The centre can be a point in place of numbers: `latlon: { point: home }` centres the map on that point's own `latlon`, and `latlon: { point_key: place.point }` on the point a [console](../../../core/console-state) key names, so a button that writes the key moves the map to another place.
- To pan to a place in place of cutting to it, leave the map's centre alone and move the camera: a point with `latlon: { point_key: place.point }` stands where the point the key names stands, and a view that targets that point flies there when the key names another. See [Standing where another point stands](../points#standing-where-another-point-stands).
- A place outside the frame can have a [pointer at the edge](../points#pointers-at-the-edge) with how far it is: `pointer: true` on its point.
- Zooming the camera in brings finer map tiles, so the coast gains detail as you close in, and the names are chosen again for what is in view.
- `render: streets` turns it into a street map for a town or a neighbourhood: every road, buildings and street names, in the same colours and in the card's own font. Give it a `span` of a few kilometres.
- `endless: true` takes the map's edge away: it is drawn wherever the camera looks, so a drag moves across it, as far as the world goes. Without it the map ends at its `size`.
- `detail` sets how much is drawn: `low`, `medium` or `high`. Each level sets the smallest lake drawn, how finely lines follow the coast, which roads show and how many place names.
- Each part can be switched off (`roads: false`) or given its own colour (`borders: { color: ... }`). A part you set shows whatever the detail level says.
- The land is a sheet of one dark colour under everything else, so nothing behind the map shows through it. `land: false` takes it away.
- Place names are the card's own labels: each moves to a free side of its place when it can, and none is hidden when two meet, so a name does not come and go as you move the map. A dark edge keeps them readable over cloud. `detail.names` sets how many there are.
- A point with `latlon` and the map as its `object` stands on that place, as it would on a globe. On a map with an edge, a point off the edge is hidden.
- `layers` puts pictures over the map, with the same keys as a sphere's layers: weather from the catalogue (`layer: clouds`) or files of your own. They sit over the water and under the lines and names.
- `zone_radius: true` on such a point draws its zone's radius as a ring on the ground, from the `radius` of the point's entity.
- The tiles come through Home Assistant's Map tiles integration, which is part of a default installation. LCARdS contacts no map server. Without the integration the map stays empty and says so.
- The map data is OpenStreetMap's. The card credits it itself: while a map shows, the first [source tag](../layers#source-tags) reads "© OpenStreetMap contributors", and a tap opens the credits panel with a link to OpenStreetMap's copyright page. A street map has the same tag.
- A tile that cannot be fetched is asked for again by itself: after 5 seconds, then three times as long each time, every ten minutes at most. While none of the tiles in view can be had the map says MAP NOT AVAILABLE, with the reason under it (the map server does not answer, Home Assistant has no Map tiles integration) and when it tries next. A street map does the same.
- **Kept in the browser:** the last 300 tiles a map has shown are kept in the browser, regional and street maps alike. For a week they are drawn without asking; after that they stand in when Home Assistant cannot fetch a newer one, so a place you have looked at before still has its map during a network fault.

This site has no Home Assistant behind it, so the example is YAML only.

```yaml
type: custom:lcards-astrometrics-card
height: 420
camera:
  views:
    over:
      target: [0, 0, 0]
      yaw: 0
      tilt: 55
      distance: 95
objects:
  # about 1300 km round Toronto
  - type: map
    id: region
    latlon: [43.65, -79.38]
    span: 1300
    size: 60
    detail: medium
    borders:
      color: var(--lcars-orange)
    roads: false
```

::: details More about the map
- **Single choices over a level:** `detail: { level: medium, names: 8, roads: [motorway, trunk] }` keeps the level and changes only what you name. `water` is the smallest sea or lake drawn and `thin` how far lines are thinned, both as a part of one map tile's width (a tile is about a third of the map across); `0` draws everything.
- **How much it loads:** the map asks Home Assistant for the tiles under the view (about nine to start with, never more than 25 at once) and keeps the ones it has decoded, so changing `detail` or a colour draws again without asking. Tiles the view has left are removed.
- **Zooming:** a finer set of tiles is shown once all of it has arrived, so the map never has a gap while it loads. The tiles go down to street level, but a regional map is for regions: `detail.roads` decides which roads show.
- **An endless map and the camera:** the camera's target is normally held near the scene so it cannot be dragged out of sight. With an endless map it is held inside the map's world instead; set `camera.limits.target` for a limit of your own. A drag turns the camera by default: `camera.drag: pan` makes it move the map.
- **Where an endless map ends:** at the world's own edge. The map is the world once, half of it east and half west of the map's centre, up to about 85 degrees north and south. A pan stops there: nothing is drawn a second time, so the map, its pictures, points and areas always agree.
- **Water:** `water: { fill: false }` draws outlines only.
- **The map's colours for every map at once:** each part has a CSS variable of its own that a theme can set: `--lcards-map-land`, `--lcards-map-water` (shores), `--lcards-map-water-fill`, `--lcards-map-rivers`, `--lcards-map-borders`, `--lcards-map-states`, `--lcards-map-roads` and `--lcards-map-names`. Left unset, each is the theme colour in the table below and follows an alert mode. A colour set on a card wins over the variable.
- **A street map:** `render: streets` is drawn by MapLibre, the map library Home Assistant's own map uses, from the same tiles. It starts the first time the map shows (not while its `opacity` is 0), which takes a few seconds; until then the map says LOADING STREET MAP. `detail` does not apply to it: it shows what a street map shows at each zoom. The names of places (cities, towns, districts) are the card's own labels, so they stay level and readable however you turn the map; street names are part of the map and turn with their streets. The parts and their colours do apply (`roads: false`, `borders: { color: ... }`).
- **One street map on a page:** it needs graphics memory of its own, so only one is drawn at a time. A second card that asks for one says so and waits.
- **Three levels:** a globe, a regional map and a street map can share one place and one console key. See the demo board's Regional map view for the whole config.
- **How sharp a weather picture is:** most layer pictures cover the whole Earth, about 20 km to a pixel at the equator. On a globe that is plenty; on a map of a few hundred kilometres such a picture is soft. The radar is a picture of North America alone, about 3 km to a pixel, and a map loads it at full detail. The map places a picture correctly, it cannot add detail the picture does not have.
- **A map that crosses 180 degrees east** shows its pictures on one side of the line only.
- **A globe and a map that trade places:** give both an `opacity` that follows one console key (`map_range` with `key`, the globe from 1 to 0 and the map from 0 to 1) and let `camera.view` follow the same key (`view: { key: view.level, views: [orbit, region] }`). A map with `visible: false` loads no tiles; one that is only transparent loads them, so it is ready when it fades in.
- **Until the centre is known** (no point selected yet, or its entity has no coordinates) the map is empty and asks for no tiles.
:::

| Key | Type | Default | Description |
|---|---|---|---|
| `latlon` | `[lat, lon]` / object | required | The map's centre in degrees, or the point to centre on |
| `latlon.point` | string | - | The id of a point to centre on (it needs a `latlon` of its own). With `point_key`: the point used while the key has no value |
| `latlon.point_key` | string | - | A console key whose value is the id of the point to centre on |
| `latlon.console` | string | the card's `console` | The console the key belongs to |
| `span` | number | `1000` | How much ground the map's width covers, km |
| `size` | number / `[w, d]` | `60` | Width and depth on the scene plane, scene units |
| `render` | string | `lines` | `lines`: LCARdS draws the region as lines. `streets`: a full street map |
| `endless` | boolean | `false` | No edge: the map is drawn wherever the camera looks, up to the world's own edge |
| `layers` | list | - | Pictures over the map, as on a sphere: see [Layers](../layers) for the keys |
| `detail` | string / object | `medium` | `low`, `medium`, `high`, or `{ level, water, thin, roads, names }` |
| `detail.level` | string | `medium` | The level the other keys are set over |
| `detail.water` | number | by level | The smallest sea or lake drawn, as a part of a tile's width |
| `detail.thin` | number | by level | How far lines are thinned, as a part of a tile's width |
| `detail.roads` | list | by level | Road classes drawn: `motorway`, `trunk`, `primary`, `secondary` |
| `detail.names` | number | by level | How many place names, the largest places first |
| `color` | colour | theme primary | Coastline, lake shores and rivers |
| `land` | boolean / object | `true` | The land under the map: `false` for none, or `{ color }` |
| `land.color` | colour | a very dark shade of the primary colour | The land's colour |
| `water` | boolean / object | `true` | Sea and lakes: `false` hides them, or `{ color, fill }` |
| `water.fill` | colour / boolean | a dark shade of the primary colour | The fill of sea and lakes; `false` for outlines only |
| `rivers` | boolean / object | by level | Rivers: `false`, `true` or `{ color }` |
| `borders` | boolean / object | `true` | Country borders: `false` or `{ color }` |
| `states` | boolean / object | by level | State and province borders: `false`, `true` or `{ color }` |
| `roads` | boolean / object | by level | Roads: `false` or `{ color }` |
| `names` | boolean / object | `true` | Place names: `false` or `{ style, color }` |
| `opacity` | number | `1` | Opacity of the whole map, `0` to `1` |


## geo_locations

**`type: geo_locations` draws a dot for every geo_location entity of a source, on a sphere or a map: lightning strikes, earthquakes and other events your Home Assistant integrations report.**

- **Nothing to set up per event:** the dots come and go with the entities. An integration such as Blitzortung makes an entity for each strike and removes it later; the dot follows.
- **Which entities:** `source` is the `source` attribute of the entities, the same name Home Assistant's map card takes in `geo_location_sources` (`blitzortung`, `usgs_earthquakes_feed`, `gdacs` ...). Without it every geo_location entity is drawn.
- **A glyph for what it is:** `shape` draws each event as a glyph in place of a dot: `bolt` for lightning, `rings` for an earthquake, `flame` for a fire, or `diamond`, `triangle`, `square`. It is in the object's `color` with a dark edge, so it reads on a bright map. Give each source an object of its own, with its own shape and colour.
- **New and old:** a dot that arrives flashes. With `max_age` a dot fades as it ages and goes at that age, counted from the time the event happened.
- **Names for the newest:** `label: true` gives the newest few a label with the entity's name (an earthquake's magnitude and place). A tap on a label opens the entity.
- **On a map** a dot outside the map's edge is not drawn. On a sphere with `body: earth` the dots sit over the real places.
- The dots are for now. With the card's clock away from now (a timeline moved into the past or the future, a clock that runs fast) they and their names are not drawn: Home Assistant holds what is happening, not what happened then.

```yaml live
type: custom:lcards-astrometrics-card
height: 380
camera:
  buttons: true
  views:
    v:
      target: [0, 0, 0]
      yaw: -92
      tilt: 38
      distance: 62
objects:
  - type: sphere
    id: earth
    radius: 30
    image: builtin:earth_blue_marble
  # lightning: bolts that fade over half an hour
  - type: geo_locations
    id: strikes
    object: earth
    source: sample_lightning
    shape: bolt
    color: var(--lcars-yellow)
    size: 12
    max_age: 30
  # earthquakes: rings, the newest three named
  - type: geo_locations
    id: quakes
    object: earth
    source: sample_earthquakes
    shape: rings
    color: var(--lcars-orange)
    size: 16
    label: true
    labels: 3
```

::: details More about geo_locations
- **The sources on this page are samples.** With your own Home Assistant, use the source name of your integration. To find it, open one of its entities in Developer tools and read its `source` attribute.
- **LCARdS contacts no provider.** It draws the entities your integrations hold, so what you see is what they report, as often as they report it.
- **The time of an event** is the entity's `publication_date`, `time` or `from_date` attribute when it has one, else the moment the entity last changed.
- **Many events:** the dots are drawn as one set, so several hundred strikes cost little. `max` keeps the newest ones (1,000 at most). Labels are ordinary labels, so keep `labels` small.
- **One place of its own** (a marker shape, a card, actions) is a [point](../points) with `latlon`, not this object.
- **How many there are:** `count_key: events.count` writes the number of events to that key of the card's console, and a button's text shows it with `{console:events.count}`.
- `at`, `rotation`, `spin` and `face` do not apply: the dots stand on their object and turn with it.
:::

| Key | Type | Default | Description |
|---|---|---|---|
| `object` | string | required | The sphere or map the dots stand on (an object id) |
| `source` | string / list | every source | The `source` attribute of the geo_location entities to draw: one name or a list |
| `max` | number | `200` | The most dots drawn: the newest ones (`1` to `1000`) |
| `max_age` | number | - | Minutes a dot is drawn for. It fades as it ages. Left out or `0`: it stays until its entity is removed |
| `shape` | string | `dot` | What marks each event: `dot`, `bolt`, `rings`, `flame`, `diamond`, `triangle` or `square` |
| `size` | number | `6`, a glyph `14` | How large a mark is, px: a dot's diameter, a glyph's box (`1` to `64`) |
| `color` | colour | the theme's orange | The marks' colour, and their labels' |
| `blend` | string | `normal` | `add`: light adds up where dots overlap |
| `flash` | boolean | `true` | A dot that arrives flashes. Off under reduced motion |
| `alt` | number | `0` | Height above the surface, scene units |
| `label` | boolean | `false` | `true` labels the newest ones with their entity's name |
| `labels` | number | `12` | With `label`: how many of the newest get a label (`0` to `50`) |
| `style` | string | `tiny` | With `label`: the label style |
| `opacity` | number | `1` | Opacity of the dots, `0` to `1` |
| `count_key` | string | - | A [console](../../../core/console-state) key that gets how many events there are, so another card can say it (`{console:events.count}`) |
| `console` | string | the card's `console` | With `count_key`: the console the key belongs to |

## areas

**`type: areas` draws the outlines of an alert feed on a map or a globe: weather alert areas, coloured by how severe each alert is.**

- **Where the areas come from:** the LCARdS integration fetches the feed on your Home Assistant server, as it does weather layers. Switch the feed on in **LCARdS Config > Weather**; nothing is fetched for a feed that is off.
- **On a map** each area is an outline with a lightly filled inside, cut to the map's edge. **On a sphere** it is the outline only.
- **Colours come from your theme**, by severity: yellow, orange and red for the three steps, and the theme's secondary colour for an area without one. The three severity colours stay as they are in an [alert mode](../../../core/alert-mode), so a severe alert still reads as orange while the rest of the screen turns red or blue.
- **What shows:** warnings, watches and advisories by default. `kinds` adds statements, which cover large regions; `min_severity` leaves out the lesser ones.
- **On a timeline** an area shows while it is in force at the scene clock's time, so moving ahead shows which alerts still stand then.
- **A tap shows what an alert says:** with `select_key`, a tap selects the area under it and writes its title, area, text and end time to [console keys](../../../core/console-state), so any card can show them.

```yaml live
type: custom:lcards-astrometrics-card
height: 420
camera:
  buttons: true
  views:
    v:
      target: [0, 0, 0]
      yaw: 0
      tilt: 70
      distance: 80
objects:
  - type: map
    id: region
    latlon: [45, -84]
    span: 1600
    size: 60
  - type: areas
    object: region
    feed: alerts_canada
    label: true
```

::: details More about areas
- **The alerts on this page are samples.** With your own Home Assistant, `alerts_canada`, `alerts_germany`, `alerts_norway` and `alerts_united_states` are the alerts of those countries' weather services. A feed of your own (a GeoJSON address, added on the Weather page) has an id that starts with `user_`, and one made of an entity's alerts an id that starts with `entity_`.
- **For display only.** An alert is shown as received and can be late or missing. Follow your official weather service.
- **The feed's own line:** a [source tag](../layers#source-tags) on the card names the source and when the feed was received. It ends in UPDATE FAILED when the last fetch failed and in STALE when the feed is out of date. What is drawn may then have been changed or lifted.
- **Outlines are thinned** on the server so a tablet draws them easily: a point is left out when it moves the line by less than about 500 m.
- **Language:** a feed with more than one language follows Home Assistant's, or the choice made for the feed on the Weather page.
- **The keys a tap writes**, with `select_key: alert`: `alert.title`, `alert.area`, `alert.kind`, `alert.severity` (0 to 3), `alert.text`, `alert.until` (in words, such as "Sun 02:00"), `alert.until_time` (the same as a date and time), `alert.from_h` and `alert.until_h` (its start and end in hours from now when it was tapped, for a band on a [timeline](../../slider-card/ranges#lanes)) and `alert.id`. A text field shows one with `{console:alert.title}`. A tap on no area clears them. They belong to the display that was tapped: other displays on the same console keep their own, and a reload clears them. Where areas overlap, the most severe is taken first and the next on a second tap. Two `areas` objects, one on a globe and one on a map, can use the same `select_key`: a tap on either selects the alert on both.
- **Taking the camera to it:** while an area is selected its middle is a point of the card, `<the object's id>.selected`, and `alert.point` holds that id. A point that [stands where it stands](../points#standing-where-another-point-stands) (`latlon: { point_key: alert.point, point: <the place> }`) as a view's `target` pans the map to each alert you select and back to the place when it is put away.
- **Back and next:** a tap also writes `alert.index`, the area's place among the ones in force (1 is the most severe; with `place`, of equally severe areas the ones over that place come first). Another card that writes the key selects the area at that place, and its details are written as a tap's are: a button with `action: set-state`, `key: alert.index` and `step: 1` is NEXT, one with `step: -1` and `min: 0` is BACK. Past the last it starts again at the first, and back from the first goes to the last. With `place`, the value `place` selects the most severe area over that place, wherever it stands in the list. `{console:alert.index} / {console:alert.list.total}` says which one is shown. Removing the key (a `set-state` with `value: null`) puts the selected area away: its mark goes and its keys are cleared.
- **What it reports without a tap**, with `select_key: alert`: `alert.count`, how many areas are in force. With `place` also the ones that cover that place: `alert.place.count`, `alert.place.title` (the most severe one), `alert.place.severity` and `alert.place.until` (when it ends, in words). A text field that shows `{console:alert.place.title}` says whether the selected place has an alert. With `place` also `alert.place.from_h` and `alert.place.until_h` (when the most severe area the feed has over the place starts and ends, in hours from now: a band on a timeline, which stays where it is while the timeline is moved to a time the alert is not in force). The first 24 areas in force are also written as a list, in the order `alert.index` counts: `alert.list.count`, `alert.list.total` (how many areas it is the first of), `alert.list.more` (how many of them it leaves out, for a line such as `{console:alert.list.more} MORE`), and for each row `alert.list.<n>.title`, `alert.list.<n>.where` (its area and when it ends), `alert.list.<n>.severity` (0 to 3, the colour), `alert.list.<n>.level` (the source's own word for it, such as `yellow` or `Severe`; no value when it has none) and `alert.list.<n>.over` (it covers the place). A card for each row that writes `alert.index: <n>` on a tap makes a list of alerts.
- **Counts that are not known** have no value, so they are not taken for a 0: those of a feed that has never been received, and every count while the card's time is before now, because past alerts are not recorded. `alert.waiting` is how many alerts the feeds have announced whose outlines have not arrived yet: those are in no count and not on the map.
- **A list of what is on the map:** `list: in_view` keeps the list, and the steps through it, to the areas on the part of the map in view. It follows the map as it is moved or zoomed, and stands still while an area is selected, so BACK and NEXT keep their order. While a globe shows, the list has every area. `alert.count` counts every area in force either way. Set it on one of the objects that share the `select_key`.
- **Several feeds as one list:** `areas` objects with the same `select_key` (and console) are one list, one count and one selection, whichever feed each draws. Give each feed its own object. `alert.feeds.<feed>.count` is how many of the areas in force are that feed's, `alert.feeds.<feed>.enabled` whether it is switched on on the Weather page, and `alert.list.<n>.source` and `alert.source` say whose an area is. A feed that is switched off adds nothing.
- **By severity or by feed:** the list starts with the most severe areas (red, then orange, then yellow, by each feed's own level), and of equally severe ones those over the place come first. An area over the place that would be past the 24 rows takes one of the last. A card that sets the key `alert.order` to `feed` groups it by feed instead; `severity`, or no value, is the usual order. The 24 rows are then shared out, so a feed with hundreds of areas leaves room for the others, and `alert.list.<n>.first` is true on each feed's first row. `alert.index` counts in the order shown.
- **One feed's list:** a card that sets the key `alert.feed` to a feed's id (as in `alert.feeds.<feed>`) keeps the list, and the steps through it, to that feed's areas, wherever the map looks. `alert.list.total` is then how many it has; `alert.count` still counts every area in force. No value, or a feed that no object draws, is every feed. A tap on an area of another feed removes the key.
- **Every feed at once:** `feed: enabled` draws every feed that is switched on on the Weather page, and follows them as they are added and switched. `exclude` names the feeds to leave out, such as those with an object of their own. Its keys are `alert.feeds.enabled.count` and `alert.feeds.enabled.enabled`.
- **An alert with no outline** (from an entity) speaks for one place. It is drawn as a dashed ring round that place, in the colour of its severity: dashed, because it is not where the alert ends. It counts as over any place within 10 km, and `alert.list.<n>.where` says "no outline". Selecting it takes the camera to the place.
- **Every alert over the place, on a timeline:** with `place`, `alert.place.list.<n>.title`, `.severity`, `.from_h` and `.until_h` are the areas the feeds have over it, in force or still to come, the most severe first (at most 8). Use one [band](../../slider-card/ranges#lanes) for each.
- **A row of places:** `places` names several places at once, each a name of your own with the id of a point. Each gets `alert.places.<name>.count` (how many areas in force cover it) and `alert.places.<name>.severity` (of the most severe one), so a button for each place can show which ones have an alert, whichever is selected.
- **A feed without alerts** works too: any GeoJSON polygons are drawn in `color`.
- `at`, `rotation`, `spin` and `face` do not apply: the areas lie on their object and turn with it.
:::

| Key | Type | Default | Description |
|---|---|---|---|
| `object` | string | required | The map or sphere the areas are drawn on (an object id) |
| `feed` | string | required | The alert feed, by its id on the Weather page: `alerts_canada`, `alerts_germany`, `alerts_norway`, `alerts_united_states`, a feed of your own (`user_...`), the alerts of an entity (`entity_...`), or `enabled`: every feed that is switched on |
| `exclude` | list | - | With `feed: enabled`: the ids of feeds not to draw |
| `kinds` | list | `[warning, watch, advisory]` | The kinds of area drawn: `warning`, `watch`, `advisory`, `statement` |
| `min_severity` | number | `0` | Draw only areas of at least this severity: `1` yellow, `2` orange, `3` red |
| `color` | colour | theme secondary | The colour of an area without a severity. With no `colors`, it paints every area |
| `colors` | object | theme yellow, orange, red | The colour of each severity step |
| `colors.yellow` | colour | theme yellow | Severity 1: a yellow alert, or "moderate" in a feed that uses words |
| `colors.orange` | colour | theme orange | Severity 2: an orange alert, or "severe" |
| `colors.red` | colour | theme red | Severity 3: a red alert, or "extreme" |
| `fill` | number | `0.15` | How strong the inside is on a map, `0` to `1`; `0` for outlines only |
| `select_key` | string | - | Makes areas tappable: the tapped area's details are written to console keys under this name |
| `console` | string | the card's `console` | With `select_key`: the console the keys belong to |
| `list` | string | `all` | With `select_key`: which areas the list and `<key>.index` go through: `all` in force, or `in_view`: while a map shows, those on the part of it in view |
| `place` | object | - | With `select_key`: a place to report on, so a card can say whether it has an alert |
| `places` | object | - | With `select_key`: several places to count the areas for, each a name of your own (lower-case letters, digits, `_` and `-`) with the id of a point that has a `latlon` of its own |
| `place.point` | string | - | The id of the point (it needs a `latlon` of its own). With `point_key`: the point used while the key has no value |
| `place.point_key` | string | - | A console key whose value is the id of the point (the selected place) |
| `place.console` | string | the card's `console` | The console that key belongs to |
| `label` | boolean | `false` | `true` names each area, such as WIND WARNING or SNOW SQUALL WATCH. Close areas under the same alert share one name, and get one each as you zoom in; a different alert always has its own |
| `labels` | number | `200` | With `label`: how many areas get a name, the most severe first (`0` to `200`) |
| `style` | string | `tiny` | With `label`: the label style |
| `opacity` | number | `1` | Opacity of the whole object, `0` to `1` |
