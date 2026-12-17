import {useEffect, useState} from 'react';
import {Database, ExternalLink, Search, X} from 'lucide-react';
import clsx from 'clsx';
import {searchCkanDatasets, type CkanDatasetSummary} from '../services/ckanDiscovery.ts';
import {sanitizeUrl} from '../../../utils/security.ts';

interface CkanDiscoveryModalProps {
    isOpen: boolean;
    onClose: () => void;
    isDarkMode: boolean;
}

export const CkanDiscoveryModal = ({isOpen, onClose, isDarkMode}: CkanDiscoveryModalProps) => {
    const [query, setQuery] = useState('');
    const [datasets, setDatasets] = useState<CkanDatasetSummary[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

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

    if (!isOpen) return null;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ckan-discovery-title"
            className="fixed inset-0 z-(--z-dialog) flex items-center justify-center p-4 sm:p-6"
        >
            <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={onClose} />
            <div
                className={clsx(
                    'relative w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl shadow-2xl overflow-hidden border z-10',
                    isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900',
                )}
            >
                <div className={clsx('flex items-center justify-between p-4 border-b shrink-0', isDarkMode ? 'border-slate-800' : 'border-slate-100')}>
                    <div className="flex items-center gap-2.5">
                        <Database size={18} className="text-sky-600 dark:text-sky-400" />
                        <div>
                            <h2 id="ckan-discovery-title" className="text-base font-bold tracking-tight">
                                CKAN Açık Veri Kataloğu Keşfi
                            </h2>
                            <p className={clsx('text-[11px]', isDarkMode ? 'text-slate-400' : 'text-slate-500')}>
                                izmir-open-data-js v2.4.0 CKAN API ile portal veri setlerini arayın.
                            </p>
                        </div>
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

                <div className={clsx('p-4 border-b shrink-0', isDarkMode ? 'border-slate-800' : 'border-slate-100')}>
                    <div className="relative">
                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Örn: bisiklet, park, hava kalitesi, ulaşım..."
                            aria-label="CKAN veri seti ara"
                            className={clsx(
                                'w-full pl-9 pr-3 py-2.5 rounded-lg border text-xs outline-none',
                                isDarkMode
                                    ? 'bg-slate-800 border-slate-700 text-slate-100 focus:border-sky-500'
                                    : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-sky-500',
                            )}
                        />
                    </div>
                    <div className="mt-2 text-[11px] font-mono opacity-75" aria-live="polite">
                        {loading ? 'Katalog taranıyor...' : `${totalCount} veri seti eşleşti (ilk ${datasets.length} gösteriliyor)`}
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-2.5 custom-scrollbar">
                    {error && (
                        <div className="p-3 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300">
                            {error}
                        </div>
                    )}
                    {!loading && !error && datasets.length === 0 && (
                        <p className="text-center text-xs py-8 opacity-70">Eşleşen CKAN veri seti bulunamadı.</p>
                    )}
                    {datasets.map((ds) => (
                        <div
                            key={ds.id}
                            className={clsx(
                                'p-3.5 rounded-xl border transition-colors',
                                isDarkMode ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-slate-50/50',
                            )}
                        >
                            <div className="flex items-start justify-between gap-2">
                                <h3 className="text-xs font-bold leading-snug">{ds.title}</h3>
                                <a
                                    href={sanitizeUrl(ds.portalUrl)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-600 dark:text-sky-400 hover:underline shrink-0"
                                >
                                    <span>Portal</span>
                                    <ExternalLink size={11} />
                                </a>
                            </div>
                            {ds.notes && (
                                <p className={clsx('text-[11px] mt-1 line-clamp-2', isDarkMode ? 'text-slate-400' : 'text-slate-600')}>
                                    {ds.notes}
                                </p>
                            )}
                            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px]">
                                <span className={clsx('px-1.5 py-0.5 rounded font-medium', isDarkMode ? 'bg-slate-800 text-slate-300' : 'bg-slate-200/70 text-slate-700')}>
                                    {ds.organization}
                                </span>
                                {ds.formats.slice(0, 4).map((fmt) => (
                                    <span key={fmt} className="px-1.5 py-0.5 rounded font-mono bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300">
                                        {fmt}
                                    </span>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
