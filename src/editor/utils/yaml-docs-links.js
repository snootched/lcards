/**
 * Every link from LCARdS to its docs site: pages for card options (the "Options
 * here" panel in the card editor's YAML tab and the docs playgrounds), a page per
 * editor tab, plus the named links and docsUrl() from utils/docs-url.js. Pure.
 *
 * Paths are site-relative docs links (as written in the docs). tests/docs/docs-links.test.js
 * checks every one against the built site (listDocsLinks()).
 *
 * @module editor/utils/yaml-docs-links
 */

import { DOCS, PANEL_TAB_DOCS } from '../../utils/docs-url.js';
import { PROCESSOR_TYPES } from '../../cards/schemas/common-schemas.js';

export { DOCS_SITE, docsBase, docsUrl, DOCS, PANEL_TAB_DOCS } from '../../utils/docs-url.js';

/** The Astrometrics Studio's info guides (editor/dialogs/astro-studio/studio-guides.js) */
export const ASTRO_STUDIO_DOCS = Object.freeze({
  card: '/cards/astrometrics/',
  studio: '/cards/astrometrics/start#the-studio',
  camera: '/cards/astrometrics/camera',
  scale: '/cards/astrometrics/scale',
  systems: '/cards/astrometrics/scale#star-systems',
  objectTypes: '/cards/astrometrics/objects#which-type-for-what',
  distance: '/cards/astrometrics/objects#distance',
  points: '/cards/astrometrics/points',
  placement: '/cards/astrometrics/points#placement-forms',
  labels: '/cards/astrometrics/points#labels',
  starters: '/cards/astrometrics/starters'
});

const SIZING = '/cards/common#sizing';
/** The needle gauge's section: style.gauge on chart_type: gauge (docsFor). */
const NEEDLE_GAUGE = '/cards/chart/types#needle-gauge';

// A data source's processing pipeline: processor names are free-form map keys, so
// any path through `processing` links to the processor reference (cards' data_sources,
// the docs processor lab).
const PROCESSORS = DOCS.processors;

