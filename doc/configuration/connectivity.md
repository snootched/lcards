---
description: "The LCARdS connection overlay: a full-screen screen shown when a browser loses its connection to Home Assistant, as styled text, any card or the Borg assimilation, over effect layers you choose, set for everyone, one user or one device."
moved_anchors:
  messages: /configuration/connectivity#overlay
  reload-controls: /configuration/connectivity#more-actions
  screen-overlay: /configuration/connectivity#overlay
  general: /configuration/connectivity#behaviour
  effect-layers: /configuration/connectivity#effects
  test-controls: /configuration/connectivity#the-bar-at-the-bottom
  broadcast-buttons: /configuration/connectivity#more-actions
---

# Connection Overlay

**The connection overlay covers the screen when a browser loses its connection to Home Assistant, and takes itself away when the connection is back.** On a wall tablet or kiosk you see at once that the dashboard is offline, instead of a screen quietly going stale.

- It is set up in the **Connectivity** tab of **LCARdS Config**, and is off until you turn it on.
- It can show styled text, any card, or the [Borg assimilation](/core/borg), over animated effect layers.
- Settings can be the same everywhere, or differ for one user or one device.

::: tip Try it
**Simulate disconnect**, in the bar at the bottom of the tab, shows the overlay with your current settings, saved or not, while the dashboard keeps running.
:::

---

## How it works

**LCARdS watches each browser's connection to Home Assistant and shows the overlay when it drops.**

