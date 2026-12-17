import {z} from "zod";

const coordinateValueSchema = z.union([z.number(), z.string()]).optional().nullable();
const optionalTextSchema = z.union([z.string(), z.number()]).optional().nullable();

export const rawEczaneSchema = z
    .object({
        Adi: optionalTextSchema,
        Adres: optionalTextSchema,
        Bolge: optionalTextSchema,
        BolgeAciklama: optionalTextSchema,
        Telefon: optionalTextSchema,
        Tarih: optionalTextSchema,
        LokasyonX: coordinateValueSchema,
        LokasyonY: coordinateValueSchema,
        EczaneId: optionalTextSchema,
    })
    .passthrough();

export const rawOtoparkSchema = z
    .object({
        ufid: optionalTextSchema,
        name: optionalTextSchema,
        provider: optionalTextSchema,
        type: optionalTextSchema,
        status: optionalTextSchema,
        nonstop: z.boolean().optional().nullable(),
        isPaid: z.boolean().optional().nullable(),
        lat: coordinateValueSchema,
        lng: coordinateValueSchema,
        occupancy: z
            .object({
                total: z
                    .object({
                        free: z.number().optional().nullable(),
                        occupied: z.number().optional().nullable(),
                    })
                    .optional()
                    .nullable(),
            })
            .optional()
            .nullable(),
    })
    .passthrough();

export const rawOnemliYerSchema = z
    .object({
        ADI: optionalTextSchema,
        ILCE: optionalTextSchema,
        MAHALLE: optionalTextSchema,
        ACIKLAMA: optionalTextSchema,
        ENLEM: coordinateValueSchema,
        BOYLAM: coordinateValueSchema,
        YOL: optionalTextSchema,
        KAPINO: optionalTextSchema,
    })
    .passthrough();

export const rawOnemliYerWrapperSchema = z
    .object({
        onemliyer: z.array(z.unknown()),
    })
    .passthrough();

export const rawVapurIskeleSchema = z
    .object({
        IskeleId: optionalTextSchema,
        Adi: optionalTextSchema,
        Enlem: coordinateValueSchema,
        Boylam: coordinateValueSchema,
        ArabaliVapurIskelesiMi: z.boolean().optional().nullable(),
    })
    .passthrough();

export const geoJsonFeatureSchema = z.object({
    type: z.literal("Feature"),
    geometry: z.object({
        type: z.literal("Point"),
        coordinates: z.tuple([z.number().finite(), z.number().finite()]),
    }),
    properties: z.record(z.string(), z.unknown()),
    id: z.union([z.string(), z.number()]).optional(),
});

export const geoJsonFeatureCollectionSchema = z.object({
    type: z.literal("FeatureCollection"),
    features: z.array(geoJsonFeatureSchema),
});

export type RawEczane = z.infer<typeof rawEczaneSchema>;
export type RawOtopark = z.infer<typeof rawOtoparkSchema>;
export type RawOnemliYer = z.infer<typeof rawOnemliYerSchema>;
export type RawVapurIskele = z.infer<typeof rawVapurIskeleSchema>;

/**
 * Safely parses an unknown array payload item-by-item so one corrupted municipal
 * record never crashes the entire dataset.
 */
export const parseRecordArray = <T>(
    rawPayload: unknown,
    itemSchema: z.ZodType<T>,
): { valid: T[]; droppedCount: number } => {
    if (!Array.isArray(rawPayload)) {
        throw new Error("Beklenmeyen API yanıt formatı: dizi bekleniyordu.");
    }

    const valid: T[] = [];
    let droppedCount = 0;

    for (const item of rawPayload) {
        const result = itemSchema.safeParse(item);
        if (result.success) {
            valid.push(result.data);
        } else {
            droppedCount += 1;
        }
    }

    return {valid, droppedCount};
};

export const extractWrappedRecords = (rawPayload: unknown): unknown[] => {
    if (Array.isArray(rawPayload)) {
        return rawPayload;
    }

    const parsed = rawOnemliYerWrapperSchema.safeParse(rawPayload);
    if (parsed.success) {
        return parsed.data.onemliyer;
    }

    throw new Error("Beklenmeyen API yanıt formatı: onemliyer dizisi bulunamadı.");
};
