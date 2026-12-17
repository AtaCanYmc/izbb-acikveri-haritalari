import {useId, useState, type ReactNode} from 'react';
import clsx from 'clsx';
import {ChevronDown, ListTree} from 'lucide-react';
import {getMarkerGlyph} from '../../../components/map/markerGlyphs.ts';
import {DESKTOP_MEDIA_QUERY} from '../hooks/useMediaQuery.ts';

export interface MapLegendProps {
    /** Name of the active layer, e.g. "Nöbetçi Eczaneler". */
    layerTitle: string;
    color: string;
    /** Point type used for the pin glyph (the layer's first point). */
    glyphType?: string;
    engine: 'raster' | 'vector';
    showHeatmap?: boolean;
    nearbyRadiusKm?: number | null;
    hasUserLocation?: boolean;
    hasRoute?: boolean;
    hasMeasurement?: boolean;
}

/**
 * Swatch colours mirror the map: SELECTED_STROKE in mapIcons.tsx, the user dot in
 * index.css and the overlay styles in mapEngine.ts / leafletMapEngine.ts.
 */
const SELECTED_STROKE = '#f59e0b';

const Pin = ({color, glyphType, selected = false}: {color: string; glyphType?: string; selected?: boolean}) => (
    <span className="relative inline-flex h-[22px] w-[18px] items-start justify-center">
        <svg width="18" height="22" viewBox="0 0 30 38" aria-hidden="true" focusable="false">
            <path
                d="M15 37.5c-.4 0-.8-.2-1-.5C9.6 31.6 1 23.4 1 15a14 14 0 0 1 28 0c0 8.4-8.6 16.6-13 22-.2.3-.6.5-1 .5z"
                fill={color}
                stroke={selected ? SELECTED_STROKE : '#ffffff'}
                strokeWidth={selected ? 3 : 2}
            />
        </svg>
        {glyphType !== undefined && (
            <svg
                className="absolute top-[3px]"
                width="10"
                height="10"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
                // Glyphs are static lucide path data from markerGlyphs.ts, never user input.
                dangerouslySetInnerHTML={{__html: getMarkerGlyph(glyphType)}}
            />
        )}
    </span>
);

const Dot = ({color, ring, size = 12}: {color: string; ring?: string; size?: number}) => (
    <span
        aria-hidden="true"
        className="inline-block shrink-0 rounded-full"
        style={{width: size, height: size, backgroundColor: color, boxShadow: ring ? `0 0 0 2px ${ring}` : undefined}}
    />
);

const Item = ({swatch, children}: {swatch: ReactNode; children: ReactNode}) => (
    <li className="flex items-center gap-2.5">
        <span aria-hidden="true" className="flex w-6 shrink-0 items-center justify-center">{swatch}</span>
        <span className="min-w-0">{children}</span>
    </li>
);

/**
 * Collapsible key for the map symbols. It lists only what is on the map right
 * now: overlays appear when they are switched on.
 */
export const MapLegend = ({
    layerTitle,
    color,
    glyphType,
    engine,
    showHeatmap = false,
    nearbyRadiusKm = null,
    hasUserLocation = false,
    hasRoute = false,
    hasMeasurement = false,
}: MapLegendProps) => {
    const panelId = useId();
    const [open, setOpen] = useState(() =>
        typeof window !== 'undefined' && typeof window.matchMedia === 'function'
            ? window.matchMedia(DESKTOP_MEDIA_QUERY).matches
            : false,
    );

    return (
        <div className="pointer-events-auto w-max max-w-[16rem] overflow-hidden rounded-card border border-line bg-surface-raised text-xs text-fg shadow-e2 backdrop-blur">
            <button
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen((value) => !value)}
                className="flex w-full items-center gap-2 px-3 py-2 font-semibold hover:bg-surface-2"
            >
                <ListTree size={14} aria-hidden="true" className="text-fg-muted"/>
                <span className="flex-1 text-left">Gösterge</span>
                <ChevronDown
                    size={14}
                    aria-hidden="true"
                    className={clsx('text-fg-muted transition-transform duration-(--dur-fast)', open && 'rotate-180')}
                />
            </button>
            {open && (
                <ul id={panelId} aria-label="Harita göstergesi" className="space-y-1.5 border-t border-line px-3 py-2.5">
                    {engine === 'raster' ? (
                        <>
                            <Item swatch={<Pin color={color} glyphType={glyphType}/>}>{layerTitle}</Item>
                            <Item swatch={<Pin color={color} glyphType={glyphType} selected/>}>Seçili konum</Item>
                            <Item swatch={<Dot color="var(--surface)" ring={color} size={14}/>}>Küme (sayı = konum adedi)</Item>
                        </>
                    ) : (
                        <>
                            <Item swatch={<Dot color={color} ring="#ffffff"/>}>{layerTitle}</Item>
                            <Item swatch={<Dot color={color} ring={SELECTED_STROKE} size={14}/>}>Seçili konum</Item>
                            <Item swatch={<Dot color="var(--surface)" ring={color} size={14}/>}>Küme (sayı = konum adedi)</Item>
                        </>
                    )}
                    {hasUserLocation && (
                        <Item swatch={<Dot color="#2563eb" ring="#ffffff" size={10}/>}>Konumunuz</Item>
                    )}
                    {/* Heatmap, nearby radius and measurement are drawn by the raster view only. */}
                    {engine === 'raster' && nearbyRadiusKm !== null && (
                        <Item swatch={<span className="block h-3.5 w-3.5 rounded-full border-2 border-dashed" style={{borderColor: '#0284c7', backgroundColor: 'rgba(56, 189, 248, 0.15)'}}/>}>
                            Yakınımda: {nearbyRadiusKm} km
                        </Item>
                    )}
                    {engine === 'raster' && showHeatmap && (
                        <Item swatch={<span className="block h-2.5 w-6 rounded-full" style={{background: 'linear-gradient(to right, #0ea5e9, #f97316, #ef4444)'}}/>}>
                            Yoğunluk (düşük → yüksek)
                        </Item>
                    )}
                    {hasRoute && (
                        <Item swatch={<span className="block h-0 w-6 border-t-[3px]" style={{borderColor: '#6d28d9'}}/>}>Çok duraklı rota</Item>
                    )}
                    {engine === 'raster' && hasMeasurement && (
                        <Item swatch={<span className="block h-0 w-6 border-t-2 border-dashed" style={{borderColor: '#7c3aed'}}/>}>Mesafe ölçümü</Item>
                    )}
                </ul>
            )}
        </div>
    );
};
