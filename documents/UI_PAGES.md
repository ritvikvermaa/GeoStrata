# UI_PAGES.md

Overview of pages and main components.

## Pages
1. **Landing (`/`)** — what the system is (3D ULPIN + vertical property mapping), key numbers,
   feature tour, link into the dashboard.

2. **Dashboard / Viewer (`/dashboard`)**
   - Full-screen 3D viewer; header with search and health indicator.
   - Left: filter panel — land-use / volume categories (incl. *Subsurface* and *Air-rights*),
     floors.
   - Right: inspector drawer (opens on click).
   - Viewer overlays: legend, **Subsurface x-ray**, Recentre.

3. **Search results (`/search`)** — browse / advanced search grid with locator filter.

4. **Pipeline walkthrough (`/pipeline`)** — 5 guided stages: Ingestion → AI Extraction &
   Vertical Delineation → Deterministic Geometry → Topology Validation & Human Review → 3D ULPIN
   Issuance.

5. **Settings / About (`/settings`)** — service status, dataset counts (incl. below-ground and
   air-rights volumes), API contract.

## Main components
- `ViewerPanel` — react-three-fiber scene wrapper; x-ray state; hover tooltip; legend.
- `ParcelObject` — a building (glass massing + floor plates) **or** a volume box at its true
  vertical extent (basement / utility corridor / air-rights).
- `MetroLine`, `CityGround`, `Ground` — infrastructure and terrain (ground goes translucent in
  x-ray).
- `SearchBar` — debounced input + suggestions.
- `InspectorDrawer` — summary (stratum, vertical extent), **Vertical column**, ownership,
  rights & restrictions, **3D ULPIN anatomy**, flats & floors.
- `VerticalColumn` — elevation strip + list of volumes in the plot's column.
- `UlpinAnatomy` — decodes a 3D ULPIN and shows check-letter validity.
- `FilterPanel` — categories and floor range.
- Pipeline: `IngestionStage`, `ExtractionStage` (+ `DelineationPanel`), `GeometryStage`,
  `ReviewStage` (+ topology panel), `IssuanceStage`.
- `ErrorBoundary` — catches viewer rendering issues.
