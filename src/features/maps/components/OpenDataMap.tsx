import {memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {MapContainer, Marker, Popup, TileLayer, useMap} from 'react-leaflet';
import toast from 'react-hot-toast';
import {LocateFixed, Maximize2, Minus, Plus} from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import 'leaflet.markercluster';
import {createClusterIcon, DEFAULT_MARKER_COLOR, getMapIcon, userIcon} from '../../../components/map/mapIcons.tsx';
import type {MapPoint} from '../types/mapData.ts';
import type {MultiStopRouteSummary} from '../domain/routePlanner.ts';
import {
    buildHeatmapLayerSpec,
    buildMeasurementLayerSpec,
    buildNearbyRadiusLayerSpec,
    buildRouteLayerSpec,
} from '../engines/mapEngine.ts';
import {createLeafletMapEngine} from '../engines/leafletMapEngine.ts';
import {computeHeatmapCells, type PointDistanceMeasurement} from '../utils/geospatial.ts';
import {detectInitialMapRenderPreset, type MapRenderPreset} from '../utils/mapPerformance.ts';
import {getTileLayerConfig} from '../utils/mapTileConfig.ts';
import {
    clusterPointsInGrid,
    computePointsBounds,
    filterPointsByBounds,
    type ClusterBucket,
    type GeoBounds,
} from '../utils/viewportBounds.ts';
import type {ClusterWorkerRequest, ClusterWorkerResponse} from '../workers/clusterWorker.ts';
import type {MapViewState} from '../utils/mapViewUrl.ts';

const IZMIR_CENTER: [number, number] = [38.4237, 27.1428];

interface OpenDataMapProps {
    points: MapPoint[];
    selectedPoint: MapPoint | null;
    onMarkerClick: (point: MapPoint) => void;
    onUserLocationChange?: (location: [number, number]) => void;
    onViewportBoundsChange?: (bounds: GeoBounds) => void;
    showHeatmap?: boolean;
    nearbyRadiusKm?: number | null;
    measurement?: PointDistanceMeasurement | null;
    routeSummary?: MultiStopRouteSummary | null;
    isDarkMode?: boolean;
    /** Category accent used for markers and cluster rings. */
    markerColor?: string;
    /** Identifies the dataset; the camera fits to the data once per key. */
    dataKey?: string;
    /** Camera to open on (from the URL). When set, the first fit-to-data is skipped. */
    initialView?: MapViewState | null;
    /** Called after the camera settles (pan or zoom). */
    onViewChange?: (view: MapViewState) => void;
}

/**
 * On phones the detail sheet covers the lower half of the map, so the camera
 * centres a little below the feature to keep it visible in the upper half.
 */
const centerAboveBottomSheet = (map: L.Map, latLng: [number, number], zoom: number): L.LatLng => {
    const target = L.latLng(latLng);
    if (typeof window === 'undefined' || window.matchMedia?.('(min-width: 768px)').matches !== false) {
        return target;
    }
    const projected = map.project(target, zoom).add([0, map.getSize().y * 0.25]);
    return map.unproject(projected, zoom);
};

const MapResizer = memo(({selectedPoint, preset}: { selectedPoint: MapPoint | null; preset: MapRenderPreset }) => {
    const map = useMap();

    useEffect(() => {
        const timerId = window.setTimeout(() => {
            map.invalidateSize();
        }, 100);
        return () => window.clearTimeout(timerId);
    }, [map]);

    useEffect(() => {
        if (!selectedPoint) {
            return;
        }

        const target = centerAboveBottomSheet(map, [selectedPoint.latitude, selectedPoint.longitude], 15);
        if (preset.animateFlyTo) {
            map.flyTo(target, 15, {
                animate: true,
                duration: preset.flyToDuration,
            });
        } else {
            map.setView(target, 15, {animate: false});
        }
    }, [map, selectedPoint, preset]);

    return null;
});

const toLeafletBounds = (bounds: GeoBounds) =>
    L.latLngBounds([bounds.south, bounds.west], [bounds.north, bounds.east]);

const FIT_PADDING_TOP_LEFT: L.PointExpression = [48, 88];
const FIT_PADDING_BOTTOM_RIGHT: L.PointExpression = [64, 48];

const fitMapToPoints = (map: L.Map, points: MapPoint[], animate: boolean) => {
    const bounds = computePointsBounds(points);
    if (!bounds) {
        return false;
    }
    map.fitBounds(toLeafletBounds(bounds), {
        paddingTopLeft: FIT_PADDING_TOP_LEFT,
        paddingBottomRight: FIT_PADDING_BOTTOM_RIGHT,
        maxZoom: 15,
        animate,
    });
    return true;
};

/** Fits the camera to the dataset once per dataKey, when its first points arrive. */
const FitToDataOnLoad = memo(({points, dataKey, preset, skipFirstFit = false}: {
    points: MapPoint[];
    dataKey?: string;
    preset: MapRenderPreset;
    /** The first dataset keeps the camera it opened with (a shared URL view). */
    skipFirstFit?: boolean;
}) => {
    const map = useMap();
    const fittedKeyRef = useRef<string | null>(skipFirstFit ? (dataKey ?? '__default__') : null);

    useEffect(() => {
        const key = dataKey ?? '__default__';
        if (fittedKeyRef.current === key || points.length === 0) {
            return;
        }
        if (fitMapToPoints(map, points, preset.animateFlyTo)) {
            fittedKeyRef.current = key;
        }
    }, [map, points, dataKey, preset]);

    return null;
});

/** Reports the camera after each pan or zoom, and stops animations before unmount. */
const ViewChangeReporter = ({onViewChange}: { onViewChange?: (view: MapViewState) => void }) => {
    const map = useMap();
    const onViewChangeRef = useRef(onViewChange);

    useEffect(() => {
        onViewChangeRef.current = onViewChange;
    }, [onViewChange]);

    useEffect(() => {
        const report = () => {
            const center = map.getCenter();
            onViewChangeRef.current?.({lat: center.lat, lng: center.lng, zoom: map.getZoom()});
        };
        map.on('moveend', report);
        return () => {
            map.off('moveend', report);
        };
    }, [map]);

    // Layout-effect cleanup runs before MapContainer's own cleanup removes the map.
    // Stopping a running fly/zoom animation here keeps its next frame from reading
    // a removed pane (_leaflet_pos error), e.g. when switching to the vector view
    // right after load.
    useLayoutEffect(() => () => {
        map.stop();
    }, [map]);

    return null;
};

const CONTROL_BUTTON_CLASS =
    'flex h-10 w-10 items-center justify-center text-fg-muted transition-colors duration-(--dur-fast) hover:bg-surface-2 hover:text-fg disabled:opacity-40 disabled:hover:bg-transparent';

/** Single grouped control stack on the map's right edge: zoom, locate, fit to data. */
const MapControls = memo(({
    points,
    userLocation,
    onRequestLocation,
    preset,
}: {
    points: MapPoint[];
    userLocation: [number, number] | null;
    onRequestLocation: () => Promise<[number, number] | null>;
    preset: MapRenderPreset;
}) => {
    const map = useMap();
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [isLocating, setIsLocating] = useState(false);

    useEffect(() => {
        const element = containerRef.current;
        if (!element) {
            return;
        }
        L.DomEvent.disableClickPropagation(element);
        L.DomEvent.disableScrollPropagation(element);
    }, []);

    const flyTo = (target: [number, number]) => {
        if (preset.animateFlyTo) {
            map.flyTo(target, 15, {duration: preset.flyToDuration});
        } else {
            map.setView(target, 15, {animate: false});
        }
    };

    const handleLocate = async () => {
        if (userLocation) {
            flyTo(userLocation);
            return;
        }
        setIsLocating(true);
        const location = await onRequestLocation();
        setIsLocating(false);
        if (location) {
            flyTo(location);
        } else {
            toast.error('Konumunuz alınamadı. Tarayıcı konum iznini kontrol edin.', {id: 'locate-error'});
        }
    };

    return (
        <div className="leaflet-top leaflet-right">
            <div
                ref={containerRef}
                className="leaflet-control !mr-3 !mt-[72px] md:!mt-3 flex flex-col overflow-hidden rounded-card border border-line bg-surface-raised shadow-e2 divide-y divide-line"
                role="group"
                aria-label="Harita kontrolleri"
            >
                <button type="button" className={CONTROL_BUTTON_CLASS} onClick={() => map.zoomIn()} aria-label="Yakınlaştır" title="Yakınlaştır">
                    <Plus size={18} aria-hidden="true"/>
                </button>
                <button type="button" className={CONTROL_BUTTON_CLASS} onClick={() => map.zoomOut()} aria-label="Uzaklaştır" title="Uzaklaştır">
                    <Minus size={18} aria-hidden="true"/>
                </button>
                <button
                    type="button"
                    className={CONTROL_BUTTON_CLASS}
                    onClick={() => fitMapToPoints(map, points, preset.animateFlyTo)}
                    disabled={points.length === 0}
                    aria-label="Tüm noktaları göster"
                    title="Tüm noktaları göster"
                >
                    <Maximize2 size={16} aria-hidden="true"/>
                </button>
                <button
                    type="button"
                    className={CONTROL_BUTTON_CLASS}
                    onClick={() => void handleLocate()}
                    aria-label="Konumuma git"
                    title="Konumuma git"
                    aria-busy={isLocating}
                >
                    <LocateFixed size={17} aria-hidden="true" className={clsxLocate(userLocation, isLocating)}/>
                </button>
            </div>
        </div>
    );
});

const clsxLocate = (userLocation: [number, number] | null, isLocating: boolean) => {
    if (isLocating) return 'animate-pulse text-accent-fg';
    return userLocation ? 'text-accent-fg' : '';
};

const UserLocationMarker = memo(({userLocation}: { userLocation: [number, number] | null }) => {
    if (!userLocation) {
        return null;
    }

    return (
        <Marker position={userLocation} icon={userIcon}>
            <Popup>Buradasınız</Popup>
        </Marker>
    );
});

const readCurrentPosition = () =>
    new Promise<[number, number] | null>((resolve) => {
        if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
            resolve(null);
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (position) => resolve([position.coords.latitude, position.coords.longitude]),
            () => resolve(null),
            {enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000},
        );
    });

