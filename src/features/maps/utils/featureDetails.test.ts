import {describe, expect, it} from 'vitest';
import {formatCoordinates, formatSyncTime, parseDetailLines} from './featureDetails.ts';

describe('parseDetailLines', () => {
    it('splits label/value pairs and keeps free text', () => {
        expect(parseDetailLines(['Telefon: 0232 444 11 22', 'Arabalı vapur iskelesi'])).toEqual([
            {label: 'Telefon', value: '0232 444 11 22'},
            {value: 'Arabalı vapur iskelesi'},
        ]);
    });

    it('drops placeholder values instead of showing them', () => {
        expect(parseDetailLines(['Yol: Bilinmiyor', 'Kapı No: bilinmiyor', 'Boş: 0', '  '])).toEqual([
            {label: 'Boş', value: '0'},
        ]);
    });

    it('keeps values that contain colons, such as times', () => {
        expect(parseDetailLines(['Tarih: 17.12.2026 00:00'])).toEqual([{label: 'Tarih', value: '17.12.2026 00:00'}]);
    });

    it('handles missing input', () => {
        expect(parseDetailLines(undefined)).toEqual([]);
    });
});

describe('formatters', () => {
    it('formats coordinates with five decimals', () => {
        expect(formatCoordinates(38.4189, 27.1287)).toBe('38.41890, 27.12870');
    });

    it('returns null for missing sync time', () => {
        expect(formatSyncTime(null)).toBeNull();
        expect(formatSyncTime(Date.UTC(2026, 11, 17, 9, 30))).toMatch(/2026/);
    });
});
