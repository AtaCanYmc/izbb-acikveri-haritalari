import type {MapPoint} from '../types/mapData.ts';
import {haversineDistanceKm, type LatLngPoint} from './geospatial.ts';
import {normalizeTurkish} from './searchUtils.ts';
import {filterPointsByBounds, type GeoBounds} from './viewportBounds.ts';

export interface MapFilterState {
    searchTerm: string;
    district: string;
    neighborhood: string;
    badge: string;
    syncViewport: boolean;
    nearbyOnly: boolean;
    radiusKm: number;
    showHeatmap: boolean;
}

export interface FilterOptions {
    districts: string[];
    neighborhoods: string[];
    badges: string[];
}

export interface FilteredMapResult {
    points: MapPoint[];
    distancesById: Map<string, number>;
}

export const DEFAULT_MAP_FILTERS: MapFilterState = {
    searchTerm: '',
    district: '',
    neighborhood: '',
    badge: '',
    syncViewport: false,
    nearbyOnly: false,
    radiusKm: 5,
    showHeatmap: false,
};

const VALID_RADIUS_MIN = 0.5;
const VALID_RADIUS_MAX = 100;

export const hasActiveFilters = (filters: MapFilterState): boolean => {
    return Boolean(
        filters.searchTerm.trim() ||
        filters.district ||
        filters.neighborhood ||
        filters.badge ||
        filters.syncViewport ||
        filters.nearbyOnly ||
        filters.showHeatmap,
    );
};

export const extractFilterOptions = (points: MapPoint[], selectedDistrict = ''): FilterOptions => {
    const districtsSet = new Set<string>();
    const neighborhoodsSet = new Set<string>();
    const badgesSet = new Set<string>();
    const normalizedDistrict = normalizeTurkish(selectedDistrict);

    for (const point of points) {
        if (point.district) {
            districtsSet.add(point.district);
        }
        if (point.neighborhood) {
            if (!normalizedDistrict || normalizeTurkish(point.district ?? '') === normalizedDistrict) {
                neighborhoodsSet.add(point.neighborhood);
            }
        }
        if (point.badge) {
            badgesSet.add(point.badge);
        }
    }

    const sortTr = (a: string, b: string) => a.localeCompare(b, 'tr-TR');

    return {
        districts: Array.from(districtsSet).sort(sortTr),
        neighborhoods: Array.from(neighborhoodsSet).sort(sortTr),
        badges: Array.from(badgesSet).sort(sortTr),
    };
};

const matchesSearchTerm = (point: MapPoint, normalizedSearch: string): boolean => {
    if (!normalizedSearch) {
        return true;
    }

    const haystack = normalizeTurkish(
        [
            point.title,
            point.subtitle,
            point.description,
            point.district,
            point.neighborhood,
            point.badge,
            ...point.detailLines,
        ]
            .filter(Boolean)
            .join(' '),
    );

    return haystack.includes(normalizedSearch);
};

/**
 * Applies simultaneous multi-criteria filters (search, district, neighborhood, badge,
 * viewport bounds sync, and nearby radius + distance sorting).
 */
export const applyMapFilters = (
    points: MapPoint[],
    filters: MapFilterState,
    viewportBounds: GeoBounds | null = null,
    userOrigin: LatLngPoint | null = null,
): FilteredMapResult => {
    const normalizedSearch = normalizeTurkish(filters.searchTerm);
    const normalizedDistrict = normalizeTurkish(filters.district);
    const normalizedNeighborhood = normalizeTurkish(filters.neighborhood);
    const normalizedBadge = normalizeTurkish(filters.badge);

    let candidatePoints = filters.syncViewport && viewportBounds
        ? filterPointsByBounds(points, viewportBounds, 0)
        : points;

    candidatePoints = candidatePoints.filter((point) => {
        if (normalizedDistrict && normalizeTurkish(point.district ?? '') !== normalizedDistrict) {
            return false;
        }
        if (normalizedNeighborhood && normalizeTurkish(point.neighborhood ?? '') !== normalizedNeighborhood) {
            return false;
        }
        if (normalizedBadge && normalizeTurkish(point.badge ?? '') !== normalizedBadge) {
            return false;
        }
        return matchesSearchTerm(point, normalizedSearch);
    });

    const distancesById = new Map<string, number>();

    if (userOrigin) {
        for (const point of candidatePoints) {
            const dist = haversineDistanceKm(userOrigin, point);
            if (dist !== null) {
                distancesById.set(point.id, dist);
            }
        }
    }

    if (filters.nearbyOnly && userOrigin) {
        const radius = Number.isFinite(filters.radiusKm) && filters.radiusKm > 0 ? filters.radiusKm : 5;
        candidatePoints = candidatePoints
            .filter((point) => {
                const dist = distancesById.get(point.id);
                return dist !== undefined && dist <= radius;
            })
            .sort((a, b) => {
                const distA = distancesById.get(a.id) ?? Number.POSITIVE_INFINITY;
                const distB = distancesById.get(b.id) ?? Number.POSITIVE_INFINITY;
                return distA - distB || a.title.localeCompare(b.title, 'tr-TR');
            });
    }

    return {
        points: candidatePoints,
        distancesById,
    };
};

/**
 * Reads filter state from URL query parameters (`?q=...&district=...&neighborhood=...`).
 */
export const readFiltersFromUrl = (search: string): MapFilterState => {
    const params = new URLSearchParams(search);
    const rawRadius = Number.parseFloat(params.get('radius') ?? '');
    const radiusKm =
        Number.isFinite(rawRadius) && rawRadius >= VALID_RADIUS_MIN && rawRadius <= VALID_RADIUS_MAX
            ? rawRadius
            : DEFAULT_MAP_FILTERS.radiusKm;

    return {
        searchTerm: params.get('q') ?? '',
        district: params.get('district') ?? '',
        neighborhood: params.get('neighborhood') ?? '',
        badge: params.get('badge') ?? '',
        syncViewport: params.get('sync') === '1',
        nearbyOnly: params.get('nearby') === '1',
        radiusKm,
        showHeatmap: params.get('heat') === '1',
    };
};

/**
 * Produces an updated query string preserving `map` and other unrelated parameters.
 */
export const buildUrlWithFilters = (currentSearch: string, filters: MapFilterState): string => {
    const params = new URLSearchParams(currentSearch);

    const setOrDelete = (key: string, value: string | boolean) => {
        if (typeof value === 'boolean') {
            if (value) {
                params.set(key, '1');
            } else {
                params.delete(key);
            }
            return;
        }
        const trimmed = value.trim();
        if (trimmed) {
            params.set(key, trimmed);
        } else {
            params.delete(key);
        }
    };

    setOrDelete('q', filters.searchTerm);
    setOrDelete('district', filters.district);
    setOrDelete('neighborhood', filters.neighborhood);
    setOrDelete('badge', filters.badge);
    setOrDelete('sync', filters.syncViewport);
    setOrDelete('nearby', filters.nearbyOnly);
    setOrDelete('heat', filters.showHeatmap);

    if (filters.nearbyOnly && filters.radiusKm !== DEFAULT_MAP_FILTERS.radiusKm) {
        params.set('radius', String(filters.radiusKm));
    } else if (!filters.nearbyOnly) {
        params.delete('radius');
    }

    const query = params.toString();
    return query ? `?${query}` : '';
};
