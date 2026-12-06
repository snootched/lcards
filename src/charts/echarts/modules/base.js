/**
 * The ECharts base every chart loads: core, the cartesian series (line, bar,
 * scatter, custom), the components the cartesian family uses and the canvas
 * renderer. Other series types load as their own chunks (see ../loader.js).
 *
 * Apache ECharts is Apache-2.0 (THIRD_PARTY_NOTICES.txt); imported as published.
 *
 * @module charts/echarts/modules/base
 */
import * as echarts from 'echarts/core';
import { LineChart, BarChart, ScatterChart, CustomChart } from 'echarts/charts';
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
  LineChart, BarChart, ScatterChart, CustomChart,
  GridComponent, TooltipComponent, LegendComponent, DataZoomComponent, ToolboxComponent,
  MarkLineComponent, MarkAreaComponent, MarkPointComponent, VisualMapPiecewiseComponent, AxisPointerComponent, GraphicComponent,
  CanvasRenderer, LabelLayout
]);

export { echarts };
