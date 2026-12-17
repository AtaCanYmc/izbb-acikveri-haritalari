# Roadmap

This roadmap tracks engineering milestones, data reliability improvements, geospatial analytics, and platform growth for **Izmir Open Data Maps** as it evolves into **Izmir Urban Intelligence** — an open civic GIS and urban analytics platform.

---

## Completed Releases (`v1.0.0` – `v2.0.0`)

### v1.0.0 & v1.1.0 — Core Platform, WebWorker Clustering & Accessibility

- [x] Integration of municipal datasets from the Izmir Open Data Portal via `izmir-open-data-js`.
- [x] Marker clustering (`leaflet.markercluster`), WebWorker grid clustering (>2,000 points), and viewport coordinate bounding.
- [x] Dynamic light/dark tile layers (free OpenStreetMap default + optional CARTO Basemaps) and WCAG 2.1 AAA high-contrast theme.
- [x] PWA installation prompt, keyboard drawer navigation, transit routing links, and client-side export (PNG, GeoJSON, CSV, JSON, offline HTML).
- [x] Automated CI quality workflow (ESLint, TypeScript, Vitest) and Dependabot auto-merge.

### v1.2.0 — SDK v2.4.0 Migration, Zod Reliability, Filtering & E2E Foundation

- [x] Upgraded `izmir-open-data-js` to `^2.4.0` with a dedicated **Map Data Adapter** (`toGeoJSON()`, `extractCoordinates()`), Zod runtime validation, `(0, 0)`/corrupt coordinate filtering, address sanitization, deduplication, and timeout/retry resilience.
- [x] Per-map data freshness indicators (`Canlı Veri` / `Önbellek` / `Çevrimdışı`), `NetworkFirst` Workbox API caching, and per-dataset **CC BY 4.0** attribution.
- [x] React/Leaflet render optimizations (`React.memo`, incremental selection icon updates, lazy-loaded map/modal chunks, mobile render preset).
- [x] Multi-criteria simultaneous filtering (district, neighborhood, badge), map ↔ list viewport sync, URL-shareable filter state, and WCAG 2.2 AA `aria-live="polite"` announcements.
- [x] SDK integration tests, React component tests, Playwright E2E suite, `@vitest/coverage-v8` CI reporting, and Lighthouse / Core Web Vitals CI checks.

### v1.3.0 & v2.0.0 — Geospatial Analysis, Platform Hub, Vector Tiles & Hardening

- [x] Expanded catalog to **42 municipal datasets** (single-source `TOTAL_MAP_COUNT` across UI, SEO, and Vite build) + CKAN Open Data Catalog search.
- [x] Nearby Services radius search (`1–25 km`), Canvas heatmap layer, district density breakdown, and point-to-point distance measurement.
- [x] Configurable cache TTL (`1h / 6h / 24h`), explicit online/offline status & Service Worker update prompt, and protected **Emergency Offline Packs**.
- [x] Security hardening: `npm audit` CI gate (0 vulnerabilities), referrer policy & CSP documentation in `SECURITY.md`, and automated static `noopener noreferrer` link audit.
- [x] **Platform Hub:** District Comparison Dashboard (with TÜİK 30-district per-100k population ratios), Multi-Stop Route Planner (nearest-neighbor optimizer + Google Maps multi-waypoint export), Open Data Analytics Center, and Real-Time ESHOT & BİSİM transit feeds.
- [x] Lazy-loaded **MapLibre GL** vector tile mode (`Raster / Vektör` toggle), three-layer architecture barrels (`data/`, `domain/`, `components/`), and theme-aware Light/Dark SVG architecture diagrams.

---

## Upcoming Priority Overview (`v2.1.0` – `v3.0.0`)

