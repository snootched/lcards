---
description: "Borg assimilation: an LCARdS Easter egg that turns every dashboard Borg green, swaps the font, plays a full-screen assimilation intro and keeps screen effects until you restore it."
moved_anchors:
  home-assistant-services: /core/borg-actions
  lcards-borg-assimilate: /core/borg-actions#lcards-borg-assimilate
  lcards-borg-deassimilate: /core/borg-actions#lcards-borg-deassimilate
  targeting: /core/borg-actions#targeting
  intro-canvas-params-borg-assimilation-effect: /core/borg#intro-canvas
  performance: /core/borg#intro-canvas
  notes: /core/borg#sequence-of-events
---

# Borg Assimilation

**Borg assimilation is an LCARdS Easter egg that takes over the whole dashboard: Borg colours, a Borg font, a full-screen assimilation and lingering screen effects, until you restore it.** Start it from an automation, a dashboard button or the browser console.

- **Colours:** the palette shifts toward Borg yellow-green (hue 110°), slightly desaturated and darker. `paletteHue` picks another hue.
- **Font:** LCARS text switches to the `lcards_borg` typeface.
- **Intro:** one of three [scenes](#scenes). In the default one, injection sites appear with a breathing glow and grow tendrils, an assimilation front spreads out and overruns the screen with Borg circuitry, a Borg cube emerges at the centre and bursts of signal corruption tear the picture. It stays until someone clicks the screen, or until a timeout.
- **After the intro:** screen effects stay on (by default a light glitch, a green tint and a saturation boost) until the dashboard is restored. Restoring plays a short glitch, then puts the colours, font and screen back.

::: tip Try it
The buttons in the [Quick start](#quick-start) assimilate this page and restore it. In the LCARdS Config Panel, the **Connectivity** tab's **Resistance is Futile** display style runs the assimilation when the connection to Home Assistant is lost; **Simulate Disconnect** shows it.
:::

| Page | Covers |
|------|--------|
| [Borg Actions](/core/borg-actions) | `lcards.borg_assimilate` and `lcards.borg_deassimilate`: every field, examples and targeting |
| [Screen Effects](/core/effects/screen-effects#preset-reference) | The presets the intro, persistent and outro layers can use |

## Quick start

**The `lcards.borg_assimilate` action assimilates every connected browser, and `lcards.borg_deassimilate` restores them.** On this page the two buttons below run it here only.

- Clicking anywhere on the screen ends the intro; the screen effects after it stay until you restore. On this site a **Restore the page** button shows at the bottom of the screen while it lasts, and Esc does the same.
- The assimilation is not stored: a page reload, or a browser opened later, shows the normal dashboard.

```yaml live
# Assimilates this page; the intro ends after 10 seconds or on a click
type: custom:lcards-button
preset: lozenge
text:
  name:
    content: ASSIMILATE
    show: true
style:
  card:
    color:
      background:
        default: var(--lcars-green)
tap_action:
  action: perform-action
  perform_action: lcards.borg_assimilate
  data:
    intro_duration: 10000
```

```yaml live
# Restores this page
type: custom:lcards-button
preset: lozenge
text:
  name:
    content: RESTORE
    show: true
tap_action:
  action: perform-action
  perform_action: lcards.borg_deassimilate
```

From an automation or a script (not live here):

```yaml
action: lcards.borg_assimilate
```

From the browser console:

```js
window.lcards.borg.assimilate()     // window.lcards.alert.borg() does the same
window.lcards.borg.status           // true while assimilated
window.lcards.borg.deassimilate()
```

## Scenes

**The intro comes in three scenes: the tendrils (the default), the assault and the Queen.** `scene` picks one; every scene shares the colours, the font, the sound and the effects that stay after it.

- **`tendrils`:** injection sites grow tendrils across the screen and a Borg cube emerges. Its settings are [intro.canvas](#intro-canvas).
- **`assault`:** a Borg cube looms over the dashboard and takes it apart section by section. See [Assault](#assault).
- **`queen`:** the Borg Queen is lowered in on cables and docks her spine into the dashboard. See [Queen](#queen).
- The assault and the Queen need WebGL2. In a browser without it the tendrils play instead, in their [classic](#classic-intro) form.

```yaml live
# The assault on this page; ends after 40 seconds or on a click
type: custom:lcards-button
preset: lozenge
text:
  name:
    content: ASSAULT
    show: true
style:
  card:
    color:
      background:
        default: var(--lcars-green)
tap_action:
  action: perform-action
  perform_action: lcards.borg_assimilate
  data:
    scene: assault
    intro_duration: 40000
```

```yaml live
# The Queen on this page; ends after 30 seconds or on a click
type: custom:lcards-button
preset: lozenge
text:
  name:
    content: QUEEN
    show: true
style:
  card:
    color:
      background:
        default: var(--lcars-green)
tap_action:
  action: perform-action
  perform_action: lcards.borg_assimilate
  data:
    scene: queen
    intro_duration: 30000
```

While this page is assimilated, a **Restore the page** button shows at the bottom of the screen (or press Esc). From the browser console:

```js
window.lcards.borg.assimilate({ intro: { canvas: { scene: 'assault' } } })
```

::: details More about scenes
- **Where `scene` goes:** in the [actions](/core/borg-actions#lcards-borg-assimilate) it is a field of its own, and so are each scene's settings, in snake_case (`alcove_count`, `dock_depth`). In the console API and under `intro_layers` they go in `canvas`, in camelCase.
- **Connection lost:** the Config Panel's **Connectivity** tab picks the scene for the **Resistance is Futile** display style. LCARdS loads the scene and its models while Home Assistant is reachable, so they play when it is not.
- **Reduced motion:** with reduced motion set on the device, each scene draws its finished picture once and holds it.
- **A resize:** when the screen changes size (a rotated tablet, the sidebar), the assault finds the cards again and carries on, and the Queen's alcoves are laid out again for the new shape.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `scene` | string | `tendrils` | `tendrils`, `assault` or `queen` |
| `color` | string | `var(--lcars-martian)` | Every scene: the main colour (tendrils, dashboard pieces, alcoves): any CSS colour, variable or LCARdS colour expression |
| `glowColor` | string | `var(--lcards-yellow)` | Every scene: beams, glows and lamps |
| `seed` | number | - | Every scene: a number gives the same layout every time |

## Assault

**In the assault a Borg cube arrives over the dashboard and takes it apart: it cuts sections out and pulls them in, or blows them to debris, until the screen is gone.** The sections are your cards, so each shot lands on something real.

- With `attack: cut` a cutting beam traces a section's outline, then a tractor beam lifts the section out and draws it into the cube. With `attack: blast` a bolt hits it, a ragged hole burns outward and the pieces spin away off the screen.
- By default the cube takes every section, faster and faster, and then the ending plays. With `extent: part` it takes a share of the sections (`portion`) and leaves the rest standing, with the holes open.
- The pieces that leave are drawn over the page: pieces of LCARS interface in your dashboard's own colours, with edges still molten from the cut. A piece the tractor beam takes is assimilated on its way in, Borg circuitry spreading over it from the side the beam holds. `pieces: plating` shows the dark plating behind a console instead. Your cards are untouched, and are back when the dashboard is restored.

```yaml
# From an automation: weapons fire, Borg circuitry behind the holes and over everything at the end
action: lcards.borg_assimilate
data:
  scene: assault
  attack: blast
  backdrop: lattice
  ending: lattice
```

```js
// From the browser console: a sphere cuts out a third of the dashboard, slowly
window.lcards.borg.assimilate({
  intro: {
    canvas: {
      scene: 'assault',
      src: 'builtin:borg_sphere',
      extent: 'part',
      portion: 30,
      interval: 2000,
    },
  },
})
```

::: details More about the assault
- **What counts as a section:** every card on the screen. A card that holds other cards (a stack, a layout card) is skipped in favour of the cards inside it, a large card is split into several sections, and very small cards are left alone. A page with no cards (the Config Panel) gets rectangles of mixed sizes, like a dashboard's; settings cards and panel sections count as cards.
- **Behind the cube:** sections the cube sits in front of are not targets; the ending takes them with the rest.
- **Slow tablets:** the scene shades only the holes, pieces and beams, so it is light until the ending, which covers the whole screen. `backdrop: black` and `ending: none` are the lightest settings.
- **The ship:** the scene is posed for the cube and the sphere, so `src` takes only those two; anything else plays the cube. When the model cannot load, the attack still plays, without it.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `attack` | string | `cut` | `cut` (cutting beam and tractor beam), `blast` (weapons fire and debris) or `mixed` (each section gets one or the other) |
| `extent` | string | `whole` | `whole` takes every section, then the ending plays; `part` takes a share of them and leaves the rest |
| `portion` | number | `50` | With `extent: part`: the percent of the sections taken, 10 to 90 (at least one section, never all) |
| `interval` | number | `1000` | Milliseconds between the first shots, 250 to 5000. They come faster as the attack goes on, down to a third of this |
| `backdrop` | string | `mixed` | What shows where a section has gone: `mixed` (stars and drifting gas), `stars`, `gas`, `lattice` (Borg circuitry) or `black` |
| `ending` | string | `space` | With `extent: whole`, once every section has gone: `space` sweeps the rest away and leaves the cube over the backdrop, `lattice` grows Borg circuitry over everything, `none` leaves the holes as they are |
| `src` | string | `builtin:borg_cube` | The ship that attacks: `builtin:borg_cube` or `builtin:borg_sphere` |
| `pieces` | string | `interface` | What the pieces that come away show: `interface` (LCARS panels in the dashboard's colours) or `plating` (the back of a console) |

## Queen

**In the Queen scene the Borg Queen is lowered in on cables and docks her spine into the dashboard; tendrils spread from where she docks and alcoves open beside her.** Locutus of Borg stands in the largest alcove.

- You get exactly `alcoveCount` drone alcoves, each holding a drone, as large as that many allow: more alcoves are smaller. They stand down one side of her, with one tall alcove for Locutus on the other; with `locutus: false` the drones take both sides. On a portrait screen they stand in a row under her.
- `dockDepth` sets how much of her spine goes in, and `dockHold` stops it swaying where it enters, so it reads as plugged in.
- Docking into the dashboard is LCARdS's own idea. On screen she is lowered into a body, which the model does not have.

```yaml
# From an automation: drones on both sides, the spine deep in the dashboard
action: lcards.borg_assimilate
data:
  scene: queen
  locutus: false
  dock_depth: 0.7
```

```js
// The same from the browser console
window.lcards.borg.assimilate({
  intro: {
    canvas: {
      scene: 'queen',
      locutus: false,
      dockDepth: 0.7,
    },
  },
})
```

::: details More about the Queen
- **Narrow screens:** on a portrait screen the alcoves move under her socket. Locutus is left out where his alcove would be too narrow to read, and the drones take his room.
- **Slow tablets:** the Queen and Locutus are two 3D models drawn at once. `locutus: false` leaves one.
- **The models:** the Borg Queen is by P3nT4gR4m and Locutus of Borg by mtrefurt19, both from Sketchfab under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [Credits](/credits).
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `alcoveCount` | number | `8` | Drone alcoves, 0 to 12: exactly that many, sized to fit (Locutus's alcove is extra) |
| `locutus` | boolean | `true` | Locutus of Borg in a tall alcove of his own; `false` gives the drones both sides |
| `tendrilCount` | number | `12` | Tendrils spreading from where she docks, 0 to 24 |
| `dockDepth` | number | `0.4` | How much of her spine goes into the dashboard, 0 (the tip only touches) to 0.8 |
| `dockHold` | boolean | `true` | Once docked, the spine holds still where it enters the dashboard |

## Sequence of events

**Assimilation changes the colours and the font first, plays the intro until it is dismissed, then applies the persistent layers.** Restoring plays the outro, then reverts everything.

When assimilation starts:

1. The `borg_assimilate` sound plays (or the `sound` option's sound), and the palette starts shifting to Borg colours with the `transitionStyle` transition.
2. The `lcards_borg` font loads and replaces the LCARS font, at the same time (skipped with `fontSwap: false`).
3. The intro layers show: the [scene](#scenes) on the canvas slot, with the intro's `backdrop` and `color` layers behind and over it.
4. The intro stays until someone clicks anywhere on the screen, or until `duration` ms have passed.
5. All intro layers are cleared, and the persistent layers are applied. They stay until the dashboard is restored.

When it is restored:

1. If the intro is still showing, it ends at once, without a click.
2. The `borg_deassimilate` sound plays (or the `sound` option's sound), and the outro layers show (skipped with `withOutro: false`).
3. After the longest `duration` in the outro layers, and at least 1200 ms, the palette goes back to the alert mode that was active before the assimilation, with the `revertTransitionStyle` transition.
4. The Borg font is removed (if it was swapped in) and every screen effect is cleared.

::: details More about the sequence
- **Twice in a row:** starting an assimilation while one is running, or restoring when nothing is assimilated, does nothing (a warning is logged). The alert mode to go back to is the one from before the first start.
- **The alert mode afterwards:** restoring returns the colours to the alert mode that was active when the assimilation started (red alert stays red alert). It is `green_alert` when that mode is unknown or was itself a Borg alert. The `input_select.lcards_alert_mode` helper is never changed by the Borg.
- **Clicks during the intro:** the intro takes every click until it is dismissed; after it, the dashboard works normally under the persistent layers.
- **All screen effects:** restoring clears every screen effect, including one started separately with `lcards.trigger_effect`.
- **The font:** the Borg typeface replaces `--lcars-font` and `--lcars-fallback-font`, so text in another font keeps it.
- **Palette hue:** a custom `paletteHue` lasts for that assimilation only; restoring resets it.
:::

## intro.canvas

**`intro.canvas` sets up the assimilation intro itself. For the tendril scene that is how many injection sites, how many tendrils, their colours, the cube and the signal corruption.** The canvas slot always plays one of the [scenes](#scenes) during the intro; a `preset` given here is ignored unless it is a scene's own. The [assault](#assault) and the [Queen](#queen) have their own keys.

- The WebGL intro (the default) runs on the graphics card in a worker, so the dashboard stays responsive. Browsers without WebGL2 play the [classic intro](#classic-intro).
- With the WebGL intro, `particleCount` sets the light pulses travelling along each tendril.
- In the [actions](/core/borg-actions#lcards-borg-assimilate) these keys are flat fields in snake_case (`site_count`, `tendrils_per_site`, ...), or go under `intro_layers.canvas` in either spelling.
- On a slow wall tablet, lower `corruption`, use the classic cube, a [model](#a-3d-model-in-place-of-the-cube) or no cube, or play the classic intro. The detailed cube is the heaviest part of the WebGL intro.

```yaml
# From an automation: a denser intro, no cube
action: lcards.borg_assimilate
data:
  intro_layers:
    canvas:
      siteCount: 12
      tendrilsPerSite: 10
      tendrilLength: 800
      particleCount: 3
      cube: false
      seed: 7
```

```js
// The same from the browser console
window.lcards.borg.assimilate({
  intro: {
    canvas: {
      siteCount: 12,
      tendrilsPerSite: 10,
      tendrilLength: 800,
      particleCount: 3,
      cube: false,
      seed: 7,
    },
  },
})
```

::: details More about the intro
- **Reduced motion:** with reduced motion set on the device, the intro draws its finished picture once, with no flicker, tearing or movement.
- **No OffscreenCanvas:** in a browser without OffscreenCanvas and Web Workers the intro canvas draws nothing; the intro's backdrop and colour layers still show and the screen still waits for a click or the `duration`.
- **On its own:** the `borg-assimilation` effect can also run without the rest of the assimilation, through `lcards.trigger_effect`; see [Screen Effects](/core/effects/screen-effects#borg-assimilation). Played that way it starts from its own defaults (7 sites, 8 tendrils per site, green colours).
- **Frame rate:** with the console at debug level (`window.lcards.setGlobalLogLevel('debug')`) the WebGL intro logs its frame rate.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `siteCount` | number | `8` | Injection sites on the screen, 1 to 20 |
| `tendrilsPerSite` | number | `5` | Tendrils grown from each injection site, 1 to 24 (1 to 20 as the actions' flat `tendrils_per_site`) |
| `tendrilLength` | number | `600` | Longest tendril reach in pixels, 100 to 1200 |
| `particleCount` | number | `2` | Nano-probe particles (WebGL: light pulses) travelling each tendril, 0 to 6; `0` turns them off |
| `color` | string | `var(--lcars-martian)` | Tendril and injection site colour: any CSS colour, variable or LCARdS colour expression |
| `glowColor` | string | `var(--lcards-yellow)` | Glow at each injection site and around the particles |
| `renderer` | string | `auto` | `auto` and `webgl` play the WebGL intro where the browser supports WebGL2; `canvas` plays the classic intro |
| `cube` | boolean | `true` | WebGL intro: a rotating Borg cube emerges at the centre; `false` leaves it out |
| `cubeStyle` | string | `detailed` | WebGL intro: `detailed` is a solid cube, corner first, covered in machinery with a rail lattice, pulsing glows and a soft halo; `classic` is the lighter glowing wireframe cube; `model` shows a [3D model](#a-3d-model-in-place-of-the-cube) instead |
| `src` | string | `builtin:borg_cube` | With `cubeStyle: model`: the model, a built-in one (`builtin:<key>`), a `/local/...` file, a URL or a `media-source://` file |
| `corruption` | number | `0.5` | WebGL intro: strength of the signal corruption bursts (block displacement, scanline tearing, colour fringing), 0 to 1; `0` turns them off |
| `overrun` | number | `0.65` | WebGL intro: how dark the screen gets behind the assimilation front, 0 to 1; `0` draws only the circuitry over the dashboard |
| `seed` | number | - | WebGL intro: a number gives the same layout every time |

### A 3D model in place of the cube

**Set `cubeStyle: model` to show a textured 3D model where the cube would be: the Borg cube of The Next Generation, a Borg sphere, the Borg Queen, or a model of your own.** It emerges and turns like the cube, over the tendrils and circuitry.

- Without `src` the model is the built-in Borg cube. The Borg Queen faces the screen and sways, and her spine and cables move in slow waves.
- `src` takes the same files as an astrometrics [model](/cards/astrometrics/objects/ships): any built-in model, a `.glb` file in `/config/www` (`/local/...`), a URL, or a file in the media browser's LCARdS, My models folder.
- A model costs about what the classic cube does to draw, much less than the detailed cube, so it also suits a wall tablet.
- If the file cannot be loaded, the intro draws the detailed cube instead.

```yaml
# From an automation: the Borg Queen in place of the cube
action: lcards.borg_assimilate
data:
  cube: model
  src: builtin:borg_queen
```

```js
// The same from the browser console
window.lcards.borg.assimilate({
  intro: {
    canvas: {
      cubeStyle: 'model',
      src: 'builtin:borg_queen',
    },
  },
})
```

::: details More about models
- **Built-in Borg models:** the Borg cube and the Borg sphere are by Crusty Bread, the Borg Queen by P3nT4gR4m and Locutus of Borg by mtrefurt19, all from Sketchfab under the [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) licence; LCARdS ships them with smaller textures, animates the Queen's spine and cables, and reduces the Locutus model to about 70,000 triangles. See [Credits](/credits).
- **Your own model:** the model is fitted to the cube's size and turned like it. A file with Draco compression cannot be read; [Your Own Models](/cards/astrometrics/models#make-it-light) explains how to make a file light.
- **The connection overlay:** in Borg mode the overlay loads the model while Home Assistant is reachable, so the intro still has it when the connection is lost.
- **Reduced motion:** the model shows fully out and holds still.
- **No WebGL:** the classic intro has no cube or model.
:::

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `cubeStyle` | string | `detailed` | `model` shows the model in place of the cube |
| `src` | string | `builtin:borg_cube` | The model: `builtin:borg_cube`, `builtin:borg_sphere`, `builtin:borg_queen`, any other built-in model, a `/local/...` file, a URL or a `media-source://` file |

### Classic intro

**The classic intro is the original Canvas2D animation: signal flicker, injection sites, Bézier tendrils with nano-probe particles and bridges between them.** Set `renderer: canvas` to play it; every `intro.canvas` key above except the WebGL ones applies.

- In the Config Panel, pick **Simple (flat)** under Renderer in the Borg canvas effect.

```yaml
# From an automation
action: lcards.borg_assimilate
data:
  renderer: canvas
```

```js
// From the browser console
window.lcards.borg.assimilate({ intro: { canvas: { renderer: 'canvas' } } })
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `renderer` | string | `auto` | `canvas` plays the classic intro; `auto` and `webgl` play the WebGL intro where the browser supports WebGL2 |

## Layers format

**The intro, the persistent layers and the outro each take a layers map: one entry per screen effect slot, each with a `preset` and that preset's settings.** It is the same format as `lcards.trigger_effect`.

- The slots are `canvas`, `backdrop` and `color`; other names are ignored, and so is a slot without a `preset` (except `intro.canvas`, which never takes one).
- `intro` is merged with the defaults slot by slot: give `backdrop` and you replace the default intro backdrop, while the default `color` layer stays. A slot with no `preset` (for example `backdrop: {}`) turns that default layer off.
- `persistentLayers` and `outroLayers` replace their defaults entirely. An empty map (`persistentLayers: {}`) leaves no effects after the intro.
- [Screen Effects](/core/effects/screen-effects#preset-reference) lists every preset and its settings. The ones most used here are `scanlines`, `glitch` and `static` (canvas), `color-tint` and `vignette` (color) and `blur` and `saturate` (backdrop).

```yaml
# From an automation: blurred intro, then scanlines and a green tint
action: lcards.borg_assimilate
data:
  intro_layers:
    backdrop:
      preset: blur
      amount: 6px
  persistent_layers:
    canvas:
      preset: scanlines
      lineHeight: 3
      opacity: 0.2
      scroll: 2
    color:
      preset: color-tint
      color: alpha(var(--lcars-green), 0.12)
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `intro.canvas` | map | see [intro.canvas](#intro-canvas) | The `borg-assimilation` effect's settings; no `preset` |
| `intro.backdrop` | map | `saturate`, `amount: 200%` | A layer behind the intro; cleared when the intro ends |
| `intro.color` | map | `color-tint`, `color: rgba(0,60,0,0.25)` | A colour layer over the intro; cleared when the intro ends |
| `persistentLayers.canvas` | map | `glitch`, `intensity: 0.08`, `maxShift: 400`, `bandHeight: 3`, `fps: 20` | Canvas layer kept after the intro |
| `persistentLayers.color` | map | `color-tint`, `color: rgba(0, 60, 0, 0.10)` | Colour layer kept after the intro |
| `persistentLayers.backdrop` | map | `saturate`, `amount: 200%` | Backdrop layer kept after the intro |
| `outroLayers.canvas` | map | `glitch`, `duration: 1200`, `intensity: 0.4`, `opacity: 0.7` | The outro; any outro layer's `duration` sets how long the outro plays, at least 1200 ms |

## Console API

**`window.lcards.borg.assimilate(opts)` and `window.lcards.borg.deassimilate(opts)` run the Borg from the browser console, with the same options as the actions in camelCase.** Open the developer tools (F12) on any LCARdS dashboard.

- `window.lcards.borg.status` is `true` while assimilated.
- The console calls affect this browser only.

```js
// Blue instead of Borg green, auto-dismiss after 10 seconds, keep the font
window.lcards.borg.assimilate({
  duration: 10000,
  paletteHue: 240,
  fontSwap: false,
  transitionStyle: 'fade_only',
})

// Restore at once, with no outro
window.lcards.borg.deassimilate({ withOutro: false })
```

### assimilate(opts?) options

**The options of `assimilate()`: the intro's timeout and transition, the layers, the hue, the font and the sound.** As an action, the same options have snake_case names; [Borg Actions](/core/borg-actions#lcards-borg-assimilate) has them all.

```yaml
# The action equivalent of the console call above
action: lcards.borg_assimilate
data:
  intro_duration: 10000
  font_swap: false
  transition_style: fade_only
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `duration` | number | `0` | Ends the intro after this many ms; `0` waits for a click. A click still ends it earlier |
| `transitionStyle` | string | `blur_fade` | Palette transition: `blur_fade`, `flash`, `fade_only` or `off` |
| `intro` | map | see [Layers format](#layers-format) | Intro layers, merged slot by slot with the defaults |
| `persistentLayers` | map | see [Layers format](#layers-format) | Layers kept after the intro; `{}` for none |
| `paletteHue` | number | `110` | The hue (0 to 359) the palette shifts toward: `110` is Borg yellow-green, `240` blue, `0` red. As an action: `palette_hue` |
| `fontSwap` | boolean | `true` | `false` keeps the dashboard font; everything else still runs |
| `sound` | string | the `borg_assimilate` [sound event](#sounds) | A sound for this call: a file URL (`/local/sounds/borg.mp3`), a media library id (`media-source://...`) or a sound asset key; `none` plays nothing |

### deassimilate(opts?) options

**The options of `deassimilate()`: whether to play the outro, its layers, the transition back and the sound.**

```yaml
# From an automation: a shorter, stronger outro
action: lcards.borg_deassimilate
data:
  outro_layers:
    canvas:
      preset: glitch
      duration: 800
      intensity: 0.6
  revert_transition_style: fade_only
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `withOutro` | boolean | `true` | `false` restores at once, with no outro and no wait |
| `outroLayers` | map | see [Layers format](#layers-format) | Outro layers, replacing the default glitch; the longest `duration` in them sets the wait, at least 1200 ms. See [glitch](/core/effects/screen-effects#glitch) |
| `revertTransitionStyle` | string | `fade_only` | Palette transition back to normal: `fade_only`, `flash`, `blur_fade` or `off` |
| `sound` | string | the `borg_deassimilate` [sound event](#sounds) | A sound for this call, as for `assimilate()` |

## Sounds

**Assimilation and restoring each fire a sound event, Borg assimilation (`borg_assimilate`) and Borg deassimilation (`borg_deassimilate`), in the Alerts category.** LCARdS ships no Borg audio, so both are silent until you give them a sound.

- **Config Panel:** in the **Sounds** tab's overrides, pick a file for the two Borg rows from the Home Assistant media library.
- **Your own sound scheme** (saved from the Config Panel, or a pack's `sound_schemes`): map the events to a sound asset key, a media library id or a URL. A file in the `www` folder of your Home Assistant configuration is served under `/local/`.
- **One call:** the `sound` option (console) or field (action) plays a sound for that call only; `none` keeps it silent.
- The Alerts switch and the master sound switch apply to all three.

```yaml
# In a sound scheme
borg_assimilate: /local/sounds/borg.mp3
borg_deassimilate: /local/sounds/borg-restore.mp3
```

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `borg_assimilate` | sound | silent | Plays as assimilation starts |
| `borg_deassimilate` | sound | silent | Plays as restoring starts |