/** Detailed maps: dotted key path (list indices dropped) to docs link. */
const DETAILED = {
  // The docs processor lab edits one data source entry.
  'processor-lab': {
    '': '/core/datasources/#top-level-fields',
    processing: PROCESSORS
  },
  chart: {
    '': '/cards/chart/#card-options',
    chart_type: '/cards/chart/#chart-types',
    sources: '/cards/chart/series#series-options',
    'sources.group_by': '/cards/chart/series#grouping',
    'sources.statistics': '/cards/chart/series#long-term-statistics',
    graph_span: '/cards/chart/series#time-window',
    span: '/cards/chart/series#time-window',
    yaxis: '/cards/chart/series#y-axes',
    chart_variant: '/cards/chart/#chart-types',
    state_bands: '/cards/chart/series#state-bands',
    value_bands: '/cards/chart/series#value-bands',
    sync_group: '/cards/chart/linked#linked-charts',
    split: '/cards/chart/linked#split',
    'sources.target': '/cards/chart/series#entities-from-home-assistant',
    'sources.filter': '/cards/chart/series#entities-from-home-assistant',
    'sources.sort': '/cards/chart/series#entities-from-home-assistant',
    'sources.max_items': '/cards/chart/series#entities-from-home-assistant',
    'sources.part_of': '/cards/chart/types#sankey',
    'sources.feeds': '/cards/chart/types#sankey',
    'sources.path': '/cards/chart/types#sunburst',
    'sources.states': '/cards/chart/types#timelines',
    'sources.min_duration': '/cards/chart/types#timelines',
    data_sources: '/core/datasources/',
    style: '/cards/chart/styling',
    'style.thresholds': '/cards/chart/labels#reference-lines',
    'style.zero_line': '/cards/chart/labels#reference-lines',
    'style.zero_line_color': '/cards/chart/labels#reference-lines',
    // one chart type's own style (doc/cards/chart/options-by-type.md lists them all)
    'style.sankey': '/cards/chart/types#sankey',
    'style.gauge': '/cards/chart/types#gauges',
    'style.timeline': '/cards/chart/types#timelines',
    'style.box_plot': '/cards/chart/types#range-charts',
    'style.colors.candlestick': '/cards/chart/types#range-charts',
    'style.radar': '/cards/chart/types#current-value-charts',
    'style.pie': '/cards/chart/types#current-value-charts',
    'style.calendar': '/cards/chart/types#calendar',
    'style.treemap': '/cards/chart/types#current-value-charts',
    'style.sunburst': '/cards/chart/types#sunburst',
    'style.bar_race': '/cards/chart/types#bar-race',
    'style.grid3d': '/cards/chart/types#_3d-skyline',
    'style.heatmap': '/cards/chart/types#time-charts',
    'style.surface': '/cards/chart/types#_3d-surface',
    'style.wind_rose': '/cards/chart/types#wind-rose',
    'style.bar': '/cards/chart/styling#style-fill',
    'style.bar.segments': '/cards/chart/styling#style-bar-segments',
    'style.markers.live': '/cards/chart/styling#style-markers-live',
    'style.markers.tracer': '/cards/chart/styling#style-markers-tracer',
    'style.data_labels.end': '/cards/chart/labels#style-data-labels-end',
    'style.renderer': '/cards/chart/styling#style-renderer',
    'style.colors': '/cards/chart/styling#colours',
    'style.stroke': '/cards/chart/styling#style-stroke',
    'style.fill': '/cards/chart/styling#style-fill',
    'style.markers': '/cards/chart/styling#style-markers',
    'style.grid': '/cards/chart/styling#style-grid',
    'style.legend': '/cards/chart/labels#style-legend',
    'style.data_labels': '/cards/chart/labels#style-data-labels',
    'style.xaxis': '/cards/chart/labels#style-xaxis-and-style-yaxis',
    'style.yaxis': '/cards/chart/labels#style-xaxis-and-style-yaxis',
    'style.display': '/cards/chart/labels#style-display',
    'style.typography': '/cards/chart/styling#style-typography',
    'style.theme': '/cards/chart/styling#style-theme',
    'style.formatters': '/cards/chart/labels#formatters',
    'style.animation': '/cards/chart/styling#animation',
    'style.animation.value_tween': '/cards/chart/styling#live-updates',
    'style.echarts_options': '/cards/chart/styling#raw-echarts-options',
    animations: '/core/animations',
    height: SIZING
  },
  'data-grid': {
    '': '/cards/data-grid/#card-options',
    data_mode: '/cards/data-grid/#which-mode-should-i-use',
    format: '/cards/data-grid/data#decorative-mode',
    refresh_interval: '/cards/data-grid/data#decorative-mode',
    refresh_cells: '/cards/data-grid/data#decorative-mode',
    rows: '/cards/data-grid/data#what-a-cell-can-be',
    'rows.header': '/cards/data-grid/data#header-rows',
    'rows.values': '/cards/data-grid/data#cell-objects',
    'rows.style': '/cards/data-grid/styling#style-layers',
    'rows.values.style': '/cards/data-grid/data#conditional-colours',
    'rows.values.tap_action': '/cards/data-grid/data#tap-actions',
    cell_tap_action: '/cards/data-grid/data#tap-actions',
    data_sources: '/cards/data-grid/data#data-sources',
    grid: '/cards/data-grid/styling#grid-layout',
    style: '/cards/data-grid/styling#style-keys',
    'style.color': '/cards/data-grid/data#conditional-colours',
    'style.background': '/cards/data-grid/data#conditional-colours',
    header_style: '/cards/data-grid/styling#header-rows',
    columns: '/cards/data-grid/styling#style-layers',
    animations: '/cards/data-grid/styling#the-cascade',
    highlight_changes: '/cards/data-grid/styling#highlighting-changes',
    filters: '/cards/data-grid/styling#filters',
    height: SIZING
  },
  button: {
    '': '/cards/button/#card-options',
    preset: '/cards/button/#presets',
    component: '/cards/button/components',
    dpad: '/cards/button/components#dpad',
    dpad_voyager: '/cards/button/components#dpad-voyager',
    brackets: '/cards/button/components#brackets',
    warp_core: '/cards/button/components#warp-core',
    'dpad.segments': '/cards/button/segments#segment-keys',
    'dpad.groups': '/cards/button/segments#groups',
    'dpad_voyager.segments': '/cards/button/segments#segment-keys',
    'dpad_voyager.groups': '/cards/button/segments#groups',
    'brackets.segments': '/cards/button/segments#segment-keys',
    'brackets.groups': '/cards/button/segments#groups',
    'warp_core.segments': '/cards/button/segments#segment-keys',
    'warp_core.groups': '/cards/button/segments#groups',
    'svg.segments': '/cards/button/segments#segment-keys',
    'svg.groups': '/cards/button/segments#groups',
    style: '/cards/button/styles',
    interactive: '/cards/button/styles#interactive',
    filters: '/cards/button/styles#filters',
    'style.card': '/cards/button/styles#style-card',
    'style.border': '/cards/button/styles#style-border',
    'style.cursor': '/cards/button/styles#style-cursor',
    icon: '/cards/button/icons#icon',
    show_icon: '/cards/button/icons#icon',
    icon_area: '/cards/button/icons#icon',
    icon_style: '/cards/button/icons#icon-style',
    divider: '/cards/button/icons#divider',
    text: '/core/text-fields',
    svg: '/cards/button/custom-svg#svg',
    shape_texture: '/cards/button/textures#shape-texture',
    ranges: '/cards/button/components#ranges',
    alert: '/cards/button/components#alert',
    background_animation: '/core/effects/background-animations',
    tap_action: '/core/actions',
    hold_action: '/core/actions',
    double_tap_action: '/core/actions',
    state_attribute: '/core/colours/attributes#state-attribute',
    ranges_attribute: '/core/colours/attributes#ranges-attribute',
    state_classification: '/core/colours/attributes#state-classification'
  },
  slider: {
    '': '/cards/slider-card/#card-options',
    preset: '/cards/slider-card/#presets',
    control: '/cards/slider-card/control#control-options',
    style: '/cards/slider-card/styles',
    'style.track': '/cards/slider-card/styles#style-track',
    'style.gauge': '/cards/slider-card/styles#style-gauge',
    'style.ranges': '/cards/slider-card/ranges',
    'style.border': '/cards/slider-card/styles#style-border',
    'style.ring': '/cards/slider-card/components#ring-gauge',
    'style.shaped': '/cards/slider-card/components#shaped-component',
    component: '/cards/slider-card/components',
    value_tween: '/cards/slider-card/control#value-tween',
    drag_badge: '/cards/slider-card/control#drag-value-badge',
    text: '/cards/slider-card/styles#text-labels',
    tap_action: '/core/actions',
    state_attribute: '/core/colours/attributes#state-attribute',
    ranges_attribute: '/core/colours/attributes#ranges-attribute'
  },
  elbow: {
    '': '/cards/elbow/#card-options',
    elbow: '/cards/elbow/#elbow-types',
    'elbow.style': '/cards/elbow/bars#elbow-styles',
    'elbow.segment': '/cards/elbow/bars#elbow-segment',
    'elbow.frame': '/cards/elbow/frame#elbow-frame',
    'elbow.segments': '/cards/elbow/bars#elbow-segments',
    text: '/cards/elbow/appearance#text-labels',
    shape_texture: '/cards/elbow/appearance#shape-texture',
    symbiont: '/cards/elbow/symbiont',
    background_animation: '/cards/elbow/appearance#background-animation-inset',
    tap_action: '/core/actions',
    state_attribute: '/core/colours/attributes#state-attribute',
    ranges_attribute: '/core/colours/attributes#ranges-attribute'
  },
  'select-menu': {
    '': '/cards/select-menu/#card-options',
    grid: '/cards/select-menu/layout#grid',
    entrance: '/cards/select-menu/layout#entrance',
    options: '/cards/select-menu/options#options',
    style: '/cards/select-menu/styles#style',
    button_template: '/cards/select-menu/styles#button-template',
    tap_action: '/cards/select-menu/options#actions',
    rules: '/cards/select-menu/styles#rules-engine'
  },
  keypad: {
    '': '/cards/keypad/#card-options',
    keys: '/cards/keypad/#keys',
    entity: '/cards/keypad/#where-the-entry-goes',
    arm_mode: '/cards/keypad/#where-the-entry-goes',
    submit_action: '/cards/keypad/#where-the-entry-goes',
    entry_key: '/cards/keypad/#where-the-entry-goes',
    max_length: '/cards/keypad/#entry',
    auto_submit: '/cards/keypad/#entry',
    mask: '/cards/keypad/#entry',
    clear_after: '/cards/keypad/#entry',
    denied_text: '/cards/keypad/#entry',
    preset: '/cards/keypad/#look',
    colors: '/cards/keypad/#look',
    decorations: '/cards/keypad/#look',
    grid: '/cards/select-menu/layout#grid',
    style: '/cards/select-menu/styles#style',
    button_template: '/cards/select-menu/styles#button-template',
    sounds: '/cards/keypad/#sounds',
    entrance: '/cards/keypad/#entrance',
    rules: '/cards/select-menu/styles#rules-engine'
  },
  forecast: {
    '': '/cards/weather-console/forecast#card-options',
    days: '/cards/weather-console/forecast#days',
    readings: '/cards/weather-console/forecast#readings',
    max_readings: '/cards/weather-console/forecast#readings',
    control: '/cards/weather-console/forecast#follow-a-timeline',
    style: '/cards/weather-console/forecast#look'
  },
  sky: {
    '': '/cards/weather-console/sky#card-options',
    cursor: '/cards/weather-console/sky#follow-a-timeline',
    readings: '/cards/weather-console/sky#strips',
    facts: '/cards/weather-console/sky#blocks',
    style: '/cards/weather-console/sky#look'
  },
  datasource: {
    '': '/core/datasources/'
  },
  astrometrics: {
    '': '/cards/astrometrics/start#card-options',
    camera: '/cards/astrometrics/camera',
    'camera.views': '/cards/astrometrics/camera#camera-views',
    'camera.buttons': '/cards/astrometrics/camera#camera-buttons',
    'camera.limits': '/cards/astrometrics/camera#camera-limits',
    backdrop: '/cards/astrometrics/scene#backdrop',
    background_animation: '/cards/astrometrics/scene#background-animation',
    labels: '/cards/astrometrics/scene#labels',
    look: '/cards/astrometrics/scene#looks-diagram-and-realistic',
    time_scale: '/cards/astrometrics/scene#units-and-motion',
    clock: '/cards/astrometrics/scale#the-scene-clock',
    units: '/cards/astrometrics/scale#units',
    'labels.default': '/cards/astrometrics/points#styles-and-defaults',
    'labels.styles': '/cards/astrometrics/points#styles-and-defaults',
    rules: '/cards/astrometrics/data#rules',
    points: '/cards/astrometrics/points',
    'points.label': '/cards/astrometrics/points#labels',
    'points.text': '/cards/astrometrics/points#labels',
    'points.style': '/cards/astrometrics/points#styles-and-defaults',
    'points.priority': '/cards/astrometrics/points#priority-and-placement',
    'points.marker': '/cards/astrometrics/points#markers',
    'points.color': '/cards/astrometrics/points#markers',
    'points.entity': '/cards/astrometrics/data#a-point-s-entity',
    'points.tags': '/cards/astrometrics/data#rules',
    'points.latlon': '/cards/astrometrics/data#positions-from-entities',
    'points.altaz': '/cards/astrometrics/data#positions-from-entities',
    'points.body': '/cards/astrometrics/scale#the-real-solar-system',
    'points.center': '/cards/astrometrics/scale#the-real-solar-system',
    'points.max_distance': '/cards/astrometrics/points#visibility',
    'points.min_distance': '/cards/astrometrics/points#visibility',
    'points.fade': '/cards/astrometrics/points#visibility',
    'points.below_horizon': '/cards/astrometrics/points#visibility',
    'points.tap_action': '/cards/astrometrics/points#actions',
    'points.hold_action': '/cards/astrometrics/points#actions',
    objects: '/cards/astrometrics/objects',
    'objects.axis_labels': '/cards/astrometrics/objects/surfaces#sector-maps',
    'objects.cells': '/cards/astrometrics/objects/surfaces#sector-maps',
    'objects.body': '/cards/astrometrics/scale#the-real-solar-system',
    'objects.orbit': '/cards/astrometrics/scale#the-real-solar-system',
    'objects.tap_action': '/cards/astrometrics/points#actions',
    'objects.hold_action': '/cards/astrometrics/points#actions'
  }
};

