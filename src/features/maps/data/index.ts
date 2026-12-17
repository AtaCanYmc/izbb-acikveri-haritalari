/**
 * Data Layer barrel:
 * Encapsulates Izmir Open Data SDK access, Zod runtime validation, GeoJSON adapters,
 * dataset loaders, CKAN discovery, real-time transit feeds, and offline cache/packs.
 */
export * from '../services/izmirOpenDataClient.ts';
export * from '../services/mapDataSchemas.ts';
export * from '../services/mapDataAdapter.ts';
export * from '../services/mapDataLoaders.ts';
export * from '../services/ckanDiscovery.ts';
export * from '../services/realtimeTransit.ts';
export * from '../services/dataHealth.ts';
export * from '../utils/offlineCache.ts';
