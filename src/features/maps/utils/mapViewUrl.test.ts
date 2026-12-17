import {describe, expect, it} from 'vitest';
import {isSameMapView, readMapViewFromSearch, writeMapViewToSearch} from './mapViewUrl.ts';

describe('map view URL state', () => {
    it('reads a complete, in-range view', () => {
        expect(readMapViewFromSearch('?map=otoparklar&lat=38.42&lng=27.14&z=13')).toEqual({lat: 38.42, lng: 27.14, zoom: 13});
    });

    it.each([
        '?lat=38.42&lng=27.14',
        '?lat=abc&lng=27.14&z=12',
        '?lat=95&lng=27.14&z=12',
        '?lat=38.42&lng=190&z=12',
        '?lat=38.42&lng=27.14&z=25',
        '?lat=&lng=27.14&z=12',
    ])('ignores incomplete or invalid values: %s', (search) => {
        expect(readMapViewFromSearch(search)).toBeNull();
    });

    it('writes rounded values and keeps other params', () => {
        const next = writeMapViewToSearch('?map=otoparklar&q=Konak', {lat: 38.4236999, lng: 27.142812345, zoom: 13.456});
        const params = new URLSearchParams(next);
        expect(params.get('map')).toBe('otoparklar');
        expect(params.get('q')).toBe('Konak');
        expect(params.get('lat')).toBe('38.42370');
        expect(params.get('lng')).toBe('27.14281');
        expect(params.get('z')).toBe('13.46');
    });

    it('removes the view when given null', () => {
        expect(writeMapViewToSearch('?map=a&lat=1&lng=2&z=10', null)).toBe('?map=a');
        expect(writeMapViewToSearch('?lat=1&lng=2&z=10', null)).toBe('');
    });

    it('compares views at URL precision', () => {
        expect(isSameMapView({lat: 38.423701, lng: 27.1, zoom: 12}, {lat: 38.423704, lng: 27.1, zoom: 12})).toBe(true);
        expect(isSameMapView({lat: 38.4237, lng: 27.1, zoom: 12}, {lat: 38.4238, lng: 27.1, zoom: 12})).toBe(false);
        expect(isSameMapView(null, null)).toBe(true);
    });
});
