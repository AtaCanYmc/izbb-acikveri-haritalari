import {beforeEach, describe, expect, it} from 'vitest';
import {
    clearDatasetHealthStore,
    computePlatformHealthSummary,
    computeValidRatio,
    evaluateDatasetStatus,
    formatStalenessAge,
    readDatasetHealthRecord,
    recordDatasetHealth,
} from './dataHealth.ts';
import {adaptEczanePayload, consumeLastAdaptationStats} from './mapDataAdapter.ts';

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

describe('dataHealth', () => {
    beforeEach(() => {
        Object.defineProperty(globalThis, 'localStorage', {
            value: new MemoryStorage(),
            configurable: true,
        });
        clearDatasetHealthStore();
    });

    it('computes valid ratios safely across edge cases', () => {
        expect(computeValidRatio(100, 96)).toBe(96);
        expect(computeValidRatio(0, 0)).toBe(100);
        expect(computeValidRatio(-5, 10)).toBe(100);
        expect(computeValidRatio(10, 15)).toBe(100);
        expect(computeValidRatio(10, -2)).toBe(0);
    });

    it('evaluates healthy, degraded, stale, and error statuses accurately', () => {
        const now = 1_700_000_000_000;
        const ttlMs = 6 * 3_600_000;

        expect(evaluateDatasetStatus({source: 'live', validRatio: 98, lastSyncAt: now - 1000}, ttlMs, now)).toBe('healthy');
        expect(evaluateDatasetStatus({source: 'live', validRatio: 88, lastSyncAt: now - 1000}, ttlMs, now)).toBe('degraded');
        expect(evaluateDatasetStatus({source: 'live', validRatio: 100, lastSyncAt: now - ttlMs - 1000}, ttlMs, now)).toBe('stale');
        expect(evaluateDatasetStatus({source: 'stale-cache', validRatio: 100, lastSyncAt: now}, ttlMs, now)).toBe('stale');
        expect(evaluateDatasetStatus({source: 'error', validRatio: 0, lastSyncAt: null}, ttlMs, now)).toBe('error');
    });

    it('formats staleness ages across seconds, minutes, hours, days, and invalid timestamps', () => {
        const now = 1_700_000_000_000;
        expect(formatStalenessAge(null, now)).toBe('Henüz senkronize edilmedi');
        expect(formatStalenessAge(0, now)).toBe('Henüz senkronize edilmedi');
        expect(formatStalenessAge(now - 20_000, now)).toBe('Az önce');
        expect(formatStalenessAge(now + 10_000, now)).toBe('Az önce');
        expect(formatStalenessAge(now - 15 * 60_000, now)).toBe('15 dk önce');
        expect(formatStalenessAge(now - 4 * 3_600_000, now)).toBe('4 sa önce');
        expect(formatStalenessAge(now - 3 * 86_400_000, now)).toBe('3 gün önce');
    });

    it('aggregates platform health summary across monitored datasets and handles corrupted storage', () => {
        const now = 1_700_000_000_000;
        recordDatasetHealth(
            'hastaneler',
            {rawCount: 50, validCount: 50, invalidSchemaCount: 0, invalidCoordCount: 0, duplicateCount: 0},
            {source: 'live', lastSyncAt: now - 5_000, now},
        );
        recordDatasetHealth(
            'otoparklar',
            {rawCount: 20, validCount: 16, invalidSchemaCount: 1, invalidCoordCount: 2, duplicateCount: 1},
            {source: 'live', lastSyncAt: now - 1_000, now},
        );
        recordDatasetHealth(
            'plajlar',
            {rawCount: 0, validCount: 0, invalidSchemaCount: 0, invalidCoordCount: 0, duplicateCount: 0},
            {source: 'error', lastSyncAt: null, errorMessage: 'Timeout', now},
        );

        expect(readDatasetHealthRecord('otoparklar')?.status).toBe('degraded');
        const summary = computePlatformHealthSummary(42, 6 * 3_600_000, now);
        expect(summary.totalDatasets).toBe(42);
        expect(summary.monitoredDatasets).toBe(3);
        expect(summary.healthyCount).toBe(1);
        expect(summary.degradedCount).toBe(1);
        expect(summary.errorCount).toBe(1);
        expect(summary.totalDroppedCoords).toBe(2);
        expect(summary.totalDroppedSchema).toBe(1);
        expect(summary.totalDuplicates).toBe(1);
        expect(summary.overallValidRatio).toBe(94.3);
        expect(summary.lastSyncAt).toBe(now - 1_000);

        // Corrupted localStorage falls back cleanly
        globalThis.localStorage.setItem('izbb-data-health', '{corrupted');
        expect(computePlatformHealthSummary(42).monitoredDatasets).toBe(3);
    });

    it('captures exact adaptation stats from mapDataAdapter end-to-end', () => {
        const points = adaptEczanePayload([
            {Adi: 'Eczane A', LokasyonX: '38.42', LokasyonY: '27.14'},
            {Adi: 'Eczane A', LokasyonX: '38.42', LokasyonY: '27.14'}, // duplicate
            {Adi: 'Sıfır', LokasyonX: '0', LokasyonY: '0'}, // invalid coord
            null, // invalid schema
        ]);
        expect(points).toHaveLength(1);
        const stats = consumeLastAdaptationStats();
        expect(stats).toEqual({
            rawCount: 4,
            validCount: 1,
            invalidSchemaCount: 1,
            invalidCoordCount: 1,
            duplicateCount: 1,
        });
        expect(consumeLastAdaptationStats()).toBeNull();
    });
});
