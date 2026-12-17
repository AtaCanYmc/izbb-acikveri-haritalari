// @vitest-environment jsdom
import {afterEach, describe, expect, it, vi} from 'vitest';
import {cleanup, render} from '@testing-library/react';
import {NetworkAndPwaStatus} from './NetworkAndPwaStatus.tsx';

const installServiceWorkerMock = (controller: object | null) => {
    const target = new EventTarget();
    const serviceWorker = Object.assign(target, {
        controller,
        getRegistration: vi.fn(async () => undefined),
    });
    Object.defineProperty(navigator, 'serviceWorker', {configurable: true, value: serviceWorker});
    return serviceWorker;
};

const reload = vi.fn();

afterEach(() => {
    cleanup();
    reload.mockReset();
    vi.unstubAllGlobals();
    // jsdom has no service worker; remove the mock again.
    Reflect.deleteProperty(navigator, 'serviceWorker');
});

describe('NetworkAndPwaStatus service worker handling', () => {
    const stubReload = () => {
        vi.stubGlobal('location', {...window.location, reload});
    };

    it('does not reload when the first service worker takes control', () => {
        stubReload();
        const sw = installServiceWorkerMock(null);
        render(<NetworkAndPwaStatus isDarkMode={false}/>);
        sw.dispatchEvent(new Event('controllerchange'));
        expect(reload).not.toHaveBeenCalled();
    });

    it('reloads when an updated service worker replaces the current one', () => {
        stubReload();
        const sw = installServiceWorkerMock({});
        render(<NetworkAndPwaStatus isDarkMode={false}/>);
        sw.dispatchEvent(new Event('controllerchange'));
        expect(reload).toHaveBeenCalledTimes(1);
    });
});
