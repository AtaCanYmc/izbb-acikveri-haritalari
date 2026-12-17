import type {MapPoint} from '../types/mapData.ts';

const CACHE_PREFIX = 'izbb-map-cache:';
const FREQ_KEY = 'izbb-map-freq';
const RECENT_KEY = 'izbb-map-recent';
const MAX_RECENT_MAPS = 8;
const TTL_PREF_KEY = 'izbb-cache-ttl-ms';
const EMERGENCY_PACK_KEY = 'izbb-emergency-offline-pack';
const MAX_CACHED_DATASETS = 8;
export const DEFAULT_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
export const CACHE_TTL_PRESETS_HOURS = [1, 6, 24] as const;

interface CachedDataset {
    updatedAt: number;
    points: MapPoint[];
}

export interface CachedMapEntry {
    points: MapPoint[];
    updatedAt: number;
    isFresh: boolean;
    ttlMs: number;
}

export interface CachedMapSummary {
    mapId: string;
    count: number;
    updatedAt: number;
    isFresh: boolean;
}

export interface EmergencyOfflinePack {
    updatedAt: number;
    assemblyPoints: MapPoint[];
    fireStations: MapPoint[];
}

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

export const getConfiguredCacheTtlMs = (): number => {
    const storage = getStorage();
    if (!storage) return DEFAULT_CACHE_TTL_MS;
    try {
        const raw = storage.getItem(TTL_PREF_KEY);
        if (!raw) return DEFAULT_CACHE_TTL_MS;
        const parsed = Number(raw);
        if (Number.isFinite(parsed) && parsed >= 60_000 && parsed <= 7 * 24 * 60 * 60 * 1000) {
            return parsed;
        }
    } catch {
        // ignore
    }
    return DEFAULT_CACHE_TTL_MS;
};

export const setConfiguredCacheTtlMs = (ttlMs: number): number => {
    const clamped =
        Number.isFinite(ttlMs) && ttlMs >= 60_000 && ttlMs <= 7 * 24 * 60 * 60 * 1000
            ? ttlMs
            : DEFAULT_CACHE_TTL_MS;
    const storage = getStorage();
    if (storage) {
        try {
            storage.setItem(TTL_PREF_KEY, String(clamped));
        } catch {
            // quota exceeded
        }
    }
    return clamped;
};

const readFrequencyMap = (storage: Storage): Record<string, number> => {
    try {
        const raw = storage.getItem(FREQ_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw) as unknown;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            return parsed as Record<string, number>;
        }
    } catch {
        // ignore corrupted frequency map
    }
    return {};
};

export const recordMapView = (mapId: string): void => {
    const storage = getStorage();
    if (!storage) return;
    const freq = readFrequencyMap(storage);
    freq[mapId] = (Object.hasOwn(freq, mapId) ? freq[mapId] : 0) + 1;
    try {
        storage.setItem(FREQ_KEY, JSON.stringify(freq));
    } catch {
        // quota exceeded
    }
};

const readRecentList = (storage: Storage): string[] => {
    try {
        const raw = storage.getItem(RECENT_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
            return parsed.filter((id): id is string => typeof id === 'string');
        }
    } catch {
        // ignore corrupted recent list
    }
    return [];
};

/** Moves a map to the front of the "recently viewed" list (most recent first). */
export const recordRecentMap = (mapId: string): void => {
    const storage = getStorage();
    if (!storage) return;
    const next = [mapId, ...readRecentList(storage).filter((id) => id !== mapId)].slice(0, MAX_RECENT_MAPS);
    try {
        storage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
        // quota exceeded
    }
};

/** Recently viewed map ids, most recent first. */
export const getRecentMapIds = (limit = MAX_RECENT_MAPS): string[] => {
    const storage = getStorage();
    if (!storage) return [];
    return readRecentList(storage).slice(0, limit);
};

export const getFrequentMapIds = (limit = 5): string[] => {
    const storage = getStorage();
    if (!storage) return [];
    const freq = readFrequencyMap(storage);
    return Object.entries(freq)
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit)
        .map(([id]) => id);
};

export const readCachedMapEntry = (
    mapId: string,
    {allowStale = false, ttlMs}: { allowStale?: boolean; ttlMs?: number } = {},
): CachedMapEntry | null => {
    const storage = getStorage();
    if (!storage) return null;
    const effectiveTtl = ttlMs ?? getConfiguredCacheTtlMs();

    try {
        const raw = storage.getItem(`${CACHE_PREFIX}${mapId}`);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as CachedDataset;
        if (!Array.isArray(parsed?.points) || typeof parsed?.updatedAt !== 'number') {
            return null;
        }
        const isFresh = Date.now() - parsed.updatedAt <= effectiveTtl;
        if (!isFresh && !allowStale) {
            return null;
        }
        return {
            points: parsed.points,
            updatedAt: parsed.updatedAt,
            isFresh,
            ttlMs: effectiveTtl,
        };
    } catch {
        return null;
    }
};

