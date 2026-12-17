<div align="center">

<a href="https://izmirharitalari.atacanymc.com.tr/">
  <img src="docs/images/logo.svg" alt="İzmir Open Data Maps logo" width="96" height="96" />
</a>

# İzmir Open Data Maps

**Explore İzmir Metropolitan Municipality open data on 42 interactive map layers.**<br />
On-duty pharmacies, emergency assembly areas, car parks, free Wi-Fi points, museums and more in one fast, accessible, offline-capable web app.

[**Live app**](https://izmirharitalari.atacanymc.com.tr/) ·
[Demo video](https://www.youtube.com/watch?v=BnCiBaFpaWs) ·
[Dataset catalogue](docs/DATASETS.md) ·
[Architecture](docs/ARCHITECTURE.md) ·
[Türkçe](README.md)

[![Code Quality](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/actions/workflows/quality.yml/badge.svg)](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/actions/workflows/quality.yml)
[![Deploy](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/actions/workflows/deploy.yml/badge.svg)](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/actions/workflows/deploy.yml)
[![Release](https://img.shields.io/github/v/release/AtaCanYmc/izbb-acikveri-haritalari)](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/releases)
[![License: Apache 2.0](https://img.shields.io/badge/license-Apache_2.0-blue.svg)](LICENSE.md)
[![Data: CC BY 4.0](https://img.shields.io/badge/data-CC_BY_4.0-lightgrey.svg)](https://acikveri.bizizmir.com)
[![PWA](https://img.shields.io/badge/PWA-offline_ready-5a0fc8.svg)](https://web.dev/progressive-web-apps/)

<br />

<a href="https://izmirharitalari.atacanymc.com.tr/?map=nobetci-eczaneler">
  <img src="docs/images/screenshots/map-selected-light.webp" alt="On-duty pharmacies map with the results list, a selected pharmacy's detail card and the legend" width="100%" />
</a>

</div>

> The app interface is in Turkish. This page is an English overview; the Turkish [README](README.md) is the primary document.

---

## Highlights

| Feature | Details |
| --- | --- |
| 🗺️ **42 layers, 11 categories** | Municipal datasets from health to cultural heritage, managed from one registry file ([`mapRegistry.ts`](src/features/maps/config/mapRegistry.ts)). |
| ⚡ **Fast switching** | `Ctrl/Cmd + K` search across every map, recently viewed maps and keyboard list navigation. |
| 🔗 **Shareable views** | Map, camera (`lat`, `lng`, `z`) and filters live in the URL, so every screen is a link. |
| 📶 **Offline resilience** | Local dataset cache, Workbox runtime caching, an emergency offline pack and an installable PWA. |
| 🧭 **Spatial analysis** | Nearby services (1–25 km), heatmap, distance measurement, district comparison and a multi-stop route planner. |
| ♿ **Accessible design** | Light, dark and high-contrast themes, keyboard focus, `aria-live` announcements and `prefers-reduced-motion` support. |

## Screenshots

Captured from the live app with real İzmir Open Data responses (December 2026).

<table>
  <tr>
    <td width="50%"><img src="docs/images/screenshots/home-light.webp" alt="Home page with map search, quick links and featured services" /></td>
    <td width="50%"><img src="docs/images/screenshots/map-dark.webp" alt="Emergency assembly areas in the dark theme with clustered markers" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Home and map search</sub></td>
    <td align="center"><sub>Dark theme, a 2,000+ point layer</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/screenshots/switcher-dark.webp" alt="Ctrl/Cmd+K map switcher" /></td>
    <td width="50%"><img src="docs/images/screenshots/dataset-info-dark.webp" alt="Dataset information: source, licence, record counts and validation summary" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Map switcher (<code>Ctrl/Cmd + K</code>)</sub></td>
    <td align="center"><sub>Dataset information and data health</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/images/screenshots/mobile-light.webp" alt="Mobile view: full-screen map with floating controls" width="260" />
  <br />
  <sub>Map-first layout on phones</sub>
</p>

## Coverage

| Category | Layers | Examples |
| --- | ---: | --- |
| Health (Sağlık) | 5 | On-duty pharmacies, all pharmacies, hospitals, family health centres, veterinary clinics |
| Transport (Ulaşım) | 6 | Car parks, taxi ranks, train stations, ferry piers, BİSİM bike stations, bus terminals |
| Culture (Kültür) | 8 | Libraries, cultural centres, museums, cinemas, theatres, opera and ballet, symphony orchestra, galleries |
| History (Tarih) | 7 | Ancient cities, ancient structures, mansions, towers and monuments, historic bazaars and inns, historic water structures, historic buildings |
| Recreation (Rekreasyon) | 6 | Beaches, hammams, thermal springs, fairgrounds, sports halls, stadiums |
| Education (Eğitim) | 3 | Universities, high schools, kindergartens |
| Emergency (Afet) | 2 | Emergency assembly areas, fire stations |
| City life (Yaşam) | 2 | Street markets, city squares |
| Municipality (Belediye) | 1 | İzBB service points |
| Local government (Yönetim) | 1 | Neighbourhood offices (muhtarlık) |
| Digital services (Dijital Hizmetler) | 1 | WiZmirNET free Wi-Fi points |

Every layer has a direct link: `https://izmirharitalari.atacanymc.com.tr/?map=<id>`. Full list with ids and sources: [docs/DATASETS.md](docs/DATASETS.md).

## Features

- **Map:** category-coloured markers with type glyphs, a single selected style, legend, `leaflet.markercluster` plus WebWorker grid clustering above 2,000 points, fit-to-data on load, and loading, error and empty states on the map.
- **Two engines:** Leaflet (raster) by default and a lazy-loaded MapLibre GL vector view, both behind one `MapEngine` contract, switchable from the Layers popover.
- **Details:** a feature card with address, phone, directions, transit, copyable coordinates, source and last sync; a three-snap draggable bottom sheet on mobile.
- **Search and filters:** `Ctrl/Cmd + K` switcher, district, neighbourhood, badge, text, "nearby" radius and "sync with map view" filters, all reflected in the URL.
- **Analysis:** nearby services sorted by distance, heatmap, district density, distance measurement, district comparison with TÜİK population (per 100,000 residents), and a multi-stop route planner with Google Maps export.
- **Platform hub:** data health panel, offline tools, live ESHOT and BİSİM feeds, and CKAN catalogue search of the İzmir Open Data Portal.
- **Data reliability:** Zod validation, removal of `(0, 0)` and invalid coordinates, deduplication, timeout and retry, live / cached / offline indicator and per-dataset **CC BY 4.0** attribution.
- **Export:** PNG, GeoJSON, CSV, JSON and a single-file offline HTML map.
- **PWA:** installable, `NetworkFirst` API caching, tile caching, online/offline status, update prompt, configurable cache TTL (1 / 6 / 24 h).

## Architecture

A static, client-only React app: the data layer calls the İzmir Open Data APIs through [`izmir-open-data-js`](https://www.npmjs.com/package/izmir-open-data-js), validates and normalises the payload, and the presentation layer renders it with Leaflet or MapLibre GL.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/system-architecture-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/images/system-architecture.svg" />
  <img src="docs/images/system-architecture.svg" alt="System architecture with data, domain and presentation layers" width="100%" />
</picture>

Layers, data flow, URL state, caching and the directory map: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

**Stack:** React 19, TypeScript 5.9, Vite 7, Leaflet 1.9, React-Leaflet 5, MapLibre GL, `izmir-open-data-js` 2.4, Zod 4, Tailwind CSS v4, `vite-plugin-pwa`, Vitest, Testing Library, Playwright, Lighthouse CI.

## Getting started

Requires Node.js 22 and npm 10+.

```bash
git clone https://github.com/AtaCanYmc/izbb-acikveri-haritalari.git
cd izbb-acikveri-haritalari
npm install
cp .env.example .env   # optional
npm run dev            # http://localhost:5173
```

No API key is needed. Raster tiles default to OpenStreetMap; set `VITE_CARTO_API_KEY` to use CARTO Voyager and Dark Matter instead. The vector view uses OpenFreeMap styles.

| Command | Purpose |
| --- | --- |
| `npm run build` | Type check and production build |
| `npm run lint` / `npm run type-check` | ESLint / TypeScript |
| `npm test -- --run` | Vitest unit and component tests |
| `npm run test:coverage -- --run` | Tests with V8 coverage |
| `npm run test:e2e` | Playwright E2E (run `npm run build` first) |
| `make verify` | Full local CI: lint, types, coverage, audit, build, E2E |

## Data and licence

- Map data comes from the [İzmir Metropolitan Municipality Open Data Portal](https://acikveri.bizizmir.com) under **CC BY 4.0**. Credit the portal when you reuse the data.
- Basemaps: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, [CARTO](https://carto.com/attributions), [OpenFreeMap](https://openfreemap.org).
- Source code: **[Apache License 2.0](LICENSE.md)**. Inter font: SIL OFL 1.1.

> This is an independent open source project, not an official application of İzmir Metropolitan Municipality.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) (setup, branch and commit rules, adding a map layer), [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md), [ROADMAP.md](ROADMAP.md) and [SECURITY.md](SECURITY.md). Bugs and ideas: [open an issue](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/issues/new/choose).
