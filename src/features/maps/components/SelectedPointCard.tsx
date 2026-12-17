import {useEffect, useMemo, useRef, useState} from 'react';
import {Bus, Check, Copy, ExternalLink, Footprints, MapPin, Navigation, Phone, X} from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import type {MapPoint} from '../types/mapData.ts';
import type {MapDataSourceState} from '../hooks/useOpenDataMapPage.ts';
import {calculateDistanceKm, createTransitUrl, createWalkingUrl, estimateTravelTimes} from '../utils/mapLinks.ts';
import {formatCoordinates, formatSyncTime, parseDetailLines} from '../utils/featureDetails.ts';
import {DESKTOP_MEDIA_QUERY, useMediaQuery} from '../hooks/useMediaQuery.ts';
import {sanitizeUrl} from '../../../utils/security.ts';
import {Badge, IconButton, Sheet} from '../../../components/ui/index.ts';
import {buttonClassName} from '../../../components/ui/buttonStyles.ts';

interface SelectedPointCardProps {
    point: MapPoint | null;
    userLocation?: [number, number] | null;
    onClose: () => void;
    /** Map category (e.g. "Sağlık") and its accent colour. */
    category?: string;
    categoryColor?: string;
    sourceLabel?: string;
    sourceUrl?: string;
    lastUpdatedAt?: number | null;
    dataSource?: MapDataSourceState;
    /** Kept for API compatibility; styling now follows theme tokens. */
    isDarkMode?: boolean;
}

const isGoogleMapsUrl = (href?: string): boolean => {
    if (!href) {
        return false;
    }
    try {
        const parsed = new URL(href);
        return (
            parsed.hostname === 'maps.google.com' ||
            (parsed.hostname === 'www.google.com' && parsed.pathname.startsWith('/maps'))
        );
    } catch {
        return false;
    }
};

const SOURCE_STATE_LABEL: Partial<Record<NonNullable<MapDataSourceState>, string>> = {
    live: 'canlı',
    cache: 'önbellek',
    'stale-cache': 'çevrimdışı önbellek',
};

const isEditableTarget = (target: EventTarget | null) =>
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

const CopyCoordinatesButton = ({latitude, longitude}: { latitude: number; longitude: number }) => {
    const [copied, setCopied] = useState(false);
    const resetTimerRef = useRef<number | null>(null);
    const text = formatCoordinates(latitude, longitude);

    useEffect(() => () => {
        if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    }, []);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            toast.success('Koordinatlar kopyalandı', {id: 'copy-coordinates'});
            if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
            resetTimerRef.current = window.setTimeout(() => setCopied(false), 1600);
        } catch {
            toast.error('Koordinatlar kopyalanamadı', {id: 'copy-coordinates'});
        }
    };

    return (
        <button
            type="button"
            onClick={() => void handleCopy()}
            className="group inline-flex items-center gap-1.5 rounded-control px-1.5 py-1 -mx-1.5 font-mono text-xs text-fg-muted hover:bg-surface-2 hover:text-fg"
            aria-label={`Koordinatları kopyala: ${text}`}
            title="Koordinatları kopyala"
        >
            <span>{text}</span>
            {copied
                ? <Check size={13} aria-hidden="true" className="text-ok"/>
                : <Copy size={13} aria-hidden="true" className="opacity-60 group-hover:opacity-100"/>}
        </button>
    );
};

