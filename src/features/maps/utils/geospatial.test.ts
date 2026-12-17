import {describe, expect, it} from 'vitest';
import type {MapPoint} from '../types/mapData.ts';
import {
    computeDistrictDensity,
    computeHeatmapCells,
    findNearbyPoints,
    formatDistance,
    haversineDistanceKm,
    measurePointToPoint,
} from './geospatial.ts';

const makePoint = (
    id: string,
    title: string,
    latitude: number,
    longitude: number,
    district?: string,
): MapPoint => ({
    id,
    type: 'test',
    title,
    latitude,
    longitude,
    district,
    detailLines: [],
    actions: [],
});

const KONAK = makePoint('p1', 'Konak Meydanı', 38.4189, 27.1287, 'Konak');
const ALSANCAK = makePoint('p2', 'Alsancak Garı', 38.4392, 27.1476, 'Konak');
const BORNOVA = makePoint('p3', 'Bornova Meydanı', 38.4697, 27.2139, 'Bornova');
const CESME = makePoint('p4', 'Çeşme Marina', 38.3236, 26.3033, 'Çeşme');

describe('geospatial', () => {
    describe('haversineDistanceKm & formatDistance', () => {
        it('returns 0 for identical coordinates and accurate km for Izmir landmarks', () => {
            expect(haversineDistanceKm(KONAK, KONAK)).toBe(0);
            const konakToAlsancak = haversineDistanceKm(KONAK, ALSANCAK);
            expect(konakToAlsancak).not.toBeNull();
            expect(konakToAlsancak!).toBeGreaterThan(2.5);
            expect(konakToAlsancak!).toBeLessThan(3.2);
        });

        it('returns null for null, undefined, NaN, or (0, 0) Null Island coordinates', () => {
            expect(haversineDistanceKm(null, KONAK)).toBeNull();
            expect(haversineDistanceKm(KONAK, undefined)).toBeNull();
            expect(haversineDistanceKm({latitude: 0, longitude: 0}, KONAK)).toBeNull();
            expect(haversineDistanceKm({latitude: Number.NaN, longitude: 27.1}, KONAK)).toBeNull();
        });

        it('formats sub-km as meters, 1-10 km with 1 decimal, and >=10 km rounded', () => {
            expect(formatDistance(0.45)).toBe('450 m');
            expect(formatDistance(2.34)).toBe('2.3 km');
            expect(formatDistance(14.8)).toBe('15 km');
            expect(formatDistance(-1)).toBe('');
            expect(formatDistance(null)).toBe('');
        });
    });

    describe('findNearbyPoints', () => {
        it('filters within radius and sorts ascending by distance', () => {
            const nearby = findNearbyPoints([CESME, BORNOVA, ALSANCAK, KONAK], KONAK, 5);
            expect(nearby.map((n) => n.point.id)).toEqual(['p1', 'p2']);
            expect(nearby[0]?.distanceKm).toBe(0);
        });

        it('falls back to 5km for invalid radius and returns empty for invalid origin', () => {
            expect(findNearbyPoints([KONAK, ALSANCAK], null, 5)).toEqual([]);
            expect(findNearbyPoints([KONAK, ALSANCAK], {latitude: 0, longitude: 0}, 5)).toEqual([]);
            const fallback = findNearbyPoints([KONAK, CESME], KONAK, -3);
            expect(fallback.map((n) => n.point.id)).toEqual(['p1']);
        });
    });

    describe('computeDistrictDensity', () => {
        it('aggregates counts, calculates percentages, and labels missing districts', () => {
            const noDistrict = makePoint('p5', 'Bilinmeyen', 38.42, 27.14);
            const stats = computeDistrictDensity([KONAK, ALSANCAK, BORNOVA, noDistrict]);
            expect(stats[0]).toEqual({district: 'Konak', count: 2, percentage: 50});
            expect(stats.find((s) => s.district === 'Belirtilmemiş')?.count).toBe(1);
            expect(computeDistrictDensity([])).toEqual([]);
        });
    });

    describe('computeHeatmapCells', () => {
        it('produces normalized [0.15..1] intensity cells and ignores invalid coordinates', () => {
            const invalid = makePoint('bad', 'Bad', 0, 0);
            const cells = computeHeatmapCells([KONAK, KONAK, ALSANCAK, invalid], 11);
            expect(cells.length).toBeGreaterThan(0);
            for (const cell of cells) {
                expect(cell.intensity).toBeGreaterThanOrEqual(0.15);
                expect(cell.intensity).toBeLessThanOrEqual(1);
            }
            expect(computeHeatmapCells([], 11)).toEqual([]);
        });
    });

    describe('measurePointToPoint', () => {
        it('returns distance, formatted label, and polyline coordinates', () => {
            const m = measurePointToPoint(KONAK, BORNOVA);
            expect(m).not.toBeNull();
            expect(m?.distanceKm).toBeGreaterThan(8);
            expect(m?.formattedDistance).toMatch(/km$/);
            expect(m?.polyline).toEqual([
                [KONAK.latitude, KONAK.longitude],
                [BORNOVA.latitude, BORNOVA.longitude],
            ]);
            expect(measurePointToPoint(KONAK, null)).toBeNull();
        });
    });
});
