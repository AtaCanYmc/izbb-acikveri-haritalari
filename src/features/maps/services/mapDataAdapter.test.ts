import {describe, expect, it, vi} from 'vitest';
import {mapRegistry, TOTAL_CATEGORY_COUNT, TOTAL_MAP_COUNT} from '../config/mapRegistry.ts';
import {
    adaptEczanePayload,
    adaptOnemliYerPayload,
    adaptOtoparkPayload,
    adaptVapurPayload,
    executeWithResilience,
    extractLeafletLatLng,
    normalizeToValidatedGeoJson,
} from './mapDataAdapter.ts';

describe('mapDataAdapter (izmir-open-data-js v2.4.0)', () => {
    describe('coordinate extraction & GeoJSON [lng, lat] -> Leaflet [lat, lng] ordering', () => {
        it('converts LokasyonX/LokasyonY strings (including Turkish comma decimals) without swapping axes', () => {
            const dotCoords = extractLeafletLatLng({LokasyonX: '38.4192', LokasyonY: '27.1287'});
            expect(dotCoords).toEqual({latitude: 38.4192, longitude: 27.1287});

            const commaCoords = extractLeafletLatLng({LokasyonX: '38,4237', LokasyonY: '27,1428'});
            expect(commaCoords).toEqual({latitude: 38.4237, longitude: 27.1428});
        });

        it('converts CBS ENLEM/BOYLAM, Enlem/Boylam, and lat/lng formats accurately', () => {
            expect(extractLeafletLatLng({ENLEM: 38.4622, BOYLAM: 27.2165})).toEqual({
                latitude: 38.4622,
                longitude: 27.2165,
            });
            expect(extractLeafletLatLng({Enlem: 38.4361, Boylam: 27.1419})).toEqual({
                latitude: 38.4361,
                longitude: 27.1419,
            });
            expect(extractLeafletLatLng({lat: 38.4189, lng: 27.1287})).toEqual({
                latitude: 38.4189,
                longitude: 27.1287,
            });
        });

        it('produces RFC 7946 GeoJSON [longitude, latitude] in normalizeToValidatedGeoJson', () => {
            const fc = normalizeToValidatedGeoJson([
                {ADI: 'Konak Meydanı', ENLEM: 38.4189, BOYLAM: 27.1287},
            ]);
            expect(fc.type).toBe('FeatureCollection');
            expect(fc.features).toHaveLength(1);
            expect(fc.features[0]?.geometry.coordinates).toEqual([27.1287, 38.4189]);
        });

        it('rejects null island (0, 0), NaN, partial strings, and out-of-range coordinates', () => {
            expect(extractLeafletLatLng({ENLEM: 0, BOYLAM: 0})).toBeNull();
            expect(extractLeafletLatLng({LokasyonX: '0', LokasyonY: '0'})).toBeNull();
            expect(extractLeafletLatLng({LokasyonX: '38.4abc', LokasyonY: '27.12'})).toBeNull();
            expect(extractLeafletLatLng({ENLEM: 91, BOYLAM: 27.14})).toBeNull();
            expect(extractLeafletLatLng({ENLEM: 38.42, BOYLAM: 181})).toBeNull();
            expect(extractLeafletLatLng({ENLEM: Number.NaN, BOYLAM: 27.14})).toBeNull();
            expect(extractLeafletLatLng(null)).toBeNull();
            expect(extractLeafletLatLng(undefined)).toBeNull();
        });
    });

    describe('adaptEczanePayload', () => {
        it('adapts valid pharmacies, filters corrupt rows, cleans placeholders, and deduplicates', () => {
            const payload = [
                {
                    Adi: '  Konak   Eczanesi  ',
                    Adres: 'Atatürk Cad. No:10',
                    Bolge: 'Konak',
                    BolgeAciklama: 'null',
                    Telefon: '0232 111 22 33',
                    Tarih: '2026-11-22T00:00:00',
                    LokasyonX: '38.4189',
                    LokasyonY: '27.1287',
                },
                // Duplicate location with slightly less metadata
                {
                    Adi: 'konak eczanesi',
                    Adres: '-',
                    Bolge: 'Konak',
                    LokasyonX: '38.418902',
                    LokasyonY: '27.128701',
                },
                // Invalid (0, 0) coordinate — must be dropped
                {
                    Adi: 'Sıfır Eczanesi',
                    LokasyonX: '0',
                    LokasyonY: '0',
                },
                // Completely corrupt non-object row — must be dropped safely
                null,
                'invalid-jsonp-entry',
            ];

            const points = adaptEczanePayload(payload);
            expect(points).toHaveLength(1);
            expect(points[0]?.title).toBe('Konak Eczanesi');
            expect(points[0]?.latitude).toBe(38.4189);
            expect(points[0]?.longitude).toBe(27.1287);
            expect(points[0]?.subtitle).toBe('Atatürk Cad. No:10');
            expect(points[0]?.description).toBeUndefined();
            expect(points[0]?.actions?.map((a) => a.id)).toEqual(['call', 'route']);
        });

        it('throws on non-array API/JSONP payloads and returns empty array for []', () => {
            expect(adaptEczanePayload([])).toEqual([]);
            expect(() => adaptEczanePayload(null)).toThrow();
            expect(() => adaptEczanePayload({error: 'service down'})).toThrow();
        });
    });

    describe('adaptOtoparkPayload', () => {
        it('maps parking occupancy, preserves lat/lng order, and handles missing occupancy fields', () => {
            const points = adaptOtoparkPayload([
                {
                    ufid: 'ot-1',
                    name: 'Alsancak Katlı Otoparkı',
                    provider: 'İZELMAN',
                    type: 'Katlı',
                    status: 'Opened',
                    nonstop: true,
                    isPaid: true,
                    lat: 38.4361,
                    lng: 27.1419,
                    occupancy: {total: {free: 45, occupied: 55}},
                },
                {
                    ufid: 'ot-2',
                    name: 'Boş Doluluk Otoparkı',
                    provider: 'null',
                    type: '-',
                    status: 'Closed',
                    lat: 38.45,
                    lng: 27.2,
                },
            ]);

            expect(points).toHaveLength(2);
            expect(points[0]?.latitude).toBe(38.4361);
            expect(points[0]?.longitude).toBe(27.1419);
            expect(points[0]?.badge).toBe('Açık');
            expect(points[0]?.detailLines).toContain('Toplam kapasite: 100');

            expect(points[1]?.subtitle).toBeUndefined();
            expect(points[1]?.badge).toBe('Kapalı');
            expect(points[1]?.detailLines).toContain('Toplam kapasite: 0');
        });
    });

    describe('adaptOnemliYerPayload', () => {
        it('supports both { onemliyer: [...] } wrapper and plain arrays, cleaning malformed addresses', () => {
            const wrapped = adaptOnemliYerPayload('hastane', {
                onemliyer: [
                    {
                        ADI: 'Ege Üniversitesi Hastanesi',
                        ILCE: 'Bornova',
                        MAHALLE: 'Kazımdirik',
                        ACIKLAMA: 'Üniversite Hastanesi',
                        ENLEM: 38.4586,
                        BOYLAM: 27.2116,
                        YOL: 'Ankara Cd.',
                        KAPINO: 'null',
                    },
                    {
                        ADI: 'Eksik Koordinatlı Hastane',
                        ILCE: 'Konak',
                        ENLEM: null,
                        BOYLAM: 27.14,
                    },
                ],
            });

            expect(wrapped).toHaveLength(1);
            expect(wrapped[0]?.latitude).toBe(38.4586);
            expect(wrapped[0]?.longitude).toBe(27.2116);
            expect(wrapped[0]?.subtitle).toBe('Bornova / Kazımdirik');
            expect(wrapped[0]?.detailLines).toEqual(['Yol: Ankara Cd.', 'Kapı No: Bilinmiyor']);

            const fromArray = adaptOnemliYerPayload('plaj', [
                {ADI: 'Ilıca Plajı', ILCE: 'Çeşme', MAHALLE: 'Çeşme', ENLEM: 38.308, BOYLAM: 26.365},
            ]);
            expect(fromArray).toHaveLength(1);
            expect(fromArray[0]?.subtitle).toBe('Çeşme');
        });

        it('throws on malformed wrapper objects without onemliyer array', () => {
            expect(() => adaptOnemliYerPayload('hastane', {invalid: true})).toThrow();
            expect(() => adaptOnemliYerPayload('hastane', null)).toThrow();
        });
    });

    describe('adaptVapurPayload', () => {
        it('maps ferry ports with Enlem/Boylam and car-ferry flags', () => {
            const points = adaptVapurPayload([
                {Adi: 'Üçkuyular İskelesi', Enlem: 38.4046, Boylam: 27.0697, ArabaliVapurIskelesiMi: true},
                {Adi: 'Konak İskelesi', Enlem: 38.4192, Boylam: 27.1268, ArabaliVapurIskelesiMi: false},
            ]);

            expect(points).toHaveLength(2);
            expect(points[0]?.latitude).toBe(38.4046);
            expect(points[0]?.longitude).toBe(27.0697);
            expect(points[0]?.badge).toBe('Arabalı Vapur');
            expect(points[1]?.badge).toBe('Yolcu Vapuru');
        });
    });

    describe('executeWithResilience', () => {
        it('retries transient failures and resolves when a subsequent attempt succeeds', async () => {
            const op = vi
                .fn<() => Promise<string>>()
                .mockRejectedValueOnce(new Error('Network glitch'))
                .mockResolvedValueOnce('ok');

            const result = await executeWithResilience('testLoader', op, {
                maxRetries: 2,
                baseDelayMs: 5,
                timeoutMs: 1000,
            });

            expect(result).toBe('ok');
            expect(op).toHaveBeenCalledTimes(2);
        });

        it('rejects when retries are exhausted', async () => {
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
            const op = vi.fn<() => Promise<string>>().mockRejectedValue(new Error('API down'));

            await expect(
                executeWithResilience('failingLoader', op, {maxRetries: 1, baseDelayMs: 5, timeoutMs: 1000}),
            ).rejects.toThrow('API down');

            expect(op).toHaveBeenCalledTimes(2);
            consoleSpy.mockRestore();
        });

        it('rejects with timeout error when operation hangs past timeoutMs', async () => {
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
            const hangingOp = () => new Promise<string>(() => {});

            await expect(
                executeWithResilience('slowLoader', hangingOp, {maxRetries: 0, timeoutMs: 25}),
            ).rejects.toThrow('zaman aşımına uğradı');

            consoleSpy.mockRestore();
        });
    });

    describe('mapRegistry integrity (all registered datasets)', () => {
        it('ensures TOTAL_MAP_COUNT and TOTAL_CATEGORY_COUNT match mapRegistry and all entries are valid', () => {
            expect(TOTAL_MAP_COUNT).toBe(mapRegistry.length);
            expect(TOTAL_MAP_COUNT).toBe(42);
            expect(TOTAL_CATEGORY_COUNT).toBe(new Set(mapRegistry.map((d) => d.category)).size);
            const ids = new Set<string>();

            for (const def of mapRegistry) {
                expect(ids.has(def.id)).toBe(false);
                ids.add(def.id);
                expect(def.title.trim().length).toBeGreaterThan(0);
                expect(def.sourceLabel.trim().length).toBeGreaterThan(0);
                expect(def.sourceUrl.startsWith('https://')).toBe(true);
                expect(typeof def.loadPoints).toBe('function');
            }
        });
    });
});
