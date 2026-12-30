---
description: "Every LCARdS card at a glance (button, elbow, slider, chart, data grid, select menu, layout card, alert overlay, MSD, astrometrics) with links to each card's reference."
---

# The Fleet

**Every LCARdS card at a glance: pick a tab for what the card is for and a link to its pages.** Each card works on its own; the [common features](#common-card-features) below are shared by all of them.

:::: tabs
=== Button

#### **`lcards-button`**
**The LCARS button: lozenges, bullets, pills and text labels, and controls with several parts.**

![Button Card](/img/lcards-button.png)

- A preset gives the shape in one line: `lozenge`, `bullet`, `capped`, `outline`, `pill`, `text` and more.
- Component mode draws a whole SVG control, such as a D-pad or an alert symbol, and each segment of it can have its own actions.
- Background animations stack in layers behind the label, with their own zoom and pan.
- The [Rules Engine](../core/rules/) can restyle a button while it runs, when an entity or a time of day says so.

[Button Documentation](button/)

=== Elbow

#### **`lcards-elbow`**
**The LCARS corner that frames a screen: a header or footer bar that curves into a sidebar.**

![Elbow Card](/img/lcards-elbow.png)

- A preset sets the corner in one line: `header-left`, `header-right`, `footer-left`, `footer-right` and more.
- A simple elbow has one curve; a segmented elbow is the Picard-style double elbow.
- The curve's size and the bars' widths are yours to set, or the corner can be a diagonal cut.
- An elbow can hold another Home Assistant card inside its frame (a symbiont), and its bars can carry animated textures.

[Elbow Documentation](elbow/)

=== Slider

#### **`lcards-slider`**
**A slider that shows a value and, for a light, a cover or a number helper, sets it.**

![Slider Card](/img/lcards-slider.gif)

- Presets give the look: `pills` (a segmented bar) and `gauge` (a ruler with tick marks), plus ring and Picard gauges.
- It runs horizontally or vertically, and the fill and the control can each be reversed.
- The range it shows and the range it controls are set separately.
- A slider on an entity you can control sets it; on a sensor it only shows the value.

[Slider Documentation](slider-card/)

=== Select Menu

#### **`lcards-select-menu`**
**A grid of buttons for picking one option: from an `input_select` or `select` entity, or options of your own.**

![Select Card](/img/lcards-select.gif)

- The buttons come from the entity's options, one per option.
- The grid is a CSS grid: any number of columns and rows, any spacing.
- Options can be reordered, renamed, or added to the entity's own.
- Each option can have actions of its own instead of the menu's.

[Select Menu Documentation](select-menu/)

=== Forecast

#### **`lcards-forecast`**
**The days ahead side by side, from a weather entity or a place: sky, high and low, rain, and the readings you pick.**

- All days share one temperature scale, so the bars show which day is warmer.
- Lines for wind, humidity, pressure and more, which a switch can add and take away.
- Follows a timeline: the day it stands on is lit, and a tap on a day moves it there.

[Forecast Documentation](forecast/)

=== Sky

#### **`lcards-sky`**
**A day of the sky over a place, midnight to midnight: the way of the sun and the moon over one horizon, with the cloud and the UV index of every hour under them.**

- Sunrise, sunset, twilight, and the moon in its phase.
- Beside it the daylight, the sun at its highest, the moon, and the hours that are dark and clear.
- Follows a timeline: the line stands at its hour, and the picture is of its day.

[Sky Documentation](sky/)

=== Keypad

#### **`lcards-keypad`**
**A grid of keys that type a code or a number and send it once: to an alarm panel, a lock, a text or number helper, or an action.**

![Keypad Card](/img/lcards-keypad.webp)

- Built-in key sets (phone, calculator, alarm with arm keys), or your own list of keys.
- Keypad presets set the whole look; a role (CLR, the arm keys, the readout) or one key can have its own.
- The entry stays on the card, shown as dots, and a wrong code shows DENIED.
- Sounds for accepted, refused and cleared entries, and an entrance for the keys.

[Keypad Documentation](keypad/)

=== Data Grid

#### **`lcards-data-grid`**
**A grid of LCARS numbers and text, from your entities or made up for the look, with cascade animations.**

![Data Grid Card](/img/lcards-data-grid.gif)

- In data mode each cell shows an entity's state, an attribute or a template.
- In decorative mode the grid fills itself with changing numbers, for an LCARS panel that only has to look busy.
- The cascade animation rolls a wave of LCARS colour through the rows, with speed presets.
- The layout is a CSS grid, and styles stack in layers from the whole grid down to a single cell.

[Data Grid Documentation](data-grid/)

=== Chart

#### **`lcards-chart`**
**Your sensors over time, or right now, as LCARS charts drawn with Apache ECharts.**

![Chart card: a 24-hour temperature history as an orange area with a gradient fill, a blue smoothed line from a data source, and a dashed comfort threshold](/img/cards/chart.webp)

- 26 chart types: lines, areas, columns, gauges, pies, timelines, heatmaps, a calendar, a sankey of your power, 3D skylines and more.
- Data comes from entity history, long-term statistics or data sources, with smoothing, min and max, and rolling statistics.
- Linked charts follow each other's hover and zoom, and a chart can split into a small chart per series.
- Threshold lines, gradient fills and theme colours that follow the alert mode.

[Chart Documentation](chart/)

=== Alert Overlay

#### **`lcards-alert-overlay`**
**Red alert for the whole dashboard: a full-screen overlay that appears when the alert mode changes.**

<video class="doc-video" src="/gallery/alert.webm" poster="/img/cards/alert-overlay.webp" title="Alert overlay: red alert covers a dashboard with a blurred backdrop and the red alert symbol, then yellow alert" autoplay loop muted playsinline></video>

- It appears by itself when `input_select.lcards_alert_mode` changes, for example from the `lcards.red_alert` action.
- The backdrop blurs and tints the dashboard behind it.
- Each alert condition can show its own card in the middle, at its own position and size.
- The card in it works as usual, and a tap outside it dismisses the overlay.

[Alert Overlay Documentation](alert-overlay/)

=== MSD

#### **`lcards-msd-card`**
**A Master Systems Display of your own: a ship schematic with controls joined to it by routed lines.**

<video class="doc-video" src="/img/cards/msd-motion.webm" poster="/img/cards/msd.webp" title="MSD card: shield arcs around a starship blueprint turn orange, then red, as shields drop, with three controls joined to the ship by routed lines" autoplay loop muted playsinline></video>

- Any Home Assistant card can sit on the schematic as a control overlay.
- Line overlays join controls to the ship, and route themselves around whatever is in the way.
- The MSD Studio shows a live preview, where you drag overlays into place.
- Rules can animate each line on its own, so a line pulses when its system is in trouble.

[MSD Documentation](msd/)

=== Astrometrics

#### **`lcards-astrometrics-card`**
**3D scenes in the style of the astrometrics lab and stellar cartography.**

![Astrometrics card: a galaxy disc with bearing labels, the glowing galactic core, Federation and Borg space as see-through sectors, crossing beams and a small planet](/img/cards/astrometrics.webp)

- Sector maps with lettered cells, galaxy discs with territories, and planets with points on their surface.
- A sky dome shows the sun and moon where they are now, from your Home Assistant location.
- Drag to orbit, pinch or scroll to zoom, and tap a point to fly to it; named views save a camera position.
- It draws only when something moves, and every card shares one WebGL context, so several cost little.

[Astrometrics Documentation](astrometrics/)

=== Layout Card

#### **`lcards-layout-card`**
**A grid of cards inside one card, to build a sub-grid anywhere on a dashboard.**

![Layout card: an LCARS frame of header and footer elbows around three buttons, a block of data cascade numbers and a vertical Picard-style slider](/img/cards/layout-card.webp)

- It is a CSS grid with named areas: each card goes in an area, as in the Layout View.
- The Layout Studio is a full-screen editor where you draw the areas and place the cards.
- Layout cards nest, for a grid inside a grid.
- The cards inside keep Home Assistant's own visibility conditions.

[Layout Card Documentation](layout-card/)

::::

## Common Card Features

**What every card shares: the same keys for size, colour, actions, text, animation and sound, described once.**

| Topic | What it covers |
|-------|---------------|
| [Common Card Properties](common.md) | `id`, `tags`, `height`, `width`, `grid_options` and the other keys every card takes |
| [Colours](../core/colours.md) | Colour formats, colours by state, and which colour wins |
| [Actions](../core/actions.md) | `tap_action`, `hold_action`, `double_tap_action`: every action type and its options |
| [Text Fields](../core/text-fields.md) | Text on a card: placement, fonts, colour and templates |
| [Templates](../core/templates/) | Text that fills itself in: JavaScript, Jinja2 and LCARdS tokens |
| [Animations](../core/animations.md) | Animations on a card, started by a tap, an entity change and more |
| [Background Animations](../core/effects/background-animations.md) | Animated backgrounds drawn behind a card: grid, starfield, nebula and more |
| [Sound Effects](../core/sounds.md) | LCARS sounds for taps, holds and alerts |
| [Rules Engine](../core/rules/) | Rules that restyle cards across the dashboard when a condition holds |
| [Data Sources](../core/datasources/) | An entity's history and live values, processed (smoothed, converted, averaged) for cards to show |
| [Themes](../core/themes/) | Built-in themes: the colours, sizes and fonts cards use |
