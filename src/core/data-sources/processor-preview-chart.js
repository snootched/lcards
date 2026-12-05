/**
 * @fileoverview ECharts options for a processor preview (runProcessorPreview
 * series): the raw values dashed and muted, each processor's output in colour,
 * a second y axis for series on a different scale, and the selected processor
 * drawn heavier. Used by the editor's processor preview and the docs processor lab.
 *
 * @module core/data-sources/processor-preview-chart
 */

/** Series colours when the caller has none (LCARS palette). */
export const PREVIEW_COLORS = ['#ff9966', '#99ccff', '#ffcc66', '#cc99ff', '#66cc99', '#ff6666', '#9999ff', '#ffaacc'];

/** Compact axis labels: whole numbers from 100, one decimal from 1, else two significant digits. */
export function formatAxisValue(v) {
  if (!Number.isFinite(v)) return '';
  const a = Math.abs(v);
  return a >= 100 ? v.toFixed(0) : a >= 1 ? v.toFixed(1) : a === 0 ? '0' : v.toPrecision(2);
}

/** The processor key a series belongs to ("stats.min" and "warm (min)" belong to stats and warm). */
export function seriesProcessorKey(name) {
  return String(name).replace(/ \(min\)$/, '').replace(/\.[a-z_]+$/, '');
}

/**
 * @param {Array<{name: string, points: Array<{t: number, v: number}>, axis: number, raw?: boolean}>} series
 * @param {Object} [options]
 * @param {string[]} [options.colors] - Processor series colours (concrete)
 * @param {string} [options.rawColor] - Raw series colour
 * @param {string} [options.textColor] - Axis and legend text
 * @param {string} [options.gridColor]
 * @param {string|null} [options.selected] - Processor key to emphasise
 * @param {'dark'|'light'} [options.mode] - Tooltip mode
 * @returns {Record<string, any>} ECharts option
 */
export function processorPreviewChartOptions(series, {
  colors = PREVIEW_COLORS,
  rawColor = '#8a8a99',
  textColor = '#cfcfd8',
  gridColor = '#333',
  selected = null,
  mode = 'dark',
} = {}) {
  const list = series.length ? series : [{ name: 'raw', points: [], axis: 0, raw: true }];
  const named = list.map((s, i) => ({ ...s, color: s.raw ? rawColor : colors[(i - 1 + colors.length) % colors.length] }));
  const hasSecond = named.some(s => s.axis === 1);
  const isSelected = (s) => !s.raw && selected && seriesProcessorKey(s.name) === selected;
  const width = (s) => (s.raw ? 1.5 : isSelected(s) ? 3.5 : selected ? 1.5 : 2.5);
  const axis = (/** @type {boolean} */ show) => ({
    type: 'value',
    scale: true,
    show,
    axisLabel: { color: textColor, formatter: formatAxisValue },
    splitLine: { lineStyle: { color: gridColor } },
  });
  return {
    animation: false,
    backgroundColor: 'transparent',
    textStyle: { color: textColor },
    color: named.map(s => s.color),
    grid: { left: 8, right: 8, top: 36, bottom: 8, outerBoundsMode: 'same', outerBoundsContain: 'axisLabel' },
    legend: { show: true, top: 0, left: 'left', type: 'scroll', textStyle: { color: textColor }, data: named.map(s => s.name) },
    tooltip: {
      trigger: 'axis',
      confine: true,
      backgroundColor: mode === 'light' ? 'rgba(255, 255, 255, 0.95)' : 'rgba(0, 0, 0, 0.85)',
      textStyle: { color: mode === 'light' ? '#000000' : textColor },
      valueFormatter: (/** @type {any} */ v) => (typeof v === 'number' ? formatAxisValue(v) : String(v ?? '-')),
    },
    xAxis: { type: 'time', axisLabel: { color: textColor, hideOverlap: true }, axisLine: { lineStyle: { color: gridColor } } },
    yAxis: hasSecond ? [axis(true), { ...axis(true), position: 'right', splitLine: { show: false } }] : [axis(true)],
    series: named.map((s, i) => ({
      id: `p${i}`,
      name: s.name,
      type: 'line',
      yAxisIndex: s.axis === 1 && hasSecond ? 1 : 0,
      showSymbol: false,
      data: s.points.map(p => [p.t, p.v]),
      lineStyle: { color: s.color, width: width(s), type: s.raw ? [3, 3] : 'solid' },
      itemStyle: { color: s.color },
    })),
  };
}
