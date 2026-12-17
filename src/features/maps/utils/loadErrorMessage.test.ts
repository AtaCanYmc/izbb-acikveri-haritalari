import {describe, expect, it} from 'vitest';
import {DEFAULT_LOAD_ERROR_MESSAGE, describeLoadError} from './loadErrorMessage.ts';

describe('describeLoadError', () => {
    it('maps browser network failures to the default Turkish message', () => {
        expect(describeLoadError('Failed to fetch')).toBe(DEFAULT_LOAD_ERROR_MESSAGE);
        expect(describeLoadError('NetworkError when attempting to fetch resource.')).toBe(DEFAULT_LOAD_ERROR_MESSAGE);
        expect(describeLoadError(null)).toBe(DEFAULT_LOAD_ERROR_MESSAGE);
    });

    it('distinguishes server and client HTTP errors', () => {
        expect(describeLoadError('Request failed with status 503')).toContain('sunucu hatası');
        expect(describeLoadError('HTTP 404 Not Found')).toContain('Kaynak bağlantısından');
    });

    it('keeps app-authored Turkish messages without internal labels', () => {
        expect(describeLoadError('[loadHospitals] İstek zaman aşımına uğradı (8000ms)')).toBe('İstek zaman aşımına uğradı');
        expect(describeLoadError('API zaman aşımı')).toBe('API zaman aşımı');
    });

    it('never echoes unknown raw messages', () => {
        expect(describeLoadError('TypeError: x is undefined at foo.js:1')).toBe(DEFAULT_LOAD_ERROR_MESSAGE);
    });
});
