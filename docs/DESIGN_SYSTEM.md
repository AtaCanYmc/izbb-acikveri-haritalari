# Design System ("Körfez")

This is the UI foundation for **İzmir Açık Veri Haritaları**: a quiet, map-first workspace. Surfaces are neutral, a single gulf-blue accent handles interaction, and colour is kept for data. Category hues appear only on markers, legends and category tags.

All tokens live in [`src/index.css`](../src/index.css) and are exposed as Tailwind CSS v4 utilities. Components use one class (`bg-surface`, `text-fg`), and that class works in the light, dark and high-contrast themes. There is no `tailwind.config.js`: Tailwind v4 reads `@theme` from CSS.

## Tokens

| Group | Utilities | Notes |
| --- | --- | --- |
| Surfaces | `bg-canvas`, `bg-surface`, `bg-surface-2`, `bg-surface-raised`, `bg-overlay` | `surface-raised` is for floating map chrome (96% opaque) |
| Text | `text-fg`, `text-fg-muted`, `text-fg-subtle` | Muted text keeps ≥ 4.5:1 contrast on its surface |
| Lines | `border-line`, `border-line-strong`, `divide-line` | 1 px borders only |
| Accent | `bg-accent`, `hover:bg-accent-hover`, `bg-accent-soft`, `text-accent-fg`, `text-on-accent` | Light-mode accent is `#0369a1`, so white text passes WCAG AA |
| Status | `text-ok` / `bg-ok-soft`, `text-warn` / `bg-warn-soft`, `text-danger` / `bg-danger-soft` | Freshness badges, toasts, errors |
| Selection | `--select` (`#f59e0b`) | One selected style for markers and list items |
| Elevation | `shadow-e1` (cards), `shadow-e2` (floating controls), `shadow-e3` (sheets, dialogs) | Dark mode leans on borders more than shadow |
| Radius | `rounded-control` 6 px, `rounded-card` 10 px, `rounded-panel` 14 px, `rounded-full` | Three sizes plus pills |
| Motion | `duration-(--dur-fast)` 120 ms, `--dur-base` 200 ms, `--dur-slow` 300 ms, `ease-standard` | Collapsed to ~0 under `prefers-reduced-motion: reduce` |
| Typography | `font-sans` = Inter Variable (self-hosted, `public/fonts/`, SIL OFL) | Scale 12 / 13 / 14 / 16 / 20 / 24 px; use `font-mono` only for coordinates and code |

### Stacking (z-index)

Use the scale with Tailwind's variable syntax, for example `z-(--z-dialog)`. Do not add raw numbers.

| Token | Value | Used by |
| --- | --- | --- |
| `--z-map-overlay` | 300 | Map loading, error and empty overlays |
| `--z-map-controls` | 400 | Floating map header and buttons |
| `--z-panel-backdrop` | 450 | Mobile drawer backdrop, detail card |
| `--z-panel` | 500 | Sidebar / panel |
| `--z-sheet` | 600 | Bottom sheets |
| `--z-popover` | 650 | Map-level warnings and popovers |
| `--z-header` | 700 | App header |
| `--z-dialog` | 900 | Modal dialogs |
| `--z-toast` | 1000 | Network / PWA status |
| `--z-system` | 1100 | PWA install prompt |

Leaflet panes render inside a `z-0` map wrapper, so they always stay below this scale.

## Components (`src/components/ui/`)

| Component | Purpose |
| --- | --- |
| `Button` / `buttonClassName` | Primary, secondary, ghost and danger actions in `sm` and `md`. Use `buttonClassName` to style links |
| `IconButton` | Icon-only button. `label` is required and becomes the accessible name and tooltip |
| `Chip` | Filter or toggle pill. Pass `pressed` to expose `aria-pressed` |
| `Badge` | Small status or category label with tones `neutral`, `accent`, `ok`, `warn`, `danger` |
| `Dialog` | Modal with a portal, focus trap, focus return, Escape and backdrop close, and scroll lock. Shows as a bottom sheet on small screens |
| `Sheet` | Non-modal mobile bottom sheet with `peek` / `half` / `full` snap points; drag the handle, tap it, or use Enter / ArrowUp / ArrowDown |
| `Skeleton` | Loading placeholder lines |
| `EmptyState` / `ErrorState` | Centred status message (`role="status"` / `role="alert"`) with an optional action |

`Dialog` accepts `initialFocusRef` to focus a specific element (for example a search box) instead of the first focusable one.

## App shell

| Piece | Where | Notes |
| --- | --- | --- |
| Navigation rail | [`NavRail.tsx`](../src/features/maps/components/NavRail.tsx) | Desktop only (`md` and up), 56 px wide. Holds app-level actions: home, map switcher, panel toggle, CKAN catalogue, district comparison and route planner (panel views, pressed while open; the route item carries the stop count), platform hub, download, API docs, contrast and theme. On mobile the same actions stay in the panel header, which hides them from `md` up |
| Map switcher | [`MapSwitcher.tsx`](../src/features/maps/components/MapSwitcher.tsx) | Command palette on `Dialog`. Opens with Ctrl/Cmd+K anywhere (`useMapSwitcherShortcut`), the rail, the panel's "Harita değiştir" button, the mobile title pill or the home header. Combobox + listbox: focus stays in the input, arrows move `aria-activedescendant`, Enter opens. Without a query it lists recently viewed maps, then every map by category |
| Recently viewed | `recordRecentMap` / `getRecentMapIds` in `offlineCache.ts` | Most recent first, at most 8, stored in `localStorage` (`izbb-map-recent`) on this device only. Shown in the switcher and on the home page |
| Dataset information | [`DatasetInfoDialog.tsx`](../src/features/maps/components/DatasetInfoDialog.tsx) | Opened from the panel's "Bilgi" button or the rail. Shows source, licence, loaded and filtered record counts, live/cache state, last sync, the stored validation summary (`dataHealth.ts`), the offline copy and export formats. It shows only values the app already keeps and says so when one is missing |

