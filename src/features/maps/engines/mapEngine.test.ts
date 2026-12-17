// @vitest-environment jsdom
import {describe, expect, it, vi} from 'vitest';
import {
    buildHeatmapLayerSpec,
    buildMeasurementLayerSpec,
    buildNearbyRadiusLayerSpec,
    buildRouteLayerSpec,
    buildUserLocationLayerSpec,
    clampZoom,
    isValidGeoBounds,
    selectRecommendedEngine,
} from './mapEngine.ts';
import {createLeafletMapEngine, type LeafletMapLike} from './leafletMapEngine.ts';
import {
    buildMapLibreLayerConfigs,
    createMapLibreMapEngine,
    geodesicCircleRing,
    toMapLibreSourceData,
    type MapLibreMapLike,
    type MapLibreSourceLike,
} from './mapLibreMapEngine.ts';
import {computeHeatmapCells} from '../utils/geospatial.ts';
import {calculateRouteSummary} from '../domain/routePlanner.ts';
import {measurePointToPoint} from '../utils/geospatial.ts';
import type {MapPoint} from '../types/mapData.ts';

const P1: MapPoint = {id: '1', type: 't', title: 'Konak', latitude: 38.4189, longitude: 27.1287, detailLines: [], actions: []};
const P2: MapPoint = {id: '2', type: 't', title: 'Bornova', latitude: 38.4697, longitude: 27.2139, detailLines: [], actions: []};

const createMockLeafletMap = () => ({
    addLayer: vi.fn<LeafletMapLike['addLayer']>(),
    removeLayer: vi.fn<LeafletMapLike['removeLayer']>(),
    setView: vi.fn<LeafletMapLike['setView']>(),
    fitBounds: vi.fn<LeafletMapLike['fitBounds']>(),
});

const createMockMapLibreMap = (styleLoaded = true) => {
    const sources = new Map<string, { setData: ReturnType<typeof vi.fn<MapLibreSourceLike['setData']>> }>();
    const layers = new Set<string>();

    const map = {
        isStyleLoaded: () => styleLoaded,
        getSource: (id: string) => sources.get(id),
        addSource: vi.fn<MapLibreMapLike['addSource']>((id) => {
            sources.set(id, {setData: vi.fn<MapLibreSourceLike['setData']>()});
        }),
        removeSource: vi.fn<MapLibreMapLike['removeSource']>((id) => {
            sources.delete(id);
        }),
        getLayer: (id: string) => (layers.has(id) ? {id} : undefined),
        addLayer: vi.fn<MapLibreMapLike['addLayer']>((cfg) => {
            layers.add(String(cfg.id));
        }),
        removeLayer: vi.fn<MapLibreMapLike['removeLayer']>((id) => {
            layers.delete(id);
        }),
        jumpTo: vi.fn<MapLibreMapLike['jumpTo']>(),
        flyTo: vi.fn<MapLibreMapLike['flyTo']>(),
        fitBounds: vi.fn<MapLibreMapLike['fitBounds']>(),
    };

    return {map, sources, layers};
};

