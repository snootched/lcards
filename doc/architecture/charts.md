# Chart Pipeline

> Internal architecture of `lcards-chart`: how `sources[]` become an Apache ECharts chart that follows Home Assistant history live.

---

## Overview

The chart card (`src/cards/lcards-chart.js`, `LCARdSChart extends LCARdSCard`, `CARD_TYPE = 'chart'`) draws with [Apache ECharts](https://echarts.apache.org) 6 (`echarts` `^6.1.0` in `package.json`), tree-shaken and loaded lazily in chunks per chart family. Everything that is not the card element lives in `src/charts/`, as small modules that are mostly pure functions and are unit-tested in `tests/charts/`:

| Module | Role |
|---|---|
| `chart-config-migration.js` | `migrateChartConfig()`: rewrites legacy chart configs into the canonical `sources[]` form, then `migrateChartStyle()` converts ApexCharts-era style keys. Pure, idempotent, no imports |
| `chart-sources.js` | `normalizeChartSources()`: migrates, then turns `sources[]` into series descriptors with a `kind` (`history`, `statistics`, `datasource`); `normalizeStateBands()`; `arrayChartProblem()` for range, box and candlestick types; `chartVariantProblem()` for a wind rose's sources |
| `chart-span.js` | `parseDuration()`, `computeSpan()`: the time window from `graph_span` and `span` |
| `chart-group-by.js` | `groupBy()`: buckets points (`avg`, `min`, `max`, `first`, `last`, `sum`, `median`, `delta`, `diff`, and the array functions `minmax`, `box`, `ohlc`) |
| `chart-series-fetcher.js` | `ChartSeriesFetcher`: loads every series, keeps it live, trims it to the window, throttles delivery |
| `chart-types.js` | Engine-neutral constants the card needs before the chart code loads: `VALID_CHART_TYPES`, `chartTypeOf()`, `CHART_TYPE_VARIANTS`, `chartVariantOf()`, `chartKindOf()` (see [Variants](#variants)), `LEGEND_ON_BY_DEFAULT`, `LATEST_VALUE_CHART_TYPES`, `TIME_AXIS_CHART_TYPES`, `CARTESIAN_CHART_TYPES`, `CHART_CARD_DEFAULTS`, `SYNC_WINDOW_STEP_MS`, `chartStyleDefaults()` |
| `chart-options-builder.js` | `buildChartOptions()`: the complete ECharts option (series included), by picking a family builder and adding the window, zoom, toolbox, thresholds, state bands and `style.echarts_options`; also `windowAxis()`, `timeAxisData()`, `expandCssVars()`. Shared by the card and the docs demos (`doc/.vitepress/theme/ChartDemo.vue`). Lazy: loaded with the chart code |
| `chart-format.js` | `formatDate()`, `formatValue()` (through `haFormatNumber()`), `timeLabelFormat()`, `createLabelFormatter()`, `createTooltipTemplate()`, `escapeHtml()`: engine-neutral label and tooltip formatting |
| `chart-time-labels.js` | `toWallClock()`, `pointsToWallClock()`, `chartTimeZone()`, `tooltipTimeFormatter()`, `useAmPm()`: time labels in Home Assistant's zone and clock |
| `chart-timeline.js` | `buildTimelineSeries()` (rangeBar rows and runs), `buildBandRuns()` (state bands), `timelineColor()`, `formatRunDuration()`, `defaultTimelineContext()` |
| `chart-state-runs.js` | `visibleRuns()`: runs of one state, short runs merged, filtered by `states` |
| `chart-sync-group.js` | `joinSyncGroup()`, `publishSyncTime()`, `publishSyncZoom()`: the `sync_group` registry |
| `echarts/loader.js` | `loadECharts(chartType, { renderer, variant })`: the base chunk plus the series modules a chart type (or variant) needs; `chartModuleKey()` |
| `echarts/chart-host.js` | `ChartHost`: the only code that touches an ECharts instance; `chartLocale()`, `loadChartFont()` |
| `echarts/style.js` | `style.*` turned into option pieces every family shares (palette, text, legend, tooltip box, animation, markers, fills, thresholds, state bands) |
| `echarts/tooltip.js` | `tooltipHeader()`, `tooltipRow()`: tooltip HTML for every family |
| `echarts/families/*.js` | One pure option builder per chart family (cartesian, timeline, heatmap, pie, gauge, radar, treemap) |
| `echarts/modules/*.js` | The ECharts imports per chunk: `base.js` (core, line, bar, scatter, custom, the components, canvas renderer), `pie`, `gauge`, `radar`, `treemap`, `candlestick`, `boxplot`, `svg` |

User-facing configuration: [Chart card](../cards/chart/) (series and time: [Series and Time](../cards/chart/series.md); old configs: [Upgrading](../cards/chart/upgrading.md)).

**History.** The card drew with ApexCharts until 2026.12.1. ApexCharts 5 and later are not MIT licensed (dual licence, a community licence with conditions), and LCARdS needs a permissive licence for everything it bundles, so the card moved to Apache ECharts (Apache-2.0). The LCARdS vocabulary (`sources`, `graph_span`, `group_by`, `state_bands`, `sync_group`, `style.*`, the chart type names) was kept; engine-specific style keys are migrated in memory (see [Migration and upgrade-on-open](#migration-and-upgrade-on-open)).

---

## Flow

```mermaid
flowchart TD
    CFG["card config<br/>setConfig(): migrateChartStyle()<br/>CoreConfigManager"] --> NORM["normalizeChartSources()<br/>migrateChartConfig() in memory"]
    NORM --> SERIES["series descriptors<br/>kind: history / statistics / datasource<br/>+ normalizeStateBands()"]
    SERIES --> FETCH["ChartSeriesFetcher.start([...series, ...bands], { graph_span, span })"]
    FETCH --> H["history: history/stream subscription<br/>(hass.connection.subscribeMessage)"]
    FETCH --> S["statistics: recorder/statistics_during_period<br/>(sendMessagePromise, refetched on a timer)"]
    FETCH --> D["datasource: DataSource.subscribe()<br/>main or processor buffer"]
    H --> FLUSH["_flush(), at most once per second<br/>windowPoints(): trim, carry, group_by"]
    S --> FLUSH
    D --> FLUSH
    FLUSH --> UPD["card._onSeriesUpdate(index, points)"]
    UPD -->|"first data in (all series, or 2.5 s)"| INIT["_initializeChart()<br/>import chart-options-builder.js (lazy)"]
    INIT --> HOST["ChartHost.create(container, { chartType, renderer, isCurrent })<br/>loadECharts(): echarts-base + family chunk<br/>loadChartFont()"]
    HOST --> OPTS["buildChartOptions()<br/>chartStyleDefaults + style + rule patches<br/>family builder + marks + zoom + echarts_options"]
    OPTS --> DRAW["ChartHost.setOption(option, { replace: true })"]
    UPD -->|"chart ready"| LIVE["_queueSeriesRedraw() (microtask)<br/>_draw(): buildChartOptions()<br/>setOption merge, zoom kept"]
    RULES["rule patch"] --> REPL["_draw({ replace: true })"]
    ALERT["alert mode / resize / sync minute tick"] --> LIVE
    REPL --> DRAW
```

1. **Config.** `setConfig()` (`lcards-chart.js:768`) tears down any existing chart (`_destroyChart()`: leaves the sync group, disconnects the resize observer, `ChartHost.dispose()`, generation counter bumped so a stale async init is dropped), converts ApexCharts-era style keys in memory (`migrateChartStyle(config).config`; only the style step, so invalid `sources` still fail validation), calls `LCARdSCard.setConfig()` (CoreConfigManager merges `CHART_CARD_DEFAULTS`: `chart_type: line`, `height: 300`), and restarts loading once the card has had its first update.
2. **First update.** `_handleFirstUpdate()` registers the card for rules (`_registerOverlayForRules(config.id || 'chart-<guid>', 'chart', tags)`) and calls `_startLoading()`.
3. **Loading.** `_startLoading()` (`lcards-chart.js:265`) normalizes the sources and state bands, shows the static SVG preview instead when there are no series (the card picker shows a picture of a real chart, `renderPickerPicture()`), waits for config processing (card-local `data_sources` must exist before a datasource series attaches), and starts a `ChartSeriesFetcher` with the series followed by the bands. A run counter makes sure only the latest call starts a fetcher.
4. **First draw.** The chart is not created on the first series: drawing one series and adding the others as they arrive rescales the axis mid-animation. `_onSeriesUpdate()` waits until every series has delivered once, or `FIRST_DATA_WAIT_MS` (2500 ms) with whatever arrived, then sets `_dataArrived`; `updated()` calls `_initializeChart()` once `.chart-container` has a real size.
5. **Init.** `_initializeChart()` (`lcards-chart.js:575`) imports `chart-options-builder.js` on first use (a module-level `chartBuilder`, so the builders stay out of the main chunk), builds the option, and awaits `ChartHost.create(container, { chartType, renderer, hass, fontFamily, onZoomChange, isCurrent })`. `isCurrent()` compares the generation counter and checks the container is still connected: a card reconfigured or disconnected while the chunks loaded gets `null` and makes no chart, so a stale create never touches the element a newer chart owns. The card then sends the option with `replace: true`, starts `_observeChartSize()`, joins its sync group (`_joinSyncGroup()`) and sets `_chartReady`.
6. **Live.** Later updates rebuild the whole option and merge it: `_onSeriesUpdate()` stores the points and `_queueSeriesRedraw()` calls `_draw()` (`lcards-chart.js:378`) once in a microtask, after the fetcher's flush has delivered every changed series; band updates are batched the same way (`_onBandUpdate()`). `_draw()` calls `ChartHost.setOption(option)` in merge mode (`replaceMerge: ['series']`, so a series that went away is removed), which keeps the chart's state: a zoomed chart stays zoomed. Until 2026-11-17 each series' delivery redrew on its own, so a minute tick on a four-series chart drew several times; `tests/browser/chart-redraws.spec.js` guards the single redraw. Since 2026-12-09 `_draw()` also waits while the card cannot be seen: an `IntersectionObserver` on the card and the page's `visibilitychange` (`_watchDrawVisibility()`) keep one draw due (`_drawDeferred`, a `replace` stays a `replace`) and make it when the card shows again, so a chart on a chatty sensor costs nothing off screen or in a hidden tab. Not in previews (the card editor dialog can report a card as off screen before its layout settles); the first draw is not held back. Same spec.

---

## The `sources[]` model

Each `sources[]` item is one series. `normalizeChartSources()` (`src/charts/chart-sources.js:52`) runs `migrateChartConfig()`, expands target sources (labels, areas, devices: one series per entity, through the card's `_targetEntities()`), drops items with neither `entity` nor `datasource` and gives the rest a `kind`:

| Item | `kind` | Data |
|---|---|---|
| `{ entity, attribute? }` | `history` | Recorder state history for the window, then live changes |
| `{ entity, statistics: { type, period } }` | `statistics` | Long-term statistics (`type` default `mean`, `period` default `hour`). For `chart_type: rangeArea` without `group_by`, `fetchMinMax` fetches `min` and `max` per period instead |
| `{ datasource, buffer? }` | `datasource` | An LCARdS DataSource: its main buffer, or the processor buffer named by `buffer`. The source can be card-local (`data_sources`) or defined by another card |

Every kind also takes `group_by: { func, duration, fill }` and the display keys (`name`, `unit`, `float_precision`, `type`, `curve`, `stroke_width`, `stroke_dash`, `color`, `opacity`, `yaxis_id`). The `ChartSeries` typedef in `chart-sources.js` lists them.

**Target sources.** When the entity, device or area registry is replaced, `_handleHassUpdate()` compares `_chartTargetKey()` (the entities every target source stands for) with the key loaded; if it changed, the chart is destroyed and loading restarts. A state change alone never does.

**Array chart types.** `rangeArea`, `rangeBar`, `boxPlot` and `candlestick` need array points (`ARRAY_CHART_TYPES`). `arrayChartProblem()` returns the message the card shows over the chart when a series cannot produce them: `rangeArea` needs `group_by.func: minmax` (or statistics, which fetch min/max), `boxPlot` needs `box`, `candlestick` needs `ohlc`, and `rangeBar` needs plain entity history (no statistics, data sources or `group_by`).

**rangeBar timeline.** `normalizeChartSources()` marks a rangeBar's history series `keepState`, so `historyStatesToPoints()` keeps each state as text and `windowPoints()` skips `group_by`. `buildTimelineSeries()` (`chart-timeline.js`) turns each source into a row: `visibleRuns()` (`chart-state-runs.js`) makes runs of one state, merges runs shorter than `min_duration`, filters by `states` (exact states, or the classes `active` / `inactive` / `unavailable` from `stateClass()`), and each run becomes `{ start, end, color, state, label }`. Colours (`timelineColor()`): the series' `color` (a colour or a state map read with `stateKeyFor()`), else `createTimelineColorer()` in `src/utils/ha-state-color.js`, a port of Home Assistant's `timeline-color.ts` chain (history unavailable/unknown colours, `stateColorProperties()` theme vars, `--graph-color-N` by option index or per new state); a state with no colour at all takes the series' palette colour. The card passes a `TimelineContext` (`_timelineContext()`: entity state objects, a colourer read from the card's computed style and kept per config, `resolveColor()` concrete, `hass.formatEntityState()`); docs demos and tests use `defaultTimelineContext()`.

`families/timeline.js` draws the rows as one ECharts `custom` series per source (`renderRun()`: a rectangle clipped to the plot, 70% of the row height, the state text inside with `overflow: 'truncate'` when the bar is wider than 24 px, text colour from `ColorUtils.contrastColor()`). The y axis is a category axis of row names (sources with the same name share a row unless `style.group_rows: false`), the x axis a real time axis, so a timeline zooms and syncs like the other charts. ECharts keeps only `value` of a data item, so each series' run details live in a closure the tooltip formatter reads: row, state swatch, start and end (`tooltipTimeFormatter()`), duration (`formatRunDuration()`). Bar colours live in the option, so an alert mode change (which redraws) recolours them.

**State bands** (`state_bands`). `normalizeStateBands()` turns each band into a `keepState` history series (states default `[active]`; none on chart types outside `STATE_BAND_CHART_TYPES`). The card starts the fetcher with `[...series, ...bands]`; `_onSeriesUpdate()` routes indexes past the series to `_onBandUpdate()`, which keeps `_bandPoints` and queues a redraw. `buildChartOptions({ bands, bandPoints })` moves band points to the wall clock and calls `buildBandRuns()` (same runs and colours as the timeline; transparent states skipped; `opacity` default `STATE_BAND_OPACITY` 0.2; an optional state label). `bandAreas()` (`echarts/style.js`) makes each run a `markArea` x range with an optional label in dark text on the band colour.

**Thresholds and the marks series.** `style.thresholds` and `style.zero_line` become `markLine` entries on the y axis (`thresholdLines()`: dashed or solid, label at the end in dark text on the line colour). Lines and band areas ride on one extra series (`marksSeries()`, id `lcards-marks`): `type: 'line'`, no data, `silent`, no tooltip and no legend entry. It is added only for time-axis chart types that are not latest-value types, and carries no lines on rangeBar and heatmap; horizontal `bar` gets neither lines nor bands.

**Display.** `_seriesDisplay()` names a series `name`, else the entity's `friendly_name`, else the entity id, else `<datasource> (<buffer>)`; the unit is `unit`, else the entity's `unit_of_measurement` (not for an attribute series).

---

## sync_group

`chart-sync-group.js` is a module-level registry: `Map<group, Set<SyncMember>>`, where a member is `{ showTime(time), applyZoom(window) }`. `publishSyncTime()` and `publishSyncZoom()` call every member of the group except the source. Every member hears the hover time and the zoom: members with other windows, timelines and heatmaps included (a time outside a member's window shows nothing there).

`_joinSyncGroup()` (`lcards-chart.js:618`) wires the card's `ChartHost` to it:

- **Hover out.** `ChartHost.onHoverTime()` listens to ECharts' `updateAxisPointer` event (the x axis value) and the zrender `globalout` event (null). The card publishes at most once per animation frame.
- **Hover in.** `ChartHost.showTime(time)` hides the tooltip and axis pointer when the time is null or outside `xWindow()`; otherwise it converts the time to a pixel (`convertToPixel({ xAxisIndex: 0 }, time)`) and dispatches `showTip` at the plot's vertical middle on charts with an axis tooltip (every series at that time), or `updateAxisPointer` with `currTrigger: 'mousemove'` on charts with a tooltip per item (timeline and heatmap, whose x axis has an `axisPointer` with `triggerTooltip: false`), which shows the time as the axis line only.
- **Zoom.** `ChartHost.onZoom()` reports zoom windows made on this chart (`{ min, max }` in x values, or null for a reset); the card publishes them with `publishSyncZoom()`, and members apply them with `ChartHost.applyZoom()` (`dataZoom` with `startValue`/`endValue`, or `start: 0, end: 100`).
- **No echoes.** `ChartHost` counts the actions it makes on another chart's behalf (`_withRemote()`); while that count is above zero, hover and zoom events are not reported, so a shown time or an applied zoom is never published back.
- **Same window.** Times are wall-clock values in Home Assistant's zone, the same on every card. `windowAxis()` ends a member's rolling window on the next whole minute (`SYNC_WINDOW_STEP_MS`, 60 s); the card sets a timer on each minute that calls `fetcher.refreshSpan()` and redraws, so members with the same span share the exact range.
- **Aligned plots.** In a sync group the cartesian, timeline and heatmap builders put the y labels in a fixed column (`SYNC_GROUP_LABEL_WIDTH`, 60 px, or `style.yaxis.labels.width`; labels truncated) with `outerBoundsMode: 'none'`, so every member's plot starts at the same x.
- **Leaving.** `_leaveSyncGroup()` (from `_destroyChart()` and `_onDisconnected()`) clears the minute timer and the pending frame, publishes a null hover time and leaves the registry.

`tests/charts/chart-sync-group.test.js` covers the registry and the builder side; `tests/browser/chart-sizing.spec.js` covers hover across four cards (twin, 6 h, timeline) and zoom with the toolbar on and off.

---

## Series fetcher (`ChartSeriesFetcher`)

`src/charts/chart-series-fetcher.js`. Constructed by the card with `getHass`, `getDataSourceManager`, `onUpdate(index, points)`, a log id, and the default `throttleMs` of 1000.

### Entity history: `history/stream`

`_startHistory()` (`:210`) subscribes with `hass.connection.subscribeMessage(callback, message, { resubscribe: false })`:

```javascript
{
  type: 'history/stream',
  entity_ids: [series.entity],
  start_time: <window start, ISO>,
  end_time: <window end, ISO>,            // only when the window is not live
  minimal_response: !needsAttributes,
  significant_changes_only: !needsAttributes,
  no_attributes: !needsAttributes
}
```

`needsAttributes` (`historyNeedsAttributes()`, `src/core/data-sources/ha-history-utils.js:96`) is true for an `attribute` series. The first message replaces the series' points (the history for the window); every later one appends the new states (re-sorting if one arrives out of order). `historyStatesToPoints()` converts states to numeric `{ t, v }` points through `toNumericValue()` (numbers parse, on/off style states become 1/0, anything else is dropped), or keeps the text for `keepState` series.

Reconnects: the subscription is made with `resubscribe: false`, and the fetcher listens for the connection's `ready` event itself, recomputes the window and subscribes again, so a reconnect never replays a stale start time (the same approach as Home Assistant's own history stream helper). The `ready` listener is removed in a microtask, because removing a listener while the connection dispatches `ready` skips the next listener ([issue #381](https://github.com/snootched/lcards/issues/381)).

### Long-term statistics: `recorder/statistics_during_period`

`_startStatistics()` (`:281`) sends `{ type: 'recorder/statistics_during_period', start_time, end_time (now at the latest), statistic_ids: [entity], period, types }` with `sendMessagePromise`, maps each row's `start` and the chosen type (or `[min, max]`) to points, and refetches on a timer: every 5 minutes for `5minute` and `hour`, every hour for `day`, `week` and `month` (`STATISTICS_REFRESH_MS`).

### DataSource series

`_startDataSource()` (`:328`) looks the source up in the shared `DataSourceManager`, subscribes, and on every emit reads the whole buffer again (`getProcessorBuffer(buffer)` or the main `buffer`, `getAll()`). A source that does not exist yet (another card defines it) is retried once after 2 s. See [Data Source System](./subsystems/datasource-system.md) and [Datasource Buffers](./internals/datasource-buffers.md).

### Window and delivery

- **Window** (`computeSpan(config, now, calendar)`, `src/charts/chart-span.js`): `graph_span` (default `24h`) ending now, or aligned with `span.start` / `span.end` to the current minute, hour, day, week, month or year, shifted by `span.offset`. `live` is true when the window contains now.
- **Calendar** (`localeCalendar(hass)`, `src/utils/ha-locale.js`): the fetcher's `_computeSpan()` reads hass on every call and passes `{ timeZone, weekStart }`, resolved as Home Assistant's frontend does (`resolve-time-zone.ts`, `first_weekday.ts`). `hass.locale.time_zone: server` gives `hass.config.time_zone`, `local` (or no hass, or an unknown zone) gives undefined, meaning the browser's zone. `hass.locale.first_weekday: language` derives the day from `hass.locale.language` (`Intl.Locale` week info, else a CLDR region table), `monday`..`sunday` are explicit, and anything else is Monday. With a zone, `startOfUnit()` / `endOfUnit()` read wall-clock fields with `Intl.DateTimeFormat` and convert midnights back with a two-pass offset lookup (correct across DST changes); hours and minutes are counted back from `now`, so half-hour zones and a repeated DST hour stay right. Without a zone they use local `Date` setters. The docs `ChartDemo.vue` calls `computeSpan()` without a calendar (browser zone, Monday).
- **Time labels** (`src/charts/chart-time-labels.js`, applied by `timeAxisData()` in `chart-options-builder.js:94`): x-axis ticks and tooltip times are in the same zone as the window. ECharts reads time values in UTC (`useUTC: true`) or in the browser's zone, and picks its calendar ticks (whole hours, midnights, month starts) in that zone. So with hass and a datetime axis (not horizontal `bar`), every point and the window `min`/`max` move to the zone's wall clock written as UTC (`toWallClock()`: 22:30 in New York becomes 22:30Z; offsets cached per quarter hour), and the cartesian, timeline and heatmap builders set `useUTC: ctx.wallClock`: ECharts then places and names ticks as it would in that zone. `chartTimeZone(hass)` is the profile's zone (`resolveTimeZone()`), else the browser's; null without hass. Tick labels use per-level templates (`timeAxisLevels(amPm)` in `families/cartesian.js`: `{yyyy}`, `{MMM}`, `{d} {MMM}`, `{HH}:{mm}` or `{h}:{mm} {A}` when `useAmPm(hass)` reads a 12 hour `hass.locale.time_format`); month and day names come from the chart's locale, built by `chartLocale(hass)` in `chart-host.js` with `Intl.DateTimeFormat` in Home Assistant's language. Tooltip headers use `tooltipTimeFormatter()`: the date and time in the user's language and clock, read in UTC (date only over 90 days, seconds under 10 minutes). In a DST fall-back the repeated hour would run backwards, so `pointsToWallClock()` keeps each series monotonic (that hour sits at the changeover instant). Date formats that see these values (`style.formatters.xaxis_label`, `{x|format}` in `style.formatters.tooltip`, horizontal bar category labels) go through `formatDate(timestamp, format, hass, timeZone)` in `chart-format.js` with `UTC` for wall-clock values, or the zone itself for horizontal bars. The card's live updates go through the same `buildChartOptions()`, so they match the first draw. Without hass (`ChartDemo.vue`) nothing moves and ECharts uses the browser's zone. Chart types without a time axis (`calendar`, `polarBar`, `bar3D`, `surface`, `scatter3D`) get real times and read days and hours in `ctx.timeZone` with `zonedParts()`, a zone of `UTC` included (only no zone at all means the browser's).
- **Ticks**: every 60 s (`WINDOW_TICK_MS`) the window is recomputed and every series re-delivered (so a rolling window follows real time with no new data; the card redraws once for them all); an aligned window that rolled over (midnight for `span.start: day`) restarts every series.
- **Throttle**: points mark a series dirty; `_flush()` runs at most once per `throttleMs`. A rolling window is recomputed on every flush, so a point that just arrived is inside it.
- **Points per series** (`windowPoints()`): with `group_by`, `groupBy()` buckets from the window start to now; statistics are cut to the window; history and datasource series keep the last point before the window re-stamped at its start (`trimToWindow()`) and the last value carried to now (`carryToEnd()`), so lines reach both edges and an unchanged value still draws. History that scrolled out of a rolling window is dropped from memory on each flush.

`stop()` ends every subscription and timer. The card calls it from `_stopLoading()` (config change, disconnect).

---

## Options and the chart families

`_buildChartOptions(width, height)` (`lcards-chart.js:715`):

1. `chartStyleDefaults(getToken)` (`chart-types.js`) reads the theme's `components.chart.*` tokens (`colors`, `gridColor`, `axisColor`, `strokeWidth`, `fontFamily`, `fontSize`) through `themeManager.getToken()`. The card records them as `built-in` provenance for every field the config does not set (`_trackChartDefaults()`).
2. The card's `style`, with rule patches (`_getMergedStyleWithRules()`), is deep-merged over those defaults: user config always wins.
3. `buildChartOptions()` (`chart-options-builder.js:183`) does the rest. It receives the config, the merged style, the display series, the points, the fetch span, the container size, hass, a theme-token resolver (`resolveThemeTokensRecursive`), the card element (CSS variables of a view or section theme are read there), the `TimelineContext`, the bands and band points, and `prefersReducedMotion()`.

Inside `buildChartOptions()`:

- **Family.** `FAMILIES` maps chart types to builders, and a type's other variants to theirs (`variants`); an unknown type or variant throws (`chartTypeOf()` and `chartVariantOf()` already fall back to `line` and the default variant).
- **Style.** `theme:` tokens are resolved; a `typography.font_family` containing `var()` is expanded by `expandCssVars()` (`:262`) against the element's computed style, because canvas text cannot read CSS variables (a font of `var(--lcars-font, 'Antonio')` would draw in the default font).
- **Time.** `timeAxisData()` gives the window (`windowAxis()`) and the points, both on the wall clock when it applies (see [Window and delivery](#window-and-delivery)).
- **Context.** A `BuildContext` (typedef in `echarts/style.js`): chart type, variant, config, style, series, points, span, axis, `wallClock`, `timeZone`, hass, `color(value, fallback)`, size, `reducedMotion`, timeline context, bands. `color()` makes every colour concrete with `resolveColor(value, { concrete: true, element })`: ECharts computes on colour strings and canvas cannot read `var()`.
- **Build.** `family.build(ctx)` returns the option with its series.
- **Marks, zoom, toolbox.** For time-axis types that are not latest-value types: the marks series (thresholds, zero line, state bands; see above), then `zoomAndToolbox()` (`:118`) for every one except horizontal `bar` and a category x axis, which get only a save-as-image toolbox when `style.display.toolbar` is on.
- **Escape hatch.** `style.echarts_options` (YAML only) is deep-merged last, its colours (CSS variables, `theme:` tokens) made concrete by `resolveRawColors()`.

### Families

| Family (`echarts/families/`) | Chart types | How |
|---|---|---|
| `cartesian.js` `buildCartesian()` | `line`, `area`, `column`, `bar`, `scatter`, `rangeArea`, `candlestick`, `boxPlot` (`CARTESIAN_CHART_TYPES`), and series that mix them (a source's `type`) | One x axis (`time` by default, `category` for horizontal `bar` or `xaxis_type: category`, `value` for `numeric`), one or more y axes from `config.yaxis` (`yAxisIndex` per series, `offset` for a third axis on a side). `stroke.curve`: `smooth`, `straight`, `stepline` (`step: 'end'`), `monotoneCubic` (`smoothMonotone: 'x'`); line series sample with `lttb` unless stepline. Horizontal `bar` swaps the axes (value axis along x, category y axis inverted). `rangeArea`: two line series per source on one stack (`stackStrategy: 'all'`), the min edge with no tooltip and the band `max - min` filled on top; the tooltip shows "min – max". `candlestick`: `group_by: ohlc` gives `[first, max, min, last]`, drawn as ECharts `[open, close, low, high]`; one series in the status colours (`theme:colors.status.success` / `error`), several each in its own colour (darker when falling), `style.colors.candlestick.up/down` win. `boxPlot`: ECharts `boxplot` on the time axis from `group_by: box`; `style.color` fills, the stroke colour outlines. Bars: `style.bar.border_radius`, `barMaxWidth` 48; `style.bar.segments` draws unstacked bars as `pictorialBar` rect blocks (`symbolRepeat: true` counts them along the whole axis so they line up, `symbolClip` cuts the last at the value, `symbolMargin` half the gap; any stacked bar series keeps every bar plain). `style.markers.live` adds an `s<i>-live` series per line, area or scatter series: one `effectScatter` point on its newest number (`scatter` under reduced motion), silent, no tooltip row, on canvas layer `zlevel: 1` so the ripple repaints only that layer (the whole chart repainting cost about 29% of the main thread on the laptop, the layer about 5%); a source's own `echarts_options` skip it. `style.markers.tracer` is not an ECharts series: the builder puts a plan per line or area series on `option.lcardsTracers` (its stretch, the last `length` of the window, in data values; `changed`, the time of the line's last change, the newest point whose value differs from the one before, so the last value carried to now on each tick isn't new; a lighter shade of the line; `duration`, `tail`, `repeat`), and the card takes it off before `setOption()` (`_takeTracers()`). After each draw (`_tracersDrawn()`) a line whose `changed` is new runs; the first draw only notes them. `_runTracers()` gets the pixels and the plot box from `ChartHost.seriesPixels()` (the series' own grid, so split cells work) and `TracerLayer` (`src/charts/chart-tracer.js`) runs a dot with a fading tail on a canvas over the chart (`.tracer-layer`), clearing and drawing only the pixels it covers. `repeat` is a card timer (`_startTracerBeat()`) that runs the dot again without a chart update, not while off screen or with reduced motion. Measured on the laptop (headless, a 600 ms run every 1.5 s): about 3.7% of the main thread; ECharts' own `lines` effect cost about 19% (it repaints and blends its chart-sized layer every frame, and a beat needed a chart update), so it was replaced. The docs demo (`ChartDemo.vue`) draws the same way, once after each render. `style.data_labels.end` sets `endLabel` on line and area series (name and value in the series colour, `valueAnimation` unless reduced motion) and widens `grid.right` for the longest label (at most 40% of the width; further out with the live point). Axis tooltip (`trigger: 'axis'`, dashed line pointer; shadow on horizontal bars) |
| `timeline.js` `buildTimeline()` | `rangeBar` | `custom` series rectangles on a time axis (see [rangeBar timeline](#the-sources-model)); item tooltip |
| `heatmap.js` `buildHeatmap()` | `heatmap` | `custom` series rectangles on a real time axis (ECharts' own heatmap wants category axes, so it is not used and its module is not shipped): one row per source, one cell per value, the cell width the median gap between the row's times. Each row is shaded on its own scale (alpha 0.15 at its lowest to 1 at its highest; a row that never changes is drawn full), because rows are often different units. Item tooltip |
| `pie.js` `buildPie()` | `pie`, `donut`, `polarArea` | Each source's latest value (`latestValues()`) as a slice. Donut: inner radius 60%. polarArea: `roseType: 'area'` (no rings or spokes). Radius and centre fitted to the plot box left by the legend (`plotBox()`); percent labels rounded |
| `gauge.js` `buildGauge()` | `radialBar` | One `gauge` series, a ring per source (`progress.overlap: false`) on a track, values 0 to 100. `style.gauge_start_angle` / `gauge_end_angle` (degrees clockwise from the top, default -90 to 90) become ECharts angles (`90 - angle`); `arcExtent()` measures the arc's box and the radius and centre are fitted to the card. `style.gauge_hollow` (default 65) sets the ring band; a single source shows its name and value in the centre; `gauge_total` adds a TOTAL `graphic` text; `value_format: percent`. ECharts gives a gauge no legend entries, so an empty pie (`radius: [0, 0]`, silent, legend clicks off) carries the names; the legend formatter shows "name: value" |
| `radar.js` `buildRadar()` | `radar` | Each source's latest value on its own spoke, every spoke on one shared scale (`niceMax()`: a round number above the largest value). `fitRadar()` sizes the web to the card with room for the spoke names and moves it down so a shape with an empty bottom (three spokes) stays centred |
| `treemap.js` `buildTreemap()` | `treemap` | Each source's latest value as a tile, coloured by value band (0-25 blue, 25-50 success, 50-75 warning, 75 and up error) unless the source has its own colour; `style.colors.series` does not apply. Labels name and value, text colour by contrast |
| `calendar.js` `buildCalendar()` | `calendar` | A heatmap on ECharts' calendar component (lazy `calendar` module: heatmap, calendar, continuous visualMap): `dailyValues()` averages each day in Home Assistant's zone, `range` is the window's days, `firstDay` from `firstWeekdayIndex(hass)`, day and month names from `Intl` |
| `sankey.js` `buildSankey()` | `sankey` | One link per source from `from` to `to` (`sankeyLinks()`: positive amounts only, a link that would close a loop is dropped); nodes named by the links; amounts from `seriesAmounts()` (latest value, or the window total for statistics) |
| `chord.js` `buildChord()` | `sankey`, variant `chord` | ECharts `chord` (lazy `chord` module, not the sankey's) from the same `sankeyFlows()`; `chordData()` drops a total box that only groups the top boxes (one fed by a supply stays) and its flows; colours, labels and tooltip as the sankey's; ribbons `color: 'gradient'`, `emphasis.focus: 'adjacency'`. ECharts sizes an arc as the larger of its value and its ribbons' sum |
| `dial.js` `buildDial()` | `gauge` | A needle gauge per source from `gauge_min` to `gauge_max`, arc from `gauge_start_angle`/`gauge_end_angle` (-135 to 135), fitted with `arcExtent()`; a colour by value on the first source becomes axisLine bands (`dialBands()`) and the needle `auto`-colours by band; the empty-pie legend as on `radialBar` |
| `bar-race.js` `buildBarRace()` | `barRace` | Horizontal bars with `realtimeSort`, `style.bar_race.max_items` as the category axis `max`, slower update animation |
| `polar-bar.js` `buildPolarBar()` | `polarBar` | `hourOfDay()` aggregates each series by hour of the day in the zone (`aggregate()` with the source's `group_by.func`, default average); bars on `polar` (lazy `polarBar` module), midnight at the top, several series stack |
| `polar-bar.js` `buildWindRose()` | `polarBar`, variant `wind_rose` | `pairedValues()` (from `scatter3d.js`) pairs the first two series (direction in degrees, speed); `windRose()` weights each pair by how long it held (the last until the window's end or now), puts it in a direction (`Math.round(deg / (360 / n)) % n`, so north is centred on 0) and a speed range (`speedEdges()`: `style.wind_rose.speeds`, else four round edges splitting the highest speed in five), or calm. One stacked polar `bar` series per range, a category angle axis of compass names (`compassNames()`: Home Assistant's 16, every other one for 8, the "by" points for 32) starting at `90 + 180 / n` so the north bar is centred at the top; the calm share is a `graphic` text in the middle |
| `sunburst.js` `buildSunburst()` | `sunburst` | `sunburstTree()` from each source's `path`, else `entityPlace(hass, entity)` (floor, area, device from the registries) per `style.sunburst.levels` (default area) |
| `theme-river.js` `buildThemeRiver()` | `themeRiver` | `riverRows()` puts every source on the union of times (last value carried, negatives as 0) on a `singleAxis` time axis; in `TIME_AXIS_CHART_TYPES` (wall clock) but not `X_AXIS_CHART_TYPES` (no zoom or marks) |
| `grid3d.js` | (shared) | What the 3D charts share: `hourGrid()` puts every series on one set of rows (each day, or with `style.grid3d.rows: weekday` the days of the week from Home Assistant's first weekday, every week combined), `fullGrid()` fills every hour of every row (a surface's shape, a stack's index alignment), `scene3d()` the `grid3D` box, camera and light (`style.grid3d.rotate` sets `autoRotate`, off under reduced motion), `opacityOf()` a series' `opacity` or `style.fill.opacity` |
| `bar3d.js` `buildBar3D()` | `bar3D` | echarts-gl (lazy `bar3D` module, MIT, with claygl BSD-2-Clause): one series is shaded by a blue, colour, red continuous visualMap on a fitted value axis; several stack (`stack: skyline`, every cell, 0 where missing) in their own colours with a legend |
| `surface.js` `buildSurface()` | `surface` | echarts-gl (lazy `surface` module): the first series' grid on value axes (a surface can't use categories) with an explicit `dataShape` of rows by 24, `'-'` holes, the same visualMap; `style.surface.wireframe` |
| `scatter3d.js` `buildScatter3D()` | `scatter3D` | echarts-gl (lazy `scatter3D` module): `pairedValues()` takes every series' latest value at each time any has one; the first three are x, y, z, a fourth (else the time) is visualMap dimension 3 |

### Variants

A chart type can draw in more than one way (`chart_variant`, 2026.12). `CHART_TYPE_VARIANTS` in `chart-types.js` lists them, the default first: `polarBar`: `clock`, `wind_rose`; `sankey`: `flow`, `chord`. A variant is a card key next to `chart_type`, not a style key: it changes what the data means, and a rule patching `style` must not swap the family.

- `chartVariantOf(config)`: the config's variant when its type lists it, else the default, else undefined. `chartKindOf()`: the type, or `type:variant` for a non-default variant.
- **Builders:** a `FAMILIES` entry's `variants` map; `isChartTypeSupported(type, variant)`.
- **Loading:** `TYPE_MODULES` entries keyed `type:variant` are looked up first (`sankey:chord` loads only the chord module). The card, `ChartHost.create()` and `ChartDemo.vue` pass the variant; a variant change is a config change, so `setConfig()` makes a new chart as for a type change.
- **Options:** rows of `OPTION_CHART_TYPES` / `SOURCE_OPTION_CHART_TYPES` (`chart-type-options.js`) may name `type:variant`; a type's row covers its variants except what `VARIANT_EXCLUDES` takes away. `optionApplies()` and `sourceOptionApplies()` take the variant.
- **Schema and checker:** `chart_variant` is an enum of every variant; a variant the type does not list is a `chart-variant` warning in `scripts/lib/config-validator.js`, not a schema error.
- **Studio:** each variant has a sample (`CHART_VARIANT_SAMPLES` in `chart-type-samples.js`) and a picture, `<type>--<variant>.webp`. The type tiles are three to a row, in the Astrometrics studio's starter style (outlined, picture edge to edge, text left-aligned; the picked one has a thicker primary border). A tile with variants stacks the pictures and steps through them on hover (not for touch, not with reduced motion), with a dot per variant under the picture at its left edge; the selected type's info (label, what it needs, how many series to add, the variant pill toggle, its docs link) is a full-width row right under that type's row of tiles (`_typeInfoRowAfter()`), so it shows where the type was picked. Picking another type drops the variant.

### Split and join

`split` (2026.12) lets a line, area, column or scatter chart with two series or more and one y axis (`splitAllowed()` in `chart-types.js`) split into a small chart per series in the same space and join back, animated. `applySplit()` (`echarts/split.js`) rewrites the cartesian option after the marks and zoom are added:

- **Both states give every series its own grid and axes** (`s<i>` and `s<i>-live` on grid `i`), so a toggle only moves them and ECharts animates each line between them. Joined, every grid has the chart's one box and the shared y range; only the first draws its axes (the others' labels are transparent, so every grid lays out the same). Split, `splitColumns()` picks the columns (`split.columns` at most, cells at least `SPLIT_MIN_CELL` 160 px), x labels on the last cell of each column, y labels on the first column, a `graphic` text title per cell (the title component isn't loaded), the legend hidden.
- **Every property either state sets is set by both** (null where unused): the card merges each option into the last, and ECharts keeps anything left out (a split's `splitNumber` or cell size leaked into the joined chart before this).
- **The y scale:** `niceRange()` rounds the values (five steps or so; from 0 with bars); `yScale()` gives the axis `min`, `max` and `interval` (two intervals a cell when split). One range for every cell unless `split.same_scale: false`. A user `yaxis` min or max wins.
- **Stacks** are dropped (they can't cross grids); the marks series (thresholds, zero line, state bands) is copied into every cell when split; the zoom covers every x axis; `axisPointer.link` shows the hover time on every cell.
- **The card** keeps `_split` (from `split.start`, reset by `setConfig()`, not saved), `setSplit('toggle' | 'split' | 'join')` sets it and redraws in merge mode with `SPLIT_MORPH_MS` (600) and no stagger on every series (ECharts replays a series' entrance when it moves to another grid); reduced motion switches at once. The Split / Join chip (`.split-toggle`, in `.chart-chips` with Reset zoom) shows when `split.chip` isn't false.
- **From outside:** `window.lcards.cards.chart` (`src/cards/chart-registry.js`, cards add themselves on connect) finds charts by `id`: `action: split-chart` (`LCARdSActionHandler`) and `lcards.split_chart` (Python service, `split_chart` event, `IntegrationService`).

**Shared pieces** (`echarts/style.js`): `textBasics()` (font, size, foreground, axis and grid colours; default font `Antonio, Helvetica Neue, sans-serif`), `palette()` (`style.colors.series`, shades of one colour for `style.theme.monochrome`, else `DEFAULT_SERIES_COLORS` in LCARS variables), `seriesColor()` (a source's own colour wins), `legendOption()` (`style.legend.show`, `position`, `align`, `font_size`, `colors.legend`; a scroll legend), `legendRoom()`, `plotBox()`, `tooltipBox()` (`style.display.tooltip`, confined to the chart, light or dark box), `animationOption()`, `markerSymbol()` (circle, rect, diamond, triangle built in; star, cross, plus and line as `path://`), `fillStyle()` (`solid`, `gradient` as a linear gradient from `opacity_from` to `opacity_to` with `shade_intensity`, `image` from `style.fill.image`, `pattern` as an ECharts decal), `lineType()`, `thresholdLines()`, `bandAreas()`, `marksSeries()`, `latestValues()`.

**Animation.** `animationOption()` reads `style.animation.preset` from the builtin pack's `chartAnimationPresets` (`src/core/packs/builtin-themes.js`): `{ enabled, duration, easing, stagger, update_duration }` for `lcars_standard` (the default look: 800 ms, `cubicInOut`, 150 ms stagger, 350 ms updates), `lcars_dramatic`, `lcars_minimal`, `lcars_realtime`, `lcars_alert` and `none`. Presets in the old ApexCharts shape (`speed`, `animateGradually`, `dynamicAnimation`) are still read and converted. It returns the option keys (`animation`, `animationDuration`, `animationEasing`, `animationDurationUpdate`) and `seriesDelay(index)` for the per-series stagger; animation is off under `prefers-reduced-motion` and for the `none` preset.

**Formatting.** Numbers go through `formatValue()` (`chart-format.js`), which uses `haFormatNumber()` ([Home Assistant Entity Display](./internals/ha-entity-display.md)) with the series' `float_precision`, the axis `decimals` or `style.yaxis.decimals`. `style.formatters.xaxis_label`, `yaxis_label` and `tooltip` are templates compiled by `createLabelFormatter()` and `createTooltipTemplate()`. Tooltip rows are HTML from `echarts/tooltip.js`, with every text escaped.

**Zoom and toolbox** (`zoomAndToolbox()`). Every zoomable chart gets one `inside` dataZoom (id `lcards-zoom`, x axis, `filterMode: 'none'`, `zoomOnMouseWheel: 'ctrl'` so a plain wheel scrolls the dashboard, no panning) and a toolbox. With `style.display.toolbar` the toolbox shows zoom select and back, a custom `myResetZoom` (a `dataZoom` to 0-100%; not ECharts' `restore`, which would put back the first option, data and all) and save as image. Without it, the toolbox still holds the dataZoom feature (drag-to-zoom needs it) but is invisible and off the canvas, and the card shows its own LCARS "Reset zoom" chip (`.reset-zoom`) while `_zoomed` is true.

### ChartHost

`src/charts/echarts/chart-host.js`. The chart card, the editor's processor preview (`src/editor/components/datasources/lcards-processor-preview.js`) and the docs demos (`ChartDemo.vue`, `ProcessorLab.vue`) create a `ChartHost` and give it options; nothing else touches an ECharts instance, and `tests/charts/chart-update-patch.test.js` fails if the card calls ECharts, `dispatchAction`, `getModel` or any ApexCharts API itself.

- **Create** (`ChartHost.create()`, `:72`): loads ECharts for the chart type (`loadECharts()`) and the chart's font (`loadChartFont()`: canvas text does not make the browser fetch a web font as DOM text does, so the first two families are loaded with `document.fonts.load()`, waiting at most 1.5 s) in parallel, asks the caller's `isCurrent()`, and constructs. The constructor disposes any instance left on the element (`echarts.getInstanceByDom(el)`: ECharts keeps one instance per element and would hand back the old one, which a stale init could then dispose) and calls `echarts.init(el, null, { renderer, locale: chartLocale(hass) })`.
- **Draw** (`setOption()`, `:122`): merge mode by default (`replaceMerge: ['series']`), `notMerge` for `replace`. A zoomed chart keeps its zoom: the kept window (`_keptZoom`, x values) is dispatched again after the option.
- **Drag-to-zoom** (`_updateDragToZoom()`, `:293`): `takeGlobalCursor` with `dataZoomSelect` turns on drag selection when the option has the `lcards-zoom` dataZoom, the last pointer was not touch (a capture `pointerdown` listener tracks the pointer type: touch drags scroll the page) and the tooltip is axis-triggered (on item-tooltip charts, timelines and heatmaps, the select cursor would swallow item hover; they zoom by pinch, ctrl+wheel and their sync group). A `replace` drops the global cursor along with the toolbox, so it is set again.
- **Zoom state**: the `datazoom` event updates `_zoomed`, `_keptZoom` and the card's `onZoomChange` callback, and reports to `onZoom()` listeners unless the zoom came from another chart. `isZoomed()`, `resetZoom()`, `applyZoom()`.
- **Geometry**: `xWindow()` (the x axis scale extent: the zoom window, else the axis) and `plotRect()` (the grid's rect) read ECharts model internals (`getModel().getComponent(...)`), wrapped in `try` and returning null when absent; they are kept here so nothing else does. Browser tests read them too (`chartPlot()` in `tests/browser/support.js`).
- **Sync**: `showTime()`, `onHoverTime()`, `onZoom()`, `applyZoom()` (see [sync_group](#sync-group)).
- **Paused off screen**: `setPaused()` pauses zrender's animation clock; the card calls it from its on-screen observer (`_watchDrawVisibility()`), so a live point's ripple stops off screen.
- **Size and lifecycle**: `resize()`, `dispose()` (removes the pointer listener; sets `disposed`, which every method checks).

**Resize.** `_observeChartSize()` (`lcards-chart.js:686`) observes the card container with a 100 ms debounce and 2 px hysteresis, then calls `ChartHost.resize()` and `_draw()`, because the gauge, radar, pie and treemap layouts are fitted to the size at build time. ECharts fills its container, so there is no size feedback loop.

### Lazy loading and chunks

Nothing chart-related is in the main chunk:

- `chart-types.js` (small, engine-neutral) is all the card imports statically besides `ChartHost` (whose own import of `loader.js` is a set of dynamic imports).
- `chart-options-builder.js` and every family builder are imported on the first draw (`chartBuilder ??= await import(...)`), a chunk named `chart-options-builder-*`.
- `loadECharts()` (`echarts/loader.js`) imports `modules/base.js` once (core, `LineChart`, `BarChart`, `ScatterChart`, `CustomChart`, `EffectScatterChart` and `PictorialBarChart` (about 6 KB gzip together, for `style.markers.live` and `style.bar.segments`; in the base because an ECharts instance builds its layouts when it is made, so a series type registered after a chart exists draws nothing), grid, tooltip, legend, dataZoom, toolbox, markLine, markArea, axisPointer, graphic, the canvas renderer, label layout), then the series module for the type: `pie` (also for donut and polarArea), `gauge` plus `pie` for radialBar (the empty legend pie), `radar`, `treemap`, `candlestick`, `boxplot`, `chord` for the sankey's chord variant; and `svg` when `style.renderer: svg`. Promises are cached per module and dropped on failure, so the next chart retries after a failed load.
- `vite.config.js` names every chunk holding `echarts` or `zrender` code `chunks/echarts-[name]-[hash].js` and defines `process.env.NODE_ENV` (ECharts reads it).

Sizes (gzip, measured at the switch): a line chart loads about 260 KB of chart code (`echarts-extension` about 127 KB, `echarts-base` about 100 KB, small shared chunks and the builders), against 313 KB for ApexCharts before. The family chunks are small: pie 6 KB, gauge 4, radar 5, treemap 13, candlestick 4, boxplot 3, the SVG renderer 9. The main chunk is unaffected; the size budget in `tests/browser/bundle.spec.js` guards it.

The canvas renderer is the default (as in Home Assistant); `style.renderer: svg` is an option, measured on the tablet with no memory saving.

### Licensing

Apache ECharts is Apache-2.0; it bundles `zrender` (BSD-3-Clause) and `tslib` (0BSD). `scripts/data/third-party.json` has one `echarts` row (`load: lazy`, family `zrender`, `tslib`). Apache-2.0 requires the NOTICE file to travel with the code, so the notices generator (`extraNoticeFiles()` in `scripts/lib/third-party.js`) copies a package's `NOTICE` and every file in its `licenses/` folder into `custom_components/lcards/THIRD_PARTY_NOTICES.txt`; `tests/browser/bundle.spec.js` checks the `echarts/NOTICE` section is there and no ApexCharts text is. The ECharts files are imported as published (no modified files). See [About: Bundled Libraries](../credits.md#bundled-libraries).

---

## Migration and upgrade-on-open

**Series.** Older chart configs used `source`, `data_source`, `series_names`, `history_hours`, `show_legend`, `max_points`, a root `attribute`, and `series_N` entries in `data_sources` generated by the old editor. `migrateChartConfig(config)` (`src/charts/chart-config-migration.js:110`) returns `{ config, changed, notes }`:

- A canonical config comes back unchanged (same object, `changed: false`), so the card's per-render call is cheap.
- Series come from `source`, then `data_source`, then `sources` (the old precedence). A `series_N` data source used by one series and holding only `entity`, `attribute`, `history`, `name`, `type`, `yaxis` is inlined as `{ entity, attribute }`; other named sources become `{ datasource, buffer }` (old `buffer`/`key`/`buffer.key` selectors normalized, `main` meaning the main buffer); a bare entity id becomes `{ entity }`.
- Unused `series_N` entries and old-editor placeholders are removed; `name`, `type` and `yaxis` are stripped from data sources; `history_hours` (or the largest inlined `history.hours`) becomes `graph_span`; `show_legend` becomes `style.legend.show`.
- `notes` lists every change in plain words (shown by the editor).

**Style.** `migrateChartConfig()` then runs `migrateChartStyle()` (`:191`), which converts ApexCharts-era style keys:

- Renames (`STYLE_RENAMES`): `legend.horizontalAlign` to `legend.align`, `data_labels.offsetY` to `offset_y`, `fill.gradient.shadeIntensity`, `opacityFrom`, `opacityTo` to `shade_intensity`, `opacity_from`, `opacity_to`. A new key already set wins.
- `style.chart_options` is removed. The few documented uses become real keys when not already set: `plotOptions.bar.borderRadius` to `style.bar.border_radius`, `yaxis.labels.minWidth` to `style.yaxis.labels.width`, `plotOptions.candlestick.colors.upward/downward` to `style.colors.candlestick.up/down`, `fill.image.src` to `style.fill.image`, `plotOptions.radialBar.startAngle/endAngle` to `style.gauge_start_angle/gauge_end_angle`, `plotOptions.radialBar.hollow.size` to `style.gauge_hollow`. Every other leaf path is listed in a note as dropped, pointing to `style.echarts_options`.

The schema keeps the old keys as `deprecated` stubs with `x-replacement` (`src/cards/schemas/chart-schema.js`), so they still validate.

Three places run the migrations:

- **The card, in memory.** `setConfig()` runs `migrateChartStyle()`; `normalizeChartSources()` runs `migrateChartConfig()` on every `_startLoading()`. Legacy YAML keeps working and is never written back.
- **The editor, on open** (`LCARdSChartEditor.setConfig()`, `src/editor/cards/lcards-chart-editor.js:54`): only the first `setConfig()` after the editor opens may upgrade. If it changed anything, the editor fires `config-changed` once after its first render, so Home Assistant's Save stores the upgrade and Cancel discards it. Later `setConfig()` calls (Home Assistant re-sends the config on every keystroke in its code editor) migrate for display only and never fire, so legacy YAML being typed is not rewritten.
- **The Chart Studio and the series list editor** migrate their working copy the same way (`lcards-chart-studio-dialog.js:154`, `lcards-chart-series-list-editor.js:148`).

`tests/charts/chart-config-migration.test.js` covers the series cases; `tests/charts/chart-style-precedence.test.js` and `chart-families.test.js` cover the style keys the builders read.

---

## Entity access: the documented exception

Cards normally read entities through `subscribeToEntity()` (see `.claude/rules/cards.md`). That delivers current state only, and a chart needs history for a time window, so the chart is the one card that talks to the websocket directly: `ChartSeriesFetcher` subscribes to `history/stream` and calls `recorder/statistics_during_period` on `hass.connection`. It owns its cleanup (`stop()`, from `_onDisconnected()` through `_stopLoading()`) and its reconnect handling (the `ready` listener above). New cards that need history should reuse this fetcher rather than open their own raw subscriptions.

The card still uses the normal paths for everything else: `getEntityState()` for series names, units and timeline state objects, the shared `DataSourceManager` for datasource series, and `LCARdSCard`'s HASS handling for templates in `style` (`_processCustomTemplates()` pre-evaluates them for `_resolveTemplateValue()`).

---

## Rules, alert mode and lifecycle

- **Rule patches**: `_onRulePatchesChanged()` calls `_draw({ replace: true })`: a patch can change the option's structure (a series type, the legend, the toolbox), so the option is replaced rather than merged. The zoom is kept.
- **Alert mode**: `LCARdSCard` calls `_onAlertModeChanged()` as soon as the alert palette's CSS variables are written. Every colour in the option is concrete, so the chart cannot follow the variables by itself; the card calls `_draw()`, which rebuilds the option (reading the new variable values) and merges it, without re-creating the chart. Timeline bars and state bands recolour with it.
- **Disconnect** (`_onDisconnected()`): leaves the sync group, stops the fetcher, disconnects the resize observer, disposes the `ChartHost`, resets `_zoomed`, `_chartReady` and `_dataArrived`, and bumps the generation. **Reconnect** (`_onConnected()`): restarts loading if the card had its first update and has no fetcher.
- **Sizing**: `_getCardSize()` is `ceil(height / 50)` (default height 300 from `CHART_CARD_DEFAULTS`); `getGridOptions()` defaults to 6 columns by 4 rows (minimum 4 by 2). Charts size to 100% of their container, so tests mount them with a definite height.
- **Editor**: `getConfigElement()` imports `lcards-chart-editor.js` on demand (a lazy chunk); visual editing is in the Chart Studio dialog (`src/editor/dialogs/lcards-chart-studio-dialog.js`), which previews through a real `lcards-chart` and reads `LEGEND_ON_BY_DEFAULT` from `chart-types.js`.

---

## Processor preview and docs demos

- **Processor preview** (editor): `lcards-processor-preview.js` builds its option with `processorPreviewChartOptions()` (`src/core/data-sources/processor-preview-chart.js`: the raw values dashed and muted, each processor's output in colour, a second y axis for series on a different scale, the selected processor heavier) and draws it with `ChartHost.create(el, { hass, isCurrent })` and `setOption(options, { replace: true })`. No chart type is passed, so only the base chunk loads.
- **Docs**: `ChartDemo.vue` runs the card's own modules (migration, sources, span, `buildChartOptions()`, the fetcher) over sample data and draws through `ChartHost`, recreated when the chart type or renderer changes; `ProcessorLab.vue` uses `ChartHost` with `processorPreviewChartOptions()`.

---

## Tests

| File | Covers |
|---|---|
| `tests/charts/chart-config-migration.test.js` | Every legacy series form, idempotence, notes, a smoke run over the chart YAML in `doc/` and `yaml/` |
| `tests/charts/chart-series-fetcher.test.js` | `normalizeChartSources()`, `history/stream` messages and reconnect, statistics requests, datasource series, windowing |
| `tests/charts/chart-span-groupby.test.js` | `computeSpan()`, `parseDuration()`, `groupBy()` functions and fills |
| `tests/charts/chart-span-locale.test.js` | `ha-locale.js` time zone and first weekday; zoned day/week/month/year/hour windows (DST, UTC+5:30); the fetcher's window from hass. Fixed UTC instants, so it passes under any `TZ` |
| `tests/charts/chart-time-labels.test.js` | Wall-clock values and `useUTC`, 12/24 hour tick formats and tooltip times, `local` profile zone, no hass, user formats winning, DST fall-back, horizontal bars, the live path through `timeAxisData()` |
| `tests/charts/chart-options-builder.test.js` | Series data and ids per type, area fills, `windowAxis()`, `chartStyleDefaults()`, axis types, horizontal bars, the marks series, zoom and toolbox, `style.echarts_options` merged last, sync_group label column, supported types, `expandCssVars()` |
| `tests/charts/chart-split.test.js` | `splitAllowed()`, `splitColumns()`, `niceRange()`, the joined and split options (grids, axes, titles, scale, zoom, marks, stacks) |
| `tests/charts/chart-line-extras.test.js` | `style.markers.live`, `style.data_labels.end`, `style.bar.segments`, the tracer's plans and path maths |
| `tests/charts/chart-variants.test.js` | `chartVariantOf()`, every type and variant has a builder, the loader's module keys, the option tables per variant, `windRose()` (time weighting, the wrap at 360, ranges, calm), the wind rose option, `chartVariantProblem()`, `chordData()` (the total box rule) and the chord option |
| `tests/charts/chart-families.test.js` | Every chart type has a builder; pie, donut, polarArea, radialBar (angles, rings, legend values, percent, total), `arcExtent()`, radar fit and shared scale, treemap bands and labels, heatmap rows, rangeArea, candlestick, boxPlot |
| `tests/charts/chart-style-precedence.test.js` | Theme defaults < style < rule patches; user style over type defaults; thresholds, legend colours, formatters, per-series stroke, monochrome, gradient keys, schema defaults matching the code |
| `tests/charts/chart-sync-group.test.js` | `publishSyncTime()` and `publishSyncZoom()` reach the other members only; the sync label column; the minute-aligned window |
| `tests/charts/chart-timeline.test.js` | The Home Assistant timeline colour port (with a parity check against a `../frontend` checkout), runs, `timelineColor()`, `buildTimelineSeries()`, the rangeBar option, `keepState`, state bands and `buildBandRuns()` |
| `tests/charts/chart-target-sources.test.js` | Target sources stay canonical and expand to one series per entity |
| `tests/charts/chart-update-patch.test.js` | The card reaches the chart only through `ChartHost` |
| `tests/core/processor-preview-chart.test.js` | `processorPreviewChartOptions()` |
| `tests/docs/third-party.test.js` | The `echarts` row (Apache-2.0, BSD-3-Clause, 0BSD; `zrender`, `tslib` family) and no `apexcharts` row |
| `tests/browser/chart-types.spec.js` | Every chart type draws; the wind rose and chord fixtures draw; switching the variant on a live card leaves one chart; a wind rose with one source shows its problem; the three-spoke radar fit; switching type on a live card loads the new family; configs in quick succession leave one live chart (the stale-init race); `style.renderer: svg`; touch drag does not zoom, a vertical swipe scrolls the page |
| `tests/browser/chart-sizing.spec.js` | The chart follows a resized card; a state change draws at once with one subscription per series; rangeBar runs and their tooltip; state bands; sync_group hover across four cards and zoom with the toolbar on and off (live updates keep it, reset on either resets both) |
| `tests/browser/chart-redraws.spec.js` | The minute tick redraws a four-series chart once, with every series |
| `tests/browser/chart-studio-series.spec.js` | Chart Studio: add and remove series, docs links, the gauge and candlestick sections and the ECharts-era fields; variant tiles (dots, hover, reduced motion, the picker) and the wind rose fields |
| `tests/browser/processor-lab-charts.spec.js` | Each processor lab's chart config draws every series in `lcards-chart` |
| `tests/browser/bundle.spec.js` | Chart code stays out of the main chunk (size budget); the notices carry `echarts/NOTICE` |

The browser specs read the chart through the card's `ChartHost` with the helpers in `tests/browser/support.js`: `chartReady()` (polls `_chartReady`), `chartOption()` (`host.chart.getOption()` of a live, undisposed chart) and `chartPlot()` (`plotRect()` in page coordinates).

---

## See Also

- [Chart card](../cards/chart/) (user docs)
- [Card Foundation](./cards/lcards-card-foundation.md)
- [Data Source System](./subsystems/datasource-system.md)
- [Theme System](./subsystems/theme-system.md)
- [Rules Engine](./subsystems/rules-engine.md)
