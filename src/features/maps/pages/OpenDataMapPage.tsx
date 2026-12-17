import {Menu, ArrowLeft, ChevronDown, Layers, RefreshCw, FilterX, ExternalLink} from 'lucide-react';
import {toast} from 'react-hot-toast';
import {lazy, Suspense, useRef, useState, useCallback, useMemo} from 'react';
import clsx from 'clsx';
import {HomePage} from '../components/HomePage.tsx';
import {DeveloperDocsModal} from '../../../components/DeveloperDocsModal.tsx';
import {LocationPermissionWarning} from '../components/LocationPermissionWarning.tsx';
import {OpenDataSidebar, type PanelView} from '../components/OpenDataSidebar.tsx';
import {LayersControl} from '../components/LayersControl.tsx';
import {NavRail} from '../components/NavRail.tsx';
import {MapSwitcher} from '../components/MapSwitcher.tsx';
import {DatasetInfoDialog} from '../components/DatasetInfoDialog.tsx';
import type {VectorMapSnapshot} from '../components/VectorMapView.tsx';
import {useMapViewUrl} from '../hooks/useMapViewUrl.ts';
import {readMapViewFromSearch} from '../utils/mapViewUrl.ts';
import type {HubTab} from '../components/PlatformHubModal.tsx';
import {useMapSwitcherShortcut} from '../hooks/useMapSwitcherShortcut.ts';
import {SelectedPointCard} from '../components/SelectedPointCard.tsx';
import {SEOMetadata} from '../../../components/SEOMetadata.tsx';
import {TOTAL_MAP_COUNT} from '../config/mapRegistry.ts';
import {useMapQueryParam} from '../hooks/useMapQueryParam.ts';
import {useOpenDataMapPage} from '../hooks/useOpenDataMapPage.ts';
import {addRouteStop, calculateRouteSummary, removeRouteStop} from '../domain/routePlanner.ts';
import type {MapPoint} from '../types/mapData.ts';
import {getCategoryConfig} from '../utils/categoryMeta.ts';
import {describeLoadError} from '../utils/loadErrorMessage.ts';
import {AppToaster, Button, ErrorState} from '../../../components/ui/index.ts';
import {buttonClassName} from '../../../components/ui/buttonStyles.ts';
import {sanitizeUrl} from '../../../utils/security.ts';

const OpenDataMap = lazy(() =>
    import('../components/OpenDataMap.tsx').then((module) => ({default: module.OpenDataMap})),
);

const VectorMapView = lazy(() =>
    import('../components/VectorMapView.tsx').then((module) => ({default: module.VectorMapView})),
);

// Lazy so the marker glyph table stays out of the main bundle.
const MapLegend = lazy(() =>
    import('../components/MapLegend.tsx').then((module) => ({default: module.MapLegend})),
);

const DownloadModal = lazy(() =>
    import('../components/DownloadModal.tsx').then((module) => ({default: module.DownloadModal})),
);

const CkanDiscoveryModal = lazy(() =>
    import('../components/CkanDiscoveryModal.tsx').then((module) => ({default: module.CkanDiscoveryModal})),
);

const PlatformHubModal = lazy(() =>
    import('../components/PlatformHubModal.tsx').then((module) => ({default: module.PlatformHubModal})),
);

