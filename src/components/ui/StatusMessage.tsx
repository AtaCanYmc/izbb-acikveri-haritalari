import type {ReactNode} from 'react';
import clsx from 'clsx';
import {AlertTriangle, SearchX} from 'lucide-react';

interface StatusMessageProps {
    title: string;
    description?: ReactNode;
    action?: ReactNode;
    icon?: ReactNode;
    className?: string;
    tone: 'empty' | 'error';
}

const StatusMessage = ({title, description, action, icon, className, tone}: StatusMessageProps) => (
    <div
        role={tone === 'error' ? 'alert' : 'status'}
        className={clsx('flex flex-col items-center justify-center gap-2 px-6 py-8 text-center', className)}
    >
        <span
            aria-hidden="true"
            className={clsx(
                'mb-1 inline-flex h-10 w-10 items-center justify-center rounded-full',
                tone === 'error' ? 'bg-danger-soft text-danger' : 'bg-surface-2 text-fg-subtle',
            )}
        >
            {icon ?? (tone === 'error' ? <AlertTriangle size={18}/> : <SearchX size={18}/>)}
        </span>
        <p className="text-sm font-semibold text-fg">{title}</p>
        {description && <p className="max-w-xs text-xs leading-5 text-fg-muted">{description}</p>}
        {action && <div className="mt-2">{action}</div>}
    </div>
);

export type EmptyStateProps = Omit<StatusMessageProps, 'tone'>;

export const EmptyState = (props: EmptyStateProps) => <StatusMessage tone="empty" {...props} />;

export const ErrorState = (props: EmptyStateProps) => <StatusMessage tone="error" {...props} />;
