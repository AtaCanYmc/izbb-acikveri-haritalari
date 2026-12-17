import {useCallback, useEffect, useMemo, useRef, useState} from "react";
import toast from "react-hot-toast";
import type {MapDefinition, MapPoint} from "../types/mapData.ts";
import {
    applyMapFilters,
    buildUrlWithFilters,
    DEFAULT_MAP_FILTERS,
    extractFilterOptions,
    hasActiveFilters,
    readFiltersFromUrl,
    type MapFilterState,
} from "../utils/filterUtils.ts";
import {
    computeDistrictDensity,
    measurePointToPoint,
    type LatLngPoint,
} from "../utils/geospatial.ts";
import {readCachedMapEntry, recordMapView, recordRecentMap, writeCachedMapPoints} from "../utils/offlineCache.ts";
import {consumeLastAdaptationStats} from "../services/mapDataAdapter.ts";
import {recordDatasetHealth} from "../services/dataHealth.ts";
import type {GeoBounds} from "../utils/viewportBounds.ts";
import {useLocationPermission} from "./useLocationPermission.ts";

export type MapDataSourceState = 'live' | 'cache' | 'stale-cache' | 'error' | null;

const getInitialFilters = (): MapFilterState => {
    if (typeof window === 'undefined') {
        return DEFAULT_MAP_FILTERS;
    }
    return readFiltersFromUrl(window.location.search);
};

