import {useCallback, useEffect, useMemo, useState} from "react";
import {getMapDefinitionById} from "../config/mapRegistry.ts";
import {MAP_VIEW_PARAMS} from "../utils/mapViewUrl.ts";

export const MAP_QUERY_PARAM_NAME = 'map';
const MAP_QUERY_PARAM = MAP_QUERY_PARAM_NAME;

const readMapIdFromUrl = () => {
    const searchParams = new URLSearchParams(window.location.search);
    return searchParams.get(MAP_QUERY_PARAM);
};

const writeMapIdToUrl = (mapId: string | null) => {
    const searchParams = new URLSearchParams(window.location.search);
    // A camera position belongs to the map it was taken on.
    if (mapId !== searchParams.get(MAP_QUERY_PARAM)) {
        MAP_VIEW_PARAMS.forEach((key) => searchParams.delete(key));
    }
    if (mapId) {
        searchParams.set(MAP_QUERY_PARAM, mapId);
    } else {
        searchParams.delete(MAP_QUERY_PARAM);
    }
    const query = searchParams.toString();
    const nextUrl = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
    window.history.pushState({}, '', nextUrl);
};

export const useMapQueryParam = () => {
    const [activeMapId, setActiveMapId] = useState<string | null>(readMapIdFromUrl);

    useEffect(() => {
        const syncWithBrowserNavigation = () => {
            setActiveMapId(readMapIdFromUrl());
        };

        window.addEventListener('popstate', syncWithBrowserNavigation);
        return () => window.removeEventListener('popstate', syncWithBrowserNavigation);
    }, []);

    const activeMap = useMemo(() => {
        if (!activeMapId) return null;
        return getMapDefinitionById(activeMapId);
    }, [activeMapId]);

    const setMapId = useCallback((mapId: string | null) => {
        writeMapIdToUrl(mapId);
        setActiveMapId(mapId);
    }, []);

    return {
        activeMap,
        activeMapId: activeMap?.id ?? null,
        setMapId,
    };
};