/** Docs page for cards without a detailed map. */
const CARD_PAGES = {
  button: '/cards/button/',
  elbow: '/cards/elbow/',
  slider: '/cards/slider-card/',
  msd: '/cards/msd/',
  'select-menu': '/cards/select-menu/',
  keypad: '/cards/keypad/',
  forecast: '/cards/weather-console/forecast',
  sky: '/cards/weather-console/sky',
  'alert-overlay': '/cards/alert-overlay/',
  'layout-card': '/cards/layout-card/',
  astrometrics: '/cards/astrometrics/'
};

/** Options shared by every card. */
const COMMON = {
  animations: '/core/animations',
  rules: '/core/rules/',
  data_sources: '/core/datasources/',
  sounds: '/core/sounds',
  filters: '/core/effects/filters',
  height: SIZING,
  width: SIZING,
  grid_options: '/cards/common#grid-options'
};

/**
 * Normalise a card type: 'custom:lcards-data-grid', 'lcards-data-grid' and
 * 'data-grid' all give 'data-grid'.
 * @param {string} cardType
 */
export function normalizeCardType(cardType = '') {
  return String(cardType).replace(/^custom:/, '').replace(/^lcards-/, '');
}

/**
 * Docs link for an option path: the longest matching key prefix for the card.
 * Inside a processor (`processing.<name>`), with the config: that processor
 * type's section of the processor reference.
 * @param {string} cardType
 * @param {Array<string|number>} path
 * @param {*} [config] - parsed config, for a processor's `type`
 * @returns {string|undefined} site-relative link
 */
