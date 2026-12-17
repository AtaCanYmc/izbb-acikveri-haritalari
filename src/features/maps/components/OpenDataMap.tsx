import {memo, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {MapContainer, Marker, Popup, TileLayer, useMap, ZoomControl} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import 'leaflet.markercluster';
import {getMapIcon, userIcon} from '../../../components/map/mapIcons.tsx';
import type {MapPoint} from '../types/mapData.ts';
import type {MultiStopRouteSummary} from '../domain/routePlanner.ts';
import {computeHeatmapCells, type PointDistanceMeasurement} from '../utils/geospatial.ts';
import {detectInitialMapRenderPreset, type MapRenderPreset} from '../utils/mapPerformance.ts';
import {getTileLayerConfig} from '../utils/mapTileConfig.ts';
import {
    clusterPointsInGrid,
    filterPointsByBounds,
    type ClusterBucket,
    type GeoBounds,
} from '../utils/viewportBounds.ts';
import type {ClusterWorkerRequest, ClusterWorkerResponse} from '../workers/clusterWorker.ts';
import {escapeHtml, sanitizeUrl} from '../../../utils/security.ts';

// Default icon is no longer globally set to avoid overriding custom icons
// L.Marker.prototype.options.icon = DefaultIcon;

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
}

const ChangeView = ({center}: { center: [number, number] }) => {
    const map = useMap();

    useEffect(() => {
        map.setView(center, 13);
    }, [center, map]);

    return null;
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

        if (preset.animateFlyTo) {
            map.flyTo([selectedPoint.latitude, selectedPoint.longitude], 15, {
                animate: true,
                duration: preset.flyToDuration,
            });
        } else {
            map.setView([selectedPoint.latitude, selectedPoint.longitude], 15, {animate: false});
        }
    }, [map, selectedPoint, preset]);

    return null;
});

