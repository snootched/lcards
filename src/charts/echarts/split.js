/**
 * Split and join (config `split`, 2026.12): a line, area, column or scatter
 * chart that splits into one small chart per series, in the same space, and
 * joins back, animated. A transform on the cartesian builder's option.
 *
 * Both states give every data series its own grid and axes, so a toggle only
 * moves them and ECharts animates each line from one place to the other:
 * - joined: every grid on the chart's one box, one shared y range; only the
 *   first grid's axes show (the others' labels are transparent, so every grid
 *   lays out the same);
 * - split: a cell per series, `columns` across at most (fewer on a narrow
 *   card), a title in the series' colour, x labels on the bottom row, y labels
 *   on the first column, one y scale for every cell unless `same_scale: false`.
 *
 * Stacks can't cross grids: series of a chart that can split don't stack.
 * Thresholds, the zero line and state bands (the marks series) go in every cell.
 * Pure.
 *
 * @module charts/echarts/split
 */

import { splitAllowed, SPLIT_CHART_TYPES } from '../chart-types.js';

export { splitAllowed, SPLIT_CHART_TYPES };

/** A cell is at least this wide, px: a narrower card gets fewer columns. */
export const SPLIT_MIN_CELL = 160;

/** Room for the y labels of the first column, px. */
const Y_LABEL_WIDTH = 40;

/** The gap between cells, px. */
const GAP = 12;

/**
 * How many columns of cells: `columns` (default 3) at most, no more than the
 * series, and no more than fit at SPLIT_MIN_CELL px.
 * @param {number} count
 * @param {number} width
 * @param {any} columns
 * @returns {number}
 */
export function splitColumns(count, width, columns) {
  const wanted = Math.max(1, Math.round(Number(columns) || 3));
  const fit = Math.max(1, Math.floor((Math.max(0, width - Y_LABEL_WIDTH) + GAP) / (SPLIT_MIN_CELL + GAP)));
  return Math.max(1, Math.min(wanted, count, fit));
}

/** A round step near `raw` (1, 2 or 5 times a power of ten). @param {number} raw */
function niceStep(raw) {
  if (!(raw > 0)) return 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  const unit = raw / power;
  return (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 5 ? 5 : 10) * power;
}

/**
 * A round range around values: five steps or so; from 0 when `zero` and the
 * values don't go below it.
 * @param {number[]} values
 * @param {boolean} zero
 * @returns {{min: number, max: number, step: number}|null}
 */
export function niceRange(values, zero) {
  const finite = values.filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (!finite.length) return null;
  let low = Math.min(...finite);
  let high = Math.max(...finite);
  if (zero && low >= 0) low = 0;
  if (high === low) {
    high += Math.abs(high) * 0.1 || 1;
    low -= zero && low >= 0 ? 0 : Math.abs(low) * 0.1 || 1;
  }
  const step = niceStep((high - low) / 5);
  return { min: Math.floor(low / step) * step, max: Math.ceil(high / step) * step, step };
}

/**
 * A y range as an axis takes it: min, max and the tick interval. Joined, the
 * range's own steps; split (a short cell), two intervals, the top moved up to
 * the second if the steps don't halve evenly.
 * @param {{min?: number, max?: number, step?: number}} range
 * @param {boolean} split
 */
function yScale(range, split) {
  if (range.min === undefined || range.max === undefined) return { min: range.min ?? null, max: range.max ?? null, interval: null };
  const step = range.step ?? (range.max - range.min) / 5;
  if (!split) return { min: range.min, max: range.max, interval: step };
  const steps = Math.max(1, Math.round((range.max - range.min) / step));
  const interval = step * Math.ceil(steps / 2);
  return { min: range.min, max: range.min + 2 * interval, interval };
}

/** The numbers in a series' data ([x, y] pairs or bare values). @param {any} entry */
function seriesValues(entry) {
  return (Array.isArray(entry?.data) ? entry.data : []).map((d) => (Array.isArray(d) ? d[1] : (d && typeof d === 'object' ? d.value : d)));
}

