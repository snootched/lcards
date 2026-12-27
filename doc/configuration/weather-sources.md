---
description: "Weather sources in LCARdS: enabling the weather layers your dashboards show, choosing a source, area feeds such as weather alert areas, adding a layer of your own from map tiles or a WMS, how much history is kept, the cache, and the credit each provider asks for. In LCARdS Config > Weather sources."
---

# Weather Sources

**LCARdS can show live weather on a globe: clouds, rain, radar and forecasts. LCARdS Config > Weather sources is where an administrator chooses which of these layers the household uses.** The LCARdS integration fetches the pictures once on your Home Assistant server and every display shows them from there.

- Every layer is off on a new installation. Nothing is fetched for a layer that is off.
- An enabled layer is fetched only while a display is showing it, and for a day after. A tablet that sleeps at night costs the providers nothing.
- No display contacts a weather provider: tablets and phones only talk to your own Home Assistant.

::: warning For display only
Weather data here comes from the feeds you switch on and is shown as received: it can be late, incomplete or wrong. LCARdS is for interest and entertainment, not a safety device. Do not rely on it for decisions about safety, health or travel; follow your official weather service.
:::

::: tip Try it
Open **LCARdS Config > Weather sources** (`/lcards-config?tab=weather`), switch on the **Clouds** tile, then add `layer: clouds` to a sphere on an astrometrics card: [Sphere Layers](../cards/astrometrics/layers#weather-layers).
:::

---

## The Page

**The page has a sub-tab for each thing you do there.** The first two say in their names how many layers and feeds are on.

| Sub-tab | What it is for |
|---|---|
| [Layers](#layers) | Every weather layer as a picture tile with its switch, and the detail of the one you pick |
| [Area feeds](#area-feeds) | Feeds of outlined areas, such as weather alert areas |
| [Your own layers](#your-own-layers) | A layer from a source of your own (administrators) |
| [Use](#use) | What was asked of each provider and what the cache holds (administrators) |
| [Settings and credits](#settings-and-credits) | The cache's size, keys, and the credit of every layer you enabled |

An address can open the page on a sub-tab: `/lcards-config?tab=weather&sub=use` (`layers`, `areas`, `own`, `use` or `settings`).

## Layers

**Every weather layer is a tile with its picture, its provider and a switch that enables it.** The layers that are on stand first, under **On**; the rest are under **Available**. Pick a tile to see what the layer is and what it costs.

- **Finding a layer:** type in **Search layers** (a name, an id or a provider), or pick a filter: In use, Not in use, Fields, Overlays, Forecast, or Your own.
- **A tile's word** says how an enabled layer runs: **In use** (a display shows it, so it is fetched on schedule), **Not in use** (it is on, but no display shows it, so nothing is fetched), or **Fetch failed**. A layer that cannot run says why: **Needs a key** or **Paused**.
- **The picture** is the newest one your server holds for the layer, over a night map of the Earth. A layer that holds none yet shows a drawing of what such a layer looks like, marked **Sample**: it is not weather data.
- **The detail** of the picked layer has a larger picture (with the colour scale of a field), its source, when it was last and will next be fetched, what it covers, how many pictures the cache holds and how many it holds when its history is full, and the requests of the last 24 hours. On a wide page it stands beside the tiles; on a narrow one it opens under the picked tile's row, and a second pick closes it.
- **Source:** a layer that can come from more than one provider has a picker in its detail. A source marked optional is never used unless you pick it.
- **History kept:** how far back pictures are kept, which is how far back a display can scroll in time. A forecast layer keeps its own past and has no setting.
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
- **Switching a layer off** deletes its pictures at once, so the page asks first when the layer holds any.
- **What it was sent:** for administrators the detail of an enabled layer charts the megabytes and requests of the last 48 hours. The [Use](#use) sub-tab has all layers together.
- **A layer of your own** is a tile like the others, under the **Your own** filter. Its address and its form are on the [Your own layers](#your-own-layers) sub-tab.
- **The credit** of the layer's provider is at the foot of its detail, with links to the provider's page, its terms and its licence.
- **A newest-only layer** (clouds) has no past at its provider: its history starts when you enable it and grows from there.
- **Forecasts** are fetched for the current hour. A time further ahead is fetched when a display's timeline reaches it, and kept until a newer forecast replaces it.
- **How often:** each layer is checked as often as its provider publishes, never faster, and LCARdS keeps well inside each provider's request limits.
:::

## Area Feeds

**The Area feeds sub-tab switches on feeds of outlined areas, such as weather alert areas, which an astrometrics card draws on a map or a globe.** A feed is fetched like a layer: on your Home Assistant server, and only while a display shows it.

- **Weather alerts, Canada** (`alerts_canada`) is built in: the warnings, watches, advisories and statements of Environment and Climate Change Canada, with their outlines.
- A feed is off until you switch it on. Under an enabled feed the row says how many areas it holds and when it was last fetched.
- **Language:** a feed in more than one language follows Home Assistant's language. The Language choice sets it for everyone: Auto, English or French.
- **Check for changes:** how often an enabled feed is checked while a display shows it: every 5, 10, 15 or 30 minutes, 10 unless an administrator chooses another. A new alert can appear on a display that much later than its source publishes it.
- **A feed of your own:** with **Allow your own layers** on, **Add a feed of your own** takes the address of a GeoJSON feature collection with polygons, and the credit its source asks for. It gets an id that starts with `user_`.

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

::: details More about area feeds
- **For display only.** Alerts are shown as received, unchanged, and can be late or missing. Follow your official weather service.
- **Alerts go first:** LCARdS sends a provider at most 2,000 requests a day. When that is used up pictures wait, and area feeds are still checked (up to 600 times a day for one provider).
- **What is fetched:** the whole feed in one request, as often as **Check for changes** says and only while a display shows it. Ended alerts are left out, and outlines are thinned so a tablet draws them easily.
- **Left out:** the page says when a feed has more areas than are shown ("12 more left out"): the least severe go first when there are more than 500, and so do areas the source has but did not send. An alert text longer than 4,000 characters is cut and ends in "[...]".
- **A feed of your own** is read as GeoJSON: polygons are the shapes; the title comes from `headline`, `title`, `event` or `name`, the text from `description`, the area from `areaDesc`, the end from `expires` or `ends`, and the severity from `severity` (minor, moderate, severe, extreme). A feature without a polygon is left out.
- The same guards apply as to a layer of your own: an https address on the internet unless **Allow local sources** is on, at most 2 MB. A feed of your own cannot use a key, and an address that names one is refused. Its address is for administrators only.
- The keys of the `areas` object are on the [areas](../cards/astrometrics/objects/surfaces#areas) page.
:::

## Your Own Layers

**The Your own layers sub-tab adds a weather layer from a source of your own: map tiles, a WMS or a single picture.** Use it for a radar of your country, a local model or your own map server. Your Home Assistant server fetches it like a built-in layer, and a dashboard names it like one.

- Your own layers are off until an administrator switches on **Allow your own layers**. Only administrators see the sub-tab.
- **Add layer** opens a form in groups: Source (a name and the address), Area (what the layer covers), Time (how often it changes), Use and credit, and Key. On a wide page the groups stand side by side.
- **Fill in an example** puts a working source in the form (NASA's Earth at night, as map tiles), so you can see what each field takes.
- **Test** fetches one picture from the source as the form has it and shows it in the form's Test group, with its size, how many requests it took and how long. Nothing is stored and no layer is added, so you can try an address before you keep it. A source that fails says why.
- A layer's address is for administrators only. Other users of your Home Assistant see the layer's name, its credit and its pictures, never where they come from.
- You are responsible for what you point LCARdS at. The form asks you to confirm that you may use the source; many sources allow personal use and ask for a credit.
- A layer of your own gets an id that starts with `user_`, made from its name. Use that id wherever a layer is named: `layer: user_my_radar`.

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
| Name | What the layer is called. Its id comes from it: "My radar" becomes `user_my_radar` |
| Kind | Overlay for a mostly see-through layer (clouds, rain, radar); Field for one that covers the planet (temperature) |
| Source type | Map tiles (XYZ), WMS or A single picture |
| Address | For tiles, an address with `{z}`, `{x}` and `{y}`. For a WMS, the service address without a query. With a picture for each time, `{time}` or `{date}` where the time goes |
| WMS layer name, WMS version | WMS only: the `LAYERS` value, and 1.3.0 or 1.1.1 |
| Projection of the picture | WMS and single pictures: latitude and longitude, or Web Mercator. Map tiles are always Web Mercator |
| Covers a region | Switch it on for a layer of one country or region and enter the box's west, south, east and north edges in degrees |
| Time | Only the newest picture, or A picture for each time |
| A new picture every | How often the source publishes |
| History kept | How far back pictures are kept for a timeline |
| Check for a new picture every | Minutes, at least 5. A layer is only checked while a display shows it |
| Use it for | A layer of its own, or in place of a built-in layer's source |
| Credit text, Credit link | The words the source asks you to show, and its page or terms. Both are required: the source tag on a card shows the text |
| The source needs a key | Where the key is sent (a parameter or a header) and under which name, and the key itself. Test sends the key without storing it; adding the layer stores it |

::: details More about your own layers
- **In place of a built-in layer:** with "Use it for" set to a built-in layer, dashboards that show that layer show your source without a change. The layer's own Source picker still offers the built-in source, and removing your layer brings it back.
- **A region is sharper:** a layer that covers a box is kept as a picture of that box alone, so it has far more detail on a regional map than a picture of the whole globe.
- **Map tiles** are fetched at the deepest zoom that needs at most 64 tiles for the area, then joined into one picture. LCARdS turns Web Mercator into the latitude and longitude picture a globe needs; beyond 85 degrees north and south, where Web Mercator ends, the layer is clear.
- **A tile that fails:** where the source has no tile (an empty stretch of sea) the picture is clear there. When a tile fails for another reason (the server is down, it does not answer) no picture is kept from that try: the layer shows its last good one, says what failed, and tries again.
- **Pictures** must be PNG, JPEG or WebP, at most 20 MB.
- **A test counts:** Test goes through the same checks and the same hourly limits as the layer itself, and a tile source asks for all its tiles. Changing the form clears the last answer.
- **Keys:** a key is never part of the address. It is stored on the server, sent only to that source and never shown again. An address with a parameter that names a key (`key`, `apikey`, `appid`, `token` and the like) is refused: switch on **The source needs a key** and enter it there.
- **Testing a layer that has a key:** a key typed in the form is the one sent. With the field empty the stored key is sent, and only while the address still points at the host the key was stored for; after changing the host, type the key again.
- **Allow your own layers, off and on:** switching it off stops every layer and feed of your own from being fetched or offered. Their settings, switches and keys are kept, and switching it on again brings them back as they were.
- **A layer that keeps failing** is tried again with longer waits, up to an hour. After a day of failures it is paused and says so; press **Resume** once the source works again.
- **Delete** on a layer deletes it with its key and its pictures, after asking. **Delete** on a feed of your own deletes it and the areas it last received.
:::

::: details What LCARdS will not fetch
Because the server fetches these addresses on a schedule, it holds them to a few rules that a built-in layer does not need.

- **Only https addresses on the internet.** An address on your own network, on the Home Assistant machine itself or without a host name is refused, also when a public address redirects to one. A numeric address is written as four plain numbers; short or hexadecimal forms are refused.
- **Allow local sources** lifts that rule, for a tile or map server you run yourself: plain http and addresses on your own network are then accepted. Leave it off otherwise. It cannot be switched off while a layer still needs it.
- **Not too often:** a layer is checked at most every 5 minutes, and all your own layers together ask one host for at most 60 pictures and 1,000 requests an hour.
:::

## Use

**The Use sub-tab charts what was asked of each provider, what each layer was sent and what the cache holds, against the limits LCARdS keeps.** It is for administrators, and it is where to look when the cache fills up or a provider is asked more than you expect. The numbers are live: they change on the page as your server fetches, with no reload.

- **48 hours or 30 days** at the top sets the time the charts cover: by the hour, or by the day.
- **Requests to providers:** the requests to one provider's server, all layers and feeds together. Over 48 hours a line shows the requests of the 24 hours up to each hour, which is what the limit is measured on, with the limit of 2,000 as a dashed line; the bars are each hour on its own. Alert checks have their own line and their own limit of 600. Over 30 days each day's bar stands against the day's limit.
- **By layer:** what each layer and feed was sent, stacked: megabytes, requests, new pictures or failed fetches.
- **Cache by layer:** what each layer holds now and about what it holds once its history is full. All layers together stand against the cache's size, drawn as a dashed line.
- **Layers and feeds** has the same in numbers for the last 24 hours, and a **Clear** that deletes the pictures of that source alone.
- **Limits** lists the limits LCARdS holds itself to: the dashed lines in the charts. They are fixed.
- **Open the log** opens Home Assistant's own log, filtered to LCARdS. When a layer or feed starts to fail, the reason is written there once; nothing is logged for each request.
- **Left over** appears when the cache has a folder that belongs to no layer any more, with its size and a Delete.

::: details More about the numbers
- They are counted on your Home Assistant server and kept for 30 days: by the hour for two days, then as a total a day. They are kept beside the cache, so they are not in backups.
- A restart does not reset the day's requests: the limit holds across it.
- A map tile is one request, so a picture of tiles counts as many requests as it has tiles.
- "When full" is the average size of the pictures a source has now, times the pictures its history (and a forecast's time ahead) keeps. A layer with no pictures yet has no size to go by. A forecast only fetches the time ahead that a display asks for, so it reaches "when full" when a timeline is played through.
- Close to a provider's limit, pictures wait until earlier requests are a day old; alert checks still go.
- Testing a layer of your own counts for its provider, not for a layer.
:::

## Settings and Credits

**The Settings and credits sub-tab has the cache's size, the providers with their keys, and the credit of every layer you enabled.**

- **Cache:** the pictures are kept in the Home Assistant cache folder, up to a size you set. The default is 500 MB: a forecast layer that is played through its ten days keeps a picture of about 2 MB for each step. **Clear all** deletes every picture, after asking.
- **Sources** lists each provider with the credit it asks for. A source that needs a key of your own has a key field there. The key is stored on the server and never shown again, to anyone; **Delete** removes it, after asking.
- **Credits** collects the credit of every layer and feed you enabled. The providers let you use their pictures on the condition that the credit is shown with them.

::: details More about the cache and the credits
- **A full cache:** the oldest pictures go first, across all layers. The newest picture of a layer in use always stays.
- **Backups:** the cache folder is left out of Home Assistant backups and survives LCARdS updates. Anything in it is fetched again when it is missing.
- **On a card,** each visible layer shows its provider's short credit line as a [source tag](../cards/astrometrics/layers#source-tags). A tap on the tags opens the full text on the card.
- **Hidden tags:** if you hide the tags on a card, show the credits somewhere else on that dashboard.
:::

## From Automations

**Two actions do the same from an automation or a script:** [`lcards.weather_refresh`](./ha-actions#lcards-weather-refresh) and [`lcards.weather_clear_cache`](./ha-actions#lcards-weather-clear-cache).

```yaml
# Fetch the radar as soon as a rain sensor reports rain
action: lcards.weather_refresh
data:
  layer: radar_north_america
```