const LocationButton = memo(({userLocation, preset}: { userLocation: [number, number] | null; preset: MapRenderPreset }) => {
    const map = useMap();

    const handleClick = () => {
        if (!userLocation) {
            window.alert('Konumunuz henüz alınamadı. Lütfen izin verdiğinizden emin olun.');
            return;
        }

        if (preset.animateFlyTo) {
            map.flyTo(userLocation, 15, {duration: preset.flyToDuration});
        } else {
            map.setView(userLocation, 15, {animate: false});
        }
    };

    return (
        <div className="leaflet-bottom leaflet-right !mb-24 !ml-3">
            <div className="leaflet-control">
                <button
                    onClick={handleClick}
                    className="bg-white dark:bg-slate-800 p-3 rounded-xl shadow-2xl border-2 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all active:scale-90"
                    title="Konumuma Dön"
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className={`w-6 h-6 ${userLocation ? 'text-blue-600' : 'text-slate-400'}`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
                              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
                        <circle cx="12" cy="12" r="3" fill="currentColor" className="opacity-20"/>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M12 2v2m0 16v2m10-10h-2M4 10H2"/>
                    </svg>
                </button>
            </div>
        </div>
    );
});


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

const useUserLocation = () => {
    const [userLocation, setUserLocation] = useState<[number, number] | null>(null);

    useEffect(() => {
        if (!('geolocation' in navigator)) {
            return;
        }

        let isActive = true;
        navigator.geolocation.getCurrentPosition(
            (position) => {
                if (isActive) {
                    setUserLocation([position.coords.latitude, position.coords.longitude]);
                }
            },
            () => {
                // Geolocation error is handled by useLocationPermission
            },
        );

        return () => {
            isActive = false;
        };
    }, []);

    return userLocation;
};

type LeafletWithCluster = typeof L & {
    markerClusterGroup?: (options?: Record<string, unknown>) => L.FeatureGroup;
};

const buildPopupHtml = (point: MapPoint) => {
    const safeTitle = escapeHtml(point.title);
    const safeSubtitle = point.subtitle ? `<p class="text-[11px] mb-2 leading-tight opacity-85">${escapeHtml(point.subtitle)}</p>` : '';
    const safeDescription = point.description ? `<p class="text-[10px] mb-2 opacity-75">${escapeHtml(point.description)}</p>` : '';
    const safeBadge = point.badge ? `<div class="flex justify-end"><span class="font-bold text-[9px] uppercase text-izmir-700">${escapeHtml(point.badge)}</span></div>` : '';
    const safeDetailLines = point.detailLines.map((line) => `<div class="text-[10px] opacity-75">${escapeHtml(line)}</div>`).join('');
    const safeActions = point.actions && point.actions.length > 0 ? `
        <div class="flex flex-col gap-2 pb-2">
            ${point.actions.map((action) => {
                const safeHref = escapeHtml(sanitizeUrl(action.href));
                const safeLabel = escapeHtml(action.label);
                const targetAttr = action.external ? 'target="_blank"' : '';
                const relAttr = action.external ? 'rel="noopener noreferrer"' : '';
                return `
                    <a href="${safeHref}" ${targetAttr} ${relAttr} class="flex-1 bg-slate-900 text-white text-center py-2 rounded-xl font-bold text-xs hover:bg-slate-800 transition-colors">
                        ${safeLabel}
                    </a>
                `;
            }).join('')}
        </div>
    ` : '';

    return `
        <div class="p-1 min-w-[170px] text-inherit">
            <h3 class="font-bold border-b pb-1 mb-1">${safeTitle}</h3>
            ${safeSubtitle}
            ${safeDescription}
            <div class="flex flex-col gap-1.5">
                ${safeActions}
                ${safeDetailLines}
                ${safeBadge}
            </div>
        </div>
    `;
};

const createWorkerClusterIcon = (count: number) => {
    const size = count >= 100 ? 44 : count >= 20 ? 38 : 32;
    return L.divIcon({
        className: 'worker-cluster-marker',
        html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:#0284c7;color:#ffffff;border:3px solid rgba(56,189,248,0.6);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;box-shadow:0 6px 16px rgba(2,132,199,0.45);">${count}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
    });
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
    const [overlayGroup] = useState<L.LayerGroup>(() => L.layerGroup());

    useEffect(() => {
        const onZoom = () => setZoom(map.getZoom());
        map.on('zoomend', onZoom);
        map.addLayer(overlayGroup);
        return () => {
            map.off('zoomend', onZoom);
            map.removeLayer(overlayGroup);
        };
    }, [map, overlayGroup]);

    useEffect(() => {
        overlayGroup.clearLayers();

        if (showHeatmap && points.length > 0) {
            const cells = computeHeatmapCells(points, zoom);
            for (const cell of cells) {
                const color = cell.intensity > 0.7 ? '#ef4444' : cell.intensity > 0.4 ? '#f97316' : '#0ea5e9';
                const radius = Math.round(14 + cell.intensity * 26);
                L.circleMarker([cell.latitude, cell.longitude], {
                    radius,
                    color: 'transparent',
                    fillColor: color,
                    fillOpacity: 0.22 + cell.intensity * 0.35,
                    interactive: false,
                }).addTo(overlayGroup);
            }
        }

        if (nearbyRadiusKm && nearbyRadiusKm > 0 && userLocation) {
            L.circle(userLocation, {
                radius: nearbyRadiusKm * 1000,
                color: '#0284c7',
                weight: 2,
                dashArray: '6 4',
                fillColor: '#38bdf8',
                fillOpacity: 0.08,
                interactive: false,
            }).addTo(overlayGroup);
        }

        if (measurement) {
            L.polyline(measurement.polyline, {
                color: '#7c3aed',
                weight: 3,
                dashArray: '8 6',
            })
                .bindTooltip(measurement.formattedDistance, {permanent: true, direction: 'center'})
                .addTo(overlayGroup);
        }

        if (routeSummary && routeSummary.polyline.length >= 2) {
            L.polyline(routeSummary.polyline, {
                color: '#6d28d9',
                weight: 4,
                opacity: 0.9,
            })
                .bindTooltip(`Rota: ${routeSummary.formattedTotalDistance}`, {sticky: true})
                .addTo(overlayGroup);
        }
    }, [overlayGroup, points, showHeatmap, zoom, userLocation, nearbyRadiusKm, measurement, routeSummary]);

    return null;
});

