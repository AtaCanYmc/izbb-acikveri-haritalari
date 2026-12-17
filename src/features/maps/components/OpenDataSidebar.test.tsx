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
});