export const readCachedMapPoints = (
    mapId: string,
    options: { allowStale?: boolean; ttlMs?: number } = {},
): MapPoint[] | null => {
    const entry = readCachedMapEntry(mapId, options);
    return entry ? entry.points : null;
};

export const writeCachedMapPoints = (mapId: string, points: MapPoint[]): number => {
    const updatedAt = Date.now();
    const storage = getStorage();
    if (!storage) return updatedAt;

    const payload: CachedDataset = {
        updatedAt,
        points,
    };

    try {
        // Evict least-frequently viewed cached maps if over cap (never touches emergency pack)
        const cachedKeys: string[] = [];
        for (let i = 0; i < storage.length; i++) {
            const key = storage.key(i);
            if (key && key.startsWith(CACHE_PREFIX)) {
                cachedKeys.push(key);
            }
        }

        if (cachedKeys.length >= MAX_CACHED_DATASETS && !cachedKeys.includes(`${CACHE_PREFIX}${mapId}`)) {
            const freq = readFrequencyMap(storage);
            cachedKeys.sort((a, b) => {
                const idA = a.slice(CACHE_PREFIX.length);
                const idB = b.slice(CACHE_PREFIX.length);
                const countA = Object.hasOwn(freq, idA) ? freq[idA] : 0;
                const countB = Object.hasOwn(freq, idB) ? freq[idB] : 0;
                return countA - countB;
            });
            const toRemove = cachedKeys.slice(0, cachedKeys.length - MAX_CACHED_DATASETS + 1);
            toRemove.forEach((key) => storage.removeItem(key));
        }

        storage.setItem(`${CACHE_PREFIX}${mapId}`, JSON.stringify(payload));
    } catch {
        // Storage quota exceeded — fail silently without blocking map render
    }

    return updatedAt;
};

export const listCachedMapSummaries = (): CachedMapSummary[] => {
    const storage = getStorage();
    if (!storage) return [];
    const effectiveTtl = getConfiguredCacheTtlMs();
    const summaries: CachedMapSummary[] = [];

    for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (!key || !key.startsWith(CACHE_PREFIX)) continue;
        const mapId = key.slice(CACHE_PREFIX.length);
        try {
            const parsed = JSON.parse(storage.getItem(key) ?? '') as CachedDataset;
            if (Array.isArray(parsed?.points) && typeof parsed?.updatedAt === 'number') {
                summaries.push({
                    mapId,
                    count: parsed.points.length,
                    updatedAt: parsed.updatedAt,
                    isFresh: Date.now() - parsed.updatedAt <= effectiveTtl,
                });
            }
        } catch {
            // ignore corrupted entries
        }
    }

    return summaries.sort((a, b) => b.updatedAt - a.updatedAt);
};

/**
 * Persists earthquake gathering zones and fire stations as a dedicated offline
 * emergency data pack, exempt from regular LRU cache eviction.
 */
export const saveEmergencyOfflinePack = (
    assemblyPoints: MapPoint[],
    fireStations: MapPoint[],
): EmergencyOfflinePack => {
    const pack: EmergencyOfflinePack = {
        updatedAt: Date.now(),
        assemblyPoints,
        fireStations,
    };
    const storage = getStorage();
    if (storage) {
        try {
            storage.setItem(EMERGENCY_PACK_KEY, JSON.stringify(pack));
        } catch {
            // quota exceeded
        }
    }
    return pack;
};

export const readEmergencyOfflinePack = (): EmergencyOfflinePack | null => {
    const storage = getStorage();
    if (!storage) return null;
    try {
        const raw = storage.getItem(EMERGENCY_PACK_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as EmergencyOfflinePack;
        if (
            typeof parsed?.updatedAt !== 'number' ||
            !Array.isArray(parsed?.assemblyPoints) ||
            !Array.isArray(parsed?.fireStations)
        ) {
            return null;
        }
        return parsed;
    } catch {
        return null;
    }
};

export const clearEmergencyOfflinePack = (): void => {
    const storage = getStorage();
    if (!storage) return;
    try {
        storage.removeItem(EMERGENCY_PACK_KEY);
    } catch {
        // ignore
    }
};
