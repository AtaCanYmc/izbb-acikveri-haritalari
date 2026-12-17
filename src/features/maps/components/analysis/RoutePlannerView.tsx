import {useMemo} from 'react';
import {ArrowDown, ArrowUp, ExternalLink, Navigation, Route, Sparkles, Trash2, X} from 'lucide-react';
import type {MapPoint} from '../../types/mapData.ts';
import {calculateRouteSummary, moveRouteStop, optimizeRouteOrder, removeRouteStop} from '../../domain/routePlanner.ts';
import {sanitizeUrl} from '../../../../utils/security.ts';
import {Button, buttonClassName, EmptyState, IconButton} from '../../../../components/ui/index.ts';

/** Same violet as the route line on the map (buildRouteLayerSpec). */
const ROUTE_COLOR = '#6d28d9';

interface RoutePlannerViewProps {
    routeStops: MapPoint[];
    onUpdateRouteStops: (stops: MapPoint[]) => void;
    userLocation: [number, number] | null;
    onSelectStop?: (point: MapPoint) => void;
}

/** Multi-stop route: ordering, optimisation and hand-off to Google Maps. */
export const RoutePlannerView = ({routeStops, onUpdateRouteStops, userLocation, onSelectStop}: RoutePlannerViewProps) => {
    const summary = useMemo(() => calculateRouteSummary(routeStops), [routeStops]);

    if (routeStops.length === 0) {
        return (
            <EmptyState
                icon={<Route size={18}/>}
                title="Henüz durak yok"
                description={<>Listedeki kartlarda <strong>+ Rota</strong> düğmesiyle durak ekleyin. İki durakla rota haritada çizilir.</>}
            />
        );
    }

    return (
        <div className="space-y-3 text-xs">
            <dl className="grid grid-cols-3 gap-2">
                {[
                    ['Toplam mesafe', summary.formattedTotalDistance],
                    ['Araçla', `${summary.estimatedDriveMinutes} dk`],
                    ['Yürüyerek', `${summary.estimatedWalkMinutes} dk`],
                ].map(([label, value]) => (
                    <div key={label} className="rounded-card border border-line p-2.5">
                        <dt className="text-[10px] text-fg-subtle">{label}</dt>
                        <dd className="mt-0.5 font-mono text-sm font-bold">{value}</dd>
                    </div>
                ))}
            </dl>
            <p className="text-[10px] text-fg-subtle">Süreler kuş uçuşu mesafeden tahmin edilir.</p>

            <ol aria-label="Rota durakları" className="space-y-1.5">
                {routeStops.map((stop, index) => (
                    <li key={stop.id} className="flex items-center gap-2 rounded-card border border-line p-1.5 pl-2">
                        <span
                            aria-hidden="true"
                            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                            style={{backgroundColor: ROUTE_COLOR}}
                        >
                            {index + 1}
                        </span>
                        {onSelectStop ? (
                            <button
                                type="button"
                                onClick={() => onSelectStop(stop)}
                                className="min-w-0 flex-1 truncate text-left font-semibold hover:underline"
                                title="Haritada göster"
                            >
                                {stop.title}
                            </button>
                        ) : (
                            <span className="min-w-0 flex-1 truncate font-semibold">{stop.title}</span>
                        )}
                        <IconButton
                            size="sm"
                            variant="ghost"
                            label={`${stop.title} durağını yukarı taşı`}
                            icon={<ArrowUp size={14}/>}
                            disabled={index === 0}
                            onClick={() => onUpdateRouteStops(moveRouteStop(routeStops, index, index - 1))}
                        />
                        <IconButton
                            size="sm"
                            variant="ghost"
                            label={`${stop.title} durağını aşağı taşı`}
                            icon={<ArrowDown size={14}/>}
                            disabled={index === routeStops.length - 1}
                            onClick={() => onUpdateRouteStops(moveRouteStop(routeStops, index, index + 1))}
                        />
                        <IconButton
                            size="sm"
                            variant="ghost"
                            label={`${stop.title} durağını kaldır`}
                            icon={<X size={14}/>}
                            onClick={() => onUpdateRouteStops(removeRouteStop(routeStops, stop.id))}
                        />
                    </li>
                ))}
            </ol>

            <div className="flex flex-wrap gap-2">
                {routeStops.length >= 3 && (
                    <Button
                        size="sm"
                        onClick={() =>
                            onUpdateRouteStops(
                                optimizeRouteOrder(
                                    routeStops,
                                    userLocation ? {latitude: userLocation[0], longitude: userLocation[1]} : null,
                                ),
                            )
                        }
                        title={userLocation ? 'Konumunuzdan başlayarak en kısa sırayı bul' : 'İlk duraktan başlayarak en kısa sırayı bul'}
                    >
                        <Sparkles size={13} aria-hidden="true"/>
                        Sırayı optimize et
                    </Button>
                )}
                <Button size="sm" variant="danger" onClick={() => onUpdateRouteStops([])}>
                    <Trash2 size={13} aria-hidden="true"/>
                    Rotayı temizle
                </Button>
            </div>

            {summary.googleMapsUrl && (
                <a
                    href={sanitizeUrl(summary.googleMapsUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClassName('primary', 'md', 'w-full')}
                >
                    <Navigation size={14} aria-hidden="true"/>
                    Google Maps'te rotayı aç
                    <ExternalLink size={12} aria-hidden="true"/>
                </a>
            )}
        </div>
    );
};
