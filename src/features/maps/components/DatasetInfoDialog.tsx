import type {ReactNode} from 'react';
import {Database, Download, ExternalLink, HardDriveDownload, ShieldCheck} from 'lucide-react';
import {Badge, Button, Dialog, type BadgeTone} from '../../../components/ui/index.ts';
import type {MapDefinition} from '../types/mapData.ts';
import type {MapDataSourceState} from '../hooks/useOpenDataMapPage.ts';
import {readDatasetHealthRecord, formatStalenessAge, type DatasetHealthStatus} from '../services/dataHealth.ts';
import {listCachedMapSummaries} from '../utils/offlineCache.ts';
import {formatSyncTime} from '../utils/featureDetails.ts';
import {getCategoryConfig} from '../utils/categoryMeta.ts';
import {sanitizeUrl} from '../../../utils/security.ts';

export interface DatasetInfoDialogProps {
    open: boolean;
    onClose: () => void;
    mapDefinition: MapDefinition;
    /** Records loaded for this map, before filters. */
    totalCount: number;
    /** Records left after the active search and filters. */
    visibleCount: number;
    dataSource: MapDataSourceState;
    lastUpdatedAt: number | null;
    onOpenDownload: () => void;
    onOpenPlatformHealth?: () => void;
}

/** Formats offered by the download dialog; keep in sync with DownloadModal. */
const EXPORT_FORMATS = ['GeoJSON', 'CSV', 'JSON', 'HTML', 'PNG'] as const;

const SOURCE_LABEL: Record<NonNullable<MapDataSourceState>, {label: string; tone: BadgeTone}> = {
    live: {label: 'Canlı veri', tone: 'ok'},
    cache: {label: 'Önbellek', tone: 'accent'},
    'stale-cache': {label: 'Çevrimdışı (eski)', tone: 'warn'},
    error: {label: 'Bağlantı hatası', tone: 'danger'},
};

const STATUS_LABEL: Record<DatasetHealthStatus, {label: string; tone: BadgeTone}> = {
    healthy: {label: 'Sağlıklı', tone: 'ok'},
    degraded: {label: 'Eksik kayıtlar var', tone: 'warn'},
    stale: {label: 'Güncel değil', tone: 'warn'},
    error: {label: 'Hata', tone: 'danger'},
};

const numberFormat = new Intl.NumberFormat('tr-TR');

const Row = ({label, children}: {label: string; children: ReactNode}) => (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
        <dt className="text-fg-muted">{label}</dt>
        <dd className="text-right font-medium tabular-nums">{children}</dd>
    </div>
);

const Section = ({title, icon, children}: {title: string; icon: ReactNode; children: ReactNode}) => (
    <section className="rounded-card border border-line p-3.5">
        <h3 className="mb-1 flex items-center gap-2 text-sm font-semibold">
            <span aria-hidden="true" className="text-accent-fg">{icon}</span>
            {title}
        </h3>
        {children}
    </section>
);

/**
 * Explains the active dataset: where it comes from, how fresh it is, how many
 * records survived validation, whether an offline copy exists and how to export it.
 * Every value shown is read from data the app already keeps; nothing is estimated.
 */
export const DatasetInfoDialog = ({open, onClose, ...props}: DatasetInfoDialogProps) => {
    if (!open) {
        return null;
    }
    return <DatasetInfoContent onClose={onClose} {...props}/>;
};

