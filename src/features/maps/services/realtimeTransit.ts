import {z} from 'zod';
import {izmirOpenDataClient} from './izmirOpenDataClient.ts';
import {executeWithResilience, extractLeafletLatLng} from './mapDataAdapter.ts';
import {sanitizeTextField} from '../utils/mapPointBuilders.ts';

const nearbyStopSchema = z
    .object({
        DurakId: z.union([z.number(), z.string()]),
        Adi: z.string().optional().nullable(),
        Mesafe: z.union([z.number(), z.string()]).optional().nullable(),
        KoorX: z.union([z.number(), z.string()]).optional().nullable(),
        KoorY: z.union([z.number(), z.string()]).optional().nullable(),
    })
    .passthrough();

const approachingBusSchema = z
    .object({
        HatNumarasi: z.union([z.number(), z.string()]).optional().nullable(),
        HatAdi: z.string().optional().nullable(),
        KalanDurakSayisi: z.union([z.number(), z.string()]).optional().nullable(),
        KoorX: z.union([z.number(), z.string()]).optional().nullable(),
        KoorY: z.union([z.number(), z.string()]).optional().nullable(),
    })
    .passthrough();

const bisimStationSchema = z
    .object({
        IstasyonId: z.union([z.number(), z.string()]).optional().nullable(),
        IstasyonAdi: z.string().optional().nullable(),
        ADI: z.string().optional().nullable(),
        BisikletSayisi: z.union([z.number(), z.string()]).optional().nullable(),
        Kapasite: z.union([z.number(), z.string()]).optional().nullable(),
        Durumu: z.union([z.number(), z.string()]).optional().nullable(),
    })
    .passthrough();

export interface EshotNearbyStop {
    stopId: number;
    name: string;
    distanceMeters: number | null;
}

export interface EshotApproachingBus {
    lineNumber: string;
    lineName: string;
    stopsRemaining: number | null;
}

export interface BisimStationStatus {
    id: string;
    name: string;
    bikesAvailable: number | null;
    capacity: number | null;
    isActive: boolean;
    latitude: number | null;
    longitude: number | null;
}

export const parseNearbyEshotStops = (raw: unknown): EshotNearbyStop[] => {
    if (!Array.isArray(raw)) return [];
    const stops: EshotNearbyStop[] = [];
    for (const item of raw) {
        const parsed = nearbyStopSchema.safeParse(item);
        if (!parsed.success) continue;
        const stopId = Number(parsed.data.DurakId);
        if (!Number.isFinite(stopId)) continue;
        const rawDist = parsed.data.Mesafe !== null && parsed.data.Mesafe !== undefined ? Number(parsed.data.Mesafe) : NaN;
        stops.push({
            stopId,
            name: sanitizeTextField(parsed.data.Adi) ?? `Durak #${stopId}`,
            distanceMeters: Number.isFinite(rawDist) && rawDist >= 0 ? Math.round(rawDist) : null,
        });
    }
    return stops.sort((a, b) => (a.distanceMeters ?? Number.POSITIVE_INFINITY) - (b.distanceMeters ?? Number.POSITIVE_INFINITY));
};

export const parseApproachingBuses = (raw: unknown): EshotApproachingBus[] => {
    if (!Array.isArray(raw)) return [];
    const buses: EshotApproachingBus[] = [];
    for (const item of raw) {
        const parsed = approachingBusSchema.safeParse(item);
        if (!parsed.success) continue;
        const lineNumber = sanitizeTextField(parsed.data.HatNumarasi) ?? '?';
        const lineName = sanitizeTextField(parsed.data.HatAdi) ?? 'ESHOT Hattı';
        const rem =
            parsed.data.KalanDurakSayisi !== null && parsed.data.KalanDurakSayisi !== undefined
                ? Number(parsed.data.KalanDurakSayisi)
                : NaN;
        buses.push({
            lineNumber,
            lineName,
            stopsRemaining: Number.isFinite(rem) && rem >= 0 ? Math.round(rem) : null,
        });
    }
    return buses.sort((a, b) => (a.stopsRemaining ?? 999) - (b.stopsRemaining ?? 999));
};

export const parseBisimAvailability = (raw: unknown): BisimStationStatus[] => {
    const items = Array.isArray(raw)
        ? raw
        : raw && typeof raw === 'object' && Array.isArray((raw as { onemliyer?: unknown[] }).onemliyer)
            ? (raw as { onemliyer: unknown[] }).onemliyer
            : [];

    const stations: BisimStationStatus[] = [];
    for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const parsed = bisimStationSchema.safeParse(item);
        if (!parsed.success) continue;
        const name = sanitizeTextField(parsed.data.IstasyonAdi) ?? sanitizeTextField(parsed.data.ADI) ?? `BİSİM #${i + 1}`;
        const bikes =
            parsed.data.BisikletSayisi !== null && parsed.data.BisikletSayisi !== undefined
                ? Number(parsed.data.BisikletSayisi)
                : NaN;
        const cap =
            parsed.data.Kapasite !== null && parsed.data.Kapasite !== undefined
                ? Number(parsed.data.Kapasite)
                : NaN;
        const coords = extractLeafletLatLng(item);
        const statusVal = parsed.data.Durumu;
        const isActive = statusVal === undefined || statusVal === null || String(statusVal) !== '0';

        stations.push({
            id: String(parsed.data.IstasyonId ?? `bisim-${i}`),
            name,
            bikesAvailable: Number.isFinite(bikes) && bikes >= 0 ? bikes : null,
            capacity: Number.isFinite(cap) && cap >= 0 ? cap : null,
            isActive,
            latitude: coords?.latitude ?? null,
            longitude: coords?.longitude ?? null,
        });
    }
    return stations;
};

export const fetchNearbyEshotStops = async (latitude: number, longitude: number): Promise<EshotNearbyStop[]> => {
    return executeWithResilience('fetchNearbyEshotStops', async () => {
        const raw = await izmirOpenDataClient.eshot.getYakinDurakList(latitude, longitude);
        return parseNearbyEshotStops(raw);
    });
};

export const fetchApproachingBuses = async (stopId: number): Promise<EshotApproachingBus[]> => {
    return executeWithResilience('fetchApproachingBuses', async () => {
        const raw = await izmirOpenDataClient.eshot.getDuragaYaklasanOtobusList(stopId);
        return parseApproachingBuses(raw);
    });
};

export const fetchBisimAvailability = async (): Promise<BisimStationStatus[]> => {
    return executeWithResilience('fetchBisimAvailability', async () => {
        const raw = await izmirOpenDataClient.bisim.getIstasyonList();
        return parseBisimAvailability(raw);
    });
};
