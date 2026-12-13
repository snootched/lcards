/**
 * `window.lcards.cards.chart`: the chart cards on the page, by their `id`, so
 * other cards (`action: split-chart` with `card`) and automations
 * (`lcards.split_chart`) can split and join them. Cards add themselves on
 * connect and leave on disconnect; a chart shown twice splits everywhere it is open.
 *
 * @module cards/chart-registry
 */
import { lcardsLog } from '../utils/lcards-logging.js';

/**
 * @typedef {HTMLElement & { config?: any, setSplit: (mode?: 'toggle'|'split'|'join') => boolean, canSplit: () => boolean }} ChartCardElement
 */

/** @type {Set<ChartCardElement>} */
const cards = new Set();

/** @param {ChartCardElement} card */
export function registerChartCard(card) {
    cards.add(card);
}

/** @param {ChartCardElement} card */
export function unregisterChartCard(card) {
    cards.delete(card);
}

export const chartRegistry = {
    /** @returns {ChartCardElement[]} every connected chart card */
    getAll() {
        return [...cards];
    },

    /**
     * The first connected chart with this `id`.
     * @param {string} id
     */
    get(id) {
        return [...cards].find((c) => c.config?.id === id) ?? null;
    },

    /**
     * Split, join or toggle every connected chart with this `id`.
     * @param {string} id
     * @param {'toggle'|'split'|'join'} [mode]
     * @returns {number} how many charts did it
     */
    split(id, mode = 'toggle') {
        const matches = [...cards].filter((c) => c.config?.id === id);
        if (!matches.length) {
            lcardsLog.warn(`[Chart] split-chart: no chart with id '${id}' on this page`);
            return 0;
        }
        let n = 0;
        for (const card of matches) if (card.setSplit(mode)) n++;
        if (!n) lcardsLog.warn(`[Chart] split-chart for '${id}': the chart can't split (it needs split:, a line, area, column or scatter chart and two series or more) or split is not toggle, split or join`);
        return n;
    }
};

if (typeof window !== 'undefined') {
    const w = /** @type {any} */ (window);
    w.lcards = w.lcards || {};
    w.lcards.cards = w.lcards.cards || {};
    w.lcards.cards.chart = chartRegistry;
}
