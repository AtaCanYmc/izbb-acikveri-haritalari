# Architecture

İzmir Açık Veri Haritaları is a static, client-only React application. There is no backend of its own: the browser calls the İzmir Metropolitan Municipality open data APIs through the [`izmir-open-data-js`](https://www.npmjs.com/package/izmir-open-data-js) SDK, validates and normalises the response, caches it locally, and renders it on a Leaflet or MapLibre GL map. The production build is deployed to GitHub Pages.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/system-architecture-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="images/system-architecture.svg" />
  <img src="images/system-architecture.svg" alt="Three-layer system architecture: data, domain and presentation" width="100%" />
</picture>

## Layers

The `src/features/maps/` feature is split into three layers. The `data/` and `domain/` folders are barrels that re-export the modules of each layer, so callers import from one place.

| Layer | Barrel | Responsibilities | Main modules |
| --- | --- | --- | --- |
| Data | `data/index.ts` | SDK access, runtime validation, GeoJSON adaptation, dataset loaders, CKAN search, live transit, data health, local cache | `services/izmirOpenDataClient.ts`, `services/mapDataSchemas.ts`, `services/mapDataAdapter.ts`, `services/mapDataLoaders.ts`, `services/ckanDiscovery.ts`, `services/realtimeTransit.ts`, `services/dataHealth.ts`, `utils/offlineCache.ts` |
| Domain | `domain/index.ts` | Pure logic with no React or map dependency | `utils/filterUtils.ts`, `utils/geospatial.ts`, `domain/districtComparison.ts`, `domain/routePlanner.ts` |
| Presentation | `components/`, `pages/`, `hooks/` | Page state, URL sync, map engines and UI | `pages/OpenDataMapPage.tsx`, `hooks/useOpenDataMapPage.ts`, `components/OpenDataMap.tsx`, `components/VectorMapView.tsx`, `components/sidebar/*` |

Shared, feature-independent UI lives in `src/components/ui/` (design system primitives) and `src/components/map/` (marker icons and glyphs). See [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).

## Data flow

```mermaid
flowchart LR
    API["İzmir Open Data APIs<br/>openapi.izmir.bel.tr"] --> SDK["izmir-open-data-js<br/>timeout 12 s, 2 retries"]
    SDK --> Loader["mapDataLoaders<br/>one loader per layer"]
    Loader --> Adapter["mapDataAdapter<br/>Zod, toGeoJSON, coordinate cleanup, dedupe"]
    Adapter --> Points["MapPoint[]"]
    Points --> Cache["offlineCache<br/>localStorage, TTL 1/6/24 h"]
    Points --> Health["dataHealth<br/>valid ratio, dropped rows"]
    Points --> Filters["filterUtils<br/>search, district, nearby, viewport"]
    Filters --> Engine{"Map engine"}
    Engine --> Leaflet["Leaflet + markercluster<br/>WebWorker clustering"]
    Engine --> MapLibre["MapLibre GL<br/>OpenFreeMap vector styles"]
```

1. **Registry.** Every layer is a `MapDefinition` in [`config/mapRegistry.ts`](../src/features/maps/config/mapRegistry.ts): id, title, category, copy, source link and a `loadPoints()` function. The full list is in [DATASETS.md](DATASETS.md).
2. **Load.** `useOpenDataMapPage` first reads a fresh entry from the local cache. On a miss or a manual refresh it calls `loadPoints()`.
3. **Validate and adapt.** Loaders call the SDK and pass the payload to `mapDataAdapter`, which validates it with Zod schemas (`mapDataSchemas.ts`), converts it to GeoJSON, drops `(0, 0)` and out-of-range coordinates, removes duplicates and maps each record to a `MapPoint`. `executeWithResilience` adds timeout and retry handling.
4. **Record.** The result is written to the local cache and its adaptation stats (raw count, valid count, dropped rows) are stored by `dataHealth.ts`. The dataset information dialog and the data health panel read these records.
5. **Fallback.** If the network request fails, the page falls back to a stale cache entry and marks the map as offline or cached in the freshness bar.
6. **Filter.** `filterUtils.ts` applies search, district, neighbourhood, badge, "nearby" radius and viewport filters and computes distances from the user's position.
7. **Render.** The filtered points go to the active map engine.

## Map engines

Both engines implement the `MapEngine` contract in [`engines/mapEngine.ts`](../src/features/maps/engines/mapEngine.ts) (`addLayer`, `removeLayer`, `hasLayer`, `listLayerIds`, `setView`, `fitBounds`), so overlays such as the heatmap, nearby radius, distance measurement and route are described once as `GeoJSONLayerSpec` objects.

| Engine | When | Notes |
| --- | --- | --- |
| Leaflet (`OpenDataMap.tsx`, `leafletMapEngine.ts`) | Default "Raster" view | Category-coloured `divIcon` markers, `leaflet.markercluster`, grid clustering in a WebWorker above 2,000 points (`WORKER_CLUSTER_THRESHOLD`, lower preset on mobile), OSM tiles or CARTO when `VITE_CARTO_API_KEY` is set |
| MapLibre GL (`VectorMapView.tsx`, `mapLibreMapEngine.ts`) | "Vektör" option in the Layers popover | Lazy-loaded; OpenFreeMap `liberty` / `dark` styles; native GL heatmap; same zoom, fit and locate controls |

The map components, legend, export dialog and analysis dialogs are loaded with `React.lazy`, so the home page does not pay for the map bundle.

## URL state

The URL is the source of truth for what is on screen, so any view can be shared or bookmarked.

| Parameter | Meaning | Source |
| --- | --- | --- |
| `map` | Active layer id | `hooks/useMapQueryParam.ts` |
| `lat`, `lng`, `z` | Camera centre and zoom (5 decimals, zoom 3–20) | `utils/mapViewUrl.ts` |
| `q` | Search text | `utils/filterUtils.ts` |
| `district`, `neighborhood`, `badge` | Attribute filters | `utils/filterUtils.ts` |
| `nearby=1`, `radius` | "Nearby" filter and its radius in km (1–25) | `utils/filterUtils.ts` |
| `sync=1` | Limit the list to the map viewport | `utils/filterUtils.ts` |
| `heat=1` | Heatmap overlay | `utils/filterUtils.ts` |

Switching to another map drops the camera parameters, because a camera belongs to the map it was taken on.

## Caching and offline

| Layer | Mechanism | Lifetime |
| --- | --- | --- |
| Dataset cache | `offlineCache.ts` in `localStorage` | User setting: 1, 6 (default) or 24 hours; stale entries are still used as an offline fallback |
| Emergency offline pack | `offlineCache.ts` (`saveEmergencyOfflinePack`) | Until the user clears it |
| API responses | Workbox `NetworkFirst` (`vite.config.ts`), 8 s network timeout | 24 hours, 60 entries |
| Map tiles | Workbox `CacheFirst` for OSM and CARTO | 7 days, 250 entries |
| App shell | `vite-plugin-pwa` precache (`js`, `css`, `html`, `woff2`) | Until the next deploy; an update prompt is shown |

## Build and deploy

- `vite.config.ts` counts the layers in `mapRegistry.ts` at build time and injects the number into `index.html` and the PWA manifest, so SEO copy never drifts from the registry.
- `.github/workflows/quality.yml` runs lint, type check, `npm audit`, Vitest with coverage, the production build, Playwright E2E and Lighthouse on every push and pull request.
- `.github/workflows/deploy.yml` builds `main` and publishes `dist/` to GitHub Pages; `public/CNAME` maps it to `izmirharitalari.atacanymc.com.tr`.
- `.github/workflows/release-please.yml` turns Conventional Commits into version bumps, `CHANGELOG.md` entries and GitHub releases.

## Directory map

```text
src/
├── App.tsx                     # Theme, home page vs. map page
├── components/
│   ├── ui/                     # Design system primitives (Button, Dialog, Sheet, Chip, ...)
│   ├── map/                    # Marker icons and per-type glyphs
│   └── ...                     # SEO metadata, PWA prompt, network status, developer docs, footer
├── features/maps/
│   ├── config/mapRegistry.ts   # The 42 layer definitions
│   ├── data/  domain/          # Layer barrels (see above)
│   ├── services/               # SDK client, schemas, adapter, loaders, CKAN, transit, data health
│   ├── engines/                # MapEngine contract, Leaflet and MapLibre implementations
│   ├── components/             # Home, map, sidebar, switcher, legend, layers, dialogs, analysis views
│   ├── hooks/                  # Page state, URL sync, geolocation, shortcuts, media queries
│   ├── utils/                  # Filters, geospatial maths, cache, tiles, links, URL helpers
│   └── workers/clusterWorker.ts
└── utils/                      # Dates, assets, URL sanitising
```
