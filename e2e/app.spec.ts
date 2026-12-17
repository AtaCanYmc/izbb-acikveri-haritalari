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

test.describe('Map state and legend', () => {
    const routePharmacies = (page: import('@playwright/test').Page) => page.route('**/api/ibb/nobetcieczaneler**', (route) => route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockPharmacies),
    }));

    test('writes the camera to the URL and restores it on reload', async ({page}) => {
        await routePharmacies(page);
        await page.goto('/?map=nobetci-eczaneler');
        await expect(page.locator('.km-marker').first()).toBeVisible();
        await expect(page).toHaveURL(/lat=\d+\.\d{5}&lng=\d+\.\d{5}&z=\d+/);

        await page.getByRole('group', {name: 'Harita kontrolleri'}).getByRole('button', {name: 'Yakınlaştır'}).click();
        await expect(page).toHaveURL(/z=\d+/);
        const shared = new URL(page.url());
        const zoom = shared.searchParams.get('z');

        await page.goto(shared.pathname + shared.search);
        await expect(page.locator('.km-marker').first()).toBeVisible();
        // The fit-to-data step is skipped, so the shared camera survives the reload.
        await page.waitForTimeout(600);
        const reloaded = new URL(page.url());
        expect(reloaded.searchParams.get('z')).toBe(zoom);
        expect(reloaded.searchParams.get('lat')).toBe(shared.searchParams.get('lat'));
        expect(reloaded.searchParams.get('lng')).toBe(shared.searchParams.get('lng'));
    });

    test('shows a legend for the active layer and its overlays', async ({page}) => {
        await routePharmacies(page);
        await page.goto('/?map=nobetci-eczaneler&heat=1');
        const toggle = page.getByRole('button', {name: 'Gösterge'});
        await expect(toggle).toHaveAttribute('aria-expanded', 'true');
        const legend = page.getByRole('list', {name: 'Harita göstergesi'});
        await expect(legend).toContainText('Nöbetçi Eczaneler');
        await expect(legend).toContainText('Seçili konum');
        await expect(legend).toContainText('Yoğunluk');
        await toggle.click();
        await expect(legend).toBeHidden();
    });

    test('vector view keeps its map when the theme changes', async ({page}) => {
        const workerErrors: string[] = [];
        page.on('console', (message) => {
            if (message.type() === 'error' && /worker/i.test(message.text())) workerErrors.push(message.text());
        });
        await routePharmacies(page);
        // Minimal offline style; the real tile styles are not reachable in CI.
        await page.route('**/tiles.openfreemap.org/styles/**', (route) => route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#dde3ea'}}]}),
        }));

        await page.goto('/?map=nobetci-eczaneler');
        await switchToVector(page);
        const vector = page.getByRole('region', {name: 'Vektör harita görünümü (MapLibre GL)'});
        await expect(vector.locator('canvas')).toBeVisible();
        await expect(page).toHaveURL(/lat=/);

        await vector.locator('canvas').evaluate((canvas) => {
            (canvas as HTMLCanvasElement & {__keep?: boolean}).__keep = true;
        });
        await page.getByRole('navigation', {name: 'Uygulama gezinmesi'}).getByRole('button', {name: /temaya geç/}).click();
        await page.waitForTimeout(300);
        const kept = await vector.locator('canvas').evaluate((canvas) => Boolean((canvas as HTMLCanvasElement & {__keep?: boolean}).__keep));
        expect(kept).toBe(true);
        // MapLibre's worker must load from the bundle, or no data layer is drawn.
        await page.waitForTimeout(1000);
        expect(workerErrors).toEqual([]);
    });
});

/** Switches the map to the MapLibre engine through the layers popover. */
const switchToVector = async (page: import('@playwright/test').Page) => {
    await page.getByRole('button', {name: /^Katmanlar/}).click();
    const layers = page.getByRole('group', {name: 'Harita katmanları'});
    // The radio is visually hidden inside its card; click the card, as a user does.
    await layers.getByText('Vektör', {exact: true}).click();
    await expect(layers.getByRole('radio', {name: /Vektör/})).toBeChecked();
    await page.keyboard.press('Escape');
};

test('layers popover switches overlays and closes back to its button', async ({page}) => {
    await page.route('**/api/ibb/nobetcieczaneler**', (route) => route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockPharmacies),
    }));
    await page.goto('/?map=nobetci-eczaneler');
    const button = page.getByRole('button', {name: /^Katmanlar/});
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    const layers = page.getByRole('group', {name: 'Harita katmanları'});
    await expect(layers.getByRole('radio', {name: /Raster/})).toBeChecked();
    await layers.getByRole('switch', {name: /Isı haritası/}).check();
    await expect(page).toHaveURL(/heat=1/);
    await expect(page.getByRole('list', {name: 'Harita göstergesi'})).toContainText('Yoğunluk');
    // Without a location the nearby switch explains why it is off.
    await expect(layers.getByRole('switch', {name: /Yakınımdakiler/})).toBeDisabled();

    await page.keyboard.press('Escape');
    await expect(layers).toBeHidden();
    await expect(button).toBeFocused();
    await expect(button).toContainText('1');

    // A click on the map closes it too.
    await button.click();
    await page.mouse.click(900, 300);
    await expect(layers).toBeHidden();
});

