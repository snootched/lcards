/**
 * echarts-gl's surface (chart_type: surface), loaded on demand (../loader.js).
 * echarts-gl is MIT, its claygl engine BSD-2-Clause (THIRD_PARTY_NOTICES.txt).
 * @module charts/echarts/modules/surface
 */
import { use } from 'echarts/core';
import { SurfaceChart } from 'echarts-gl/charts';
import { Grid3DComponent } from 'echarts-gl/components';
import { VisualMapContinuousComponent } from 'echarts/components';

use([SurfaceChart, Grid3DComponent, VisualMapContinuousComponent]);
