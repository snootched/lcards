---
description: "Weather sources in LCARdS: enabling the weather layers your dashboards show, choosing a source, how much history is kept, the cache, and the credit each provider asks for. In LCARdS Config > Weather sources."
---

# Weather Sources

**LCARdS can show live weather on a globe: clouds, rain, radar and forecasts. LCARdS Config > Weather sources is where an administrator chooses which of these layers the household uses.** The LCARdS integration fetches the pictures once on your Home Assistant server and every display shows them from there.

- Every layer is off on a new installation. Nothing is fetched for a layer that is off.
- An enabled layer is fetched only while a display is showing it, and for a day after. A tablet that sleeps at night costs the providers nothing.
- No display contacts a weather provider: tablets and phones only talk to your own Home Assistant.

::: tip Try it
Open **LCARdS Config > Weather sources** (`/lcards-config?tab=weather`), switch on **Clouds**, then add `layer: clouds` to a sphere on an astrometrics card: [Sphere Layers](../cards/astrometrics/layers#weather-layers).
:::

---

## Layers

**One row per weather layer, with a switch that enables it.** Under an enabled layer the row says whether a display is using it, when it was last and will next be fetched, and how many pictures the cache holds.

- **Source:** a layer that can come from more than one provider has a picker. A source marked optional is never used unless you pick it.
- **History kept:** how far back pictures are kept, which is how far back a display can scroll in time. A forecast layer keeps its own past and has no setting.
- **Refresh** fetches the layer now. **Clear** deletes its pictures; they are fetched again when a display next shows the layer.
- A layer whose last fetch failed says why. LCARdS tries again by itself, waiting longer each time, up to an hour.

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

::: details More about layers
- **Switching a layer off** deletes its pictures at once.
- **A newest-only layer** (clouds) has no past at its provider: its history starts when you enable it and grows from there.
- **Forecasts** are fetched for the current hour. A time further ahead is fetched when a display's timeline reaches it, and kept.
- **How often:** each layer is checked as often as its provider publishes, never faster, and LCARdS keeps well inside each provider's request limits.
:::

## Sources and Credits

**The Sources section lists each provider with the credit it asks for, and the Credits section collects the credit of every layer you enabled.** The providers let you use their pictures on the condition that the credit is shown with them.

- On a card, each visible layer shows its provider's short credit line as a [source tag](../cards/astrometrics/layers#source-tags). A tap on the tags opens the full text on the card.
- If you hide the tags on a card, show the credits somewhere else on that dashboard.
- A source that needs a key of your own has a key field here. The key is stored on the server and never shown again, to anyone.

## Cache

**The pictures are kept in the Home Assistant cache folder, up to a size you set.** The default is 500 MB: a forecast layer that is played through its ten days keeps a picture of about 2 MB for each step.

- When the cache is full, the oldest pictures go first, across all layers. The newest picture of a layer in use always stays.
- The cache folder is left out of Home Assistant backups and survives LCARdS updates. Anything in it is fetched again when it is missing.
- **Clear all** deletes every picture.

## From Automations

**Two actions do the same from an automation or a script:** [`lcards.weather_refresh`](./ha-actions#lcards-weather-refresh) and [`lcards.weather_clear_cache`](./ha-actions#lcards-weather-clear-cache).

```yaml
# Fetch the radar as soon as a rain sensor reports rain
action: lcards.weather_refresh
data:
  layer: radar_north_america
```
