import {memo, useEffect, useRef, useState} from 'react';
import {
    Download,
    Code,
    ArrowLeft,
    Search,
    X,
    Check,
    Sun,
    Moon,
    Contrast,
    RefreshCw,
    ExternalLink,
    AlertTriangle,
    SlidersHorizontal,
    Flame,
    LocateFixed,
    Share2,
    BarChart3,
    Ruler,
    Database,
    MapPin,
    Compass,
    Layers,
    Route,
} from 'lucide-react';
import clsx from 'clsx';
import {mapRegistry} from '../config/mapRegistry.ts';
import type {MapDataSourceState} from '../hooks/useOpenDataMapPage.ts';
import type {MapDefinition, MapPoint} from '../types/mapData.ts';
import {getCategoryConfig} from '../utils/categoryMeta.ts';
import type {FilterOptions, MapFilterState} from '../utils/filterUtils.ts';
import {
    formatDistance,
    NEARBY_RADIUS_OPTIONS_KM,
    type DistrictDensityStat,
    type PointDistanceMeasurement,
} from '../utils/geospatial.ts';
import {sanitizeUrl} from '../../../utils/security.ts';
import Footer from '../../../components/footer/footer.tsx';

const groupedMapRegistry: Array<{ category: string; maps: MapDefinition[] }> = Array.from(
    mapRegistry.reduce((acc, item) => {
        const list = acc.get(item.category) ?? [];
        list.push(item);
        acc.set(item.category, list);
        return acc;
    }, new Map<string, MapDefinition[]>()).entries(),
).map(([category, maps]) => ({category, maps}));

const formatUpdatedTime = (timestamp: number | null): string | null => {
    if (!timestamp || !Number.isFinite(timestamp)) {
        return null;
    }
    try {
        return new Date(timestamp).toLocaleString('tr-TR', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
        });
    } catch {
        return null;
    }
};

interface OpenDataSidebarProps {
    mapDefinition: MapDefinition;
    activeMapId: string;
    points: MapPoint[];
    totalCount?: number;
    distancesById?: Map<string, number>;
    selectedPoint: MapPoint | null;
    searchTerm: string;
    filters?: MapFilterState;
    filterOptions?: FilterOptions;
    hasFiltersActive?: boolean;
    districtDensity?: DistrictDensityStat[];
    pointMeasurement?: PointDistanceMeasurement | null;
    measureTargetPoint?: MapPoint | null;
    hasUserLocation?: boolean;
    onMapChange: (mapId: string) => void;
    onSearchChange: (value: string) => void;
    onUpdateFilters?: (patch: Partial<MapFilterState>) => void;
    onResetFilters?: () => void;
    onCopyShareableUrl?: () => void;
    onSelectPoint: (point: MapPoint) => void;
    onSetMeasureTarget?: (point: MapPoint | null) => void;
    onOpenCkanDiscovery?: () => void;
    onOpenPlatformHub?: () => void;
    mapEngine?: 'raster' | 'vector';
    onToggleMapEngine?: () => void;
    routeStopIds?: Set<string>;
    onToggleRouteStop?: (point: MapPoint) => void;
    onBackToHome?: () => void;
    onCloseSidebar?: () => void;
    loading: boolean;
    isSidebarOpen: boolean;
    isDarkMode: boolean;
    onToggleTheme: () => void;
    isHighContrast?: boolean;
    onToggleHighContrast?: () => void;
    onDownload: () => void;
    onOpenDeveloperDocs: () => void;
    dataSource?: MapDataSourceState;
    lastUpdatedAt?: number | null;
    errorMessage?: string | null;
    onReloadData?: () => void;
}

