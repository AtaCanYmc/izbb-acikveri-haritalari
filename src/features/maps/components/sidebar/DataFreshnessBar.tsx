import {memo} from 'react';
import {RefreshCw, ExternalLink, Info} from 'lucide-react';
import {Badge} from '../../../../components/ui/index.ts';
import type {MapDataSourceState} from '../../hooks/useOpenDataMapPage.ts';
import type {MapDefinition} from '../../types/mapData.ts';
import {sanitizeUrl} from '../../../../utils/security.ts';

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

/** Live/cache state, last sync, source and licence for the active dataset. */
export const DataFreshnessBar = memo(({
    mapDefinition,
    dataSource,
    lastUpdatedAt,
    loading,
    onReloadData,
    onOpenDatasetInfo,
}: {
    mapDefinition: MapDefinition;
    dataSource?: MapDataSourceState;
    lastUpdatedAt?: number | null;
    loading: boolean;
    onReloadData?: () => void;
    onOpenDatasetInfo?: () => void;
}) => {
    const formattedTime = formatUpdatedTime(lastUpdatedAt ?? null);
    const safeSourceUrl = sanitizeUrl(mapDefinition.sourceUrl);

    const statusBadge = (() => {
        if (dataSource === 'live') return {label: 'Canlı Veri', tone: 'ok' as const};
        if (dataSource === 'cache') return {label: 'Önbellek', tone: 'accent' as const};
        if (dataSource === 'stale-cache') return {label: 'Çevrimdışı (Eski)', tone: 'warn' as const};
        if (dataSource === 'error') return {label: 'Bağlantı Hatası', tone: 'danger' as const};
        return null;
    })();

    const smallButtonClass = 'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-control border border-line bg-surface text-fg-muted font-medium transition-colors hover:text-fg shrink-0 disabled:opacity-50';

    return (
        <div className="px-4 py-2 border-b border-line bg-surface-2/60 text-[11px] text-fg-muted flex flex-col gap-1.5 shrink-0">
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                    {statusBadge && (
                        <Badge tone={statusBadge.tone} className="shrink-0 font-semibold">{statusBadge.label}</Badge>
                    )}
                    {formattedTime && (
                        <span className="truncate font-mono" title={`Son güncelleme: ${formattedTime}`}>
                            {formattedTime}
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                    {onOpenDatasetInfo && (
                        <button
                            type="button"
                            onClick={onOpenDatasetInfo}
                            aria-label="Veri seti bilgisi"
                            title="Kaynak, kayıt sayısı, güncellik ve dışa aktarım"
                            className={smallButtonClass}
                        >
                            <Info size={11} aria-hidden="true" />
                            <span>Bilgi</span>
                        </button>
                    )}
                    {onReloadData && (
                        <button
                            type="button"
                            onClick={onReloadData}
                            disabled={loading}
                            aria-label="Verileri yenile"
                            title="Verileri yenile"
                            className={smallButtonClass}
                        >
                            <RefreshCw size={11} aria-hidden="true" className={loading ? 'animate-spin' : ''} />
                            <span>Yenile</span>
                        </button>
                    )}
                </div>
            </div>
            <div className="flex items-center justify-between gap-2">
                <a
                    href={safeSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 truncate text-accent-fg hover:underline"
                    title={mapDefinition.sourceLabel}
                >
                    <span className="truncate">{mapDefinition.sourceLabel}</span>
                    <ExternalLink size={10} aria-hidden="true" className="shrink-0" />
                </a>
                <Badge
                    tone="neutral"
                    className="shrink-0 font-mono font-semibold"
                    title="İzmir Büyükşehir Belediyesi Açık Veri Lisansı: CC BY 4.0"
                >
                    CC BY 4.0
                </Badge>
            </div>
        </div>
    );
});
