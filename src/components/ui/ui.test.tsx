// @vitest-environment jsdom
import {afterEach, describe, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen} from '@testing-library/react';
import {useState} from 'react';
import {Chip, Dialog, EmptyState, ErrorState, IconButton} from './index.ts';

afterEach(() => cleanup());

const DialogHarness = ({onClose}: { onClose?: () => void }) => {
    const [open, setOpen] = useState(false);
    return (
        <>
            <button type="button" onClick={() => setOpen(true)}>Aç</button>
            <Dialog
                open={open}
                onClose={() => {
                    onClose?.();
                    setOpen(false);
                }}
                title="Veri indir"
                description="Biçim seçin"
            >
                <button type="button">CSV</button>
                <button type="button">GeoJSON</button>
            </Dialog>
        </>
    );
};

describe('ui primitives', () => {
    it('IconButton exposes its label as the accessible name', () => {
        render(<IconButton label="Konumuma git" icon={<span>i</span>}/>);
        expect(screen.getByRole('button', {name: 'Konumuma git'})).toBeTruthy();
    });

    it('Chip reports pressed state only when it is a toggle', () => {
        const {rerender} = render(<Chip>Filtre</Chip>);
        expect(screen.getByRole('button').getAttribute('aria-pressed')).toBeNull();
        rerender(<Chip pressed>Filtre</Chip>);
        expect(screen.getByRole('button').getAttribute('aria-pressed')).toBe('true');
    });

    it('EmptyState and ErrorState use status and alert roles', () => {
        render(<><EmptyState title="Sonuç yok"/><ErrorState title="Veri alınamadı"/></>);
        expect(screen.getByRole('status').textContent).toContain('Sonuç yok');
        expect(screen.getByRole('alert').textContent).toContain('Veri alınamadı');
    });

    it('Dialog is labelled, focuses inside, traps Tab and returns focus on Escape', () => {
        const onClose = vi.fn();
        render(<DialogHarness onClose={onClose}/>);
        const opener = screen.getByRole('button', {name: 'Aç'});
        opener.focus();
        fireEvent.click(opener);

        const dialog = screen.getByRole('dialog', {name: 'Veri indir'});
        expect(dialog.getAttribute('aria-modal')).toBe('true');
        expect(dialog.contains(document.activeElement)).toBe(true);

        const last = screen.getByRole('button', {name: 'GeoJSON'});
        last.focus();
        fireEvent.keyDown(document, {key: 'Tab'});
        expect(document.activeElement).toBe(screen.getByRole('button', {name: 'Kapat'}));

        fireEvent.keyDown(document, {key: 'Tab', shiftKey: true});
        expect(document.activeElement).toBe(last);

        fireEvent.keyDown(document, {key: 'Escape'});
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(document.activeElement).toBe(opener);
    });

    it('Dialog closes when the backdrop is clicked', () => {
        render(<DialogHarness/>);
        fireEvent.click(screen.getByRole('button', {name: 'Aç'}));
        fireEvent.click(screen.getByTestId('dialog-backdrop'));
        expect(screen.queryByRole('dialog')).toBeNull();
    });
});

describe('Sheet', () => {
    it('cycles snap points from the keyboard', async () => {
        const {Sheet} = await import('./Sheet.tsx');
        render(<Sheet label="Detaylar" initialSnap="peek"><p>İçerik</p></Sheet>);
        const region = screen.getByRole('region', {name: 'Detaylar'});
        const handle = screen.getByRole('button', {name: 'Detayları genişlet'});
        expect(handle.getAttribute('aria-expanded')).toBe('false');

        fireEvent.keyDown(handle, {key: 'ArrowUp'});
        expect(region.getAttribute('data-snap')).toBe('half');
        fireEvent.keyDown(handle, {key: 'ArrowUp'});
        expect(region.getAttribute('data-snap')).toBe('full');
        fireEvent.keyDown(handle, {key: 'ArrowDown'});
        expect(region.getAttribute('data-snap')).toBe('half');
        fireEvent.click(handle, {detail: 0});
        expect(region.getAttribute('data-snap')).toBe('full');
    });
});
