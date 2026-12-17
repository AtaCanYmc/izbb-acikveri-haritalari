import {describe, it, expect} from 'vitest';
import {
    buildMapPointId,
    createMapPoint,
    deduplicateMapPoints,
    formatCleanAddress,
    geoJsonPositionToLatLng,
    isValidCoordinate,
    sanitizeTextField,
} from './mapPointBuilders.ts';

describe('mapPointBuilders', () => {
    describe('createMapPoint', () => {
        it('should create a map point with required fields', () => {
            const point = createMapPoint({
                id: 'test-1',
                type: 'test',
                title: 'Test Location',
                latitude: 38.4237,
                longitude: 27.1428,
            });

            expect(point.id).toBe('test-1');
            expect(point.title).toBe('Test Location');
            expect(point.latitude).toBe(38.4237);
            expect(point.longitude).toBe(27.1428);
            expect(point.detailLines).toEqual([]);
            expect(point.actions).toEqual([]);
        });

        it('should include optional fields when provided', () => {
            const point = createMapPoint({
                id: 'test-2',
                type: 'test',
                title: 'Test Location',
                latitude: 38.4237,
                longitude: 27.1428,
                subtitle: 'Subtitle Text',
                description: 'Description Text',
                badge: 'Badge Text',
                detailLines: ['Detail 1', 'Detail 2'],
                actions: [{id: 'action-1', label: 'Open', href: 'https://example.com'}],
            });

            expect(point.subtitle).toBe('Subtitle Text');
            expect(point.description).toBe('Description Text');
            expect(point.badge).toBe('Badge Text');
            expect(point.detailLines).toEqual(['Detail 1', 'Detail 2']);
            expect(point.actions).toHaveLength(1);
        });
    });

    describe('isValidCoordinate', () => {
        it('should return true for valid WGS84 coordinates', () => {
            expect(isValidCoordinate(38.4237, 27.1428)).toBe(true);
            expect(isValidCoordinate(-33.8688, 151.2093)).toBe(true);
            expect(isValidCoordinate(0.0001, 0.0001)).toBe(true);
            expect(isValidCoordinate(89.9999, 179.9999)).toBe(true);
            expect(isValidCoordinate(0, 27.1428)).toBe(true);
            expect(isValidCoordinate(38.4237, 0)).toBe(true);
        });

        it('should reject Null Island (0, 0), NaN, Infinity, and out-of-range coordinates', () => {
            expect(isValidCoordinate(0, 0)).toBe(false);
            expect(isValidCoordinate(NaN, 27.1428)).toBe(false);
            expect(isValidCoordinate(38.4237, NaN)).toBe(false);
            expect(isValidCoordinate(Infinity, 27.1428)).toBe(false);
            expect(isValidCoordinate(-Infinity, 27.1428)).toBe(false);
            expect(isValidCoordinate(91, 27.1428)).toBe(false);
            expect(isValidCoordinate(-91, 27.1428)).toBe(false);
            expect(isValidCoordinate(38.4237, 181)).toBe(false);
            expect(isValidCoordinate(38.4237, -181)).toBe(false);
        });
    });

    describe('geoJsonPositionToLatLng', () => {
        it('converts [longitude, latitude] to { latitude, longitude }', () => {
            expect(geoJsonPositionToLatLng([27.1428, 38.4237])).toEqual({
                latitude: 38.4237,
                longitude: 27.1428,
            });
        });

        it('returns null for null, empty, or invalid positions', () => {
            expect(geoJsonPositionToLatLng(null)).toBeNull();
            expect(geoJsonPositionToLatLng(undefined)).toBeNull();
            expect(geoJsonPositionToLatLng([0, 0])).toBeNull();
            expect(geoJsonPositionToLatLng([181, 38.42])).toBeNull();
        });
    });

    describe('sanitizeTextField & formatCleanAddress', () => {
        it('strips placeholder strings and collapses whitespace', () => {
            expect(sanitizeTextField('  Konak   Meydanı  ')).toBe('Konak Meydanı');
            expect(sanitizeTextField('null')).toBeUndefined();
            expect(sanitizeTextField('undefined')).toBeUndefined();
            expect(sanitizeTextField('Bilinmiyor')).toBeUndefined();
            expect(sanitizeTextField('---')).toBeUndefined();
            expect(sanitizeTextField('   ')).toBeUndefined();
        });

        it('formats clean non-duplicate address parts', () => {
            expect(formatCleanAddress(['Konak', 'Alsancak'])).toBe('Konak / Alsancak');
            expect(formatCleanAddress(['Konak', 'Konak'])).toBe('Konak');
            expect(formatCleanAddress(['null', 'Bilinmiyor', '-'])).toBeUndefined();
        });
    });

    describe('deduplicateMapPoints', () => {
        it('removes duplicate coordinates and keeps the richer record', () => {
            const sparse = createMapPoint({
                id: 'a-1',
                type: 'eczane',
                title: 'Konak Eczanesi',
                latitude: 38.4189,
                longitude: 27.1287,
            });
            const rich = createMapPoint({
                id: 'a-2',
                type: 'eczane',
                title: '  konak eczanesi ',
                subtitle: 'Atatürk Cad.',
                badge: 'Konak',
                latitude: 38.418902,
                longitude: 27.128701,
                detailLines: ['Telefon: 0232 111 22 33'],
            });
            const distinctLocation = createMapPoint({
                id: 'a-3',
                type: 'eczane',
                title: 'Konak Eczanesi',
                latitude: 38.45,
                longitude: 27.2,
            });

            const result = deduplicateMapPoints([sparse, rich, distinctLocation]);
            expect(result).toHaveLength(2);
            expect(result[0]?.id).toBe('a-2');
            expect(result[1]?.id).toBe('a-3');
        });
    });

    describe('buildMapPointId', () => {
        it('should build unique IDs from mixed parts', () => {
            expect(buildMapPointId('location', 'izmir')).toBe('location-izmir');
            expect(buildMapPointId('map', 123, 'point')).toBe('map-123-point');
        });
    });
});
