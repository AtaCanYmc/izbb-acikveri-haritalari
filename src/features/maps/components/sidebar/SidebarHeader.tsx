import {Download, Code, ArrowLeft, Search, X, Sun, Moon, Contrast, Layers} from 'lucide-react';
import clsx from 'clsx';
import {mapRegistry} from '../../config/mapRegistry.ts';
import type {MapDefinition} from '../../types/mapData.ts';
import {mapSwitcherShortcutLabel} from '../../hooks/useMapSwitcherShortcut.ts';
import {getCategoryConfig} from '../../utils/categoryMeta.ts';
import type {OpenDataSidebarProps} from './types.ts';

const groupedMapRegistry: Array<{ category: string; maps: MapDefinition[] }> = Array.from(
    mapRegistry.reduce((acc, item) => {
        const list = acc.get(item.category) ?? [];
        list.push(item);
        acc.set(item.category, list);
        return acc;
    }, new Map<string, MapDefinition[]>()).entries(),
).map(([category, maps]) => ({category, maps}));

/** Panel header: back to catalogue, map switcher, search and app actions (mobile). */
export const SidebarHeader = ({
    mapDefinition,
    activeMapId,
    searchTerm,
    onMapChange,
    onSearchChange,
    onBackToHome,
    isDarkMode,
    onToggleTheme,
    isHighContrast = false,
    onToggleHighContrast,
    onDownload,
    onOpenDeveloperDocs,
    onOpenMapSwitcher,
}: Pick<OpenDataSidebarProps, 'mapDefinition' | 'activeMapId' | 'searchTerm' | 'onMapChange' | 'onSearchChange' | 'onOpenMapSwitcher'> & {
    onBackToHome?: () => void;
    isDarkMode: boolean;
    onToggleTheme: () => void;
    isHighContrast?: boolean;
    onToggleHighContrast?: () => void;
    onDownload: () => void;
    onOpenDeveloperDocs: () => void;
}) => {
    const iconButtonClass = 'h-9 w-9 rounded-control border border-line bg-surface-2 text-fg-muted hover:text-fg transition-colors flex items-center justify-center shrink-0';

    return (
        <div className="p-4 sm:p-5 border-b border-line bg-surface text-fg shrink-0">
            {/* Top action row (mobile only: the desktop nav rail holds these actions) */}
            <div className="flex items-center justify-between gap-2 mb-3 md:hidden">
                {onBackToHome && (
                    <button
                        type="button"
                        onClick={onBackToHome}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-control text-xs font-semibold border border-line bg-surface-2 text-fg hover:border-line-strong transition-colors min-h-[36px]"
                        title="Tüm harita kataloğuna dön"
                    >
                        <ArrowLeft size={14} />
                        <span>Tüm Haritalar</span>
                    </button>
                )}

                <div className="flex items-center gap-1.5 ml-auto">
                    {onToggleHighContrast && (
                        <button
                            type="button"
                            onClick={onToggleHighContrast}
                            aria-pressed={isHighContrast}
                            aria-label={isHighContrast ? 'Yüksek kontrast temasını kapat' : 'Yüksek kontrast temasını aç (WCAG AAA)'}
                            title="Yüksek Kontrast (WCAG AAA)"
                            className={iconButtonClass}
                        >
                            <Contrast size={16} />
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onToggleTheme}
                        aria-label={isDarkMode ? 'Açık temaya geç' : 'Koyu temaya geç'}
                        className={iconButtonClass}
                    >
                        {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
                    </button>
                    <button
                        type="button"
                        onClick={onOpenDeveloperDocs}
                        aria-label="Geliştirici API dokümanları"
                        className={iconButtonClass}
                        title="Geliştirici API Dokümanları"
                    >
                        <Code size={16} />
                    </button>
                    <button
                        type="button"
                        onClick={onDownload}
                        aria-label="Harita verilerini indir"
                        className={iconButtonClass}
                        title="Veriyi Dışa Aktar"
                    >
                        <Download size={16} />
                    </button>
                </div>
            </div>

            {/* Title & Category with authentic icon */}
            <div className="mb-3 flex items-start gap-3">
                <div className="w-10 h-10 rounded-card p-1.5 bg-surface border border-line shadow-e1 flex items-center justify-center shrink-0 mt-0.5">
                    <img
                        src={getCategoryConfig(mapDefinition.category).iconUrl}
                        alt=""
                        aria-hidden="true"
                        className="w-full h-full object-contain"
                    />
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                        <span className={clsx(
                            'text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded border',
                            getCategoryConfig(mapDefinition.category).badgeClass
                        )}>
                            {mapDefinition.category}
                        </span>
                    </div>
                    <h1 className="text-xl font-bold tracking-tight leading-snug">
                        {mapDefinition.title}
                    </h1>
                    <p className="text-xs mt-1 leading-relaxed line-clamp-2 text-fg-muted">
                        {mapDefinition.description}
                    </p>
                </div>
            </div>

            {/* Map Selector & Search Controls */}
            <div className="space-y-2.5">
                {onOpenMapSwitcher ? (
                    <button
                        type="button"
                        onClick={onOpenMapSwitcher}
                        aria-keyshortcuts="Control+K Meta+K"
                        className="w-full flex items-center gap-2 px-3 py-2.5 border border-line rounded-control bg-surface-2 text-xs font-medium text-fg-muted hover:border-line-strong hover:text-fg transition-colors"
                    >
                        <Layers size={14} aria-hidden="true" className="shrink-0" />
                        <span className="flex-1 text-left truncate">Harita değiştir</span>
                        <kbd className="hidden md:inline-flex shrink-0 rounded border border-line bg-surface px-1.5 font-mono text-[10px] text-fg-subtle">
                            {mapSwitcherShortcutLabel()}
                        </kbd>
                    </button>
                ) : (
                    <div className="relative">
                        <label htmlFor="map-select-dropdown" className="sr-only">Harita Seçin</label>
                        <select
                            id="map-select-dropdown"
                            value={activeMapId}
                            onChange={(event) => onMapChange(event.target.value)}
                            className="w-full appearance-none px-3.5 py-2.5 pr-8 border border-line rounded-control bg-surface-2 text-fg text-xs font-medium outline-none transition-all cursor-pointer focus:border-accent"
                        >
                            {groupedMapRegistry.map(({category, maps}) => (
                                <optgroup key={category} label={category}>
                                    {maps.map((m) => (
                                        <option key={m.id} value={m.id}>
                                            {m.title}
                                        </option>
                                    ))}
                                </optgroup>
                            ))}
                        </select>
                        <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-fg-subtle">
                            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                            </svg>
                        </div>
                    </div>
                )}

                {/* Instant Search Input */}
                <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-fg-subtle">
                        <Search size={14} />
                    </div>
                    <input
                        type="search"
                        placeholder={mapDefinition.searchPlaceholder}
                        aria-label={mapDefinition.searchPlaceholder}
                        value={searchTerm}
                        onChange={(event) => onSearchChange(event.target.value)}
                        className="w-full pl-9 pr-8 py-2.5 border border-line rounded-control bg-surface-2 text-fg text-xs font-medium outline-none transition-all placeholder:text-fg-subtle focus:border-accent"
                    />
                    {searchTerm && (
                        <button
                            type="button"
                            onClick={() => onSearchChange('')}
                            aria-label="Aramayı temizle"
                            className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-fg-subtle hover:text-fg"
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};
