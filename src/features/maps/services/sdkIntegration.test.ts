import {describe, expect, it} from 'vitest';
import {IzmirAPI} from 'izmir-open-data-js';
import {adaptEczanePayload, adaptOnemliYerPayload} from './mapDataAdapter.ts';
import {parseCkanSearchResponse} from './ckanDiscovery.ts';

const createJsonResponse = (body: unknown, status = 200) => {
    return new Response(JSON.stringify(body), {
        status,
        headers: {'Content-Type': 'application/json'},
    });
};

describe('izmir-open-data-js v2.4.0 SDK integration', () => {
    it('integrates cografi.getMeydanlarList() through Map Data Adapter with valid coordinates', async () => {
        const api = new IzmirAPI({
            retry: false,
            fetch: async (url) => {
                expect(url).toContain('meydan');
                return createJsonResponse({
                    onemliyer: [
                        {
                            ADI: 'Gündoğdu Meydanı',
                            ILCE: 'Konak',
                            MAHALLE: 'Alsancak',
                            ENLEM: 38.4328,
                            BOYLAM: 27.1384,
                            ACIKLAMA: 'Sahil Meydanı',
                        },
                    ],
                });
            },
        });

        const raw = await api.cografi.getMeydanlarList();
        const points = adaptOnemliYerPayload('meydan', raw);
        expect(points).toHaveLength(1);
        expect(points[0]?.title).toBe('Gündoğdu Meydanı');
        expect(points[0]?.district).toBe('Konak');
        expect(points[0]?.neighborhood).toBe('Alsancak');
        expect(points[0]?.latitude).toBe(38.4328);
        expect(points[0]?.longitude).toBe(27.1384);
    });

    it('integrates eshot.getYakinDurakList() with mocked transport', async () => {
        const api = new IzmirAPI({
            retry: false,
            fetch: async () =>
                createJsonResponse([
                    {DurakId: 10001, Adi: 'Konak Durak', KoorX: 38.4189, KoorY: 27.1287, Mesafe: 120},
                ]),
        });

        const stops = await api.eshot.getYakinDurakList(38.4189, 27.1287);
        expect(Array.isArray(stops)).toBe(true);
        expect(stops).toHaveLength(1);
    });

    it('integrates eczaneler.getNobetciList() and preserves [lat, lng] order', async () => {
        const api = new IzmirAPI({
            retry: false,
            fetch: async () =>
                createJsonResponse([
                    {
                        Adi: 'Alsancak Eczanesi',
                        Adres: 'Kıbrıs Şehitleri Cd.',
                        Bolge: 'Konak',
                        Telefon: '0232 421 00 00',
                        LokasyonX: '38.4361',
                        LokasyonY: '27.1419',
                    },
                ]),
        });

        const raw = await api.eczaneler.getNobetciList();
        const points = adaptEczanePayload(raw);
        expect(points).toHaveLength(1);
        expect(points[0]?.latitude).toBe(38.4361);
        expect(points[0]?.longitude).toBe(27.1419);
        expect(points[0]?.district).toBe('Konak');
    });

    it('integrates CKAN package search parsing and handles malformed rows safely', async () => {
        const api = new IzmirAPI({
            retry: false,
            browserTransport: 'fetch',
            fetch: async () =>
                createJsonResponse({
                    success: true,
                    result: {
                        count: 2,
                        results: [
                            {
                                id: 'pkg-1',
                                name: 'bisim-istasyonlari',
                                title: 'BİSİM İstasyonları',
                                notes: 'Akıllı bisiklet istasyon konumları',
                                organization: {title: 'Ulaşım Dairesi'},
                                resources: [{id: 'r1', format: 'json'}, {id: 'r2', format: 'csv'}],
                            },
                            {broken: true}, // malformed row filtered by Zod
                        ],
                    },
                }),
        });

        const raw = await api.ckan.searchPackages('bisim', {rows: 5});
        const parsed = parseCkanSearchResponse(raw);
        expect(parsed.totalCount).toBe(2);
        expect(parsed.datasets).toHaveLength(1);
        expect(parsed.datasets[0]?.formats).toEqual(['JSON', 'CSV']);
        expect(parsed.datasets[0]?.portalUrl).toBe('https://acikveri.bizizmir.com/dataset/bisim-istasyonlari');
    });
});
