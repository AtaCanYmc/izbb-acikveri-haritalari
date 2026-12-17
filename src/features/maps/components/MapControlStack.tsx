import type {Ref} from 'react';
import {LocateFixed, Maximize2, Minus, Plus} from 'lucide-react';
import clsx from 'clsx';

const CONTROL_BUTTON_CLASS =
    'flex h-10 w-10 items-center justify-center text-fg-muted transition-colors duration-(--dur-fast) hover:bg-surface-2 hover:text-fg disabled:opacity-40 disabled:hover:bg-transparent';

export interface MapControlStackProps {
    onZoomIn: () => void;
    onZoomOut: () => void;
    onFitAll: () => void;
    onLocate: () => void;
    canFit: boolean;
    hasLocation: boolean;
    isLocating: boolean;
    className?: string;
    ref?: Ref<HTMLDivElement>;
}

/**
 * The grouped zoom / fit / locate buttons on the map's right edge. Both map
 * engines render this, so the controls look and read the same in either view.
 */
export const MapControlStack = ({
    onZoomIn,
    onZoomOut,
    onFitAll,
    onLocate,
    canFit,
    hasLocation,
    isLocating,
    className,
    ref,
}: MapControlStackProps) => (
    <div
        ref={ref}
        className={clsx(
            'flex flex-col overflow-hidden rounded-card border border-line bg-surface-raised shadow-e2 divide-y divide-line',
            className,
        )}
        role="group"
        aria-label="Harita kontrolleri"
    >
        <button type="button" className={CONTROL_BUTTON_CLASS} onClick={onZoomIn} aria-label="Yakınlaştır" title="Yakınlaştır">
            <Plus size={18} aria-hidden="true"/>
        </button>
        <button type="button" className={CONTROL_BUTTON_CLASS} onClick={onZoomOut} aria-label="Uzaklaştır" title="Uzaklaştır">
            <Minus size={18} aria-hidden="true"/>
        </button>
        <button
            type="button"
            className={CONTROL_BUTTON_CLASS}
            onClick={onFitAll}
            disabled={!canFit}
            aria-label="Tüm noktaları göster"
            title="Tüm noktaları göster"
        >
            <Maximize2 size={16} aria-hidden="true"/>
        </button>
        <button
            type="button"
            className={CONTROL_BUTTON_CLASS}
            onClick={onLocate}
            aria-label="Konumuma git"
            title="Konumuma git"
            aria-busy={isLocating}
        >
            <LocateFixed
                size={17}
                aria-hidden="true"
                className={isLocating ? 'animate-pulse text-accent-fg' : hasLocation ? 'text-accent-fg' : ''}
            />
        </button>
    </div>
);

/** Toast id shared by both views so a repeated failure does not stack toasts. */
export const LOCATE_ERROR_TOAST = {
    id: 'locate-error',
    message: 'Konumunuz alınamadı. Tarayıcı konum iznini kontrol edin.',
} as const;