const FeatureDetailsBody = ({
    point,
    userLocation,
    category,
    categoryColor,
    sourceLabel,
    sourceUrl,
    lastUpdatedAt,
    dataSource,
    titleId,
    onClose,
}: Omit<SelectedPointCardProps, 'point' | 'isDarkMode'> & { point: MapPoint; titleId: string }) => {
    const attributes = useMemo(() => parseDetailLines(point.detailLines), [point.detailLines]);
    const syncTime = formatSyncTime(lastUpdatedAt);
    const sourceState = dataSource ? SOURCE_STATE_LABEL[dataSource] : undefined;
    const travel = useMemo(() => {
        if (!userLocation) return null;
        const distanceKm = calculateDistanceKm(userLocation[0], userLocation[1], point.latitude, point.longitude);
        return estimateTravelTimes(distanceKm);
    }, [userLocation, point.latitude, point.longitude]);

    return (
        <div className="flex flex-col gap-4 pb-1">
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                        {category && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-fg-muted">
                                <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{backgroundColor: categoryColor}}/>
                                {category}
                            </span>
                        )}
                        {point.badge && <Badge tone="accent">{point.badge}</Badge>}
                    </div>
                    <h2 id={titleId} className="break-words text-base font-semibold leading-snug text-fg sm:text-lg">
                        {point.title}
                    </h2>
                </div>
                <IconButton label="Detayları kapat" icon={<X size={18}/>} variant="ghost" size="sm" onClick={onClose}/>
            </div>

            {(point.subtitle || point.description) && (
                <div className="space-y-1.5 text-sm leading-relaxed">
                    {point.subtitle && (
                        <p className="flex items-start gap-2 text-fg">
                            <MapPin size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-fg-subtle"/>
                            <span>{point.subtitle}</span>
                        </p>
                    )}
                    {point.description && <p className="text-fg-muted">{point.description}</p>}
                </div>
            )}

            {/* Primary actions */}
            {point.actions && point.actions.length > 0 && (
                <div className="flex gap-2">
                    {point.actions.map((action) => {
                        const isPhone = action.href?.startsWith('tel:');
                        const isNav = isGoogleMapsUrl(action.href) || /yol|harita/i.test(action.label);
                        return (
                            <a
                                key={action.id}
                                href={sanitizeUrl(action.href)}
                                target={action.external ? '_blank' : undefined}
                                rel={action.external ? 'noreferrer noopener' : undefined}
                                className={buttonClassName(isNav ? 'primary' : 'secondary', 'md', 'flex-1')}
                            >
                                {isNav && <Navigation size={15} aria-hidden="true"/>}
                                {isPhone && <Phone size={15} aria-hidden="true"/>}
                                {action.label}
                            </a>
                        );
                    })}
                </div>
            )}

            <div className="grid grid-cols-2 gap-2">
                <a
                    href={sanitizeUrl(createTransitUrl(point.latitude, point.longitude, userLocation ?? null))}
                    target="_blank"
                    rel="noreferrer noopener"
                    className={buttonClassName('secondary', 'sm')}
                >
                    <Bus size={14} aria-hidden="true"/>
                    Toplu taşıma
                </a>
                <a
                    href={sanitizeUrl(createWalkingUrl(point.latitude, point.longitude, userLocation ?? null))}
                    target="_blank"
                    rel="noreferrer noopener"
                    className={buttonClassName('secondary', 'sm')}
                >
                    <Footprints size={14} aria-hidden="true"/>
                    Yürüyerek
                </a>
            </div>

            {travel && (
                <p className="text-xs text-fg-muted">
                    <span className="font-semibold text-fg">{travel.distanceLabel}</span>
                    {' · '}Araç ~{travel.drivingMinutes} dk · Toplu taşıma ~{travel.transitMinutes} dk · Yürüyüş ~{travel.walkingMinutes} dk
                    <span className="block text-fg-subtle">Kuş uçuşu mesafeye göre tahmini süreler.</span>
                </p>
            )}

            {/* Attributes */}
            {attributes.length > 0 && (
                <dl className="divide-y divide-line rounded-card border border-line text-sm">
                    {attributes.map((attribute, index) => (
                        <div key={`${attribute.label ?? 'line'}-${index}`} className="flex items-baseline justify-between gap-4 px-3 py-2">
                            {attribute.label
                                ? <>
                                    <dt className="shrink-0 text-fg-muted">{attribute.label}</dt>
                                    <dd className="text-right font-medium text-fg break-words">{attribute.value}</dd>
                                </>
                                : <dd className="text-fg">{attribute.value}</dd>}
                        </div>
                    ))}
                </dl>
            )}

            {/* Location & provenance */}
            <div className="space-y-1.5 border-t border-line pt-3 text-xs text-fg-muted">
                <div className="flex items-center justify-between gap-2">
                    <span>Koordinat</span>
                    <CopyCoordinatesButton latitude={point.latitude} longitude={point.longitude}/>
                </div>
                {sourceLabel && (
                    <div className="flex items-center justify-between gap-2">
                        <span className="shrink-0">Kaynak</span>
                        {sourceUrl ? (
                            <a
                                href={sanitizeUrl(sourceUrl)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-w-0 items-center gap-1 text-accent-fg hover:underline"
                            >
                                <span className="truncate">{sourceLabel}</span>
                                <ExternalLink size={12} aria-hidden="true" className="shrink-0"/>
                            </a>
                        ) : <span className="truncate">{sourceLabel}</span>}
                    </div>
                )}
                {syncTime && (
                    <div className="flex items-center justify-between gap-2">
                        <span>Son eşitleme</span>
                        <span className="tabular-nums">{syncTime}{sourceState ? ` · ${sourceState}` : ''}</span>
                    </div>
                )}
                <p className="text-fg-subtle">Lisans: CC BY 4.0 · İzmir Büyükşehir Belediyesi</p>
            </div>
        </div>
    );
};

export const SelectedPointCard = ({point, onClose, ...rest}: SelectedPointCardProps) => {
    const isDesktop = useMediaQuery(DESKTOP_MEDIA_QUERY);
    const titleId = 'selected-feature-title';

    useEffect(() => {
        if (!point) {
            return;
        }
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape' || event.defaultPrevented) return;
            // Leave Escape to open dialogs and to text fields (e.g. clearing the search box).
            if (document.querySelector('[aria-modal="true"]') || isEditableTarget(event.target)) return;
            onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [point, onClose]);

    if (!point) {
        return null;
    }

    const bodyProps = {...rest};
    delete bodyProps.isDarkMode;
    const body = <FeatureDetailsBody point={point} onClose={onClose} titleId={titleId} {...bodyProps}/>;

    if (!isDesktop) {
        return (
            <Sheet key={point.id} label="Seçili konum detayları" initialSnap="half">
                {body}
            </Sheet>
        );
    }

    return (
        <aside
            aria-labelledby={titleId}
            className={clsx(
                'absolute bottom-4 left-4 z-(--z-panel-backdrop) w-96 max-h-[calc(100%-6rem)] overflow-y-auto overscroll-contain',
                'rounded-panel border border-line bg-surface p-4 text-fg shadow-e3 custom-scrollbar',
            )}
        >
            {body}
        </aside>
    );
};
