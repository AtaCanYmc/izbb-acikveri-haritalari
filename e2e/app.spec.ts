import {expect, test} from '@playwright/test';

const mockPharmacies = [
    {
        Adi: 'Konak Nöbetçi Eczanesi',
        Adres: 'Atatürk Cad. No:12',
        Bolge: 'Konak',
        BolgeAciklama: 'Merkez',
        Telefon: '0232 444 11 22',
        Tarih: '2026-12-17T00:00:00',
        LokasyonX: '38.4189',
        LokasyonY: '27.1287',
    },
    {
        Adi: 'Bornova Nöbetçi Eczanesi',
        Adres: 'Kazımdirik Mah. No:5',
        Bolge: 'Bornova',
        BolgeAciklama: 'Üniversite',
        Telefon: '0232 333 22 11',
        Tarih: '2026-12-17T00:00:00',
        LokasyonX: '38.4622',
        LokasyonY: '27.2165',
    },
];

test.describe('İzmir Açık Veri Haritaları E2E', () => {
    test('renders home catalog and navigates to a map with live filtered counts and URL state', async ({page}) => {
        await page.route('**/api/ibb/nobetcieczaneler**', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify(mockPharmacies),
            });
        });

        await page.goto('/');
        await expect(page.getByRole('heading', {level: 1})).toBeVisible();

        // Navigate directly with URL query params to verify URL-shareable filter state
        await page.goto('/?map=nobetci-eczaneler&q=Konak&heat=1');

        const sidebar = page.getByRole('complementary', {name: 'Harita kontrol paneli'});
        const statusRegion = sidebar.getByRole('status');
        await expect(statusRegion).toContainText('1 / 2 lokasyon');
        await expect(sidebar.getByText('Konak Nöbetçi Eczanesi')).toBeVisible();
        await expect(sidebar.getByText('CC BY 4.0')).toBeVisible();

        // Clearing search updates URL and restores both pharmacies
        const searchInput = sidebar.getByRole('searchbox');
        await searchInput.fill('');
        await expect(statusRegion).toContainText('2 lokasyon bulundu');
        await expect(page).not.toHaveURL(/q=Konak/);
    });

    test('supports keyboard navigation and accessible landmarks in map sidebar', async ({page}) => {
        await page.route('**/api/ibb/nobetcieczaneler**', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify(mockPharmacies),
            });
        });

        await page.goto('/?map=nobetci-eczaneler');
        const sidebar = page.getByRole('complementary', {name: 'Harita kontrol paneli'});
        await expect(sidebar).toBeVisible();
        const listbox = sidebar.getByRole('listbox');
        await expect(listbox).toBeVisible();

        const firstOption = listbox.getByRole('option').first();
        await firstOption.focus();
        await page.keyboard.press('ArrowDown');
        await page.keyboard.press('Enter');
        await expect(listbox.getByRole('option').nth(1)).toHaveAttribute('aria-selected', 'true');
    });
});

test.describe('Map workspace states', () => {
    test('shows a map-level error with retry when the dataset cannot be loaded', async ({page}) => {
        await page.route('**/api/ibb/nobetcieczaneler**', (route) => route.fulfill({status: 503, body: 'unavailable'}));

        await page.goto('/?map=nobetci-eczaneler');
        const mapError = page.getByRole('main').getByRole('alert').filter({hasText: 'Harita verileri yüklenemedi'});
        await expect(mapError).toBeVisible({timeout: 30_000});
        await expect(mapError.getByRole('button', {name: 'Tekrar dene'})).toBeVisible();
    });

    test('renders labelled markers and a grouped map control stack', async ({page}) => {
        await page.route('**/api/ibb/nobetcieczaneler**', (route) => route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(mockPharmacies),
        }));

        await page.goto('/?map=nobetci-eczaneler');
        const controls = page.getByRole('group', {name: 'Harita kontrolleri'});
        await expect(controls.getByRole('button', {name: 'Yakınlaştır'})).toBeVisible();
        await expect(controls.getByRole('button', {name: 'Konumuma git'})).toBeVisible();
        await expect(page.locator('.km-marker[title="Konak Nöbetçi Eczanesi"]')).toBeVisible();
    });
});

