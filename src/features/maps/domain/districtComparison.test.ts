import {describe, expect, it} from 'vitest';
import type {MapPoint} from '../types/mapData.ts';
import {
    buildDistrictComparison,
    IZMIR_DISTRICT_POPULATIONS,
    lookupDistrictPopulation,
} from './districtComparison.ts';

const makePoint = (id: string, district?: string, neighborhood?: string): MapPoint => ({
    id,
    type: 'test',
    title: `Point ${id}`,
    latitude: 38.42,
    longitude: 27.14,
    district,
    neighborhood,
    detailLines: [],
    actions: [],
});

describe('districtComparison', () => {
    it('contains all 30 official Izmir districts and matches Turkish case/diacritic variants', () => {
        expect(Object.keys(IZMIR_DISTRICT_POPULATIONS)).toHaveLength(30);
        expect(lookupDistrictPopulation('KARŞIYAKA')?.canonical).toBe('Karşıyaka');
        expect(lookupDistrictPopulation('karsiyaka')?.canonical).toBe('Karşıyaka');
        expect(lookupDistrictPopulation('ÇEŞME')?.population).toBe(IZMIR_DISTRICT_POPULATIONS['Çeşme']);
        expect(lookupDistrictPopulation('Bilinmeyen İlçe')).toBeNull();
        expect(lookupDistrictPopulation(undefined)).toBeNull();
    });

    it('computes facility count, share %, unique neighborhoods, and per-100k ratio', () => {
        const points = [
            makePoint('1', 'Konak', 'Alsancak'),
            makePoint('2', 'konak', 'Alsancak'),
            makePoint('3', 'Konak', 'Göztepe'),
            makePoint('4', 'Çeşme', 'Ilıca'),
            makePoint('5', undefined, undefined),
        ];

        const byCount = buildDistrictComparison(points, 'count');
        expect(byCount[0]?.district).toBe('Konak');
        expect(byCount[0]?.facilityCount).toBe(3);
        expect(byCount[0]?.sharePercent).toBe(60);
        expect(byCount[0]?.uniqueNeighborhoods).toBe(2);
        expect(byCount[0]?.per100kResidents).toBeGreaterThan(0);

        // Çeşme has much smaller population than Konak, so 1 facility per ~50k = ~2.0 per 100k > Konak's ~0.9
        const byPerCapita = buildDistrictComparison(points, 'perCapita');
        expect(byPerCapita[0]?.district).toBe('Çeşme');
        expect(byPerCapita.find((r) => r.district === 'Belirtilmemiş')?.per100kResidents).toBeNull();
    });

    it('returns empty array for empty dataset', () => {
        expect(buildDistrictComparison([])).toEqual([]);
    });
});
