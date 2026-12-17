import {useCallback, useEffect, useRef} from 'react';
import {MAP_QUERY_PARAM_NAME} from './useMapQueryParam.ts';
import {writeMapViewToSearch, type MapViewState} from '../utils/mapViewUrl.ts';

const WRITE_DELAY_MS = 250;

/**
 * Mirrors the map camera into `lat`, `lng` and `z` with replaceState, so a
 * copied link or a reload opens the same view. Writes are debounced and only
 * apply while `mapId` is still the map in the URL.
 */
export const useMapViewUrl = (mapId: string | null) => {
    const timerRef = useRef<number | undefined>(undefined);

    useEffect(() => () => window.clearTimeout(timerRef.current), []);

    return useCallback((view: MapViewState) => {
        window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
            const {pathname, search, hash} = window.location;
            if (!mapId || new URLSearchParams(search).get(MAP_QUERY_PARAM_NAME) !== mapId) {
                return;
            }
            const nextSearch = writeMapViewToSearch(search, view);
            if (nextSearch !== search) {
                window.history.replaceState(window.history.state, '', `${pathname}${nextSearch}${hash}`);
            }
        }, WRITE_DELAY_MS);
    }, [mapId]);
};
