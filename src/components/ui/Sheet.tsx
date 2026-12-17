import {useCallback, useEffect, useRef, useState, type ReactNode} from 'react';
import clsx from 'clsx';

export type SheetSnap = 'peek' | 'half' | 'full';

const SNAP_ORDER: SheetSnap[] = ['peek', 'half', 'full'];

/** Visible height of each snap point, as a CSS length. */
const SNAP_HEIGHT: Record<SheetSnap, string> = {
    peek: '7.5rem',
    half: '50dvh',
    full: '88dvh',
};

const SNAP_LABEL: Record<SheetSnap, string> = {
    peek: 'Detayları genişlet',
    half: 'Detayları tam ekran aç',
    full: 'Detayları daralt',
};

export interface SheetProps {
    /** Accessible name of the sheet region. */
    label: string;
    children: ReactNode;
    /** Snap point used when the sheet first opens. */
    initialSnap?: SheetSnap;
    onSnapChange?: (snap: SheetSnap) => void;
    className?: string;
}

const nextSnap = (current: SheetSnap): SheetSnap => {
    if (current === 'peek') return 'half';
    if (current === 'half') return 'full';
    return 'half';
};

/**
 * Mobile bottom sheet with three snap points. The handle supports drag
 * (pointer events) and keyboard/tap (cycles peek → half → full → half).
 * Not modal: the map stays interactive above it.
 */
export const Sheet = ({label, children, initialSnap = 'half', onSnapChange, className}: SheetProps) => {
    const [snap, setSnap] = useState<SheetSnap>(initialSnap);
    const [dragHeight, setDragHeight] = useState<number | null>(null);
    const dragStartRef = useRef<{ y: number; height: number } | null>(null);
    const sheetRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        onSnapChange?.(snap);
    }, [snap, onSnapChange]);

    const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
        if (!sheetRef.current) return;
        dragStartRef.current = {y: event.clientY, height: sheetRef.current.getBoundingClientRect().height};
        event.currentTarget.setPointerCapture?.(event.pointerId);
    };

    const handlePointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
        const start = dragStartRef.current;
        if (!start) return;
        setDragHeight(Math.max(96, start.height + start.y - event.clientY));
    };

    const finishDrag = useCallback((clientY: number) => {
        const start = dragStartRef.current;
        dragStartRef.current = null;
        setDragHeight(null);
        if (!start) return false;
        const delta = start.y - clientY;
        if (Math.abs(delta) < 8) {
            return false; // treat as tap
        }
        const targetHeight = start.height + delta;
        const viewport = window.innerHeight;
        const candidates: Array<[SheetSnap, number]> = [
            ['peek', 120],
            ['half', viewport * 0.5],
            ['full', viewport * 0.88],
        ];
        const [closest] = candidates.reduce((best, candidate) =>
            Math.abs(candidate[1] - targetHeight) < Math.abs(best[1] - targetHeight) ? candidate : best,
        );
        setSnap(closest);
        return true;
    }, []);

    const handlePointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
        const dragged = finishDrag(event.clientY);
        if (!dragged) {
            setSnap((current) => nextSnap(current));
        }
    };

    const height = dragHeight !== null ? `${dragHeight}px` : SNAP_HEIGHT[snap];

    return (
        <section
            ref={sheetRef}
            aria-label={label}
            data-snap={snap}
            style={{height}}
            className={clsx(
                'fixed inset-x-0 bottom-0 z-(--z-sheet) flex flex-col rounded-t-panel border-t border-line bg-surface text-fg shadow-e3',
                dragHeight === null && 'transition-[height] duration-(--dur-base) ease-standard',
                className,
            )}
        >
            <button
                type="button"
                className="flex h-7 w-full shrink-0 touch-none items-center justify-center"
                aria-label={SNAP_LABEL[snap]}
                aria-expanded={snap !== 'peek'}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={() => {
                    dragStartRef.current = null;
                    setDragHeight(null);
                }}
                onClick={(event) => {
                    // Keyboard activation (Enter/Space) reports detail 0; pointer taps are handled in onPointerUp.
                    if (event.detail === 0) {
                        setSnap((current) => nextSnap(current));
                    }
                }}
                onKeyDown={(event) => {
                    if (event.key === 'ArrowUp') {
                        event.preventDefault();
                        setSnap((current) => SNAP_ORDER[Math.min(SNAP_ORDER.indexOf(current) + 1, 2)]);
                    } else if (event.key === 'ArrowDown') {
                        event.preventDefault();
                        setSnap((current) => SNAP_ORDER[Math.max(SNAP_ORDER.indexOf(current) - 1, 0)]);
                    }
                }}
            >
                <span aria-hidden="true" className="h-1 w-10 rounded-full bg-line-strong"/>
            </button>
            <div className={clsx('min-h-0 flex-1 overscroll-contain px-4 pb-[max(1rem,env(safe-area-inset-bottom))] custom-scrollbar', snap === 'peek' ? 'overflow-hidden' : 'overflow-y-auto')}>
                {children}
            </div>
        </section>
    );
};
