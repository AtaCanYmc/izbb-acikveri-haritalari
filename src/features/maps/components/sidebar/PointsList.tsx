import {useEffect, useRef, useState} from 'react';
import {describeLoadError} from '../../utils/loadErrorMessage.ts';
import {RefreshCw, AlertTriangle} from 'lucide-react';
import clsx from 'clsx';
import {PointCard} from './PointCard.tsx';
import type {OpenDataSidebarProps} from './types.ts';

/** The results list: count, keyboard navigation, loading, empty and error states. */
export const PointsList = ({
    mapDefinition,
    points,
    totalCount,
    distancesById,
    selectedPoint,
    measureTargetPoint,
    routeStopIds,
    onSelectPoint,
    onSetMeasureTarget,
    onToggleRouteStop,
    onCloseSidebar,
    loading,
    isDarkMode,
    dataSource,
    errorMessage,
    onReloadData,
}: Pick<
    OpenDataSidebarProps,
    | 'mapDefinition'
    | 'points'
    | 'totalCount'
    | 'distancesById'
    | 'selectedPoint'
    | 'measureTargetPoint'
    | 'routeStopIds'
    | 'onSelectPoint'
    | 'onSetMeasureTarget'
    | 'onToggleRouteStop'
    | 'onCloseSidebar'
    | 'loading'
    | 'isDarkMode'
    | 'dataSource'
    | 'errorMessage'
    | 'onReloadData'
>) => {
    const [focusedIndex, setFocusedIndex] = useState(0);
    const itemRefs = useRef<Array<HTMLDivElement | null>>([]);

    const safeFocusedIndex = points.length === 0 ? 0 : Math.min(focusedIndex, points.length - 1);

    useEffect(() => {
        if (!selectedPoint) return;
        const selectedIdx = points.findIndex((p) => p.id === selectedPoint.id);
        if (selectedIdx >= 0) {
            itemRefs.current[selectedIdx]?.scrollIntoView?.({block: 'nearest'});
        }
    }, [selectedPoint, points]);

    const moveFocus = (nextIndex: number) => {
        if (points.length === 0) return;
        const clamped = Math.max(0, Math.min(points.length - 1, nextIndex));
        setFocusedIndex(clamped);
        const node = itemRefs.current[clamped];
        if (node) {
            node.focus();
            node.scrollIntoView?.({block: 'nearest'});
        }
    };

    const handleListKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (points.length === 0) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            moveFocus(safeFocusedIndex + 1);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            moveFocus(safeFocusedIndex - 1);
        } else if (e.key === 'Home') {
            e.preventDefault();
            moveFocus(0);
        } else if (e.key === 'End') {
            e.preventDefault();
            moveFocus(points.length - 1);
        } else if (e.key === 'Escape' && onCloseSidebar) {
            e.preventDefault();
            onCloseSidebar();
        }
    };

    if (loading) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-xs text-slate-400">
                <div className="w-8 h-8 border-2 border-sky-600 border-t-transparent rounded-full animate-spin mb-3" />
                <span>Veriler yükleniyor...</span>
            </div>
        );
    }

    if (points.length === 0 && dataSource === 'error') {
        return (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-xs text-slate-400 gap-2.5">
                <AlertTriangle size={24} className="text-rose-500" />
                <p className="font-semibold text-slate-700 dark:text-slate-200">Veriler yüklenemedi</p>
                <p className="text-[11px] max-w-xs">
                    {describeLoadError(errorMessage)}
                </p>
                {onReloadData && (
                    <button
                        type="button"
                        onClick={onReloadData}
                        className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 transition-colors"
                    >
                        <RefreshCw size={12} />
                        <span>Tekrar Dene</span>
                    </button>
                )}
            </div>
        );
    }

    if (points.length === 0) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-xs text-slate-400">
                <p className="font-semibold mb-1 text-slate-600 dark:text-slate-300">{mapDefinition.emptyStateTitle}</p>
                <p className="text-[11px] max-w-xs">{mapDefinition.emptyStateDescription}</p>
            </div>
        );
    }

    const activeOptionId = points[safeFocusedIndex] ? `point-option-${safeFocusedIndex}` : undefined;

    const countSummary =
        totalCount !== undefined && totalCount !== points.length
            ? `${points.length} / ${totalCount} lokasyon`
            : `${points.length} lokasyon bulundu`;

    return (
        <div className="flex-1 flex flex-col min-h-0">
            <div
                role="status"
                aria-live="polite"
                aria-atomic="true"
                className={clsx(
                    'px-4 py-2 border-b text-[11px] font-mono flex items-center justify-between shrink-0',
                    isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'
                )}
            >
                <span>{countSummary}</span>
                <span className="text-[10px] opacity-75">↑↓ Gezin · Enter Seç</span>
            </div>
            <div
                role="listbox"
                aria-label={`${mapDefinition.title} konum listesi`}
                aria-activedescendant={activeOptionId}
                onKeyDown={handleListKeyDown}
                className="flex-1 overflow-y-auto p-3 space-y-2.5 custom-scrollbar"
            >
                {points.map((point, index) => (
                    <PointCard
                        key={point.id}
                        point={point}
                        optionId={`point-option-${index}`}
                        isSelected={selectedPoint?.id === point.id}
                        isFocused={index === safeFocusedIndex}
                        distanceKm={distancesById?.get(point.id)}
                        canMeasure={Boolean(selectedPoint)}
                        isMeasureTarget={measureTargetPoint?.id === point.id}
                        isInRoute={routeStopIds?.has(point.id) ?? false}
                        onSelectPoint={onSelectPoint}
                        onSetMeasureTarget={onSetMeasureTarget}
                        onToggleRouteStop={onToggleRouteStop}
                        onFocus={() => setFocusedIndex(index)}
                        isDarkMode={isDarkMode}
                        itemRef={(node) => {
                            itemRefs.current[index] = node;
                        }}
                    />
                ))}
            </div>
        </div>
    );
};
