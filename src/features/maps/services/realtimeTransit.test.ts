import {describe, expect, it} from 'vitest';
import {
    parseApproachingBuses,
    parseBisimAvailability,
    parseNearbyEshotStops,
} from './realtimeTransit.ts';

describe('realtimeTransit parsers', () => {
    it('parses and sorts nearby ESHOT stops while ignoring malformed entries', () => {
        const stops = parseNearbyEshotStops([
            {DurakId: 202, Adi: 'Alsancak Gar', Mesafe: 340},
            {DurakId: 101, Adi: 'Konak İskele', Mesafe: 110},
            {DurakId: 'not-a-number', Adi: 'Bad'},
            null,
        ]);

        expect(stops).toEqual([
            {stopId: 101, name: 'Konak İskele', distanceMeters: 110},
            {stopId: 202, name: 'Alsancak Gar', distanceMeters: 340},
        ]);
        expect(parseNearbyEshotStops(null)).toEqual([]);
    });

    it('parses and sorts approaching ESHOT buses by remaining stops', () => {
        const buses = parseApproachingBuses([
            {HatNumarasi: 121, HatAdi: 'Mavişehir - Konak', KalanDurakSayisi: 5},
            {HatNumarasi: 253, HatAdi: 'Halkapınar - Konak', KalanDurakSayisi: 1},
            'invalid',
        ]);

        expect(buses).toEqual([
            {lineNumber: '253', lineName: 'Halkapınar - Konak', stopsRemaining: 1},
            {lineNumber: '121', lineName: 'Mavişehir - Konak', stopsRemaining: 5},
        ]);
    });

    it('parses BİSİM availability from both array and { onemliyer } wrapper payloads', () => {
        const fromWrapper = parseBisimAvailability({
            onemliyer: [
                {
                    IstasyonId: 7,
                    IstasyonAdi: 'Konak Pier',
                    BisikletSayisi: 8,
                    Kapasite: 16,
                    Durumu: 1,
                    ENLEM: 38.421,
                    BOYLAM: 27.127,
                },
                {
                    IstasyonId: 8,
                    ADI: 'Pasif İstasyon',
                    Durumu: 0,
                },
            ],
        });

        expect(fromWrapper).toHaveLength(2);
        expect(fromWrapper[0]).toMatchObject({
            id: '7',
            name: 'Konak Pier',
            bikesAvailable: 8,
            capacity: 16,
            isActive: true,
            latitude: 38.421,
            longitude: 27.127,
        });
        expect(fromWrapper[1]?.isActive).toBe(false);
        expect(parseBisimAvailability({})).toEqual([]);
    });
});
