# Roadmap

This roadmap tracks engineering milestones, data reliability improvements, geospatial features, and architectural goals for **Izmir Open Data Maps** as it evolves into an interactive civic geospatial and urban analytics platform.

---

## Completed Releases

### v1.0.0 — Core Map Platform

- [x] Integration of 36 distinct municipal datasets from the Izmir Open Data Portal via `izmir-open-data-js`.
- [x] Marker clustering with `leaflet.markercluster` for dense coordinate points.
- [x] Dynamic tile layers supporting light and dark modes, defaulting to free OpenStreetMap tiles with optional CARTO Basemaps API key support.
- [x] Progressive Web App (PWA) configuration with offline asset caching and installation prompt.
- [x] Client-side dataset export capabilities in PNG, GeoJSON, CSV, JSON, and standalone offline HTML formats.
- [x] User geolocation tracking with permission-based location centering.
- [x] Automated CI quality workflow covering ESLint, TypeScript type checks, and Vitest unit suites.

### v1.1.0 — Performance, Caching & Accessibility (Current Release)

- [x] Migrate heavy layer clustering to WebWorker processing for datasets exceeding 2,000 coordinates.
- [x] Implement viewport-based coordinate bounding to avoid rendering off-screen markers.
- [x] Add frequency-aware offline dataset caching (`localStorage`, 6-hour TTL) for frequently viewed municipal categories.
- [x] Full keyboard navigation support for the map marker list drawer.
- [x] High-contrast accessibility themes meeting WCAG 2.1 AAA contrast ratios.
- [x] Route calculation and transit link suggestions to selected locations.
- [x] Automated dependency updates with Dependabot and auto-merge CI workflows.

---

## Priority Overview

| Stage | Milestone Focus | Target | Priority |
| --- | --- | --- | --- |
| 1 | `izmir-open-data-js` v2.4.0 upgrade, Map Data Adapter, and GeoJSON normalization | v1.2.0 | P0 |
| 2 | API error handling, schema validation, coordinate hygiene, and JSONP/CORS checks | v1.2.0 | P0 |
| 3 | Per-map data freshness, PWA cache vs. live data indicators, and attribution | v1.2.0 | P0 |
| 4 | Map render-cycle optimization and mobile performance presets | v1.2.0 | P0 |
| 5 | Multi-criteria filtering, map-list sync, and URL-shareable filter state | v1.2.0 | P1 |
| 6 | E2E testing, SDK/API integration tests, CI coverage, and Core Web Vitals | v1.2.0 | P1 |
| 7 | Nearby services radius search, spatial distance queries, and CKAN dataset discovery | v1.3.0 | P1 |
| 8 | Heatmaps and district-level density analysis | v1.3.0 | P1 |
| 9 | Enhanced PWA offline resilience and emergency offline packs | v1.3.0 | P2 |
| 10 | District comparison dashboard, multi-stop routing, and modular platform architecture | v2.0.0 | P2 |

> **Priority key:** `P0` = foundational reliability and performance; `P1` = high-impact product and quality upgrades; `P2` = platform expansion and next-phase architecture.

---

## Near-Term Milestones: v1.2.0

### `izmir-open-data-js` v2.4.0 Migration & GeoJSON Data Layer (P0)

- [ ] Upgrade and pin `izmir-open-data-js` from `^1.0.0` to `^2.4.0` in `package.json` and `package-lock.json`, migrating off deep `dist/` type imports onto public SDK exports and service namespaces.
- [ ] Refactor `mapDataLoaders.ts` and `mapPointBuilders.ts` into a dedicated **Map Data Adapter** layer (`izmir-open-data-js` → Map Data Adapter → Map Features → React Leaflet UI) so React components never depend on raw municipal API shapes.
- [ ] Adopt the SDK's `toGeoJSON()` and `extractCoordinates()` utilities to standardize municipal coordinate formats (`ENLEM`/`BOYLAM`, `LokasyonX`/`LokasyonY`, `lat`/`lng`) and simplify per-dataset mappers.
- [ ] Add automated unit tests guarding GeoJSON `[longitude, latitude]` vs. Leaflet `[latitude, longitude]` coordinate ordering across all adapters.
- [ ] Verify browser-bundle compatibility for SDK JSONP/CORS fallbacks (CKAN endpoints) and validate all JSONP payloads before rendering.

