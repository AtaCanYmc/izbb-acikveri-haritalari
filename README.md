<div align="center">
  <a href="https://github.com/AtaCanYmc/izbb-acikveri-haritalari">
    <img src="docs/images/logo.svg" alt="İzmir Açık Veri Haritaları Logo" width="160" height="160" />
  </a>
  <br />
  <br />
</div>

# İzmir Açık Veri Haritaları

İzmir Büyükşehir Belediyesi Açık Veri Portalı API servislerini kullanarak 42 belediye veri kümesini Leaflet tabanlı etkileşimli haritalar üzerinde görselleştiren web uygulaması.

Canlı uygulama: [izmirharitalari.atacanymc.com.tr](https://izmirharitalari.atacanymc.com.tr/)

[![CI](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/actions/workflows/quality.yml/badge.svg)](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/actions/workflows/quality.yml)
[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE.md)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61dafb.svg)](https://react.dev/)
[![PWA](https://img.shields.io/badge/PWA-Ready-orange.svg)](https://web.dev/progressive-web-apps/)
[![Demo Video](https://img.shields.io/badge/YouTube-Tan%C4%B1t%C4%B1m%20Videosu-red.svg)](https://www.youtube.com/watch?v=BnCiBaFpaWs)

<div align="center">
  <a href="https://www.youtube.com/watch?v=BnCiBaFpaWs">
    <img src="docs/images/banner-atlas.jpg" alt="İzmir Veri Atlası: Tanıtım Videosunu İzle" width="100%" />
  </a>
  <p><a href="https://www.youtube.com/watch?v=BnCiBaFpaWs">Tanıtım Videosunu YouTube üzerinden izleyin</a></p>
</div>

---

## İçindekiler

- [Sistem Mimarisi](#sistem-mimarisi)
- [Ekran Görüntüleri](#ekran-görüntüleri)
- [Harita Kapsamı ve Veri Kümeleri](#harita-kapsamı-ve-veri-kümeleri)
- [Teknik Özellikler](#teknik-özellikler)
- [Teknoloji Yığını](#teknoloji-yığını)
- [Kurulum ve Çalıştırma](#kurulum-ve-çalıştırma)
- [Ortam Değişkenleri](#ortam-değişkenleri)
- [Doğrulama ve Test](#doğrulama-ve-test)
- [CI/CD İş Akışı](#cicd-iş-akışı)
- [Veri Kaynağı ve Lisans](#veri-kaynağı-ve-lisans)
- [Katkıda Bulunma ve Yönetişim](#katkıda-bulunma-ve-yönetişim)

---

## Sistem Mimarisi

Uygulama, belediye açık veri servislerinden çekilen ham veriyi normalize ederek Leaflet işaretçi katmanlarına dönüştürür.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/system-architecture-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/images/system-architecture.svg" />
  <img src="docs/images/system-architecture.svg" alt="İzmir Açık Veri Haritaları Üç Katmanlı Sistem Mimarisi" width="100%" />
</picture>

### Dizin Yapısı

```text
.
├── .github/workflows/          # CI (quality), GitHub Pages deploy, release-please, auto-merge
├── docs/images/                # README görselleri, ekran görüntüleri ve logo
├── docs/DESIGN_SYSTEM.md       # Tasarım sistemi: token'lar, UI bileşenleri, işaretçi kuralları
├── public/                     # Statik varlıklar (CNAME, sitemap.xml, robots.txt, llms.txt, SVG, fonts/ Inter)
└── src/
    ├── components/             # Ortak bileşenler (SEOMetadata, PwaInstallPrompt, DeveloperDocsModal, footer)
    │   ├── map/                # mapIcons (kategori renkli işaretçiler, küme ikonları), markerGlyphs
    │   └── ui/                 # Tasarım sistemi bileşenleri (Button, IconButton, Chip, Badge, Dialog, Skeleton, Empty/ErrorState)
    ├── features/maps/
    │   ├── components/         # HomePage, OpenDataMap, OpenDataSidebar, SelectedPointCard, DownloadModal
    │   ├── config/             # mapRegistry.ts (42 katman tanımı)
    │   ├── hooks/              # useOpenDataMapPage, useLocationPermission, useMapQueryParam
    │   ├── pages/              # OpenDataMapPage.tsx
    │   ├── data/               # Data Layer barrel (API, Zod, adapters, loaders, CKAN, transit, dataHealth, cache)
    │   ├── domain/             # Business Layer barrel (filters, geospatial, districtComparison, routePlanner)
    │   ├── engines/            # Ortak MapEngine sözleşmesi (mapEngine, leafletMapEngine, mapLibreMapEngine)
    │   ├── services/           # izmirOpenDataClient, mapDataSchemas, mapDataAdapter, mapDataLoaders, ckanDiscovery, realtimeTransit, dataHealth
    │   ├── types/              # mapData.ts
    │   └── utils/              # categoryMeta, filterUtils, geospatial, loadErrorMessage, mapLinks, mapPerformance, mapPointBuilders, mapTileConfig, offlineCache, searchUtils, viewportBounds
    └── utils/                  # assetUtils.ts, dateUtils.ts, security.ts
```

---

## Ekran Görüntüleri

<div align="center">
  <img src="docs/images/open-data-showcase.jpg" alt="İzmir Açık Veri Harita Katmanları" width="48%" />
  &nbsp;
  <img src="docs/images/open-source-overview.jpg" alt="Açık Kaynak İzmir Harita Görünümü" width="48%" />
</div>

<br />

<div align="center">
  <img src="docs/images/home-page-example.png" alt="Ana Sayfa Görünümü" width="48%" />
  &nbsp;
  <img src="docs/images/eczane-map-example.png" alt="Nöbetçi Eczane Haritası Görünümü" width="48%" />
</div>

---

## Harita Kapsamı ve Veri Kümeleri

Uygulama toplam 42 bağımsız harita katmanını 8 ana kategoride sunar:

| Kategori | Katman Sayısı | Veri Kümeleri |
| --- | --- | --- |
| **Sağlık** | 5 | Nöbetçi Eczaneler, Tüm Eczaneler, Hastaneler, Aile Sağlığı Merkezleri, Veterinerlikler |
| **Ulaşım** | 6 | Otoparklar, Taksi Durakları, Tren Garları, Vapur İskeleleri, BİSİM Bisiklet İstasyonları, Otobüs Terminalleri |
| **Kültür ve Sanat** | 8 | Kütüphaneler, Kültür Merkezleri, Müzeler, Sinemalar, Tiyatrolar, Sergi Salonları, Senfoni Orkestrası, Opera ve Bale |
| **Tarihi Miras** | 7 | Antik Kentler, Antik Yapılar, Köşk ve Konaklar, Kule ve Heykeller, Tarihi Çarşı ve Hanlar, Tarihi Su Yapıları, Tarihi Yapılar |
| **Rekreasyon** | 6 | Plajlar, Hamamlar, Kaplıcalar, Fuar Alanları, Spor Salonları, Stadyumlar |
| **Eğitim** | 3 | Üniversiteler, Liseler, Anaokulları |
| **Kamu ve Hizmet** | 4 | Muhtarlıklar, İzBB Hizmet Noktaları, Semt Pazarları, İzmir Meydanları |
| **Altyapı ve Acil Durum** | 3 | WiZmirNET Ücretsiz İnternet Noktaları, Afet Toplanma Alanları, İtfaiye Grupları |

---

## Teknik Özellikler

- **Kategori Renkli İşaretçiler ve Gruplama:** Her veri türü için kategori renginde, tür simgeli işaretçiler (42 katmanın tamamı); seçili nokta için satır içi vurgu (ağdan görsel yüklenmez), klavye odağı ve erişilebilir başlıklar. Yoğun kümelerde `leaflet.markercluster` ve 2.000+ noktada WebWorker kümeleme.
- **Harita Kontrolleri ve Durumları:** Sağ kenarda tek kontrol grubu (yakınlaştır/uzaklaştır, tüm noktaları göster, konumuma git); harita ilk yüklemede veri kapsamına sığdırılır. Yükleniyor, hata (tekrar dene + kaynak bağlantısı) ve filtre sonucu boş durumları doğrudan harita üzerinde gösterilir.
- **Dinamik Karo Katmanı:** Açık ve koyu tema geçişine duyarlı CARTO raster karo entegrasyonu.
- **Kullanıcı Konumu:** Tarayıcı Geolocation API üzerinden koordinat tespiti; harita kullanıcı istediğinde konuma gider, izin yoksa bildirim gösterilir.
- **Gelişmiş Filtreleme ve URL Paylaşımı:** İlçe, mahalle, kategori/rozet ve harita görünüm alanına göre eş zamanlı çoklu filtreleme, anlık sonuç sayısı (`aria-live="polite"`) ve tek tıkla kopyalanabilir URL filtre durumu. Bağlantı, harita konumunu ve yakınlaştırmayı da taşır (`lat`, `lng`, `z`).
- **Coğrafi Analiz ve Yakınımdaki Hizmetler:** Ayarlanabilir yarıçapta (`1–25 km`) mesafe sıralamalı yakınımdaki hizmetler, etkileşimli Canvas ısı haritası, ilçe bazlı yoğunluk dağılımı ve iki nokta arası mesafe ölçümü.
- **CKAN Veri Kataloğu Keşfi:** `izmir-open-data-js` v2.4.0 CKAN API entegrasyonu ile İzmir Açık Veri Portalı veri setlerini uygulama içinden arama.
- **Veri Dışa Aktarma:** Seçili harita verilerini PNG ekran görüntüsü, GeoJSON, CSV, JSON veya tek dosyalık çevrimdışı HTML harita formatında indirme.
- **Veri Güvenilirliği ve GeoJSON Katmanı:** `izmir-open-data-js` v2.4.0 (`toGeoJSON`, `extractCoordinates`) ve Zod çalışma zamanı doğrulaması, `(0, 0)`/hatalı koordinat temizliği, mükerrer nokta ayıklama ve timeout/retry mekanizması.
- **Veri Güncelliği ve Atıf:** Her haritada canlı/önbellek/çevrimdışı kaynak göstergesi, son güncelleme zamanı, manuel yenileme ve veri seti bazlı **CC BY 4.0** kaynak bağlantısı.
- **Performans ve Mobil Optimizasyon:** İsteğe bağlı (`React.lazy`) harita ve dışa aktarım yüklemesi, WebWorker kümeleme ve mobil cihazlar için hafifletilmiş harita render ön ayarı.
- **Platform Merkezi (v2.0+):** Canlı **Veri Sağlığı Paneli** (geçerli kayıt oranı, elenen/hatalı koordinat, eskime süresi), **Açık Veri Analiz Merkezi**, **Canlı ESHOT & BİSİM** akışları ve kalıcı **Afet Çevrimdışı Paketi**.
- **Yan Panel Analiz Araçları:** TÜİK ilçe nüfus verileriyle **İlçe Karşılaştırma** ve nearest-neighbor optimizasyonlu **Çoklu Rota Planlayıcı**, harita görünür kalırken yan panelin içinde açılır.
- **Ortak `MapEngine` Mimarisi (Leaflet & MapLibre GL):** Standart haritalar için **Leaflet 1.9** (WebWorker destekli) ve yüksek yoğunluklu vektör karo görünümleri için isteğe bağlı (`React.lazy`) **MapLibre GL**, ortak `MapEngine` (`addLayer`, `removeLayer`, `setView`, `fitBounds`) arayüzü üzerinden yönetilir.
- **Tek Kaynak Katman Yönetimi:** `mapRegistry.ts` üzerinden türetilen `TOTAL_MAP_COUNT` (42 katman) ve `TOTAL_CATEGORY_COUNT` değerleri arayüz, SEO meta etiketleri, `index.html` ve PWA manifestinde tek kaynaktan beslenir.
- **Tasarım Sistemi:** Tailwind CSS v4 `@theme` üzerinde açık, koyu ve yüksek kontrast temalarında çalışan anlamsal token'lar (yüzey, metin, vurgu, durum, gölge, köşe, hareket, z-index), `prefers-reduced-motion` desteği ve yeniden kullanılabilir erişilebilir UI bileşenleri. Ayrıntılar: [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md).
- **PWA Desteği:** `vite-plugin-pwa` (`NetworkFirst` API önbellekleme, ayarlanabilir TTL `1/6/24 saat`, çevrimiçi/çevrimdışı durum çubuğu ve Service Worker güncelleme bildirimi).

---

## Teknoloji Yığını

- **Çekirdek:** React 19, TypeScript 5.9, Vite 7
- **Harita Kütüphaneleri:** Leaflet 1.9, React-Leaflet 5, Leaflet MarkerCluster 1.5, MapLibre GL (isteğe bağlı vektör motoru)
- **Stil ve Arayüz:** Tailwind CSS v4 (CSS `@theme` token'ları), Lucide React, Inter Variable (yerel barındırılan yazı tipi)
- **Veri Sağlayıcı ve Doğrulama:** `izmir-open-data-js` v2.4.0, Zod
- **Test ve Tip Kontrolü:** Vitest 5.1 (`@vitest/coverage-v8`), Testing Library, Playwright E2E, ESLint 9, TypeScript `tsc`, Lighthouse CI

---

## Kurulum ve Çalıştırma

### Gereksinimler

- Node.js 22.x
- npm 10 veya üzeri

### Kurulum Adımları

```bash
# 1. Depoyu klonlayın
git clone https://github.com/AtaCanYmc/izbb-acikveri-haritalari.git
cd izbb-acikveri-haritalari

# 2. Bağımlılıkları yükleyin
npm install

# 3. Ortam değişkenlerini yapılandırın
cp .env.example .env

# 4. Geliştirme sunucusunu başlatın
npm run dev
```

Uygulama yerel olarak `http://localhost:5173` adresinde çalışır.

---

## Ortam Değişkenleri

Uygulama varsayılan olarak herhangi bir API anahtarı gerektirmeden ücretsiz **OpenStreetMap** katmanını kullanır. CARTO Basemaps (Voyager ve Dark) tema katmanlarını etkinleştirmek için isteğe bağlı olarak `VITE_CARTO_API_KEY` tanımlanabilir.

| Değişken | Tip | Zorunlu | Açıklama |
| --- | --- | --- | --- |
| `VITE_CARTO_API_KEY` | String | Hayır (Opsiyonel) | [CARTO Basemaps](https://carto.com/basemaps/apikey) API anahtarı. Belirtilmezse ücretsiz OpenStreetMap kullanılır. |

Örnek `.env` dosyası:

```env
# İsteğe bağlı CARTO anahtarı (boş bırakılırsa OpenStreetMap kullanılır)
VITE_CARTO_API_KEY=your_carto_api_key_here
```

---

## Doğrulama ve Test

Proje Vitest ile yazılmış birim testleri ve TypeScript tip kontrolleri içerir.

```bash
# Kod stili ve ESLint denetimi
npm run lint

# TypeScript derleyici tip kontrolü
npm run type-check

# Birim, entegrasyon ve bileşen testlerini kapsam (coverage) raporuyla çalıştır
npm run test:coverage -- --run

# Playwright E2E testlerini çalıştır
npm run test:e2e

# Tüm yerel CI kontrollerini tek komutla çalıştır (lint + type-check + coverage + audit + build + e2e)
make verify
```

---

## CI/CD İş Akışı

GitHub Actions üzerinde çalışan otomatik iş akışları:

1. **Code Quality (`.github/workflows/quality.yml`):**
   - Her `push` ve `pull_request` tetiklemesinde çalışır.
   - ESLint, TypeScript `type-check`, `npm audit` güvenlik denetimi, Vitest kapsam (coverage) raporu, üretim derlemesi, Playwright E2E testleri ve Lighthouse Core Web Vitals denetimlerini çalıştırır.

2. **Deploy (`.github/workflows/deploy.yml`):**
   - `main` dalına birleştirilen değişikliklerde derleme çıktısını otomatik olarak GitHub Pages ortamına dağıtır.

3. **Release Please (`.github/workflows/release-please.yml`):**
   - Conventional Commits mesajlarını analiz ederek otomatik SemVer sürüm artırımı, `CHANGELOG.md` güncellemesi ve sürüm çekme istekleri (Release PR) oluşturur; PR birleştirildiğinde GitHub Release ve git etiketi yayınlar.

4. **Owner Auto-Merge (`.github/workflows/owner-auto-merge.yml`):**
   - Depo sahibine ait çekme isteklerini tüm CI kontrolleri başarıyla tamamlandığında otomatik olarak birleştirir.

---

## Veri Kaynağı ve Lisans

Harita verileri [İzmir Büyükşehir Belediyesi Açık Veri Portalı](https://acikveri.bizizmir.com) üzerinden sağlanmaktadır. Veriler portalın açık veri politikalarına ve **CC BY 4.0** lisansına tabidir.

### API Kullanım Şartları

- Her harita panelinde ilgili veri kümesinin doğrudan portal bağlantısı ve **CC BY 4.0** atfı gösterilir.
- İstemci, belediye servislerine gereksiz yük bindirmemek için 6 saatlik yerel önbellek (TTL) ve `NetworkFirst` Workbox önbelleklemesi kullanır.
- Üçüncü parti uygulamalarda veriler yeniden kullanılırken İzmir Büyükşehir Belediyesi Açık Veri Portalı kaynak gösterilmelidir.

Uygulama kaynak kodları **Apache License 2.0** kapsamında lisanslanmıştır. Detaylı bilgi için [LICENSE.md](LICENSE.md) dosyasını inceleyebilirsiniz.

---

## Katkıda Bulunma ve Yönetişim

- Katkı kuralları, dal adlandırma ve Conventional Commits formatı için [CONTRIBUTING.md](CONTRIBUTING.md) belgesini okuyun.
- Güvenlik açığı bildirim süreci ve yanıt süreleri için [SECURITY.md](SECURITY.md) politikasını inceleyin.
- Gelecek planları ve teknik hedefler için [ROADMAP.md](ROADMAP.md) belgesine göz atın.
