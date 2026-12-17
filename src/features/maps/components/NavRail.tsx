import type {ReactNode} from 'react';
import clsx from 'clsx';
import {
    BarChart3,
    Route,
    Code,
    Compass,
    Contrast,
    Database,
    Download,
    House,
    Info,
    Moon,
    PanelLeftClose,
    PanelLeftOpen,
    Search,
    Sun,
} from 'lucide-react';
import {resolveAssetUrl} from '../../../utils/assetUtils.ts';
import {mapSwitcherShortcutLabel} from '../hooks/useMapSwitcherShortcut.ts';

export interface NavRailProps {
    isSidebarOpen: boolean;
    onToggleSidebar: () => void;
    onBackToHome: () => void;
    onOpenMapSwitcher: () => void;
    onOpenCkanDiscovery: () => void;
    onOpenPlatformHub: () => void;
    /** Opens district comparison / route planning in the side panel. */
    onOpenDistrictComparison?: () => void;
    onOpenRoutePlanner?: () => void;
    /** Which panel tool is showing, so its rail item reads as pressed. */
    activePanelView?: 'list' | 'districts' | 'route';
    onOpenDatasetInfo?: () => void;
    onDownload: () => void;
    onOpenDeveloperDocs: () => void;
    isDarkMode: boolean;
    onToggleTheme: () => void;
    isHighContrast?: boolean;
    onToggleHighContrast?: () => void;
    /** Number of stops in the multi-stop route, shown as a badge on the route item. */
    routeStopCount?: number;
}

const RailButton = ({
    label,
    icon,
    onClick,
    pressed,
    expanded,
    badge,
    hint,
}: {
    label: string;
    icon: ReactNode;
    onClick: () => void;
    pressed?: boolean;
    expanded?: boolean;
    badge?: number;
    hint?: string;
}) => (
    <button
        type="button"
        onClick={onClick}
        aria-label={label}
        aria-pressed={pressed}
        aria-expanded={expanded}
        aria-keyshortcuts={hint ? 'Control+K Meta+K' : undefined}
        title={hint ? `${label} (${hint})` : label}
        className={clsx(
            'relative inline-flex h-10 w-10 items-center justify-center rounded-control',
            'transition-colors duration-(--dur-fast) ease-standard',
            pressed
                ? 'bg-accent-soft text-accent-fg'
                : 'text-fg-muted hover:bg-surface-2 hover:text-fg',
        )}
    >
        <span aria-hidden="true" className="inline-flex">{icon}</span>
        {badge ? (
            <span
                aria-hidden="true"
                className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-accent px-1 text-center text-[10px] font-semibold leading-4 text-on-accent tabular-nums"
            >
                {badge}
            </span>
        ) : null}
    </button>
);

/**
 * Desktop navigation rail (md and up). Holds app-level destinations and
 * global settings so the side panel can focus on the active map. On mobile
 * these actions stay in the panel header.
 */
export const NavRail = ({
    isSidebarOpen,
    onToggleSidebar,
    onBackToHome,
    onOpenMapSwitcher,
    onOpenCkanDiscovery,
    onOpenPlatformHub,
    onOpenDistrictComparison,
    onOpenRoutePlanner,
    activePanelView = 'list',
    onOpenDatasetInfo,
    onDownload,
    onOpenDeveloperDocs,
    isDarkMode,
    onToggleTheme,
    isHighContrast = false,
    onToggleHighContrast,
    routeStopCount = 0,
}: NavRailProps) => (
    <nav
        aria-label="Uygulama gezinmesi"
        className="relative z-(--z-panel) hidden h-full w-14 shrink-0 flex-col items-center gap-1 border-r border-line bg-surface py-3 md:flex"
    >
        <img
            src={resolveAssetUrl('logo.svg')}
            alt=""
            aria-hidden="true"
            className="mb-2 h-9 w-9 rounded-control object-contain"
        />

        <RailButton label="Tüm haritalar" icon={<House size={20}/>} onClick={onBackToHome}/>
        <RailButton
            label="Harita değiştir"
            icon={<Search size={20}/>}
            onClick={onOpenMapSwitcher}
            hint={mapSwitcherShortcutLabel()}
        />
        <RailButton
            label={isSidebarOpen ? 'Yan paneli daralt' : 'Yan paneli genişlet'}
            icon={isSidebarOpen ? <PanelLeftClose size={20}/> : <PanelLeftOpen size={20}/>}
            onClick={onToggleSidebar}
            expanded={isSidebarOpen}
        />

        <div aria-hidden="true" className="my-2 h-px w-8 bg-line"/>

        {onOpenDatasetInfo && (
            <RailButton label="Veri seti bilgisi" icon={<Info size={20}/>} onClick={onOpenDatasetInfo}/>
        )}
        <RailButton label="Açık veri kataloğu (CKAN)" icon={<Database size={20}/>} onClick={onOpenCkanDiscovery}/>
        {onOpenDistrictComparison && (
            <RailButton
                label="İlçe karşılaştırma"
                icon={<BarChart3 size={20}/>}
                onClick={onOpenDistrictComparison}
                pressed={activePanelView === 'districts'}
            />
        )}
        {onOpenRoutePlanner && (
            <RailButton
                label="Rota planlayıcı"
                icon={<Route size={20}/>}
                onClick={onOpenRoutePlanner}
                pressed={activePanelView === 'route'}
                badge={routeStopCount}
            />
        )}
        <RailButton
            label="Platform merkezi: veri sağlığı, çevrimdışı ve canlı ulaşım"
            icon={<Compass size={20}/>}
            onClick={onOpenPlatformHub}
        />
        <RailButton label="Harita verilerini indir" icon={<Download size={20}/>} onClick={onDownload}/>
        <RailButton label="Geliştirici API dokümanları" icon={<Code size={20}/>} onClick={onOpenDeveloperDocs}/>

        <div className="mt-auto flex flex-col items-center gap-1">
            {onToggleHighContrast && (
                <RailButton
                    label={isHighContrast ? 'Yüksek kontrast temasını kapat' : 'Yüksek kontrast temasını aç (WCAG AAA)'}
                    icon={<Contrast size={20}/>}
                    onClick={onToggleHighContrast}
                    pressed={isHighContrast}
                />
            )}
            <RailButton
                label={isDarkMode ? 'Açık temaya geç' : 'Koyu temaya geç'}
                icon={isDarkMode ? <Sun size={20}/> : <Moon size={20}/>}
                onClick={onToggleTheme}
            />
        </div>
    </nav>
);