export function docsFor(cardType, path, config) {
  const type = normalizeCardType(cardType);
  const map = DETAILED[type] || {};
  const keys = path.filter(seg => typeof seg === 'string');
  const at = path.lastIndexOf('processing');
  if (at >= 0 && at < path.length - 1) return processorDocs(path.slice(0, at + 2), config);
  if (keys[keys.length - 1] === 'processing' && keys.length > 1) return PROCESSORS;
  // style.gauge is the ring gauges' (radialBar) and the needle gauge's: link the one drawn
  if (type === 'chart' && keys[0] === 'style' && keys[1] === 'gauge' && config?.chart_type === 'gauge') return NEEDLE_GAUGE;
  for (let n = keys.length; n >= 1; n--) {
    const prefix = keys.slice(0, n).join('.');
    if (map[prefix]) return map[prefix];
    if (n === 1 && COMMON[prefix]) return COMMON[prefix];
  }
  return map[''] || CARD_PAGES[type];
}

/**
 * The processor reference, at the section of the processor at `entryPath`
 * when its `type` is one (headings: `convert_unit` is #convert-unit).
 * @param {Array<string|number>} entryPath - path to the `processing.<name>` entry
 * @param {*} [config]
 * @returns {string}
 */
function processorDocs(entryPath, config) {
  let node = config;
  for (const seg of entryPath) node = node && typeof node === 'object' ? node[seg] : undefined;
  const t = node && typeof node === 'object' ? node.type : undefined;
  return typeof t === 'string' && PROCESSOR_TYPES.includes(t) ? `${PROCESSORS}#${t.replace(/_/g, '-')}` : PROCESSORS;
}

