/**
 * Tooltip HTML for every chart family. ECharts puts the tooltip box inside the
 * chart's container; the rows carry their own layout so they look the same in
 * the card, the studio and the docs demos. Text is escaped; the marker is the
 * swatch ECharts generates.
 *
 * @module charts/echarts/tooltip
 */

import { escapeHtml } from '../chart-format.js';

/** @param {string} text */
export const tooltipHeader = (text) => `<div class="lcards-tooltip-header" style="margin-bottom:4px;opacity:0.8">${escapeHtml(text)}</div>`;

/**
 * One series line: swatch, name, value.
 * @param {string|undefined} marker - ECharts' marker HTML
 * @param {string|undefined} name
 * @param {string} value
 */
export const tooltipRow = (marker, name, value) => '<div class="lcards-tooltip-row" style="display:flex;align-items:center;gap:8px">'
  + `<span style="display:inline-flex;align-items:center;flex:1;white-space:nowrap">${marker ?? ''}${escapeHtml(name ?? '')}</span>`
  + `<b style="white-space:nowrap">${escapeHtml(value)}</b></div>`;
