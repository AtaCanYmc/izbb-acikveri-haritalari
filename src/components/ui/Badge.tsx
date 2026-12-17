import type {HTMLAttributes} from 'react';
import clsx from 'clsx';

export type BadgeTone = 'neutral' | 'accent' | 'ok' | 'warn' | 'danger';

const TONE: Record<BadgeTone, string> = {
    neutral: 'bg-surface-2 text-fg-muted',
    accent: 'bg-accent-soft text-accent-fg',
    ok: 'bg-ok-soft text-ok',
    warn: 'bg-warn-soft text-warn',
    danger: 'bg-danger-soft text-danger',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
    tone?: BadgeTone;
    /** Optional leading status dot. */
    dot?: boolean;
}

export const Badge = ({tone = 'neutral', dot = false, className, children, ...rest}: BadgeProps) => (
    <span
        className={clsx(
            'inline-flex items-center gap-1 rounded-control px-1.5 py-0.5 text-xs font-medium leading-4',
            TONE[tone],
            className,
        )}
        {...rest}
    >
        {dot && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />}
        {children}
    </span>
);
