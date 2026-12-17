import type {MapPoint} from '../types/mapData.ts';
import {isValidCoordinate} from './mapPointBuilders.ts';

export interface LatLngPoint {
    latitude: number;
    longitude: number;
}

export interface NearbyMapPoint {
    point: MapPoint;
    distanceKm: number;
}

export interface DistrictDensityStat {
    district: string;
    count: number;
    percentage: number;
}

export interface HeatmapCell {
    id: string;
    latitude: number;
    longitude: number;
    count: number;
    intensity: number; // Normalized 0..1
}

export interface PointDistanceMeasurement {
    from: MapPoint;
    to: MapPoint;
    distanceKm: number;
    formattedDistance: string;
    polyline: [[number, number], [number, number]];
}

const EARTH_RADIUS_KM = 6371.0088;
const DEG_TO_RAD = Math.PI / 180;

export const NEARBY_RADIUS_OPTIONS_KM = [1, 3, 5, 10, 25] as const;

/**
 * Computes great-circle distance in kilometers between two WGS84 coordinates
 * using the Haversine formula. Returns null for invalid coordinates.
 */
export const haversineDistanceKm = (
    origin: LatLngPoint | null | undefined,
    target: LatLngPoint | null | undefined,
): number | null => {
    if (
        !origin ||
        !target ||
        !isValidCoordinate(origin.latitude, origin.longitude) ||
        !isValidCoordinate(target.latitude, target.longitude)
    ) {
        return null;
    }

    if (origin.latitude === target.latitude && origin.longitude === target.longitude) {
        return 0;
    }

    const dLat = (target.latitude - origin.latitude) * DEG_TO_RAD;
    const dLng = (target.longitude - origin.longitude) * DEG_TO_RAD;
    const lat1 = origin.latitude * DEG_TO_RAD;
    const lat2 = target.latitude * DEG_TO_RAD;

    const sinHalfLat = Math.sin(dLat / 2);
    const sinHalfLng = Math.sin(dLng / 2);
    const a = sinHalfLat * sinHalfLat + Math.cos(lat1) * Math.cos(lat2) * sinHalfLng * sinHalfLng;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));

    return EARTH_RADIUS_KM * c;
};

export const formatDistance = (distanceKm: number | null | undefined): string => {
    if (distanceKm === null || distanceKm === undefined || !Number.isFinite(distanceKm) || distanceKm < 0) {
        return '';
    }

    if (distanceKm < 1) {
        return `${Math.round(distanceKm * 1000)} m`;
    }

    if (distanceKm < 10) {
        return `${distanceKm.toFixed(1)} km`;
    }

    return `${Math.round(distanceKm)} km`;
};

/**
 * Finds points within `radiusKm` of `origin` and sorts them ascending by distance.
 */
export const findNearbyPoints = (
    points: MapPoint[],
    origin: LatLngPoint | null | undefined,
    radiusKm: number,
): NearbyMapPoint[] => {
    if (!origin || !isValidCoordinate(origin.latitude, origin.longitude)) {
        return [];
    }

    const effectiveRadius = Number.isFinite(radiusKm) && radiusKm > 0 ? radiusKm : 5;
    const results: NearbyMapPoint[] = [];

    for (const point of points) {
        const distanceKm = haversineDistanceKm(origin, point);
        if (distanceKm !== null && distanceKm <= effectiveRadius) {
            results.push({point, distanceKm});
        }
    }

    results.sort((a, b) => a.distanceKm - b.distanceKm || a.point.title.localeCompare(b.point.title, 'tr-TR'));
    return results;
};

/**
 * Aggregates district-level facility counts and percentage shares for density analysis.
 */
export const computeDistrictDensity = (points: MapPoint[], maxDistricts = 12): DistrictDensityStat[] => {
    if (points.length === 0) {
        return [];
    }

    const counts = new Map<string, number>();

    for (const point of points) {
        const district = point.district?.trim() || 'Belirtilmemiş';
        counts.set(district, (counts.get(district) ?? 0) + 1);
    }

    const total = points.length;
    return Array.from(counts.entries())
        .map(([district, count]) => ({
            district,
            count,
            percentage: Math.round((count / total) * 1000) / 10,
        }))
        .sort((a, b) => b.count - a.count || a.district.localeCompare(b.district, 'tr-TR'))
        .slice(0, Math.max(1, maxDistricts));
};

/**
 * Computes normalized [0..1] density grid cells for rendering an interactive
 * Leaflet Canvas heatmap layer without external global plugin dependencies.
 */
export const computeHeatmapCells = (points: MapPoint[], zoom: number): HeatmapCell[] => {
    if (points.length === 0) {
        return [];
    }

    const safeZoom = Number.isFinite(zoom) ? Math.max(6, Math.min(18, zoom)) : 11;
    const cellSize = 90 / Math.pow(2, safeZoom + 1);
    const grid = new Map<string, { latSum: number; lngSum: number; count: number }>();

    for (const point of points) {
        if (!isValidCoordinate(point.latitude, point.longitude)) {
            continue;
        }
        const cx = Math.floor(point.longitude / cellSize);
        const cy = Math.floor(point.latitude / cellSize);
        const key = `${cx}:${cy}`;
        const existing = grid.get(key);
        if (existing) {
            existing.latSum += point.latitude;
            existing.lngSum += point.longitude;
            existing.count += 1;
        } else {
            grid.set(key, {latSum: point.latitude, lngSum: point.longitude, count: 1});
        }
    }

    let maxCount = 1;
    grid.forEach((cell) => {
        if (cell.count > maxCount) {
            maxCount = cell.count;
        }
    });

    const cells: HeatmapCell[] = [];
    grid.forEach((cell, key) => {
        cells.push({
            id: `heat-${key}`,
            latitude: cell.latSum / cell.count,
            longitude: cell.lngSum / cell.count,
            count: cell.count,
            intensity: Math.max(0.15, Math.min(1, cell.count / maxCount)),
        });
    });

    return cells;
};

/**
 * Measures straight-line Haversine distance between two selected MapPoints.
 */
export const measurePointToPoint = (
    from: MapPoint | null | undefined,
    to: MapPoint | null | undefined,
): PointDistanceMeasurement | null => {
    if (!from || !to) {
        return null;
    }

    const distanceKm = haversineDistanceKm(from, to);
    if (distanceKm === null) {
        return null;
    }

    return {
        from,
        to,
        distanceKm,
        formattedDistance: formatDistance(distanceKm),
        polyline: [
            [from.latitude, from.longitude],
            [to.latitude, to.longitude],
        ],
    };
};