// ── Editor tabs ────────────────────────────────────────────────────────────────
/** Docs page per card editor tab: card type (editor cardType) -> tab label -> link. */
const EDITOR_TABS = {
  button: {
    Config: '/cards/button/#card-options',
    'Card & Border': '/cards/button/styles#style-card',
    Icon: '/cards/button/icons#icon-style',
    Segments: '/cards/button/segments',
  },
  elbow: {
    Config: '/cards/elbow/#card-options',
    'Elbow Design': '/cards/elbow/#elbow-types',
    Symbiont: '/cards/elbow/symbiont',
  },
  slider: {
    Config: '/cards/slider-card/#card-options',
    'Component Options': '/cards/slider-card/#presets',
    'Slider Track': '/cards/slider-card/styles#style-track',
    Borders: '/cards/slider-card/styles#style-border',
  },
  'select-menu': {
    Config: '/cards/select-menu/#card-options',
    Grid: '/cards/select-menu/layout#grid',
    Style: '/cards/select-menu/styles#style',
    Options: '/cards/select-menu/options#options',
    Actions: '/cards/select-menu/options#actions',
  },
  keypad: {
    Config: '/cards/keypad/#where-the-entry-goes',
    Keys: '/cards/keypad/#keys',
    Grid: '/cards/keypad/#look',
    Style: '/cards/keypad/#look',
  },
  forecast: { Config: '/cards/weather-console/forecast#card-options' },
  sky: { Config: '/cards/weather-console/sky#card-options' },
  'alert-overlay': { Configuration: '/cards/alert-overlay/#alert-studio' },
  chart: { Configuration: '/cards/chart/' },
  'data-grid': { Configuration: '/cards/data-grid/' },
  msd: { Configuration: '/cards/msd/' },
  'layout-card': { Configuration: '/cards/layout-card/' },
  astrometrics: { Configuration: '/cards/astrometrics/', Points: '/cards/astrometrics/points' },
};

