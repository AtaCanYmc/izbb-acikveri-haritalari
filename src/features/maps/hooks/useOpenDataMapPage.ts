import {useCallback, useEffect, useMemo, useState} from "react";
import toast from "react-hot-toast";
import type {MapDefinition, MapPoint} from "../types/mapData.ts";
import {readCachedMapEntry, recordMapView, writeCachedMapPoints} from "../utils/offlineCache.ts";
import {normalizeTurkish} from "../utils/searchUtils.ts";
import {useLocationPermission} from "./useLocationPermission.ts";

export type MapDataSourceState = 'live' | 'cache' | 'stale-cache' | 'error' | null;

const matchesSearch = (point: MapPoint, searchTerm: string) => {
    const normalizedSearch = normalizeTurkish(searchTerm);

    if (!normalizedSearch) {
        return true;
    }

    const haystack = normalizeTurkish(
        [
            point.title,
            point.subtitle,
            point.description,
            point.badge,
            ...point.detailLines,
        ]
            .filter(Boolean)
            .join(' '),
    );

    return haystack.includes(normalizedSearch);
};

export const useOpenDataMapPage = (mapDefinition: MapDefinition | null) => {
    const [points, setPoints] = useState<MapPoint[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedPoint, setSelectedPoint] = useState<MapPoint | null>(null);
    const [loading, setLoading] = useState(true);
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [dataSource, setDataSource] = useState<MapDataSourceState>(null);
    const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [reloadToken, setReloadToken] = useState(0);
    const locationPermission = useLocationPermission();

    const reloadData = useCallback(() => {
        setReloadToken((prev) => prev + 1);
    }, []);

    useEffect(() => {
        let cancelled = false;

        if (!mapDefinition) {
            setPoints([]);
            setSelectedPoint(null);
            setLoading(false);
            setDataSource(null);
            setLastUpdatedAt(null);
            setErrorMessage(null);
            return;
        }

        const loadPoints = async () => {
            recordMapView(mapDefinition.id);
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
                const updatedAt = writeCachedMapPoints(mapDefinition.id, nextPoints);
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
                    setPoints(fallbackEntry.points);
                    setDataSource(fallbackEntry.isFresh ? 'cache' : 'stale-cache');
                    setLastUpdatedAt(fallbackEntry.updatedAt);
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
        setSearchTerm('');
        setSelectedPoint(null);

        if (mapDefinition?.id && typeof window !== 'undefined' && window.plausible) {
            window.plausible('map_view', {props: {mapId: mapDefinition.id, mapTitle: mapDefinition.title}});
        }
    }, [mapDefinition?.id, mapDefinition?.title]);

    const filteredPoints = useMemo(() => {
        return points.filter((point) => matchesSearch(point, searchTerm));
    }, [points, searchTerm]);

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
        searchTerm,
        setSearchTerm,
        selectedPoint,
        setSelectedPoint,
        loading,
        isSidebarOpen,
        setIsSidebarOpen,
        dataSource,
        lastUpdatedAt,
        errorMessage,
        reloadData,
        ...locationPermission,
    };
};
