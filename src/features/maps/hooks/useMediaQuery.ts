import {useEffect, useState} from 'react';

const getMatch = (query: string) =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches;

/** Subscribes to a CSS media query; false during SSR or where matchMedia is unavailable. */
export const useMediaQuery = (query: string): boolean => {
    const [matches, setMatches] = useState(() => getMatch(query));

    useEffect(() => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
            return;
        }
        const mediaQueryList = window.matchMedia(query);
        const onChange = () => setMatches(mediaQueryList.matches);
        onChange();
        mediaQueryList.addEventListener('change', onChange);
        return () => mediaQueryList.removeEventListener('change', onChange);
    }, [query]);

    return matches;
};

export const DESKTOP_MEDIA_QUERY = '(min-width: 768px)';