const DatasetInfoContent = ({
    onClose,
    mapDefinition,
    totalCount,
    visibleCount,
    dataSource,
    lastUpdatedAt,
    onOpenDownload,
    onOpenPlatformHealth,
}: Omit<DatasetInfoDialogProps, 'open'>) => {
    const health = readDatasetHealthRecord(mapDefinition.id);
    const offlineCopy = listCachedMapSummaries().find((summary) => summary.mapId === mapDefinition.id) ?? null;
    const source = dataSource ? SOURCE_LABEL[dataSource] : null;
    const category = getCategoryConfig(mapDefinition.category);
    const syncTime = formatSyncTime(lastUpdatedAt);

    return (
        <Dialog
            open
            onClose={onClose}
            size="md"
            title="Veri seti bilgisi"
            description={mapDefinition.title}
            closeLabel="Veri seti bilgisini kapat"
            footer={(
                <div className="flex flex-wrap items-center justify-end gap-2">
                    {onOpenPlatformHealth && (
                        <Button variant="ghost" onClick={onOpenPlatformHealth}>Tüm veri setlerinin sağlığı</Button>
                    )}
                    <Button
                        variant="primary"
                        onClick={() => {
                            onClose();
                            onOpenDownload();
                        }}
                        leadingIcon={<Download size={16} aria-hidden="true"/>}
                    >
                        Dışa aktar
                    </Button>
                </div>
            )}
        >
            <div className="space-y-3 text-sm">
                <Section title="Kaynak" icon={<Database size={16}/>}>
                    <dl>
                        <Row label="Kategori">
                            <span className="inline-flex items-center gap-1.5">
                                <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{backgroundColor: category.accentColor}}/>
                                {mapDefinition.category}
                            </span>
                        </Row>
                        <Row label="Yayıncı">{mapDefinition.sourceLabel}</Row>
                        <Row label="Lisans">CC BY 4.0</Row>
                    </dl>
                    <a
                        href={sanitizeUrl(mapDefinition.sourceUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-accent-fg hover:underline"
                    >
                        Portalda veri setini aç
                        <ExternalLink size={12} aria-hidden="true"/>
                        <span className="sr-only">(yeni sekmede açılır)</span>
                    </a>
                </Section>

                <Section title="Kayıtlar ve güncellik" icon={<ShieldCheck size={16}/>}>
                    <dl>
                        <Row label="Yüklenen kayıt">{numberFormat.format(totalCount)}</Row>
                        <Row label="Filtrelerle gösterilen">{numberFormat.format(visibleCount)}</Row>
                        <Row label="Veri kaynağı">
                            {source ? <Badge tone={source.tone} dot>{source.label}</Badge> : '—'}
                        </Row>
                        <Row label="Son eşitleme">
                            {syncTime ? `${syncTime} (${formatStalenessAge(lastUpdatedAt)})` : 'Henüz yok'}
                        </Row>
                        {health && (
                            <>
                                <Row label="Kaynaktaki kayıt">{numberFormat.format(health.rawCount)}</Row>
                                <Row label="Geçerli kayıt oranı">%{health.validRatio}</Row>
                                <Row label="Koordinatı eksik / hatalı">{numberFormat.format(health.invalidCoordCount)}</Row>
                                <Row label="Şemaya uymayan">{numberFormat.format(health.invalidSchemaCount)}</Row>
                                <Row label="Yinelenen">{numberFormat.format(health.duplicateCount)}</Row>
                                <Row label="Durum">
                                    <Badge tone={STATUS_LABEL[health.status].tone}>{STATUS_LABEL[health.status].label}</Badge>
                                </Row>
                            </>
                        )}
                    </dl>
                    {!health && (
                        <p className="mt-1 text-xs text-fg-muted">Bu veri seti için doğrulama özeti henüz kaydedilmedi.</p>
                    )}
                </Section>

                <Section title="Çevrimdışı kopya ve dışa aktarım" icon={<HardDriveDownload size={16}/>}>
                    <dl>
                        <Row label="Bu cihazdaki kopya">
                            {offlineCopy
                                ? `${numberFormat.format(offlineCopy.count)} kayıt, ${formatStalenessAge(offlineCopy.updatedAt)}${offlineCopy.isFresh ? '' : ' (süresi dolmuş)'}`
                                : 'Yok'}
                        </Row>
                        <Row label="Biçimler">
                            <span className="inline-flex flex-wrap justify-end gap-1">
                                {EXPORT_FORMATS.map((format) => (
                                    <Badge key={format} tone="neutral" className="font-mono">{format}</Badge>
                                ))}
                            </span>
                        </Row>
                    </dl>
                </Section>
            </div>
        </Dialog>
    );
};
