import {describe, expect, it} from 'vitest';
import type {MapPoint} from '../types/mapData.ts';
import {
    applyMapFilters,
    buildUrlWithFilters,
    DEFAULT_MAP_FILTERS,
    extractFilterOptions,
    hasActiveFilters,
    readFiltersFromUrl,
} from './filterUtils.ts';

const points: MapPoint[] = [
    {
        id: '1',
        type: 'hastane',
        title: 'Ege Üniversitesi Hastanesi',
        latitude: 38.4586,
        longitude: 27.2116,
        district: 'Bornova',
        neighborhood: 'Kazımdirik',
        badge: 'Bornova',
        detailLines: [],
        actions: [],
    },
    {
        id: '2',
        type: 'hastane',
        title: 'Alsancak Devlet Hastanesi',
        latitude: 38.4361,
        longitude: 27.1419,
        district: 'Konak',
        neighborhood: 'Alsancak',
        badge: 'Konak',
        detailLines: [],
        actions: [],
    },
    {
        id: '3',
        type: 'hastane',
        title: 'Göztepe Polikliniği',
        latitude: 38.3964,
        longitude: 27.0865,
        district: 'Konak',
        neighborhood: 'Göztepe',
        badge: 'Konak',
        detailLines: [],
        actions: [],
    },
];

describe('filterUtils', () => {
    it('extracts sorted districts and cascades neighborhoods by selected district', () => {
        const allOptions = extractFilterOptions(points);
        expect(allOptions.districts).toEqual(['Bornova', 'Konak']);
        expect(allOptions.neighborhoods).toEqual(['Alsancak', 'Göztepe', 'Kazımdirik']);

        const konakOptions = extractFilterOptions(points, 'Konak');
        expect(konakOptions.neighborhoods).toEqual(['Alsancak', 'Göztepe']);
    });

    it('applies simultaneous search (Turkish-aware), district, neighborhood, viewport sync, and nearby radius', () => {
        const multi = applyMapFilters(points, {
            ...DEFAULT_MAP_FILTERS,
            district: 'Konak',
            neighborhood: 'Alsancak',
            searchTerm: 'devlet',
        });
        expect(multi.points.map((p) => p.id)).toEqual(['2']);

        // Viewport sync restricts to northern Konak/Bornova bounds
        const synced = applyMapFilters(
            points,
            {...DEFAULT_MAP_FILTERS, syncViewport: true},
            {north: 38.47, south: 38.43, east: 27.22, west: 27.13},
        );
        expect(synced.points.map((p) => p.id)).toEqual(['1', '2']);

        // Nearby radius around Alsancak (within 3km)
        const nearby = applyMapFilters(
            points,
            {...DEFAULT_MAP_FILTERS, nearbyOnly: true, radiusKm: 3},
            null,
            {latitude: 38.4361, longitude: 27.1419},
        );
        expect(nearby.points.map((p) => p.id)).toEqual(['2']);
        expect(nearby.distancesById.get('2')).toBe(0);
    });

    it('round-trips filter state through URL query params while preserving map param', () => {
        const filters = {
            searchTerm: 'eczane',
            district: 'Konak',
            neighborhood: 'Alsancak',
            badge: '',
            syncViewport: true,
            nearbyOnly: true,
            radiusKm: 10,
            showHeatmap: true,
        };

        const nextSearch = buildUrlWithFilters('?map=nobetci-eczaneler', filters);
        expect(nextSearch).toContain('map=nobetci-eczaneler');
        expect(nextSearch).toContain('q=eczane');
        expect(nextSearch).toContain('district=Konak');
        expect(nextSearch).toContain('radius=10');
        expect(nextSearch).toContain('heat=1');

        const parsed = readFiltersFromUrl(nextSearch);
        expect(parsed).toEqual(filters);
        expect(hasActiveFilters(parsed)).toBe(true);
        expect(hasActiveFilters(DEFAULT_MAP_FILTERS)).toBe(false);
    });

    it('guards against malformed radius query params in URL', () => {
        expect(readFiltersFromUrl('?nearby=1&radius=notanumber').radiusKm).toBe(5);
        expect(readFiltersFromUrl('?nearby=1&radius=9999').radiusKm).toBe(5);
        expect(readFiltersFromUrl('?nearby=1&radius=-5').radiusKm).toBe(5);
    });
});
