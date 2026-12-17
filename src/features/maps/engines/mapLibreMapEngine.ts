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
    addLayer(layer: Record<string, unknown>, beforeId?: string): unknown;
    removeLayer(id: string): unknown;
    jumpTo(options: { center: [number, number]; zoom: number }): unknown;
    flyTo(options: { center: [number, number]; zoom: number; duration?: number }): unknown;
    fitBounds(bounds: [[number, number], [number, number]], options?: { padding?: number }): unknown;
}

export interface MapLibreEngineOptions {
    /**
     * Overlays are inserted below this layer (the data points) when it exists, so
     * a heatmap or radius never hides the markers. Specs with `aboveData` go on top.
     */
    beforeLayerId?: string;
}

const sourceIdFor = (id: string) => `engine-src-${id}`;
const layerIdFor = (id: string) => `engine-lyr-${id}`;

const EARTH_RADIUS_METERS = 6_371_008.8;
const CIRCLE_STEPS = 64;

/**
 * Geodesic circle as a closed polygon ring in [lng, lat] order. MapLibre has no
 * metre-based circle, and a pixel `circle-radius` would not keep its size on zoom.
 */
export const geodesicCircleRing = (lng: number, lat: number, radiusMeters: number, steps = CIRCLE_STEPS): [number, number][] => {
    const angular = radiusMeters / EARTH_RADIUS_METERS;
    const latR = (lat * Math.PI) / 180;
    const lngR = (lng * Math.PI) / 180;
    const ring: [number, number][] = [];
    for (let i = 0; i <= steps; i += 1) {
        const bearing = (2 * Math.PI * (i % steps)) / steps;
        const pLat = Math.asin(
            Math.sin(latR) * Math.cos(angular) + Math.cos(latR) * Math.sin(angular) * Math.cos(bearing),
        );
        const pLng = lngR + Math.atan2(
            Math.sin(bearing) * Math.sin(angular) * Math.cos(latR),
            Math.cos(angular) - Math.sin(latR) * Math.sin(pLat),
        );
        ring.push([(pLng * 180) / Math.PI, (pLat * 180) / Math.PI]);
    }
    return ring;
};

/** Source data for a spec: metre circles become polygons, everything else passes through. */
export const toMapLibreSourceData = (spec: GeoJSONLayerSpec): GeoJSON.FeatureCollection => {
    if (spec.kind !== 'circle' || !spec.style?.radiusMeters) {
        return spec.data;
    }
    const radius = spec.style.radiusMeters;
    return {
        type: 'FeatureCollection',
        features: spec.data.features.flatMap((feature): GeoJSON.Feature[] => {
            if (feature.geometry.type !== 'Point') return [];
            const [lng, lat] = feature.geometry.coordinates;
            if (!isValidCoordinate(lat, lng)) return [];
            return [{
                type: 'Feature',
                geometry: {type: 'Polygon', coordinates: [geodesicCircleRing(lng, lat, radius)]},
                properties: feature.properties ?? {},
            }];
        }),
    };
};

/** Leaflet dash strings ("8 6") in pixels → MapLibre dash arrays in line widths. */
const toLineDash = (dash: string | undefined, width: number): number[] | undefined => {
    if (!dash) return undefined;
    const parts = dash.split(/[\s,]+/).map(Number).filter((n) => Number.isFinite(n) && n > 0);
    return parts.length >= 2 ? parts.map((n) => n / width) : undefined;
};

/** Heatmap ramp: the same blue → orange → red as the raster view and the legend. */
const HEATMAP_COLOR_RAMP = [
    // HCL keeps the blue → orange blend saturated; RGB passes through grey.
    'interpolate-hcl', ['linear'], ['heatmap-density'],
    0, 'rgba(14, 165, 233, 0)',
    0.15, 'rgba(14, 165, 233, 0.4)',
    0.45, 'rgba(249, 115, 22, 0.6)',
    0.8, 'rgba(239, 68, 68, 0.75)',
    1, 'rgba(220, 38, 38, 0.85)',
];

/**
 * MapLibre layers for one spec. The first entry is the primary layer; a label
 * layer, when present, is last because it needs the style's glyphs.
 */
