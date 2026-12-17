import {z} from 'zod';
import {izmirOpenDataClient} from './izmirOpenDataClient.ts';
import {executeWithResilience} from './mapDataAdapter.ts';

const ckanResourceSchema = z
    .object({
        id: z.string().optional(),
        name: z.string().optional().nullable(),
        format: z.string().optional().nullable(),
        url: z.string().optional().nullable(),
    })
    .passthrough();

const ckanPackageSchema = z
    .object({
        id: z.string(),
        name: z.string(),
        title: z.string().optional().nullable(),
        notes: z.string().optional().nullable(),
        organization: z
            .object({
                title: z.string().optional().nullable(),
                name: z.string().optional().nullable(),
            })
            .optional()
            .nullable(),
        metadata_modified: z.string().optional().nullable(),
        resources: z.array(ckanResourceSchema).optional().nullable(),
    })
    .passthrough();

const ckanSearchResultSchema = z
    .object({
        count: z.number().optional().default(0),
        results: z.array(z.unknown()).optional().default([]),
    })
    .passthrough();

export interface CkanDatasetSummary {
    id: string;
    name: string;
    title: string;
    notes: string;
    organization: string;
    modifiedAt?: string;
    portalUrl: string;
    formats: string[];
}

export interface CkanDiscoveryResponse {
    totalCount: number;
    datasets: CkanDatasetSummary[];
}

export const parseCkanSearchResponse = (raw: unknown): CkanDiscoveryResponse => {
    const parsed = ckanSearchResultSchema.safeParse(raw);
    if (!parsed.success) {
        return {totalCount: 0, datasets: []};
    }

    const datasets: CkanDatasetSummary[] = [];
    for (const item of parsed.data.results) {
        const pkg = ckanPackageSchema.safeParse(item);
        if (!pkg.success) {
            continue;
        }
        const data = pkg.data;
        const formats = Array.from(
            new Set(
                (data.resources ?? [])
                    .map((r) => r.format?.trim().toUpperCase())
                    .filter((f): f is string => Boolean(f)),
            ),
        );
        datasets.push({
            id: data.id,
            name: data.name,
            title: data.title?.trim() || data.name,
            notes: data.notes?.trim() || '',
            organization: data.organization?.title?.trim() || data.organization?.name?.trim() || 'İzmir Büyükşehir Belediyesi',
            modifiedAt: data.metadata_modified ?? undefined,
            portalUrl: `https://acikveri.bizizmir.com/dataset/${encodeURIComponent(data.name)}`,
            formats,
        });
    }

    return {
        totalCount: parsed.data.count,
        datasets,
    };
};

export const searchCkanDatasets = async (query: string, rows = 12): Promise<CkanDiscoveryResponse> => {
    const cleanedQuery = query.trim();
    return executeWithResilience('searchCkanDatasets', async () => {
        const raw = await izmirOpenDataClient.ckan.searchPackages(cleanedQuery || '*:*', {rows});
        return parseCkanSearchResponse(raw);
    });
};