### Data Reliability & Validation (P0)

- [ ] Validate `izmir-open-data-js` API responses at runtime with schema validation (e.g., Zod) and manage API outages, timeouts, retries, and empty responses cleanly.
- [ ] Detect and filter missing/invalid coordinates, malformed addresses, and duplicate location entries across all 36 datasets.
- [ ] Resolve PWA Service Worker cache vs. live data conflicts by displaying per-map last-updated timestamps, cache TTL validity, and explicit live vs. stale/cached source indicators.
- [ ] Surface per-dataset open data license (CC BY 4.0) attribution and document API usage terms.

### Map Performance & Mobile Optimization (P0)

- [ ] Reduce unnecessary React re-renders during map pan, zoom, and filter state changes.
- [ ] Load heavy map layers on demand and introduce a lightweight map rendering preset for mobile devices.

### Advanced Search, Filtering & Shareable State (P1)

- [ ] Multi-criteria simultaneous filtering by district (*ilçe*), neighborhood (*mahalle*), and category with live result counts.
- [ ] Synchronize visible map bounds with the sidebar list view.
- [ ] Persist active filters and search queries in URL query parameters (extending `useMapQueryParam`) for shareable links.

### Testing, Quality & Accessibility (P1)

- [ ] Add SDK/API integration tests (covering ESHOT, geographic datasets, and core map categories), interactive map component tests, and a Playwright end-to-end (E2E) suite.
- [ ] Publish Vitest coverage reports and track Lighthouse / Core Web Vitals metrics in GitHub Actions CI.
- [ ] Audit WCAG 2.2 AA compliance, improve screen reader announcements, and refine loading, empty, error, mobile filter drawer, and location permission states.

---

## Mid-Term Milestones: v1.3.0

### Geospatial Analysis, Nearby Services & SDK Dataset Expansion (P1)

- [ ] **Nearby Services:** List and sort municipal facilities by distance within a configurable radius of the user's location.
- [ ] **Heatmaps & Density Analysis:** Visualize service distribution (parks, healthcare, culture, public services) by district with interactive heatmap layers.
- [ ] **Spatial Queries:** Measure distances between points and list all services contained within a selected map area.
- [ ] **CKAN & Service Namespace Expansion:** Leverage `izmir-open-data-js` v2.4.0 CKAN dataset search and newly exposed service namespaces to discover and add new map categories.

### Enhanced PWA & Offline Resilience (P2)

- [ ] Persist last successful API responses with configurable cache TTL and clear stale-while-revalidate messaging.
- [ ] Add an explicit online/offline status indicator and a Service Worker update prompt.
- [ ] Package earthquake and emergency gathering zones as dedicated offline data packs.

### Security & Governance Hardening (P2)

- [ ] Add automated `npm audit` checks to CI and evaluate Content Security Policy (CSP) and security headers.
- [ ] Audit all external links and exports for consistent safe-navigation attributes (`noopener`, `noreferrer`).

---

## Long-Term Vision: v2.0.0 — Izmir Open Data Platform

Transition from a collection of 36 standalone maps into an integrated **Interactive Civic GIS & Urban Analytics Platform**:

### Platform Modules (P2)

- [ ] **District Comparison Dashboard:** Compare Izmir districts by facility counts, service diversity, and per-capita ratios (integrating open population datasets).
- [ ] **Multi-Stop Route Planner:** Allow users to select multiple points of interest and build custom civic or sightseeing itineraries.
- [ ] **Open Data Analytics Center:** Pair map layers with charts, summary statistics, dataset freshness catalogs, and bulk download tools.
- [ ] **Real-Time Municipal Transit Feeds:** Integrate live ESHOT bus arrival times and BISIM bike rental availability.

### Architecture & Rendering Evolution (P2)

- [ ] Migrate to vector tiles via MapLibre GL for client-side styled map rendering.
- [ ] Enforce a modular three-layer architecture — **Data Layer** (API, cleaning, validation, caching), **Business Layer** (filtering, spatial analysis, routing), and **Presentation Layer** (map, charts, UI) — so new datasets plug in without modifying core components.

---

## Suggesting New Milestones

To suggest a dataset, geospatial feature, or architectural improvement, open an issue using the [Feature Request template](.github/ISSUE_TEMPLATE/feature_request.yml).
