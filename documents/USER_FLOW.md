# USER_FLOW.md

Primary user flows.

## Flow A — Search + Inspect
1. User types ULPIN or address into SearchBar.
2. Frontend calls `GET /api/v1/parcels/search?query=...`.
3. User selects result → frontend navigates (updates URL) and:
   - Requests `GET /api/v1/tiles/{tileset_id}/tileset.json` (if not already loaded).
   - Requests `GET /api/v1/parcels/{ulpin}` to populate inspector.
4. Viewer zooms to parcel centroid and highlights the parcel.
5. InspectorDrawer opens showing metadata. If the parcel is a building, floor list will be loaded.

## Flow B — Click-to-inspect
1. User clicks a rendered volume in the viewer.
2. Viewer calls provided callback with the clicked feature's metadata (e.g. `ulpin`, `feature_id`).
3. Frontend calls `GET /api/v1/parcels/{ulpin}`.
4. InspectorDrawer opens populated with the response.

## Flow C — Floor/Unit filter
1. With a building selected, frontend calls `GET /api/v1/buildings/{building_id}/units`.
2. `FloorFilterPanel` populates with floor buttons and unit checkboxes.
3. User filters units; viewer highlights only matching volumes (via metadata-driven styling).