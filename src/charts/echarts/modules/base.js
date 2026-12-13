/**
 * The ECharts base every chart loads: core, the cartesian series (line, bar,
 * scatter, custom, effectScatter, pictorialBar), the components the cartesian family uses and the canvas
 * renderer. Other series types load as their own chunks (see ../loader.js).
 *
 * Apache ECharts is Apache-2.0 (THIRD_PARTY_NOTICES.txt); imported as published.
 *
 * @module charts/echarts/modules/base
 */
import * as echarts from 'echarts/core';
// effectScatter (style.markers.live) and pictorialBar (style.bar.segments) are here, not in
// chunks of their own: an ECharts instance builds its layouts when it is made, so a series type
// registered later (a rule turning the live point on) drew nothing. About 6 KB gzip together.
import { LineChart, BarChart, ScatterChart, CustomChart, EffectScatterChart, PictorialBarChart } from 'echarts/charts';
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  ToolboxComponent,
  MarkLineComponent,
  MarkAreaComponent,
  MarkPointComponent,
  VisualMapPiecewiseComponent,
  AxisPointerComponent,
  GraphicComponent
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { LabelLayout } from 'echarts/features';

echarts.use([
  LineChart, BarChart, ScatterChart, CustomChart, EffectScatterChart, PictorialBarChart,
  GridComponent, TooltipComponent, LegendComponent, DataZoomComponent, ToolboxComponent,
  MarkLineComponent, MarkAreaComponent, MarkPointComponent, VisualMapPiecewiseComponent, AxisPointerComponent, GraphicComponent,
  CanvasRenderer, LabelLayout
]);

export { echarts };
