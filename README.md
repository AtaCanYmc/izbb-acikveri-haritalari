<div align="center">

<a href="https://izmirharitalari.atacanymc.com.tr/">
  <img src="docs/images/logo.svg" alt="İzmir Açık Veri Haritaları logosu" width="96" height="96" />
</a>

# İzmir Açık Veri Haritaları

**İzmir Büyükşehir Belediyesi'nin açık verilerini 42 etkileşimli harita katmanında keşfedin.**<br />
Nöbetçi eczaneler, afet toplanma alanları, otoparklar, WiZmirNET noktaları, müzeler ve daha fazlası tek bir hızlı, erişilebilir ve çevrimdışı çalışabilen web uygulamasında.

[**Canlı uygulama**](https://izmirharitalari.atacanymc.com.tr/) ·
[Tanıtım videosu](https://www.youtube.com/watch?v=BnCiBaFpaWs) ·
[Veri kataloğu](docs/DATASETS.md) ·
[Mimari](docs/ARCHITECTURE.md) ·
[English](README.en.md)

[![Code Quality](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/actions/workflows/quality.yml/badge.svg)](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/actions/workflows/quality.yml)
[![Deploy](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/actions/workflows/deploy.yml/badge.svg)](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/actions/workflows/deploy.yml)
[![Release](https://img.shields.io/github/v/release/AtaCanYmc/izbb-acikveri-haritalari?label=s%C3%BCr%C3%BCm)](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/releases)
[![License: Apache 2.0](https://img.shields.io/badge/lisans-Apache_2.0-blue.svg)](LICENSE.md)
[![Data: CC BY 4.0](https://img.shields.io/badge/veri-CC_BY_4.0-lightgrey.svg)](https://acikveri.bizizmir.com)
[![PWA](https://img.shields.io/badge/PWA-%C3%A7evrimd%C4%B1%C5%9F%C4%B1-5a0fc8.svg)](https://web.dev/progressive-web-apps/)

<br />

<a href="https://izmirharitalari.atacanymc.com.tr/?map=nobetci-eczaneler">
  <img src="docs/images/screenshots/map-selected-light.webp" alt="Nöbetçi eczaneler haritası: sonuç listesi, seçili eczanenin detay kartı ve gösterge" width="100%" />
</a>

</div>

---

## İçindekiler

- [Öne çıkanlar](#öne-çıkanlar)
- [Ekran görüntüleri](#ekran-görüntüleri)
- [Harita kapsamı](#harita-kapsamı)
- [Özellikler](#özellikler)
- [Mimari](#mimari)
- [Hızlı başlangıç](#hızlı-başlangıç)
- [Komutlar](#komutlar)
- [Ortam değişkenleri](#ortam-değişkenleri)
- [Kalite ve CI/CD](#kalite-ve-cicd)
- [Veri kaynağı ve lisans](#veri-kaynağı-ve-lisans)
- [Katkıda bulunma](#katkıda-bulunma)

## Öne çıkanlar

| Özellik | Açıklama |
| --- | --- |
| 🗺️ **42 katman, 11 kategori** | Sağlıktan kültürel mirasa kadar belediye veri kümeleri, tek bir kayıt dosyasından ([`mapRegistry.ts`](src/features/maps/config/mapRegistry.ts)) yönetilir. |
| ⚡ **Hızlı geçiş** | `Ctrl/Cmd + K` ile tüm haritalarda arama, son görüntülenen haritalar ve klavyeyle liste gezinme. |
| 🔗 **Paylaşılabilir görünüm** | Harita, kamera (`lat`, `lng`, `z`) ve filtreler URL'de tutulur; her ekran bağlantıyla paylaşılabilir. |
| 📶 **Çevrimdışı dayanıklılık** | Yerel veri önbelleği, Workbox önbellekleme, afet çevrimdışı paketi ve kurulabilir PWA. |
| 🧭 **Coğrafi analiz** | Yakınımdaki hizmetler (1–25 km), ısı haritası, mesafe ölçümü, ilçe karşılaştırma ve çok duraklı rota planlayıcı. |
| ♿ **Erişilebilir tasarım** | Açık, koyu ve yüksek kontrast temalar, klavye odağı, `aria-live` duyuruları ve `prefers-reduced-motion` desteği. |

## Ekran görüntüleri

Aşağıdaki görüntüler canlı uygulamadan, gerçek İzmir Açık Veri yanıtlarıyla alınmıştır (Aralık 2026).

<table>
  <tr>
    <td width="50%"><img src="docs/images/screenshots/home-light.webp" alt="Ana sayfa: harita arama, hızlı erişim ve öne çıkan hizmetler" /></td>
    <td width="50%"><img src="docs/images/screenshots/map-dark.webp" alt="Koyu temada afet toplanma alanları haritası ve kümelenmiş işaretçiler" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Ana sayfa ve harita arama</sub></td>
    <td align="center"><sub>Koyu tema, 2.000+ noktalı katman</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/screenshots/switcher-dark.webp" alt="Ctrl/Cmd+K harita değiştirici" /></td>
    <td width="50%"><img src="docs/images/screenshots/dataset-info-dark.webp" alt="Veri seti bilgisi: kaynak, lisans, kayıt sayıları ve doğrulama özeti" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Harita değiştirici (<code>Ctrl/Cmd + K</code>)</sub></td>
    <td align="center"><sub>Veri seti bilgisi ve veri sağlığı</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/images/screenshots/mobile-light.webp" alt="Mobil görünüm: tam ekran harita ve yüzen kontroller" width="260" />
  <br />
  <sub>Mobilde harita öncelikli görünüm</sub>
</p>

## Harita kapsamı

Uygulama **42 katmanı 11 kategoride** sunar. Katman kimlikleri ve kaynak bağlantılarıyla tam liste: [docs/DATASETS.md](docs/DATASETS.md).

| Kategori | Katman | Örnekler |
| --- | ---: | --- |
| Sağlık | 5 | Nöbetçi eczaneler, tüm eczaneler, hastaneler, aile sağlığı merkezleri, veterinerlikler |
| Ulaşım | 6 | Otoparklar, taksi durakları, tren garları, vapur iskeleleri, BİSİM istasyonları, otobüs terminalleri |
| Kültür | 8 | Kütüphaneler, kültür merkezleri, müzeler, sinemalar, tiyatrolar, opera ve bale, senfoni orkestrası, galeriler |
| Tarih | 7 | Antik kentler, antik yapılar, köşk ve konaklar, kule, anıt ve heykeller, tarihi çarşı ve hanlar, tarihi su yapıları, tarihi yapılar |
| Rekreasyon | 6 | Plajlar, hamamlar, kaplıcalar, fuar alanları, spor salonları, stadyumlar |
| Eğitim | 3 | Üniversiteler, liseler, anaokulları |
| Afet | 2 | Afet toplanma alanları, itfaiye grupları |
| Yaşam | 2 | Semt pazarları, İzmir meydanları |
| Belediye | 1 | İzBB hizmet noktaları |
| Yönetim | 1 | Muhtarlıklar |
| Dijital Hizmetler | 1 | WiZmirNET ücretsiz internet noktaları |

Her katman doğrudan açılabilir: `https://izmirharitalari.atacanymc.com.tr/?map=<id>` (örnek: [`?map=afet-toplanma-alanlari`](https://izmirharitalari.atacanymc.com.tr/?map=afet-toplanma-alanlari)).

## Özellikler

<details open>
<summary><strong>Harita deneyimi</strong></summary>

- Kategori renginde, tür simgeli işaretçiler; seçili nokta için tek bir vurgu stili ve harita göstergesi (legend).
- `leaflet.markercluster` ile kümeleme; 2.000 noktanın üzerinde WebWorker tabanlı ızgara kümeleme.
- Sağ kenarda tek kontrol grubu: yakınlaştır/uzaklaştır, veriye sığdır, konumuma git. Harita ilk yüklemede verinin kapsamına sığdırılır.
- **Katmanlar** menüsü: Raster (Leaflet) ve Vektör (MapLibre GL) motoru, ısı haritası ve yakınımdaki yarıçap halkası.
- Seçili nokta için detay kartı (adres, telefon, yol tarifi, toplu taşıma, koordinat kopyalama, kaynak ve son eşitleme); mobilde üç kademeli, sürüklenebilir alt sayfa.
- Haritada yükleniyor, hata (tekrar dene + kaynak bağlantısı) ve boş sonuç durumları.

</details>

<details>
<summary><strong>Arama, filtre ve paylaşım</strong></summary>

- `Ctrl/Cmd + K` harita değiştirici, son görüntülenen haritalar ve listede `↑ ↓` / `Enter` ile gezinme.
- İlçe, mahalle, rozet, metin araması, "yakınımda" (1–25 km) ve "harita alanıyla eşitle" filtreleri.
- Tüm durum URL'de: `map`, `lat`, `lng`, `z`, `q`, `district`, `neighborhood`, `badge`, `nearby`, `radius`, `sync`, `heat`. Ayrıntı: [docs/ARCHITECTURE.md#url-state](docs/ARCHITECTURE.md#url-state).

</details>

<details>
<summary><strong>Analiz araçları</strong></summary>

- Mesafe sıralı yakınımdaki hizmetler, Canvas/GL ısı haritası, ilçe bazlı yoğunluk dağılımı ve iki nokta arası mesafe ölçümü.
- **İlçe karşılaştırma:** TÜİK ilçe nüfuslarıyla 100.000 kişi başına yoğunluk.
- **Rota planlayıcı:** çok duraklı rota, en yakın komşu sıralaması ve Google Maps'e aktarım.
- **Platform merkezi:** veri sağlığı paneli, çevrimdışı araçlar ve canlı ESHOT / BİSİM akışları.
- **CKAN keşfi:** İzmir Açık Veri Portalı kataloğunda uygulama içinden arama.

</details>

<details>
<summary><strong>Veri güvenilirliği ve dışa aktarım</strong></summary>

- Zod ile çalışma zamanı doğrulaması, `(0, 0)` ve hatalı koordinat temizliği, mükerrer kayıt ayıklama, zaman aşımı ve yeniden deneme.
- Her haritada canlı / önbellek / çevrimdışı göstergesi, son eşitleme zamanı, manuel yenileme ve veri seti bazında **CC BY 4.0** atfı.
- Veri seti bilgisi penceresi: yüklenen, gösterilen ve elenen kayıt sayıları, geçerli kayıt oranı ve durum.
- Dışa aktarım: PNG, GeoJSON, CSV, JSON ve tek dosyalık çevrimdışı HTML harita.

</details>

<details>
<summary><strong>Performans, PWA ve erişilebilirlik</strong></summary>

- Harita, vektör motoru ve diyaloglar `React.lazy` ile isteğe bağlı yüklenir; mobil için hafifletilmiş render ön ayarı.
- `vite-plugin-pwa`: kurulabilir uygulama, `NetworkFirst` API önbelleği, harita karosu önbelleği, çevrimiçi/çevrimdışı durumu ve güncelleme bildirimi.
- Ayarlanabilir veri önbelleği süresi (1 / 6 / 24 saat) ve kalıcı afet çevrimdışı paketi.
- Tailwind CSS v4 `@theme` üzerinde anlamsal token'lar, yerel barındırılan Inter yazı tipi, WCAG odaklı kontrast ve odak yönetimi. Ayrıntı: [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md).

</details>

## Mimari

Uygulama kendi sunucusu olmayan, tamamen istemci tarafında çalışan bir React uygulamasıdır. Veri katmanı İzmir Açık Veri API'lerini [`izmir-open-data-js`](https://www.npmjs.com/package/izmir-open-data-js) SDK'sı ile çağırır, yanıtı doğrular ve normalize eder; iş katmanı filtre ve coğrafi hesapları yapar; sunum katmanı ortak bir `MapEngine` sözleşmesi üzerinden Leaflet veya MapLibre GL ile çizer.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/system-architecture-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/images/system-architecture.svg" />
  <img src="docs/images/system-architecture.svg" alt="Veri, iş ve sunum katmanlarından oluşan sistem mimarisi" width="100%" />
</picture>

Katmanlar, veri akışı, URL durumu, önbellek stratejisi ve dizin yapısı: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

### Teknoloji yığını

| Alan | Araçlar |
| --- | --- |
| Çekirdek | React 19, TypeScript 5.9, Vite 7 |
| Harita | Leaflet 1.9, React-Leaflet 5, Leaflet.markercluster, MapLibre GL (vektör görünüm) |
| Veri | `izmir-open-data-js` 2.4, Zod 4 |
| Arayüz | Tailwind CSS v4, Lucide, Inter (yerel), react-hot-toast |
| PWA | `vite-plugin-pwa` (Workbox) |
| Test | Vitest, Testing Library, Playwright, Lighthouse CI, ESLint 9 |

## Hızlı başlangıç

**Gereksinimler:** Node.js 22 ve npm 10+.

```bash
git clone https://github.com/AtaCanYmc/izbb-acikveri-haritalari.git
cd izbb-acikveri-haritalari
npm install
cp .env.example .env   # isteğe bağlı, aşağıya bakın
npm run dev
```

Uygulama `http://localhost:5173` adresinde açılır. API anahtarı gerekmez.

## Komutlar

| Komut | Açıklama |
| --- | --- |
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` | Tip kontrolü ve üretim derlemesi (`dist/`) |
| `npm run preview` | Üretim derlemesini yerelde önizleme |
| `npm run lint` | ESLint |
| `npm run type-check` | TypeScript tip kontrolü |
| `npm test -- --run` | Vitest birim ve bileşen testleri |
| `npm run test:coverage -- --run` | Testler ve V8 kapsam raporu |
| `npm run test:e2e` | Playwright E2E (önce `npm run build`) |
| `make verify` | Yerel CI: lint, tip, kapsam, audit, build ve E2E |

`make help` tüm hedefleri listeler.

## Ortam değişkenleri

Varsayılan olarak anahtarsız **OpenStreetMap** karoları kullanılır. Vektör görünüm OpenFreeMap stillerini kullanır ve anahtar gerektirmez.

| Değişken | Zorunlu | Açıklama |
| --- | --- | --- |
| `VITE_CARTO_API_KEY` | Hayır | [CARTO Basemaps](https://carto.com/basemaps/) anahtarı. Tanımlanırsa raster görünümde CARTO Voyager (açık) ve Dark Matter (koyu) karoları kullanılır. |

## Kalite ve CI/CD

| İş akışı | Ne yapar |
| --- | --- |
| [`quality.yml`](.github/workflows/quality.yml) | Her push ve PR'da ESLint, tip kontrolü, `npm audit`, Vitest kapsamı, üretim derlemesi, Playwright E2E ve Lighthouse |
| [`deploy.yml`](.github/workflows/deploy.yml) | `main` dalını derleyip GitHub Pages'e yayınlar (`izmirharitalari.atacanymc.com.tr`) |
| [`release-please.yml`](.github/workflows/release-please.yml) | Conventional Commits'ten sürüm, `CHANGELOG.md` ve GitHub Release üretir |
| [`owner-auto-merge.yml`](.github/workflows/owner-auto-merge.yml) | Depo sahibinin taslak olmayan PR'ları için otomatik birleştirmeyi (squash) açar; kontroller geçince birleşir |
| [`dependabot-auto-merge.yml`](.github/workflows/dependabot-auto-merge.yml) | Dependabot'un minor ve patch güncellemelerini onaylar ve otomatik birleştirmeye alır |

## Veri kaynağı ve lisans

- Harita verileri [İzmir Büyükşehir Belediyesi Açık Veri Portalı](https://acikveri.bizizmir.com)'ndan alınır ve **CC BY 4.0** lisansına tabidir. Her haritada veri setinin portal bağlantısı ve atıf gösterilir.
- Belediye servislerine gereksiz yük bindirmemek için istemci varsayılan olarak 6 saatlik yerel önbellek ve Workbox önbelleklemesi kullanır.
- Verileri yeniden kullanırken İzmir Büyükşehir Belediyesi Açık Veri Portalı'nı kaynak gösterin.
- Altlık haritalar: © [OpenStreetMap](https://www.openstreetmap.org/copyright) katkıcıları, [CARTO](https://carto.com/attributions) ve [OpenFreeMap](https://openfreemap.org).
- Kaynak kod **[Apache License 2.0](LICENSE.md)** ile lisanslanmıştır. Inter yazı tipi SIL OFL 1.1 lisanslıdır.

> Bu proje bağımsız bir açık kaynak çalışmadır; İzmir Büyükşehir Belediyesi'nin resmi uygulaması değildir.

## Katkıda bulunma

Katkılar memnuniyetle karşılanır. Başlamadan önce:

- [CONTRIBUTING.md](CONTRIBUTING.md): kurulum, dal ve commit kuralları, yeni katman ekleme adımları.
- [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md): arayüz token'ları ve bileşenler.
- [ROADMAP.md](ROADMAP.md): planlanan işler.
- [SECURITY.md](SECURITY.md): güvenlik açıklarını gizli bildirme süreci.

Hata ve öneri için [issue açın](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/issues/new/choose).

<div align="center">
  <br />
  <a href="https://www.youtube.com/watch?v=BnCiBaFpaWs">
    <img src="docs/images/banner-atlas.jpg" alt="İzmir Veri Atlası tanıtım videosu" width="560" />
  </a>
  <br />
  <sub><a href="https://www.youtube.com/watch?v=BnCiBaFpaWs">Tanıtım videosunu YouTube'da izleyin</a></sub>
</div>