/** @param {any} value */
const clone = (value) => (value && typeof value === 'object' ? JSON.parse(JSON.stringify(value)) : value);

/**
 * A copy of an axis with functions kept (formatters) and its own grid.
 * @param {Record<string, any>} axis
 * @param {number} gridIndex
 */
function axisFor(axis, gridIndex) {
  const { axisLabel, ...rest } = axis;
  return { ...clone(rest), axisLabel: { ...axisLabel }, gridIndex };
}

/**
 * @typedef {Object} SplitArgs
 * @property {boolean} split - split now (else joined)
 * @property {number[]} cells - for each data series (s0, s1, ...) its small chart, from 0 (splitCells)
 * @property {[number, number]} size - the chart's size, px
 * @property {Record<string, any>} config - card config (split.columns, split.same_scale)
 * @property {Array<{name?: string, heading?: { what?: string }}>} series - display series (names for the cell titles)
 * @property {string[]} colors - each data series' colour, by index
 * @property {{fontFamily: string, fontSize: number}} text
 */

/**
 * Lay a cartesian option out joined or split. Mutates and returns `option`.
 * @param {Record<string, any>} option
 * @param {SplitArgs} args
 * @returns {Record<string, any>}
 */
export function applySplit(option, { split, cells, size, config, series, colors, text }) {
  const count = new Set(cells).size;
  const xTemplate = Array.isArray(option.xAxis) ? option.xAxis[0] : option.xAxis;
  const yTemplate = Array.isArray(option.yAxis) ? option.yAxis[0] : option.yAxis;
  const gridTemplate = Array.isArray(option.grid) ? option.grid[0] : option.grid;
  if (!xTemplate || !yTemplate || !gridTemplate) return option;
  const dataIndex = (/** @type {any} */ id) => {
    const m = /^s(\d+)(?:-live)?$/.exec(String(id ?? ''));
    return m ? Number(m[1]) : -1;
  };
  const dataSeries = (option.series ?? []).filter((/** @type {any} */ s) => /^s\d+$/.test(String(s.id)));
  const zero = dataSeries.some((/** @type {any} */ s) => s.type === 'bar' || s.type === 'pictorialBar');
  const userMin = typeof yTemplate.min === 'number' ? yTemplate.min : undefined;
  const userMax = typeof yTemplate.max === 'number' ? yTemplate.max : undefined;
  const rangeOf = (/** @type {number[]} */ values) => {
    const nice = niceRange(values, zero);
    return { min: userMin ?? nice?.min, max: userMax ?? nice?.max, step: nice?.step };
  };
  const shared = rangeOf(dataSeries.flatMap(seriesValues));
  const sameScale = config.split?.same_scale !== false;
  const [width, height] = size;
  const cols = splitColumns(count, width, config.split?.columns);
  const rows = Math.ceil(count / cols);
  const titleHeight = text.fontSize + 6;
  // (in a sync_group the plots keep the group's edges, so one time is above another, and labels that are off take no room)
  const synced = gridTemplate.outerBoundsMode === 'none' && typeof gridTemplate.left === 'number';
  const xLabelHeight = synced && xTemplate.axisLabel?.show === false ? 0 : text.fontSize + 10;
  const plotLeft = synced ? gridTemplate.left : 8 + Y_LABEL_WIDTH;
  const plotRight = synced && typeof gridTemplate.right === 'number' ? gridTemplate.right : 12;
  const cellWidth = Math.max(20, (width - plotLeft - plotRight - (cols - 1) * GAP) / cols);
  const cellHeight = Math.max(30, (height - 4 - 4 - xLabelHeight - (rows - 1) * GAP) / rows);

  /* Every property either state sets is set by both (null where unused): the
     card merges an option into the last one, which keeps anything left out. */
  const grids = [];
  const xAxes = [];
  const yAxes = [];
  const titles = [];
  for (let i = 0; i < count; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cellLeft = plotLeft + col * (cellWidth + GAP);
    const cellTop = 4 + row * (cellHeight + GAP);
    const x = axisFor(xTemplate, i);
    const y = axisFor(yTemplate, i);
    const first = i === 0;
    if (split) {
      grids.push({ left: cellLeft, top: cellTop + titleHeight, width: cellWidth, height: Math.max(10, cellHeight - titleHeight), right: null, bottom: null, outerBoundsMode: 'none' });
      // x labels under the last cell of each column, y labels on the first column
      x.axisLabel = { ...x.axisLabel, show: i + cols >= count && xTemplate.axisLabel?.show !== false };
      y.axisLabel = { ...y.axisLabel, show: col === 0 && yTemplate.axisLabel?.show !== false };
      x.splitNumber = 3;
      Object.assign(y, yScale(sameScale ? shared : rangeOf(dataSeries.filter((/** @type {any} */ s) => cells[dataIndex(s.id)] === i).flatMap(seriesValues)), true));
    } else {
      // every grid on the chart's one box: laid out as the first (same labels), drawn once
      grids.push({ ...clone(gridTemplate), width: null, height: null });
      x.splitNumber = 5;
      Object.assign(y, yScale(shared, false));
      if (!first) {
        x.axisLabel.color = 'transparent';
        y.axisLabel.color = 'transparent';
      }
    }
    y.scale = false;
    if (!split && !first) {
      x.axisLine = { ...x.axisLine, show: false };
      x.axisTick = { ...x.axisTick, show: false };
      y.axisLine = { ...y.axisLine, show: false };
      y.axisTick = { ...y.axisTick, show: false };
      y.splitLine = { show: false };
      x.splitArea = { show: false };
      y.splitArea = { show: false };
    } else if (!first) {
      // split: each cell has its own grid lines (the first axis' look)
      y.splitLine = clone(yTemplate.splitLine);
    }
    xAxes.push(x);
    yAxes.push(y);
    // the cell's title, named and coloured as the last of its series (graphic text: the title component isn't loaded)
    const last = cells.lastIndexOf(i), named = series[last];
    titles.push({
      id: `lcards-split-title-${i}`,
      type: 'text',
      silent: true,
      // (in a sync_group where the other charts' legends begin)
      x: cellLeft + (synced ? 10 : 2),
      y: cellTop,
      invisible: !split,
      style: {
        // (a line that compares a place's sources says which reading it is, too)
        text: split ? [named?.heading?.what, named?.name].filter(Boolean).join(' · ') : '',
        fill: colors[last],
        font: `${text.fontSize}px ${text.fontFamily}`,
        textVerticalAlign: 'top'
      }
    });
  }

  option.grid = grids;
  option.xAxis = xAxes;
  option.yAxis = yAxes;
  option.graphic = [...(Array.isArray(option.graphic) ? option.graphic : option.graphic ? [option.graphic] : []), ...titles];
  // split, each cell is titled: no legend, and nothing written into one plot's corner
  if (split && option.legend) option.legend = { ...option.legend, show: false };
  // (but one scale for all of them is written once, over the first)
  if (split) option.lcardsNotes = option.lcardsNotes?.range && sameScale ? { ...option.lcardsNotes, noData: undefined, above: true } : null;

  // each data series (and its live point) on its own grid; no stacks across grids
  const marks = [];
  for (const entry of option.series ?? []) {
    const i = cells[dataIndex(entry.id)] ?? -1;
    if (i >= 0) {
      entry.xAxisIndex = i;
      entry.yAxisIndex = i;
      delete entry.stack;
    } else if ((entry.id === 'lcards-marks' || entry.id === 'lcards-cursor') && split) {
      marks.push(entry);
    }
  }
  // thresholds, state bands and the cursor in every cell
  for (const entry of marks) {
    for (let i = 1; i < count; i++) option.series.push({ ...entry, id: `${entry.id}-${i}`, xAxisIndex: i, yAxisIndex: i });
  }

  // one zoom for every cell; the hover time on every cell
  for (const zoom of Array.isArray(option.dataZoom) ? option.dataZoom : []) {
    if (zoom.xAxisIndex !== undefined) zoom.xAxisIndex = xAxes.map((_, i) => i);
  }
  option.axisPointer = { ...option.axisPointer, link: [{ xAxisIndex: 'all' }] };
  return option;
}
