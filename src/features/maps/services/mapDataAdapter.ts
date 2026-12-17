import {extractCoordinates, toGeoJSON} from "izmir-open-data-js";
import {formatDate} from "../../../utils/dateUtils.ts";
import type {MapPoint, MapPointAction} from "../types/mapData.ts";
import {createGoogleMapsUrl, createPhoneUrl} from "../utils/mapLinks.ts";
import {
    buildMapPointId,
    createMapPoint,
    deduplicateMapPoints,
    formatCleanAddress,
    geoJsonPositionToLatLng,
    sanitizeTextField,
} from "../utils/mapPointBuilders.ts";
import type {DataAdaptationStats} from "./dataHealth.ts";
import {
    extractWrappedRecords,
    geoJsonFeatureCollectionSchema,
    parseRecordArray,
    rawEczaneSchema,
    rawOnemliYerSchema,
    rawOtoparkSchema,
    rawVapurIskeleSchema,
    type RawEczane,
    type RawOnemliYer,
    type RawOtopark,
    type RawVapurIskele,
} from "./mapDataSchemas.ts";

export interface AdaptedDatasetResult {
    points: MapPoint[];
    stats: DataAdaptationStats;
}

let lastAdaptationStats: DataAdaptationStats | null = null;

export const consumeLastAdaptationStats = (): DataAdaptationStats | null => {
    const snapshot = lastAdaptationStats;
    lastAdaptationStats = null;
    return snapshot;
};

const finalizeAdaptedPoints = (
    rawCount: number,
    invalidSchemaCount: number,
    validSchemaCount: number,
    preDedupePoints: MapPoint[],
): AdaptedDatasetResult => {
    const invalidCoordCount = Math.max(0, validSchemaCount - preDedupePoints.length);
    const deduped = deduplicateMapPoints(preDedupePoints);
    const duplicateCount = Math.max(0, preDedupePoints.length - deduped.length);

    const stats: DataAdaptationStats = {
        rawCount,
        validCount: deduped.length,
        invalidSchemaCount,
        invalidCoordCount,
        duplicateCount,
    };
    lastAdaptationStats = stats;

    return {points: deduped, stats};
};

export interface RetryOptions {
    maxRetries?: number;
    baseDelayMs?: number;
    timeoutMs?: number;
}

const DEFAULT_ADAPTER_TIMEOUT_MS = 12_000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const withTimeout = async <T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> => {
    if (timeoutMs <= 0) {
        return promise;
    }

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    try {
        return await Promise.race([
            promise,
            new Promise<never>((_, reject) => {
                timeoutId = setTimeout(() => {
                    reject(new Error(`[${label}] İstek zaman aşımına uğradı (${timeoutMs}ms)`));
                }, timeoutMs);
            }),
        ]);
    } finally {
        if (timeoutId !== undefined) {
            clearTimeout(timeoutId);
        }
    }
};

/**
 * Executes an async SDK call with bounded timeout and retry backoff.
 */
export const executeWithResilience = async <T>(
    loaderName: string,
    operation: () => Promise<T>,
    options: RetryOptions = {},
): Promise<T> => {
    const maxRetries = options.maxRetries ?? 1;
    const baseDelayMs = options.baseDelayMs ?? 300;
    const timeoutMs = options.timeoutMs ?? DEFAULT_ADAPTER_TIMEOUT_MS;

    let lastError: unknown;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            return await withTimeout(operation(), timeoutMs, loaderName);
        } catch (error) {
            lastError = error;
            if (attempt < maxRetries) {
                await sleep(baseDelayMs * (attempt + 1));
            }
        }
    }

    console.error(
        `[${loaderName}] Veri yükleme hatası:`,
        lastError instanceof Error ? lastError.message : lastError,
    );
    throw lastError;
};

const createRouteAction = (latitude: number, longitude: number): MapPointAction => ({
    id: 'route',
    label: 'Yol Tarifi',
    href: createGoogleMapsUrl(latitude, longitude),
    external: true,
});

const createPhoneAction = (phone?: string): MapPointAction | null => {
    const cleanedPhone = sanitizeTextField(phone);
    if (!cleanedPhone) {
        return null;
    }

    return {
        id: 'call',
        label: 'Ara',
        href: createPhoneUrl(cleanedPhone),
    };
};

