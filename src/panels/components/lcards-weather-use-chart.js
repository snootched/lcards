/**
 * @fileoverview One chart of the Weather sources page's Use section: an element that holds a
 * chart host and draws the option it is given, again whenever the option changes (the
 * counters are live) or its box does. The chart library loads when the element first has a
 * size, so a closed section costs nothing.
 *
 * @element lcards-weather-use-chart
 * @property {Record<string, any> | null} option - an ECharts option (weather-use-charts.js)
 * @property {number} height - px
 */
import { LitElement, html, css } from 'lit';
import { ChartHost } from '../../charts/echarts/chart-host.js';
import { lcardsLog } from '../../utils/lcards-logging.js';

export class LCARdSWeatherUseChart extends LitElement {
    static get properties() {
        return { hass: { attribute: false }, option: { attribute: false }, height: { type: Number }, fontFamily: { attribute: false } };
    }

    static get styles() {
        return css`
            :host { display: block; }
            .chart { width: 100%; }
        `;
    }

    constructor() {
        super();
        /** @type {any} */
        this.hass = null;
        /** @type {Record<string, any> | null} */
        this.option = null;
        this.height = 260;
        /** The page's font, loaded before the first letter is drawn @type {string | undefined} */
        this.fontFamily = undefined;
        /** @type {any} */
        this._chart = null;
        /** @type {ResizeObserver | null} */
        this._sized = null;
        this._making = false;
    }

    render() {
        return html`<div class="chart" style="height: ${this.height}px"></div>`;
    }

    firstUpdated() {
        const el = /** @type {HTMLElement} */ (this.renderRoot.querySelector('.chart'));
        // (a chart made in a box with no size draws nothing: it is made once its section is open)
        this._sized = new ResizeObserver(() => { if (el.clientWidth > 0) { if (this._chart) this._chart.resize(); else this._draw(); } });
        this._sized.observe(el);
    }

    /** @param {import('lit').PropertyValues} changed */
    updated(changed) {
        if (changed.has('option') || changed.has('height')) this._draw();
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        this._sized?.disconnect();
        this._sized = null;
        this._chart?.dispose();
        this._chart = null;
    }

    connectedCallback() {
        super.connectedCallback();
        // (back on the page after a tab change: the box is watched again)
        if (this.hasUpdated && !this._sized) this.firstUpdated();
    }

    /** What the chart was last given, for tests */
    get drawn() { return this._chart && !this._chart.disposed ? this._drawn ?? null : null; }

    async _draw() {
        const el = /** @type {HTMLElement | null} */ (this.renderRoot?.querySelector('.chart'));
        if (!el || !this.option || !(el.clientWidth > 0) || this._making) return;
        try {
            if (!this._chart || this._chart.disposed) {
                this._making = true;
                const chart = await ChartHost.create(el, { hass: this.hass, fontFamily: this.fontFamily, isCurrent: () => this.isConnected && el.isConnected });
                this._making = false;
                if (!chart) return;
                this._chart = chart;
            }
            // (the builders mark their own notes with an underscore: not ECharts')
            const option = Object.fromEntries(Object.entries(/** @type {Record<string, any>} */ (this.option)).filter(([key]) => !key.startsWith('_')));
            // series come and go with the layers: replace, not merge
            this._chart.setOption(option, { replace: true });
            this._chart.resize();
            this._drawn = option;
        } catch (error) {
            this._making = false;
            if (this.isConnected) lcardsLog.error('[WeatherUseChart] the chart failed:', error);
        }
    }
}

if (!customElements.get('lcards-weather-use-chart')) {
    customElements.define('lcards-weather-use-chart', LCARdSWeatherUseChart);
}
