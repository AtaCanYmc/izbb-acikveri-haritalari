import {describe, expect, it} from 'vitest';
import {getMapRenderPreset, MOBILE_VIEWPORT_BREAKPOINT} from './mapPerformance.ts';

describe('mapPerformance', () => {
    it('returns lightweight mobile preset below mobile breakpoint', () => {
        const preset = getMapRenderPreset(MOBILE_VIEWPORT_BREAKPOINT - 1, false);
        expect(preset.isMobilePreset).toBe(true);
        expect(preset.maxClusterRadius).toBeGreaterThan(80);
        expect(preset.workerClusterThreshold).toBeLessThan(2000);
        expect(preset.animateFlyTo).toBe(true);
        expect(preset.chunkedLoading).toBe(true);
    });

    it('returns desktop preset at or above mobile breakpoint', () => {
        const preset = getMapRenderPreset(MOBILE_VIEWPORT_BREAKPOINT, false);
        expect(preset.isMobilePreset).toBe(false);
        expect(preset.maxClusterRadius).toBe(80);
        expect(preset.disableClusteringAtZoom).toBe(15);
        expect(preset.animateFlyTo).toBe(true);
    });

    it('disables flyTo animations when prefersReducedMotion is true', () => {
        const mobileReduced = getMapRenderPreset(390, true);
        const desktopReduced = getMapRenderPreset(1440, true);

        expect(mobileReduced.animateFlyTo).toBe(false);
        expect(mobileReduced.flyToDuration).toBe(0);
        expect(desktopReduced.animateFlyTo).toBe(false);
        expect(desktopReduced.flyToDuration).toBe(0);
    });

    it('falls back safely to desktop preset on invalid viewport widths', () => {
        expect(getMapRenderPreset(0, false).isMobilePreset).toBe(false);
        expect(getMapRenderPreset(Number.NaN, false).isMobilePreset).toBe(false);
    });
});
