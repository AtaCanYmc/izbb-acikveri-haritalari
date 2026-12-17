import {isValidCoordinate} from '../utils/mapPointBuilders.ts';
import type {GeoBounds} from '../utils/viewportBounds.ts';
import {
    clampZoom,
    isValidGeoBounds,
    type GeoJSONLayerSpec,
    type MapEngine,
} from './mapEngine.ts';

export interface MapLibreSourceLike {
    setData(data: GeoJSON.FeatureCollection): unknown;
}

export interface MapLibreMapLike {
    isStyleLoaded(): boolean;
    getSource(id: string): MapLibreSourceLike | undefined;
    addSource(id: string, source: { type: 'geojson'; data: GeoJSON.FeatureCollection }): unknown;
    removeSource(id: string): unknown;
    getLayer(id: string): unknown;
    addLayer(layer: Record<string, unknown>): unknown;
    removeLayer(id: string): unknown;
    jumpTo(options: { center: [number, number]; zoom: number }): unknown;
    flyTo(options: { center: [number, number]; zoom: number; duration?: number }): unknown;
    fitBounds(bounds: [[number, number], [number, number]], options?: { padding?: number }): unknown;
}

const sourceIdFor = (id: string) => `engine-src-${id}`;
const layerIdFor = (id: string) => `engine-lyr-${id}`;

const buildMapLibreLayerConfig = (spec: GeoJSONLayerSpec): Record<string, unknown> => {
    const source = sourceIdFor(spec.id);
    const id = layerIdFor(spec.id);

    if (spec.kind === 'polyline') {
        return {
            id,
            type: 'line',
            source,
            paint: {
                'line-color': spec.style?.color ?? '#6d28d9',
                'line-width': spec.style?.weight ?? 4,
                'line-opacity': spec.style?.opacity ?? 0.9,
                ...(spec.style?.dashArray ? {'line-dasharray': [2, 1.5]} : {}),
            },
        };
    }

    if (spec.kind === 'heatmap') {
        return {
            id,
            type: 'circle',
            source,
            paint: {
                'circle-color': '#0ea5e9',
                'circle-radius': 18,
                'circle-opacity': 0.35,
            },
        };
    }

    return {
        id,
        type: 'circle',
        source,
        paint: {
            'circle-color': spec.style?.fillColor ?? '#0ea5e9',
            'circle-radius': 7,
            'circle-stroke-width': spec.style?.weight ?? 2,
            'circle-stroke-color': spec.style?.color ?? '#ffffff',
            'circle-opacity': spec.style?.fillOpacity ?? 0.85,
        },
    };
};

export const createMapLibreMapEngine = (map: MapLibreMapLike): MapEngine => {
    const managedIds = new Set<string>();

    const removeLayer = (id: string): void => {
        if (!managedIds.has(id)) return;
        const lyrId = layerIdFor(id);
        const srcId = sourceIdFor(id);
        if (map.getLayer(lyrId)) {
            map.removeLayer(lyrId);
        }
        if (map.getSource(srcId)) {
            map.removeSource(srcId);
        }
        managedIds.delete(id);
    };

    const addLayer = (spec: GeoJSONLayerSpec): void => {
        if (!spec.id || !map.isStyleLoaded()) return;
        const srcId = sourceIdFor(spec.id);
        const lyrId = layerIdFor(spec.id);
        const existingSource = map.getSource(srcId);

        if (existingSource && map.getLayer(lyrId)) {
            existingSource.setData(spec.data);
            managedIds.add(spec.id);
            return;
        }

        removeLayer(spec.id);
        map.addSource(srcId, {type: 'geojson', data: spec.data});
        map.addLayer(buildMapLibreLayerConfig(spec));
        managedIds.add(spec.id);
    };

    const setView = (center: [number, number], zoom: number, animate = true): void => {
        if (!isValidCoordinate(center[0], center[1])) return;
        // MapLibre GL expects [longitude, latitude]
        const lngLat: [number, number] = [center[1], center[0]];
        const safeZoom = clampZoom(zoom);
        if (animate) {
            map.flyTo({center: lngLat, zoom: safeZoom, duration: 800});
        } else {
            map.jumpTo({center: lngLat, zoom: safeZoom});
        }
    };

    const fitBounds = (bounds: GeoBounds, paddingPx = 24): void => {
        if (!isValidGeoBounds(bounds)) return;
        // MapLibre GL expects [[west, south], [east, north]]
        map.fitBounds(
            [
                [bounds.west, bounds.south],
                [bounds.east, bounds.north],
            ],
            {padding: Math.max(0, paddingPx)},
        );
    };

    const destroy = (): void => {
        for (const id of Array.from(managedIds)) {
            removeLayer(id);
        }
    };

    return {
        kind: 'maplibre',
        addLayer,
        removeLayer,
        hasLayer: (id) => managedIds.has(id),
        listLayerIds: () => Array.from(managedIds),
        setView,
        fitBounds,
        destroy,
    };
};
