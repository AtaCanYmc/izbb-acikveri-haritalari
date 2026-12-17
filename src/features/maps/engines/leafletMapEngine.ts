import L from 'leaflet';
import {isValidCoordinate} from '../utils/mapPointBuilders.ts';
import type {GeoBounds} from '../utils/viewportBounds.ts';
import {
    clampZoom,
    isValidGeoBounds,
    type GeoJSONLayerSpec,
    type MapEngine,
} from './mapEngine.ts';

export interface LeafletMapLike {
    addLayer(layer: L.Layer): unknown;
    removeLayer(layer: L.Layer): unknown;
    setView(center: [number, number], zoom: number, options?: { animate?: boolean }): unknown;
    fitBounds(bounds: [[number, number], [number, number]], options?: { padding?: [number, number] }): unknown;
}

const buildLeafletLayerGroup = (spec: GeoJSONLayerSpec): L.LayerGroup => {
    const group = L.layerGroup();

    if (spec.kind === 'heatmap') {
        for (const feature of spec.data.features) {
            if (feature.geometry.type !== 'Point') continue;
            const [lng, lat] = feature.geometry.coordinates;
            if (!isValidCoordinate(lat, lng)) continue;
            const intensity = typeof feature.properties?.intensity === 'number' ? feature.properties.intensity : 0.4;
            const color = intensity > 0.7 ? '#ef4444' : intensity > 0.4 ? '#f97316' : '#0ea5e9';
            const radius = Math.round(14 + intensity * 26);
            L.circleMarker([lat, lng], {
                radius,
                color: 'transparent',
                fillColor: color,
                fillOpacity: 0.22 + intensity * 0.35,
                interactive: false,
            }).addTo(group);
        }
        return group;
    }

    if (spec.kind === 'circle') {
        for (const feature of spec.data.features) {
            if (feature.geometry.type !== 'Point') continue;
            const [lng, lat] = feature.geometry.coordinates;
            if (!isValidCoordinate(lat, lng)) continue;
            L.circle([lat, lng], {
                radius: spec.style?.radiusMeters ?? 1000,
                color: spec.style?.color ?? '#0284c7',
                weight: spec.style?.weight ?? 2,
                dashArray: spec.style?.dashArray,
                fillColor: spec.style?.fillColor ?? '#38bdf8',
                fillOpacity: spec.style?.fillOpacity ?? 0.08,
                interactive: false,
            }).addTo(group);
        }
        return group;
    }

    if (spec.kind === 'polyline') {
        for (const feature of spec.data.features) {
            if (feature.geometry.type !== 'LineString') continue;
            const coords = feature.geometry.coordinates
                .filter(([lng, lat]) => isValidCoordinate(lat, lng))
                .map(([lng, lat]): [number, number] => [lat, lng]);
            if (coords.length < 2) continue;

            const polyline = L.polyline(coords, {
                color: spec.style?.color ?? '#6d28d9',
                weight: spec.style?.weight ?? 3,
                opacity: spec.style?.opacity ?? 0.9,
                dashArray: spec.style?.dashArray,
            });
            if (spec.style?.label) {
                polyline.bindTooltip(spec.style.label, {
                    permanent: Boolean(spec.style.permanentLabel),
                    sticky: !spec.style.permanentLabel,
                    direction: 'center',
                });
            }
            polyline.addTo(group);
        }
        return group;
    }

    // Default: 'points'
    for (const feature of spec.data.features) {
        if (feature.geometry.type !== 'Point') continue;
        const [lng, lat] = feature.geometry.coordinates;
        if (!isValidCoordinate(lat, lng)) continue;
        L.circleMarker([lat, lng], {
            radius: 6,
            color: spec.style?.color ?? '#0369a1',
            fillColor: spec.style?.fillColor ?? '#0ea5e9',
            fillOpacity: spec.style?.fillOpacity ?? 0.85,
            weight: spec.style?.weight ?? 2,
        }).addTo(group);
    }

    return group;
};

export const createLeafletMapEngine = (map: LeafletMapLike): MapEngine => {
    const layers = new Map<string, L.LayerGroup>();

    const removeLayer = (id: string): void => {
        const existing = layers.get(id);
        if (!existing) return;
        map.removeLayer(existing);
        layers.delete(id);
    };

    const addLayer = (spec: GeoJSONLayerSpec): void => {
        if (!spec.id) return;
        removeLayer(spec.id);
        const group = buildLeafletLayerGroup(spec);
        map.addLayer(group);
        layers.set(spec.id, group);
    };

    const setView = (center: [number, number], zoom: number, animate = true): void => {
        if (!isValidCoordinate(center[0], center[1])) return;
        map.setView(center, clampZoom(zoom), {animate});
    };

    const fitBounds = (bounds: GeoBounds, paddingPx = 24): void => {
        if (!isValidGeoBounds(bounds)) return;
        const pad = Math.max(0, paddingPx);
        map.fitBounds(
            [
                [bounds.south, bounds.west],
                [bounds.north, bounds.east],
            ],
            {padding: [pad, pad]},
        );
    };

    const destroy = (): void => {
        for (const id of Array.from(layers.keys())) {
            removeLayer(id);
        }
    };

    return {
        kind: 'leaflet',
        addLayer,
        removeLayer,
        hasLayer: (id) => layers.has(id),
        listLayerIds: () => Array.from(layers.keys()),
        setView,
        fitBounds,
        destroy,
    };
};
