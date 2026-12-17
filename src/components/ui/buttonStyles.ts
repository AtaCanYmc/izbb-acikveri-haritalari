import clsx from 'clsx';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
    primary: 'bg-accent text-on-accent border-transparent hover:bg-accent-hover',
    secondary: 'bg-surface text-fg border-line hover:bg-surface-2 hover:border-line-strong',
    ghost: 'bg-transparent text-fg-muted border-transparent hover:bg-surface-2 hover:text-fg',
    danger: 'bg-danger-soft text-danger border-transparent hover:brightness-95',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
    sm: 'h-8 px-2.5 text-xs gap-1.5',
    md: 'h-10 px-3.5 text-sm gap-2',
};

export const buttonClassName = (variant: ButtonVariant = 'secondary', size: ButtonSize = 'md', className?: string) =>
    clsx(
        'inline-flex items-center justify-center shrink-0 select-none whitespace-nowrap rounded-control border font-medium',
        'transition-[background-color,border-color,color,transform] duration-(--dur-fast) ease-standard active:scale-[0.98]',
        'disabled:pointer-events-none disabled:opacity-50',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
    );
