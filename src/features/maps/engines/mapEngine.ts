import type {MultiStopRouteSummary} from '../domain/routePlanner.ts';
import type {HeatmapCell, PointDistanceMeasurement} from '../utils/geospatial.ts';
import {isValidCoordinate} from '../utils/mapPointBuilders.ts';
import type {GeoBounds} from '../utils/viewportBounds.ts';

export type MapEngineKind = 'leaflet' | 'maplibre';

export interface GeoJSONLayerStyle {
    color?: string;
    fillColor?: string;
    weight?: number;
    opacity?: number;
    fillOpacity?: number;
    dashArray?: string;
    radiusMeters?: number;
    label?: string;
    permanentLabel?: boolean;
}

export interface GeoJSONLayerSpec {
    id: string;
    kind: 'points' | 'polyline' | 'circle' | 'heatmap';
    data: GeoJSON.FeatureCollection;
    style?: GeoJSONLayerStyle;
    /** MapLibre only: draw above the data points instead of below them. */
    aboveData?: boolean;
}

/**
 * Shared MapEngine contract separating standard Leaflet rendering from
 * MapLibre GL vector/GIS rendering without duplicating overlay or camera logic.
 */
export interface MapEngine {
    readonly kind: MapEngineKind;
    addLayer(layer: GeoJSONLayerSpec): void;
    removeLayer(id: string): void;
    hasLayer(id: string): boolean;
    listLayerIds(): string[];
    setView(center: [number, number], zoom: number, animate?: boolean): void;
    fitBounds(bounds: GeoBounds, paddingPx?: number): void;
    destroy(): void;
}

export const isValidGeoBounds = (bounds: GeoBounds | null | undefined): bounds is GeoBounds => {
    if (!bounds) return false;
    return (
        Number.isFinite(bounds.north) &&
        Number.isFinite(bounds.south) &&
        Number.isFinite(bounds.east) &&
        Number.isFinite(bounds.west) &&
        bounds.north >= bounds.south &&
        bounds.east >= bounds.west &&
        bounds.south >= -90 &&
        bounds.north <= 90 &&
        bounds.west >= -180 &&
        bounds.east <= 180
    );
};

export const clampZoom = (zoom: number, fallback = 11): number => {
    if (!Number.isFinite(zoom)) return fallback;
    return Math.max(1, Math.min(20, zoom));
};

export const selectRecommendedEngine = (options: {
    preferVector?: boolean;
    pointCount?: number;
    has3D?: boolean;
}): MapEngineKind => {
    if (options.preferVector || options.has3D || (options.pointCount ?? 0) > 10_000) {
        return 'maplibre';
    }
    return 'leaflet';
};

export const buildHeatmapLayerSpec = (cells: HeatmapCell[], id = 'overlay-heatmap'): GeoJSONLayerSpec => ({
    id,
    kind: 'heatmap',
    data: {
        type: 'FeatureCollection',
        features: cells
            .filter((cell) => isValidCoordinate(cell.latitude, cell.longitude))
            .map((cell) => ({
                type: 'Feature',
                geometry: {
                    type: 'Point',
                    coordinates: [cell.longitude, cell.latitude],
                },
                properties: {
                    id: cell.id,
                    count: cell.count,
                    intensity: cell.intensity,
                },
            })),
    },
});

export const buildNearbyRadiusLayerSpec = (
    origin: [number, number],
    radiusKm: number,
    id = 'overlay-nearby-radius',
): GeoJSONLayerSpec | null => {
    if (!isValidCoordinate(origin[0], origin[1]) || !Number.isFinite(radiusKm) || radiusKm <= 0) {
        return null;
    }

    return {
        id,
        kind: 'circle',
        data: {
            type: 'FeatureCollection',
            features: [
                {
                    type: 'Feature',
                    geometry: {
                        type: 'Point',
                        coordinates: [origin[1], origin[0]],
                    },
                    properties: {radiusKm},
                },
            ],
        },
        style: {
            color: '#0284c7',
            fillColor: '#38bdf8',
            weight: 2,
            fillOpacity: 0.08,
            dashArray: '6 4',
            radiusMeters: radiusKm * 1000,
        },
    };
};

export const buildMeasurementLayerSpec = (
    measurement: PointDistanceMeasurement,
    id = 'overlay-measurement',
): GeoJSONLayerSpec => ({
    id,
    kind: 'polyline',
    data: {
        type: 'FeatureCollection',
        features: [
            {
                type: 'Feature',
                geometry: {
                    type: 'LineString',
                    coordinates: measurement.polyline.map(([lat, lng]) => [lng, lat]),
                },
                properties: {
                    distanceKm: measurement.distanceKm,
                    label: measurement.formattedDistance,
                },
            },
        ],
    },
    style: {
        color: '#7c3aed',
        weight: 3,
        dashArray: '8 6',
        label: measurement.formattedDistance,
        permanentLabel: true,
    },
});

export const buildRouteLayerSpec = (
    routeSummary: MultiStopRouteSummary,
    id = 'overlay-multi-stop-route',
): GeoJSONLayerSpec | null => {
    if (routeSummary.polyline.length < 2) {
        return null;
    }

    return {
        id,
        kind: 'polyline',
        data: {
            type: 'FeatureCollection',
            features: [
                {
                    type: 'Feature',
                    geometry: {
                        type: 'LineString',
                        coordinates: routeSummary.polyline.map(([lat, lng]) => [lng, lat]),
                    },
                    properties: {
                        totalDistanceKm: routeSummary.totalDistanceKm,
                        label: `Rota: ${routeSummary.formattedTotalDistance}`,
                    },
                },
            ],
        },
        style: {
            color: '#6d28d9',
            weight: 4,
            opacity: 0.9,
            label: `Rota: ${routeSummary.formattedTotalDistance}`,
            permanentLabel: false,
        },
    };
};

/** The user's position as a single dot, drawn above the data. */
export const buildUserLocationLayerSpec = (
    location: [number, number],
    id = 'overlay-user-location',
): GeoJSONLayerSpec | null => {
    if (!isValidCoordinate(location[0], location[1])) {
        return null;
    }
    return {
        id,
        kind: 'points',
        aboveData: true,
        data: {
            type: 'FeatureCollection',
            features: [{
                type: 'Feature',
                geometry: {type: 'Point', coordinates: [location[1], location[0]]},
                properties: {label: 'Konumunuz'},
            }],
        },
        style: {color: '#ffffff', fillColor: '#2563eb', weight: 3, fillOpacity: 1},
    };
};
