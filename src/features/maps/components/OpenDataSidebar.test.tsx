// @vitest-environment jsdom
import {afterEach, describe, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen, within} from '@testing-library/react';
import {OpenDataSidebar} from './OpenDataSidebar.tsx';
import type {MapDefinition, MapPoint} from '../types/mapData.ts';
import {DEFAULT_MAP_FILTERS} from '../utils/filterUtils.ts';

const mockMapDef: MapDefinition = {
    id: 'hastaneler',
    title: 'Hastaneler',
    category: 'Sağlık',
    description: 'İzmir hastaneleri',
    searchPlaceholder: 'Hastane ara...',
    emptyStateTitle: 'Hastane bulunamadı',
    emptyStateDescription: 'Aramayı temizleyin.',
    sourceLabel: 'İzmir Açık Veri Portalı • Hastaneler',
    sourceUrl: 'https://acikveri.bizizmir.com/dataset/hastaneler',
    loadPoints: async () => [],
};

const mockPoints: MapPoint[] = [
    {
        id: 'h-1',
        type: 'hastane',
        title: 'Ege Üniversitesi Hastanesi',
        subtitle: 'Bornova / Kazımdirik',
        latitude: 38.4586,
        longitude: 27.2116,
        district: 'Bornova',
        neighborhood: 'Kazımdirik',
        badge: 'Bornova',
        detailLines: [],
        actions: [{id: 'route', label: 'Yol Tarifi', href: 'https://maps.google.com', external: true}],
    },
    {
        id: 'h-2',
        type: 'hastane',
        title: 'Alsancak Devlet Hastanesi',
        subtitle: 'Konak / Alsancak',
        latitude: 38.4361,
        longitude: 27.1419,
        district: 'Konak',
        neighborhood: 'Alsancak',
        badge: 'Konak',
        detailLines: [],
        actions: [{id: 'route', label: 'Yol Tarifi', href: 'https://maps.google.com', external: true}],
    },
];

