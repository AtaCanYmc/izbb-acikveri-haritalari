import L from 'leaflet';
import {getMarkerGlyph} from './markerGlyphs.ts';

/** Fallback marker colour when a map's category has no accent (İzmir blue). */
export const DEFAULT_MARKER_COLOR = '#0369a1';

const MARKER_SIZE = {width: 30, height: 38};
const SELECTED_MARKER_SIZE = {width: 36, height: 45};

/** Matches the --select token; SVG attributes cannot read CSS variables. */
const SELECTED_STROKE = '#f59e0b';

const isSafeColor = (value: string) => /^#[0-9a-f]{3,8}$/i.test(value);

const buildMarkerHtml = (glyph: string, color: string, isSelected: boolean) => {
    const {width, height} = isSelected ? SELECTED_MARKER_SIZE : MARKER_SIZE;
    const glyphSize = isSelected ? 18 : 15;
    return `
        <svg class="km-marker__pin" width="${width}" height="${height}" viewBox="0 0 30 38" aria-hidden="true" focusable="false">
            <path d="M15 37.5c-.4 0-.8-.2-1-.5C9.6 31.6 1 23.4 1 15a14 14 0 0 1 28 0c0 8.4-8.6 16.6-13 22-.2.3-.6.5-1 .5z"
                  fill="${color}" stroke="${isSelected ? SELECTED_STROKE : '#ffffff'}" stroke-width="${isSelected ? 2.5 : 2}"/>
        </svg>
        <svg class="km-marker__glyph" width="${glyphSize}" height="${glyphSize}" viewBox="0 0 24 24" fill="none"
             stroke="#ffffff" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
            ${glyph}
        </svg>
    `;
};

const iconCache = new Map<string, L.DivIcon>();

/**
 * Category-coloured pin with a type glyph. Icons are cached per
 * (type, colour, selected) so re-renders do not allocate new DivIcons.
 * The icon box matches the visible pin so the hit area and focus ring are real.
 */
export const getMapIcon = (type: string, isSelected: boolean, color: string = DEFAULT_MARKER_COLOR): L.DivIcon => {
    const safeColor = isSafeColor(color) ? color : DEFAULT_MARKER_COLOR;
    const cacheKey = `${type}|${safeColor}|${isSelected ? 1 : 0}`;
    const cached = iconCache.get(cacheKey);
    if (cached) {
        return cached;
    }
    const {width, height} = isSelected ? SELECTED_MARKER_SIZE : MARKER_SIZE;
    const icon = L.divIcon({
        className: isSelected ? 'km-marker km-marker--selected' : 'km-marker',
        html: buildMarkerHtml(getMarkerGlyph(type), safeColor, isSelected),
        iconSize: [width, height],
        iconAnchor: [width / 2, height],
        popupAnchor: [0, -height],
    });
    iconCache.set(cacheKey, icon);
    return icon;
};

/** Cluster bubble: neutral surface with a category-coloured ring; size grows with count. */
export const createClusterIcon = (count: number, color: string = DEFAULT_MARKER_COLOR): L.DivIcon => {
    const safeColor = isSafeColor(color) ? color : DEFAULT_MARKER_COLOR;
    const size = count >= 100 ? 46 : count >= 20 ? 40 : 34;
    const label = count >= 1000 ? `${Math.round(count / 100) / 10}k` : String(count);
    return L.divIcon({
        className: 'km-cluster',
        html: `<span class="km-cluster__bubble" style="--km-cluster-color:${safeColor};width:${size}px;height:${size}px">${label}</span>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
    });
};

export const userIcon = L.divIcon({
    className: 'km-user-location',
    html: '<span class="km-user-location__halo"></span><span class="km-user-location__dot"></span>',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
});
