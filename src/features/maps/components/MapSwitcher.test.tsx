// @vitest-environment jsdom
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen, within} from '@testing-library/react';
import {useState} from 'react';
import {MapSwitcher} from './MapSwitcher.tsx';
import {NavRail} from './NavRail.tsx';
import {isMapSwitcherShortcut, useMapSwitcherShortcut} from '../hooks/useMapSwitcherShortcut.ts';
import {mapRegistry} from '../config/mapRegistry.ts';

beforeEach(() => {
    localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

const ShortcutHarness = ({onSelectMap}: {onSelectMap: (id: string) => void}) => {
    const [open, setOpen] = useState(false);
    useMapSwitcherShortcut(() => setOpen(true));
    return <MapSwitcher open={open} onClose={() => setOpen(false)} onSelectMap={onSelectMap} activeMapId="otoparklar"/>;
};

describe('MapSwitcher', () => {
    it('renders nothing while closed', () => {
        render(<MapSwitcher open={false} onClose={vi.fn()} onSelectMap={vi.fn()}/>);
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('focuses the search box and lists every map', () => {
        render(<MapSwitcher open onClose={vi.fn()} onSelectMap={vi.fn()}/>);
        const input = screen.getByRole('combobox', {name: 'Harita ara'});
        expect(document.activeElement).toBe(input);
        expect(screen.getAllByRole('option')).toHaveLength(mapRegistry.length);
        expect(input.getAttribute('aria-activedescendant')).toBe(screen.getAllByRole('option')[0].id);
    });

    it('shows recently viewed maps first', () => {
        localStorage.setItem('izbb-map-recent', JSON.stringify(['wizmirnet']));
        render(<MapSwitcher open onClose={vi.fn()} onSelectMap={vi.fn()}/>);
        const recent = screen.getByRole('group', {name: 'Son görüntülenenler'});
        expect(within(recent).getByRole('option', {name: /WiZmirNET/i})).toBeTruthy();
    });

    it('filters, moves with arrow keys and opens the active map with Enter', () => {
        const onSelectMap = vi.fn();
        const onClose = vi.fn();
        render(<MapSwitcher open onClose={onClose} onSelectMap={onSelectMap}/>);
        const input = screen.getByRole('combobox', {name: 'Harita ara'});
        fireEvent.change(input, {target: {value: 'eczane'}});
        const options = screen.getAllByRole('option');
        expect(options.length).toBeGreaterThanOrEqual(2);
        fireEvent.keyDown(input, {key: 'ArrowDown'});
        expect(options[1].getAttribute('aria-selected')).toBe('true');
        fireEvent.keyDown(input, {key: 'Enter'});
        expect(onClose).toHaveBeenCalled();
        expect(onSelectMap).toHaveBeenCalledTimes(1);
        const chosen = mapRegistry.find((map) => map.id === onSelectMap.mock.calls[0][0]);
        expect(options[1].textContent).toContain(chosen?.title);
    });

    it('announces when nothing matches', () => {
        render(<MapSwitcher open onClose={vi.fn()} onSelectMap={vi.fn()}/>);
        fireEvent.change(screen.getByRole('combobox', {name: 'Harita ara'}), {target: {value: 'zzzqqq'}});
        expect(screen.queryAllByRole('option')).toHaveLength(0);
        expect(screen.getByRole('status').textContent).toContain('eşleşen harita yok');
    });

    it('does not reopen the active map', () => {
        const onSelectMap = vi.fn();
        render(<MapSwitcher open onClose={vi.fn()} onSelectMap={onSelectMap} activeMapId="otoparklar"/>);
        fireEvent.change(screen.getByRole('combobox', {name: 'Harita ara'}), {target: {value: 'otopark'}});
        const current = screen.getAllByRole('option').find((option) => option.getAttribute('aria-current') === 'page');
        expect(current).toBeTruthy();
        fireEvent.click(current!);
        expect(onSelectMap).not.toHaveBeenCalled();
    });

    it('opens on Ctrl+K and Cmd+K, closes on Escape', () => {
        render(<ShortcutHarness onSelectMap={vi.fn()}/>);
        fireEvent.keyDown(window, {key: 'k', ctrlKey: true});
        expect(screen.getByRole('dialog', {name: 'Harita değiştir'})).toBeTruthy();
        fireEvent.keyDown(document, {key: 'Escape'});
        expect(screen.queryByRole('dialog')).toBeNull();
        fireEvent.keyDown(window, {key: 'K', metaKey: true});
        expect(screen.getByRole('dialog')).toBeTruthy();
    });
});

describe('isMapSwitcherShortcut', () => {
    it('accepts Ctrl/Cmd+K only', () => {
        const base = {key: 'k', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false};
        expect(isMapSwitcherShortcut({...base, ctrlKey: true})).toBe(true);
        expect(isMapSwitcherShortcut({...base, metaKey: true})).toBe(true);
        expect(isMapSwitcherShortcut(base)).toBe(false);
        expect(isMapSwitcherShortcut({...base, ctrlKey: true, shiftKey: true})).toBe(false);
        expect(isMapSwitcherShortcut({...base, key: 'j', ctrlKey: true})).toBe(false);
    });
});

describe('NavRail', () => {
    it('exposes labelled destinations and the panel toggle state', () => {
        const handlers = {
            onToggleSidebar: vi.fn(),
            onBackToHome: vi.fn(),
            onOpenMapSwitcher: vi.fn(),
            onOpenCkanDiscovery: vi.fn(),
            onOpenPlatformHub: vi.fn(),
            onOpenDistrictComparison: vi.fn(),
            onOpenRoutePlanner: vi.fn(),
            onDownload: vi.fn(),
            onOpenDeveloperDocs: vi.fn(),
            onToggleTheme: vi.fn(),
            onToggleHighContrast: vi.fn(),
        };
        render(<NavRail isSidebarOpen isDarkMode={false} routeStopCount={2} activePanelView="route" {...handlers}/>);
        const nav = screen.getByRole('navigation', {name: 'Uygulama gezinmesi'});
        fireEvent.click(within(nav).getByRole('button', {name: 'Harita değiştir'}));
        expect(handlers.onOpenMapSwitcher).toHaveBeenCalled();
        const toggle = within(nav).getByRole('button', {name: 'Yan paneli daralt'});
        expect(toggle.getAttribute('aria-expanded')).toBe('true');
        fireEvent.click(toggle);
        expect(handlers.onToggleSidebar).toHaveBeenCalled();
        fireEvent.click(within(nav).getByRole('button', {name: 'Tüm haritalar'}));
        expect(handlers.onBackToHome).toHaveBeenCalled();
        const route = within(nav).getByRole('button', {name: 'Rota planlayıcı'});
        expect(route.textContent).toContain('2');
        expect(route.getAttribute('aria-pressed')).toBe('true');
        fireEvent.click(within(nav).getByRole('button', {name: 'İlçe karşılaştırma'}));
        expect(handlers.onOpenDistrictComparison).toHaveBeenCalled();
        fireEvent.click(within(nav).getByRole('button', {name: /^Platform merkezi/}));
        expect(handlers.onOpenPlatformHub).toHaveBeenCalled();
        expect(within(nav).getByRole('button', {name: 'Koyu temaya geç'})).toBeTruthy();
    });
});
