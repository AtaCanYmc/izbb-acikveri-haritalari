/**
 * Business / Domain Layer barrel:
 * Pure logic for multi-criteria filtering, URL state, geospatial calculations,
 * district comparison (with population per-capita metrics), multi-stop route planning,
 * viewport clustering, and mobile render presets.
 */
export * from '../utils/filterUtils.ts';
export * from '../utils/geospatial.ts';
export * from '../utils/viewportBounds.ts';
export * from '../utils/mapPerformance.ts';
export * from './districtComparison.ts';
export * from './routePlanner.ts';
export * from '../engines/mapEngine.ts';
export * from '../engines/leafletMapEngine.ts';
export * from '../engines/mapLibreMapEngine.ts';