export const useOpenDataMapPage = (
    mapDefinition: MapDefinition | null,
    userLocation: [number, number] | null = null,
) => {
    const [points, setPoints] = useState<MapPoint[]>([]);
    const [filters, setFilters] = useState<MapFilterState>(getInitialFilters);
    const [selectedPoint, setSelectedPoint] = useState<MapPoint | null>(null);
    const [measureTargetPoint, setMeasureTargetPoint] = useState<MapPoint | null>(null);
    const [viewportBounds, setViewportBounds] = useState<GeoBounds | null>(null);
    const [loading, setLoading] = useState(true);
    // Map-first on phones: the drawer starts closed below the md breakpoint.
    const [isSidebarOpen, setIsSidebarOpen] = useState(() =>
        typeof window === 'undefined' || typeof window.matchMedia !== 'function'
            ? true
            : window.matchMedia('(min-width: 768px)').matches,
    );
    const [dataSource, setDataSource] = useState<MapDataSourceState>(null);
    const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [reloadToken, setReloadToken] = useState(0);
    const prevMapIdRef = useRef<string | null>(mapDefinition?.id ?? null);
    const locationPermission = useLocationPermission();

    const reloadData = useCallback(() => {
        setReloadToken((prev) => prev + 1);
    }, []);

    const updateFilters = useCallback((patch: Partial<MapFilterState>) => {
        setFilters((prev) => {
            const next = {...prev, ...patch};
            // Reset neighborhood if district changed
            if (patch.district !== undefined && patch.district !== prev.district) {
                next.neighborhood = '';
            }
            return next;
        });
    }, []);

    const setSearchTerm = useCallback((searchTerm: string) => {
        updateFilters({searchTerm});
    }, [updateFilters]);

    const resetFilters = useCallback(() => {
        setFilters(DEFAULT_MAP_FILTERS);
        setMeasureTargetPoint(null);
    }, []);

    // Sync active filters to URL query string (preserving ?map=...)
    useEffect(() => {
        if (typeof window === 'undefined' || !mapDefinition) {
            return;
        }
        const nextQuery = buildUrlWithFilters(window.location.search, filters);
        const nextUrl = `${window.location.pathname}${nextQuery}${window.location.hash}`;
        const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
        if (nextUrl !== currentUrl) {
            window.history.replaceState({}, '', nextUrl);
        }
    }, [filters, mapDefinition]);

    // Sync on browser back/forward
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const onPopState = () => {
            setFilters(readFiltersFromUrl(window.location.search));
        };
        window.addEventListener('popstate', onPopState);
        return () => window.removeEventListener('popstate', onPopState);
    }, []);

    const copyShareableUrl = useCallback(async () => {
        if (typeof window === 'undefined') return false;
        const shareUrl = window.location.href;
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(shareUrl);
                toast.success('Filtrelenmiş harita bağlantısı kopyalandı');
                return true;
            }
        } catch {
            // fallback below
        }
        toast.error('Bağlantı kopyalanamadı');
        return false;
    }, []);

    useEffect(() => {
        let cancelled = false;

        if (!mapDefinition) {
            setPoints([]);
            setSelectedPoint(null);
            setMeasureTargetPoint(null);
            setLoading(false);
            setDataSource(null);
            setLastUpdatedAt(null);
            setErrorMessage(null);
            return;
        }

        const loadPoints = async () => {
            recordMapView(mapDefinition.id);
            recordRecentMap(mapDefinition.id);
            setErrorMessage(null);

            const freshCache = readCachedMapEntry(mapDefinition.id);
            if (freshCache && freshCache.points.length > 0 && reloadToken === 0) {
                setPoints(freshCache.points);
                setDataSource('cache');
                setLastUpdatedAt(freshCache.updatedAt);
                setLoading(false);
            } else {
                setLoading(true);
            }

            try {
                const nextPoints = await mapDefinition.loadPoints();
                if (cancelled) {
                    return;
                }
                setPoints(nextPoints);
                setSelectedPoint(null);
                setMeasureTargetPoint(null);
                const updatedAt = writeCachedMapPoints(mapDefinition.id, nextPoints);
                const stats = consumeLastAdaptationStats() ?? {
                    rawCount: nextPoints.length,
                    validCount: nextPoints.length,
                    invalidSchemaCount: 0,
                    invalidCoordCount: 0,
                    duplicateCount: 0,
                };
                recordDatasetHealth(mapDefinition.id, stats, {
                    source: 'live',
                    lastSyncAt: updatedAt,
                });
                setDataSource('live');
                setLastUpdatedAt(updatedAt);
                setErrorMessage(null);
                toast.success(`${mapDefinition.title} verileri güncellendi`);
            } catch (error) {
                if (cancelled) {
                    return;
                }
                const fallbackEntry = freshCache ?? readCachedMapEntry(mapDefinition.id, {allowStale: true});
                if (fallbackEntry && fallbackEntry.points.length > 0) {
                    const fallbackSource = fallbackEntry.isFresh ? 'cache' : 'stale-cache';
                    setPoints(fallbackEntry.points);
                    setDataSource(fallbackSource);
                    setLastUpdatedAt(fallbackEntry.updatedAt);
                    recordDatasetHealth(
                        mapDefinition.id,
                        {
                            rawCount: fallbackEntry.points.length,
                            validCount: fallbackEntry.points.length,
                            invalidSchemaCount: 0,
                            invalidCoordCount: 0,
                            duplicateCount: 0,
                        },
                        {
                            source: fallbackSource,
                            lastSyncAt: fallbackEntry.updatedAt,
                        },
                    );
                    toast('Çevrimdışı önbellek verisi gösteriliyor', {icon: '⚡'});
                } else {
                    const message = error instanceof Error
                        ? error.message
                        : 'Harita verileri alınamadı. Lütfen daha sonra tekrar deneyin.';
                    console.error(`${mapDefinition.id} verileri yüklenemedi`, error);
                    setPoints([]);
                    setDataSource('error');
                    setLastUpdatedAt(null);
                    setErrorMessage(message);
                    recordDatasetHealth(
                        mapDefinition.id,
                        {
                            rawCount: 0,
                            validCount: 0,
                            invalidSchemaCount: 0,
                            invalidCoordCount: 0,
                            duplicateCount: 0,
                        },
                        {
                            source: 'error',
                            lastSyncAt: null,
                            errorMessage: message,
                        },
                    );
                    toast.error('Harita verileri alınamadı. Lütfen daha sonra tekrar deneyin.');
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        void loadPoints();

        return () => {
            cancelled = true;
        };
    }, [mapDefinition, reloadToken]);

    useEffect(() => {
        const nextId = mapDefinition?.id ?? null;
        if (prevMapIdRef.current !== null && prevMapIdRef.current !== nextId) {
            setFilters(DEFAULT_MAP_FILTERS);
        }
        prevMapIdRef.current = nextId;
        setSelectedPoint(null);
        setMeasureTargetPoint(null);

        if (mapDefinition?.id && typeof window !== 'undefined' && window.plausible) {
            window.plausible('map_view', {props: {mapId: mapDefinition.id, mapTitle: mapDefinition.title}});
        }
    }, [mapDefinition?.id, mapDefinition?.title]);

    const userOrigin: LatLngPoint | null = useMemo(() => {
        if (!userLocation) return null;
        return {latitude: userLocation[0], longitude: userLocation[1]};
    }, [userLocation]);

    const filterOptions = useMemo(() => {
        return extractFilterOptions(points, filters.district);
    }, [points, filters.district]);

    const {points: filteredPoints, distancesById} = useMemo(() => {
        return applyMapFilters(points, filters, viewportBounds, userOrigin);
    }, [points, filters, viewportBounds, userOrigin]);

    const districtDensity = useMemo(() => {
        return computeDistrictDensity(filteredPoints);
    }, [filteredPoints]);

    const pointMeasurement = useMemo(() => {
        return measurePointToPoint(selectedPoint, measureTargetPoint);
    }, [selectedPoint, measureTargetPoint]);

    useEffect(() => {
        if (!selectedPoint) {
            return;
        }

        const stillExists = filteredPoints.some((point) => point.id === selectedPoint.id);

        if (!stillExists) {
            setSelectedPoint(filteredPoints[0] ?? null);
        }
    }, [filteredPoints, selectedPoint]);

    return {
        points: filteredPoints,
        totalCount: points.length,
        distancesById,
        filters,
        updateFilters,
        resetFilters,
        hasFiltersActive: hasActiveFilters(filters),
        filterOptions,
        districtDensity,
        searchTerm: filters.searchTerm,
        setSearchTerm,
        selectedPoint,
        setSelectedPoint,
        measureTargetPoint,
        setMeasureTargetPoint,
        pointMeasurement,
        viewportBounds,
        setViewportBounds,
        loading,
        isSidebarOpen,
        setIsSidebarOpen,
        dataSource,
        lastUpdatedAt,
        errorMessage,
        reloadData,
        copyShareableUrl,
        ...locationPermission,
    };
};
