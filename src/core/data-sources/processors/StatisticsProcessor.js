/**
 * @fileoverview Statistics Processor
 *
 * Calculates statistical measures over time windows.
 * Consolidates old min_max, rolling_statistics, and session_stats aggregations.
 *
 * @module core/data-sources/processors/StatisticsProcessor
 */

import { Processor } from './BaseProcessor.js';
import { lcardsLog } from '../../../utils/lcards-logging.js';

/** Statistics that need the values themselves, in order (not a running total). */
const ORDER_STATS = new Set(['median', 'q1', 'q3']);
/**
 * Over the session, median and quartiles come from the newest this many values:
 * every value since the page opened grew without end on a kiosk (a sensor that
 * changes every second: 86,400 a day). The other statistics are running totals.
 */
export const SESSION_ORDER_CAP = 10_000;

/**
 * Statistics Processor
 *
 * Config:
 * ```yaml
 * processor_name:
 *   type: statistics
 *   input_source: source_processor  # Optional
 *   window: 24h             # Time window or 'session'
 *   stats: [min, max, mean, median, std_dev, q1, q3, range, count]
 *   max_points: 24          # Optional: if set, returns time-series array
 * ```
 *
 * Output (single value mode):
 * { min: X, max: Y, mean: Z, ... }
 *
 * Output (time-series mode with max_points):
 * [{ t: timestamp, min: X, max: Y, mean: Z }, ...]
 */
export class StatisticsProcessor extends Processor {
  constructor(config) {
    super(config);

    this.window = config.window || 'session';
    this.stats = config.stats || ['min', 'max', 'mean'];
    this.maxPoints = config.max_points || null; // Time-series mode if set

    // Parse time window
    this._windowMs = this._parseTimeWindow(this.window);

    // Session: running totals (count, sum, min, max, Welford's mean and M2 for the
    // standard deviation) and, only for median and quartiles, the newest values
    this._session = { count: 0, sum: 0, min: Infinity, max: -Infinity, mean: 0, m2: 0, oldest: 0, newest: 0 };
    /** @type {number[] | null} */
    this._sessionOrder = this.window === 'session' && this.stats.some(st => ORDER_STATS.has(st)) ? [] : null;
    // Time windows: this processor's own recent inputs
    this._windowInputs = [];

    // Time-series tracking (if max_points set)
    this._timeSeriesData = [];

    lcardsLog.trace(
      `[StatisticsProcessor] ${this.key}: ${this.stats.join(', ')} ` +
      `over ${this.window}${this.maxPoints ? ` (${this.maxPoints} points)` : ''}`
    );
  }

  _doProcess(value, timestamp, mainBuffer, processingResults) {
    if (value === null || value === undefined || !Number.isFinite(value)) {
      return this._getLastResult();
    }

    let result;
    if (this.window === 'session') {
      result = this._addToSession(value, timestamp);
    } else {
      // Own input history for time windows: the input may be another processor's
      // output (input_source), so the main buffer's raw values are not it. Kept to
      // the main buffer's capacity, the bound time windows always had.
      this._windowInputs.push({ t: timestamp, v: value });
      const cap = mainBuffer?.capacity ?? 1000;
      if (this._windowInputs.length > cap) this._windowInputs.splice(0, this._windowInputs.length - cap);
      result = this._calculateStatistics(this._getWindowValues(timestamp));
    }

    // If time-series mode, add to series and return array
    if (this.maxPoints) {
      this._timeSeriesData.push({ t: timestamp, ...result });

      // Trim to max_points
      if (this._timeSeriesData.length > this.maxPoints) {
        this._timeSeriesData.shift();
      }

      return this._timeSeriesData.slice(); // Return copy
    }

    // Otherwise return single statistics object
    return result;
  }

  /**
   * Parse time window string to milliseconds
   * @private
   */
  _parseTimeWindow(window) {
    if (window === 'session') {
      return Infinity; // No time limit, use all session data
    }

    const match = window.match(/^(\d+)(s|m|h|d)$/);
    if (!match) {
      lcardsLog.warn(`[StatisticsProcessor] Invalid window format: ${window}, using 1h`);
      return 3600000; // 1 hour default
    }

    const value = parseInt(match[1]);
    const unit = match[2];

    const multipliers = {
      s: 1000,
      m: 60000,
      h: 3600000,
      d: 86400000
    };

    return value * multipliers[unit];
  }

