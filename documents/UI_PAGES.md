# UI_PAGES.md

Overview of pages and main components.

## Pages
1. **Dashboard / Viewer**
   - Main page with full-screen (or split) 3D viewer.
   - Header with search and health indicator.
   - Left: filter panel (collapsible).
   - Right: inspector drawer (opens on click).

2. **Search Results (Modal / Dropdown)**
   - Autocomplete dropdown; optional results page for advanced search.

3. **Settings / About**
   - Link to API status, version, and sample tileset info.

## Main components
- `ViewerPanel` — Cesium/Three wrapper component.
- `SearchBar` — Debounced input + suggestions list.
- `InspectorDrawer` — shows `/api/v1/parcels/{ulpin}` payload rendered into sections.
- `FloorFilterPanel` — UI for selecting floors/units.
- `HealthBadge` — shows `/api/v1/health` status.
- `ErrorBoundary` — to catch viewer rendering issues.