const compactActions = (actions: Array<MapPointAction | null>): MapPointAction[] => {
    return actions.filter((action): action is MapPointAction => action !== null);
};

/**
 * Uses izmir-open-data-js's toGeoJSON() and validates the resulting FeatureCollection
 * with Zod, guaranteeing RFC 7946 [longitude, latitude] -> Leaflet [latitude, longitude] safety.
 */
export const normalizeToValidatedGeoJson = <P extends Record<string, unknown>>(rawItems: P[]) => {
    const collection = toGeoJSON<P>(rawItems);
    const parsed = geoJsonFeatureCollectionSchema.safeParse(collection);
    if (!parsed.success) {
        return {type: "FeatureCollection" as const, features: []};
    }
    return parsed.data;
};

/**
 * Extracts validated Leaflet { latitude, longitude } coordinates from any municipal record
 * via izmir-open-data-js's extractCoordinates() helper.
 */
export const extractLeafletLatLng = (
    record: unknown,
): { latitude: number; longitude: number } | null => {
    const position = extractCoordinates(record);
    return geoJsonPositionToLatLng(position);
};

export const adaptEczanePayload = (rawPayload: unknown): MapPoint[] => {
    const {valid, droppedCount} = parseRecordArray<RawEczane>(rawPayload, rawEczaneSchema);
    const rawCount = Array.isArray(rawPayload) ? rawPayload.length : valid.length + droppedCount;
    const collection = normalizeToValidatedGeoJson(valid);
    const points: MapPoint[] = [];

    for (const feature of collection.features) {
        const coords = geoJsonPositionToLatLng(feature.geometry.coordinates);
        if (!coords) {
            continue;
        }

        const eczane = feature.properties as RawEczane;
        const title = sanitizeTextField(eczane.Adi) ?? 'İsimsiz Eczane';
        const subtitle = sanitizeTextField(eczane.Adres);
        const description = sanitizeTextField(eczane.BolgeAciklama);
        const badge = sanitizeTextField(eczane.Bolge);
        const phone = sanitizeTextField(eczane.Telefon);
        const formattedDate = sanitizeTextField(eczane.Tarih)
            ? formatDate(String(eczane.Tarih))
            : undefined;

        const detailLines: string[] = [
            `Telefon: ${phone ?? 'Bilinmiyor'}`,
        ];
        if (formattedDate) {
            detailLines.push(`Tarih: ${formattedDate}`);
        }

        points.push(
            createMapPoint({
                id: buildMapPointId('eczane', title, coords.latitude, coords.longitude),
                type: 'eczane',
                title,
                subtitle,
                description,
                latitude: coords.latitude,
                longitude: coords.longitude,
                district: badge,
                badge,
                detailLines,
                actions: compactActions([
                    createPhoneAction(phone),
                    createRouteAction(coords.latitude, coords.longitude),
                ]),
            }),
        );
    }

    return finalizeAdaptedPoints(rawCount, droppedCount, valid.length, points).points;
};

export const adaptOtoparkPayload = (rawPayload: unknown): MapPoint[] => {
    const {valid, droppedCount} = parseRecordArray<RawOtopark>(rawPayload, rawOtoparkSchema);
    const rawCount = Array.isArray(rawPayload) ? rawPayload.length : valid.length + droppedCount;
    const collection = normalizeToValidatedGeoJson(valid);
    const points: MapPoint[] = [];

    for (const feature of collection.features) {
        const coords = geoJsonPositionToLatLng(feature.geometry.coordinates);
        if (!coords) {
            continue;
        }

        const otopark = feature.properties as RawOtopark;
        const title = sanitizeTextField(otopark.name) ?? 'İsimsiz Otopark';
        const ufid = sanitizeTextField(otopark.ufid) ?? title;
        const free = typeof otopark.occupancy?.total?.free === 'number' ? otopark.occupancy.total.free : 0;
        const occupied = typeof otopark.occupancy?.total?.occupied === 'number' ? otopark.occupancy.total.occupied : 0;
        const totalCapacity = free + occupied;

        points.push(
            createMapPoint({
                id: buildMapPointId('otopark', ufid, coords.longitude, coords.latitude),
                type: 'otopark',
                title,
                subtitle: formatCleanAddress([otopark.provider, otopark.type], ' • '),
                description: otopark.nonstop ? '24 saat açık' : 'Çalışma saati bilgisi mevcut',
                latitude: coords.latitude,
                longitude: coords.longitude,
                badge: otopark.status === 'Opened' ? 'Açık' : 'Kapalı',
                detailLines: [
                    `Boş: ${free}`,
                    `Dolu: ${occupied}`,
                    `Toplam kapasite: ${totalCapacity}`,
                    `Ücretli: ${otopark.isPaid ? 'Evet' : 'Hayır'}`,
                ],
                actions: [createRouteAction(coords.latitude, coords.longitude)],
            }),
        );
    }

    return finalizeAdaptedPoints(rawCount, droppedCount, valid.length, points).points;
};

