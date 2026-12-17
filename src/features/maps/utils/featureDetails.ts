export interface FeatureAttribute {
    /** Field name when the source line is "Label: value"; absent for free-text lines. */
    label?: string;
    value: string;
}

const MISSING_VALUE_PATTERN = /^(bilinmiyor|belirtilmemiş|yok|-|—|n\/a|null|undefined)$/i;

/**
 * Turns adapter detail lines ("Telefon: 0232 …") into label/value pairs for a
 * definition list. Lines whose value is a "not known" placeholder are dropped
 * so the panel shows only data the source actually provides.
 */
export const parseDetailLines = (lines: ReadonlyArray<string> | undefined): FeatureAttribute[] => {
    if (!lines) {
        return [];
    }

    const attributes: FeatureAttribute[] = [];
    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (line.length === 0) {
            continue;
        }
        const separatorIndex = line.indexOf(':');
        if (separatorIndex > 0 && separatorIndex < line.length - 1) {
            const label = line.slice(0, separatorIndex).trim();
            const value = line.slice(separatorIndex + 1).trim();
            if (value.length === 0 || MISSING_VALUE_PATTERN.test(value)) {
                continue;
            }
            attributes.push({label, value});
            continue;
        }
        if (!MISSING_VALUE_PATTERN.test(line)) {
            attributes.push({value: line});
        }
    }
    return attributes;
};

/** "38.41890, 27.12870" (5 decimals ≈ 1 m), the format most map tools accept on paste. */
export const formatCoordinates = (latitude: number, longitude: number): string =>
    `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

export const formatSyncTime = (timestamp: number | null | undefined): string | null => {
    if (!timestamp || !Number.isFinite(timestamp)) {
        return null;
    }
    return new Date(timestamp).toLocaleString('tr-TR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};
