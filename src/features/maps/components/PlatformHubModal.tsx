import {useId, useMemo, useState, type KeyboardEvent, type ReactNode} from 'react';
import {
    Activity,
    Bus,
    Download,
    HardDriveDownload,
    ShieldAlert,
} from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import {mapRegistry, TOTAL_MAP_COUNT} from '../config/mapRegistry.ts';
import type {MapDefinition, MapPoint} from '../types/mapData.ts';
import {
    computePlatformHealthSummary,
    formatStalenessAge,
} from '../services/dataHealth.ts';
import {
    CACHE_TTL_PRESETS_HOURS,
    clearEmergencyOfflinePack,
    getConfiguredCacheTtlMs,
    listCachedMapSummaries,
    readEmergencyOfflinePack,
    saveEmergencyOfflinePack,
    setConfiguredCacheTtlMs,
    type EmergencyOfflinePack,
} from '../utils/offlineCache.ts';
import {loadEmergencyAssemblyPoints, loadFireStations} from '../services/mapDataLoaders.ts';
import {
    fetchApproachingBuses,
    fetchBisimAvailability,
    fetchNearbyEshotStops,
    type BisimStationStatus,
    type EshotApproachingBus,
    type EshotNearbyStop,
} from '../services/realtimeTransit.ts';
import {Dialog} from '../../../components/ui/index.ts';

/** District comparison and route planning live in the side panel (PanelView). */
export type HubTab = 'health' | 'analytics' | 'transit';

interface PlatformHubModalProps {
    isOpen: boolean;
    initialTab?: HubTab;
    onClose: () => void;
    mapDefinition: MapDefinition;
    points: MapPoint[];
    userLocation: [number, number] | null;
    /** Kept for API compatibility; colours come from design tokens. */
    isDarkMode?: boolean;
}

