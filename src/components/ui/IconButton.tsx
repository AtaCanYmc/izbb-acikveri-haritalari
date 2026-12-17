import {forwardRef, type ButtonHTMLAttributes, type ReactNode} from 'react';
import clsx from 'clsx';

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label' | 'children'> {
    /** Accessible name; required because the button has no visible text. */
    label: string;
    icon: ReactNode;
    size?: 'sm' | 'md' | 'lg';
    variant?: 'surface' | 'ghost' | 'accent';
    /** Show the label as a native tooltip. Defaults to true. */
    showTooltip?: boolean;
}

const SIZE: Record<NonNullable<IconButtonProps['size']>, string> = {
    sm: 'h-8 w-8',
    md: 'h-10 w-10',
    lg: 'h-11 w-11',
};

const VARIANT: Record<NonNullable<IconButtonProps['variant']>, string> = {
    surface: 'bg-surface text-fg-muted border-line hover:text-fg hover:bg-surface-2',
    ghost: 'bg-transparent text-fg-muted border-transparent hover:text-fg hover:bg-surface-2',
    accent: 'bg-accent text-on-accent border-transparent hover:bg-accent-hover',
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(({
    label,
    icon,
    size = 'md',
    variant = 'surface',
    showTooltip = true,
    className,
    type = 'button',
    ...rest
}, ref) => (
    <button
        ref={ref}
        type={type}
        aria-label={label}
        title={showTooltip ? label : undefined}
        className={clsx(
            'inline-flex items-center justify-center shrink-0 rounded-control border',
            'transition-[background-color,color,transform] duration-(--dur-fast) ease-standard active:scale-95',
            'disabled:pointer-events-none disabled:opacity-50',
            SIZE[size],
            VARIANT[variant],
            className,
        )}
        {...rest}
    >
        <span aria-hidden="true" className="inline-flex">{icon}</span>
    </button>
));

IconButton.displayName = 'IconButton';