const useUserLocation = () => {
    const [userLocation, setUserLocation] = useState<[number, number] | null>(null);

    useEffect(() => {
        let isActive = true;
        // Geolocation errors are surfaced by useLocationPermission.
        void readCurrentPosition().then((location) => {
            if (isActive && location) {
                setUserLocation(location);
            }
        });
        return () => {
            isActive = false;
        };
    }, []);

    const requestLocation = useCallback(async () => {
        const location = await readCurrentPosition();
        if (location) {
            setUserLocation(location);
        }
        return location;
    }, []);

    return {userLocation, requestLocation};
};

type LeafletWithCluster = typeof L & {
    markerClusterGroup?: (options?: Record<string, unknown>) => L.FeatureGroup;
};

const readMapViewport = (map: L.Map): { bounds: GeoBounds; zoom: number } => {
    const b = map.getBounds();
    return {
        bounds: {
            north: b.getNorth(),
            south: b.getSouth(),
            east: b.getEast(),
            west: b.getWest(),
        },
        zoom: map.getZoom(),
    };
};

const SpatialOverlays = memo(({
    points,
    showHeatmap,
    userLocation,
    nearbyRadiusKm,
    measurement,
    routeSummary,
}: {
    points: MapPoint[];
    showHeatmap: boolean;
    userLocation: [number, number] | null;
    nearbyRadiusKm: number | null;
    measurement: PointDistanceMeasurement | null;
    routeSummary: MultiStopRouteSummary | null;
}) => {
    const map = useMap();
    const [zoom, setZoom] = useState(() => map.getZoom());
    const engine = useMemo(() => createLeafletMapEngine(map), [map]);

    useEffect(() => {
        const onZoom = () => setZoom(map.getZoom());
        map.on('zoomend', onZoom);
        return () => {
            map.off('zoomend', onZoom);
            engine.destroy();
        };
    }, [map, engine]);

    useEffect(() => {
        if (showHeatmap && points.length > 0) {
            engine.addLayer(buildHeatmapLayerSpec(computeHeatmapCells(points, zoom)));
        } else {
            engine.removeLayer('overlay-heatmap');
        }

        const radiusSpec =
            nearbyRadiusKm && nearbyRadiusKm > 0 && userLocation
                ? buildNearbyRadiusLayerSpec(userLocation, nearbyRadiusKm)
                : null;
        if (radiusSpec) {
            engine.addLayer(radiusSpec);
        } else {
            engine.removeLayer('overlay-nearby-radius');
        }

        if (measurement) {
            engine.addLayer(buildMeasurementLayerSpec(measurement));
        } else {
            engine.removeLayer('overlay-measurement');
        }

        const routeSpec = routeSummary ? buildRouteLayerSpec(routeSummary) : null;
        if (routeSpec) {
            engine.addLayer(routeSpec);
        } else {
            engine.removeLayer('overlay-multi-stop-route');
        }
    }, [engine, points, showHeatmap, zoom, userLocation, nearbyRadiusKm, measurement, routeSummary]);

    return null;
});

