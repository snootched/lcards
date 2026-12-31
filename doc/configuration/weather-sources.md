---
description: "The Weather tab of LCARdS: the places your consoles show, enabling the weather layers your dashboards show, choosing a source, alert feeds such as weather alert areas, adding a source of your own from map tiles or a WMS, how much history is kept, usage and the cache, and the credit each provider asks for. In LCARdS Config > Weather."
---

# Weather Sources

**LCARdS can show live weather on a globe: clouds, rain, radar and forecasts. LCARdS Config > Weather is where an administrator chooses which of these layers the household uses.** The LCARdS integration fetches the pictures once on your Home Assistant server and every display shows them from there.

- Every layer is off on a new installation. Nothing is fetched for a layer that is off.
- An enabled layer is fetched only while a display is showing it, and for a day after. A tablet that sleeps at night costs the providers nothing.
- No display contacts a weather provider: tablets and phones only talk to your own Home Assistant.

::: warning For display only
Weather data here comes from the feeds you switch on and is shown as received: it can be late, incomplete or wrong. LCARdS is for interest and entertainment, not a safety device. Do not rely on it for decisions about safety, health or travel; follow your official weather service.
:::

::: tip Try it
Open **LCARdS Config > Weather** (`/lcards-config?tab=weather`), switch on the **Clouds** tile, then add `layer: clouds` to a sphere on an astrometrics card: [Sphere Layers](../cards/astrometrics/layers#weather-layers).
:::

---

## The Page

**The page has a sub-tab for each thing you do there.** Sources, Layers and Alert feeds say in their names how many there are or how many are on.

| Sub-tab | What it is for |
|---|---|
| [Places](#places) | Where you want to know the weather, and what gives it there |
| [Sources](#sources) | Every provider with what it feeds, its key and its credit, and the [sources of your own](#your-own-sources) (administrators) |
| [Layers](#layers) | Every weather layer as a picture tile with its switch, and the detail of the one you pick: its source and how much of it is kept |
| [Alert feeds](#alert-feeds) | Feeds of outlined areas, such as weather alert areas |
| [Usage](#usage) | What was asked of each provider, what each layer was sent and what the cache holds (administrators) |

Layers, Sources, Alert feeds and Usage work the same way: tiles on the left, and the picked tile's detail beside them. On a narrow page the detail opens under the picked tile, and a second pick closes it.

An address can open the page on a sub-tab: `/lcards-config?tab=weather&sub=usage` (`places`, `sources`, `layers`, `areas` or `usage`).

## Places

**A place is somewhere you want to know the weather: your home, a cottage, a city.** You set it up once. **Save** stores your changes and every open page takes them; **Discard** goes back.

- **The first time**, your Home Assistant zones are offered as places, each with the weather entity of the same name. Check that it is the right one: a name can mislead.
- **Where it is:** a place follows a zone, a person or a tracker, or stands at coordinates you type. It needs no zone, and it can have several: one gives its position.
- **What it links:** a weather entity brings the sensors of its service along. **Zone**, **Area**, **Label**, **Device** and **Entity** add more. From an area or a label only sensors and weather entities are taken, and what joins it later joins the place.
- **Weather, in this order:** for each reading the first source that has a value gives it, and the next one fills the gaps. A station of your own stands before the weather services. Drag a source by its handle to change the order.
- **One source for one reading:** choose it in the table under **What the consoles will show**, for now and for the forecast apart. The arrow beside your choice goes back to the order.
- **A place that moves:** with a person or a tracker as its position, the map, its layers and the alerts follow. Link nothing to it and it shows the weather of the nearest place that stays where it is, with its name and how far it is, up to a distance you set (50 km at first; 0 shows none). A weather service you link stays the weather of its own location, and is shown in place of the nearest one.
- **A tile for a sensor that is no reading:** a sensor of your own (a battery, a water level) gets a tile at the console's Local level by itself. A weather service's extras (a count of warnings, an icon code) say **not shown**: open the source and choose **add a tile** beside the one you want. A console shows up to eight of them for a place.
- **Leaving a sensor out:** open a source and choose **leave out** beside the sensor.

::: details How the table is worked out
**Now** comes from the weather entity, then from the sensors of the same source. **In 12 h** comes from the forecasts: an hour's forecast from the second source is used before the first source's forecast for the whole day. Every value is shown in the unit of the first weather entity.
:::

## Layers

**Every weather layer is a tile with its picture, its provider and a switch that enables it.** The layers that are on stand first, under **On**; the rest are under **Available**. Pick a tile to see what the layer is, where it comes from and what it costs.

- **Finding a layer:** type in **Search layers** (a name, a provider, or a word such as rain), or pick a filter: In use, Not in use, Fields, Overlays, Forecast, or Your own. A filter shows only while a layer fits it.
- **A tile's word** says how an enabled layer runs: **In use** (a display shows it, so it is fetched on schedule), **Not in use** (it is on, but no display shows it, so nothing is fetched), or **Fetch failed**. A layer that cannot run says why: **Needs a key** or **Paused**.
- **The picture** is the newest one your server holds for the layer, over a night map of the Earth. A layer that holds none yet shows a drawing of what such a layer looks like, marked **Sample**: it is not weather data.
- **The detail** of the picked layer has a larger picture (with the colour scale of a field), its source, when it was last and will next be fetched, what it covers, how many pictures the cache holds and how many it holds when its history is full, and the requests of the last 24 hours.
- **Source** lists every source that can feed the layer, with the one in use marked: built in, optional (never used unless you pick it) or your own. Picking another switches the layer to it, on every display that shows the layer. **Add a source of your own for** the layer opens the [form](#your-own-sources) with that layer chosen.
- **On the timeline** draws what a display's timeline can reach for this layer, on a scale from 3 days back to 10 days ahead: what is kept, what could be kept, and how far a forecast goes. **Keep** sets how far back pictures are kept. A forecast layer keeps its own past and has no setting.
- **Refresh** fetches the layer now. **Clear** deletes its pictures, after asking; they are fetched again when a display next shows the layer.
- A layer whose last fetch failed says why in its detail. LCARdS tries again by itself, waiting longer each time, up to an hour.

| Layer | Id | Source | Covers | Time |
|---|---|---|---|---|
| Clouds | `clouds` | Live cloud maps (EUMETSAT data), or Cloudy Marble (optional) | The globe | The newest picture, every 3 hours |
| Precipitation rate | `precipitation` | NASA GIBS | The globe | Half-hourly, some hours behind |
| Radar, North America | `radar_north_america` | Environment and Climate Change Canada | Canada and the United States | Every 6 minutes, the last 3 hours |
| Air temperature | `air_temperature` | Environment and Climate Change Canada | The globe | A forecast: hourly, now to 10 days ahead |
| Sea level pressure | `pressure` | Environment and Climate Change Canada | The globe | A forecast: hourly, now to 10 days ahead |
| Wind | `wind` | Environment and Climate Change Canada | The globe | A forecast: hourly, now to 10 days ahead |
| Air quality, fine particles | `air_quality` | Environment and Climate Change Canada | North America | A forecast: hourly, now to 3 days ahead |
| Sea surface temperature | `sea_temperature` | NASA GIBS | The oceans | Daily, a day or two behind |
| True colour | `true_colour` | NASA GIBS | The globe, in strips | Daily, a day or two behind |
| Radar, snow, North America | `radar_snow_north_america` | Environment and Climate Change Canada | Canada and the United States | Every 6 minutes, the last 3 hours |
| Lightning, Canada | `lightning_canada` | Environment and Climate Change Canada | Canada and the northern United States | Every 10 minutes, the last 3 hours |
| Cloud forecast | `cloud_forecast` | Environment and Climate Change Canada | The globe | A forecast: hourly then 3-hourly, now to 6 days ahead |
| Chance of precipitation | `precipitation_forecast` | Environment and Climate Change Canada | The globe | A forecast: hourly then 3-hourly, now to 6 days ahead |
| Wave height | `wave_height` | Environment and Climate Change Canada | The oceans | A forecast: 3-hourly, now to 10 days ahead |
| Fires | `fires` | NASA GIBS | The globe | A picture a day, from two satellites; today's fills in through the day |
| Sea ice | `sea_ice` | NASA GIBS | The polar oceans | Daily, a day or two behind |
| Snow cover | `snow` | Cloudy Marble | The globe | The newest clear daytime view of the last 8 days |
| Water vapour | `water_vapour` | Cloudy Marble | The globe, to about 70 degrees north and south | The newest picture, every 3 hours |
| Smoke | `smoke` | Cloudy Marble (a forecast model) | The globe | The newest picture, every 6 hours |
| Dust | `dust` | Cloudy Marble (a forecast model) | The globe | The newest picture, every 6 hours |

::: details More about layers
- **Switching a layer off** deletes its pictures at once, from every source it has used, so the page asks first when the layer holds any.
- **What it was sent:** for administrators the detail of an enabled layer charts the megabytes and requests of the last 48 hours. The [Usage](#usage) sub-tab has all layers together.
- **A layer of your own** is a tile like the others, under the **Your own** filter. Its address and its form are on the [Sources](#your-own-sources) sub-tab.
- **The credit** of the layer's provider is at the foot of its detail, with links to the provider's page, its terms and its licence.
- **A newest-only layer** (clouds) has no past at its provider: its history starts when you enable it and grows from there. On the timeline says so.
- **Forecasts** are fetched for the current hour. A time further ahead is fetched when a display's timeline reaches it, and kept until a newer forecast replaces it.
- **How often:** each layer is checked as often as its provider publishes, never faster, and LCARdS keeps well inside each provider's request limits.
:::

## Alert Feeds

**The Alert feeds sub-tab switches on feeds of outlined areas, such as weather alert areas, which an astrometrics card draws on a map or a globe.** A feed is fetched like a layer: on your Home Assistant server, and only while a display shows it.

- **A feed is for showing.** It draws alerts in LCARdS and makes no entities. For a notification or an automation, use an alert integration of Home Assistant; the two work side by side.
- **A tile for each feed** has its switch, its source and how many areas it holds now. Its picture is the feed's own areas, drawn in the colour of their severity over the ground the feed covers.
- **Four countries are built in**, each off until you switch it on. None needs a key.

| Feed | Id | Source | Texts in |
|---|---|---|---|
| Weather alerts, Canada | `alerts_canada` | Environment and Climate Change Canada | English, French |
| Weather alerts, Germany | `alerts_germany` | Deutscher Wetterdienst | German |
| Weather alerts, Norway | `alerts_norway` | MET Norway | English, Norwegian |
| Weather alerts, United States | `alerts_united_states` | National Weather Service | English |

**Which one to use:**

| You want | Use |
|---|---|
| Alerts outlined on the map, in one of the four countries | The built-in feed |
| Alerts outlined on the map, from a service that publishes GeoJSON polygons | A feed of your own |
| Alerts of a country without a feed, or of an integration you already have | [Alerts from an entity](#alerts-from-an-entity): a ring round the place, no outline |
| A notification or an automation when an alert comes | A Home Assistant integration, such as MeteoAlarm or NWS Alerts |
| Earthquakes, lightning and other points | A Home Assistant integration that adds geolocation entities, shown as [events](../cards/astrometrics/objects/surfaces) |

- **Alerts from an entity** come from an integration you already have, such as MeteoAlarm. See [Alerts from an Entity](#alerts-from-an-entity).
- **The detail** of the picked feed says how many areas it holds, when it was last checked and when it is checked next, on how many displays it shows, and how many alert checks the last 24 hours took.
- **Language:** a feed in more than one language follows Home Assistant's language. The Language choice sets it for everyone: Auto, or one of the languages the feed has.
- **Check for changes:** how often an enabled feed is checked while a display shows it: every 5, 10, 15 or 30 minutes, 10 unless an administrator chooses another. Norway's service allows 10 minutes at the least. A new alert can appear on a display that much later than its source publishes it.
- **Add a feed of your own** is a tile of its own, with **Allow your own sources** on (under [Sources](#your-own-sources)). It takes the address of a GeoJSON feature collection with polygons, and the credit its source asks for. The feed gets an id that starts with `user_`. It is checked once as soon as it is added, so its tile says what came back. **No outlines** means the source sent entries but no polygons: points, such as earthquakes, come in as [events](../cards/astrometrics/objects/surfaces) through their Home Assistant integration.

```yaml
# An astrometrics card that draws a feed on a map
type: custom:lcards-astrometrics-card
objects:
  - type: map
    id: region
    latlon: [45, -84]
    span: 1600
  - type: areas
    object: region
    feed: alerts_canada
```

::: details More about alert feeds
- **For display only.** Alerts are shown as received, unchanged, and can be late or missing. Follow your official weather service.
- **Looking costs nothing:** the page draws a feed's picture from the areas your server already holds. Opening the page never makes the server ask the source.
- **Alerts go first:** LCARdS sends a provider at most 2,000 requests a day. When that is used up pictures wait, and alert feeds are still checked (up to 600 times a day for one provider).
- **What is fetched:** the whole feed in one request, as often as **Check for changes** says and only while a display shows it. Ended alerts are left out, and outlines are thinned so a tablet draws them easily.
- **The United States:** a storm warning has an outline of its own, and most other alerts name forecast zones. Each zone's outline is fetched once and kept for months, a few at a time and those near your home first; where your home is never leaves your server. The first time that can take most of an hour while a display shows the feed, and the detail says how many alerts are waiting for an outline. An alert shows when its whole outline is there.
- **Germany's levels** are drawn in the nearest colours: level 1 yellow, level 2 orange, levels 3 and 4 red.
- **Left out:** the detail says when a feed has areas that are not shown: the least severe go first when there are more than 500, and so do areas the source has but did not send. An alert text longer than 4,000 characters is cut and ends in "[...]".
- **A feed of your own** is read as GeoJSON: polygons are the shapes; the title comes from `headline`, `title`, `event` or `name`, the text from `description` and `instruction`, the area from `areaDesc`, the end from `expires` or `ends`, and the severity from `severity` (minor, moderate, severe, extreme). The names can be in capitals or not. A test message is left out. A feature without a polygon is left out.
- The same guards apply as to a source of your own: an https address on the internet unless **Allow local sources** is on, at most 2 MB. A feed of your own cannot use a key, and an address that names one is refused. Its address is for administrators only.
- **Switching a feed off** deletes the alerts it last received, so the page asks first when it holds any.
- **Delete** on a feed of your own deletes it and the areas it last received, after asking.
- The keys of the `areas` object are on the [areas](../cards/astrometrics/objects/surfaces#areas) page.
:::

### Alerts from an Entity

**An alert sensor of an integration you already have can be a feed too: you pick the sensor and the place its alerts are for.** Such alerts have a text and times but no outline.

- **To add one,** pick **Add alerts from an entity** under **From an entity, with no outline**, then the entity, the place (a zone, a person or a device tracker) and a name. The feed gets an id that starts with `entity_`.
- **On a map** the place gets a dashed ring in the colour of the alert: dashed, because it is not where the alert ends.
- **Everything else** works as for an alert with an outline: the list, the count, the band over the map and the bar on the timeline.
- **Nothing is fetched:** the alerts are read from the entity in your Home Assistant, as often as it changes.

::: details Which entities can be read
| The entity has | Such as | What is read |
|---|---|---|
| A list in the attribute `alerts` or `warnings` | NWS Alerts, Weather Alerts | An alert for each entry, with the same names as a GeoJSON feed |
| Numbered attributes (`warning_1_headline`, `alert_1`) | Deutscher Wetterdienst, Environment Canada | An alert for each number |
| A colour for each hazard | Météo-France | An alert for each hazard that is not green |
| One alert in its attributes (`headline` or `event`) | MeteoAlarm | That alert |
| A `type`, a `level` and times | GeoSphere Austria | That alert |
| Only that there is one (on, or a number above 0) | NINA | One alert with the entity's name, without a severity |
:::

## Sources

**The Sources sub-tab shows every provider as a tile with what it feeds, and is where its key and its credit are.** Use it to see where your pictures come from, to give a provider the key it needs, and to add a source of your own.

- **A tile** shows pictures of the layers the source can feed, how many of them are on, and a word: **In use**, **Not used** or **Needs a key**.
- **Feeds** in the picked source's detail lists each layer the source can feed, with the layer's switch. A layer that takes its pictures from another source says which, and **Use this source** switches it over. The source's alert feeds are listed too.
- **Key:** a source that needs a key of your own has a key field in its detail. The key is stored on the server and never shown again, to anyone; **Replace** stores another and **Delete** removes it, after asking.
- **Credit** has the words the provider asks you to show, with links to its page, its terms and its licence. The providers let you use their pictures on the condition that the credit is shown with them.
- **Requests** (administrators) says how many requests the source's layers and feeds made in the last 24 hours, with a link to [Usage](#usage).

::: details More about credits
- **On a card,** each visible layer shows its provider's short credit line as a [source tag](../cards/astrometrics/layers#source-tags). A tap on the tags opens the full text on the card.
- **Hidden tags:** if you hide the tags on a card, show the credits somewhere else on that dashboard.
:::

## Your Own Sources

**Under Your own, the Sources sub-tab adds a source of your own: map tiles, a WMS or a single picture.** Use it for a radar of your country, a local model or your own map server. Your Home Assistant server fetches it like a built-in source, and it feeds either a built-in layer or a layer of its own.

- Your own sources are off until an administrator switches on **Allow your own sources**. Only administrators see them.
- **Add a source of your own** opens a form in the detail's place, in four numbered sections in the order you fill them: Where it comes from, What it feeds, Area and time, Credit and key.
- **Fill in an example** puts a working source in the form (NASA's Earth at night, as map tiles), so you can see what each field takes.
- **Test** stands on the picture at the top of the form. It fetches one picture from the source as the form has it and shows it there, with its size, how many requests it took and how long. Nothing is stored and nothing is added, so you can try an address before you keep it. A source that fails says why.
- **What it feeds** is a choice of two. **A built-in layer**: dashboards that show that layer can show your source, with no change to them. **A layer of its own**: it gets a tile under Layers and an id that starts with `user_`, made from its name, for your cards: `layer: user_my_radar`.
- **A source for a built-in layer is used only once it is picked.** Saving asks "Use it for Clouds now?": **Use it now** switches the layer over, **Not now** only saves the source. Its tile says **Not picked** until the layer's [Source](#layers) list, or **Use this source** in its own detail, picks it.
- A source's address is for administrators only. Other users of your Home Assistant see the layer's name, its credit and its pictures, never where they come from.
- You are responsible for what you point LCARdS at. The form asks you to confirm that you may use the source; many sources allow personal use and ask for a credit.

```yaml
# A sphere layer that shows a layer of your own
type: custom:lcards-astrometrics-card
objects:
  - type: sphere
    image: builtin:earth_blue_marble
    layers:
      - layer: user_my_radar
```

| In the form | What to enter |
|---|---|
| Name | What the source is called. Its id comes from it: "My radar" becomes `user_my_radar` |
| Source type | Map tiles, WMS or One picture |
| Address | For tiles, an address with `{z}`, `{x}` and `{y}`. For a WMS, the service address without a query. With a picture for each time, `{time}` or `{date}` where the time goes |
| WMS layer name, WMS version | WMS only: the `LAYERS` value, and 1.3.0 or 1.1.1 |
| Projection of the picture | WMS and single pictures: latitude and longitude, or Web Mercator. Map tiles are always Web Mercator |
| A built-in layer, Layer | The built-in layer the source feeds. The source is then of that layer's kind |
| A layer of its own, Kind | Overlay for a mostly see-through layer (clouds, rain, radar); Field for one that covers the planet (temperature) |
| Covers | The globe, or A region: then enter the box's west, south, east and north edges in degrees |
| Time | Only the newest picture, or A picture for each time |
| Changes about every, A new picture every | How often the source publishes |
| Check every | Minutes, at least 5. A source is only checked while a display shows it |
| Keep | How far back pictures are kept for a timeline |
| Credit line, Credit link | The words the source asks you to show, and its page or terms. Both are required: the source tag on a card shows the text |
| The source needs a key | Where the key is sent (a parameter or a header) and under which name, and the key itself. Test sends the key without storing it; adding the source stores it |

::: details More about your own sources
- **For a built-in layer:** the layer's own Source list still offers the built-in source, and deleting your source brings it back. While your source is paused the built-in one steps in.
- **A region is sharper:** a source that covers a box is kept as a picture of that box alone, so it has far more detail on a regional map than a picture of the whole globe.
- **Map tiles** are fetched at the deepest zoom that needs at most 64 tiles for the area, then joined into one picture. LCARdS turns Web Mercator into the latitude and longitude picture a globe needs; beyond 85 degrees north and south, where Web Mercator ends, the layer is clear.
- **A tile that fails:** where the source has no tile (an empty stretch of sea) the picture is clear there. When a tile fails for another reason (the server is down, it does not answer) no picture is kept from that try: the layer shows its last good one, says what failed, and tries again.
- **Pictures** must be PNG, JPEG or WebP, at most 20 MB.
- **A test counts:** Test goes through the same checks and the same hourly limits as the source itself, and a tile source asks for all its tiles. Changing the form clears the last answer.
- **Keys:** a key is never part of the address. It is stored on the server, sent only to that source and never shown again. An address with a parameter that names a key (`key`, `apikey`, `appid`, `token` and the like) is refused: switch on **The source needs a key** and enter it there.
- **Testing a source that has a key:** a key typed in the form is the one sent. With the field empty the stored key is sent, and only while the address still points at the host the key was stored for; after changing the host, type the key again.
- **Allow your own sources, off and on:** switching it off stops every source and feed of your own from being fetched or offered. Their settings, switches and keys are kept, and switching it on again brings them back as they were.
- **A source that keeps failing** is tried again with longer waits, up to an hour. After a day of failures it is paused and says so; press **Resume** once the source works again.
- **Delete** on a source deletes it with its key and its pictures, after asking.
:::

::: details What LCARdS will not fetch
Because the server fetches these addresses on a schedule, it holds them to a few rules that a built-in source does not need.

- **Only https addresses on the internet.** An address on your own network, on the Home Assistant machine itself or without a host name is refused, also when a public address redirects to one. A numeric address is written as four plain numbers; short or hexadecimal forms are refused.
- **Allow local sources** lifts that rule, for a tile or map server you run yourself: plain http and addresses on your own network are then accepted. Leave it off otherwise. It cannot be switched off while a source still needs it.
- **Not too often:** a source is checked at most every 5 minutes, and all your own sources together ask one host for at most 60 pictures and 1,000 requests an hour.
:::

## Usage

**The Usage sub-tab shows what was asked of each provider, what each layer was sent and what the cache holds, against the limits LCARdS keeps.** It is for administrators, and it is where to look when the cache fills up or a provider is asked more than you expect. The numbers are live: they change on the page as your server fetches, with no reload.

- **Four totals** come first: the cache on disk, and the requests, the megabytes received and the failed fetches of the last 24 hours. Requests names the provider closest to its limit.
- **Cache on disk** has the cache's size and **Clear all**. The pictures are kept in the Home Assistant cache folder, up to the **Largest size** you set. The default is 500 MB: a forecast layer that is played through its ten days keeps a picture of about 2 MB for each step. Clear all deletes every picture, after asking.
- **Sources** has a tile for each provider's server with its requests of the last 24 hours as a bar against the limit of 2,000, and its alert checks against their own limit of 600.
- **Layers and feeds** has a tile for each layer and feed with what it received, its requests, and its cache as one bar: bright is what it holds now, grey is about what it holds once its history is full. The chips sort the tiles: Megabytes, Requests, Cache or Failed.
- **Pick a tile** to see it alone beside the tiles. A provider shows its requests against the limits. A layer shows what it received and its requests over time, its cache, a **Clear** that deletes the pictures of that source alone, and a link that opens it under Layers. With nothing picked, all layers are stacked in one chart, with the cache by layer under it.
- **48 hours or 30 days** at the top sets the time the charts cover: by the hour, or by the day.
- **Open the log** opens Home Assistant's own log, filtered to LCARdS. When a layer or feed starts to fail, the reason is written there once; nothing is logged for each request.
- **Limits** lists the limits LCARdS holds itself to: the dashed lines in the charts. They are fixed.
- **Left over** appears when the cache has a folder that belongs to no layer any more, with its size and a Delete.

::: details More about the numbers
- They are counted on your Home Assistant server and kept for 30 days: by the hour for two days, then as a total a day. They are kept beside the cache, so they are not in backups.
- **A provider's chart:** over 48 hours a line shows the requests of the 24 hours up to each hour, which is what the limit is measured on, with the limit as a dashed line; the bars are each hour on its own. Alert checks have their own line and limit. Over 30 days each day's bar stands against the day's limit.
- **A provider's name:** a provider with more than one server has a tile for each (Environment and Climate Change Canada has one for its maps and one for its alerts), because the limit is counted for each. A server nothing was asked of since Home Assistant started shows its address alone.
- A restart does not reset the day's requests: the limit holds across it.
- A map tile is one request, so a picture of tiles counts as many requests as it has tiles.
- "When full" is the average size of the pictures a source has now, times the pictures its history (and a forecast's time ahead) keeps. A layer with no pictures yet has no size to go by. A forecast only fetches the time ahead that a display asks for, so it reaches "when full" when a timeline is played through.
- Close to a provider's limit, pictures wait until earlier requests are a day old; alert checks still go.
- Testing a source of your own counts for its provider, not for a layer.
:::

::: details More about the cache
- **A full cache:** the oldest pictures go first, across all layers. The newest picture of a layer in use always stays.
- **Backups:** the cache folder is left out of Home Assistant backups and survives LCARdS updates. Anything in it is fetched again when it is missing.
:::

## From Automations

**Two actions do the same from an automation or a script:** [`lcards.weather_refresh`](./ha-actions#lcards-weather-refresh) and [`lcards.weather_clear_cache`](./ha-actions#lcards-weather-clear-cache).

```yaml
# Fetch the radar as soon as a rain sensor reports rain
action: lcards.weather_refresh
data:
  layer: radar_north_america
```