  /**
   * Add a value to the session's running totals and return its statistics.
   * @private
   * @param {number} value
   * @param {number} timestamp
   */
  _addToSession(value, timestamp) {
    const s = this._session;
    if (s.count === 0) s.oldest = timestamp;
    s.newest = timestamp;
    s.count++;
    s.sum += value;
    if (value < s.min) s.min = value;
    if (value > s.max) s.max = value;
    const delta = value - s.mean;
    s.mean += delta / s.count;
    s.m2 += delta * (value - s.mean);
    if (this._sessionOrder) {
      this._sessionOrder.push(value);
      // trimmed in batches, so a value costs no copy of the list
      if (this._sessionOrder.length > SESSION_ORDER_CAP * 1.1) {
        this._sessionOrder.splice(0, this._sessionOrder.length - SESSION_ORDER_CAP);
      }
    }

    /** @type {Record<string, any>} */
    const result = {};
    const ordered = this._sessionOrder
      ? (this._sessionOrder.length > SESSION_ORDER_CAP ? this._sessionOrder.slice(-SESSION_ORDER_CAP) : this._sessionOrder.slice()).sort((a, b) => a - b)
      : null;
    this.stats.forEach(stat => {
      switch (stat) {
        case 'min': result.min = s.min; break;
        case 'max': result.max = s.max; break;
        case 'mean':
        case 'avg': result.mean = s.sum / s.count; break;
        case 'median': result.median = ordered ? this._percentileOfSorted(ordered, 50) : null; break;
        case 'std_dev':
        case 'stddev': result.std_dev = Math.sqrt(s.m2 / s.count); break;
        case 'q1': result.q1 = ordered ? this._percentileOfSorted(ordered, 25) : null; break;
        case 'q3': result.q3 = ordered ? this._percentileOfSorted(ordered, 75) : null; break;
        case 'range': result.range = s.max - s.min; break;
        case 'count': result.count = s.count; break;
        case 'sum': result.sum = s.sum; break;
      }
    });
    result.oldest = s.oldest;
    result.newest = s.newest;
    result.window = this.window;
    return result;
  }

  /**
   * This processor's own inputs within the time window.
   * @private
   * @param {number} currentTimestamp
   */
  _getWindowValues(currentTimestamp) {
    // This processor's own inputs within the time window
    const cutoffTime = currentTimestamp - this._windowMs;
    const firstInWindow = this._windowInputs.findIndex(d => d.t >= cutoffTime);
    if (firstInWindow > 0) this._windowInputs.splice(0, firstInWindow);
    return firstInWindow === -1 ? [] : this._windowInputs;
  }

  /**
   * Calculate requested statistics
   * @private
   */
  _calculateStatistics(data) {
    if (data.length === 0) return null;

    const values = data.map(d => d.v).filter(v => Number.isFinite(v));
    if (values.length === 0) return null;

    const result = {};
    // Loops, not Math.min(...values): a spread of a long list overflows the stack
    let min = Infinity;
    let max = -Infinity;
    for (const v of values) {
      if (v < min) min = v;
      if (v > max) max = v;
    }

    this.stats.forEach(stat => {
      switch (stat) {
        case 'min':
          result.min = min;
          break;

        case 'max':
          result.max = max;
          break;

        case 'mean':
        case 'avg':
          result.mean = values.reduce((a, b) => a + b, 0) / values.length;
          break;

        case 'median':
          result.median = this._calculateMedian(values);
          break;

        case 'std_dev':
        case 'stddev':
          result.std_dev = this._calculateStdDev(values);
          break;

        case 'q1':
          result.q1 = this._calculatePercentile(values, 25);
          break;

        case 'q3':
          result.q3 = this._calculatePercentile(values, 75);
          break;

        case 'range':
          result.range = max - min;
          break;

        case 'count':
          result.count = values.length;
          break;

        case 'sum':
          result.sum = values.reduce((a, b) => a + b, 0);
          break;
      }
    });

    // Add timestamps
    result.oldest = data[0].t;
    result.newest = data[data.length - 1].t;
    result.window = this.window;

    return result;
  }

  /**
   * Calculate median
   * @private
   */
  _calculateMedian(values) {
    const sorted = values.slice().sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);

    if (sorted.length % 2 === 0) {
      return (sorted[mid - 1] + sorted[mid]) / 2;
    }
    return sorted[mid];
  }

  /**
   * Calculate standard deviation
   * @private
   */
  _calculateStdDev(values) {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
    const variance = squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
    return Math.sqrt(variance);
  }

  /**
   * Calculate percentile
   * @private
   */
  _calculatePercentile(values, percentile) {
    return this._percentileOfSorted(values.slice().sort((a, b) => a - b), percentile);
  }

  /**
   * Percentile of an already sorted list (linear between the two nearest).
   * @private
   * @param {number[]} sorted
   * @param {number} percentile
   */
  _percentileOfSorted(sorted, percentile) {
    const index = (percentile / 100) * (sorted.length - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    const weight = index - lower;

    return sorted[lower] * (1 - weight) + sorted[upper] * weight;
  }

  /**
   * Get last result on error
   * @private
   */
  _getLastResult() {
    if (this.maxPoints && this._timeSeriesData.length > 0) {
      return this._timeSeriesData.slice();
    }
    return null;
  }
}