export const buildMapLibreLayerConfigs = (spec: GeoJSONLayerSpec): Record<string, unknown>[] => {
    const source = sourceIdFor(spec.id);
    const id = layerIdFor(spec.id);
    const style = spec.style;

    if (spec.kind === 'polyline') {
        const width = style?.weight ?? 4;
        const dash = toLineDash(style?.dashArray, width);
        const layers: Record<string, unknown>[] = [{
            id,
            type: 'line',
            source,
            layout: {'line-cap': 'round', 'line-join': 'round'},
            paint: {
                'line-color': style?.color ?? '#6d28d9',
                'line-width': width,
                'line-opacity': style?.opacity ?? 0.9,
                ...(dash ? {'line-dasharray': dash} : {}),
            },
        }];
        if (style?.label && style.permanentLabel) {
            layers.push({
                id: `${id}-label`,
                type: 'symbol',
                source,
                layout: {
                    'symbol-placement': 'line-center',
                    'text-field': ['get', 'label'],
                    'text-size': 12,
                    'text-allow-overlap': true,
                },
                paint: {
                    'text-color': style.color ?? '#6d28d9',
                    'text-halo-color': '#ffffff',
                    'text-halo-width': 2,
                },
            });
        }
        return layers;
    }

    if (spec.kind === 'heatmap') {
        return [{
            id,
            type: 'heatmap',
            source,
            maxzoom: 18,
            paint: {
                'heatmap-weight': ['interpolate', ['linear'], ['coalesce', ['get', 'count'], 1], 1, 0.6, 10, 1],
                'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 8, 1, 15, 2.5],
                'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 8, 16, 12, 30, 16, 48],
                'heatmap-color': HEATMAP_COLOR_RAMP,
                'heatmap-opacity': 0.85,
            },
        }];
    }

    if (spec.kind === 'circle' && style?.radiusMeters) {
        const width = style.weight ?? 2;
        const dash = toLineDash(style.dashArray, width);
        return [
            {
                id,
                type: 'fill',
                source,
                paint: {
                    'fill-color': style.fillColor ?? '#38bdf8',
                    'fill-opacity': style.fillOpacity ?? 0.08,
                },
            },
            {
                id: `${id}-outline`,
                type: 'line',
                source,
                paint: {
                    'line-color': style.color ?? '#0284c7',
                    'line-width': width,
                    ...(dash ? {'line-dasharray': dash} : {}),
                },
            },
        ];
    }

    return [{
        id,
        type: 'circle',
        source,
        paint: {
            'circle-color': style?.fillColor ?? '#0ea5e9',
            'circle-radius': 7,
            'circle-stroke-width': style?.weight ?? 2,
            'circle-stroke-color': style?.color ?? '#ffffff',
            'circle-opacity': style?.fillOpacity ?? 0.85,
        },
    }];
};

export const createMapLibreMapEngine = (map: MapLibreMapLike, options: MapLibreEngineOptions = {}): MapEngine => {
    /** Spec id → the MapLibre layer ids drawn for it. */
    const managed = new Map<string, string[]>();

    const removeLayer = (id: string): void => {
        const layerIds = managed.get(id);
        if (!layerIds) return;
        for (const lyrId of [...layerIds].reverse()) {
            if (map.getLayer(lyrId)) {
                map.removeLayer(lyrId);
            }
        }
        const srcId = sourceIdFor(id);
        if (map.getSource(srcId)) {
            map.removeSource(srcId);
        }
        managed.delete(id);
    };

    const addLayer = (spec: GeoJSONLayerSpec): void => {
        if (!spec.id || !map.isStyleLoaded()) return;
        const srcId = sourceIdFor(spec.id);
        const data = toMapLibreSourceData(spec);
        const existingSource = map.getSource(srcId);

        if (existingSource && map.getLayer(layerIdFor(spec.id)) && managed.has(spec.id)) {
            existingSource.setData(data);
            return;
        }

        // A style swap drops every source and layer; start clean and draw again.
        removeLayer(spec.id);
        if (existingSource && map.getSource(srcId)) {
            map.removeSource(srcId);
        }
        map.addSource(srcId, {type: 'geojson', data});
        const beforeId = !spec.aboveData && options.beforeLayerId && map.getLayer(options.beforeLayerId)
            ? options.beforeLayerId
            : undefined;
        const added: string[] = [];
        for (const config of buildMapLibreLayerConfigs(spec)) {
            try {
                if (beforeId) {
                    map.addLayer(config, beforeId);
                } else {
                    map.addLayer(config);
                }
                added.push(String(config.id));
            } catch (error) {
                // Only a label layer can fail here (a style without glyphs); keep the rest.
                console.warn(`Harita katmanı eklenemedi (${String(config.id)}):`, error);
            }
        }
        managed.set(spec.id, added);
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
        for (const id of Array.from(managed.keys())) {
            removeLayer(id);
        }
    };

    return {
        kind: 'maplibre',
        addLayer,
        removeLayer,
        hasLayer: (id) => managed.has(id),
        listLayerIds: () => Array.from(managed.keys()),
        setView,
        fitBounds,
        destroy,
    };
};