- After a drop it waits for the [disconnect tolerance](#behaviour) (2.5 seconds by default) before showing the overlay, so short blips during a restart or a network handover pass unseen.
- When the connection is back, and has held for a second, the overlay goes. A short **Connection Restored** message can show first.
- The overlay covers everything on the page, Home Assistant's own sidebar and header included. It does not wait for the alert mode: during an alert it shows over the alert overlay, and its effect layers take the place of the alert's.

---

## Setting up

**Open LCARdS Config > Connectivity, turn on Enable connection overlay, change the settings, and click Save.**

- Pick the [scope](#scope-and-per-device-overrides) first (Global, User or Device), next to the **Enable connection overlay** switch: **Save** writes to that one.
- The settings are in three tabs: [Overlay](#overlay) (what shows), [Effects](#effects) (the full-screen effects with it) and [Behaviour](#behaviour) (when it shows, and closing it).
- Nothing is live until you save. The [bar at the bottom](#the-bar-at-the-bottom) stays in view: it says when there are unsaved changes, and holds **Discard** and **Save**.

---

## Overlay

**What the overlay shows when the connection is lost, and when it comes back.**

### Display style

**The display style picks one of three kinds of overlay, each shown as a picture of what it looks like.** Click one; its settings show under it.

- **Simple text:** styled text over the effect layers. See [Simple text mode](#simple-text-mode).
- **Custom card:** any Home Assistant card, centred or placed where you like. See [Custom card mode](#custom-card-mode).
- **Resistance is Futile:** the Borg assimilation runs instead of an overlay. See [Borg mode](#borg-mode).
- The tiles also work from the keyboard: the arrow keys move between them.

### Simple text mode

**Styled text, with its own font, size and colour, for the lost and the restored message.**

#### Connection Lost

| Setting | Default | Description |
|---------|---------|-------------|
| **Message text** | `Connection Lost` | The text shown while disconnected |
| **Text colour** | `var(--error-color)` | Any CSS colour, CSS variable or theme token |
| **Font** | `Antonio` | Pick from the font list, or type a font name |
| **Size** | `42` px | Font size, `1` to `200` px |
| **Weight** | `400` | CSS font weight: `400`, `700`, `bold`, `lighter` ... |
| **Transform** | UPPERCASE | **UPPERCASE**, **Title Case** or **None** |

#### Connection Restored

**A short message when the connection is back, which goes by itself.**

| Setting | Default | Description |
|---------|---------|-------------|
| **Show when the connection returns** | on | Show the message on reconnect. Off: the overlay just goes |
| **Message text** | `Connection Established` | The text shown on reconnect |
| **Text colour** | `var(--primary-color)` | Any CSS colour, CSS variable or theme token |
| **Font**, **Size**, **Weight**, **Transform** | as for Connection Lost | Set separately from the lost message |
| **Auto-dismiss after (seconds)** | `3` | How long the message stays, `1` to `30` seconds |

The restored message shows only when the overlay itself was shown: a drop shorter than the tolerance shows neither.

### Custom card mode

**Any Home Assistant card as the disconnect screen: an LCARdS button, a picture, a markdown card, a whole stack.** Paste its YAML into the editor; it shows over the effect layers.

- Grids and stacks may need a width and height: CSS units such as `400px`, `30vw` or `auto`.

```yaml live
# A card to paste into Connection Lost Card
type: custom:lcards-button
preset: lozenge
text:
  name:
    content: NO SIGNAL
    show: true
style:
  card:
    color:
      background: var(--lcars-alert-red)
```

#### Connection Lost Card

| Setting | Default | Description |
|---------|---------|-------------|
| **YAML editor** | empty | The card's YAML, as in a dashboard |
| **Position** | centre | Where the card sits: one of nine places, from top left to bottom right |
| **Width** | `auto` | CSS width: `400px`, `40vw`, `auto` |
| **Height** | `auto` | CSS height: `300px`, `30vh`, `auto` |

#### Connection Restored Card

| Setting | Default | Description |
|---------|---------|-------------|
| **YAML editor** | empty | A card shown on reconnect. Empty: the text reconnect message shows instead |
| **Show when the connection returns** | on | Show the card (or text) on reconnect |
| **Auto-dismiss after (seconds)** | `3` | How long it stays, `1` to `30` seconds |

### Borg mode

**Resistance is Futile: on disconnect the [Borg assimilation](/core/borg) runs instead of an overlay, and reverses when the connection is back.** The dashboard turns Borg green, its font changes, and the assimilation intro plays over it.

- The assimilation starts once the [disconnect tolerance](#behaviour) has passed, as the overlay does, so a short blip shows nothing. A click ends the intro; the Borg colours and effects stay until the connection returns, when the normal deassimilation plays.
- **Scene** picks which intro plays, as a picture tile each: the [tendrils](/core/borg#scenes), the [assault](/core/borg#assault) or the [Queen](/core/borg#queen). **Scene settings** under it holds that scene's settings.
- Messages and cards are not used. The [Effects](#effects) tab holds the assimilation's look instead: the backdrop filter, the colour tint, the palette hue and the Borg font.
- **Simulate disconnect** runs the assimilation with these settings; **Simulate reconnect** or **Clear test** reverses it.

| Setting | Tab | Default | Description |
|---------|-----|---------|-------------|
| **Scene** | Overlay | Tendrils | Which intro plays: Tendrils, Assault or Queen |
| **Scene settings** | Overlay | the scene's | The scene's own settings: for the tendrils see [intro.canvas](/core/borg#intro-canvas), for the others [Assault](/core/borg#assault) and [Queen](/core/borg#queen) |
| **Backdrop filter** | Effects | `saturate` `200%` | A filter on the dashboard during the intro, or **None (disabled)** |
| **Colour tint** | Effects | `color-tint`, a dark green | A colour over the dashboard during the intro, or **None (disabled)** |
| **Palette hue (degrees)** | Effects | `110` | The hue the dashboard colours turn toward, `0` to `359`: `0` red, `60` yellow, `110` Borg green, `180` cyan, `240` blue, `300` magenta |
| **Borg font** | Effects | on | Off: the dashboard keeps its font; everything else still runs |

---

## Effects

**The Effects tab holds three full-screen effect layers behind the message, each set on its own: an animated canvas, a colour overlay and a backdrop filter.** In Borg mode it holds the assimilation's look instead (see [Borg mode](#borg-mode)).

| Layer | What it does | Default |
|-------|--------------|---------|
| **Canvas effect** | An animation drawn over the page: static, pixelate, glitch, scanlines | `static` at 0.55 opacity |
| **Colour overlay** | A colour over the page | `color-tint` with `rgba(0,0,0,0.55)` |
| **Backdrop filter** | A CSS filter on everything behind it: blur, saturate, grayscale and more | **None (disabled)** |

### Configuring a slot

**Pick an effect preset for a layer; its settings appear under it.** The list holds the built-in [screen effects](/core/effects/screen-effects) and any a content pack adds. **None (disabled)** turns the layer off.

| Preset | Layer | Settings |
|--------|-------|----------|
| `static` | Canvas | Opacity, Grain scale, Tint colour, Tint strength |
| `pixelate` | Canvas | Pixel size, Opacity, Light variance, Base lightness, Tint colour, Tint strength |
| `glitch` | Canvas | Intensity, Maximum shift, Band height, Opacity, Frames per second |
| `scanlines` | Canvas | Line height, Opacity, Scroll speed |
| `color-tint` | Colour | Tint colour (any CSS colour; use `rgba()` for transparency) |
| `vignette` | Colour | Opacity |
| `blur` | Backdrop | Blur amount (`8px`) |
| `saturate` | Backdrop | Amount (`200%`) |
| `grayscale` | Backdrop | Amount (`100%`) |
| `contrast` | Backdrop | Amount (`200%`) |
| `hue-rotate` | Backdrop | Angle (`180deg`) |

Mix them freely: a `grayscale` backdrop with a `color-tint` overlay and no canvas gives a washed-out, tinted page with no animation.

---

## Behaviour

**When the overlay shows, and whether people can close it.**

| Setting | Default | Description |
|---------|---------|-------------|
| **Enable connection overlay** | off | Show the overlay when the connection to Home Assistant is lost. This switch is at the top of the tab, next to the scope |
| **Disconnect tolerance (ms)** | `2500` | How long to wait after a drop before showing the overlay, `0` to `30000`. `0` shows it at once; 2000 to 5000 suits phones and shaky connections |
| **Allow user to dismiss** | on | A tap on the overlay closes it. It comes back at the next disconnect. Not in Borg mode, where a tap ends the intro and the assimilation stays until the connection returns |

---

## The bar at the bottom

**A bar at the bottom of the tab stays in view while the settings scroll: it previews the overlay and saves the settings.** The dashboard keeps running behind a preview; nothing is actually disconnected.

- **Simulate disconnect** shows the overlay with your current settings, saved or not (it is greyed out while it shows).
- **Simulate reconnect** plays what happens when the connection comes back, the restored message included.
- **Clear test** removes it. The overlay covers the bar while a test runs, so an **End test** button shows over it (in a plain font the Borg style cannot change), and Esc does the same.
- **Discard** goes back to the stored values, and **Save (scope)** writes your changes to the scope picked at the top. The bar says when there are unsaved changes.
- The menu at the end of the bar holds the actions you need less often: see [More actions](#more-actions).

::: tip Workflow
Change a setting, click **Simulate disconnect**, look, adjust, repeat. When it looks right, click **Save**.
:::

---

## Scope and per-device overrides

**Settings can be the same for everyone, or differ for one user or one browser.** A browser uses its device's setting first, then its user's, then the global one, then the built-in default.

```
Device  →  User  →  Global
```

| Scope | Who it applies to |
|-------|-------------------|
| **Global** | Every user and device |
| **User** | Your Home Assistant user, on any device |
| **Device** | This browser, whoever is logged in |

- Pick the scope with the switch at the top of the tab. Each setting shows a badge for where its value comes from; the clear button next to it removes the override at this scope.
- **Save (scope)** writes only the settings you changed, so the others keep coming from the scopes below.
- **Reset (scope) settings**, in the bar's menu, removes every override stored at that scope, after a confirmation.

### Admin: editing another device or user

**Administrators can pick another user or device in the scope switch and save settings for it.** The browser it belongs to picks them up within seconds, with no reload.

- If you have the tab open on a device whose settings another administrator changes, and you have no unsaved edits, the tab refreshes itself.
- With unsaved edits, a banner says **Settings were updated from another device** with **Discard edits & refresh**; your edits stay until you choose.

### More actions

**The menu at the end of the bar holds two administrator actions on every connected browser, and the reset.**

| Action | Effect |
|--------|--------|
| **Push the saved settings to every browser** | Every connected browser reads its overlay settings again, with no page reload. Use it for a device that was offline when you saved |
| **Reload every browser** | Every connected browser reloads its page. A last resort |
| **Reset (scope) settings** | Removes every override stored at the picked scope, after a confirmation |

---

## Upgrading: existing stored settings

**Settings saved before field-by-field saving existed may hold every field at one scope.** That is harmless: the values are right and the scopes still apply in order.

To keep only the overrides you meant at device scope:

1. Open **Connectivity**, pick the **Device** scope for that device and note which settings should differ from the user or global ones.
2. Pick **Reset device settings** in the bar's menu to remove all its device overrides.
3. Change and save only the settings you want to pin to the device.

Afterwards only those settings show a **device** badge.

---

## Related

- [Configuration overview](./index.md): all Config Panel tabs
- [Users & Devices](./users-devices): manage stored per-device and per-user settings
- [Screen Effects](/core/effects/screen-effects): the effect presets and their settings
- [Borg Assimilation](/core/borg): what the Borg mode plays
- [Connection Overlay Service](../architecture/subsystems/connection-overlay): developer reference
