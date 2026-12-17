import {getConfiguredCacheTtlMs} from '../utils/offlineCache.ts';

const HEALTH_STORAGE_KEY = 'izbb-data-health';

export type DatasetHealthStatus = 'healthy' | 'degraded' | 'stale' | 'error';

export interface DataAdaptationStats {
    rawCount: number;
    validCount: number;
    invalidSchemaCount: number;
    invalidCoordCount: number;
    duplicateCount: number;
}

export interface DatasetHealthRecord extends DataAdaptationStats {
    mapId: string;
    validRatio: number; // 0..100
    status: DatasetHealthStatus;
    source: 'live' | 'cache' | 'stale-cache' | 'error';
    lastSyncAt: number | null;
    errorMessage?: string;
}

export interface PlatformHealthSummary {
    totalDatasets: number;
    monitoredDatasets: number;
    healthyCount: number;
    degradedCount: number;
    staleCount: number;
    errorCount: number;
    overallValidRatio: number | null;
    totalRawRecords: number;
    totalValidRecords: number;
    totalDroppedCoords: number;
    totalDroppedSchema: number;
    totalDuplicates: number;
    lastSyncAt: number | null;
    records: DatasetHealthRecord[];
}

const memoryHealthStore = new Map<string, DatasetHealthRecord>();

const getStorage = (): Storage | null => {
    if (typeof globalThis === 'undefined' || !('localStorage' in globalThis)) {
        return null;
    }
    try {
        return globalThis.localStorage;
    } catch {
        return null;
    }
};

export const computeValidRatio = (rawCount: number, validCount: number): number => {
    if (!Number.isFinite(rawCount) || rawCount <= 0) {
        return 100;
    }
    const clampedValid = Math.max(0, Math.min(rawCount, Number.isFinite(validCount) ? validCount : 0));
    return Math.round((clampedValid / rawCount) * 1000) / 10;
};

export const evaluateDatasetStatus = (
    record: Pick<DatasetHealthRecord, 'source' | 'validRatio' | 'lastSyncAt'>,
    ttlMs = getConfiguredCacheTtlMs(),
    now = Date.now(),
): DatasetHealthStatus => {
    if (record.source === 'error') {
        return 'error';
    }
    if (record.source === 'stale-cache') {
        return 'stale';
    }
    if (record.lastSyncAt !== null && now - record.lastSyncAt > ttlMs) {
        return 'stale';
    }
    if (record.validRatio < 95) {
        return 'degraded';
    }
    return 'healthy';
};

