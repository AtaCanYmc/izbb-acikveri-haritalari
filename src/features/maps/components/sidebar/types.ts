import type {MapDataSourceState} from '../../hooks/useOpenDataMapPage.ts';
import type {MapDefinition, MapPoint} from '../../types/mapData.ts';
import type {FilterOptions, MapFilterState} from '../../utils/filterUtils.ts';
import type {DistrictDensityStat, PointDistanceMeasurement} from '../../utils/geospatial.ts';

/** What the panel shows under its header: the list, or one analysis tool. */
export type PanelView = 'list' | 'districts' | 'route';

export interface OpenDataSidebarProps {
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
    /** Opens the Ctrl/Cmd+K map switcher. When omitted a native select is shown. */
    onOpenMapSwitcher?: () => void;
    /** Opens the dataset information dialog. */
    onOpenDatasetInfo?: () => void;
    routeStopIds?: Set<string>;
    onToggleRouteStop?: (point: MapPoint) => void;
    /** Analysis tool shown in place of the list. Defaults to the list. */
    panelView?: PanelView;
    onChangePanelView?: (view: PanelView) => void;
    routeStops?: MapPoint[];
    onUpdateRouteStops?: (stops: MapPoint[]) => void;
    userLocation?: [number, number] | null;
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
