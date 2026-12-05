/**
 * echarts-gl's 3D bars (chart_type: bar3D), loaded on demand (../loader.js).
 * echarts-gl is MIT, its claygl engine BSD-2-Clause (THIRD_PARTY_NOTICES.txt).
 * @module charts/echarts/modules/bar3D
 */
import { use } from 'echarts/core';
import { Bar3DChart } from 'echarts-gl/charts';
import { Grid3DComponent } from 'echarts-gl/components';
import { VisualMapContinuousComponent } from 'echarts/components';

use([Bar3DChart, Grid3DComponent, VisualMapContinuousComponent]);
