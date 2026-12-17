import {memo, useEffect, useRef, type MutableRefObject} from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import type {MapPoint} from '../types/mapData.ts';
import type {MultiStopRouteSummary} from '../domain/routePlanner.ts';
import {buildRouteLayerSpec, type MapEngine} from '../engines/mapEngine.ts';
import {createMapLibreMapEngine, type MapLibreMapLike} from '../engines/mapLibreMapEngine.ts';
import {DEFAULT_MARKER_COLOR} from '../../../components/map/mapIcons.tsx';
import {computePointsBounds} from '../utils/viewportBounds.ts';
import type {MapViewState} from '../utils/mapViewUrl.ts';

/** Captures the current vector map as a PNG data URL. */
export type VectorMapSnapshot = () => Promise<string>;

interface VectorMapViewProps {
    points: MapPoint[];
    selectedPoint: MapPoint | null;
    onMarkerClick: (point: MapPoint) => void;
    routeSummary?: MultiStopRouteSummary | null;
    isDarkMode?: boolean;
    /** Category accent for points and cluster rings, as in the raster view. */
    markerColor?: string;
    /** Identifies the dataset; the camera fits to the data once per key. */
    dataKey?: string;
    /** Camera to open on. When set, the first fit-to-data is skipped. */
    initialView?: MapViewState | null;
    onViewChange?: (view: MapViewState) => void;
    /** Filled with a function that exports the map as PNG while mounted. */
    snapshotRef?: MutableRefObject<VectorMapSnapshot | null>;
}

// MapLibre 6 loads its worker from a file next to its own module. Once bundled that
// file is not emitted, so the worker failed to load and no GeoJSON or vector tile
// was ever drawn. Point MapLibre at the copy Vite emits.
maplibregl.setWorkerUrl(maplibreWorkerUrl);

const IZMIR_LNG_LAT: [number, number] = [27.1428, 38.4237];
const VECTOR_STYLE_LIGHT = 'https://tiles.openfreemap.org/styles/liberty';
const VECTOR_STYLE_DARK = 'https://tiles.openfreemap.org/styles/dark';
const POINTS_SOURCE = 'open-data-points';
const SELECTED_SOURCE = 'open-data-selected';
const FIT_PADDING = 48;

/** Cluster bubble fill: the surface colour of the active theme. */
const isDarkModeColor = (isDark: boolean): string => (isDark ? '#111a2b' : '#ffffff');

const styleUrlFor = (isDarkMode: boolean) => (isDarkMode ? VECTOR_STYLE_DARK : VECTOR_STYLE_LIGHT);

const buildPointsGeoJson = (points: MapPoint[]): GeoJSON.FeatureCollection<GeoJSON.Point> => ({
    type: 'FeatureCollection',
    features: points.map((p) => ({
        type: 'Feature',
        geometry: {type: 'Point', coordinates: [p.longitude, p.latitude]},
        properties: {id: p.id, title: p.title},
    })),
});

const buildSelectedGeoJson = (point: MapPoint | null): GeoJSON.FeatureCollection<GeoJSON.Point> =>
    buildPointsGeoJson(point ? [point] : []);

/** Fits the camera to the points; returns false when there is nothing to fit. */
const fitToPoints = (map: maplibregl.Map, points: MapPoint[]): boolean => {
    const bounds = computePointsBounds(points);
    if (!bounds) return false;
    if (bounds.north === bounds.south && bounds.east === bounds.west) {
        map.jumpTo({center: [bounds.east, bounds.north], zoom: 15});
        return true;
    }
    map.fitBounds([[bounds.west, bounds.south], [bounds.east, bounds.north]], {padding: FIT_PADDING, maxZoom: 16, duration: 0});
    return true;
};

interface LayerState {
    points: MapPoint[];
    selected: MapPoint | null;
    route: MultiStopRouteSummary | null;
    color: string;
    isDark: boolean;
    engine: MapEngine | null;
}