const MobileFloatingHeader = ({
    mapTitle,
    category,
    onBackToHome,
    onToggleSidebar,
    onOpenMapSwitcher,
    isDarkMode,
}: {
    mapTitle: string;
    category?: string;
    onBackToHome: () => void;
    onToggleSidebar: () => void;
    onOpenMapSwitcher: () => void;
    isDarkMode: boolean;
}) => {
    const catConfig = category ? getCategoryConfig(category) : null;

    return (
        <div className="md:hidden fixed top-3 inset-x-3 z-(--z-map-controls) flex items-center justify-between gap-2 pointer-events-none">
            {/* Back button */}
            <button
                type="button"
                onClick={onBackToHome}
                aria-label="Tüm harita kataloğuna dön"
                className={clsx(
                    'pointer-events-auto h-11 px-3.5 rounded-xl border shadow-md flex items-center gap-1.5 text-xs font-semibold transition-colors shrink-0 min-h-[44px]',
                    isDarkMode
                        ? 'bg-slate-900/95 border-slate-700 text-slate-100 hover:bg-slate-800 backdrop-blur-md'
                        : 'bg-white/95 border-slate-200 text-slate-800 hover:bg-slate-50 backdrop-blur-md'
                )}
            >
                <ArrowLeft size={16} />
                <span>Haritalar</span>
            </button>

            {/* Map title: opens the map switcher */}
            <button
                type="button"
                onClick={onOpenMapSwitcher}
                aria-label={`Harita değiştir. Açık harita: ${mapTitle}`}
                className={clsx(
                    'pointer-events-auto px-3 py-2 rounded-xl border shadow-md flex items-center gap-2 text-xs font-bold min-w-0 max-w-[55%] min-h-[44px]',
                    isDarkMode
                        ? 'bg-slate-900/95 border-slate-700 text-sky-400 backdrop-blur-md'
                        : 'bg-white/95 border-slate-200 text-sky-700 backdrop-blur-md'
                )}
            >
                {catConfig ? (
                    <img src={catConfig.iconUrl} alt="" aria-hidden="true" className="w-4 h-4 object-contain shrink-0" />
                ) : (
                    <Layers size={14} className="shrink-0" />
                )}
                <span className="truncate">{mapTitle}</span>
                <ChevronDown size={14} aria-hidden="true" className="shrink-0 opacity-70" />
            </button>

            {/* Menu trigger */}
            <button
                type="button"
                onClick={onToggleSidebar}
                aria-label="Menüyü aç/kapat"
                className={clsx(
                    'pointer-events-auto h-11 w-11 rounded-xl border shadow-md flex items-center justify-center transition-colors shrink-0 min-h-[44px] min-w-[44px]',
                    isDarkMode
                        ? 'bg-slate-900/95 border-slate-700 text-slate-100 hover:bg-slate-800 backdrop-blur-md'
                        : 'bg-white/95 border-slate-200 text-slate-800 hover:bg-slate-50 backdrop-blur-md'
                )}
            >
                <Menu size={20} />
            </button>
        </div>
    );
};

const LoadingOverlay = ({isVisible}: { isVisible: boolean }) => {
    if (!isVisible) {
        return null;
    }

    return (
        <div
            role="status"
            aria-live="polite"
            className="absolute inset-0 z-(--z-map-overlay) flex items-center justify-center bg-canvas/40 pointer-events-none"
        >
            <div className="flex items-center gap-3 rounded-full border border-line bg-surface-raised px-4 py-2 shadow-e2">
                <span aria-hidden="true" className="h-4 w-4 rounded-full border-2 border-accent border-t-transparent animate-spin"/>
                <span className="text-sm font-medium text-fg">Veri katmanı yükleniyor…</span>
            </div>
        </div>
    );
};

