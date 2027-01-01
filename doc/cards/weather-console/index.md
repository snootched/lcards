---
description: "Weather console: a whole weather screen built by a layout starter. A globe and maps with live weather layers, your places with their forecast, alerts in force and a timeline."
---

# Weather Console

![Weather console: the Earth with clouds and alert outlines, a mark for each place, the rail of drawers at the left, and the place deck open on the days ahead for the selected place](/img/cards/weather-console.webp)

**A whole weather screen for a tablet or a larger display, built for you by a layout starter: the Earth with real day and night and live weather layers, a mark and a card for each of your places, the alerts in force, and a timeline that moves everything in time.** It is not one card. The starter writes a [Layout View](../layout-view/) of ordinary LCARdS cards that share one [console](../../core/console-state), so every part of it is yours to edit afterwards.

- You answer a few questions in the Layout Studio and the starter builds the grid, the cards and the wiring between them.
- The places, the weather layers and the alert feeds come from [Weather Sources](../../configuration/weather-sources), the Weather tab of LCARdS Config (the LCARdS panel in the sidebar). Set those up first: the console shows what is switched on there.
- The regional, area and street maps use Home Assistant's own map tiles (its Map tiles integration). Without it the starter offers the globe alone.

| Page | What is in it |
|---|---|
| [Forecast Card](./forecast) | The days ahead side by side: the card behind the place deck's FORECAST view. An internal card, not in the card picker |
| [Sky Card](./sky) | A day of the sun, the moon, cloud and UV: the card behind the SKY view. An internal card, not in the card picker |
| [Weather Sources](../../configuration/weather-sources) | Places, layers, alert feeds and what they cost |
| [Weather Forecasts](../../core/weather-forecasts) | How any card reads the forecast of an entity or a place |
| [Console State](../../core/console-state) | The keys the console's controls write and its cards follow |

---

## Make One

**Add a [Layout View](../layout-view/) to a dashboard, open the dashboard's edit mode, and press Start from a starter in the toolbar above the view; then pick Weather console.** The button opens the Layout Studio on its Starters tab. On a view that already has cards it reads **Studio**, and the Starters tab is the first one; see [Starters and the Layout Studio](../layout-view/#starters-and-the-layout-studio).

- The questions come in sections, and a closed section says what was answered. Only **Places** is open at first: every other answer starts at what your Home Assistant suggests, so the console can be tried after that one section.
- **Try in the preview** shows the console without changing anything. **Use this starter** puts it into the view. Nothing is saved until you press Save in the Studio and then save the dashboard as after any edit.
- Saving also sets the console up with the LCARdS integration: where its control values are kept and each control's starting value. That step needs an administrator. When someone else saves, the console still works, and its control values are kept per device.

---

## What Is on It

**A rail of buttons at the left, the map in the middle, and drawers: panels that a rail button opens beside the map, which shrinks to make room.** Each place has a mark on the map. A tap on a mark selects its place; a hold on it goes a level closer.

| Part | What it does |
|---|---|
| The map | The globe at ORBIT, then a regional map, an area map and a street map of the selected place, as many levels as you asked for. The rail's level buttons and + and - move between them |
| LAYERS | A row for each weather layer, with its switch and its state |
| MARKS | A switch for each kind of mark on the map, such as the places and their cards, each alert feed and each source of events |
| PLACES | The list of your places. A tap selects one |
| The place deck | The drawer of the selected place: its readings at the left, and one view at a time beside them (below) |
| ALERTS | How many alerts are in force, and a drawer with one list of them all. A tap on one goes to it on the map |
| The timeline | Moves the map, the readings and the charts in time, with PLAY, NOW and a choice of span |

The place deck shows the selected place in the views you asked for, each with a button:

| View | Shows |
|---|---|
| FORECAST | The days ahead, a column each: the [Forecast Card](./forecast) |
| CHARTS | The readings you switch on, on the hours of the timeline |
| HISTORY | A reading over the week behind |
| COMPARE | A reading at every place, side by side |
| SKY | The sun, the moon and the night of the day the timeline stands on: the [Sky Card](./sky) |

