import {memo, useEffect, useRef} from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type {MapPoint} from '../types/mapData.ts';
import type {MultiStopRouteSummary} from '../domain/routePlanner.ts';

interface VectorMapViewProps {
    points: MapPoint[];
    selectedPoint: MapPoint | null;
    onMarkerClick: (point: MapPoint) => void;
    routeSummary?: MultiStopRouteSummary | null;
    isDarkMode?: boolean;
}

const IZMIR_LNG_LAT: [number, number] = [27.1428, 38.4237];
const VECTOR_STYLE_LIGHT = 'https://tiles.openfreemap.org/styles/liberty';
const VECTOR_STYLE_DARK = 'https://tiles.openfreemap.org/styles/dark';

const buildPointsGeoJson = (points: MapPoint[]): GeoJSON.FeatureCollection<GeoJSON.Point> => ({
    type: 'FeatureCollection',
    features: points.map((p) => ({
        type: 'Feature',
        geometry: {
            type: 'Point',
            coordinates: [p.longitude, p.latitude],
        },
        properties: {
            id: p.id,
            title: p.title,
        },
    })),
});

export const VectorMapView = memo(({
    points,
    selectedPoint,
    onMarkerClick,
    routeSummary = null,
    isDarkMode = false,
}: VectorMapViewProps) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<maplibregl.Map | null>(null);
    const pointsRef = useRef<MapPoint[]>(points);
    const onMarkerClickRef = useRef(onMarkerClick);

    useEffect(() => {
        pointsRef.current = points;
    }, [points]);

    useEffect(() => {
        onMarkerClickRef.current = onMarkerClick;
    }, [onMarkerClick]);

    useEffect(() => {
        if (!containerRef.current) return;

        const map = new maplibregl.Map({
            container: containerRef.current,
            style: isDarkMode ? VECTOR_STYLE_DARK : VECTOR_STYLE_LIGHT,
            center: IZMIR_LNG_LAT,
            zoom: 11,
        });

        map.addControl(new maplibregl.NavigationControl(), 'bottom-right');
        mapRef.current = map;

        const setupLayers = () => {
            if (!map.getSource('open-data-points')) {
                map.addSource('open-data-points', {
                    type: 'geojson',
                    data: buildPointsGeoJson(pointsRef.current),
                    cluster: true,
                    clusterMaxZoom: 14,
                    clusterRadius: 50,
                });

                map.addLayer({
                    id: 'clusters',
                    type: 'circle',
                    source: 'open-data-points',
                    filter: ['has', 'point_count'],
                    paint: {
                        'circle-color': '#0284c7',
                        'circle-radius': ['step', ['get', 'point_count'], 16, 20, 20, 100, 26],
                        'circle-stroke-width': 2,
                        'circle-stroke-color': '#ffffff',
                    },
                });

                map.addLayer({
                    id: 'cluster-count',
                    type: 'symbol',
                    source: 'open-data-points',
                    filter: ['has', 'point_count'],
                    layout: {
                        'text-field': '{point_count_abbreviated}',
                        'text-size': 11,
                    },
                    paint: {
                        'text-color': '#ffffff',
                    },
                });

                map.addLayer({
                    id: 'unclustered-point',
                    type: 'circle',
                    source: 'open-data-points',
                    filter: ['!', ['has', 'point_count']],
                    paint: {
                        'circle-color': '#0ea5e9',
                        'circle-radius': 7,
                        'circle-stroke-width': 2,
                        'circle-stroke-color': '#ffffff',
                    },
                });

                map.on('click', 'unclustered-point', (e: maplibregl.MapLayerMouseEvent) => {
                    const feature = e.features?.[0];
                    const id = feature?.properties?.id;
                    if (id) {
                        const match = pointsRef.current.find((p) => p.id === id);
                        if (match) {
                            onMarkerClickRef.current(match);
                        }
                    }
                });

                map.on('mouseenter', 'unclustered-point', () => {
                    map.getCanvas().style.cursor = 'pointer';
                });
                map.on('mouseleave', 'unclustered-point', () => {
                    map.getCanvas().style.cursor = '';
                });
            }

            if (!map.getSource('multi-stop-route')) {
                map.addSource('multi-stop-route', {
                    type: 'geojson',
                    data: {type: 'FeatureCollection', features: []},
                });
                map.addLayer({
                    id: 'multi-stop-route-line',
                    type: 'line',
                    source: 'multi-stop-route',
                    paint: {
                        'line-color': '#7c3aed',
                        'line-width': 4,
                        'line-dasharray': [2, 1.5],
                    },
                });
            }
        };

        map.on('load', setupLayers);

        return () => {
            map.remove();
            mapRef.current = null;
        };
    }, [isDarkMode]);

    useEffect(() => {
        const map = mapRef.current;
        if (!map || !map.isStyleLoaded()) return;
        const source = map.getSource('open-data-points') as maplibregl.GeoJSONSource | undefined;
        source?.setData(buildPointsGeoJson(points));
    }, [points]);

    useEffect(() => {
        const map = mapRef.current;
        if (!map || !map.isStyleLoaded()) return;
        const source = map.getSource('multi-stop-route') as maplibregl.GeoJSONSource | undefined;
        if (!source) return;

        if (routeSummary && routeSummary.polyline.length >= 2) {
            source.setData({
                type: 'FeatureCollection',
                features: [
                    {
                        type: 'Feature',
                        properties: {},
                        geometry: {
                            type: 'LineString',
                            coordinates: routeSummary.polyline.map(([lat, lng]) => [lng, lat]),
                        },
                    },
                ],
            });
        } else {
            source.setData({type: 'FeatureCollection', features: []});
        }
    }, [routeSummary]);

    useEffect(() => {
        const map = mapRef.current;
        if (!map || !selectedPoint) return;
        map.flyTo({
            center: [selectedPoint.longitude, selectedPoint.latitude],
            zoom: 15,
            duration: 900,
        });
    }, [selectedPoint]);

    return (
        <div
            ref={containerRef}
            aria-label="Vektör harita görünümü (MapLibre GL)"
            className="h-full w-full relative z-0 min-h-[100vh]"
        />
    );
});