const ClusteredMarkers = memo(({
    points,
    selectedPoint,
    onMarkerClick,
    onViewportBoundsChange,
    preset,
    markerColor,
}: {
    points: MapPoint[];
    selectedPoint: MapPoint | null;
    onMarkerClick: (point: MapPoint) => void;
    onViewportBoundsChange?: (bounds: GeoBounds) => void;
    preset: MapRenderPreset;
    markerColor: string;
}) => {
    const map = useMap();
    const useWorkerMode = points.length > preset.workerClusterThreshold;

    const [viewport, setViewport] = useState<{ bounds: GeoBounds; zoom: number }>(() => readMapViewport(map));
    const [workerClusters, setWorkerClusters] = useState<ClusterBucket[]>([]);
    const workerRef = useRef<Worker | null>(null);
    const workerRequestIdRef = useRef(0);
    const onMarkerClickRef = useRef(onMarkerClick);
    const selectedPointIdRef = useRef<string | null>(selectedPoint?.id ?? null);
    const markerColorRef = useRef(markerColor);

    useEffect(() => {
        onMarkerClickRef.current = onMarkerClick;
    }, [onMarkerClick]);

    useEffect(() => {
        selectedPointIdRef.current = selectedPoint?.id ?? null;
    }, [selectedPoint]);

    const [clusterGroup] = useState<L.FeatureGroup>(() => {
        const leaflet = L as LeafletWithCluster;
        if (leaflet.markerClusterGroup) {
            return leaflet.markerClusterGroup({
                iconCreateFunction: (cluster: { getChildCount: () => number }) =>
                    createClusterIcon(cluster.getChildCount(), markerColorRef.current),
                showCoverageOnHover: false,
                spiderfyOnMaxZoom: true,
                maxClusterRadius: preset.maxClusterRadius,
                disableClusteringAtZoom: preset.disableClusteringAtZoom,
                chunkedLoading: preset.chunkedLoading,
            });
        }
        return L.featureGroup();
    });
    const [workerLayer] = useState<L.LayerGroup>(() => L.layerGroup());
    const markersByIdRef = useRef<Map<string, { marker: L.Marker; type: string }>>(new Map());

    useEffect(() => {
        markerColorRef.current = markerColor;
    }, [markerColor]);
    const previousSelectedIdRef = useRef<string | null>(null);

    const onViewportBoundsChangeRef = useRef(onViewportBoundsChange);
    useEffect(() => {
        onViewportBoundsChangeRef.current = onViewportBoundsChange;
    }, [onViewportBoundsChange]);

    const syncViewport = useCallback(() => {
        const next = readMapViewport(map);
        setViewport(next);
        onViewportBoundsChangeRef.current?.(next.bounds);
    }, [map]);

    useEffect(() => {
        onViewportBoundsChangeRef.current?.(viewport.bounds);
        // Report initial bounds once on mount
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        map.on('moveend zoomend', syncViewport);
        return () => {
            map.off('moveend zoomend', syncViewport);
        };
    }, [map, syncViewport]);

    useEffect(() => {
        const activeLayer = useWorkerMode ? workerLayer : clusterGroup;
        map.addLayer(activeLayer);

        return () => {
            map.removeLayer(activeLayer);
        };
    }, [map, clusterGroup, workerLayer, useWorkerMode]);

    // Manage WebWorker lifecycle for heavy datasets
    useEffect(() => {
        if (!useWorkerMode) {
            return;
        }

        if (typeof Worker === 'undefined') {
            return;
        }

        const worker = new Worker(new URL('../workers/clusterWorker.ts', import.meta.url), {
            type: 'module',
        });
        workerRef.current = worker;

        worker.onmessage = (event: MessageEvent<ClusterWorkerResponse>) => {
            if (event.data.requestId === workerRequestIdRef.current) {
                setWorkerClusters(event.data.clusters);
            }
        };

        return () => {
            worker.terminate();
            workerRef.current = null;
        };
    }, [useWorkerMode]);

    const hasWorkerSupport = typeof Worker !== 'undefined';

    useEffect(() => {
        if (!useWorkerMode || !hasWorkerSupport || !workerRef.current) {
            return;
        }

        const requestId = ++workerRequestIdRef.current;
        const payload: ClusterWorkerRequest = {
            requestId,
            points,
            bounds: viewport.bounds,
            zoom: viewport.zoom,
        };
        workerRef.current.postMessage(payload);
    }, [useWorkerMode, hasWorkerSupport, points, viewport]);

    const activeWorkerClusters = useMemo(() => {
        if (!useWorkerMode) {
            return [];
        }
        if (hasWorkerSupport) {
            return workerClusters;
        }
        const visible = filterPointsByBounds(points, viewport.bounds);
        return clusterPointsInGrid(visible, viewport.zoom);
    }, [useWorkerMode, hasWorkerSupport, workerClusters, points, viewport]);

    // Viewport-bounded points for standard mode (avoids rebuilding on marker select)
    const visiblePoints = useMemo(() => {
        if (useWorkerMode) {
            return [];
        }
        return filterPointsByBounds(points, viewport.bounds);
    }, [useWorkerMode, points, viewport.bounds]);

    // Render standard Leaflet MarkerCluster markers (viewport-bounded)
    useEffect(() => {
        if (useWorkerMode) {
            return;
        }

        clusterGroup.clearLayers();
        const markersMap = new Map<string, { marker: L.Marker; type: string }>();
        const activeSelectedId = selectedPointIdRef.current;

        visiblePoints.forEach((point) => {
            const isSelected = activeSelectedId === point.id;
            const icon = getMapIcon(point.type, isSelected, markerColor);
            const marker = L.marker([point.latitude, point.longitude], {
                icon,
                title: point.title,
                alt: point.title,
                keyboard: true,
                riseOnHover: true,
            });

            marker.on('click', () => {
                onMarkerClickRef.current(point);
            });

            markersMap.set(point.id, {marker, type: point.type});
            clusterGroup.addLayer(marker);
        });

        markersByIdRef.current = markersMap;
        previousSelectedIdRef.current = activeSelectedId;
    }, [useWorkerMode, visiblePoints, clusterGroup, markerColor]);

    // Render WebWorker-computed clusters for heavy datasets
    useEffect(() => {
        if (!useWorkerMode) {
            return;
        }

        workerLayer.clearLayers();
        const markersMap = new Map<string, { marker: L.Marker; type: string }>();
        const activeSelectedId = selectedPointIdRef.current;

        activeWorkerClusters.forEach((bucket) => {
            if (bucket.count > 1) {
                const clusterMarker = L.marker([bucket.latitude, bucket.longitude], {
                    icon: createClusterIcon(bucket.count, markerColor),
                    title: `${bucket.count} nokta, yakınlaştırmak için seçin`,
                    keyboard: true,
                });
                clusterMarker.on('click', () => {
                    const targetZoom = Math.min(16, map.getZoom() + 2);
                    if (preset.animateFlyTo) {
                        map.flyTo([bucket.latitude, bucket.longitude], targetZoom, {
                            animate: true,
                            duration: 0.6,
                        });
                    } else {
                        map.setView([bucket.latitude, bucket.longitude], targetZoom, {animate: false});
                    }
                });
                workerLayer.addLayer(clusterMarker);
                return;
            }

            const point = bucket.samplePoint;
            const isSelected = activeSelectedId === point.id;
            const marker = L.marker([point.latitude, point.longitude], {
                icon: getMapIcon(point.type, isSelected, markerColor),
                title: point.title,
                alt: point.title,
                keyboard: true,
                riseOnHover: true,
            });
            marker.on('click', () => {
                onMarkerClickRef.current(point);
            });
            markersMap.set(point.id, {marker, type: point.type});
            workerLayer.addLayer(marker);
        });

        markersByIdRef.current = markersMap;
        previousSelectedIdRef.current = activeSelectedId;
    }, [useWorkerMode, activeWorkerClusters, workerLayer, map, preset, markerColor]);

    useEffect(() => {
        const markersMap = markersByIdRef.current;
        const prevId = previousSelectedIdRef.current;
        const nextId = selectedPoint?.id ?? null;

        if (prevId && prevId !== nextId) {
            const prevEntry = markersMap.get(prevId);
            if (prevEntry) {
                prevEntry.marker.setIcon(getMapIcon(prevEntry.type, false, markerColorRef.current));
            }
        }

        if (nextId) {
            const nextEntry = markersMap.get(nextId);
            if (nextEntry) {
                nextEntry.marker.setIcon(getMapIcon(nextEntry.type, true, markerColorRef.current));
            }
        }

        previousSelectedIdRef.current = nextId;
    }, [selectedPoint]);

    return null;
});