| Stage | Milestone Focus | Target | Priority |
| --- | --- | --- | --- |
| 1 | Live Data Health Panel (valid-record %, dropped coordinates, staleness) | v2.1.0 | P0 |
| 2 | Unified `MapEngine` abstraction cleanly separating Leaflet & MapLibre GL | v2.1.0 | P0 |
| 3 | Multi-layer overlay composition (e.g., disaster + hospitals + fire + density) | v2.1.0 | P1 |
| 4 | Isochrone / accessibility analysis (5, 10, 15 min reachable areas) | v2.1.0 | P1 |
| 5 | Global cross-map search, user favorites, and draggable mobile bottom sheets | v2.1.0 | P1 |
| 6 | Clean prerendered SEO routes (`/harita/<slug>`) + coordinate/zoom URL state | v2.1.0 | P1 |
| 7 | IndexedDB cache migration, region-selective offline tiles & API/tile offline test matrix | v2.2.0 | P2 |
| 8 | Administrative boundary vectors (district/neighborhood GeoJSON/TopoJSON) & polygon area tool | v2.2.0 | P2 |
| 9 | Verified municipal layer expansion (ESHOT/Metro/Tram/İZBAN, air quality, parks, bike paths) & time-series snapshots | v2.2.0 | P2 |
| 10 | Bilingual English docs (`README.en.md`), community onboarding & multi-city Urban Intelligence ecosystem | v3.0.0 | P2 |

> **Priority key:** `P0` = core platform architecture & data transparency; `P1` = high-impact GIS analysis, discovery & SEO growth; `P2` = deep offline storage, new datasets & ecosystem expansion.

---

## Next Release: v2.1.0 — Data Health, Unified MapEngine & Multi-Layer GIS

### Data Health & MapEngine Unification (P0)

- [x] **Data Health Panel:** Track and display per-dataset valid-record ratio, dropped/invalid coordinate count, missing-location breakdown, staleness age, and last successful sync timestamp across all 42 datasets.
- [x] **Unified `MapEngine` Interface:** Extract a shared `MapEngine` contract (`addLayer`, `removeLayer`, `setView`, `fitBounds`) so Leaflet (standard markers/popups) and MapLibre GL (vector tiles, heatmaps, dense GIS) share state cleanly without duplicating logic.

### Advanced GIS & Layer Composition (P1)

- [ ] **Multi-Layer Overlay Composition:** Allow combining complementary layers on one canvas (e.g., emergency gathering zones + hospitals + fire stations + district population density) with explicit scope/freshness disclaimers noting results are informational, not official emergency assessments.
- [ ] **Isochrone / Accessibility Analysis:** Visualize 5-, 10-, and 15-minute reachable service zones from a selected location.

### Discovery, Personalization & SEO Growth (P1)

- [ ] **Global Cross-Map Search:** Search locations across all 42 datasets from a single unified search bar.
- [ ] **Favorites & Side-by-Side Comparison:** Let users bookmark frequently used locations locally and compare two districts side by side.
- [ ] **Enhanced Mobile Map UX:** Add draggable bottom-sheet location cards optimized for one-handed mobile navigation.
- [ ] **Clean Prerendered SEO Routes:** Support indexable per-map routes (`/harita/nobetci-eczaneler`, `/harita/hastaneler`, etc.) with map center coordinates and zoom persisted in shareable URLs.

---

### UI/UX Redesign — Professional GIS Workspace (P0–P1)

A phased redesign that preserves every route, dataset, API integration and export. Design rules live in [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md).