export const adaptOnemliYerPayload = (prefix: string, rawPayload: unknown): MapPoint[] => {
    const records = extractWrappedRecords(rawPayload);
    const {valid, droppedCount} = parseRecordArray<RawOnemliYer>(records, rawOnemliYerSchema);
    const collection = normalizeToValidatedGeoJson(valid);
    const points: MapPoint[] = [];

    for (const feature of collection.features) {
        const coords = geoJsonPositionToLatLng(feature.geometry.coordinates);
        if (!coords) {
            continue;
        }

        const item = feature.properties as RawOnemliYer;
        const title = sanitizeTextField(item.ADI) ?? 'İsimsiz Nokta';
        const ilce = sanitizeTextField(item.ILCE);
        const mahalle = sanitizeTextField(item.MAHALLE);
        const yol = sanitizeTextField(item.YOL);
        const kapiNo = sanitizeTextField(item.KAPINO);
        const description = sanitizeTextField(item.ACIKLAMA);

        points.push(
            createMapPoint({
                id: buildMapPointId(prefix, title, coords.latitude, coords.longitude),
                type: prefix,
                title,
                subtitle: formatCleanAddress([ilce, mahalle]),
                description,
                latitude: coords.latitude,
                longitude: coords.longitude,
                district: ilce,
                neighborhood: mahalle,
                badge: ilce,
                detailLines: [
                    `Yol: ${yol ?? 'Bilinmiyor'}`,
                    `Kapı No: ${kapiNo ?? 'Bilinmiyor'}`,
                ],
                actions: [createRouteAction(coords.latitude, coords.longitude)],
            }),
        );
    }

    return finalizeAdaptedPoints(records.length, droppedCount, valid.length, points).points;
};

export const adaptVapurPayload = (rawPayload: unknown): MapPoint[] => {
    const {valid, droppedCount} = parseRecordArray<RawVapurIskele>(rawPayload, rawVapurIskeleSchema);
    const rawCount = Array.isArray(rawPayload) ? rawPayload.length : valid.length + droppedCount;
    const collection = normalizeToValidatedGeoJson(valid);
    const points: MapPoint[] = [];

    for (const feature of collection.features) {
        const coords = geoJsonPositionToLatLng(feature.geometry.coordinates);
        if (!coords) {
            continue;
        }

        const iskele = feature.properties as RawVapurIskele;
        const title = sanitizeTextField(iskele.Adi) ?? 'İsimsiz Vapur İskelesi';

        points.push(
            createMapPoint({
                id: buildMapPointId('vapur', title, coords.latitude, coords.longitude),
                type: 'vapur',
                title,
                description: iskele.ArabaliVapurIskelesiMi
                    ? 'Arabalı Vapur İskelesi'
                    : 'Yolcu Vapur İskelesi',
                latitude: coords.latitude,
                longitude: coords.longitude,
                badge: iskele.ArabaliVapurIskelesiMi ? 'Arabalı Vapur' : 'Yolcu Vapuru',
                detailLines: [
                    `İskele Tipi: ${iskele.ArabaliVapurIskelesiMi ? 'Arabalı + Yolcu' : 'Yolcu'}`,
                ],
                actions: [createRouteAction(coords.latitude, coords.longitude)],
            }),
        );
    }

    return finalizeAdaptedPoints(rawCount, droppedCount, valid.length, points).points;
};
