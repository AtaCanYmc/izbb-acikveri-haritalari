import {useEffect, useId, useRef, type ReactNode, type RefObject} from 'react';
import {createPortal} from 'react-dom';
import clsx from 'clsx';
import {X} from 'lucide-react';
import {IconButton} from './IconButton.tsx';
import {getFocusableElements} from './focus.ts';

export interface DialogProps {
    open: boolean;
    onClose: () => void;
    title: ReactNode;
    description?: ReactNode;
    children: ReactNode;
    footer?: ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    /** Accessible label for the close button. */
    closeLabel?: string;
    className?: string;
    /** Element to focus when the dialog opens. Defaults to the first focusable element. */
    initialFocusRef?: RefObject<HTMLElement | null>;
}

const SIZE: Record<NonNullable<DialogProps['size']>, string> = {
    sm: 'sm:max-w-sm',
    md: 'sm:max-w-lg',
    lg: 'sm:max-w-2xl',
    xl: 'sm:max-w-4xl',
};

/**
 * Accessible modal dialog: portal, focus trap, Escape to close, focus return,
 * body scroll lock. Sheet-style on small screens, centred card from sm up.
 */
export const Dialog = ({
    open,
    onClose,
    title,
    description,
    children,
    footer,
    size = 'md',
    closeLabel = 'Kapat',
    className,
    initialFocusRef,
}: DialogProps) => {
    const titleId = useId();
    const descriptionId = useId();
    const panelRef = useRef<HTMLDivElement | null>(null);
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        if (!open) {
            return;
        }

        const previouslyFocused = document.activeElement as HTMLElement | null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const panel = panelRef.current;
        if (initialFocusRef?.current) {
            initialFocusRef.current.focus();
        } else if (panel) {
            const [first] = getFocusableElements(panel);
            (first ?? panel).focus();
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (!panelRef.current) {
                return;
            }
            if (event.key === 'Escape') {
                event.stopPropagation();
                onCloseRef.current();
                return;
            }
            if (event.key !== 'Tab') {
                return;
            }
            const focusable = getFocusableElements(panelRef.current);
            if (focusable.length === 0) {
                event.preventDefault();
                panelRef.current.focus();
                return;
            }
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            const active = document.activeElement;
            if (event.shiftKey && (active === first || !panelRef.current.contains(active))) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && active === last) {
                event.preventDefault();
                first.focus();
            }
        };

        // Capture phase so the dialog handles Escape before page-level listeners.
        document.addEventListener('keydown', handleKeyDown, true);

        return () => {
            document.removeEventListener('keydown', handleKeyDown, true);
            document.body.style.overflow = previousOverflow;
            previouslyFocused?.focus?.();
        };
    }, [open, initialFocusRef]);

    if (!open || typeof document === 'undefined') {
        return null;
    }

    return createPortal(
        <div className="fixed inset-0 z-(--z-dialog) flex items-end justify-center sm:items-center sm:p-6">
            <div
                aria-hidden="true"
                data-testid="dialog-backdrop"
                className="absolute inset-0 bg-overlay"
                onClick={onClose}
            />
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={description ? descriptionId : undefined}
                tabIndex={-1}
                className={clsx(
                    'relative flex max-h-[92dvh] w-full flex-col overflow-hidden border border-line bg-surface text-fg shadow-e3 outline-none',
                    'rounded-t-panel sm:rounded-panel',
                    SIZE[size],
                    className,
                )}
            >
                <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
                    <div className="min-w-0">
                        <h2 id={titleId} className="text-base font-semibold leading-6">{title}</h2>
                        {description && (
                            <p id={descriptionId} className="mt-0.5 text-sm text-fg-muted">{description}</p>
                        )}
                    </div>
                    <IconButton label={closeLabel} icon={<X size={18}/>} variant="ghost" size="sm" onClick={onClose}/>
                </header>
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 custom-scrollbar">{children}</div>
                {footer && <footer className="border-t border-line px-5 py-3">{footer}</footer>}
            </div>
        </div>,
        document.body,
    );
};
