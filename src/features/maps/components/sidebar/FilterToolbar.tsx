import {memo, useState} from 'react';
import {
    SlidersHorizontal,
    LocateFixed,
    Share2,
    BarChart3,
    Ruler,
    Database,
    MapPin,
    Compass,
    Route,
} from 'lucide-react';
import clsx from 'clsx';
import type {FilterOptions, MapFilterState} from '../../utils/filterUtils.ts';
import {
    NEARBY_RADIUS_OPTIONS_KM,
    type DistrictDensityStat,
    type PointDistanceMeasurement,
} from '../../utils/geospatial.ts';

/** Filter chips, nearby radius, district density and the measurement banner. */
export const FilterToolbar = memo(({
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
    routeStopCount,
    onClearMeasurement,
    onOpenRoutePlanner,
    onOpenDistrictComparison,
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
    routeStopCount?: number;
    onClearMeasurement?: () => void;
    onOpenRoutePlanner?: () => void;
    onOpenDistrictComparison?: () => void;
    isDarkMode: boolean;
}) => {
    const [showFilters, setShowFilters] = useState(false);
    const [showDensity, setShowDensity] = useState(false);

    const chipClass = (active: boolean) =>
        clsx(
            'inline-flex items-center gap-1 px-2 py-1 rounded-control border text-[11px] font-semibold min-h-[28px]',
            'transition-colors duration-(--dur-fast) ease-standard',
            active
                ? 'bg-accent-soft border-accent/40 text-accent-fg'
                : 'bg-surface border-line text-fg-muted hover:text-fg hover:border-line-strong',
        );

    const selectClass = 'w-full px-2 py-1.5 rounded-control border border-line bg-surface text-fg text-[11px] font-medium outline-none focus:border-accent';

    return (
        <div
            className="px-4 py-2 border-b border-line bg-surface-2/60 space-y-2 shrink-0"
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
                {onOpenRoutePlanner && (
                    <button
                        type="button"
                        onClick={onOpenRoutePlanner}
                        className={chipClass(Boolean(routeStopCount && routeStopCount > 0))}
                        title="Çok duraklı rota planlayıcı"
                    >
                        <Route size={11} />
                        <span>Rota{routeStopCount ? ` (${routeStopCount})` : ''}</span>
                    </button>
                )}
                {onOpenCkanDiscovery && (
                    <button
                        type="button"
                        onClick={onOpenCkanDiscovery}
                        className={clsx(chipClass(false), 'md:hidden')}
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
                        className={clsx(chipClass(false), 'md:hidden')}
                        title="Veri sağlığı, çevrimdışı paket ve canlı ulaşım"
                    >
                        <Compass size={11} />
                        <span>Platform</span>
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
                    {onOpenDistrictComparison && (
                        <button
                            type="button"
                            onClick={onOpenDistrictComparison}
                            className="mt-1 text-[10px] font-semibold text-accent-fg hover:underline"
                        >
                            Nüfusa göre ilçe karşılaştırması →
                        </button>
                    )}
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
