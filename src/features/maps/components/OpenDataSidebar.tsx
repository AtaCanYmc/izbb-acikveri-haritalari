import {lazy, memo, Suspense} from 'react';
import {Skeleton} from '../../../components/ui/index.ts';
import clsx from 'clsx';
import Footer from '../../../components/footer/footer.tsx';
import {PanelToolView} from './analysis/PanelToolView.tsx';
import type {OpenDataSidebarProps, PanelView} from './sidebar/types.ts';
import {SidebarHeader} from './sidebar/SidebarHeader.tsx';
import {DataFreshnessBar} from './sidebar/DataFreshnessBar.tsx';
import {FilterToolbar} from './sidebar/FilterToolbar.tsx';
import {PointsList} from './sidebar/PointsList.tsx';

// Loaded on first use, as the analysis dialog they came from was.
const DistrictComparisonView = lazy(() =>
    import('./analysis/DistrictComparisonView.tsx').then((m) => ({default: m.DistrictComparisonView})),
);
const RoutePlannerView = lazy(() =>
    import('./analysis/RoutePlannerView.tsx').then((m) => ({default: m.RoutePlannerView})),
);
const ToolFallback = () => (
    <div className="space-y-2" aria-hidden="true">
        <Skeleton className="h-8 w-2/3"/>
        <Skeleton className="h-24 w-full"/>
    </div>
);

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
        onOpenMapSwitcher,
        onOpenDatasetInfo,
        routeStopIds,
        onToggleRouteStop,
        panelView = 'list',
        onChangePanelView,
        routeStops = [],
        onUpdateRouteStops,
        userLocation = null,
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
                'fixed md:relative z-(--z-panel) h-full border-r border-line bg-surface text-fg transition-[width,transform] duration-(--dur-base) ease-standard flex flex-col overflow-hidden',
                isSidebarOpen
                    ? 'w-[320px] sm:w-[360px] md:w-[380px] translate-x-0'
                    : 'w-0 -translate-x-full md:translate-x-0 md:w-0'
            )}
        >
            <div className="w-[320px] sm:w-[360px] md:w-[380px] h-full flex flex-col">
                <SidebarHeader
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
                    onOpenMapSwitcher={onOpenMapSwitcher}
                />
                <DataFreshnessBar
                    mapDefinition={mapDefinition}
                    dataSource={dataSource}
                    lastUpdatedAt={lastUpdatedAt}
                    loading={loading}
                    onReloadData={onReloadData}
                    onOpenDatasetInfo={onOpenDatasetInfo}
                />
                {panelView === 'districts' && onChangePanelView ? (
                    <PanelToolView
                        title="İlçe karşılaştırma"
                        description={`${mapDefinition.title} • ${points.length} kayıt`}
                        onBack={() => onChangePanelView('list')}
                    >
                        <Suspense fallback={<ToolFallback/>}>
                            <DistrictComparisonView points={points}/>
                        </Suspense>
                    </PanelToolView>
                ) : panelView === 'route' && onChangePanelView && onUpdateRouteStops ? (
                    <PanelToolView
                        title="Rota planlayıcı"
                        description={routeStops.length > 0 ? `${routeStops.length} durak` : undefined}
                        onBack={() => onChangePanelView('list')}
                    >
                        <Suspense fallback={<ToolFallback/>}>
                            <RoutePlannerView
                                routeStops={routeStops}
                                onUpdateRouteStops={onUpdateRouteStops}
                                userLocation={userLocation}
                                onSelectStop={onSelectPoint}
                            />
                        </Suspense>
                    </PanelToolView>
                ) : (
                    <>
                    {filters && filterOptions && onUpdateFilters && (
                        <FilterToolbar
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
                            routeStopCount={routeStopIds?.size ?? 0}
                            onClearMeasurement={() => onSetMeasureTarget?.(null)}
                            onOpenRoutePlanner={onChangePanelView && onUpdateRouteStops ? () => onChangePanelView('route') : undefined}
                            onOpenDistrictComparison={onChangePanelView ? () => onChangePanelView('districts') : undefined}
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
                    </>
                )}
                <Footer isDarkMode={isDarkMode} />
            </div>
        </aside>
    );
});

export type {OpenDataSidebarProps, PanelView};