describe('MapEngine contract & Leaflet / MapLibre GL parity', () => {
    it('validates bounds, clamps zoom, and selects recommended engine by workload', () => {
        expect(isValidGeoBounds({north: 38.5, south: 38.3, east: 27.3, west: 27.0})).toBe(true);
        expect(isValidGeoBounds({north: 38.3, south: 38.5, east: 27.3, west: 27.0})).toBe(false);
        expect(isValidGeoBounds(null)).toBe(false);

        expect(clampZoom(25)).toBe(20);
        expect(clampZoom(-2)).toBe(1);
        expect(clampZoom(Number.NaN, 12)).toBe(12);

        expect(selectRecommendedEngine({pointCount: 500})).toBe('leaflet');
        expect(selectRecommendedEngine({preferVector: true})).toBe('maplibre');
        expect(selectRecommendedEngine({pointCount: 15_000})).toBe('maplibre');
    });

    it('builds valid GeoJSON layer specs and rejects invalid inputs', () => {
        const heat = buildHeatmapLayerSpec([{id: 'c1', latitude: 38.42, longitude: 27.14, count: 5, intensity: 0.8}]);
        expect(heat.data.features).toHaveLength(1);
        expect(heat.data.features[0]?.geometry).toEqual({type: 'Point', coordinates: [27.14, 38.42]});

        expect(buildNearbyRadiusLayerSpec([0, 0], 5)).toBeNull();
        expect(buildNearbyRadiusLayerSpec([38.42, 27.14], -1)).toBeNull();
        expect(buildNearbyRadiusLayerSpec([38.42, 27.14], 3)?.style?.radiusMeters).toBe(3000);

        const measurement = measurePointToPoint(P1, P2)!;
        expect(buildMeasurementLayerSpec(measurement).kind).toBe('polyline');

        const route = calculateRouteSummary([P1, P2]);
        expect(buildRouteLayerSpec(route)?.kind).toBe('polyline');
        expect(buildRouteLayerSpec(calculateRouteSummary([P1]))).toBeNull();
    });

    it('implements full MapEngine contract on Leaflet adapter with [lat, lng] ordering', () => {
        const mockMap = createMockLeafletMap();
        const engine = createLeafletMapEngine(mockMap);
        expect(engine.kind).toBe('leaflet');

        const routeSpec = buildRouteLayerSpec(calculateRouteSummary([P1, P2]))!;
        engine.addLayer(routeSpec);
        expect(engine.hasLayer(routeSpec.id)).toBe(true);
        expect(engine.listLayerIds()).toEqual([routeSpec.id]);

        // Re-adding replaces previous layer cleanly
        engine.addLayer(routeSpec);
        expect(mockMap.removeLayer).toHaveBeenCalledTimes(1);
        expect(mockMap.addLayer).toHaveBeenCalledTimes(2);

        // Removing nonexistent layer is a safe no-op
        engine.removeLayer('does-not-exist');

        // setView preserves [lat, lng] and ignores invalid coords
        engine.setView([38.42, 27.14], 14, false);
        expect(mockMap.setView).toHaveBeenCalledWith([38.42, 27.14], 14, {animate: false});
        engine.setView([0, 0], 14);
        expect(mockMap.setView).toHaveBeenCalledTimes(1);

        // fitBounds uses [[south, west], [north, east]]
        engine.fitBounds({north: 38.5, south: 38.3, east: 27.3, west: 27.0}, 16);
        expect(mockMap.fitBounds).toHaveBeenCalledWith([[38.3, 27.0], [38.5, 27.3]], {padding: [16, 16]});

        engine.destroy();
        expect(engine.listLayerIds()).toEqual([]);
    });

    it('implements full MapEngine contract on MapLibre GL adapter with [lng, lat] ordering', () => {
        const {map, sources} = createMockMapLibreMap(true);
        const engine = createMapLibreMapEngine(map);
        expect(engine.kind).toBe('maplibre');

        const routeSpec = buildRouteLayerSpec(calculateRouteSummary([P1, P2]))!;
        engine.addLayer(routeSpec);
        expect(engine.hasLayer(routeSpec.id)).toBe(true);
        expect(map.addSource).toHaveBeenCalledTimes(1);
        expect(map.addLayer).toHaveBeenCalledTimes(1);

        // Second addLayer updates GeoJSON source in place without re-adding
        engine.addLayer(routeSpec);
        expect(map.addSource).toHaveBeenCalledTimes(1);
        expect(sources.get(`engine-src-${routeSpec.id}`)?.setData).toHaveBeenCalledTimes(1);

        // setView converts [lat, lng] -> [lng, lat]
        engine.setView([38.42, 27.14], 15, true);
        expect(map.flyTo).toHaveBeenCalledWith({center: [27.14, 38.42], zoom: 15, duration: 800});
        engine.setView([38.42, 27.14], 12, false);
        expect(map.jumpTo).toHaveBeenCalledWith({center: [27.14, 38.42], zoom: 12});

        // fitBounds converts to [[west, south], [east, north]]
        engine.fitBounds({north: 38.5, south: 38.3, east: 27.3, west: 27.0}, 20);
        expect(map.fitBounds).toHaveBeenCalledWith([[27.0, 38.3], [27.3, 38.5]], {padding: 20});

        engine.destroy();
        expect(engine.listLayerIds()).toEqual([]);
        expect(map.removeLayer).toHaveBeenCalledTimes(1);
        expect(map.removeSource).toHaveBeenCalledTimes(1);
    });

    it('draws MapLibre overlays as real GL layers', () => {
        const heat = buildMapLibreLayerConfigs(buildHeatmapLayerSpec(computeHeatmapCells([P1, P2], 15)));
        expect(heat.map((l) => l.type)).toEqual(['heatmap']);

        const radiusSpec = buildNearbyRadiusLayerSpec([38.42, 27.14], 2)!;
        expect(buildMapLibreLayerConfigs(radiusSpec).map((l) => l.type)).toEqual(['fill', 'line']);
        const polygon = toMapLibreSourceData(radiusSpec).features[0].geometry;
        expect(polygon.type).toBe('Polygon');

        const measurement = measurePointToPoint(P1, P2)!;
        const lineLayers = buildMapLibreLayerConfigs(buildMeasurementLayerSpec(measurement));
        expect(lineLayers.map((l) => l.type)).toEqual(['line', 'symbol']);
        // "8 6" px dashes at width 3 become line-width units
        expect((lineLayers[0].paint as Record<string, unknown>)['line-dasharray']).toEqual([8 / 3, 2]);
    });

    it('builds a closed geodesic ring at the requested radius', () => {
        const ring = geodesicCircleRing(27.14, 38.42, 1000, 32);
        expect(ring).toHaveLength(33);
        expect(ring[0][0]).toBeCloseTo(ring[32][0], 9);
        expect(ring[0][1]).toBeCloseTo(ring[32][1], 9);
        // Due north by 1 km is ~0.008993° of latitude
        expect(ring[0][1] - 38.42).toBeCloseTo(1000 / 111_195, 4);
        expect(ring[0][0]).toBeCloseTo(27.14, 6);
    });

    it('inserts overlays below the data layer unless aboveData is set', () => {
        const {map, layers} = createMockMapLibreMap(true);
        layers.add('clusters');
        const engine = createMapLibreMapEngine(map, {beforeLayerId: 'clusters'});

        engine.addLayer(buildNearbyRadiusLayerSpec([38.42, 27.14], 1)!);
        expect(map.addLayer).toHaveBeenNthCalledWith(1, expect.objectContaining({type: 'fill'}), 'clusters');
        expect(map.addLayer).toHaveBeenNthCalledWith(2, expect.objectContaining({type: 'line'}), 'clusters');

        engine.addLayer(buildUserLocationLayerSpec([38.42, 27.14])!);
        expect(map.addLayer).toHaveBeenLastCalledWith(expect.objectContaining({id: 'engine-lyr-overlay-user-location'}));

        engine.removeLayer('overlay-nearby-radius');
        expect(layers.has('engine-lyr-overlay-nearby-radius')).toBe(false);
        expect(layers.has('engine-lyr-overlay-nearby-radius-outline')).toBe(false);
        expect(buildUserLocationLayerSpec([Number.NaN, 27])).toBeNull();
    });

    it('redraws an overlay after a style swap dropped its layers', () => {
        const {map, layers, sources} = createMockMapLibreMap(true);
        const engine = createMapLibreMapEngine(map);
        const spec = buildMeasurementLayerSpec(measurePointToPoint(P1, P2)!);
        engine.addLayer(spec);
        layers.clear();
        sources.clear();
        engine.addLayer(spec);
        expect(map.addSource).toHaveBeenCalledTimes(2);
        expect(layers.has('engine-lyr-overlay-measurement')).toBe(true);
    });

    it('keeps the line when its label layer cannot be added', () => {
        const {map, layers} = createMockMapLibreMap(true);
        map.addLayer.mockImplementation((cfg) => {
            if (cfg.type === 'symbol') throw new Error('no glyphs');
            layers.add(String(cfg.id));
        });
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const engine = createMapLibreMapEngine(map);
        engine.addLayer(buildMeasurementLayerSpec(measurePointToPoint(P1, P2)!));
        expect(layers.has('engine-lyr-overlay-measurement')).toBe(true);
        expect(engine.hasLayer('overlay-measurement')).toBe(true);
        warn.mockRestore();
    });
});
