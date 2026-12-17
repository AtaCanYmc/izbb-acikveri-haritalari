/** Camera position shared through the URL: `?lat=38.42370&lng=27.14280&z=13`. */
export interface MapViewState {
    lat: number;
    lng: number;
    zoom: number;
}

export const MAP_VIEW_PARAMS = ['lat', 'lng', 'z'] as const;

const MIN_ZOOM = 3;
const MAX_ZOOM = 20;

const parseNumber = (value: string | null): number | null => {
    if (value === null || value.trim() === '') return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
};

/**
 * Reads the camera from a query string. All three values must be present and
 * in range, otherwise the map falls back to fitting the dataset.
 */
export const readMapViewFromSearch = (search: string): MapViewState | null => {
    const params = new URLSearchParams(search);
    const lat = parseNumber(params.get('lat'));
    const lng = parseNumber(params.get('lng'));
    const zoom = parseNumber(params.get('z'));
    if (lat === null || lng === null || zoom === null) return null;
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
    if (zoom < MIN_ZOOM || zoom > MAX_ZOOM) return null;
    return {lat, lng, zoom};
};

/** 5 decimals is about 1 m at İzmir's latitude, enough for a shared view. */
const formatCoordinate = (value: number) => value.toFixed(5);
const formatZoom = (value: number) => String(Math.round(value * 100) / 100);

/** Returns `search` with the camera set, or removed when `view` is null. Other params are kept. */
export const writeMapViewToSearch = (search: string, view: MapViewState | null): string => {
    const params = new URLSearchParams(search);
    if (view) {
        params.set('lat', formatCoordinate(view.lat));
        params.set('lng', formatCoordinate(view.lng));
        params.set('z', formatZoom(view.zoom));
    } else {
        MAP_VIEW_PARAMS.forEach((key) => params.delete(key));
    }
    const query = params.toString();
    return query ? `?${query}` : '';
};

export const isSameMapView = (a: MapViewState | null, b: MapViewState | null): boolean => {
    if (!a || !b) return a === b;
    return formatCoordinate(a.lat) === formatCoordinate(b.lat)
        && formatCoordinate(a.lng) === formatCoordinate(b.lng)
        && formatZoom(a.zoom) === formatZoom(b.zoom);
};