/** Adds the data layers to the current style. Runs on load and after every style swap. */
const installLayers = (map: maplibregl.Map, layerState: LayerState): void => {
    const color = layerState.color;
    if (!map.getSource(POINTS_SOURCE)) {
        map.addSource(POINTS_SOURCE, {
            type: 'geojson',
            data: buildPointsGeoJson(layerState.points),
            cluster: true,
            clusterMaxZoom: 14,
            clusterRadius: 50,
        });
        map.addLayer({
            id: 'clusters',
            type: 'circle',
            source: POINTS_SOURCE,
            filter: ['has', 'point_count'],
            paint: {
                'circle-color': isDarkModeColor(layerState.isDark),
                'circle-radius': ['step', ['get', 'point_count'], 16, 20, 20, 100, 26],
                'circle-stroke-width': 3,
                'circle-stroke-color': color,
            },
        });
        map.addLayer({
            id: 'unclustered-point',
            type: 'circle',
            source: POINTS_SOURCE,
            filter: ['!', ['has', 'point_count']],
            paint: {
                'circle-color': color,
                'circle-radius': 7,
                'circle-stroke-width': 2,
                'circle-stroke-color': '#ffffff',
            },
        });
        // Last, and guarded: a symbol layer needs the style's glyphs, and a style
        // without them must not take the point layers down with it.
        try {
            map.addLayer({
                id: 'cluster-count',
                type: 'symbol',
                source: POINTS_SOURCE,
                filter: ['has', 'point_count'],
                layout: {'text-field': '{point_count_abbreviated}', 'text-size': 12},
                paint: {'text-color': layerState.isDark ? '#e2e8f0' : '#0f172a'},
            });
        } catch (error) {
            console.warn('Küme sayıları çizilemedi:', error);
        }
    }
    if (!map.getSource(SELECTED_SOURCE)) {
        map.addSource(SELECTED_SOURCE, {type: 'geojson', data: buildSelectedGeoJson(layerState.selected)});
        map.addLayer({
            id: 'selected-point',
            type: 'circle',
            source: SELECTED_SOURCE,
            paint: {
                'circle-color': color,
                'circle-radius': 11,
                'circle-stroke-width': 4,
                'circle-stroke-color': '#f59e0b',
            },
        });
    }
    const routeSpec = layerState.route ? buildRouteLayerSpec(layerState.route) : null;
    if (routeSpec) {
        layerState.engine?.addLayer(routeSpec);
    }
};

