# Contributing Guidelines

Thank you for contributing to İzmir Açık Veri Haritaları (İzmir Open Data Maps). This guide covers setup, conventions, and the checks every change must pass. For how the code is organised, read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) first.

---

## Code of Conduct

All contributors and maintainers are expected to maintain professional, respectful collaboration. Technical feedback must focus on architecture, correctness, and performance.

---

## Development Setup

### Prerequisites

- Node.js 22.x
- npm 10+ or compatible package manager
- Optional: a [CARTO Basemaps](https://carto.com/basemaps/) API key (`VITE_CARTO_API_KEY`). Without a key the app uses free OpenStreetMap tiles.

### Getting Started

```bash
# 1. Clone repository
git clone https://github.com/AtaCanYmc/izbb-acikveri-haritalari.git
cd izbb-acikveri-haritalari

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env

# 4. Start local development server
npm run dev
```

The application will be available at `http://localhost:5173`.

---

## Branching Model

Create feature branches directly from `main`:

```bash
git checkout -b feat/add-ev-charging-map
```

Branch naming convention:

- `feat/feature-name`: New features, map datasets, or visual components.
- `fix/issue-description`: Bug fixes, layout corrections, data mapping repairs.
- `docs/doc-topic`: Documentation updates or additions.
- `refactor/scope`: Code cleanup or structural changes without behavioral difference.
- `test/test-scope`: Adding or updating test suites.
- `chore/tool-name`: Build configuration, dependencies, or CI updates.

---

## Commit Guidelines

This project strictly follows [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/):

```text
<type>(<scope>): <short description>
```

### Allowed Types

| Type | Purpose |
| --- | --- |
| `feat` | New map dataset, layer, or user interface feature |
| `fix` | Bug fix or incorrect data parser remediation |
| `docs` | Documentation modifications |
| `refactor` | Code restructuring without feature addition or bug fix |
| `test` | Adding or updating unit tests |
| `chore` | Dependency bumps, build tools, or CI workflows |

### Examples

- `feat(maps): add public library coordinates parser`
- `fix(carto): append basemap api key to tile layer urls`
- `test(maps): add coordinate builder edge case coverage`

---

## Verification Pipeline

Before opening a pull request, run the same checks CI runs:

```bash
npm run lint                      # ESLint
npm run type-check                # TypeScript
npm run test:coverage -- --run    # Vitest with V8 coverage
npm run build                     # Production build
npm run test:e2e                  # Playwright E2E against the build (run `make e2e-install` once)
```

Or run everything with `make verify` (adds `npm audit`). `make help` lists every target.

CI ([`quality.yml`](.github/workflows/quality.yml)) runs lint and type check, `npm audit --audit-level=high`, unit tests with coverage, the build, Playwright E2E and Lighthouse on every push and pull request. All jobs must pass before merge.

---

## Adding a New Map Layer

Every layer is one entry in [`src/features/maps/config/mapRegistry.ts`](src/features/maps/config/mapRegistry.ts). Counts in the UI, SEO tags, `index.html` and the PWA manifest are derived from it, so do not hard-code the number of maps anywhere.

1. **Check the source.** Confirm the dataset is published on the [İzmir Open Data Portal](https://acikveri.bizizmir.com) under an open licence and has usable coordinates.
2. **Add a loader** in [`services/mapDataLoaders.ts`](src/features/maps/services/mapDataLoaders.ts). Call the `izmir-open-data-js` client and pass the payload through an adapter in [`services/mapDataAdapter.ts`](src/features/maps/services/mapDataAdapter.ts). Wrap the call in `executeWithResilience` (the `loadWrappedPoints` helper does this for the common CBS payload shape). If the payload has a new shape, add a Zod schema in [`services/mapDataSchemas.ts`](src/features/maps/services/mapDataSchemas.ts).
3. **Register the layer** in `mapRegistry.ts` with a unique kebab-case `id` (it becomes `?map=<id>`), a Turkish `title`, an existing `category`, copy for the search placeholder and empty state, and `sourceLabel` / `sourceUrl` pointing at the dataset page.
4. **Pick a marker glyph.** If the loader emits a new `MapPoint.type`, add a glyph for it in [`src/components/map/markerGlyphs.ts`](src/components/map/markerGlyphs.ts). A new category also needs an entry in [`utils/categoryMeta.ts`](src/features/maps/utils/categoryMeta.ts).
5. **Test it.** Add adapter tests with a representative payload, including invalid and `(0, 0)` coordinates.
6. **Update the docs.** Add the layer to [`docs/DATASETS.md`](docs/DATASETS.md) and the category table in both READMEs, and to `public/llms.txt` if it is a headline dataset.

---

## UI Guidelines

New or changed UI follows the design system in [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md):

- Style with semantic token utilities (`bg-surface`, `text-fg`, `border-line`, `shadow-e2`, `rounded-card`) instead of `isDarkMode ? … : …` ternaries.
- Reuse the primitives in `src/components/ui/` (`Button`, `IconButton`, `Chip`, `Badge`, `Dialog`, `EmptyState`, `ErrorState`). Every icon-only control needs an accessible label.
- Use the z-index scale (`z-(--z-dialog)` and similar), not raw numbers.
- Keep text at 12 px or larger and respect `prefers-reduced-motion`.
- When a new dataset introduces a new `MapPoint.type`, add a glyph for it in `src/components/map/markerGlyphs.ts`.

---

## Pull Request Checklist

1. Ensure new functions and data mappers have unit tests next to them (`*.test.ts` / `*.test.tsx`).
2. Do not commit `.env` or sensitive credentials.
3. Keep pull requests focused on a single logical change.
4. Fill out the pull request template completely, detailing changes and verification steps.
5. For UI changes, attach before/after screenshots (light and dark theme, and mobile when layout changes).