export const PlatformHubModal = ({
    isOpen,
    initialTab = 'health',
    onClose,
    mapDefinition,
    points,
    userLocation,
}: PlatformHubModalProps) => {
    const [activeTab, setActiveTab] = useState<HubTab>(initialTab);
    const [ttlHours, setTtlHours] = useState<number>(() => Math.round(getConfiguredCacheTtlMs() / 3_600_000));
    const [emergencyPack, setEmergencyPack] = useState<EmergencyOfflinePack | null>(() => readEmergencyOfflinePack());
    const [savingPack, setSavingPack] = useState(false);

    // Real-time transit state
    const [eshotStops, setEshotStops] = useState<EshotNearbyStop[]>([]);
    const [selectedStopId, setSelectedStopId] = useState<number | null>(null);
    const [approachingBuses, setApproachingBuses] = useState<EshotApproachingBus[]>([]);
    const [bisimStations, setBisimStations] = useState<BisimStationStatus[]>([]);
    const [loadingTransit, setLoadingTransit] = useState(false);

    const tabIdPrefix = useId();

    const cachedSummaries = isOpen ? listCachedMapSummaries() : [];
    const healthSummary = isOpen ? computePlatformHealthSummary(TOTAL_MAP_COUNT) : null;
    const mapTitleById = useMemo(
        () => new Map(mapRegistry.map((m) => [m.id, m.title])),
        [],
    );

    const handleSaveEmergencyPack = async () => {
        setSavingPack(true);
        try {
            const [assemblyPoints, fireStations] = await Promise.all([
                loadEmergencyAssemblyPoints(),
                loadFireStations(),
            ]);
            const saved = saveEmergencyOfflinePack(assemblyPoints, fireStations);
            setEmergencyPack(saved);
            toast.success(`Afet çevrimdışı paketi kaydedildi (${assemblyPoints.length + fireStations.length} nokta)`);
        } catch {
            toast.error('Afet çevrimdışı paketi indirilemedi.');
        } finally {
            setSavingPack(false);
        }
    };

    const handleClearEmergencyPack = () => {
        clearEmergencyOfflinePack();
        setEmergencyPack(null);
        toast('Afet çevrimdışı paketi temizlendi');
    };

    const handleChangeTtl = (hours: number) => {
        setConfiguredCacheTtlMs(hours * 3_600_000);
        setTtlHours(hours);
        toast.success(`Önbellek geçerlilik süresi ${hours} saat olarak ayarlandı`);
    };

    const handleLoadRealtimeTransit = async () => {
        setLoadingTransit(true);
        try {
            const [lat, lng] = userLocation ?? [38.4189, 27.1287];
            const [stops, bisim] = await Promise.all([
                fetchNearbyEshotStops(lat, lng).catch(() => []),
                fetchBisimAvailability().catch(() => []),
            ]);
            setEshotStops(stops.slice(0, 8));
            setBisimStations(bisim.slice(0, 12));
            if (stops[0]) {
                setSelectedStopId(stops[0].stopId);
                const buses = await fetchApproachingBuses(stops[0].stopId).catch(() => []);
                setApproachingBuses(buses);
            }
        } finally {
            setLoadingTransit(false);
        }
    };

    const handleSelectStop = async (stopId: number) => {
        setSelectedStopId(stopId);
        const buses = await fetchApproachingBuses(stopId).catch(() => []);
        setApproachingBuses(buses);
    };

    const handleBulkGeoJsonDownload = () => {
        const fc = {
            type: 'FeatureCollection',
            features: points.map((p) => ({
                type: 'Feature',
                geometry: {type: 'Point', coordinates: [p.longitude, p.latitude]},
                properties: {
                    id: p.id,
                    title: p.title,
                    district: p.district ?? '',
                    neighborhood: p.neighborhood ?? '',
                    subtitle: p.subtitle ?? '',
                },
            })),
        };
        const blob = new Blob([JSON.stringify(fc, null, 2)], {type: 'application/geo+json'});
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${mapDefinition.id}-analytics.geojson`;
        link.click();
        URL.revokeObjectURL(url);
        toast.success('GeoJSON veri paketi indirildi');
    };

    const tabs: Array<{id: HubTab; label: string; icon: ReactNode}> = [
        {id: 'health', label: 'Veri Sağlığı', icon: <Activity size={14}/>},
        {id: 'analytics', label: 'Analiz & Çevrimdışı', icon: <HardDriveDownload size={14}/>},
        {id: 'transit', label: 'Canlı Ulaşım', icon: <Bus size={14}/>},
    ];

    const selectTab = (tab: HubTab) => {
        setActiveTab(tab);
        if (tab === 'transit' && eshotStops.length === 0 && bisimStations.length === 0) {
            void handleLoadRealtimeTransit();
        }
    };

    const handleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
        if (!keys.includes(event.key)) return;
        event.preventDefault();
        const index = tabs.findIndex((tab) => tab.id === activeTab);
        const nextIndex = event.key === 'Home'
            ? 0
            : event.key === 'End'
                ? tabs.length - 1
                : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
        const next = tabs[nextIndex].id;
        selectTab(next);
        document.getElementById(`${tabIdPrefix}-tab-${next}`)?.focus();
    };

    return (
        <Dialog
            open={isOpen}
            onClose={onClose}
            size="xl"
            title="İzmir Açık Veri Platform Merkezi"
            description={`${mapDefinition.title} • ${points.length} aktif kayıt`}
            closeLabel="Platform merkezini kapat"
        >
            <div
                role="tablist"
                aria-label="Platform araçları"
                onKeyDown={handleTabKeyDown}
                className="sticky -top-4 z-10 -mx-5 -mt-4 mb-4 flex overflow-x-auto border-b border-line bg-surface px-3"
            >
                {tabs.map((tab) => {
                    const selected = tab.id === activeTab;
                    return (
                        <button
                            key={tab.id}
                            id={`${tabIdPrefix}-tab-${tab.id}`}
                            type="button"
                            role="tab"
                            aria-selected={selected}
                            aria-controls={`${tabIdPrefix}-panel`}
                            tabIndex={selected ? 0 : -1}
                            onClick={() => selectTab(tab.id)}
                            className={clsx(
                                'inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors duration-(--dur-fast)',
                                selected
                                    ? 'border-accent text-accent-fg'
                                    : 'border-transparent text-fg-muted hover:text-fg',
                            )}
                        >
                            <span aria-hidden="true" className="inline-flex">{tab.icon}</span>
                            {tab.label}
                        </button>
                    );
                })}
            </div>

                <div
                    id={`${tabIdPrefix}-panel`}
                    role="tabpanel"
                    aria-labelledby={`${tabIdPrefix}-tab-${activeTab}`}
                    tabIndex={0}
                    className="space-y-4 text-xs outline-none"
                >
                    {activeTab === 'health' && healthSummary && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                <div className="p-3 rounded-card border border-line">
                                    <div className="text-[10px] opacity-70">Veri Katmanı</div>
                                    <div className="text-base font-bold font-mono text-accent-fg">
                                        {healthSummary.monitoredDatasets} / {healthSummary.totalDatasets}
                                    </div>
                                </div>
                                <div className="p-3 rounded-card border border-line">
                                    <div className="text-[10px] opacity-70">Geçerli Kayıt Oranı</div>
                                    <div className="text-base font-bold font-mono text-emerald-600 dark:text-emerald-400">
                                        {healthSummary.overallValidRatio !== null ? `%${healthSummary.overallValidRatio}` : '—'}
                                    </div>
                                </div>
                                <div className="p-3 rounded-card border border-line">
                                    <div className="text-[10px] opacity-70">Hatalı / Eksik Koordinat</div>
                                    <div className="text-base font-bold font-mono text-amber-600 dark:text-amber-400">
                                        {healthSummary.totalDroppedCoords}
                                    </div>
                                </div>
                                <div className="p-3 rounded-card border border-line">
                                    <div className="text-[10px] opacity-70">Son Senkronizasyon</div>
                                    <div className="text-xs font-bold font-mono mt-1">
                                        {formatStalenessAge(healthSummary.lastSyncAt)}
                                    </div>
                                </div>
                            </div>

                            {healthSummary.records.length === 0 ? (
                                <div className="p-6 text-center rounded-card border border-dashed border-line-strong opacity-75">
                                    Haritaları açtıkça veri kalitesi, geçerli kayıt oranı ve senkronizasyon metrikleri burada canlı olarak raporlanır.
                                </div>
                            ) : (
                                <div className="overflow-x-auto rounded-card border border-line">
                                    <table className="w-full text-left border-collapse text-[11px]">
                                        <thead className="bg-surface-2 text-fg-muted">
                                            <tr>
                                                <th className="p-2.5">Katman</th>
                                                <th className="p-2.5">Durum</th>
                                                <th className="p-2.5 text-right">Geçerli / Ham</th>
                                                <th className="p-2.5 text-right">Elenen</th>
                                                <th className="p-2.5 text-right">Güncellik</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-line">
                                            {healthSummary.records.map((rec) => {
                                                const badge =
                                                    rec.status === 'healthy'
                                                        ? {text: 'Sağlıklı', cls: 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'}
                                                        : rec.status === 'degraded'
                                                            ? {text: 'Eksik Veri', cls: 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'}
                                                            : rec.status === 'stale'
                                                                ? {text: 'Eski', cls: 'bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300'}
                                                                : {text: 'Hata', cls: 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'};
                                                const dropped = rec.invalidCoordCount + rec.invalidSchemaCount + rec.duplicateCount;
                                                return (
                                                    <tr key={rec.mapId}>
                                                        <td className="p-2.5 font-semibold">{mapTitleById.get(rec.mapId) ?? rec.mapId}</td>
                                                        <td className="p-2.5">
                                                            <span className={clsx('px-1.5 py-0.5 rounded text-[10px] font-semibold', badge.cls)}>
                                                                {badge.text}
                                                            </span>
                                                        </td>
                                                        <td className="p-2.5 text-right font-mono">
                                                            {rec.validCount} / {rec.rawCount} ({rec.validRatio}%)
                                                        </td>
                                                        <td className="p-2.5 text-right font-mono">{dropped}</td>
                                                        <td className="p-2.5 text-right font-mono opacity-80">
                                                            {formatStalenessAge(rec.lastSyncAt)}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'analytics' && (
                        <div className="space-y-4">
                            {/* Emergency Offline Pack */}
                            <div className="p-4 rounded-card border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 space-y-2.5">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-200">
                                        <ShieldAlert size={16} />
                                        <span>Deprem ve Acil Durum Çevrimdışı Veri Paketi</span>
                                    </div>
                                    {emergencyPack && (
                                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                                            Hazır ({emergencyPack.assemblyPoints.length + emergencyPack.fireStations.length} nokta)
                                        </span>
                                    )}
                                </div>
                                <p className="text-[11px] opacity-85">
                                    Afet toplanma alanları ve itfaiye gruplarını cihazınızda kalıcı çevrimdışı paket olarak saklayın (LRU temizliğinden muaftır).
                                </p>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        disabled={savingPack}
                                        onClick={handleSaveEmergencyPack}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold disabled:opacity-50"
                                    >
                                        <HardDriveDownload size={13} />
                                        <span>{savingPack ? 'İndiriliyor...' : emergencyPack ? 'Paketi Güncelle' : 'Çevrimdışı Paketi Kaydet'}</span>
                                    </button>
                                    {emergencyPack && (
                                        <button
                                            type="button"
                                            onClick={handleClearEmergencyPack}
                                            className="px-2.5 py-1.5 rounded-lg border border-amber-400 dark:border-amber-700 text-[11px] font-semibold"
                                        >
                                            Temizle
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Configurable Cache TTL */}
                            <div className="p-4 rounded-card border border-line space-y-2">
                                <div className="font-bold">Önbellek Geçerlilik Süresi (TTL)</div>
                                <div className="flex items-center gap-2">
                                    {CACHE_TTL_PRESETS_HOURS.map((h) => (
                                        <button
                                            key={h}
                                            type="button"
                                            onClick={() => handleChangeTtl(h)}
                                            className={clsx(
                                                'px-3 py-1 rounded-lg border font-mono font-semibold',
                                                ttlHours === h ? 'bg-accent border-accent text-on-accent' : 'border-line',
                                            )}
                                        >
                                            {h} saat
                                        </button>
                                    ))}
                                </div>
                                <div className="text-[11px] opacity-75">
                                    Önbellekte kayıtlı harita sayısı: <strong>{cachedSummaries.length}</strong>
                                </div>
                            </div>

                            {/* Bulk Export */}
                            <div className="flex items-center justify-between p-4 rounded-card border border-line">
                                <div>
                                    <div className="font-bold">Aktif Katmanı Toplu İndir (RFC 7946 GeoJSON)</div>
                                    <div className="text-[11px] opacity-75">{mapDefinition.title} • {points.length} özellik</div>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleBulkGeoJsonDownload}
                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-accent hover:bg-accent-hover text-on-accent font-semibold"
                                >
                                    <Download size={13} />
                                    <span>GeoJSON İndir</span>
                                </button>
                            </div>
                        </div>
                    )}

                    {activeTab === 'transit' && (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <p className="text-[11px] opacity-80">
                                    Konumunuza en yakın ESHOT durakları, yaklaşan otobüsler ve BİSİM istasyon durumu.
                                </p>
                                <button
                                    type="button"
                                    disabled={loadingTransit}
                                    onClick={handleLoadRealtimeTransit}
                                    className="px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-on-accent text-[11px] font-semibold disabled:opacity-50"
                                >
                                    {loadingTransit ? 'Yükleniyor...' : 'Canlı Veriyi Yenile'}
                                </button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div className="p-3 rounded-card border border-line space-y-2">
                                    <h3 className="font-bold text-xs">Yakın ESHOT Durakları</h3>
                                    {eshotStops.length === 0 ? (
                                        <p className="text-[11px] opacity-70">Durak verisi bulunamadı.</p>
                                    ) : (
                                        <div className="space-y-1.5">
                                            {eshotStops.map((stop) => (
                                                <button
                                                    key={stop.stopId}
                                                    type="button"
                                                    onClick={() => void handleSelectStop(stop.stopId)}
                                                    className={clsx(
                                                        'w-full text-left px-2.5 py-1.5 rounded-lg border text-[11px] flex justify-between',
                                                        selectedStopId === stop.stopId
                                                            ? 'border-accent bg-accent-soft'
                                                            : 'border-line',
                                                    )}
                                                >
                                                    <span className="truncate font-medium">{stop.name}</span>
                                                    {stop.distanceMeters !== null && (
                                                        <span className="font-mono opacity-75">{stop.distanceMeters} m</span>
                                                    )}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                    {approachingBuses.length > 0 && (
                                        <div className="pt-2 border-t border-line space-y-1">
                                            <div className="text-[10px] font-bold uppercase opacity-75">Yaklaşan Otobüsler</div>
                                            {approachingBuses.slice(0, 5).map((bus, idx) => (
                                                <div key={`${bus.lineNumber}-${idx}`} className="flex justify-between text-[11px]">
                                                    <span className="font-semibold">
                                                        <span className="font-mono text-accent-fg mr-1.5">{bus.lineNumber}</span>
                                                        {bus.lineName}
                                                    </span>
                                                    <span className="font-mono opacity-80">
                                                        {bus.stopsRemaining !== null ? `${bus.stopsRemaining} durak` : '—'}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="p-3 rounded-card border border-line space-y-2">
                                    <h3 className="font-bold text-xs">BİSİM Bisiklet İstasyonları</h3>
                                    {bisimStations.length === 0 ? (
                                        <p className="text-[11px] opacity-70">BİSİM verisi yüklenmedi.</p>
                                    ) : (
                                        <div className="space-y-1.5 max-h-60 overflow-y-auto custom-scrollbar">
                                            {bisimStations.map((st) => (
                                                <div
                                                    key={st.id}
                                                    className="px-2.5 py-1.5 rounded-lg border border-line flex justify-between text-[11px]"
                                                >
                                                    <span className="truncate font-medium">{st.name}</span>
                                                    <span className="font-mono text-emerald-600 dark:text-emerald-400 shrink-0">
                                                        {st.bikesAvailable !== null
                                                            ? `${st.bikesAvailable}${st.capacity ? `/${st.capacity}` : ''} bisiklet`
                                                            : st.isActive ? 'Aktif' : 'Pasif'}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
        </Dialog>
    );
};