export const OpenDataMap = memo(({
    points,
    selectedPoint,
    onMarkerClick,
    onUserLocationChange,
    onViewportBoundsChange,
    showHeatmap = false,
    nearbyRadiusKm = null,
    measurement = null,
    routeSummary = null,
    isDarkMode = false,
    markerColor = DEFAULT_MARKER_COLOR,
    dataKey,
    initialView = null,
    onViewChange,
}: OpenDataMapProps) => {
    // Read once: the container's initial camera cannot change after mount.
    const [openingView] = useState(initialView);
    const {userLocation, requestLocation} = useUserLocation();
    const [renderPreset] = useState<MapRenderPreset>(() => detectInitialMapRenderPreset());

    useEffect(() => {
        if (userLocation && onUserLocationChange) {
            onUserLocationChange(userLocation);
        }
    }, [userLocation, onUserLocationChange]);

    const cartoApiKey = import.meta.env.VITE_CARTO_API_KEY;
    const tileConfig = useMemo(() => getTileLayerConfig(cartoApiKey, isDarkMode), [cartoApiKey, isDarkMode]);

    return (
        <div className="h-full w-full relative z-0">
            <MapContainer
                center={openingView ? [openingView.lat, openingView.lng] : IZMIR_CENTER}
                zoom={openingView?.zoom ?? 11}
                style={{height: '100%', width: '100%'}}
                zoomControl={false}
                preferCanvas={renderPreset.isMobilePreset}
            >
                <TileLayer
                    url={tileConfig.url}
                    attribution={tileConfig.attribution}
                    maxZoom={tileConfig.maxZoom}
                />
                <MapResizer selectedPoint={selectedPoint} preset={renderPreset}/>
                <FitToDataOnLoad points={points} dataKey={dataKey} preset={renderPreset} skipFirstFit={Boolean(openingView)}/>
                <ViewChangeReporter onViewChange={onViewChange}/>
                <MapControls
                    points={points}
                    userLocation={userLocation}
                    onRequestLocation={requestLocation}
                    preset={renderPreset}
                />
                <SpatialOverlays
                    points={points}
                    showHeatmap={showHeatmap}
                    userLocation={userLocation}
                    nearbyRadiusKm={nearbyRadiusKm}
                    measurement={measurement}
                    routeSummary={routeSummary}
                />
                <ClusteredMarkers
                    points={points}
                    selectedPoint={selectedPoint}
                    onMarkerClick={onMarkerClick}
                    onViewportBoundsChange={onViewportBoundsChange}
                    preset={renderPreset}
                    markerColor={markerColor}
                />
                <UserLocationMarker userLocation={userLocation}/>
            </MapContainer>
        </div>
    );
});