/** Error and empty states drawn over the map so the canvas never looks silently blank. */
const MapStatusOverlay = ({
    loading,
    errorMessage,
    totalCount,
    visibleCount,
    hasFiltersActive,
    sourceUrl,
    onRetry,
    onResetFilters,
}: {
    loading: boolean;
    errorMessage: string | null;
    totalCount: number;
    visibleCount: number;
    hasFiltersActive: boolean;
    sourceUrl: string;
    onRetry: () => void;
    onResetFilters: () => void;
}) => {
    if (loading) {
        return null;
    }

    if (errorMessage && totalCount === 0) {
        return (
            <div className="absolute inset-0 z-(--z-map-overlay) flex items-center justify-center bg-canvas/50 p-4 pointer-events-none">
                <div className="pointer-events-auto w-full max-w-sm rounded-panel border border-line bg-surface shadow-e3">
                    <ErrorState
                        title="Harita verileri yüklenemedi"
                        description={describeLoadError(errorMessage)}
                        action={(
                            <div className="flex flex-wrap items-center justify-center gap-2">
                                <Button variant="primary" size="sm" leadingIcon={<RefreshCw size={14} aria-hidden="true"/>} onClick={onRetry}>
                                    Tekrar dene
                                </Button>
                                <a
                                    href={sanitizeUrl(sourceUrl)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={buttonClassName('ghost', 'sm')}
                                >
                                    Kaynağı aç
                                    <ExternalLink size={13} aria-hidden="true"/>
                                </a>
                            </div>
                        )}
                    />
                </div>
            </div>
        );
    }

    if (totalCount > 0 && visibleCount === 0) {
        return (
            <div className="absolute inset-x-0 top-[72px] md:top-4 z-(--z-map-overlay) flex justify-center px-16 pointer-events-none">
                <div role="status" className="pointer-events-auto flex items-center gap-3 rounded-full border border-line bg-surface-raised py-1.5 pl-4 pr-1.5 shadow-e2">
                    <span className="text-sm text-fg">Bu görünümde eşleşen nokta yok</span>
                    {hasFiltersActive && (
                        <Button size="sm" variant="secondary" className="rounded-full" leadingIcon={<FilterX size={14} aria-hidden="true"/>} onClick={onResetFilters}>
                            Filtreleri temizle
                        </Button>
                    )}
                </div>
            </div>
        );
    }

    if (!errorMessage && totalCount === 0) {
        return (
            <div className="absolute inset-x-0 top-[72px] md:top-4 z-(--z-map-overlay) flex justify-center px-16 pointer-events-none">
                <div role="status" className="rounded-full border border-line bg-surface-raised px-4 py-2 text-sm text-fg shadow-e2">
                    Bu veri setinde haritada gösterilecek konum bulunmuyor
                </div>
            </div>
        );
    }

    return null;
};

export const OpenDataMapPage = ({
    isDarkMode = false,
    onToggleTheme = () => {},
    isHighContrast = false,
    onToggleHighContrast = () => {},
}: {
    isDarkMode?: boolean;
    onToggleTheme?: () => void;
    isHighContrast?: boolean;
    onToggleHighContrast?: () => void;
}) => {
    const mapContainerRef = useRef<HTMLDivElement>(null);
    const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
    const [isDeveloperDocsOpen, setIsDeveloperDocsOpen] = useState(false);
    const [isCkanDiscoveryOpen, setIsCkanDiscoveryOpen] = useState(false);
    const [isPlatformHubOpen, setIsPlatformHubOpen] = useState(false);
    const [mapEngine, setMapEngine] = useState<'raster' | 'vector'>('raster');
    const [isMapSwitcherOpen, setIsMapSwitcherOpen] = useState(false);
    const [isDatasetInfoOpen, setIsDatasetInfoOpen] = useState(false);
    const [platformHubTab, setPlatformHubTab] = useState<HubTab>('health');
    const [routeStops, setRouteStops] = useState<MapPoint[]>([]);
    const [panelView, setPanelView] = useState<PanelView>('list');
    const [isLayersOpen, setIsLayersOpen] = useState(false);
    const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
    const {activeMap, activeMapId, setMapId} = useMapQueryParam();
    const mapDefinition = activeMap;
    const vectorSnapshotRef = useRef<VectorMapSnapshot | null>(null);
    const handleViewChange = useMapViewUrl(activeMapId);
    // The camera a newly mounted map engine opens on: the shared URL view, if any.
    // Recomputed when the engine or the map changes, because only a fresh mount reads it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const engineInitialView = useMemo(() => readMapViewFromSearch(window.location.search), [mapEngine, activeMapId]);
    const {
        points,
        totalCount,
        distancesById,
        filters,
        updateFilters,
        resetFilters,
        hasFiltersActive,
        filterOptions,
        districtDensity,
        searchTerm,
        setSearchTerm,
        selectedPoint,
        setSelectedPoint,
        measureTargetPoint,
        setMeasureTargetPoint,
        pointMeasurement,
        setViewportBounds,
        loading,
        isSidebarOpen,
        setIsSidebarOpen,
        dataSource,
        lastUpdatedAt,
        errorMessage,
        reloadData,
        copyShareableUrl,
        locationStatus,
        showLocationWarning,
        setShowLocationWarning,
        handleRetryLocationPermission,
    } = useOpenDataMapPage(mapDefinition, userLocation);

    const handleOpenMapSwitcher = useCallback(() => {
        setIsMapSwitcherOpen(true);
    }, []);

    const handleCloseMapSwitcher = useCallback(() => {
        setIsMapSwitcherOpen(false);
    }, []);

    useMapSwitcherShortcut(handleOpenMapSwitcher);

    const handleOpenCkanDiscovery = useCallback(() => {
        setIsCkanDiscoveryOpen(true);
    }, []);

    const handleCloseCkanDiscovery = useCallback(() => {
        setIsCkanDiscoveryOpen(false);
    }, []);

    const handleOpenPlatformHub = useCallback(() => {
        setPlatformHubTab('health');
        setIsPlatformHubOpen(true);
    }, []);

    /** Shows an analysis tool in the side panel, opening the panel if needed. */
    const handleChangePanelView = useCallback((view: PanelView) => {
        setPanelView(view);
        if (view !== 'list') {
            setIsSidebarOpen(true);
        }
    }, [setIsSidebarOpen]);
    const handleOpenDistrictComparison = useCallback(() => handleChangePanelView('districts'), [handleChangePanelView]);
    const handleOpenRoutePlanner = useCallback(() => handleChangePanelView('route'), [handleChangePanelView]);

    const handleOpenDatasetInfo = useCallback(() => {
        setIsDatasetInfoOpen(true);
    }, []);

    const handleCloseDatasetInfo = useCallback(() => {
        setIsDatasetInfoOpen(false);
    }, []);

    const handleOpenPlatformHealth = useCallback(() => {
        setIsDatasetInfoOpen(false);
        setPlatformHubTab('health');
        setIsPlatformHubOpen(true);
    }, []);

    const handleClosePlatformHub = useCallback(() => {
        setIsPlatformHubOpen(false);
    }, []);


    const handleToggleRouteStop = useCallback((point: MapPoint) => {
        setRouteStops((prev) =>
            prev.some((s) => s.id === point.id) ? removeRouteStop(prev, point.id) : addRouteStop(prev, point),
        );
    }, []);

    const routeStopIds = useMemo(() => new Set(routeStops.map((s) => s.id)), [routeStops]);
    const routeSummary = useMemo(
        () => (routeStops.length >= 2 ? calculateRouteSummary(routeStops) : null),
        [routeStops],
    );

    const handleSelectPoint = useCallback((point: MapPoint) => {
        setSelectedPoint(point);
        // On mobile view, close the sidebar so the marker card and map are in view
        if (window.innerWidth < 768) {
            setIsSidebarOpen(false);
        }
    }, [setSelectedPoint, setIsSidebarOpen]);

    const handleOpenDownloadModal = useCallback(() => {
        setIsDownloadModalOpen(true);
    }, []);

    const handleCloseDownloadModal = useCallback(() => {
        setIsDownloadModalOpen(false);
    }, []);

    const handleOpenDeveloperDocs = useCallback(() => {
        setIsDeveloperDocsOpen(true);
    }, []);

    const handleCloseDeveloperDocs = useCallback(() => {
        setIsDeveloperDocsOpen(false);
    }, []);

    const handleBackToHome = useCallback(() => {
        setMapId(null);
    }, [setMapId]);

    const handleToggleSidebar = useCallback(() => {
        setIsSidebarOpen((current) => !current);
    }, [setIsSidebarOpen]);

    const handleCloseSidebar = useCallback(() => {
        setIsSidebarOpen(false);
    }, [setIsSidebarOpen]);

    const handleClearSelectedPoint = useCallback(() => {
        setSelectedPoint(null);
    }, [setSelectedPoint]);

    const handleDownloadPNG = useCallback(async () => {
        if (!mapContainerRef.current || !mapDefinition) {
            toast.error('Harita yüklenemedi');
            return;
        }

        const loadingToast = toast.loading('Harita görseli hazırlanıyor...');
        const fileName = `${mapDefinition.title.replace(/\s+/g, '-').toLowerCase()}-${new Date().toISOString().split('T')[0]}.png`;

        if (mapEngine === 'vector') {
            try {
                if (!vectorSnapshotRef.current) {
                    throw new Error('Vektör harita hazır değil');
                }
                const link = document.createElement('a');
                link.href = await vectorSnapshotRef.current();
                link.download = fileName;
                link.click();
                toast.dismiss(loadingToast);
                toast.success('Harita görseli indirildi');
            } catch (error) {
                console.error('Vektör harita indirme hatası:', error);
                toast.dismiss(loadingToast);
                toast.error('Harita indirme hatası oluştu');
            }
            return;
        }

        try {
            const leafletContainer = mapContainerRef.current.querySelector('.leaflet-container') as HTMLElement | null;
            if (!leafletContainer) {
                toast.dismiss(loadingToast);
                toast.error('Harita bileşeni bulunamadı');
                return;
            }

            await new Promise(resolve => setTimeout(resolve, 400));
            const {default: html2canvas} = await import('html2canvas');

            const canvas = await html2canvas(leafletContainer, {
                useCORS: true,
                allowTaint: true,
                backgroundColor: isDarkMode ? '#0f172a' : '#ffffff',
                scale: 1,
                logging: false,
                removeContainer: false,
                foreignObjectRendering: false,
                ignoreElements: (element) => element.tagName === 'svg' || element.tagName === 'iframe',
                onclone: (clonedDocument) => {
                    const styles = clonedDocument.querySelectorAll('style');
                    styles.forEach(style => {
                        if (style.textContent) {
                            style.textContent = style.textContent.replace(/oklch\([^)]*\)/g, '#ffffff');
                        }
                    });
                },
            });

            const link = document.createElement('a');
            link.href = canvas.toDataURL('image/png');
            link.download = fileName;
            link.click();

            toast.dismiss(loadingToast);
            toast.success('Harita görseli indirildi');
        } catch (error) {
            console.error('Harita indirme hatası:', error);
            toast.dismiss(loadingToast);
            toast.error('Harita indirme hatası oluştu');
        }
    }, [isDarkMode, mapDefinition, mapEngine]);

    // Return Home Page if no specific map selected
    if (!mapDefinition) {
        return (
            <>
                <SEOMetadata 
                    title={`İzmir Açık Veri Haritaları | ${TOTAL_MAP_COUNT} Canlı Şehir Haritası ve Nöbetçi Eczaneler`}
                    description={`İzmir Büyükşehir Belediyesi açık verileriyle nöbetçi eczaneler, afet toplanma alanları, canlı otopark dolulukları ve ${TOTAL_MAP_COUNT} şehir haritasını interaktif keşfedin.`}
                    keywords="izmir açık veri, izmir harita atlası, nöbetçi eczaneler izmir, otopark doluluk, afet toplanma alanları, wizmirnet, belediye verileri"
                    url="https://izmirharitalari.atacanymc.com.tr/"
                />
                <AppToaster />
                <HomePage
                    onOpenMapSwitcher={handleOpenMapSwitcher}
                    onSelectMap={(mapId) => setMapId(mapId)}
                    isDarkMode={isDarkMode}
                    onToggleTheme={onToggleTheme}
                    isHighContrast={isHighContrast}
                    onToggleHighContrast={onToggleHighContrast}
                />
                <MapSwitcher
                    open={isMapSwitcherOpen}
                    onClose={handleCloseMapSwitcher}
                    onSelectMap={setMapId}
                    activeMapId={activeMapId}
                />
            </>
        );
    }

    const mapDef = mapDefinition;
    const isLocationWarningVisible = locationStatus === 'denied' && showLocationWarning;

    return (
        <div className="flex h-[100dvh] w-full overflow-hidden relative font-sans">
            <SEOMetadata 
                title={`${mapDef.title} | İzmir Açık Veri Harita Atlası`}
                description={mapDef.description || `${mapDef.title} - İzmir Büyükşehir Belediyesi resmi açık veri harita katmanı.`}
                keywords={`izmir açık veri, ${mapDef.title.toLocaleLowerCase('tr-TR')}, ${mapDef.category.toLocaleLowerCase('tr-TR')}, izmir harita`}
                url={`https://izmirharitalari.atacanymc.com.tr/?map=${mapDef.id}`}
                category={mapDef.category}
                mapId={mapDef.id}
            />
            <AppToaster />

            {/* Desktop navigation rail (md and up) */}
            <NavRail
                isSidebarOpen={isSidebarOpen}
                onToggleSidebar={handleToggleSidebar}
                onBackToHome={handleBackToHome}
                onOpenMapSwitcher={handleOpenMapSwitcher}
                onOpenCkanDiscovery={handleOpenCkanDiscovery}
                onOpenPlatformHub={handleOpenPlatformHub}
                onOpenDistrictComparison={handleOpenDistrictComparison}
                onOpenRoutePlanner={handleOpenRoutePlanner}
                activePanelView={isSidebarOpen ? panelView : 'list'}
                onOpenDatasetInfo={handleOpenDatasetInfo}
                onDownload={handleOpenDownloadModal}
                onOpenDeveloperDocs={handleOpenDeveloperDocs}
                isDarkMode={isDarkMode}
                onToggleTheme={onToggleTheme}
                isHighContrast={isHighContrast}
                onToggleHighContrast={onToggleHighContrast}
                routeStopCount={routeStops.length}
            />

            {/* Mobile Top Floating Header */}
            <MobileFloatingHeader
                mapTitle={mapDef.title}
                category={mapDef.category}
                onBackToHome={handleBackToHome}
                onToggleSidebar={handleToggleSidebar}
                onOpenMapSwitcher={handleOpenMapSwitcher}
                isDarkMode={isDarkMode}
            />

            {/* Sidebar Component */}
            <OpenDataSidebar
                mapDefinition={mapDef}
                activeMapId={activeMapId || mapDef.id}
                points={points}
                totalCount={totalCount}
                distancesById={distancesById}
                selectedPoint={selectedPoint}
                searchTerm={searchTerm}
                filters={filters}
                filterOptions={filterOptions}
                hasFiltersActive={hasFiltersActive}
                districtDensity={districtDensity}
                pointMeasurement={pointMeasurement}
                measureTargetPoint={measureTargetPoint}
                hasUserLocation={Boolean(userLocation)}
                onMapChange={setMapId}
                onOpenMapSwitcher={handleOpenMapSwitcher}
                onOpenDatasetInfo={handleOpenDatasetInfo}
                onSearchChange={setSearchTerm}
                onUpdateFilters={updateFilters}
                onResetFilters={resetFilters}
                onCopyShareableUrl={copyShareableUrl}
                onSelectPoint={handleSelectPoint}
                onSetMeasureTarget={setMeasureTargetPoint}
                onOpenCkanDiscovery={handleOpenCkanDiscovery}
                onOpenPlatformHub={handleOpenPlatformHub}
                routeStopIds={routeStopIds}
                onToggleRouteStop={handleToggleRouteStop}
                panelView={panelView}
                onChangePanelView={handleChangePanelView}
                routeStops={routeStops}
                onUpdateRouteStops={setRouteStops}
                userLocation={userLocation}
                onBackToHome={handleBackToHome}
                onCloseSidebar={handleCloseSidebar}
                loading={loading}
                isSidebarOpen={isSidebarOpen}
                isDarkMode={isDarkMode}
                onToggleTheme={onToggleTheme}
                isHighContrast={isHighContrast}
                onToggleHighContrast={onToggleHighContrast}
                onDownload={handleOpenDownloadModal}
                onOpenDeveloperDocs={handleOpenDeveloperDocs}
                dataSource={dataSource}
                lastUpdatedAt={lastUpdatedAt}
                errorMessage={errorMessage}
                onReloadData={reloadData}
            />

            {/* Mobile Sidebar Backdrop Overlay */}
            <div
                className={clsx(
                    'md:hidden fixed inset-0 z-(--z-panel-backdrop) transition-opacity duration-200',
                    isSidebarOpen
                        ? 'opacity-100 pointer-events-auto bg-slate-950/50 backdrop-blur-xs'
                        : 'opacity-0 pointer-events-none'
                )}
                onClick={handleCloseSidebar}
            />

            {/* Main Interactive Map Canvas */}
            <main className={clsx(
                'flex-1 relative h-full overflow-hidden',
                isDarkMode ? 'bg-slate-950' : 'bg-slate-100'
            )}>
                <LoadingOverlay isVisible={loading} />
                <MapStatusOverlay
                    loading={loading}
                    errorMessage={errorMessage}
                    totalCount={totalCount}
                    visibleCount={points.length}
                    hasFiltersActive={hasFiltersActive}
                    sourceUrl={mapDef.sourceUrl}
                    onRetry={reloadData}
                    onResetFilters={resetFilters}
                />
                <div ref={mapContainerRef} className="absolute inset-0 h-full w-full">
                    <Suspense fallback={<LoadingOverlay isVisible={true} />}>
                        {mapEngine === 'vector' ? (
                            <VectorMapView
                                points={points}
                                selectedPoint={selectedPoint}
                                onMarkerClick={handleSelectPoint}
                                onUserLocationChange={setUserLocation}
                                onViewportBoundsChange={setViewportBounds}
                                showHeatmap={filters.showHeatmap}
                                nearbyRadiusKm={filters.nearbyOnly ? filters.radiusKm : null}
                                measurement={pointMeasurement}
                                routeSummary={routeSummary}
                                isDarkMode={isDarkMode}
                                markerColor={getCategoryConfig(mapDef.category).accentColor}
                                dataKey={mapDef.id}
                                initialView={engineInitialView}
                                onViewChange={handleViewChange}
                                snapshotRef={vectorSnapshotRef}
                            />
                        ) : (
                            <OpenDataMap
                                points={points}
                                selectedPoint={selectedPoint}
                                onMarkerClick={handleSelectPoint}
                                onUserLocationChange={setUserLocation}
                                onViewportBoundsChange={setViewportBounds}
                                showHeatmap={filters.showHeatmap}
                                nearbyRadiusKm={filters.nearbyOnly ? filters.radiusKm : null}
                                measurement={pointMeasurement}
                                routeSummary={routeSummary}
                                isDarkMode={isDarkMode}
                                markerColor={getCategoryConfig(mapDef.category).accentColor}
                                dataKey={mapDef.id}
                                initialView={engineInitialView}
                                onViewChange={handleViewChange}
                            />
                        )}
                    </Suspense>
                </div>

                {/* While the layers popover is open, lift the map key above other map notices. */}
                <div
                    className={clsx(
                        'pointer-events-none absolute bottom-9 right-3 flex flex-col items-end gap-2',
                        isLayersOpen ? 'z-[calc(var(--z-popover)+1)]' : 'z-(--z-map-controls)',
                    )}
                >
                    <LayersControl
                        onOpenChange={setIsLayersOpen}
                        mapEngine={mapEngine}
                        onSetMapEngine={setMapEngine}
                        showHeatmap={filters.showHeatmap}
                        onToggleHeatmap={(showHeatmap) => updateFilters({showHeatmap})}
                        nearbyOnly={filters.nearbyOnly}
                        radiusKm={filters.radiusKm}
                        hasUserLocation={Boolean(userLocation)}
                        onUpdateNearby={updateFilters}
                    />
                    <Suspense fallback={null}>
                        <MapLegend
                            layerTitle={mapDef.title}
                            color={getCategoryConfig(mapDef.category).accentColor}
                            glyphType={points[0]?.type}
                            engine={mapEngine}
                            showHeatmap={filters.showHeatmap}
                            nearbyRadiusKm={filters.nearbyOnly && userLocation ? filters.radiusKm : null}
                            hasUserLocation={Boolean(userLocation)}
                            hasRoute={routeStops.length >= 2}
                            hasMeasurement={Boolean(pointMeasurement)}
                        />
                    </Suspense>
                </div>

                {/* Selected Point Details (Floating card on desktop, bottom sheet on mobile) */}
                <SelectedPointCard
                    point={selectedPoint}
                    userLocation={userLocation}
                    onClose={handleClearSelectedPoint}
                    category={mapDef.category}
                    categoryColor={getCategoryConfig(mapDef.category).accentColor}
                    sourceLabel={mapDef.sourceLabel}
                    sourceUrl={mapDef.sourceUrl}
                    lastUpdatedAt={lastUpdatedAt}
                    dataSource={dataSource}
                />

                <LocationPermissionWarning
                    isVisible={isLocationWarningVisible}
                    onClose={() => setShowLocationWarning(false)}
                    onRetry={handleRetryLocationPermission}
                    isDarkMode={isDarkMode}
                />
            </main>

            {/* Modals */}
            <DatasetInfoDialog
                open={isDatasetInfoOpen}
                onClose={handleCloseDatasetInfo}
                mapDefinition={mapDef}
                totalCount={totalCount}
                visibleCount={points.length}
                dataSource={dataSource}
                lastUpdatedAt={lastUpdatedAt}
                onOpenDownload={handleOpenDownloadModal}
                onOpenPlatformHealth={handleOpenPlatformHealth}
            />
            <MapSwitcher
                open={isMapSwitcherOpen}
                onClose={handleCloseMapSwitcher}
                onSelectMap={setMapId}
                activeMapId={activeMapId}
            />

            {isDownloadModalOpen && (
                <Suspense fallback={null}>
                    <DownloadModal
                        isOpen={isDownloadModalOpen}
                        onClose={handleCloseDownloadModal}
                        mapTitle={mapDef.title}
                        mapPoints={points}
                        isDarkMode={isDarkMode}
                        onDownloadPNG={handleDownloadPNG}
                    />
                </Suspense>
            )}

            <DeveloperDocsModal
                isOpen={isDeveloperDocsOpen}
                onClose={handleCloseDeveloperDocs}
                isDarkMode={isDarkMode}
            />

            {isCkanDiscoveryOpen && (
                <Suspense fallback={null}>
                    <CkanDiscoveryModal
                        isOpen={isCkanDiscoveryOpen}
                        onClose={handleCloseCkanDiscovery}
                        isDarkMode={isDarkMode}
                    />
                </Suspense>
            )}

            {isPlatformHubOpen && (
                <Suspense fallback={null}>
                    <PlatformHubModal
                        isOpen={isPlatformHubOpen}
                        initialTab={platformHubTab}
                        onClose={handleClosePlatformHub}
                        mapDefinition={mapDef}
                        points={points}
                        userLocation={userLocation}
                        isDarkMode={isDarkMode}
                    />
                </Suspense>
            )}
        </div>
    );
};
