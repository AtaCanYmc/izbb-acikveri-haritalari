import {useEffect, useRef} from 'react';

/** True for Ctrl+K (Windows/Linux) or Cmd+K (macOS). */
export const isMapSwitcherShortcut = (event: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>): boolean =>
    (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k';

/**
 * Opens the map switcher on Ctrl/Cmd+K anywhere in the app. The browser's own
 * Ctrl+K (focus the address/search bar) is prevented only while the app has focus.
 */
export const useMapSwitcherShortcut = (onOpen: () => void): void => {
    const onOpenRef = useRef(onOpen);

    useEffect(() => {
        onOpenRef.current = onOpen;
    }, [onOpen]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.defaultPrevented || !isMapSwitcherShortcut(event)) {
                return;
            }
            event.preventDefault();
            onOpenRef.current();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);
};

/** Label for the shortcut hint, matching the user's platform. */
export const mapSwitcherShortcutLabel = (): string => {
    if (typeof navigator === 'undefined') {
        return 'Ctrl K';
    }
    const platform = (navigator as Navigator & {userAgentData?: {platform?: string}}).userAgentData?.platform ?? navigator.platform ?? '';
    return /mac|iphone|ipad/i.test(platform) ? '⌘K' : 'Ctrl K';
};