describe('OpenDataSidebar (interactive component & accessibility)', () => {
    afterEach(() => {
        cleanup();
    });

    it('renders live count status region, freshness badge, CC BY 4.0 attribution, and district filter', () => {
        const onUpdateFilters = vi.fn();
        render(
            <OpenDataSidebar
                mapDefinition={mockMapDef}
                activeMapId="hastaneler"
                points={mockPoints}
                totalCount={5}
                selectedPoint={mockPoints[0]}
                searchTerm=""
                filters={DEFAULT_MAP_FILTERS}
                filterOptions={{districts: ['Bornova', 'Konak'], neighborhoods: ['Alsancak', 'Kazımdirik'], badges: ['Bornova', 'Konak']}}
                hasFiltersActive={false}
                districtDensity={[{district: 'Bornova', count: 1, percentage: 50}]}
                onMapChange={vi.fn()}
                onSearchChange={vi.fn()}
                onUpdateFilters={onUpdateFilters}
                onSelectPoint={vi.fn()}
                loading={false}
                isSidebarOpen={true}
                isDarkMode={false}
                onToggleTheme={vi.fn()}
                onDownload={vi.fn()}
                onOpenDeveloperDocs={vi.fn()}
                dataSource="live"
                lastUpdatedAt={Date.now()}
            />,
        );

        const statusRegion = screen.getByRole('status');
        expect(statusRegion.getAttribute('aria-live')).toBe('polite');
        expect(statusRegion.textContent).toContain('2 / 5 lokasyon');
        expect(screen.getByText('Canlı Veri')).toBeTruthy();
        expect(screen.getByText('CC BY 4.0')).toBeTruthy();

        // Open filter panel and select district
        fireEvent.click(screen.getByRole('button', {name: /Filtreler/i}));
        const districtSelect = screen.getByLabelText('İlçe filtresi');
        fireEvent.change(districtSelect, {target: {value: 'Konak'}});
        expect(onUpdateFilters).toHaveBeenCalledWith({district: 'Konak'});
    });

    it('supports keyboard navigation (ArrowDown + Enter) in marker listbox', () => {
        const onSelectPoint = vi.fn();
        render(
            <OpenDataSidebar
                mapDefinition={mockMapDef}
                activeMapId="hastaneler"
                points={mockPoints}
                selectedPoint={null}
                searchTerm=""
                onMapChange={vi.fn()}
                onSearchChange={vi.fn()}
                onSelectPoint={onSelectPoint}
                loading={false}
                isSidebarOpen={true}
                isDarkMode={false}
                onToggleTheme={vi.fn()}
                onDownload={vi.fn()}
                onOpenDeveloperDocs={vi.fn()}
            />,
        );

        const listbox = screen.getByRole('listbox');
        fireEvent.keyDown(listbox, {key: 'ArrowDown'});
        const options = within(listbox).getAllByRole('option');
        fireEvent.keyDown(options[1], {key: 'Enter'});
        expect(onSelectPoint).toHaveBeenCalledWith(mockPoints[1]);
    });

    it('renders explicit error state and triggers reload on Retry click', () => {
        const onReloadData = vi.fn();
        render(
            <OpenDataSidebar
                mapDefinition={mockMapDef}
                activeMapId="hastaneler"
                points={[]}
                selectedPoint={null}
                searchTerm=""
                onMapChange={vi.fn()}
                onSearchChange={vi.fn()}
                onSelectPoint={vi.fn()}
                loading={false}
                isSidebarOpen={true}
                isDarkMode={false}
                onToggleTheme={vi.fn()}
                onDownload={vi.fn()}
                onOpenDeveloperDocs={vi.fn()}
                dataSource="error"
                errorMessage="API zaman aşımı"
                onReloadData={onReloadData}
            />,
        );

        expect(screen.getByText('Veriler yüklenemedi')).toBeTruthy();
        expect(screen.getByText('API zaman aşımı')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', {name: /Tekrar Dene/i}));
        expect(onReloadData).toHaveBeenCalledTimes(1);
    });

    const renderWithTools = (overrides: Partial<Parameters<typeof OpenDataSidebar>[0]> = {}) => {
        const props = {
            onChangePanelView: vi.fn(),
            onUpdateRouteStops: vi.fn(),
            onSelectPoint: vi.fn(),
            onUpdateFilters: vi.fn(),
        };
        render(
            <OpenDataSidebar
                mapDefinition={mockMapDef}
                activeMapId="hastaneler"
                points={mockPoints}
                selectedPoint={null}
                searchTerm=""
                filters={DEFAULT_MAP_FILTERS}
                filterOptions={{districts: ['Bornova', 'Konak'], neighborhoods: [], badges: []}}
                districtDensity={[{district: 'Bornova', count: 1, percentage: 50}, {district: 'Konak', count: 1, percentage: 50}]}
                onMapChange={vi.fn()}
                onSearchChange={vi.fn()}
                loading={false}
                isSidebarOpen={true}
                isDarkMode={false}
                onToggleTheme={vi.fn()}
                onDownload={vi.fn()}
                onOpenDeveloperDocs={vi.fn()}
                {...props}
                {...overrides}
            />,
        );
        return props;
    };

    it('opens the route planner and district comparison from the toolbar', () => {
        const props = renderWithTools({routeStopIds: new Set(['h-1'])});
        fireEvent.click(screen.getByRole('button', {name: 'Rota (1)'}));
        expect(props.onChangePanelView).toHaveBeenCalledWith('route');
        fireEvent.click(screen.getByRole('button', {name: 'Yoğunluk'}));
        fireEvent.click(screen.getByRole('button', {name: /ilçe karşılaştırması/}));
        expect(props.onChangePanelView).toHaveBeenCalledWith('districts');
    });

    it('shows the route planner in place of the list and edits the stops', async () => {
        const props = renderWithTools({panelView: 'route', routeStops: mockPoints});
        const view = screen.getByRole('region', {name: 'Rota planlayıcı'});
        expect(document.activeElement).toBe(within(view).getByRole('heading', {name: 'Rota planlayıcı'}));
        expect(screen.queryByRole('status')).toBeNull();
        const stops = await within(view).findByRole('list', {name: 'Rota durakları'});
        expect(within(stops).getAllByRole('listitem')).toHaveLength(2);
        expect(within(view).getByRole('link', {name: /Google Maps/})).toBeTruthy();

        fireEvent.click(within(view).getByRole('button', {name: 'Alsancak Devlet Hastanesi durağını yukarı taşı'}));
        expect(props.onUpdateRouteStops).toHaveBeenLastCalledWith([mockPoints[1], mockPoints[0]]);
        fireEvent.click(within(view).getByRole('button', {name: 'Ege Üniversitesi Hastanesi durağını kaldır'}));
        expect(props.onUpdateRouteStops).toHaveBeenLastCalledWith([mockPoints[1]]);
        fireEvent.click(within(view).getByRole('button', {name: 'Alsancak Devlet Hastanesi'}));
        expect(props.onSelectPoint).toHaveBeenCalledWith(mockPoints[1]);

        fireEvent.click(within(view).getByRole('button', {name: 'Listeye dön'}));
        expect(props.onChangePanelView).toHaveBeenCalledWith('list');
    });

    it('explains an empty route instead of showing an empty list', async () => {
        renderWithTools({panelView: 'route', routeStops: []});
        expect(await screen.findByText('Henüz durak yok')).toBeTruthy();
        expect(screen.queryByRole('button', {name: 'Rotayı temizle'})).toBeNull();
    });

    it('compares districts with population and sorts by rate', async () => {
        renderWithTools({panelView: 'districts'});
        const view = screen.getByRole('region', {name: 'İlçe karşılaştırma'});
        const table = await within(view).findByRole('table', {name: 'İlçe karşılaştırması'});
        const rowHeaders = within(table).getAllByRole('rowheader').map((cell) => cell.textContent);
        expect(rowHeaders.some((text) => text?.startsWith('Bornova'))).toBe(true);
        expect(rowHeaders.some((text) => text?.startsWith('Konak'))).toBe(true);
        const byRate = within(view).getByRole('radio', {name: '100 bin kişiye'});
        fireEvent.click(byRate);
        expect(byRate.getAttribute('aria-checked')).toBe('true');
    });
});