test('plans a route in the side panel instead of a dialog', async ({page}) => {
    await page.route('**/api/ibb/nobetcieczaneler**', (route) => route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockPharmacies),
    }));
    await page.goto('/?map=nobetci-eczaneler');
    const sidebar = page.getByRole('complementary', {name: 'Harita kontrol paneli'});
    await sidebar.getByRole('button', {name: 'Konak Nöbetçi Eczanesi: rotaya ekle'}).click();
    await sidebar.getByRole('button', {name: 'Bornova Nöbetçi Eczanesi: rotaya ekle'}).click();
    await expect(sidebar.getByRole('button', {name: 'Konak Nöbetçi Eczanesi: rotadan çıkar'})).toHaveAttribute('aria-pressed', 'true');

    await sidebar.getByRole('button', {name: 'Rota (2)'}).click();
    const planner = sidebar.getByRole('region', {name: 'Rota planlayıcı'});
    await expect(planner.getByRole('list', {name: 'Rota durakları'}).getByRole('listitem')).toHaveCount(2);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('list', {name: 'Harita göstergesi'})).toContainText('Çok duraklı rota');

    await planner.getByRole('button', {name: 'Konak Nöbetçi Eczanesi durağını kaldır'}).click();
    await expect(planner.getByRole('list', {name: 'Rota durakları'}).getByRole('listitem')).toHaveCount(1);

    // The rail opens the same view; the back button returns to the list.
    await planner.getByRole('button', {name: 'Listeye dön'}).click();
    await expect(sidebar.getByRole('status')).toContainText('lokasyon');
    const rail = page.getByRole('navigation', {name: 'Uygulama gezinmesi'});
    await rail.getByRole('button', {name: 'İlçe karşılaştırma'}).click();
    await expect(sidebar.getByRole('table', {name: 'İlçe karşılaştırması'})).toContainText('Bornova');
    await expect(rail.getByRole('button', {name: 'İlçe karşılaştırma'})).toHaveAttribute('aria-pressed', 'true');
});

/** Pixels close to the user-position blue (#2563eb) in a screenshot of the element. */
const countUserDotPixels = async (page: import('@playwright/test').Page, element: import('@playwright/test').Locator) => {
    const png = (await element.screenshot()).toString('base64');
    return page.evaluate(async (data) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext('2d')!;
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
        let count = 0;
        for (let i = 0; i < pixels.length; i += 4) {
            if (Math.abs(pixels[i] - 37) < 25 && Math.abs(pixels[i + 1] - 99) < 25 && Math.abs(pixels[i + 2] - 235) < 25) count += 1;
        }
        return count;
    }, png);
};

test.describe('Vector overlays', () => {
    test.use({geolocation: {latitude: 38.4237, longitude: 27.1428}, permissions: ['geolocation']});

    test('draws heatmap, nearby radius and the user position without layer errors', async ({page}) => {
        const problems: string[] = [];
        page.on('pageerror', (error) => problems.push(error.message));
        page.on('console', (message) => {
            if ((message.type() === 'error' || message.type() === 'warning') && /katman|\blayer\b|\bsource\b/i.test(message.text())) {
                problems.push(message.text());
            }
        });
        await page.route('**/api/ibb/nobetcieczaneler**', (route) => route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(mockPharmacies),
        }));
        await page.route('**/tiles.openfreemap.org/styles/**', (route) => route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#dde3ea'}}]}),
        }));

        await page.goto('/?map=nobetci-eczaneler&heat=1&nearby=1&radius=5');
        await switchToVector(page);
        const vector = page.getByRole('region', {name: 'Vektör harita görünümü (MapLibre GL)'});
        await expect(vector.locator('canvas')).toBeVisible();

        const legend = page.getByRole('list', {name: 'Harita göstergesi'});
        await expect(legend).toContainText('Yoğunluk');
        await expect(legend).toContainText('Yakınımda: 5 km');
        await expect(legend).toContainText('Konumunuz');

        // The shared control stack drives the MapLibre camera.
        await expect(page).toHaveURL(/z=/);
        const zoomBefore = Number(new URL(page.url()).searchParams.get('z'));
        await page.getByRole('group', {name: 'Harita kontrolleri'}).getByRole('button', {name: 'Yakınlaştır'}).click();
        await expect.poll(() => Number(new URL(page.url()).searchParams.get('z'))).toBeGreaterThan(zoomBefore);

        // The user position is drawn on the GL canvas, and drawn again after a style swap.
        await page.getByRole('group', {name: 'Harita kontrolleri'}).getByRole('button', {name: 'Konumuma git'}).click();
        await page.waitForTimeout(1200);
        expect(await countUserDotPixels(page, vector)).toBeGreaterThan(40);
        await page.getByRole('navigation', {name: 'Uygulama gezinmesi'}).getByRole('button', {name: /temaya geç/}).click();
        await page.waitForTimeout(1200);
        expect(await countUserDotPixels(page, vector)).toBeGreaterThan(40);
        expect(problems).toEqual([]);
    });
});

test('switching to the vector view right after load raises no page error', async ({page}) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    await page.route('**/api/ibb/nobetcieczaneler**', (route) => route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockPharmacies),
    }));
    await page.route('**/tiles.openfreemap.org/styles/**', (route) => route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#dde3ea'}}]}),
    }));
    await page.goto('/?map=nobetci-eczaneler');
    await expect(page.locator('.km-marker').first()).toBeVisible();
    await switchToVector(page);
    await expect(page.locator('.maplibregl-canvas')).toBeVisible();
    await page.waitForTimeout(800);
    expect(errors).toEqual([]);
});
