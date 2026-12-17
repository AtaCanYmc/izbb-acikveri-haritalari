import {forwardRef, type ButtonHTMLAttributes, type ReactNode} from 'react';
import clsx from 'clsx';

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    /** When defined the chip is a toggle and exposes aria-pressed. */
    pressed?: boolean;
    icon?: ReactNode;
    count?: number;
}

export const Chip = forwardRef<HTMLButtonElement, ChipProps>(({
    pressed,
    icon,
    count,
    className,
    children,
    type = 'button',
    ...rest
}, ref) => (
    <button
        ref={ref}
        type={type}
        aria-pressed={pressed}
        className={clsx(
            'inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full border text-xs font-medium',
            'transition-colors duration-(--dur-fast) ease-standard',
            'disabled:cursor-not-allowed disabled:opacity-50',
            pressed
                ? 'bg-accent-soft text-accent-fg border-accent/40'
                : 'bg-surface text-fg-muted border-line hover:text-fg hover:border-line-strong',
            className,
        )}
        {...rest}
    >
        {icon && <span aria-hidden="true" className="inline-flex">{icon}</span>}
        {children}
        {typeof count === 'number' && (
            <span className="tabular-nums rounded-full bg-surface-2 px-1.5 text-[11px] leading-4 text-fg-muted">{count}</span>
        )}
    </button>
));

Chip.displayName = 'Chip';