test.describe('Mobile map-first layout', () => {
    test.use({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true});

    test('opens on the map and shows feature details in a bottom sheet', async ({page}) => {
        await page.route('**/api/ibb/nobetcieczaneler**', (route) => route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(mockPharmacies),
        }));

        await page.goto('/?map=nobetci-eczaneler');
        const marker = page.locator('.km-marker[title="Konak Nöbetçi Eczanesi"]');
        await expect(marker).toBeVisible();
        await expect(page.getByRole('complementary', {name: 'Harita kontrol paneli'})).not.toBeInViewport();

        await marker.click();
        const sheet = page.getByRole('region', {name: 'Seçili konum detayları'});
        await expect(sheet).toBeVisible();
        await expect(sheet.getByRole('heading', {name: 'Konak Nöbetçi Eczanesi'})).toBeVisible();
        await expect(sheet).toHaveAttribute('data-snap', 'half');

        await sheet.getByRole('button', {name: 'Detayları tam ekran aç'}).press('Enter');
        await expect(sheet).toHaveAttribute('data-snap', 'full');
    });
});

test.describe('App shell', () => {
    test('switches maps with Ctrl+K and lists the map under recently viewed', async ({page}) => {
        await page.route('**/api/ibb/nobetcieczaneler**', (route) => route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(mockPharmacies),
        }));

        await page.goto('/?map=nobetci-eczaneler');
        const rail = page.getByRole('navigation', {name: 'Uygulama gezinmesi'});
        await expect(rail).toBeVisible();
        await expect(rail.getByRole('button', {name: 'Yan paneli daralt'})).toHaveAttribute('aria-expanded', 'true');

        await page.keyboard.press('ControlOrMeta+k');
        const switcher = page.getByRole('dialog', {name: 'Harita değiştir'});
        await expect(switcher).toBeVisible();
        const input = switcher.getByRole('combobox', {name: 'Harita ara'});
        await expect(input).toBeFocused();
        await expect(switcher.getByRole('group', {name: 'Son görüntülenenler'})).toContainText('Nöbetçi Eczaneler');

        await input.fill('wizmir');
        await input.press('Enter');
        await expect(switcher).toBeHidden();
        await expect(page).toHaveURL(/map=wizmirnet/);

        await rail.getByRole('button', {name: 'Tüm haritalar'}).click();
        const recent = page.getByRole('navigation', {name: 'Son görüntülenen haritalar'});
        await expect(recent.getByRole('button').first()).toHaveText(/WiZmirNET/i);
    });
});

test.describe('Dataset explorer', () => {
    test('opens dataset information from the panel and hands off to export', async ({page}) => {
        await page.route('**/api/ibb/nobetcieczaneler**', (route) => route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(mockPharmacies),
        }));

        await page.goto('/?map=nobetci-eczaneler');
        const sidebar = page.getByRole('complementary', {name: 'Harita kontrol paneli'});
        await expect(sidebar.getByRole('status')).toContainText('2 lokasyon bulundu');

        const opener = sidebar.getByRole('button', {name: 'Veri seti bilgisi'});
        await opener.click();
        const info = page.getByRole('dialog', {name: 'Veri seti bilgisi'});
        await expect(info).toBeVisible();
        await expect(info).toContainText('CC BY 4.0');
        await expect(info).toContainText('Canlı veri');
        await expect(info).toContainText('Geçerli kayıt oranı');

        await page.keyboard.press('Escape');
        await expect(info).toBeHidden();
        await expect(opener).toBeFocused();

        await opener.click();
        await info.getByRole('button', {name: 'Dışa aktar'}).click();
        await expect(page.getByRole('dialog', {name: 'Veri Dışa Aktarımı'})).toBeVisible();
    });
});