export const VectorMapView = memo(({
    points,
    selectedPoint,
    onMarkerClick,
    routeSummary = null,
    isDarkMode = false,
    markerColor = DEFAULT_MARKER_COLOR,
    dataKey,
    initialView = null,
    onViewChange,
    snapshotRef,
}: VectorMapViewProps) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<maplibregl.Map | null>(null);
    const engineRef = useRef<MapEngine | null>(null);

    // Latest props for map event handlers, which are bound once.
    const pointsRef = useRef<MapPoint[]>(points);
    const selectedRef = useRef<MapPoint | null>(selectedPoint);
    const routeRef = useRef<MultiStopRouteSummary | null>(routeSummary);
    const colorRef = useRef(markerColor);
    const onMarkerClickRef = useRef(onMarkerClick);
    const onViewChangeRef = useRef(onViewChange);
    const fittedKeyRef = useRef<string | null>(initialView ? (dataKey ?? '__default__') : null);
    const dataKeyRef = useRef(dataKey);
    const initialViewRef = useRef(initialView);
    const initialDarkRef = useRef(isDarkMode);
    const appliedDarkRef = useRef(isDarkMode);

    useEffect(() => {
        pointsRef.current = points;
        selectedRef.current = selectedPoint;
        routeRef.current = routeSummary;
        colorRef.current = markerColor;
        onMarkerClickRef.current = onMarkerClick;
        onViewChangeRef.current = onViewChange;
        dataKeyRef.current = dataKey;
    });

    // Create the map once. Theme changes swap the style instead of remounting.
    useEffect(() => {
        if (!containerRef.current) return;
        const opening = initialViewRef.current;
        const map = new maplibregl.Map({
            container: containerRef.current,
            style: styleUrlFor(initialDarkRef.current),
            center: opening ? [opening.lng, opening.lat] : IZMIR_LNG_LAT,
            zoom: opening?.zoom ?? 11,
        });
        map.addControl(new maplibregl.NavigationControl(), 'top-right');
        mapRef.current = map;
        engineRef.current = createMapLibreMapEngine(map as unknown as MapLibreMapLike);

        map.on('style.load', () => {
            installLayers(map, {
                points: pointsRef.current,
                selected: selectedRef.current,
                route: routeRef.current,
                color: colorRef.current,
                isDark: appliedDarkRef.current,
                engine: engineRef.current,
            });
            const key = dataKeyRef.current ?? '__default__';
            if (fittedKeyRef.current !== key && fitToPoints(map, pointsRef.current)) {
                fittedKeyRef.current = key;
            }
        });

        map.on('click', 'unclustered-point', (e: maplibregl.MapLayerMouseEvent) => {
            const id = e.features?.[0]?.properties?.id;
            const match = id ? pointsRef.current.find((p) => p.id === id) : undefined;
            if (match) {
                onMarkerClickRef.current(match);
            }
        });

        map.on('click', 'clusters', async (e: maplibregl.MapLayerMouseEvent) => {
            const feature = e.features?.[0];
            const clusterId = feature?.properties?.cluster_id;
            const source = map.getSource(POINTS_SOURCE) as maplibregl.GeoJSONSource | undefined;
            if (clusterId === undefined || !source || feature?.geometry.type !== 'Point') return;
            try {
                const zoom = await source.getClusterExpansionZoom(clusterId);
                map.easeTo({center: feature.geometry.coordinates as [number, number], zoom});
            } catch {
                // cluster vanished during a data update
            }
        });

        for (const layer of ['unclustered-point', 'clusters']) {
            map.on('mouseenter', layer, () => {
                map.getCanvas().style.cursor = 'pointer';
            });
            map.on('mouseleave', layer, () => {
                map.getCanvas().style.cursor = '';
            });
        }

        map.on('moveend', () => {
            const center = map.getCenter();
            onViewChangeRef.current?.({lat: center.lat, lng: center.lng, zoom: map.getZoom()});
        });

        return () => {
            engineRef.current?.destroy();
            engineRef.current = null;
            map.remove();
            mapRef.current = null;
        };
    }, []);

    // Theme: swap the style and keep the camera; layers come back on style.load.
    useEffect(() => {
        const map = mapRef.current;
        if (!map || appliedDarkRef.current === isDarkMode) return;
        appliedDarkRef.current = isDarkMode;
        // diff: false forces a full reload so style.load fires and the data layers are re-added.
        map.setStyle(styleUrlFor(isDarkMode), {diff: false});
    }, [isDarkMode]);

    // Data and dataset changes.
    useEffect(() => {
        const map = mapRef.current;
        if (!map || !map.isStyleLoaded()) return;
        (map.getSource(POINTS_SOURCE) as maplibregl.GeoJSONSource | undefined)?.setData(buildPointsGeoJson(points));
        const key = dataKey ?? '__default__';
        if (fittedKeyRef.current !== key && fitToPoints(map, points)) {
            fittedKeyRef.current = key;
        }
    }, [points, dataKey]);

    // Category colour.
    useEffect(() => {
        const map = mapRef.current;
        if (!map || !map.isStyleLoaded()) return;
        if (map.getLayer('unclustered-point')) map.setPaintProperty('unclustered-point', 'circle-color', markerColor);
        if (map.getLayer('clusters')) map.setPaintProperty('clusters', 'circle-stroke-color', markerColor);
        if (map.getLayer('selected-point')) map.setPaintProperty('selected-point', 'circle-color', markerColor);
    }, [markerColor]);

    // Route overlay.
    useEffect(() => {
        const engine = engineRef.current;
        if (!engine || !mapRef.current?.isStyleLoaded()) return;
        const routeSpec = routeSummary ? buildRouteLayerSpec(routeSummary) : null;
        if (routeSpec) {
            engine.addLayer(routeSpec);
        } else {
            engine.removeLayer('overlay-multi-stop-route');
        }
    }, [routeSummary]);

    // Selection: highlight and fly to it.
    useEffect(() => {
        const map = mapRef.current;
        if (map?.isStyleLoaded()) {
            (map.getSource(SELECTED_SOURCE) as maplibregl.GeoJSONSource | undefined)?.setData(buildSelectedGeoJson(selectedPoint));
        }
        if (selectedPoint) {
            engineRef.current?.setView([selectedPoint.latitude, selectedPoint.longitude], 15, true);
        }
    }, [selectedPoint]);

    // PNG export: read the canvas right after a fresh frame is drawn.
    useEffect(() => {
        if (!snapshotRef) return;
        snapshotRef.current = () => new Promise<string>((resolve, reject) => {
            const map = mapRef.current;
            if (!map) {
                reject(new Error('Vektör harita hazır değil'));
                return;
            }
            map.once('render', () => {
                try {
                    resolve(map.getCanvas().toDataURL('image/png'));
                } catch (error) {
                    reject(error instanceof Error ? error : new Error(String(error)));
                }
            });
            map.triggerRepaint();
        });
        return () => {
            snapshotRef.current = null;
        };
    }, [snapshotRef]);

    return (
        <div
            ref={containerRef}
            role="region"
            aria-label="Vektör harita görünümü (MapLibre GL)"
            className="h-full w-full relative z-0"
        />
    );
});
