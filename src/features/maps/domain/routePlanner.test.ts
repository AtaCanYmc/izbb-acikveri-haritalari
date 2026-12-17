import {describe, expect, it} from 'vitest';
import type {MapPoint} from '../types/mapData.ts';
import {
    addRouteStop,
    buildGoogleMapsMultiStopUrl,
    calculateRouteSummary,
    MAX_ROUTE_STOPS,
    moveRouteStop,
    optimizeRouteOrder,
    removeRouteStop,
} from './routePlanner.ts';

const makeStop = (id: string, title: string, latitude: number, longitude: number): MapPoint => ({
    id,
    type: 'test',
    title,
    latitude,
    longitude,
    detailLines: [],
    actions: [],
});

const KONAK = makeStop('konak', 'Konak', 38.4189, 27.1287);
const ALSANCAK = makeStop('alsancak', 'Alsancak', 38.4392, 27.1476);
const BORNOVA = makeStop('bornova', 'Bornova', 38.4697, 27.2139);
const CESME = makeStop('cesme', 'Çeşme', 38.3236, 26.3033);

describe('routePlanner', () => {
    it('adds, prevents duplicates/invalid coords/overflow, removes, and reorders stops', () => {
        let stops: MapPoint[] = [];
        stops = addRouteStop(stops, KONAK);
        stops = addRouteStop(stops, KONAK); // duplicate ignored
        stops = addRouteStop(stops, makeStop('bad', 'Bad', 0, 0)); // Null Island ignored
        stops = addRouteStop(stops, ALSANCAK);
        expect(stops.map((s) => s.id)).toEqual(['konak', 'alsancak']);

        stops = moveRouteStop(stops, 0, 1);
        expect(stops.map((s) => s.id)).toEqual(['alsancak', 'konak']);
        // Out-of-bounds move is a no-op
        expect(moveRouteStop(stops, -1, 0)).toEqual(stops);

        stops = removeRouteStop(stops, 'alsancak');
        expect(stops.map((s) => s.id)).toEqual(['konak']);

        // Enforces MAX_ROUTE_STOPS cap
        let capped: MapPoint[] = [];
        for (let i = 0; i < MAX_ROUTE_STOPS + 5; i++) {
            capped = addRouteStop(capped, makeStop(`s-${i}`, `Stop ${i}`, 38.4 + i * 0.01, 27.1 + i * 0.01));
        }
        expect(capped).toHaveLength(MAX_ROUTE_STOPS);
    });

    it('optimizes stop order via nearest-neighbor heuristic to eliminate backtracking', () => {
        // Konak -> Bornova -> Alsancak backtracks; optimal from Konak is Konak -> Alsancak -> Bornova
        const unoptimized = [KONAK, BORNOVA, ALSANCAK];
        const optimized = optimizeRouteOrder(unoptimized);
        expect(optimized.map((s) => s.id)).toEqual(['konak', 'alsancak', 'bornova']);

        const before = calculateRouteSummary(unoptimized).totalDistanceKm;
        const after = calculateRouteSummary(optimized).totalDistanceKm;
        expect(after).toBeLessThan(before);

        // With external origin near Çeşme, Çeşme comes first
        const fromCesme = optimizeRouteOrder([BORNOVA, CESME, KONAK], {latitude: 38.32, longitude: 26.3});
        expect(fromCesme[0]?.id).toBe('cesme');
    });

    it('calculates route summary, durations, polyline, and Google Maps multi-waypoint URL', () => {
        const summary = calculateRouteSummary([KONAK, ALSANCAK, BORNOVA]);
        expect(summary.segments).toHaveLength(2);
        expect(summary.totalDistanceKm).toBeGreaterThan(8);
        expect(summary.estimatedDriveMinutes).toBeGreaterThan(0);
        expect(summary.estimatedWalkMinutes).toBeGreaterThan(summary.estimatedDriveMinutes);
        expect(summary.polyline).toHaveLength(3);
        expect(summary.googleMapsUrl).toContain('https://www.google.com/maps/dir/?');
        expect(summary.googleMapsUrl).toContain('waypoints=');

        expect(buildGoogleMapsMultiStopUrl([KONAK])).toBeNull();
        expect(calculateRouteSummary([]).totalDistanceKm).toBe(0);
    });
});
