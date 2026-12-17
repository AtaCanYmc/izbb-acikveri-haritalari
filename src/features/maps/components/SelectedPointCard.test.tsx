// @vitest-environment jsdom
import {afterEach, describe, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen} from '@testing-library/react';
import {SelectedPointCard} from './SelectedPointCard.tsx';
import type {MapPoint} from '../types/mapData.ts';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

const point: MapPoint = {
    id: 'muze-1',
    type: 'muzeler',
    title: 'Arkeoloji Müzesi',
    subtitle: 'Konak / Kültürpark',
    latitude: 38.4189,
    longitude: 27.1287,
    detailLines: ['Yol: Bilinmiyor', 'Kapı No: 4', 'Telefon: 0232 000 00 00'],
    badge: 'Konak',
    actions: [{id: 'route', label: 'Yol Tarifi', href: 'https://www.google.com/maps/dir/?api=1&destination=38.4189,27.1287', external: true}],
};

const renderCard = (onClose = vi.fn()) => {
    render(
        <SelectedPointCard
            point={point}
            onClose={onClose}
            category="Kültür"
            categoryColor="#7c3aed"
            sourceLabel="İzmir Açık Veri Portalı • Müzeler"
            sourceUrl="https://acikveri.bizizmir.com/dataset/muzeler"
            lastUpdatedAt={Date.UTC(2026, 11, 17, 9, 0)}
            dataSource="live"
        />,
    );
    return onClose;
};

describe('SelectedPointCard', () => {
    it('shows category, source, sync time and coordinates, and hides placeholder attributes', () => {
        renderCard();
        expect(screen.getByRole('heading', {name: 'Arkeoloji Müzesi'})).toBeTruthy();
        expect(screen.getByRole('complementary', {name: 'Arkeoloji Müzesi'})).toBeTruthy();
        expect(screen.getByText('Kültür')).toBeTruthy();
        expect(screen.getByText('Kapı No')).toBeTruthy();
        expect(screen.queryByText('Yol')).toBeNull();
        expect(screen.queryByText(/Bilinmiyor/)).toBeNull();
        expect(screen.getByRole('link', {name: /Müzeler/})).toBeTruthy();
        expect(screen.getByText(/2026 .*canlı/)).toBeTruthy();
        expect(screen.getByRole('button', {name: /Koordinatları kopyala: 38\.41890, 27\.12870/})).toBeTruthy();
    });

    it('renders as a bottom sheet on small screens', () => {
        const originalMatchMedia = window.matchMedia;
        window.matchMedia = ((query: string) => ({
            matches: false,
            media: query,
            addEventListener: () => {},
            removeEventListener: () => {},
        })) as unknown as typeof window.matchMedia;
        renderCard();
        window.matchMedia = originalMatchMedia;
        expect(screen.getByRole('region', {name: 'Seçili konum detayları'}).getAttribute('data-snap')).toBe('half');
    });

    it('closes on Escape, but not while a modal dialog is open or a field has focus', () => {
        const onClose = renderCard();

        const dialog = document.createElement('div');
        dialog.setAttribute('aria-modal', 'true');
        document.body.appendChild(dialog);
        fireEvent.keyDown(window, {key: 'Escape'});
        expect(onClose).not.toHaveBeenCalled();
        dialog.remove();

        const input = document.createElement('input');
        document.body.appendChild(input);
        fireEvent.keyDown(input, {key: 'Escape'});
        expect(onClose).not.toHaveBeenCalled();

        fireEvent.keyDown(window, {key: 'Escape'});
        expect(onClose).toHaveBeenCalledTimes(1);
    });
});
