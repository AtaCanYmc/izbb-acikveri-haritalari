import {memo} from 'react';
import {Check, Ruler, Route} from 'lucide-react';
import clsx from 'clsx';
import type {MapPoint} from '../../types/mapData.ts';
import {formatDistance} from '../../utils/geospatial.ts';

/** One feature in the results list. */
export const PointCard = memo(({
    point,
    optionId,
    isSelected,
    isFocused,
    distanceKm,
    canMeasure,
    isMeasureTarget,
    isInRoute,
    onSelectPoint,
    onSetMeasureTarget,
    onToggleRouteStop,
    onFocus,
    isDarkMode,
    itemRef,
}: {
    point: MapPoint;
    optionId: string;
    isSelected: boolean;
    isFocused: boolean;
    distanceKm?: number;
    canMeasure?: boolean;
    isMeasureTarget?: boolean;
    isInRoute?: boolean;
    onSelectPoint: (point: MapPoint) => void;
    onSetMeasureTarget?: (point: MapPoint | null) => void;
    onToggleRouteStop?: (point: MapPoint) => void;
    onFocus: () => void;
    isDarkMode: boolean;
    itemRef: (node: HTMLDivElement | null) => void;
}) => {
    return (
        <div
            ref={itemRef}
            id={optionId}
            role="option"
            aria-selected={isSelected}
            tabIndex={isFocused ? 0 : -1}
            onFocus={onFocus}
            onClick={() => onSelectPoint(point)}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectPoint(point);
                }
            }}
            className={clsx(
                'p-3.5 rounded-xl border text-left transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500',
                isSelected
                    ? isDarkMode
                        ? 'border-sky-500 bg-sky-950/40 shadow-sm ring-1 ring-sky-500/30'
                        : 'border-sky-600 bg-sky-50/70 shadow-sm ring-1 ring-sky-600/30'
                    : isDarkMode
                        ? 'border-slate-800 bg-slate-900/90 hover:border-slate-700 hover:bg-slate-800/80'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
            )}
        >
            <div className="flex items-start justify-between gap-2">
                <h3 className={clsx(
                    'font-bold text-xs tracking-tight leading-snug',
                    isSelected
                        ? isDarkMode ? 'text-sky-400' : 'text-sky-700'
                        : isDarkMode ? 'text-slate-100' : 'text-slate-900'
                )}>
                    {point.title}
                </h3>
                {isSelected && (
                    <Check size={14} className={isDarkMode ? 'text-sky-400' : 'text-sky-600'} />
                )}
            </div>

            {point.subtitle && (
                <p className={clsx(
                    'text-[11px] mt-1 line-clamp-2 leading-relaxed',
                    isDarkMode ? 'text-slate-400' : 'text-slate-600'
                )}>
                    {point.subtitle}
                </p>
            )}

            <div className="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-[10px]">
                <div className="flex items-center gap-1.5 min-w-0">
                    {point.badge ? (
                        <span className={clsx(
                            'px-2 py-0.5 rounded font-mono font-medium uppercase truncate',
                            isDarkMode ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'
                        )}>
                            {point.badge}
                        </span>
                    ) : null}
                    {distanceKm !== undefined && (
                        <span className="px-1.5 py-0.5 rounded font-mono font-semibold bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 shrink-0">
                            {formatDistance(distanceKm)}
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    {onToggleRouteStop && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onToggleRouteStop(point);
                            }}
                            className={clsx(
                                'inline-flex items-center gap-0.5 font-semibold hover:underline',
                                isInRoute ? 'text-violet-600 dark:text-violet-400' : 'text-slate-500 dark:text-slate-400'
                            )}
                            aria-pressed={isInRoute}
                            aria-label={isInRoute ? `${point.title}: rotadan çıkar` : `${point.title}: rotaya ekle`}
                            title="Çoklu nokta rotasına ekle/çıkar"
                        >
                            <Route size={10} />
                            <span>{isInRoute ? 'Rotada' : '+ Rota'}</span>
                        </button>
                    )}
                    {canMeasure && !isSelected && onSetMeasureTarget && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onSetMeasureTarget(isMeasureTarget ? null : point);
                            }}
                            className={clsx(
                                'inline-flex items-center gap-0.5 font-semibold hover:underline',
                                isMeasureTarget ? 'text-violet-600 dark:text-violet-400' : 'text-slate-500 dark:text-slate-400'
                            )}
                            title="Seçili nokta ile arasındaki mesafeyi ölç"
                        >
                            <Ruler size={10} />
                            <span>{isMeasureTarget ? 'Ölçülüyor' : 'Ölç'}</span>
                        </button>
                    )}
                    {point.actions?.[0] && (
                        <span className="font-semibold text-sky-600 dark:text-sky-400">
                            {point.actions[0].label} &rarr;
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
});
