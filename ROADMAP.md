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
| 1 | API error handling, schema validation, and coordinate hygiene | v1.2.0 | P0 |
| 2 | Per-map data freshness, stale-source indicators, and attribution | v1.2.0 | P0 |
| 3 | Map render-cycle optimization and mobile performance presets | v1.2.0 | P0 |
| 4 | E2E testing, API integration tests, CI coverage, and Core Web Vitals | v1.2.0 | P1 |
| 5 | Multi-criteria filtering, map-list sync, and URL-shareable filter state | v1.2.0 | P1 |
| 6 | Nearby services radius search and spatial distance queries | v1.3.0 | P1 |
| 7 | Heatmaps and district-level density analysis | v1.3.0 | P1 |
| 8 | Enhanced PWA offline resilience and emergency offline packs | v1.3.0 | P2 |
| 9 | District comparison dashboard and open data analytics center | v2.0.0 | P2 |
| 10 | Multi-stop route planning, real-time transit, and modular architecture | v2.0.0 | P2 |

> **Priority key:** `P0` = foundational reliability and performance; `P1` = high-impact product and quality upgrades; `P2` = platform expansion and next-phase architecture.

---

## Near-Term Milestones: v1.2.0

### Data Reliability & Validation (P0)

- [ ] Validate `izmir-open-data-js` API responses at runtime with schema validation (e.g., Zod) and improve graceful degradation during API outages.
- [ ] Detect and filter missing/invalid coordinates, malformed addresses, and duplicate location entries across all 36 datasets.
- [ ] Display per-map last-updated timestamps along with live vs. cached/stale source status indicators.
- [ ] Surface per-dataset open data license (CC BY 4.0) attribution and document API usage terms.

### Map Performance & Mobile Optimization (P0)

- [ ] Reduce unnecessary React re-renders during map pan, zoom, and filter state changes.
- [ ] Load heavy map layers on demand and introduce a lightweight map rendering preset for mobile devices.

### Advanced Search, Filtering & Shareable State (P1)

- [ ] Multi-criteria simultaneous filtering by district (*ilçe*), neighborhood (*mahalle*), and category with live result counts.
- [ ] Synchronize visible map bounds with the sidebar list view.
- [ ] Persist active filters and search queries in URL query parameters (extending `useMapQueryParam`) for shareable links.

### Testing, Quality & Accessibility (P1)

- [ ] Add Playwright end-to-end (E2E) tests, API integration tests, and interactive map component tests.
- [ ] Publish Vitest coverage reports and track Lighthouse / Core Web Vitals metrics in GitHub Actions CI.
- [ ] Audit WCAG 2.2 AA compliance, improve screen reader announcements, and refine loading, empty, error, mobile filter drawer, and location permission states.

---

## Mid-Term Milestones: v1.3.0

### Geospatial Analysis & Nearby Services (P1)

- [ ] **Nearby Services:** List and sort municipal facilities by distance within a configurable radius of the user's location.
- [ ] **Heatmaps & Density Analysis:** Visualize service distribution (parks, healthcare, culture, public services) by district with interactive heatmap layers.
- [ ] **Spatial Queries:** Measure distances between points and list all services contained within a selected map area.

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
