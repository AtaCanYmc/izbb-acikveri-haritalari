import type {MapPoint} from '../types/mapData.ts';
import {normalizeTurkish} from '../utils/searchUtils.ts';

/**
 * Official TÜİK Adrese Dayalı Nüfus Kayıt Sistemi (ADNKS) Izmir district population
 * reference figures (30 districts) for per-capita open data density comparisons.
 */
export const IZMIR_DISTRICT_POPULATIONS: Record<string, number> = {
    'Aliağa': 106_168,
    'Balçova': 77_831,
    'Bayındır': 40_618,
    'Bayraklı': 300_949,
    'Bergama': 107_133,
    'Beydağ': 12_094,
    'Bornova': 447_553,
    'Buca': 523_487,
    'Çeşme': 50_028,
    'Çiğli': 215_172,
    'Dikili': 48_379,
    'Foça': 36_000,
    'Gaziemir': 137_768,
    'Güzelbahçe': 38_044,
    'Karabağlar': 476_500,
    'Karaburun': 13_379,
    'Karşıyaka': 341_857,
    'Kemalpaşa': 117_956,
    'Kınık': 29_205,
    'Kiraz': 43_572,
    'Konak': 327_300,
    'Menderes': 109_356,
    'Menemen': 207_748,
    'Narlıdere': 62_148,
    'Ödemiş': 132_650,
    'Seferihisar': 58_570,
    'Selçuk': 38_467,
    'Tire': 87_935,
    'Torbalı': 214_059,
    'Urla': 77_599,
};

const NORMALIZED_POPULATION_LOOKUP = new Map<string, { canonical: string; population: number }>(
    Object.entries(IZMIR_DISTRICT_POPULATIONS).map(([canonical, population]) => [
        normalizeTurkish(canonical),
        {canonical, population},
    ]),
);

export interface DistrictComparisonRow {
    district: string;
    facilityCount: number;
    sharePercent: number;
    population: number | null;
    per100kResidents: number | null;
    uniqueNeighborhoods: number;
}

export const lookupDistrictPopulation = (
    districtName: string | undefined,
): { canonical: string; population: number } | null => {
    if (!districtName) {
        return null;
    }
    const normalized = normalizeTurkish(districtName);
    if (!normalized) {
        return null;
    }
    return NORMALIZED_POPULATION_LOOKUP.get(normalized) ?? null;
};

/**
 * Compares districts in a dataset by facility count, neighborhood coverage,
 * percentage share, and facilities per 100,000 residents.
 */
export const buildDistrictComparison = (
    points: MapPoint[],
    sortBy: 'count' | 'perCapita' = 'count',
): DistrictComparisonRow[] => {
    if (points.length === 0) {
        return [];
    }

    const buckets = new Map<
        string,
        {
            district: string;
            count: number;
            population: number | null;
            neighborhoods: Set<string>;
        }
    >();

    for (const point of points) {
        const rawDistrict = point.district?.trim();
        const match = lookupDistrictPopulation(rawDistrict);
        const canonicalName = match?.canonical ?? (rawDistrict || 'Belirtilmemiş');
        const key = normalizeTurkish(canonicalName) || 'belirtilmemis';

        let bucket = buckets.get(key);
        if (!bucket) {
            bucket = {
                district: canonicalName,
                count: 0,
                population: match?.population ?? null,
                neighborhoods: new Set<string>(),
            };
            buckets.set(key, bucket);
        }

        bucket.count += 1;
        if (point.neighborhood?.trim()) {
            bucket.neighborhoods.add(normalizeTurkish(point.neighborhood));
        }
    }

    const total = points.length;
    const rows: DistrictComparisonRow[] = Array.from(buckets.values()).map((bucket) => ({
        district: bucket.district,
        facilityCount: bucket.count,
        sharePercent: Math.round((bucket.count / total) * 1000) / 10,
        population: bucket.population,
        per100kResidents:
            bucket.population && bucket.population > 0
                ? Math.round((bucket.count / bucket.population) * 100_000 * 10) / 10
                : null,
        uniqueNeighborhoods: bucket.neighborhoods.size,
    }));

    rows.sort((a, b) => {
        if (sortBy === 'perCapita') {
            const aVal = a.per100kResidents ?? -1;
            const bVal = b.per100kResidents ?? -1;
            if (bVal !== aVal) return bVal - aVal;
        }
        if (b.facilityCount !== a.facilityCount) {
            return b.facilityCount - a.facilityCount;
        }
        return a.district.localeCompare(b.district, 'tr-TR');
    });

    return rows;
};
