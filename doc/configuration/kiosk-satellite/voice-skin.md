---
description: "The LCARdS Voice Skin for Kiosk Satellite: an LCARS voice assistant screen with presets for full screen and docked looks, every part changeable, in your dashboard's LCARdS colours."
---

# Voice Skin

**The LCARdS Voice Skin is a [Kiosk Satellite](https://kiosksatellite.com/) plugin that draws the voice assistant as an LCARS screen: what you said, the answer, the assistant's state and a live voice level, in your dashboard's colours.**

![Voice Skin, Comm wave preset: a Picard-style frame with a moving voice level along the top, the state RESPONDING, the question in capitals and the answer below it, in grey and blue](/img/voice-skin/comm-wave.webp)

- Pick a preset for each look: **full screen** covers the dashboard during a conversation, **docked** is a bar at the bottom of the screen. Every part of a preset can then be changed on its own.
- The skin takes its colours from the LCARdS dashboard on the same kiosk, alert modes included, so a red alert turns the voice screen red too.
- LCARdS cards show in Kiosk Satellite's **Home Assistant dashboards**, not in its native dashboards, which can't run custom cards. Pick a Home Assistant dashboard with LCARdS for the kiosk; that is also where the skin finds its colours.
- The answer is the point of the screen: frames and readouts are decoration round it, and the state (listening, processing, responding) is always clear.
- It draws in Antonio, or in any TTF or OTF font from [LCARdS Config > Fonts](#font).

::: tip Try it
The [Voice Skin Preview](./voice-skin-preview) draws every preset and setting live, with a turn playing, and lists the settings to copy into Kiosk Satellite. Kiosk Satellite's own settings page has no preview.
:::

---

## Installing

**Install the plugin from Kiosk Satellite's Community Plugins, then pick it as the assistant's skin.** Kiosk Satellite 2026.12.1 or later is needed.

1. In Kiosk Satellite, open **Settings > Plugin Manager** on the kiosk, or **Plugin Manager** in Remote Admin, and turn on **Enable Plugins**.
2. Choose **Browse plugins**, pick **LCARdS Voice Skin**, and choose **Trust and install**. Its page on the [Kiosk Satellite plugins site](https://kiosksatellite.com/plugins/) has an **Install** button that opens the same step in your kiosk's Remote Admin.
3. On the kiosk, open **Voice Satellite > Appearance** and pick **LCARdS Voice Skin** as the skin. **Preview** there shows the skin for a few seconds, in its idle state.
4. Open the plugin's settings (**Plugin Manager > LCARdS Voice Skin**) to choose presets and colours.

- A conversation needs an Assist pipeline in Home Assistant with speech to text and text to speech. The skin only draws it; any pipeline works.
- **Updates:** Kiosk Satellite checks for new releases and marks the plugin **New version** in Plugin Manager; its check for updates button, then **Trust and update**, installs it. Your settings are kept. The plugin's [releases](https://github.com/snootched/lcards-ks-voice-skin/releases) list what changed.
- Kiosk Satellite's Preview always shows the idle state with the voice level at rest. Listening, processing and the moving level only appear in a real conversation, or in the [preview page](./voice-skin-preview).

---

## Presets

**A preset is a frame with a style in each of its places: the starting point you pick for each look.** The Picard presets follow the newer LCARS screens (thin sweeps, readouts), the classic ones the TNG era (elbows and blocks).

**Full screen.**

| | |
|---|---|
| ![Comm wave preset: a moving comb of bars along the top of a Picard frame, answer below](/img/voice-skin/comm-wave.webp) | ![Crystal lattice preset: a fine spectrum with ring markers along the top, the state in a square-and-word block](/img/voice-skin/crystal.webp) |
| **Comm wave** · Comm-wave deck · Picard | **Crystal lattice** · Comm-wave deck · Picard |
| ![Briefing preset: a bracket frame with a ladder level on the left and the question on a light bar](/img/voice-skin/briefing.webp) | ![Helix preset: a bracket frame with a turning double helix on the left](/img/voice-skin/helix.webp) |
| **Briefing** · Briefing bracket · Picard | **Helix** · Briefing bracket · Picard |
| ![Vital scan preset: a classic frame with number cascades, a coloured band and a scope with a voice comb](/img/voice-skin/vital-scan.webp) | ![Matrix scan preset: a classic frame with a scope showing a matrix scan with brackets](/img/voice-skin/matrix-scan.webp) |
| **Vital scan** · Scan display · Classic | **Matrix scan** · Scan display · Classic |
| ![Console preset: a classic elbow frame with phase blocks on the left and a segmented meter at the bottom](/img/voice-skin/console.webp) | |
| **Console** · Classic frame · Classic | |

**Docked.**

| |
|---|
| ![Header bar preset: a black bar with the state and a segmented meter above the answer](/img/voice-skin/header-bar.webp) |
| **Header bar** · Picard |
| ![Bracket bar preset: a bar with a bracket and a ladder on the left, the state and the answer](/img/voice-skin/bracket-bar.webp) |
| **Bracket bar** · Picard |
| ![Pill bar preset: a classic pill-shaped bar with the state on the left and the answer as a scrolling line](/img/voice-skin/pill-bar.webp) |
| **Pill bar** · Classic |
| ![Strip preset: a classic bar with rounded ends, the state as a word pair and the answer beside it](/img/voice-skin/strip.webp) |
| **Strip** · Classic |

The pictures show each preset mid-answer on a tablet in landscape: Picard presets in the LCARS Picard (blue accent) colours, classic ones in LCARS Classic. On a kiosk they take the dashboard's colours.

---

## Full Screen

**The full screen look covers the dashboard while you talk to the assistant.** Choose a preset, and press **Preview** in Remote Admin to see it on the kiosk; to change single parts, turn on **Change parts of the preset**.

- **Preview** plays a short sample conversation (listening, processing, then an answer) on the kiosk for about 10 seconds, with your settings, colours and font. Press it in Remote Admin: on the kiosk itself, the settings page covers the preview while it plays. A real conversation takes over from it.
- The preset picker groups the presets as **Picard** or **Classic**, with a line on what each draws.
- With **Change parts of the preset** on, a part left at **From preset** keeps the preset's style. Turned off, the parts are hidden and the preset shows as it is.

- Picking another **Frame** than the preset's starts from that frame's own styles, so the parts you have not changed still fit the frame.
- Not every frame has every place: only the scan display has a **Scope**, and **Tools** shows on the comm-wave deck and the briefing bracket on larger screens. A setting for a place the frame lacks is ignored.
- Portrait screens stack the parts; tall voice level styles turn on their side to fit.

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| Preset | choice | `Comm wave` | One of the full screen [presets](#presets) |
| Change parts of the preset | boolean | off | Shows the settings below, Frame to Tools. Off, they don't apply |
| Frame | select | `From preset` | Comm-wave deck, Briefing bracket, Scan display or Classic frame |
| Voice level | select | `From preset` | Comb, Spectrum, Matrix scan, Helix, Segmented meter, Ladder, Marker band or Fill block. On the scan display, the band under the header |
| Scope | select | `From preset` | The scan display's second level, above the conversation: the same styles as Voice level, or Hidden |
| State | select | `From preset` | Word pair, Phase blocks, Square and word or Pill |
| Command | select | `From preset` | How what you said is shown: Light bar, Line or Label and command |
| Answer | select | `From preset` | Fade (the newest lines stay in view, older ones fade toward the top), Pages (a long answer in pages with a counter) or Ticker (one scrolling line) |
| Tools | select | `From preset` | What the assistant ran: Readout rows, Step counter, Dot row or Hidden |
| Number decoration | boolean | on | The frame's decorative number cascades and coded segments |
| Title | text | `LCARS ACCESS` | The title in the frame's header, shown in capitals |
| Preview | button | | Plays a sample conversation in the full screen look on the kiosk |

---

## Docked

**The docked look is a bar at the bottom of the screen that leaves the dashboard in view.** It works like the full screen look, with fewer parts.

- The bar is at most 760 dp wide and sits centred on wider screens.
- **Preview** and **Change parts of the preset** work as for the full screen look.

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| Preset | choice | `Header bar` | One of the docked [presets](#presets) |
| Change parts of the preset | boolean | off | Shows the settings below, Frame to Answer. Off, they don't apply |
| Frame | select | `From preset` | Header bar, Bracket bar, Pill bar or Strip |
| Voice level | select | `From preset` | The same styles as the full screen Voice level |
| State | select | `From preset` | Word pair, Phase blocks, Square and word or Pill |
| Answer | select | `From preset` | Fade, Pages or Ticker |
| Preview | button | | Plays a sample conversation in the docked look on the kiosk |

---

## Kiosk Satellite Settings

**Some of Kiosk Satellite's own voice settings change the skin too: which look shows, the backdrop, the text size and which text appears.** They are under **Voice Satellite > Appearance** and **Voice Satellite > Conversation** on the kiosk, not in the plugin's settings.

- **Overlay mode** picks the look: Full screen draws the [full screen](#full-screen) preset, Docked the [docked](#docked) one.
- Kiosk Satellite's **Theme** (auto, light or dark) does not change the skin: LCARS screens are always drawn on black, in the dashboard's colours.
- The [preview](./voice-skin-preview) has these settings too, under **Voice Satellite**.

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| Assistant 1 skin | select | `Kiosk Satellite` | Pick **LCARdS Voice Skin**. **Assistant 2 skin** does the same for the second assistant |
| Overlay mode | select | `Full screen` | **Full screen** for the full screen look, **Docked** for the docked bar |
| Background | number | `-1` | How dark the full screen backdrop is over the dashboard, `0` (clear) to `100` (black). `-1` is the skin's own, `86` |
| Text size | number | `100` | Scales your command, the answer and the tool lines, `50` to `200` percent |
| Reactive activity bar | boolean | on | Off keeps the voice level at rest instead of following the voices |
| Show what you said | boolean | on | Off leaves the command out |
| Show the answer | boolean | on | Off leaves the answer out; the state still shows |
| Show tool use | boolean | on | Off leaves the tool lines out |
| Keep the answer on screen | number | `0` | Seconds the skin stays after the answer is spoken |
| Announcement time | number | `5` | Seconds the skin stays after an announcement |

---

## Who Is Talking

**With Kiosk Satellite Ground Control's Voice Match, the skin names the person talking: before the command, or before the state word in the docked looks.**

- Ground Control is a companion service from Kiosk Satellite's author (a Home Assistant app or a Docker container) that recognizes enrolled voices. With Voice Match on, the kiosk's **Speaker** sensor holds the name of the person talking, about a second into the command, and the skin reads it.
- The name is cleared when each command starts, so a name from an earlier conversation never shows.
- The name is drawn in Ground Control's colour for the person when Kiosk Satellite passes it to skins; today it doesn't, so the name uses the **Who is talking** colour (the dashboard's Accent unless set in [Colours](#colours)).
- Try it in the [preview](./voice-skin-preview) with **Who is talking**.

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| Show who is talking | boolean | on | Names the person talking. Plugin settings, **Who is talking** group |
| Speaker sensor | entity | `sensor.<kiosk name>_speaker` | The kiosk's Speaker sensor. Set it only when the kiosk's entities use another name |
| Voice Match (Kiosk Satellite) | setting | off | Voice Satellite > **Ground Control Voice Match** on the kiosk; needs Ground Control connected and people enrolled |

---

## Font

**The skin draws in Antonio unless you pick another font: any font in [LCARdS Config > Fonts](../fonts), your own included.**

- The **Font** setting lists the fonts LCARdS has for apps, under **My fonts**, **Bring your own** and **Included**, with Antonio first. **Refresh** beside it reads the list again after you add a font in LCARdS.
- Only TTF and OTF fonts work here: Android can't read WOFF or WOFF2. Upload a TTF or OTF to LCARdS to use a font in the skin; a bring-your-own font works when its file is one, or when one of your fonts stands in for it.
- The font's files download from Home Assistant once and stay on the kiosk, under the plugin's **Storage**. A font changed in LCARdS downloads again by itself.
- The font's **Size** from the Fonts tab applies, so a font that draws small matches Antonio. Its bold file draws the headings when it has one.
- If the font can't be loaded (Home Assistant out of reach, a file that isn't a font), the skin keeps Antonio.

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| Font | choice | Antonio | The font the skin draws with. Plugin settings, **Font** group. Needs LCARdS 2026.12 or later |

---

## Colours

**The skin draws with your dashboard's LCARdS colours and follows its alert mode; each colour can also be changed.**

- LCARdS running in Kiosk Satellite stores the dashboard's colours with this kiosk's [device record](../users-devices) whenever the theme, a token override or the alert mode changes. The plugin reads them through Home Assistant and redraws.
- The plugin finds the record by the kiosk's name. If the LCARdS device name is different, use **Use kiosk name** in [Users & Devices](../users-devices#this-session), or enter the LCARdS name in **LCARdS device name**.
- Each colour setting is **From dashboard**, another of the dashboard's colours by name, or **Custom**. A dashboard colour still changes with the alert mode; a custom colour stays fixed.
- Without LCARdS on the kiosk, or before it has stored any colours, the skin uses the LCARdS defaults.

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| LCARdS device name | text | the kiosk's name | The LCARdS device name of this kiosk's dashboard |
| Frame | select | `From dashboard` | Sweeps, elbows and the main bars. Dashboard: `theme:colors.ui.primary` |
| Frame 2 | select | `From dashboard` | Bands, labels and quieter bars. Dashboard: `theme:colors.ui.secondary` |
| Inactive | select | `From dashboard` | Unlit blocks and empty segments. Dashboard: `theme:colors.ui.quaternary` |
| Accent | select | `From dashboard` | Highlights, such as the title and the processing blink. Dashboard: `theme:colors.ui.tertiary` |
| Readings | select | `From dashboard` | Scopes, readouts and number cascades. Dashboard: `theme:colors.grid.cascadeStart` |
| Readings 2 | select | `From dashboard` | Mixed in with Readings. Dashboard: the theme's accent, `var(--lcars-ui-accent-color)` (orange in the classic themes) |
| Text | select | `From dashboard` | Your command and the answer. Dashboard: `theme:colors.grid.cascadeEnd` |
| Alert | select | `From dashboard` | The warning end of meters and bands. Dashboard: `theme:colors.alert.red` |
| Voice level: you | select | `From dashboard` | The voice level and state while you speak. Dashboard: the Readings colour |
| Voice level: assistant | select | `From dashboard` | The voice level and state while the assistant speaks. Dashboard: the Readings 2 colour |
| Who is talking | select | `From dashboard` | The name of the person talking, when Ground Control's colour for them isn't known. Dashboard: the Accent colour |
| *colour*: custom colour | colour | the LCARdS default | Shown when that colour is Custom: the fixed colour to use |
