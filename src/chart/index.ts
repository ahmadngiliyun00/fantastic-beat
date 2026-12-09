import type { ChartService } from '../core/services';
import { generateChart } from './generate';
import { analysisFromGrid } from './grid';
import { exportPack, importPack } from './pack';
import { estimateTempoFromTaps } from './tapTempo';
import { validateChart } from './validate';

/** Layanan chart: generator deterministik, validasi, tempo dari ketukan, grid, dan paket. */
export function createChartService(): ChartService {
  return {
    generate: generateChart,
    validate: validateChart,
    estimateTempoFromTaps: (tapTimesSec) => estimateTempoFromTaps(tapTimesSec),
    analysisFromGrid,
    exportPack,
    importPack,
  };
}
