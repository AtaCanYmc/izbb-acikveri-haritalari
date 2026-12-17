import type {MapPoint} from '../types/mapData.ts';
import {formatDistance, haversineDistanceKm, type LatLngPoint} from '../utils/geospatial.ts';
import {isValidCoordinate} from '../utils/mapPointBuilders.ts';

export interface RouteSegment {
    from: MapPoint;
    to: MapPoint;
    distanceKm: number;
    formattedDistance: string;
}

export interface MultiStopRouteSummary {
    stops: MapPoint[];
    segments: RouteSegment[];
    totalDistanceKm: number;
    formattedTotalDistance: string;
    estimatedWalkMinutes: number;
    estimatedDriveMinutes: number;
    polyline: Array<[number, number]>;
    googleMapsUrl: string | null;
}

const WALKING_SPEED_KMH = 4.8;
const DRIVING_SPEED_KMH = 32;
export const MAX_ROUTE_STOPS = 12;

export const addRouteStop = (stops: MapPoint[], point: MapPoint): MapPoint[] => {
    if (!isValidCoordinate(point.latitude, point.longitude)) {
        return stops;
    }
    if (stops.some((s) => s.id === point.id) || stops.length >= MAX_ROUTE_STOPS) {
        return stops;
    }
    return [...stops, point];
};

export const removeRouteStop = (stops: MapPoint[], pointId: string): MapPoint[] => {
    return stops.filter((s) => s.id !== pointId);
};

export const moveRouteStop = (stops: MapPoint[], fromIndex: number, toIndex: number): MapPoint[] => {
    if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= stops.length ||
        toIndex >= stops.length ||
        fromIndex === toIndex
    ) {
        return stops;
    }
    const next = [...stops];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    return next;
};

/**
 * Reorders stops using a nearest-neighbor heuristic starting from `origin`
 * (or the first stop when no origin is supplied) to reduce backtracking.
 * ponytail: O(n^2) nearest-neighbor heuristic; capped at MAX_ROUTE_STOPS (12).
 */
export const optimizeRouteOrder = (stops: MapPoint[], origin?: LatLngPoint | null): MapPoint[] => {
    if (stops.length <= 2) {
        return [...stops];
    }

    const remaining = [...stops];
    const ordered: MapPoint[] = [];

    let currentCoord: LatLngPoint;
    if (origin && isValidCoordinate(origin.latitude, origin.longitude)) {
        currentCoord = origin;
    } else {
        const first = remaining.shift()!;
        ordered.push(first);
        currentCoord = first;
    }

    while (remaining.length > 0) {
        let bestIdx = 0;
        let bestDist = Number.POSITIVE_INFINITY;

        for (let i = 0; i < remaining.length; i++) {
            const dist = haversineDistanceKm(currentCoord, remaining[i]) ?? Number.POSITIVE_INFINITY;
            if (dist < bestDist) {
                bestDist = dist;
                bestIdx = i;
            }
        }

        const [closest] = remaining.splice(bestIdx, 1);
        ordered.push(closest);
        currentCoord = closest;
    }

    return ordered;
};

export const buildGoogleMapsMultiStopUrl = (stops: MapPoint[]): string | null => {
    if (stops.length < 2) {
        return null;
    }
    const origin = `${stops[0].latitude},${stops[0].longitude}`;
    const destination = `${stops[stops.length - 1].latitude},${stops[stops.length - 1].longitude}`;
    const waypoints = stops
        .slice(1, -1)
        .map((s) => `${s.latitude},${s.longitude}`)
        .join('|');

    const params = new URLSearchParams({
        api: '1',
        origin,
        destination,
        travelmode: 'driving',
    });
    if (waypoints) {
        params.set('waypoints', waypoints);
    }

    return `https://www.google.com/maps/dir/?${params.toString()}`;
};

export const calculateRouteSummary = (stops: MapPoint[]): MultiStopRouteSummary => {
    const validStops = stops.filter((s) => isValidCoordinate(s.latitude, s.longitude));
    const segments: RouteSegment[] = [];
    let totalDistanceKm = 0;

    for (let i = 0; i < validStops.length - 1; i++) {
        const from = validStops[i];
        const to = validStops[i + 1];
        const distanceKm = haversineDistanceKm(from, to) ?? 0;
        totalDistanceKm += distanceKm;
        segments.push({
            from,
            to,
            distanceKm,
            formattedDistance: formatDistance(distanceKm),
        });
    }

    const roundedTotal = Math.round(totalDistanceKm * 100) / 100;
    const estimatedWalkMinutes = roundedTotal > 0 ? Math.max(1, Math.round((roundedTotal / WALKING_SPEED_KMH) * 60)) : 0;
    const estimatedDriveMinutes = roundedTotal > 0 ? Math.max(1, Math.round((roundedTotal / DRIVING_SPEED_KMH) * 60)) : 0;

    return {
        stops: validStops,
        segments,
        totalDistanceKm: roundedTotal,
        formattedTotalDistance: roundedTotal > 0 ? formatDistance(roundedTotal) : '0 m',
        estimatedWalkMinutes,
        estimatedDriveMinutes,
        polyline: validStops.map((s) => [s.latitude, s.longitude]),
        googleMapsUrl: buildGoogleMapsMultiStopUrl(validStops),
    };
};
