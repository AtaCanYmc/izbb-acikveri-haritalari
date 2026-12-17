import {beforeEach, describe, expect, it} from 'vitest';
import type {MapPoint} from '../types/mapData.ts';
import {
    clearEmergencyOfflinePack,
    DEFAULT_CACHE_TTL_MS,
    getConfiguredCacheTtlMs,
    getFrequentMapIds,
    listCachedMapSummaries,
    readCachedMapEntry,
    readCachedMapPoints,
    readEmergencyOfflinePack,
    recordMapView,
    recordRecentMap,
    getRecentMapIds,
    saveEmergencyOfflinePack,
    setConfiguredCacheTtlMs,
    writeCachedMapPoints,
} from './offlineCache.ts';

class MemoryStorage implements Storage {
    private store = new Map<string, string>();
    get length() {
        return this.store.size;
    }
    clear() {
        this.store.clear();
    }
    getItem(key: string) {
        return this.store.get(key) ?? null;
    }
    key(index: number) {
        return Array.from(this.store.keys())[index] ?? null;
    }
    removeItem(key: string) {
        this.store.delete(key);
    }
    setItem(key: string, value: string) {
        this.store.set(key, value);
    }
}

const samplePoints: MapPoint[] = [
    {
        id: 'p1',
        type: 'eczane',
        title: 'Test Eczanesi',
        latitude: 38.4237,
        longitude: 27.1428,
        detailLines: [],
        actions: [],
    },
];

describe('offlineCache', () => {
    beforeEach(() => {
        Object.defineProperty(globalThis, 'localStorage', {
            value: new MemoryStorage(),
            configurable: true,
        });
    });

    it('writes and reads fresh cached map points and supports stale offline fallback', () => {
        const updatedAt = writeCachedMapPoints('nobetci-eczaneler', samplePoints);
        expect(updatedAt).toBeGreaterThan(0);
        expect(readCachedMapPoints('nobetci-eczaneler')).toEqual(samplePoints);
        expect(readCachedMapPoints('nobetci-eczaneler', {ttlMs: -1})).toBeNull();
        expect(readCachedMapPoints('nobetci-eczaneler', {ttlMs: -1, allowStale: true})).toEqual(samplePoints);
    });

    it('returns full cache metadata (updatedAt, isFresh, ttlMs) via readCachedMapEntry', () => {
        writeCachedMapPoints('otoparklar', samplePoints);
        const freshEntry = readCachedMapEntry('otoparklar');
        expect(freshEntry).not.toBeNull();
        expect(freshEntry?.isFresh).toBe(true);
        expect(freshEntry?.points).toEqual(samplePoints);

        const staleEntry = readCachedMapEntry('otoparklar', {ttlMs: -1, allowStale: true});
        expect(staleEntry?.isFresh).toBe(false);
        expect(staleEntry?.points).toEqual(samplePoints);
    });

    it('handles corrupted JSON in storage gracefully', () => {
        globalThis.localStorage.setItem('izbb-map-cache:broken', '{not-valid-json');
        expect(readCachedMapEntry('broken', {allowStale: true})).toBeNull();
    });

    it('tracks frequently viewed categories in descending order and evicts least frequent over cap', () => {
        recordMapView('otoparklar');
        recordMapView('nobetci-eczaneler');
        recordMapView('nobetci-eczaneler');
        recordMapView('wizmirnet');
        recordMapView('nobetci-eczaneler');
        recordMapView('otoparklar');

        expect(getFrequentMapIds(2)).toEqual(['nobetci-eczaneler', 'otoparklar']);

        // Write 9 datasets (> MAX_CACHED_DATASETS = 8); least-viewed should be evicted
        for (let i = 0; i < 9; i++) {
            writeCachedMapPoints(`map-${i}`, samplePoints);
        }
        expect(readCachedMapPoints('map-8')).toEqual(samplePoints);
        expect(listCachedMapSummaries().length).toBeLessThanOrEqual(8);
    });

    it('persists configurable cache TTL and clamps invalid values', () => {
        expect(getConfiguredCacheTtlMs()).toBe(DEFAULT_CACHE_TTL_MS);
        expect(setConfiguredCacheTtlMs(3_600_000)).toBe(3_600_000);
        expect(getConfiguredCacheTtlMs()).toBe(3_600_000);
        // Invalid values fall back to default TTL
        expect(setConfiguredCacheTtlMs(-100)).toBe(DEFAULT_CACHE_TTL_MS);
    });

    it('saves, reads, clears Emergency Offline Pack and protects it from LRU eviction', () => {
        saveEmergencyOfflinePack(samplePoints, samplePoints);
        for (let i = 0; i < 12; i++) {
            writeCachedMapPoints(`evict-${i}`, samplePoints);
        }
        const pack = readEmergencyOfflinePack();
        expect(pack).not.toBeNull();
        expect(pack?.assemblyPoints).toEqual(samplePoints);
        expect(pack?.fireStations).toEqual(samplePoints);

        clearEmergencyOfflinePack();
        expect(readEmergencyOfflinePack()).toBeNull();
    });
    it('keeps recently viewed maps in most-recent-first order without duplicates', () => {
        recordRecentMap('otoparklar');
        recordRecentMap('wizmirnet');
        recordRecentMap('otoparklar');
        expect(getRecentMapIds()).toEqual(['otoparklar', 'wizmirnet']);
        for (let i = 0; i < 12; i++) {
            recordRecentMap(`map-${i}`);
        }
        expect(getRecentMapIds()).toHaveLength(8);
        expect(getRecentMapIds(2)).toEqual(['map-11', 'map-10']);
    });

    it('ignores a corrupted recent list', () => {
        globalThis.localStorage.setItem('izbb-map-recent', '{bad');
        expect(getRecentMapIds()).toEqual([]);
    });
});
