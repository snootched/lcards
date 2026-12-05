/**
 * echarts-gl's 3D scatter (chart_type: scatter3D), loaded on demand (../loader.js).
 * echarts-gl is MIT, its claygl engine BSD-2-Clause (THIRD_PARTY_NOTICES.txt).
 * @module charts/echarts/modules/scatter3D
 */
import { use } from 'echarts/core';
import { Scatter3DChart } from 'echarts-gl/charts';
import { Grid3DComponent } from 'echarts-gl/components';
import { VisualMapContinuousComponent } from 'echarts/components';

use([Scatter3DChart, Grid3DComponent, VisualMapContinuousComponent]);
