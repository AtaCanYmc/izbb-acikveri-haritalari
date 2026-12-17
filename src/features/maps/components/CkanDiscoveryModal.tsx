import {useEffect, useRef, useState} from 'react';
import {Database, ExternalLink, Search} from 'lucide-react';
import {Badge, Dialog, EmptyState, ErrorState, Skeleton} from '../../../components/ui/index.ts';
import {searchCkanDatasets, type CkanDatasetSummary} from '../services/ckanDiscovery.ts';
import {sanitizeUrl} from '../../../utils/security.ts';

interface CkanDiscoveryModalProps {
    isOpen: boolean;
    onClose: () => void;
    /** Kept for API compatibility; colours come from design tokens. */
    isDarkMode?: boolean;
}

export const CkanDiscoveryModal = ({isOpen, onClose}: CkanDiscoveryModalProps) => {
    const inputRef = useRef<HTMLInputElement | null>(null);
    const [query, setQuery] = useState('');
    const [datasets, setDatasets] = useState<CkanDatasetSummary[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!isOpen) return;
        let cancelled = false;

        const runSearch = async () => {
            setLoading(true);
            setError(null);
            try {
                const res = await searchCkanDatasets(query, 12);
                if (!cancelled) {
                    setDatasets(res.datasets);
                    setTotalCount(res.totalCount);
                }
            } catch {
                if (!cancelled) {
                    setError('CKAN veri kataloğuna şu anda erişilemiyor. Lütfen daha sonra tekrar deneyin.');
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        const timer = window.setTimeout(() => {
            void runSearch();
        }, 250);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [isOpen, query]);

    return (
        <Dialog
            open={isOpen}
            onClose={onClose}
            size="lg"
            title={(
                <span className="inline-flex items-center gap-2">
                    <Database size={18} aria-hidden="true" className="text-accent-fg"/>
                    CKAN Açık Veri Kataloğu Keşfi
                </span>
            )}
            description="İzmir Açık Veri Portalı'ndaki veri setlerini CKAN API ile arayın."
            closeLabel="Kataloğu kapat"
            initialFocusRef={inputRef}
        >
            <div className="sticky -top-4 z-10 -mx-5 -mt-4 mb-3 border-b border-line bg-surface px-5 pb-3 pt-4">
                <div className="relative">
                    <Search size={14} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle"/>
                    <input
                        ref={inputRef}
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Örn: bisiklet, park, hava kalitesi, ulaşım..."
                        aria-label="CKAN veri seti ara"
                        className="w-full rounded-control border border-line bg-surface-2 py-2.5 pl-9 pr-3 text-sm text-fg outline-none placeholder:text-fg-subtle focus:border-accent"
                    />
                </div>
                <div className="mt-2 text-xs text-fg-muted tabular-nums" aria-live="polite">
                    {loading ? 'Katalog taranıyor…' : `${totalCount} veri seti eşleşti (ilk ${datasets.length} gösteriliyor)`}
                </div>
            </div>

            <div className="space-y-2.5">
                {error && <ErrorState title="Katalog yüklenemedi" description={error}/>}
                {loading && datasets.length === 0 && !error && (
                    <div className="space-y-2.5" aria-hidden="true">
                        <Skeleton lines={3}/>
                        <Skeleton lines={3}/>
                    </div>
                )}
                {!loading && !error && datasets.length === 0 && (
                    <EmptyState title="Eşleşen CKAN veri seti bulunamadı" description="Farklı bir anahtar kelime deneyin."/>
                )}
                {datasets.map((ds) => (
                    <article key={ds.id} className="rounded-card border border-line bg-surface-2/50 p-3.5">
                        <div className="flex items-start justify-between gap-2">
                            <h3 className="text-sm font-semibold leading-snug">{ds.title}</h3>
                            <a
                                href={sanitizeUrl(ds.portalUrl)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-accent-fg hover:underline"
                            >
                                <span>Portal</span>
                                <ExternalLink size={12} aria-hidden="true"/>
                                <span className="sr-only">(yeni sekmede açılır)</span>
                            </a>
                        </div>
                        {ds.notes && (
                            <p className="mt-1 line-clamp-2 text-xs text-fg-muted">{ds.notes}</p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <Badge tone="neutral">{ds.organization}</Badge>
                            {ds.formats.slice(0, 4).map((fmt) => (
                                <Badge key={fmt} tone="accent" className="font-mono">{fmt}</Badge>
                            ))}
                        </div>
                    </article>
                ))}
            </div>
        </Dialog>
    );
};
