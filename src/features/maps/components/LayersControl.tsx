import {useEffect, useId, useRef, useState} from 'react';
import clsx from 'clsx';
import {Layers} from 'lucide-react';
import {NEARBY_RADIUS_OPTIONS_KM} from '../utils/geospatial.ts';

export interface LayersControlProps {
    mapEngine: 'raster' | 'vector';
    onSetMapEngine: (engine: 'raster' | 'vector') => void;
    showHeatmap: boolean;
    onToggleHeatmap: (next: boolean) => void;
    nearbyOnly: boolean;
    radiusKm: number;
    hasUserLocation: boolean;
    onUpdateNearby: (patch: {nearbyOnly?: boolean; radiusKm?: number}) => void;
    /** Lets the parent lift its stacking layer while the popover is open. */
    onOpenChange?: (open: boolean) => void;
}

const ENGINES: Array<{id: 'raster' | 'vector'; label: string; hint: string}> = [
    {id: 'raster', label: 'Raster', hint: 'Leaflet, işaretçiler ve kümeler'},
    {id: 'vector', label: 'Vektör', hint: 'MapLibre GL, büyük veri için'},
];

const optionClass = (active: boolean) =>
    clsx(
        'rounded-control border px-2 py-1 text-[11px] font-semibold transition-colors duration-(--dur-fast)',
        active ? 'border-accent bg-accent-soft text-accent-fg' : 'border-line text-fg-muted hover:border-line-strong hover:text-fg',
    );

/**
 * Map display options in one place: engine, heatmap and the "near me" ring.
 * A non-modal disclosure: Escape or a click outside closes it and focus returns
 * to the button.
 */
export const LayersControl = ({
    mapEngine,
    onSetMapEngine,
    showHeatmap,
    onToggleHeatmap,
    nearbyOnly,
    radiusKm,
    hasUserLocation,
    onUpdateNearby,
    onOpenChange,
}: LayersControlProps) => {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        onOpenChange?.(open);
    }, [open, onOpenChange]);
    const panelId = useId();
    const rootRef = useRef<HTMLDivElement | null>(null);
    const buttonRef = useRef<HTMLButtonElement | null>(null);
    const activeCount = Number(showHeatmap) + Number(nearbyOnly) + Number(mapEngine === 'vector');

    useEffect(() => {
        if (!open) return;
        const onPointerDown = (event: PointerEvent) => {
            if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                // Keep page-level Escape handlers (closing details) out of it.
                event.stopPropagation();
                setOpen(false);
                buttonRef.current?.focus();
            }
        };
        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('keydown', onKeyDown, true);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown, true);
        };
    }, [open]);

    return (
        <div ref={rootRef} className="pointer-events-auto relative">
            <button
                ref={buttonRef}
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen((value) => !value)}
                className="flex items-center gap-2 rounded-card border border-line bg-surface-raised px-3 py-2 text-xs font-semibold text-fg shadow-e2 hover:bg-surface-2"
            >
                <Layers size={14} aria-hidden="true" className="text-fg-muted"/>
                Katmanlar
                {activeCount > 0 && (
                    <span className="rounded-full bg-accent px-1.5 text-[10px] leading-4 text-on-accent" aria-label={`${activeCount} seçenek açık`}>
                        {activeCount}
                    </span>
                )}
            </button>
            {open && (
                <div
                    id={panelId}
                    role="group"
                    aria-label="Harita katmanları"
                    className="absolute bottom-full right-0 z-(--z-popover) mb-2 w-64 space-y-3 rounded-card border border-line bg-surface-raised p-3 text-xs text-fg shadow-e3"
                >
                    <fieldset>
                        <legend className="mb-1.5 font-semibold">Harita motoru</legend>
                        <div className="grid grid-cols-2 gap-1.5">
                            {ENGINES.map((engine) => (
                                <label
                                    key={engine.id}
                                    className={clsx(optionClass(mapEngine === engine.id), 'cursor-pointer focus-within:ring-2 focus-within:ring-accent')}
                                >
                                    <input
                                        type="radio"
                                        name={`${panelId}-engine`}
                                        className="sr-only"
                                        checked={mapEngine === engine.id}
                                        onChange={() => onSetMapEngine(engine.id)}
                                    />
                                    <span className="block">{engine.label}</span>
                                    <span className="block text-[10px] font-normal text-fg-subtle">{engine.hint}</span>
                                </label>
                            ))}
                        </div>
                    </fieldset>

                    <label className="flex cursor-pointer items-center justify-between gap-3">
                        <span>
                            <span className="block font-semibold">Isı haritası</span>
                            <span className="block text-[10px] text-fg-subtle">Nokta yoğunluğunu renkle gösterir</span>
                        </span>
                        <input
                            type="checkbox"
                            role="switch"
                            checked={showHeatmap}
                            onChange={(event) => onToggleHeatmap(event.target.checked)}
                            className="h-4 w-4 accent-(--accent)"
                        />
                    </label>

                    <fieldset disabled={!hasUserLocation && !nearbyOnly} className="space-y-1.5 disabled:opacity-60">
                        <label className="flex cursor-pointer items-center justify-between gap-3">
                            <span>
                                <span className="block font-semibold">Yakınımdakiler</span>
                                <span className="block text-[10px] text-fg-subtle">
                                    {hasUserLocation ? 'Listeyi süzer ve yarıçapı haritada çizer' : 'Konum izni gerekiyor'}
                                </span>
                            </span>
                            <input
                                type="checkbox"
                                role="switch"
                                checked={nearbyOnly}
                                onChange={(event) => onUpdateNearby({nearbyOnly: event.target.checked})}
                                className="h-4 w-4 accent-(--accent)"
                            />
                        </label>
                        {nearbyOnly && (
                            <div role="radiogroup" aria-label="Yarıçap" className="flex flex-wrap gap-1">
                                {NEARBY_RADIUS_OPTIONS_KM.map((km) => (
                                    <button
                                        key={km}
                                        type="button"
                                        role="radio"
                                        aria-checked={radiusKm === km}
                                        onClick={() => onUpdateNearby({radiusKm: km})}
                                        className={clsx(optionClass(radiusKm === km), 'font-mono')}
                                    >
                                        {km} km
                                    </button>
                                ))}
                            </div>
                        )}
                    </fieldset>
                </div>
            )}
        </div>
    );
};