export const formatStalenessAge = (timestamp: number | null | undefined, now = Date.now()): string => {
    if (!timestamp || !Number.isFinite(timestamp) || timestamp <= 0) {
        return 'Henüz senkronize edilmedi';
    }

    const diffMs = Math.max(0, now - timestamp);
    const diffMinutes = Math.floor(diffMs / 60_000);
    if (diffMinutes < 1) {
        return 'Az önce';
    }
    if (diffMinutes < 60) {
        return `${diffMinutes} dk önce`;
    }
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) {
        return `${diffHours} sa önce`;
    }
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} gün önce`;
};

const readStoredHealthMap = (): Record<string, DatasetHealthRecord> => {
    const storage = getStorage();
    if (!storage) {
        return Object.fromEntries(memoryHealthStore.entries());
    }
    try {
        const raw = storage.getItem(HEALTH_STORAGE_KEY);
        if (!raw) return Object.fromEntries(memoryHealthStore.entries());
        const parsed = JSON.parse(raw) as unknown;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            return parsed as Record<string, DatasetHealthRecord>;
        }
    } catch {
        // ignore corrupted storage
    }
    return Object.fromEntries(memoryHealthStore.entries());
};

const writeStoredHealthMap = (map: Record<string, DatasetHealthRecord>): void => {
    const storage = getStorage();
    if (!storage) return;
    try {
        storage.setItem(HEALTH_STORAGE_KEY, JSON.stringify(map));
    } catch {
        // quota exceeded
    }
};

export const recordDatasetHealth = (
    mapId: string,
    stats: DataAdaptationStats,
    options: {
        source: 'live' | 'cache' | 'stale-cache' | 'error';
        lastSyncAt?: number | null;
        errorMessage?: string;
        ttlMs?: number;
        now?: number;
    },
): DatasetHealthRecord => {
    const now = options.now ?? Date.now();
    const lastSyncAt = options.lastSyncAt !== undefined ? options.lastSyncAt : options.source === 'error' ? null : now;
    const validRatio = computeValidRatio(stats.rawCount, stats.validCount);
    const status = evaluateDatasetStatus({source: options.source, validRatio, lastSyncAt}, options.ttlMs, now);

    const record: DatasetHealthRecord = {
        mapId,
        rawCount: Math.max(0, stats.rawCount),
        validCount: Math.max(0, stats.validCount),
        invalidSchemaCount: Math.max(0, stats.invalidSchemaCount),
        invalidCoordCount: Math.max(0, stats.invalidCoordCount),
        duplicateCount: Math.max(0, stats.duplicateCount),
        validRatio,
        status,
        source: options.source,
        lastSyncAt,
        errorMessage: options.errorMessage,
    };

    memoryHealthStore.set(mapId, record);
    const persisted = readStoredHealthMap();
    persisted[mapId] = record;
    writeStoredHealthMap(persisted);
    return record;
};

export const readDatasetHealthRecord = (mapId: string): DatasetHealthRecord | null => {
    const persisted = readStoredHealthMap();
    return Object.hasOwn(persisted, mapId) ? persisted[mapId] : null;
};

export const clearDatasetHealthStore = (): void => {
    memoryHealthStore.clear();
    const storage = getStorage();
    if (storage) {
        try {
            storage.removeItem(HEALTH_STORAGE_KEY);
        } catch {
            // ignore
        }
    }
};

export const computePlatformHealthSummary = (
    totalDatasets: number,
    ttlMs = getConfiguredCacheTtlMs(),
    now = Date.now(),
): PlatformHealthSummary => {
    const stored = readStoredHealthMap();
    const records: DatasetHealthRecord[] = Object.values(stored).map((rec) => ({
        ...rec,
        status: evaluateDatasetStatus(rec, ttlMs, now),
    }));

    records.sort((a, b) => (b.lastSyncAt ?? 0) - (a.lastSyncAt ?? 0));

    let healthyCount = 0;
    let degradedCount = 0;
    let staleCount = 0;
    let errorCount = 0;
    let totalRawRecords = 0;
    let totalValidRecords = 0;
    let totalDroppedCoords = 0;
    let totalDroppedSchema = 0;
    let totalDuplicates = 0;
    let lastSyncAt: number | null = null;

    for (const rec of records) {
        if (rec.status === 'healthy') healthyCount += 1;
        else if (rec.status === 'degraded') degradedCount += 1;
        else if (rec.status === 'stale') staleCount += 1;
        else if (rec.status === 'error') errorCount += 1;

        totalRawRecords += rec.rawCount;
        totalValidRecords += rec.validCount;
        totalDroppedCoords += rec.invalidCoordCount;
        totalDroppedSchema += rec.invalidSchemaCount;
        totalDuplicates += rec.duplicateCount;

        if (rec.lastSyncAt !== null && (lastSyncAt === null || rec.lastSyncAt > lastSyncAt)) {
            lastSyncAt = rec.lastSyncAt;
        }
    }

    const overallValidRatio =
        totalRawRecords > 0 ? computeValidRatio(totalRawRecords, totalValidRecords) : null;

    return {
        totalDatasets,
        monitoredDatasets: records.length,
        healthyCount,
        degradedCount,
        staleCount,
        errorCount,
        overallValidRatio,
        totalRawRecords,
        totalValidRecords,
        totalDroppedCoords,
        totalDroppedSchema,
        totalDuplicates,
        lastSyncAt,
        records,
    };
};