const Header = ({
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
}: Pick<OpenDataSidebarProps, 'mapDefinition' | 'activeMapId' | 'searchTerm' | 'onMapChange' | 'onSearchChange'> & {
    onBackToHome?: () => void;
    isDarkMode: boolean;
    onToggleTheme: () => void;
    isHighContrast?: boolean;
    onToggleHighContrast?: () => void;
    onDownload: () => void;
    onOpenDeveloperDocs: () => void;
}) => {
    return (
        <div className={clsx(
            'p-4 sm:p-5 border-b shrink-0 transition-colors',
            isDarkMode ? 'border-slate-800 bg-slate-900 text-slate-100' : 'border-slate-200 bg-white text-slate-900'
        )}>
            {/* Top action row */}
            <div className="flex items-center justify-between gap-2 mb-3">
                {onBackToHome && (
                    <button
                        type="button"
                        onClick={onBackToHome}
                        className={clsx(
                            'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors min-h-[36px]',
                            isDarkMode
                                ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        )}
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
                            className={clsx(
                                'h-9 w-9 rounded-lg border transition-colors flex items-center justify-center shrink-0',
                                isDarkMode
                                    ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                            )}
                        >
                            <Contrast size={16} />
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onToggleTheme}
                        aria-label={isDarkMode ? 'Açık temaya geç' : 'Koyu temaya geç'}
                        className={clsx(
                            'h-9 w-9 rounded-lg border transition-colors flex items-center justify-center shrink-0',
                            isDarkMode
                                ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                        )}
                    >
                        {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
                    </button>
                    <button
                        type="button"
                        onClick={onOpenDeveloperDocs}
                        aria-label="Geliştirici API dokümanları"
                        className={clsx(
                            'h-9 w-9 rounded-lg border transition-colors flex items-center justify-center shrink-0',
                            isDarkMode
                                ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                        )}
                        title="Geliştirici API Dokümanları"
                    >
                        <Code size={16} />
                    </button>
                    <button
                        type="button"
                        onClick={onDownload}
                        aria-label="Harita verilerini indir"
                        className={clsx(
                            'h-9 w-9 rounded-lg border transition-colors flex items-center justify-center shrink-0',
                            isDarkMode
                                ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                        )}
                        title="Veriyi Dışa Aktar"
                    >
                        <Download size={16} />
                    </button>
                </div>
            </div>

            {/* Title & Category with authentic icon */}
            <div className="mb-3 flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl p-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-center shrink-0 mt-0.5">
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
                    <p className={clsx(
                        'text-xs mt-1 leading-relaxed line-clamp-2',
                        isDarkMode ? 'text-slate-400' : 'text-slate-500'
                    )}>
                        {mapDefinition.description}
                    </p>
                </div>
            </div>

            {/* Map Selector & Search Controls */}
            <div className="space-y-2.5">
                {/* Select Map */}
                <div className="relative">
                    <label htmlFor="map-select-dropdown" className="sr-only">Harita Seçin</label>
                    <select
                        id="map-select-dropdown"
                        value={activeMapId}
                        onChange={(event) => onMapChange(event.target.value)}
                        className={clsx(
                            'w-full appearance-none px-3.5 py-2.5 pr-8 border rounded-lg text-xs font-medium outline-none transition-all cursor-pointer',
                            isDarkMode
                                ? 'bg-slate-800 border-slate-700 text-slate-100 focus:border-sky-500'
                                : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-sky-500'
                        )}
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
                    <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                        <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                        </svg>
                    </div>
                </div>

                {/* Instant Search Input */}
                <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                        <Search size={14} />
                    </div>
                    <input
                        type="search"
                        placeholder={mapDefinition.searchPlaceholder}
                        aria-label={mapDefinition.searchPlaceholder}
                        value={searchTerm}
                        onChange={(event) => onSearchChange(event.target.value)}
                        className={clsx(
                            'w-full pl-9 pr-8 py-2.5 border rounded-lg text-xs font-medium outline-none transition-all',
                            isDarkMode
                                ? 'bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-sky-500'
                                : 'bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-400 focus:border-sky-500'
                        )}
                    />
                    {searchTerm && (
                        <button
                            type="button"
                            onClick={() => onSearchChange('')}
                            aria-label="Aramayı temizle"
                            className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

const DataFreshnessBar = memo(({
    mapDefinition,
    dataSource,
    lastUpdatedAt,
    loading,
    onReloadData,
    isDarkMode,
}: {
    mapDefinition: MapDefinition;
    dataSource?: MapDataSourceState;
    lastUpdatedAt?: number | null;
    loading: boolean;
    onReloadData?: () => void;
    isDarkMode: boolean;
}) => {
    const formattedTime = formatUpdatedTime(lastUpdatedAt ?? null);
    const safeSourceUrl = sanitizeUrl(mapDefinition.sourceUrl);

    const statusBadge = (() => {
        if (dataSource === 'live') {
            return {
                label: 'Canlı Veri',
                className: isDarkMode
                    ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800/70'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200',
            };
        }
        if (dataSource === 'cache') {
            return {
                label: 'Önbellek',
                className: isDarkMode
                    ? 'bg-sky-950/60 text-sky-300 border-sky-800/70'
                    : 'bg-sky-50 text-sky-700 border-sky-200',
            };
        }
        if (dataSource === 'stale-cache') {
            return {
                label: 'Çevrimdışı (Eski)',
                className: isDarkMode
                    ? 'bg-amber-950/60 text-amber-300 border-amber-800/70'
                    : 'bg-amber-50 text-amber-800 border-amber-200',
            };
        }
        if (dataSource === 'error') {
            return {
                label: 'Bağlantı Hatası',
                className: isDarkMode
                    ? 'bg-rose-950/60 text-rose-300 border-rose-800/70'
                    : 'bg-rose-50 text-rose-700 border-rose-200',
            };
        }
        return null;
    })();

    return (
        <div
            className={clsx(
                'px-4 py-2 border-b text-[10px] flex flex-col gap-1.5 shrink-0',
                isDarkMode ? 'bg-slate-900/70 border-slate-800 text-slate-400' : 'bg-slate-50/80 border-slate-200 text-slate-600'
            )}
        >
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                    {statusBadge && (
                        <span className={clsx('px-1.5 py-0.5 rounded border font-semibold shrink-0', statusBadge.className)}>
                            {statusBadge.label}
                        </span>
                    )}
                    {formattedTime && (
                        <span className="truncate font-mono opacity-85" title={`Son güncelleme: ${formattedTime}`}>
                            {formattedTime}
                        </span>
                    )}
                </div>
                {onReloadData && (
                    <button
                        type="button"
                        onClick={onReloadData}
                        disabled={loading}
                        aria-label="Verileri yenile"
                        title="Verileri yenile"
                        className={clsx(
                            'inline-flex items-center gap-1 px-1.5 py-0.5 rounded border font-medium transition-colors shrink-0 disabled:opacity-50',
                            isDarkMode
                                ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                        )}
                    >
                        <RefreshCw size={10} className={loading ? 'animate-spin' : ''} />
                        <span>Yenile</span>
                    </button>
                )}
            </div>
            <div className="flex items-center justify-between gap-2">
                <a
                    href={safeSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={clsx(
                        'inline-flex items-center gap-1 truncate hover:underline',
                        isDarkMode ? 'text-sky-400' : 'text-sky-700'
                    )}
                    title={mapDefinition.sourceLabel}
                >
                    <span className="truncate">{mapDefinition.sourceLabel}</span>
                    <ExternalLink size={10} className="shrink-0" />
                </a>
                <span
                    className={clsx(
                        'px-1.5 py-0.5 rounded font-mono font-semibold shrink-0',
                        isDarkMode ? 'bg-slate-800 text-slate-300' : 'bg-slate-200/70 text-slate-700'
                    )}
                    title="İzmir Büyükşehir Belediyesi Açık Veri Lisansı: CC BY 4.0"
                >
                    CC BY 4.0
                </span>
            </div>
        </div>
    );
});

const FilterAndSpatialToolbar = memo(({
    filters,
    filterOptions,
    hasFiltersActive,
    districtDensity,
    hasUserLocation,
    pointMeasurement,
    onUpdateFilters,
    onResetFilters,
    onCopyShareableUrl,
    onOpenCkanDiscovery,
    onOpenPlatformHub,
    mapEngine,
    onToggleMapEngine,
    routeStopCount,
    onClearMeasurement,
    isDarkMode,
}: {
    filters: MapFilterState;
    filterOptions: FilterOptions;
    hasFiltersActive: boolean;
    districtDensity: DistrictDensityStat[];
    hasUserLocation: boolean;
    pointMeasurement: PointDistanceMeasurement | null;
    onUpdateFilters: (patch: Partial<MapFilterState>) => void;
    onResetFilters?: () => void;
    onCopyShareableUrl?: () => void;
    onOpenCkanDiscovery?: () => void;
    onOpenPlatformHub?: () => void;
    mapEngine?: 'raster' | 'vector';
    onToggleMapEngine?: () => void;
    routeStopCount?: number;
    onClearMeasurement?: () => void;
    isDarkMode: boolean;
}) => {
    const [showFilters, setShowFilters] = useState(false);
    const [showDensity, setShowDensity] = useState(false);

    const chipClass = (active: boolean) =>
        clsx(
            'inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[10px] font-semibold transition-colors min-h-[28px]',
            active
                ? 'bg-sky-600 border-sky-600 text-white'
                : isDarkMode
                    ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100',
        );

    const selectClass = clsx(
        'w-full px-2 py-1.5 rounded-lg border text-[11px] font-medium outline-none',
        isDarkMode
            ? 'bg-slate-800 border-slate-700 text-slate-100 focus:border-sky-500'
            : 'bg-white border-slate-200 text-slate-800 focus:border-sky-500',
    );

    return (
        <div
            className={clsx(
                'px-4 py-2 border-b space-y-2 shrink-0',
                isDarkMode ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50/70 border-slate-200',
            )}
        >
            {/* Action Chips Row */}
            <div className="flex flex-wrap items-center gap-1.5">
                <button
                    type="button"
                    onClick={() => setShowFilters((v) => !v)}
                    aria-expanded={showFilters}
                    className={chipClass(showFilters || Boolean(filters.district || filters.neighborhood || filters.badge))}
                >
                    <SlidersHorizontal size={11} />
                    <span>Filtreler</span>
                </button>
                <button
                    type="button"
                    onClick={() => onUpdateFilters({syncViewport: !filters.syncViewport})}
                    aria-pressed={filters.syncViewport}
                    className={chipClass(filters.syncViewport)}
                    title="Listeyi haritada görünen alanla senkronize et"
                >
                    <MapPin size={11} />
                    <span>Alan</span>
                </button>
                <button
                    type="button"
                    onClick={() => onUpdateFilters({nearbyOnly: !filters.nearbyOnly})}
                    aria-pressed={filters.nearbyOnly}
                    disabled={!hasUserLocation && !filters.nearbyOnly}
                    className={clsx(chipClass(filters.nearbyOnly), !hasUserLocation && !filters.nearbyOnly && 'opacity-50 cursor-not-allowed')}
                    title={hasUserLocation ? 'Konumunuza yakın noktaları listele' : 'Önce konum izni verin'}
                >
                    <LocateFixed size={11} />
                    <span>Yakınımda</span>
                </button>
                <button
                    type="button"
                    onClick={() => onUpdateFilters({showHeatmap: !filters.showHeatmap})}
                    aria-pressed={filters.showHeatmap}
                    className={chipClass(filters.showHeatmap)}
                    title="Yoğunluk ısı haritası katmanını aç/kapat"
                >
                    <Flame size={11} />
                    <span>Isı</span>
                </button>
                {districtDensity.length > 0 && (
                    <button
                        type="button"
                        onClick={() => setShowDensity((v) => !v)}
                        aria-expanded={showDensity}
                        className={chipClass(showDensity)}
                        title="İlçe bazında yoğunluk dağılımı"
                    >
                        <BarChart3 size={11} />
                        <span>Yoğunluk</span>
                    </button>
                )}
                {onOpenCkanDiscovery && (
                    <button
                        type="button"
                        onClick={onOpenCkanDiscovery}
                        className={chipClass(false)}
                        title="CKAN Açık Veri Kataloğu'nda veri seti ara"
                    >
                        <Database size={11} />
                        <span>CKAN</span>
                    </button>
                )}
                {onOpenPlatformHub && (
                    <button
                        type="button"
                        onClick={onOpenPlatformHub}
                        className={chipClass(Boolean(routeStopCount && routeStopCount > 0))}
                        title="İlçe Karşılaştırma, Çoklu Rota, Analiz & Canlı Ulaşım"
                    >
                        <Compass size={11} />
                        <span>Platform{routeStopCount ? ` (${routeStopCount})` : ''}</span>
                    </button>
                )}
                {onToggleMapEngine && (
                    <button
                        type="button"
                        onClick={onToggleMapEngine}
                        aria-pressed={mapEngine === 'vector'}
                        className={chipClass(mapEngine === 'vector')}
                        title="Raster (Leaflet) ve Vektör (MapLibre GL) harita motoru arasında geçiş yap"
                    >
                        <Layers size={11} />
                        <span>{mapEngine === 'vector' ? 'Vektör' : 'Raster'}</span>
                    </button>
                )}
                {onCopyShareableUrl && (
                    <button
                        type="button"
                        onClick={onCopyShareableUrl}
                        aria-label="Filtre bağlantısını kopyala"
                        className={chipClass(false)}
                        title="Aktif filtreli URL bağlantısını kopyala"
                    >
                        <Share2 size={11} />
                        <span>Paylaş</span>
                    </button>
                )}
                {hasFiltersActive && onResetFilters && (
                    <button
                        type="button"
                        onClick={onResetFilters}
                        className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 hover:underline ml-auto"
                    >
                        Temizle
                    </button>
                )}
            </div>

            {/* Nearby Radius Selector */}
            {filters.nearbyOnly && (
                <div className="flex items-center gap-1.5 text-[10px]">
                    <span className="font-semibold opacity-75">Yarıçap:</span>
                    {NEARBY_RADIUS_OPTIONS_KM.map((km) => (
                        <button
                            key={km}
                            type="button"
                            onClick={() => onUpdateFilters({radiusKm: km})}
                            aria-pressed={filters.radiusKm === km}
                            className={clsx(
                                'px-1.5 py-0.5 rounded border font-mono font-semibold',
                                filters.radiusKm === km
                                    ? 'bg-sky-600 border-sky-600 text-white'
                                    : isDarkMode
                                        ? 'border-slate-700 bg-slate-800 text-slate-300'
                                        : 'border-slate-200 bg-white text-slate-700',
                            )}
                        >
                            {km} km
                        </button>
                    ))}
                </div>
            )}

            {/* Multi-Criteria Dropdown Filters */}
            {showFilters && (
                <div className="grid grid-cols-1 gap-1.5 pt-1">
                    {filterOptions.districts.length > 0 && (
                        <div>
                            <label htmlFor="filter-district" className="sr-only">İlçe filtresi</label>
                            <select
                                id="filter-district"
                                aria-label="İlçe filtresi"
                                value={filters.district}
                                onChange={(e) => onUpdateFilters({district: e.target.value})}
                                className={selectClass}
                            >
                                <option value="">Tüm İlçeler ({filterOptions.districts.length})</option>
                                {filterOptions.districts.map((d) => (
                                    <option key={d} value={d}>{d}</option>
                                ))}
                            </select>
                        </div>
                    )}
                    {filterOptions.neighborhoods.length > 0 && (
                        <div>
                            <label htmlFor="filter-neighborhood" className="sr-only">Mahalle filtresi</label>
                            <select
                                id="filter-neighborhood"
                                aria-label="Mahalle filtresi"
                                value={filters.neighborhood}
                                onChange={(e) => onUpdateFilters({neighborhood: e.target.value})}
                                className={selectClass}
                            >
                                <option value="">Tüm Mahalleler ({filterOptions.neighborhoods.length})</option>
                                {filterOptions.neighborhoods.map((n) => (
                                    <option key={n} value={n}>{n}</option>
                                ))}
                            </select>
                        </div>
                    )}
                    {filterOptions.badges.length > 0 && filterOptions.districts.length === 0 && (
                        <div>
                            <label htmlFor="filter-badge" className="sr-only">Kategori/Durum filtresi</label>
                            <select
                                id="filter-badge"
                                aria-label="Kategori filtresi"
                                value={filters.badge}
                                onChange={(e) => onUpdateFilters({badge: e.target.value})}
                                className={selectClass}
                            >
                                <option value="">Tüm Kategoriler ({filterOptions.badges.length})</option>
                                {filterOptions.badges.map((b) => (
                                    <option key={b} value={b}>{b}</option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>
            )}

            {/* District Density Breakdown */}
            {showDensity && districtDensity.length > 0 && (
                <div className="space-y-1 pt-1 max-h-36 overflow-y-auto custom-scrollbar">
                    <div className="text-[10px] font-bold uppercase tracking-wider opacity-75">
                        İlçe Yoğunluk Dağılımı
                    </div>
                    {districtDensity.slice(0, 8).map((stat) => (
                        <button
                            key={stat.district}
                            type="button"
                            onClick={() =>
                                onUpdateFilters({
                                    district: stat.district === 'Belirtilmemiş'
                                        ? ''
                                        : filters.district === stat.district
                                            ? ''
                                            : stat.district,
                                })
                            }
                            className="w-full text-left text-[10px] group"
                        >
                            <div className="flex justify-between mb-0.5">
                                <span className="truncate font-medium group-hover:text-sky-600 dark:group-hover:text-sky-400">
                                    {stat.district}
                                </span>
                                <span className="font-mono opacity-80">
                                    {stat.count} ({stat.percentage}%)
                                </span>
                            </div>
                            <div className={clsx('h-1.5 rounded-full overflow-hidden', isDarkMode ? 'bg-slate-800' : 'bg-slate-200')}>
                                <div
                                    className="h-full bg-sky-500 rounded-full"
                                    style={{width: `${Math.max(4, stat.percentage)}%`}}
                                />
                            </div>
                        </button>
                    ))}
                </div>
            )}

            {/* Point-to-Point Measurement Banner */}
            {pointMeasurement && (
                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-800 text-[10px]">
                    <div className="flex items-center gap-1.5 min-w-0">
                        <Ruler size={12} className="text-violet-600 dark:text-violet-400 shrink-0" />
                        <span className="truncate font-semibold text-violet-800 dark:text-violet-200">
                            {pointMeasurement.formattedDistance} ({pointMeasurement.from.title} ↔ {pointMeasurement.to.title})
                        </span>
                    </div>
                    {onClearMeasurement && (
                        <button
                            type="button"
                            onClick={onClearMeasurement}
                            aria-label="Mesafe ölçümünü temizle"
                            className="text-violet-600 dark:text-violet-300 hover:underline shrink-0"
                        >
                            Kapat
                        </button>
                    )}
                </div>
            )}
        </div>
    );
});

const PointCard = memo(({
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

const PointsList = ({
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
                    {errorMessage || 'API servisine şu anda ulaşılamıyor. Lütfen bağlantınızı kontrol edip tekrar deneyin.'}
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

export const OpenDataSidebar = memo((props: OpenDataSidebarProps) => {
    const {
        mapDefinition,
        activeMapId,
        points,
        totalCount,
        distancesById,
        selectedPoint,
        searchTerm,
        filters,
        filterOptions,
        hasFiltersActive = false,
        districtDensity = [],
        pointMeasurement = null,
        measureTargetPoint = null,
        hasUserLocation = false,
        onMapChange,
        onSearchChange,
        onUpdateFilters,
        onResetFilters,
        onCopyShareableUrl,
        onSelectPoint,
        onSetMeasureTarget,
        onOpenCkanDiscovery,
        onOpenPlatformHub,
        mapEngine,
        onToggleMapEngine,
        routeStopIds,
        onToggleRouteStop,
        onBackToHome,
        onCloseSidebar,
        loading,
        isSidebarOpen,
        isDarkMode,
        onToggleTheme,
        isHighContrast,
        onToggleHighContrast,
        onDownload,
        onOpenDeveloperDocs,
        dataSource,
        lastUpdatedAt,
        errorMessage,
        onReloadData,
    } = props;

    return (
        <aside
            aria-label="Harita kontrol paneli"
            className={clsx(
                'fixed md:relative z-(--z-panel) h-full border-r transition-[width,transform] duration-200 ease-out flex flex-col overflow-hidden',
                isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200',
                isSidebarOpen
                    ? 'w-[320px] sm:w-[360px] md:w-[380px] translate-x-0'
                    : 'w-0 -translate-x-full md:translate-x-0 md:w-0'
            )}
        >
            <div className="w-[320px] sm:w-[360px] md:w-[380px] h-full flex flex-col">
                <Header
                    mapDefinition={mapDefinition}
                    activeMapId={activeMapId}
                    searchTerm={searchTerm}
                    onMapChange={onMapChange}
                    onSearchChange={onSearchChange}
                    onBackToHome={onBackToHome}
                    isDarkMode={isDarkMode}
                    onToggleTheme={onToggleTheme}
                    isHighContrast={isHighContrast}
                    onToggleHighContrast={onToggleHighContrast}
                    onDownload={onDownload}
                    onOpenDeveloperDocs={onOpenDeveloperDocs}
                />
                <DataFreshnessBar
                    mapDefinition={mapDefinition}
                    dataSource={dataSource}
                    lastUpdatedAt={lastUpdatedAt}
                    loading={loading}
                    onReloadData={onReloadData}
                    isDarkMode={isDarkMode}
                />
                {filters && filterOptions && onUpdateFilters && (
                    <FilterAndSpatialToolbar
                        filters={filters}
                        filterOptions={filterOptions}
                        hasFiltersActive={hasFiltersActive}
                        districtDensity={districtDensity}
                        hasUserLocation={hasUserLocation}
                        pointMeasurement={pointMeasurement}
                        onUpdateFilters={onUpdateFilters}
                        onResetFilters={onResetFilters}
                        onCopyShareableUrl={onCopyShareableUrl}
                        onOpenCkanDiscovery={onOpenCkanDiscovery}
                        onOpenPlatformHub={onOpenPlatformHub}
                        mapEngine={mapEngine}
                        onToggleMapEngine={onToggleMapEngine}
                        routeStopCount={routeStopIds?.size ?? 0}
                        onClearMeasurement={() => onSetMeasureTarget?.(null)}
                        isDarkMode={isDarkMode}
                    />
                )}
                <PointsList
                    mapDefinition={mapDefinition}
                    points={points}
                    totalCount={totalCount}
                    distancesById={distancesById}
                    selectedPoint={selectedPoint}
                    measureTargetPoint={measureTargetPoint}
                    routeStopIds={routeStopIds}
                    onSelectPoint={onSelectPoint}
                    onSetMeasureTarget={onSetMeasureTarget}
                    onToggleRouteStop={onToggleRouteStop}
                    onCloseSidebar={onCloseSidebar}
                    loading={loading}
                    isDarkMode={isDarkMode}
                    dataSource={dataSource}
                    errorMessage={errorMessage}
                    onReloadData={onReloadData}
                />
                <Footer isDarkMode={isDarkMode} />
            </div>
        </aside>
    );
});