**Panel views.** Tools that work alongside the map open inside the side panel, not in a dialog: `PanelView` in [`OpenDataSidebar.tsx`](../src/features/maps/components/OpenDataSidebar.tsx) switches the area under the panel header between the list, district comparison and the route planner ([`components/analysis/`](../src/features/maps/components/analysis/)). [`PanelToolView`](../src/features/maps/components/analysis/PanelToolView.tsx) gives each tool a heading (focused on open) and a "Listeye dön" button. The page owns the view so the rail can open it, and opening a tool also opens a closed panel. Use a dialog only for tasks that do not need the map.

Every modal (download, CKAN catalogue, API docs, platform hub, dataset information, map switcher) is built on `Dialog`. Do not add a hand-rolled overlay: focus trap, Escape, focus return and scroll lock come from `Dialog`. Tabs inside a dialog use `role="tablist"` with arrow, Home and End keys, as in `PlatformHubModal`.

## Map workspace

- **Camera in the URL.** `lat`, `lng` and `z` mirror the camera ([`mapViewUrl.ts`](../src/features/maps/utils/mapViewUrl.ts), [`useMapViewUrl.ts`](../src/features/maps/hooks/useMapViewUrl.ts)) with a debounced `replaceState`. A link with a valid view opens there and skips the first fit-to-data; switching maps clears it. Both engines read and write it.
- **Legend.** [`MapLegend.tsx`](../src/features/maps/components/MapLegend.tsx) sits bottom-right, open by default from `md` up. It lists only what is drawn: the layer, selection and clusters, plus the user location, nearby radius, heatmap, route and measurement when they are on. Swatch colours mirror the overlay styles in `mapEngine.ts`; change both together.
- **Notifications.** Use `toast` from `react-hot-toast`; [`AppToaster`](../src/components/ui/AppToaster.tsx) styles it with tokens, so toasts follow the light, dark and high-contrast themes.
- **Vector view.** `VectorMapView` is created once; a theme change swaps the style (`setStyle(..., {diff: false})`) and re-adds the data layers on `style.load`. MapLibre's worker is set explicitly with `setWorkerUrl` from a `?url` import, because the bundled module cannot find it on its own.
- **Overlays in both engines.** Heatmap, nearby radius, measurement, route and user position are `GeoJSONLayerSpec`s from `mapEngine.ts`. Leaflet draws them in `leafletMapEngine.ts`; MapLibre draws them in `mapLibreMapEngine.ts` (GL `heatmap`, a geodesic `fill` + `line` for metre circles, a `symbol` label on measured lines) below the data layers, except specs with `aboveData`. Add an overlay to the spec builders, not to one view.
- **Layers.** [`LayersControl.tsx`](../src/features/maps/components/LayersControl.tsx) sits above the legend: map engine (radio cards), heatmap and "Yakınımdakiler" with its radius (switches). It is a non-modal disclosure (Escape or an outside click closes it and focus returns to the button); while open, the page lifts the map-key container above other map notices. Display options belong here, not in the panel toolbar; the toolbar keeps list filters ("Yakınımda" stays there too because it filters the list).
- **Side panel files.** `OpenDataSidebar.tsx` composes [`components/sidebar/`](../src/features/maps/components/sidebar/): `SidebarHeader`, `DataFreshnessBar`, `FilterToolbar`, `PointsList`, `PointCard`, and the shared `types.ts` (`OpenDataSidebarProps`, `PanelView`).
- **Map controls.** [`MapControlStack.tsx`](../src/features/maps/components/MapControlStack.tsx) is the zoom / fit / locate group in both views; geolocation comes from [`useUserLocation.ts`](../src/features/maps/hooks/useUserLocation.ts).

## Map markers

[`src/components/map/mapIcons.tsx`](../src/components/map/mapIcons.tsx) draws markers as Leaflet `divIcon`s:

- The pin colour is the map category's `accentColor` from `categoryMeta.ts`. The glyph comes from `MapPoint.type` via [`markerGlyphs.ts`](../src/components/map/markerGlyphs.ts), which uses lucide path data. Unknown types fall back to a map-pin glyph.
- The selected state is drawn inline (larger pin with an amber outline). No marker image is loaded from the network.
- Icons are cached per type, colour and selected state. The icon box matches the visible pin, so the hit area and keyboard focus ring are accurate.
- Clusters (`createClusterIcon`) use a surface-coloured bubble with a category-coloured ring.

To give a new dataset its own glyph, add its `type` key to `MARKER_GLYPHS`, using the path data of a lucide icon.

## Rules for new UI code

1. Style with tokens (`bg-surface`, `text-fg-muted`, `border-line`) rather than `isDarkMode ? … : …` ternaries or `dark:` pairs. Older components are being migrated phase by phase.
2. Reuse `src/components/ui/` before building a new control. Every icon-only control needs an accessible name.
3. Keep text at 12 px or larger, and keep touch targets at 40 px or larger (44 px on primary mobile controls).
4. Use one transition duration token. Never add infinite animations, apart from loading indicators and the user-location pulse.
5. Never invent data. Show only fields that exist on `MapPoint` or the map definition.
