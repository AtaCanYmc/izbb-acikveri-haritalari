import {useEffect, useId, useRef, type ReactNode} from 'react';
import {ArrowLeft} from 'lucide-react';
import {IconButton} from '../../../../components/ui/index.ts';

interface PanelToolViewProps {
    title: string;
    description?: string;
    onBack: () => void;
    children: ReactNode;
}

/**
 * A tool shown in place of the list inside the side panel, with a way back.
 * Focus moves to the heading on open so screen readers announce the change.
 */
export const PanelToolView = ({title, description, onBack, children}: PanelToolViewProps) => {
    const headingId = useId();
    const headingRef = useRef<HTMLHeadingElement | null>(null);

    useEffect(() => {
        headingRef.current?.focus();
    }, [title]);

    return (
        <section aria-labelledby={headingId} className="flex min-h-0 flex-1 flex-col">
            <div className="flex items-center gap-2 border-b border-line px-3 py-2">
                <IconButton size="sm" variant="ghost" label="Listeye dön" icon={<ArrowLeft size={16}/>} onClick={onBack}/>
                <div className="min-w-0">
                    <h2 id={headingId} ref={headingRef} tabIndex={-1} className="truncate text-sm font-bold outline-none">
                        {title}
                    </h2>
                    {description && <p className="truncate text-[11px] text-fg-muted">{description}</p>}
                </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">{children}</div>
        </section>
    );
};