const ClusteredMarkers = memo(({
    points,
    selectedPoint,
    onMarkerClick,
    onViewportBoundsChange,
    preset,
}: {
    points: MapPoint[];
    selectedPoint: MapPoint | null;
    onMarkerClick: (point: MapPoint) => void;
    onViewportBoundsChange?: (bounds: GeoBounds) => void;
    preset: MapRenderPreset;
}) => {
    const map = useMap();
    const useWorkerMode = points.length > preset.workerClusterThreshold;

    const [viewport, setViewport] = useState<{ bounds: GeoBounds; zoom: number }>(() => readMapViewport(map));
    const [workerClusters, setWorkerClusters] = useState<ClusterBucket[]>([]);
    const workerRef = useRef<Worker | null>(null);
    const workerRequestIdRef = useRef(0);
    const onMarkerClickRef = useRef(onMarkerClick);
    const selectedPointIdRef = useRef<string | null>(selectedPoint?.id ?? null);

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
                maxClusterRadius: preset.maxClusterRadius,
                disableClusteringAtZoom: preset.disableClusteringAtZoom,
                chunkedLoading: preset.chunkedLoading,
            });
        }
        return L.featureGroup();
    });
    const [workerLayer] = useState<L.LayerGroup>(() => L.layerGroup());
    const markersByIdRef = useRef<Map<string, { marker: L.Marker; type: string }>>(new Map());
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
            const icon = getMapIcon(point.type, isSelected);
            const marker = L.marker([point.latitude, point.longitude], {icon});

            marker.bindPopup(L.popup().setContent(buildPopupHtml(point)));

            marker.on('click', () => {
                marker.openPopup();
                onMarkerClickRef.current(point);
            });

            markersMap.set(point.id, {marker, type: point.type});
            clusterGroup.addLayer(marker);
        });

        markersByIdRef.current = markersMap;
        previousSelectedIdRef.current = activeSelectedId;
    }, [useWorkerMode, visiblePoints, clusterGroup]);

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
                    icon: createWorkerClusterIcon(bucket.count),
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
                icon: getMapIcon(point.type, isSelected),
            });
            marker.bindPopup(L.popup().setContent(buildPopupHtml(point)));
            marker.on('click', () => {
                marker.openPopup();
                onMarkerClickRef.current(point);
            });
            markersMap.set(point.id, {marker, type: point.type});
            workerLayer.addLayer(marker);
        });

        markersByIdRef.current = markersMap;
        previousSelectedIdRef.current = activeSelectedId;
    }, [useWorkerMode, activeWorkerClusters, workerLayer, map, preset]);

    useEffect(() => {
        const markersMap = markersByIdRef.current;
        const prevId = previousSelectedIdRef.current;
        const nextId = selectedPoint?.id ?? null;

        if (prevId && prevId !== nextId) {
            const prevEntry = markersMap.get(prevId);
            if (prevEntry) {
                prevEntry.marker.setIcon(getMapIcon(prevEntry.type, false));
            }
        }

        if (nextId) {
            const nextEntry = markersMap.get(nextId);
            if (nextEntry) {
                nextEntry.marker.setIcon(getMapIcon(nextEntry.type, true));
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
}: OpenDataMapProps) => {
    const userLocation = useUserLocation();
    const [renderPreset] = useState<MapRenderPreset>(() => detectInitialMapRenderPreset());

    useEffect(() => {
        if (userLocation && onUserLocationChange) {
            onUserLocationChange(userLocation);
        }
    }, [userLocation, onUserLocationChange]);

    const cartoApiKey = import.meta.env.VITE_CARTO_API_KEY;
    const tileConfig = useMemo(() => getTileLayerConfig(cartoApiKey, isDarkMode), [cartoApiKey, isDarkMode]);

    return (
        <div className="h-full w-full relative z-0 min-h-[100vh]">
            <MapContainer
                center={IZMIR_CENTER}
                zoom={11}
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
                {userLocation && <ChangeView center={userLocation}/>}
                <ZoomControl position="bottomright"/>
                <LocationButton userLocation={userLocation} preset={renderPreset}/>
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
                />
                <UserLocationMarker userLocation={userLocation}/>
            </MapContainer>
        </div>
    );
});

