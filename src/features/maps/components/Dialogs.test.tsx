// @vitest-environment jsdom
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen, waitFor, within} from '@testing-library/react';
import {mapRegistry} from '../config/mapRegistry.ts';
import type {MapPoint} from '../types/mapData.ts';
import {recordDatasetHealth, clearDatasetHealthStore} from '../services/dataHealth.ts';
import {writeCachedMapPoints} from '../utils/offlineCache.ts';
import {DatasetInfoDialog} from './DatasetInfoDialog.tsx';
import {DownloadModal} from './DownloadModal.tsx';
import {PlatformHubModal} from './PlatformHubModal.tsx';
import {CkanDiscoveryModal} from './CkanDiscoveryModal.tsx';
import {DeveloperDocsModal} from '../../../components/DeveloperDocsModal.tsx';

vi.mock('../services/ckanDiscovery.ts', () => ({
    searchCkanDatasets: vi.fn(async () => ({
        totalCount: 1,
        datasets: [{id: 'd1', title: 'Bisiklet Yolları', notes: 'Şehir içi bisiklet ağı', organization: 'İzBB', formats: ['CSV', 'GeoJSON'], portalUrl: 'https://acikveri.bizizmir.com/dataset/bisiklet'}],
    })),
}));

const map = mapRegistry.find((m) => m.id === 'nobetci-eczaneler')!;
const points: MapPoint[] = [
    {id: 'a', type: 'eczane', title: 'Konak Eczanesi', latitude: 38.41, longitude: 27.12, detailLines: [], district: 'Konak'},
    {id: 'b', type: 'eczane', title: 'Bornova Eczanesi', latitude: 38.46, longitude: 27.21, detailLines: [], district: 'Bornova'},
] as MapPoint[];

beforeEach(() => {
    localStorage.clear();
    clearDatasetHealthStore();
});

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('DatasetInfoDialog', () => {
    const base = {
        onClose: vi.fn(),
        mapDefinition: map,
        totalCount: 120,
        visibleCount: 15,
        dataSource: 'live' as const,
        lastUpdatedAt: Date.now() - 5 * 60_000,
        onOpenDownload: vi.fn(),
    };

    it('shows source, licence, counts and freshness from real state', () => {
        render(<DatasetInfoDialog open {...base}/>);
        const dialog = screen.getByRole('dialog', {name: 'Veri seti bilgisi'});
        expect(within(dialog).getByText(map.sourceLabel)).toBeTruthy();
        expect(within(dialog).getByText('CC BY 4.0')).toBeTruthy();
        expect(within(dialog).getByText('120')).toBeTruthy();
        expect(within(dialog).getByText('15')).toBeTruthy();
        expect(within(dialog).getByText('Canlı veri')).toBeTruthy();
        expect(within(dialog).getByText(/5 dk önce/)).toBeTruthy();
        expect(within(dialog).getByText('Bu veri seti için doğrulama özeti henüz kaydedilmedi.')).toBeTruthy();
        expect(within(dialog).getByText('Yok')).toBeTruthy();
    });

    it('includes validation stats and the offline copy when they exist', () => {
        recordDatasetHealth(map.id, {rawCount: 125, validCount: 120, invalidSchemaCount: 1, invalidCoordCount: 4, duplicateCount: 0}, {source: 'live'});
        writeCachedMapPoints(map.id, points);
        render(<DatasetInfoDialog open {...base}/>);
        expect(screen.getByText('125')).toBeTruthy();
        expect(screen.getByText('%96')).toBeTruthy();
        expect(screen.getByText('4')).toBeTruthy();
        expect(screen.getByText(/^2 kayıt, /)).toBeTruthy();
    });

    it('closes before opening the download dialog', () => {
        const onClose = vi.fn();
        const onOpenDownload = vi.fn();
        render(<DatasetInfoDialog open {...base} onClose={onClose} onOpenDownload={onOpenDownload}/>);
        fireEvent.click(screen.getByRole('button', {name: 'Dışa aktar'}));
        expect(onClose).toHaveBeenCalled();
        expect(onOpenDownload).toHaveBeenCalled();
    });
});

describe('shared Dialog migration', () => {
    it('download dialog lists the five formats and closes on Escape', () => {
        const onClose = vi.fn();
        render(<DownloadModal isOpen onClose={onClose} mapTitle={map.title} mapPoints={points} onDownloadPNG={vi.fn(async () => {})}/>);
        const dialog = screen.getByRole('dialog', {name: 'Veri Dışa Aktarımı'});
        expect(dialog.getAttribute('aria-modal')).toBe('true');
        expect(within(dialog).getAllByRole('listitem')).toHaveLength(5);
        fireEvent.keyDown(document, {key: 'Escape'});
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('developer docs dialog has one labelled close button in the header', () => {
        const onClose = vi.fn();
        render(<DeveloperDocsModal isOpen onClose={onClose}/>);
        const dialog = screen.getByRole('dialog', {name: 'Geliştirici Dokümantasyonu'});
        fireEvent.click(within(dialog).getByRole('button', {name: 'Dokümantasyonu kapat'}));
        expect(onClose).toHaveBeenCalled();
    });

    it('CKAN dialog focuses the search and renders results', async () => {
        render(<CkanDiscoveryModal isOpen onClose={vi.fn()}/>);
        const input = screen.getByRole('searchbox', {name: 'CKAN veri seti ara'});
        expect(document.activeElement).toBe(input);
        await waitFor(() => expect(screen.getByRole('heading', {name: 'Bisiklet Yolları'})).toBeTruthy());
        expect(screen.getByText('GeoJSON')).toBeTruthy();
    });

    it('platform hub exposes tabs with arrow-key navigation', () => {
        render(
            <PlatformHubModal
                isOpen
                initialTab="districts"
                onClose={vi.fn()}
                mapDefinition={map}
                points={points}
                routeStops={[]}
                onUpdateRouteStops={vi.fn()}
                userLocation={null}
            />,
        );
        const tablist = screen.getByRole('tablist', {name: 'Platform araçları'});
        const selected = within(tablist).getByRole('tab', {selected: true});
        expect(selected.textContent).toContain('İlçe Karşılaştırma');
        expect(screen.getByRole('tabpanel').getAttribute('aria-labelledby')).toBe(selected.id);
        fireEvent.keyDown(selected, {key: 'ArrowLeft'});
        const health = within(tablist).getByRole('tab', {selected: true});
        expect(health.textContent).toContain('Veri Sağlığı');
        expect(document.activeElement).toBe(health);
        // Stays clear of the live-transit tab, which would call the network.
        fireEvent.keyDown(health, {key: 'ArrowRight'});
        fireEvent.keyDown(document.activeElement!, {key: 'ArrowRight'});
        expect(within(tablist).getByRole('tab', {selected: true}).textContent).toContain('Rota (0)');
    });
});