/** Tabs most card editors share. */
const EDITOR_TABS_COMMON = {
  Zones: '/core/text-fields-zones',
  Text: '/core/text-fields',
  'Text Fields': '/core/text-fields',
  Actions: '/core/actions',
  Effects: '/core/animations',
  Sound: '/core/sounds',
  '🖖 Main Engineering': '/cards/main-engineering',
  YAML: '/getting-started/config-checker',
};

/**
 * Docs link for a card editor tab.
 * @param {string} cardType - the editor's cardType ('button', 'msd', ...)
 * @param {string} label - the tab's label
 * @returns {string|undefined} site-relative link
 */
export function editorTabDocs(cardType, label) {
  return EDITOR_TABS[normalizeCardType(cardType)]?.[label] ?? EDITOR_TABS_COMMON[label];
}

/** Every site-relative link the maps above can return (tests check each one exists). */
export function listDocsLinks() {
  return [...new Set([
    ...Object.values(DETAILED).flatMap(map => Object.values(map)),
    ...Object.values(CARD_PAGES),
    ...Object.values(COMMON),
    ...Object.values(EDITOR_TABS).flatMap(map => Object.values(map)),
    ...Object.values(EDITOR_TABS_COMMON),
    ...Object.values(DOCS),
    ...PANEL_TAB_DOCS,
    ...Object.values(ASTRO_STUDIO_DOCS),
    PROCESSORS,
    NEEDLE_GAUGE,
    ...PROCESSOR_TYPES.map(t => processorDocs(['p'], { p: { type: t } })),
  ])];
}
