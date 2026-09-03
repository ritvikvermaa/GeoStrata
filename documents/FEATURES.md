# FEATURES.md

Target features for the 3D cadastral dashboard (MVP → v1).

## MVP (Day 1 against mock API)
- CesiumJS/ThreeJS viewer renders provided `tileset.json` and `.b3dm` tile(s).
- ULPIN search/autocomplete with results from `GET /api/v1/parcels/search?query=`.
- Click-to-inspect: click a building/volume to open inspector with `/api/v1/parcels/{ulpin}` data.
- Floor/unit filter panel populated from `/api/v1/buildings/{building_id}/units`.
- Health indicator (reads `/api/v1/health`) in header.
- Fully mocked backend; frontend code requires no changes when switching to real API (contracts honored).

## v1 (After integration)
- Spatial zoom-to and highlight for selected parcel.
- Deep-linking: URL contains `ulpin` and filter state.
- Export parcel metadata (CSV / PDF).
- Layer controls (toggle additional 3D overlays).
- Performance: streaming tiles, LOD, and memory management.

## Nice-to-have
- 2D map synchronized with 3D viewer (leaflet or Mapbox).
- Editing suggestions (flag metadata changes) with review workflow.
- User roles & permission-based UI.