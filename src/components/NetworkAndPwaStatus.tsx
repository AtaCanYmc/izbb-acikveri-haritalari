import {useEffect, useState} from 'react';
import {WifiOff, Wifi, RefreshCw} from 'lucide-react';
import clsx from 'clsx';

export const NetworkAndPwaStatus = ({isDarkMode}: { isDarkMode: boolean }) => {
    const [isOnline, setIsOnline] = useState<boolean>(() =>
        typeof navigator !== 'undefined' ? navigator.onLine : true,
    );
    const [showBackOnline, setShowBackOnline] = useState(false);
    const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);

    useEffect(() => {
        let backOnlineTimer: number | undefined;

        const handleOnline = () => {
            setIsOnline(true);
            setShowBackOnline(true);
            window.clearTimeout(backOnlineTimer);
            backOnlineTimer = window.setTimeout(() => setShowBackOnline(false), 3500);
        };

        const handleOffline = () => {
            window.clearTimeout(backOnlineTimer);
            setShowBackOnline(false);
            setIsOnline(false);
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.clearTimeout(backOnlineTimer);
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    useEffect(() => {
        if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
            return;
        }

        let registrationRef: ServiceWorkerRegistration | null = null;

        const bindRegistration = (reg: ServiceWorkerRegistration) => {
            registrationRef = reg;
            if (reg.waiting) {
                setWaitingWorker(reg.waiting);
            }
            reg.addEventListener('updatefound', () => {
                const newWorker = reg.installing;
                if (!newWorker) return;
                newWorker.addEventListener('statechange', () => {
                    if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                        setWaitingWorker(newWorker);
                    }
                });
            });
        };

        navigator.serviceWorker.getRegistration().then((reg) => {
            if (reg) {
                bindRegistration(reg);
            }
        }).catch(() => {
            // ignore SW lookup failure in restricted contexts
        });

        // On a first visit the new service worker claims the page and fires
        // controllerchange. Reloading then would throw away what the user has
        // already done (open panel, search text), so reload only on updates.
        const hadController = Boolean(navigator.serviceWorker.controller);
        const handleControllerChange = () => {
            if (!hadController) {
                return;
            }
            window.location.reload();
        };

        navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
        return () => {
            void registrationRef;
            navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
        };
    }, []);

    const handleApplyUpdate = () => {
        if (waitingWorker) {
            waitingWorker.postMessage({type: 'SKIP_WAITING'});
        } else {
            window.location.reload();
        }
    };

    if (isOnline && !showBackOnline && !waitingWorker) {
        return null;
    }

    return (
        <div
            role="status"
            aria-live="polite"
            className="fixed top-3 left-1/2 -translate-x-1/2 z-(--z-toast) flex flex-col items-center gap-2 pointer-events-none px-3"
        >
            {!isOnline && (
                <div className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-full shadow-lg border bg-amber-50 dark:bg-amber-950 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs font-semibold">
                    <WifiOff size={14} />
                    <span>Çevrimdışı mod — önbellekteki veriler gösteriliyor</span>
                </div>
            )}

            {isOnline && showBackOnline && (
                <div className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-full shadow-lg border bg-emerald-50 dark:bg-emerald-950 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 text-xs font-semibold">
                    <Wifi size={14} />
                    <span>Bağlantı yeniden sağlandı</span>
                </div>
            )}

            {waitingWorker && (
                <div
                    className={clsx(
                        'pointer-events-auto inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full shadow-xl border text-xs font-semibold',
                        isDarkMode
                            ? 'bg-slate-900 border-sky-700 text-slate-100'
                            : 'bg-white border-sky-300 text-slate-900',
                    )}
                >
                    <RefreshCw size={14} className="text-sky-600 dark:text-sky-400" />
                    <span>Yeni uygulama sürümü hazır</span>
                    <button
                        type="button"
                        onClick={handleApplyUpdate}
                        className="px-2.5 py-1 rounded-full bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold transition-colors"
                    >
                        Güncelle
                    </button>
                </div>
            )}
        </div>
    );
};
