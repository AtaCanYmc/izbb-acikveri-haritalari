import {useEffect, useMemo, useState} from 'react';
import {
    Activity,
    BarChart3,
    Bus,
    Download,
    ExternalLink,
    HardDriveDownload,
    Navigation,
    Route,
    ShieldAlert,
    Sparkles,
    Trash2,
    X,
} from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import {mapRegistry, TOTAL_MAP_COUNT} from '../config/mapRegistry.ts';
import type {MapDefinition, MapPoint} from '../types/mapData.ts';
import {buildDistrictComparison} from '../domain/districtComparison.ts';
import {
    calculateRouteSummary,
    moveRouteStop,
    optimizeRouteOrder,
    removeRouteStop,
} from '../domain/routePlanner.ts';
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
import {sanitizeUrl} from '../../../utils/security.ts';

type HubTab = 'health' | 'districts' | 'route' | 'analytics' | 'transit';

interface PlatformHubModalProps {
    isOpen: boolean;
    initialTab?: HubTab;
    onClose: () => void;
    mapDefinition: MapDefinition;
    points: MapPoint[];
    routeStops: MapPoint[];
    onUpdateRouteStops: (stops: MapPoint[]) => void;
    userLocation: [number, number] | null;
    isDarkMode: boolean;
}

export const PlatformHubModal = ({
    isOpen,
    initialTab = 'districts',
    onClose,
    mapDefinition,
    points,
    routeStops,
    onUpdateRouteStops,
    userLocation,
    isDarkMode,
}: PlatformHubModalProps) => {
    const [activeTab, setActiveTab] = useState<HubTab>(initialTab);
    const [districtSort, setDistrictSort] = useState<'count' | 'perCapita'>('count');
    const [ttlHours, setTtlHours] = useState<number>(() => Math.round(getConfiguredCacheTtlMs() / 3_600_000));
    const [emergencyPack, setEmergencyPack] = useState<EmergencyOfflinePack | null>(() => readEmergencyOfflinePack());
    const [savingPack, setSavingPack] = useState(false);

    // Real-time transit state
    const [eshotStops, setEshotStops] = useState<EshotNearbyStop[]>([]);
    const [selectedStopId, setSelectedStopId] = useState<number | null>(null);
    const [approachingBuses, setApproachingBuses] = useState<EshotApproachingBus[]>([]);
    const [bisimStations, setBisimStations] = useState<BisimStationStatus[]>([]);
    const [loadingTransit, setLoadingTransit] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    const districtRows = useMemo(
        () => buildDistrictComparison(points, districtSort),
        [points, districtSort],
    );

    const routeSummary = useMemo(() => calculateRouteSummary(routeStops), [routeStops]);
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

    if (!isOpen) return null;

    const tabBtn = (tab: HubTab) =>
        clsx(
            'inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap',
            activeTab === tab
                ? 'border-sky-600 text-sky-600 dark:text-sky-400'
                : 'border-transparent opacity-70 hover:opacity-100',
        );

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="platform-hub-title"
            className="fixed inset-0 z-(--z-dialog) flex items-center justify-center p-3 sm:p-6"
        >
            <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={onClose} />
            <div
                className={clsx(
                    'relative w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl shadow-2xl overflow-hidden border z-10',
                    isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900',
                )}
            >
                {/* Header */}
                <div className={clsx('flex items-center justify-between p-4 border-b shrink-0', isDarkMode ? 'border-slate-800' : 'border-slate-100')}>
                    <div>
                        <h2 id="platform-hub-title" className="text-base font-bold tracking-tight">
                            İzmir Açık Veri Platform Merkezi
                        </h2>
                        <p className={clsx('text-[11px]', isDarkMode ? 'text-slate-400' : 'text-slate-500')}>
                            {mapDefinition.title} • {points.length} aktif kayıt
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Kapat"
                        className="p-2 rounded-lg min-w-[36px] min-h-[36px] flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Tabs */}
                <div className={clsx('flex overflow-x-auto border-b px-4 shrink-0', isDarkMode ? 'border-slate-800' : 'border-slate-200')}>
                    <button type="button" onClick={() => setActiveTab('health')} className={tabBtn('health')}>
                        <Activity size={14} />
                        <span>Veri Sağlığı</span>
                    </button>
                    <button type="button" onClick={() => setActiveTab('districts')} className={tabBtn('districts')}>
                        <BarChart3 size={14} />
                        <span>İlçe Karşılaştırma</span>
                    </button>
                    <button type="button" onClick={() => setActiveTab('route')} className={tabBtn('route')}>
                        <Route size={14} />
                        <span>Rota ({routeStops.length})</span>
                    </button>
                    <button type="button" onClick={() => setActiveTab('analytics')} className={tabBtn('analytics')}>
                        <HardDriveDownload size={14} />
                        <span>Analiz & Çevrimdışı</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setActiveTab('transit');
                            if (eshotStops.length === 0 && bisimStations.length === 0) {
                                void handleLoadRealtimeTransit();
                            }
                        }}
                        className={tabBtn('transit')}
                    >
                        <Bus size={14} />
                        <span>Canlı Ulaşım</span>
                    </button>
                </div>

                {/* Tab Body */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 custom-scrollbar text-xs">
                    {activeTab === 'health' && healthSummary && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                                    <div className="text-[10px] opacity-70">Veri Katmanı</div>
                                    <div className="text-base font-bold font-mono text-sky-600 dark:text-sky-400">
                                        {healthSummary.monitoredDatasets} / {healthSummary.totalDatasets}
                                    </div>
                                </div>
                                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                                    <div className="text-[10px] opacity-70">Geçerli Kayıt Oranı</div>
                                    <div className="text-base font-bold font-mono text-emerald-600 dark:text-emerald-400">
                                        {healthSummary.overallValidRatio !== null ? `%${healthSummary.overallValidRatio}` : '—'}
                                    </div>
                                </div>
                                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                                    <div className="text-[10px] opacity-70">Hatalı / Eksik Koordinat</div>
                                    <div className="text-base font-bold font-mono text-amber-600 dark:text-amber-400">
                                        {healthSummary.totalDroppedCoords}
                                    </div>
                                </div>
                                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                                    <div className="text-[10px] opacity-70">Son Senkronizasyon</div>
                                    <div className="text-xs font-bold font-mono mt-1">
                                        {formatStalenessAge(healthSummary.lastSyncAt)}
                                    </div>
                                </div>
                            </div>

                            {healthSummary.records.length === 0 ? (
                                <div className="p-6 text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700 opacity-75">
                                    Haritaları açtıkça veri kalitesi, geçerli kayıt oranı ve senkronizasyon metrikleri burada canlı olarak raporlanır.
                                </div>
                            ) : (
                                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                                    <table className="w-full text-left border-collapse text-[11px]">
                                        <thead className={isDarkMode ? 'bg-slate-800/80 text-slate-300' : 'bg-slate-50 text-slate-700'}>
                                            <tr>
                                                <th className="p-2.5">Katman</th>
                                                <th className="p-2.5">Durum</th>
                                                <th className="p-2.5 text-right">Geçerli / Ham</th>
                                                <th className="p-2.5 text-right">Elenen</th>
                                                <th className="p-2.5 text-right">Güncellik</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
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

                    {activeTab === 'districts' && (
                        <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-[11px] opacity-80">
                                    TÜİK ilçe nüfus verileriyle tesis sayısı, mahalle kapsamı ve 100 bin kişi başına oran karşılaştırması.
                                </p>
                                <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden text-[11px]">
                                    <button
                                        type="button"
                                        onClick={() => setDistrictSort('count')}
                                        className={clsx('px-2.5 py-1 font-semibold', districtSort === 'count' ? 'bg-sky-600 text-white' : '')}
                                    >
                                        Tesis Sayısı
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setDistrictSort('perCapita')}
                                        className={clsx('px-2.5 py-1 font-semibold', districtSort === 'perCapita' ? 'bg-sky-600 text-white' : '')}
                                    >
                                        100K Kişi Oranı
                                    </button>
                                </div>
                            </div>
                            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                                <table className="w-full text-left border-collapse text-[11px]">
                                    <thead className={isDarkMode ? 'bg-slate-800/80 text-slate-300' : 'bg-slate-50 text-slate-700'}>
                                        <tr>
                                            <th className="p-2.5">İlçe</th>
                                            <th className="p-2.5 text-right">Tesis</th>
                                            <th className="p-2.5 text-right">Pay (%)</th>
                                            <th className="p-2.5 text-right">Nüfus</th>
                                            <th className="p-2.5 text-right">100K Kişiye</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {districtRows.map((row) => (
                                            <tr key={row.district}>
                                                <td className="p-2.5 font-semibold">{row.district}</td>
                                                <td className="p-2.5 text-right font-mono">{row.facilityCount}</td>
                                                <td className="p-2.5 text-right font-mono">{row.sharePercent}%</td>
                                                <td className="p-2.5 text-right font-mono">
                                                    {row.population ? row.population.toLocaleString('tr-TR') : '—'}
                                                </td>
                                                <td className="p-2.5 text-right font-mono text-sky-600 dark:text-sky-400 font-semibold">
                                                    {row.per100kResidents !== null ? row.per100kResidents : '—'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {activeTab === 'route' && (
                        <div className="space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-[11px] opacity-80">
                                    Yan panelden durak ekleyerek çoklu nokta gezi/hizmet rotası oluşturun ve sıralamayı optimize edin.
                                </p>
                                <div className="flex items-center gap-2">
                                    {routeStops.length >= 3 && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onUpdateRouteStops(
                                                    optimizeRouteOrder(
                                                        routeStops,
                                                        userLocation ? {latitude: userLocation[0], longitude: userLocation[1]} : null,
                                                    ),
                                                )
                                            }
                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-semibold"
                                        >
                                            <Sparkles size={12} />
                                            <span>Sırayı Optimize Et</span>
                                        </button>
                                    )}
                                    {routeStops.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => onUpdateRouteStops([])}
                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-[11px] font-semibold"
                                        >
                                            <Trash2 size={12} />
                                            <span>Temizle</span>
                                        </button>
                                    )}
                                </div>
                            </div>

                            {routeStops.length === 0 ? (
                                <div className="p-6 text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700 opacity-75">
                                    Henüz rota durağı eklenmedi. Liste kartlarındaki <strong>+ Rota</strong> düğmesiyle durak ekleyebilirsiniz.
                                </div>
                            ) : (
                                <>
                                    <div className="grid grid-cols-3 gap-2">
                                        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                                            <div className="text-[10px] opacity-70">Toplam Mesafe</div>
                                            <div className="text-sm font-bold font-mono">{routeSummary.formattedTotalDistance}</div>
                                        </div>
                                        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                                            <div className="text-[10px] opacity-70">Tahmini Araç</div>
                                            <div className="text-sm font-bold font-mono">{routeSummary.estimatedDriveMinutes} dk</div>
                                        </div>
                                        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                                            <div className="text-[10px] opacity-70">Tahmini Yürüyüş</div>
                                            <div className="text-sm font-bold font-mono">{routeSummary.estimatedWalkMinutes} dk</div>
                                        </div>
                                    </div>

                                    <ol className="space-y-2">
                                        {routeStops.map((stop, index) => (
                                            <li
                                                key={stop.id}
                                                className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800"
                                            >
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <span className="w-5 h-5 rounded-full bg-violet-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                                                        {index + 1}
                                                    </span>
                                                    <span className="font-semibold truncate">{stop.title}</span>
                                                </div>
                                                <div className="flex items-center gap-1 shrink-0">
                                                    <button
                                                        type="button"
                                                        disabled={index === 0}
                                                        onClick={() => onUpdateRouteStops(moveRouteStop(routeStops, index, index - 1))}
                                                        className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                                                    >
                                                        ↑
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={index === routeStops.length - 1}
                                                        onClick={() => onUpdateRouteStops(moveRouteStop(routeStops, index, index + 1))}
                                                        className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                                                    >
                                                        ↓
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => onUpdateRouteStops(removeRouteStop(routeStops, stop.id))}
                                                        className="px-1.5 py-0.5 rounded text-rose-600 dark:text-rose-400"
                                                        aria-label={`${stop.title} durağını kaldır`}
                                                    >
                                                        ×
                                                    </button>
                                                </div>
                                            </li>
                                        ))}
                                    </ol>

                                    {routeSummary.googleMapsUrl && (
                                        <a
                                            href={sanitizeUrl(routeSummary.googleMapsUrl)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold"
                                        >
                                            <Navigation size={14} />
                                            <span>Google Maps Çoklu Rota Aç</span>
                                            <ExternalLink size={12} />
                                        </a>
                                    )}
                                </>
                            )}
                        </div>
                    )}

                    {activeTab === 'analytics' && (
                        <div className="space-y-4">
                            {/* Emergency Offline Pack */}
                            <div className="p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 space-y-2.5">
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
                            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                                <div className="font-bold">Önbellek Geçerlilik Süresi (TTL)</div>
                                <div className="flex items-center gap-2">
                                    {CACHE_TTL_PRESETS_HOURS.map((h) => (
                                        <button
                                            key={h}
                                            type="button"
                                            onClick={() => handleChangeTtl(h)}
                                            className={clsx(
                                                'px-3 py-1 rounded-lg border font-mono font-semibold',
                                                ttlHours === h ? 'bg-sky-600 border-sky-600 text-white' : 'border-slate-200 dark:border-slate-700',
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
                            <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                                <div>
                                    <div className="font-bold">Aktif Katmanı Toplu İndir (RFC 7946 GeoJSON)</div>
                                    <div className="text-[11px] opacity-75">{mapDefinition.title} • {points.length} özellik</div>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleBulkGeoJsonDownload}
                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold"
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
                                    className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-semibold disabled:opacity-50"
                                >
                                    {loadingTransit ? 'Yükleniyor...' : 'Canlı Veriyi Yenile'}
                                </button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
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
                                                            ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40'
                                                            : 'border-slate-200 dark:border-slate-800',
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
                                        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1">
                                            <div className="text-[10px] font-bold uppercase opacity-75">Yaklaşan Otobüsler</div>
                                            {approachingBuses.slice(0, 5).map((bus, idx) => (
                                                <div key={`${bus.lineNumber}-${idx}`} className="flex justify-between text-[11px]">
                                                    <span className="font-semibold">
                                                        <span className="font-mono text-sky-600 dark:text-sky-400 mr-1.5">{bus.lineNumber}</span>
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

                                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                                    <h3 className="font-bold text-xs">BİSİM Bisiklet İstasyonları</h3>
                                    {bisimStations.length === 0 ? (
                                        <p className="text-[11px] opacity-70">BİSİM verisi yüklenmedi.</p>
                                    ) : (
                                        <div className="space-y-1.5 max-h-60 overflow-y-auto custom-scrollbar">
                                            {bisimStations.map((st) => (
                                                <div
                                                    key={st.id}
                                                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 flex justify-between text-[11px]"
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
            </div>
        </div>
    );
};
