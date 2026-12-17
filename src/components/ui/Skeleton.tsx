import clsx from 'clsx';

export interface SkeletonProps {
    className?: string;
    /** Number of stacked line placeholders. */
    lines?: number;
}

export const Skeleton = ({className, lines = 1}: SkeletonProps) => (
    <div aria-hidden="true" className="flex flex-col gap-2">
        {Array.from({length: lines}, (_, index) => (
            <div
                key={index}
                className={clsx(
                    'h-3 rounded-control bg-surface-2 animate-[skeleton-pulse_1.6s_ease-in-out_infinite]',
                    index === lines - 1 && lines > 1 && 'w-2/3',
                    className,
                )}
            />
        ))}
    </div>
);
