import {mapRegistry} from '../config/mapRegistry.ts';
import type {MapDefinition} from '../types/mapData.ts';
import {searchMaps} from './searchUtils.ts';

export interface MapSwitcherSection {
    label: string;
    recent?: boolean;
    maps: MapDefinition[];
}

const RECENT_LIMIT = 5;

const groupByCategory = (maps: MapDefinition[]): MapSwitcherSection[] => {
    const groups = new Map<string, MapDefinition[]>();
    for (const map of maps) {
        const list = groups.get(map.category) ?? [];
        list.push(map);
        groups.set(map.category, list);
    }
    return Array.from(groups, ([label, items]) => ({label, maps: items}));
};

/** Builds the switcher sections: recents first when there is no query, otherwise matches. */
export const buildMapSwitcherSections = (
    query: string,
    recentIds: string[],
    maps: MapDefinition[] = mapRegistry,
): MapSwitcherSection[] => {
    if (query.trim()) {
        const matches = searchMaps(maps, query);
        return matches.length > 0 ? [{label: `${matches.length} sonuç`, maps: matches}] : [];
    }
    const byId = new Map(maps.map((map) => [map.id, map]));
    const recent = recentIds
        .map((id) => byId.get(id))
        .filter((map): map is MapDefinition => Boolean(map))
        .slice(0, RECENT_LIMIT);
    const sections = groupByCategory(maps);
    return recent.length > 0 ? [{label: 'Son görüntülenenler', recent: true, maps: recent}, ...sections] : sections;
};
