import {useId, useMemo, useRef, useState, type KeyboardEvent} from 'react';
import clsx from 'clsx';
import {Check, Clock, Search} from 'lucide-react';
import {Dialog} from '../../../components/ui/index.ts';
import {mapRegistry} from '../config/mapRegistry.ts';
import {getCategoryConfig} from '../utils/categoryMeta.ts';
import {buildMapSwitcherSections} from '../utils/mapSwitcherSections.ts';
import {getRecentMapIds} from '../utils/offlineCache.ts';
import {mapSwitcherShortcutLabel} from '../hooks/useMapSwitcherShortcut.ts';

export interface MapSwitcherProps {
    open: boolean;
    onClose: () => void;
    onSelectMap: (mapId: string) => void;
    activeMapId?: string | null;
}

/**
 * Command-palette style map switcher (Ctrl/Cmd+K). Combobox + listbox pattern:
 * focus stays in the input, arrow keys move the active option, Enter opens it.
 */
export const MapSwitcher = ({open, onClose, onSelectMap, activeMapId}: MapSwitcherProps) => {
    if (!open) {
        return null;
    }
    // Mounted only while open so query, recents and the active option reset each time.
    return <MapSwitcherContent onClose={onClose} onSelectMap={onSelectMap} activeMapId={activeMapId}/>;
};

const MapSwitcherContent = ({onClose, onSelectMap, activeMapId}: Omit<MapSwitcherProps, 'open'>) => {
    const inputRef = useRef<HTMLInputElement | null>(null);
    const listRef = useRef<HTMLDivElement | null>(null);
    const listboxId = useId();
    const [query, setQuery] = useState('');
    const [activeIndex, setActiveIndex] = useState(0);
    const [recentIds] = useState(() => getRecentMapIds());

    const sections = useMemo(() => buildMapSwitcherSections(query, recentIds), [query, recentIds]);
    const options = useMemo(
        () => sections.flatMap((section, sectionIndex) =>
            section.maps.map((map) => ({map, key: `${sectionIndex}-${map.id}`}))),
        [sections],
    );
    const safeActiveIndex = options.length === 0 ? -1 : Math.min(activeIndex, options.length - 1);
    const optionId = (index: number) => `${listboxId}-option-${index}`;

    const choose = (mapId: string) => {
        onClose();
        if (mapId !== activeMapId) {
            onSelectMap(mapId);
        }
    };

    const moveActive = (next: number) => {
        if (options.length === 0) {
            return;
        }
        const wrapped = (next + options.length) % options.length;
        setActiveIndex(wrapped);
        const element = listRef.current?.querySelector<HTMLElement>(`#${CSS.escape(optionId(wrapped))}`);
        element?.scrollIntoView?.({block: 'nearest'});
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        switch (event.key) {
            case 'ArrowDown':
                event.preventDefault();
                moveActive(safeActiveIndex + 1);
                break;
            case 'ArrowUp':
                event.preventDefault();
                moveActive(safeActiveIndex - 1);
                break;
            case 'Home':
                if (event.ctrlKey) {
                    event.preventDefault();
                    moveActive(0);
                }
                break;
            case 'End':
                if (event.ctrlKey) {
                    event.preventDefault();
                    moveActive(options.length - 1);
                }
                break;
            case 'Enter':
                if (safeActiveIndex >= 0) {
                    event.preventDefault();
                    choose(options[safeActiveIndex].map.id);
                }
                break;
            default:
                break;
        }
    };

    const sectionOffsets = sections.reduce<number[]>(
        (offsets, _section, index) => [...offsets, index === 0 ? 0 : offsets[index - 1] + sections[index - 1].maps.length],
        [],
    );

    return (
        <Dialog
            open
            onClose={onClose}
            title="Harita değiştir"
            description={`${mapRegistry.length} harita arasında arayın. Kısayol: ${mapSwitcherShortcutLabel()}`}
            closeLabel="Harita seçiciyi kapat"
            size="md"
            initialFocusRef={inputRef}
            className="sm:max-h-[70dvh]"
        >
            <div className="relative">
                <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle"/>
                <input
                    ref={inputRef}
                    type="text"
                    role="combobox"
                    aria-expanded="true"
                    aria-controls={listboxId}
                    aria-autocomplete="list"
                    aria-activedescendant={safeActiveIndex >= 0 ? optionId(safeActiveIndex) : undefined}
                    aria-label="Harita ara"
                    placeholder="Harita veya kategori ara: eczane, otopark, plaj…"
                    autoComplete="off"
                    spellCheck={false}
                    value={query}
                    onChange={(event) => {
                        setQuery(event.target.value);
                        setActiveIndex(0);
                    }}
                    onKeyDown={handleKeyDown}
                    className="w-full rounded-control border border-line bg-surface-2 py-2.5 pl-9 pr-3 text-sm text-fg outline-none placeholder:text-fg-subtle focus:border-accent"
                />
            </div>

            <div
                ref={listRef}
                id={listboxId}
                role="listbox"
                aria-label="Haritalar"
                className="mt-3 space-y-3"
            >
                {sections.map((section, sectionIndex) => (
                    <div key={`${section.label}-${sectionIndex}`} role="group" aria-label={section.label}>
                        <div aria-hidden="true" className="flex items-center gap-1.5 px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">
                            {section.recent && <Clock size={12}/>}
                            {section.label}
                        </div>
                        {section.maps.map((map, mapIndex) => {
                            const index = sectionOffsets[sectionIndex] + mapIndex;
                            const isActive = index === safeActiveIndex;
                            const isCurrent = map.id === activeMapId;
                            const category = getCategoryConfig(map.category);
                            return (
                                <div
                                    key={`${sectionIndex}-${map.id}`}
                                    id={optionId(index)}
                                    role="option"
                                    aria-selected={isActive}
                                    aria-current={isCurrent ? 'page' : undefined}
                                    onMouseMove={() => {
                                        if (!isActive) setActiveIndex(index);
                                    }}
                                    onClick={() => choose(map.id)}
                                    className={clsx(
                                        'flex cursor-pointer items-center gap-3 rounded-control px-2 py-2 text-sm',
                                        isActive ? 'bg-accent-soft text-fg' : 'text-fg',
                                    )}
                                >
                                    <span
                                        aria-hidden="true"
                                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                                        style={{backgroundColor: category.accentColor}}
                                    />
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate font-medium">{map.title}</span>
                                        {(section.recent || query.trim()) && (
                                            <span className="block truncate text-xs text-fg-muted">{map.category}</span>
                                        )}
                                    </span>
                                    {isCurrent && (
                                        <span className="inline-flex shrink-0 items-center gap-1 text-xs text-accent-fg">
                                            <Check size={14} aria-hidden="true"/>
                                            Açık
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                ))}
            </div>
            {options.length === 0 && (
                <p role="status" className="px-2 py-6 text-center text-sm text-fg-muted">
                    “{query.trim()}” ile eşleşen harita yok.
                </p>
            )}
        </Dialog>
    );
};
