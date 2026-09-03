# API_ROUTES.md

This document defines the mock API contract the Frontend & 3D WebGL Developer will use to build the 3D cadastral dashboard.

> **Base path**: `/api/v1`

## Endpoints (minimum set for Day 1)

### `GET /api/v1/tiles/{tileset_id}/tileset.json`
Returns the root `tileset.json` for a 3D Tileset (CesiumJS / 3D Tiles).
- Purpose: Viewer loads the tileset root URL.
- Response: Standard 3D Tiles `tileset.json`.  
- Example:
```json
{
  "asset": { "version": "1.0" },
  "geometricError": 200,
  "root": {
    "boundingVolume": { "region": [1.0,1.0,2.0,2.0,0,50] },
    "geometricError": 0,
    "refine": "ADD",
    "content": { "uri": "tiles/0.b3dm" }
  }
}
```

### `GET /api/v1/parcels/{ulpin}`
Parcel metadata by ULPIN.
- Purpose: Click-to-inspect shows parcel/ownership/rights data.
- Response fields:
  - `ulpin` (string)
  - `parent_ulpin` (string|null)
  - `locator_code` (string) — A/U/S/P/T/R
  - `level` (int) — administrative level
  - `owner` (object) — `{ name, id, contact? }`
  - `rights` (array of strings)
  - `restrictions` (array of strings)
  - `geometry_ref` (string) — pointer or id for parcel footprint (not raw geometry)
- Example:
```json
{
  "ulpin": "ULP-000-123",
  "parent_ulpin": "ULP-000-100",
  "locator_code": "A",
  "level": 3,
  "owner": { "name": "Jane Doe", "id": "owner-987" },
  "rights": ["ownership", "usufruct"],
  "restrictions": ["heritage-protected"],
  "geometry_ref": "geom-1423"
}
```

### `GET /api/v1/parcels/search?query=`
ULPIN or address-based search. Returns matching parcel summaries for the search/autocomplete.
- Query param: `query` (string)
- Response: array of parcel summary objects:
```json
[
  {
    "ulpin": "ULP-000-123",
    "display_name": "123 Example St — Building A",
    "tileset_id": "tileset-001",
    "centroid": { "lat": 12.34, "lon": 56.78 }
  }
]
```

### `GET /api/v1/buildings/{building_id}/units`
Returns vertical units in a building (for floor/unit filter panel).
- Response:
```json
{
  "building_id": "bld-001",
  "units": [
    { "unit_id": "u-101", "floor": 1, "label": "101", "type": "residential" },
    { "unit_id": "u-201", "floor": 2, "label": "201", "type": "residential" }
  ]
}
```

### `GET /api/v1/health`
Liveness and basic metadata (used by frontend to show service status).
- Response:
```json
{ "status": "ok", "version": "0.1.0-mock", "time": "2026-09-01T07:00:00Z" }
```

---

## Notes & Mocking tips
- The frontend always expects the same field names and types — keep the contract stable.
- For development use a static JSON server (json-server), `fastapi` stub, or `express` mock that returns the example payloads above.
- Provide a sample `tileset.json` and at least one `.b3dm` tile in the mock path so Cesium/ThreeJS can load real 3D geometry.