- [x] **Phase A — Design system foundation:** semantic tokens for light, dark and high-contrast themes, a z-index and motion scale, `prefers-reduced-motion`, self-hosted Inter, and `src/components/ui` primitives (accessible `Dialog` with focus trap). Dead `tailwind.config.js`, `App.css` and the unused `leaflet-easyprint` dependency removed.
- [x] **Phase B — Map workspace:** category-coloured markers with type glyphs for all 42 maps, inline selected state, a grouped right-edge control stack (zoom, fit to data, locate), fit-to-data on load, no duplicate popup, and map-level loading, error and empty states.
- [x] **Phase C — Feature details & mobile sheet:** detail card with category, source, last sync and copyable coordinates (placeholder "Bilinmiyor" fields hidden); snap-point bottom sheet on mobile with the selected feature kept above it; map visible by default on phones; Escape no longer closes details while a dialog or text field is active.
- [x] **Phase D — App shell:** desktop navigation rail, searchable map switcher (Ctrl/Cmd+K), recently viewed maps, sidebar header and toolbar on design tokens, and a lighter home hero.
- [x] **Phase D follow-up — Panel decomposition:** `OpenDataSidebar.tsx` split into `components/sidebar/` (header, freshness bar, filter toolbar, list, card, shared props); a map "Katmanlar" popover for engine, heatmap and the nearby ring.
- [ ] **Desktop feature details inside the panel:** deferred. The floating detail card keeps the results list visible next to the selection; moving details into the panel would hide the list. Revisit with user feedback.
- [x] **Phase E — Data explorer & dialogs:** dataset information dialog (source, licence, record counts, live/cache, last sync, validation summary, offline copy, export formats); all modals moved to the shared `Dialog`; analysis hub tabs as an accessible tablist.
- [x] **Phase E follow-up — Analysis tools as panel views:** district comparison and the route planner open inside the side panel (rail items, a "Rota" chip, and a link from the district density list), loaded on first use; the platform hub dialog keeps data health, offline tools and live transit.
- [x] **Phase F — Map state & vector parity:** `lat`/`lng`/`z` URL state; MapLibre view with category colours, selection highlight, fit to data, cluster zoom, theme switching without a remount and PNG export; themed toasts; a map legend.
- [x] **Phase F follow-up — Vector overlays:** the MapLibre view draws the heatmap (native GL heatmap), the nearby radius (geodesic polygon), distance measurement with its label, the route and the user's position; it shares the raster view's zoom / fit / locate controls, reads geolocation itself and reports the viewport for list sync.

---

## Mid-Term Milestones: v2.2.0 — IndexedDB Offline, Boundaries & New Layers

### Storage, Offline & Vector Boundaries (P2)

- [ ] **IndexedDB Cache & Region-Selective Offline Downloads:** Migrate dataset persistence from `localStorage` to IndexedDB, support downloading map tiles for selected Izmir regions, and test API data offline availability independently from map tile offline availability.
- [ ] **Administrative Boundaries & Polygon Area Tool:** Add GeoJSON/TopoJSON district and neighborhood boundary overlays alongside interactive polygon drawing with area calculation.
- [ ] **Time-Series & Historical Snapshots:** Store and compare periodic snapshots for dynamic datasets (parking occupancy, air quality, transit).

### Verified Dataset Expansion & Community Growth (P2)

- [ ] **New Municipal Datasets (license & coordinate audited):** ESHOT stops/routes, Metro/Tram/İZBAN stations & transfer hubs, air quality sensors, parks/green spaces, bike paths, and social/playground facilities where authoritative open data sources exist.
- [ ] **Bilingual Docs & Open Source Community:** Add English documentation (`README.en.md`), `good first issue` templates, GitHub Discussions, and SDK + map integration recipes for universities, civic NGOs, and developers.

---

## Long-Term Vision: v3.0.0 — Izmir Urban Intelligence & Multi-City Ecosystem

- [ ] **Complementary Ecosystem Architecture:** Evolve `izmir-open-data-js` (SDK/data layer), `izbb-acikveri-haritalari` (citizen map platform), and an optional `izmir-spatial-analytics` research module as loosely coupled projects.
- [ ] **Multi-City Common GeoJSON Schema:** Standardize domain schemas (Health, Transport, Culture, Disaster, Environment) to support separate expansion adapters for other Turkish metropolitan municipalities (İstanbul İBB, Ankara ABB, Antalya) while preserving the İzmir platform identity.
- [ ] **Privacy-Friendly Product Metrics:** Track high-level platform adoption (monthly active usage, popular categories, search/export counts, PWA installs, data accuracy rates) without storing sensitive user location history.

---

## Suggesting New Milestones

To suggest a dataset, geospatial feature, or architectural improvement, open an issue using the [Feature Request template](.github/ISSUE_TEMPLATE/feature_request.yml).
