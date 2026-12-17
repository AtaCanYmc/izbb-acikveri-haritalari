import {WORKER_CLUSTER_THRESHOLD} from './viewportBounds.ts';

export interface MapRenderPreset {
    isMobilePreset: boolean;
    maxClusterRadius: number;
    disableClusteringAtZoom: number;
    workerClusterThreshold: number;
    animateFlyTo: boolean;
    flyToDuration: number;
    chunkedLoading: boolean;
}

export const MOBILE_VIEWPORT_BREAKPOINT = 768;

/**
 * Returns a lightweight rendering preset for mobile viewports or reduced-motion
 * preferences, reducing marker density and animation work on lower-powered devices.
 */
export const getMapRenderPreset = (
    viewportWidth: number,
    prefersReducedMotion = false,
): MapRenderPreset => {
    const isMobile = Number.isFinite(viewportWidth) && viewportWidth > 0 && viewportWidth < MOBILE_VIEWPORT_BREAKPOINT;

    if (isMobile) {
        return {
            isMobilePreset: true,
            maxClusterRadius: 95,
            disableClusteringAtZoom: 16,
            workerClusterThreshold: Math.min(800, WORKER_CLUSTER_THRESHOLD),
            animateFlyTo: !prefersReducedMotion,
            flyToDuration: prefersReducedMotion ? 0 : 0.7,
            chunkedLoading: true,
        };
    }

    return {
        isMobilePreset: false,
        maxClusterRadius: 80,
        disableClusteringAtZoom: 15,
        workerClusterThreshold: WORKER_CLUSTER_THRESHOLD,
        animateFlyTo: !prefersReducedMotion,
        flyToDuration: prefersReducedMotion ? 0 : 1.2,
        chunkedLoading: true,
    };
};

export const detectInitialMapRenderPreset = (): MapRenderPreset => {
    if (typeof window === 'undefined') {
        return getMapRenderPreset(1280, false);
    }

    const prefersReducedMotion =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    return getMapRenderPreset(window.innerWidth, prefersReducedMotion);
};
