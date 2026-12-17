import type {GeoJSONPosition} from "izmir-open-data-js";
import type {MapPoint, MapPointAction} from "../types/mapData.ts";

interface BaseMapPointInput {
    id: string;
    type: string;
    title: string;
    latitude: number;
    longitude: number;
    district?: string;
    neighborhood?: string;
    subtitle?: string;
    description?: string;
    badge?: string;
    detailLines?: string[];
    actions?: MapPointAction[];
}

const PLACEHOLDER_TEXT_PATTERN = /^(null|undefined|nan|yok|belirtilmemi[sş]|bilinmiyor|-+|\.+|_+)$/i;

export const createMapPoint = (input: BaseMapPointInput): MapPoint => {
    return {
        id: input.id,
        type: input.type,
        title: input.title,
        subtitle: input.subtitle,
        description: input.description,
        latitude: input.latitude,
        longitude: input.longitude,
        district: input.district,
        neighborhood: input.neighborhood,
        badge: input.badge,
        detailLines: input.detailLines ?? [],
        actions: input.actions ?? [],
    };
};

/**
 * Validates WGS84 latitude/longitude coordinates and rejects Null Island (0, 0).
 */
export const isValidCoordinate = (latitude: number, longitude: number): boolean => {
    if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        latitude < -90 ||
        latitude > 90 ||
        longitude < -180 ||
        longitude > 180
    ) {
        return false;
    }

    // Reject (0, 0) placeholder coordinates common in municipal datasets
    if (latitude === 0 && longitude === 0) {
        return false;
    }

    return true;
};

/**
 * Explicitly converts an RFC 7946 GeoJSON position [longitude, latitude]
 * into Leaflet's { latitude, longitude } representation.
 */
export const geoJsonPositionToLatLng = (
    position: GeoJSONPosition | null | undefined,
): { latitude: number; longitude: number } | null => {
    if (!Array.isArray(position) || position.length < 2) {
        return null;
    }

    const [longitude, latitude] = position;
    if (!isValidCoordinate(latitude, longitude)) {
        return null;
    }

    return {latitude, longitude};
};

/**
 * Cleans malformed municipal text/address fields by trimming, collapsing
 * internal whitespace, and filtering placeholder values ("null", "-", etc.).
 */
export const sanitizeTextField = (value: unknown): string | undefined => {
    if (typeof value !== 'string' && typeof value !== 'number') {
        return undefined;
    }

    const cleaned = String(value).replace(/\s+/g, ' ').trim();
    if (!cleaned || PLACEHOLDER_TEXT_PATTERN.test(cleaned)) {
        return undefined;
    }

    return cleaned;
};

export const formatCleanAddress = (parts: Array<unknown>, separator = ' / '): string | undefined => {
    const cleanedParts: string[] = [];
    for (const part of parts) {
        const cleaned = sanitizeTextField(part);
        if (cleaned && !cleanedParts.includes(cleaned)) {
            cleanedParts.push(cleaned);
        }
    }

    return cleanedParts.length > 0 ? cleanedParts.join(separator) : undefined;
};

const normalizeDedupeTitle = (title: string): string => {
    return title
        .toLocaleLowerCase('tr-TR')
        .replace(/\s+/g, ' ')
        .trim();
};

const pointRichnessScore = (point: MapPoint): number => {
    return (
        (point.subtitle ? 1 : 0) +
        (point.description ? 1 : 0) +
        (point.badge ? 1 : 0) +
        point.detailLines.length +
        (point.actions?.length ?? 0)
    );
};

/**
 * Deduplicates points with identical IDs or matching normalized title + rounded
 * coordinates (~1.1m precision at 5 decimal places), keeping the richer record.
 */
export const deduplicateMapPoints = (points: MapPoint[]): MapPoint[] => {
    const byKey = new Map<string, MapPoint>();
    const seenIds = new Set<string>();

    for (const point of points) {
        if (!isValidCoordinate(point.latitude, point.longitude)) {
            continue;
        }

        const coordKey = `${point.type}|${normalizeDedupeTitle(point.title)}|${point.latitude.toFixed(5)}|${point.longitude.toFixed(5)}`;
        const existing = byKey.get(coordKey);

        if (!existing) {
            if (seenIds.has(point.id)) {
                continue;
            }
            seenIds.add(point.id);
            byKey.set(coordKey, point);
            continue;
        }

        if (pointRichnessScore(point) > pointRichnessScore(existing)) {
            byKey.set(coordKey, point);
        }
    }

    return Array.from(byKey.values());
};

export const buildMapPointId = (...parts: Array<string | number>) => {
    return parts.join('-');
};