::: details More about the console
- **Screen size:** it is made for a tablet or a larger screen. On a phone it does not fit.
- **Left alone:** after 5 minutes without a touch the drawers close and the timeline goes back to now. Under **When it is left alone** you can change the minutes, have the map return to its resting level and place as well, or have nothing return.
- **Who shares it:** the control values (the selected place, the level, what is switched on) are kept per device by default, so two tablets do not move each other. They can be kept per user or shared instead; see [Who Shares a Console](../../core/console-state#who-shares-a-console).
- **A place with nothing linked:** its card says so and its readings stay empty. Link a weather entity or sensors to it in [Weather Sources](../../configuration/weather-sources#places).
:::

---

## The Questions

**Each question has an answer already; change the ones that matter to you.** The sections are in the order the Studio shows them.

| Section | Question | Starts at | What it decides |
|---|---|---|---|
| Places | Places | Home, or the places of LCARdS Config that have something linked | The places the console shows. The first is selected to begin with |
| The map | Zoom levels | Orbit, region, area and local; orbit only without the Map tiles integration | How far down the levels go. Choose **Orbit only** for the globe and your places with no maps |
| The map | Region width | 1,500 km | How wide the regional map is: 500, 1,000, 1,500 or 2,500 km |
| The map | Regional map detail | Medium | Low, medium or high: how many rivers, borders, roads and names |
| The map | Longitude to face, Latitude to look from | Your home's longitude, 25 | Where the globe looks at rest |
| The map | Zones on the street map | none | Zones to mark at the local level, each with its radius and name |
| The map | Ring distances, Ring unit | 1 and 3 km, or 1 and 2 miles | Two range rings round the selected place at the local level |
| Weather layers | Which weather layers | Follow LCARdS Config | Every layer that is switched on, or only a list of your own |
| Alerts, events and trackers | Alert areas | Follow LCARdS Config, when a feed is switched on there or one covers your home; else none | Whose alerts are drawn and listed: every alert feed that is switched on in LCARdS Config, or one feed |
| Alerts, events and trackers | Lightning and other events | The lightning sources your Home Assistant has; else none | The `geo_location` sources to mark, each in its own colour |
| Alerts, events and trackers | People and devices | none | People and device trackers to mark on the maps |
| The place deck | Views | All five | Which views the deck has, and in which order. The first is the one a display opens on |
| The place deck | Days ahead | 8 | How many days FORECAST has a column for, 1 to 14 |
| The place deck | Readings | Temperature, feels like, chance and amount of rain, wind, humidity, pressure, cloud | The readings the deck lists, in this order |
| How it comes on | Movement | Powering up | What the pieces of the console do when they come on. None: nothing moves in (the drawers still slide). Quiet: everything fades. Powering up: the large parts fade and the buttons come on one after another, a drawer's rows once it has slid open. Your own: an [entrance](../layout-view/#entrance) effect for each piece |
| How it comes on | Pieces | as the set before | Asked with Your own: the effect of each piece (header, rail, map, timeline and its buttons, the rows of each drawer, the three parts of the place deck). The pieces are marked in the preview, and a play button shows one coming on |
| When it is left alone | Resting level, Resting place | Orbit, the first place | The level and place a display opens on and returns to |
| When it is left alone | When it is left alone, After how many minutes | The drawers close, 5 | What returns once nobody has touched it |
| Advanced | Console id | `weather`, or the next id no console has yet | The name its controls and its map share. Two consoles with one id share their values |
| Advanced | Where control values are kept | Per device | Per device, per user or shared |
| Advanced | Text size, Text scale | Standard; 1, or the HA-LCARS font scale helper's value | Standard is read from about two metres, large from further away. The scale multiplies every text size and the rows that hold them |

---

## Change It Afterwards

**The view remembers the starter and your answers, so you can change an answer and build it again, or edit any card by hand.** Open the Studio on the view again: the Starters tab shows the answers it was built with, and the button reads **Use again**.

- **Use again** builds the whole view anew from the answers. That replaces what you changed in its cards by hand and the cards you added yourself, and it asks first. The question says whether anything was changed by hand since the starter built it.
- To change one card and keep the rest, edit it in the Studio's card tabs or in YAML instead. One more day in FORECAST, for example, is the forecast card's own `days`. FORECAST and SKY have more settings than the starter asks about: the lines of a day, the facts, the strips and the colours are on their pages.
- A layer or an alert feed that you switch on or off in LCARdS Config shows on the console without building it again, when the console follows LCARdS Config.
