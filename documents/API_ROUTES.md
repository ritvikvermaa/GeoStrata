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

## Discrepancy Review & Issuance (Member 6 contract)

Backs the `/pipeline` walkthrough's Discrepancy Detection & Human Review and
ULPIN Issuance stages. **Not yet wired to a live API** — the frontend prototype
currently renders this from a hardcoded narrative mock
(`app/src/pipeline/pipelineData.ts`), built to spec out exactly what a review UI
needs. Treat the shapes below as the target contract; field names follow the
same `snake_case` convention as the rest of this document.

### `GET /api/v1/review-queue`
List open (and optionally resolved) discrepancy items.
- Query params: `status` (optional — `pending|approved|corrected|rejected|escalated`), `ulpin` (optional, scope to one parcel)
- Response: array of review-queue items:
```json
[
  {
    "review_id": "rev-2026-0731-a",
    "discrepancy_id": "disc-2026-0731-a",
    "status": "pending",
    "kind": "ownership-conflict",
    "parcel": {
      "ulpin": "ULP-DEL-114-116",
      "building_id": "bld-b3",
      "unit_id": null,
      "display_name": "Rajpath Sector — Block B3"
    },
    "related_parcel_ulpin": "ULP-DEL-114-118",
    "title": "Eastern boundary offset",
    "location": "Eastern edge, full height — adjoining parcel ULP-DEL-114-118",
    "measurement": {
      "summary": "0.82 m outward vs. the 2019 cadastral record",
      "overlap_area_sqm": 21.3,
      "unit": "m"
    },
    "geometry": {
      "official_geometry_ref": "geom-cadastral-2019-1116",
      "observed_geometry_ref": "geom-reconstructed-2026-1116-v3",
      "delta_geometry_ref": "geom-delta-1116-east"
    },
    "explanation": "The reconstructed wall sits 0.82 m east of the recorded line for the full façade…",
    "evidence": [
      { "label": "Reconstructed geometry", "value": "RMSE 18 mm · watertight · 8/8 floors agree" },
      { "label": "Cadastral record", "value": "Survey 2019 · plane-table · declared ±0.30 m" }
    ],
    "classification_confidence": 0.93,
    "created_at": "2026-09-04T05:10:00Z",
    "resolved_at": null,
    "reviewer_id": null,
    "notes": null
  }
]
```
- `geometry.*_geometry_ref` are opaque pointers (same convention as `geometry_ref` above) — the frontend never parses raw geometry. `delta_geometry_ref` is a precomputed, lightweight diff (small GeoJSON polygon in the working CRS) for the 2D overlay drawn in the review pane; it's the one piece here that's *not* a 3D-Tiles pointer, because the UI draws it directly.
- `kind` is system-proposed (`ownership-conflict` vs `legal-restriction`) — the reviewer confirms or overrides it, they don't invent it from scratch.

### `GET /api/v1/review-queue/{review_id}`
Single item, same shape as above.

### `POST /api/v1/review-queue/{review_id}/decision`
Reviewer submits a decision.
- Request:
```json
{
  "reviewer_id": "off-4471",
  "decision": "corrected",
  "classification": "legal-restriction",
  "notes": "Confirmed easement instrument EAS-DEL-2004-2291; recording as restriction, not a dispute.",
  "corrected_geometry": {
    "geometry_ref": "geom-corrected-1116-sw-v2",
    "crs": "EPSG:32643",
    "floors_affected": null
  }
}
```
- `decision`: `approved | corrected | rejected | escalated`. Note the 4th value —
  **`escalated`** is not optional for us: a genuine ownership conflict (see the
  "Eastern boundary offset" case) isn't approved/corrected/rejected on the spot,
  it's frozen and routed to a Survey & Settlement officer for adjudication. If
  your `status` enum only has 3 values today, please add a 4th rather than
  overloading `rejected` for this — the UI treats "sent for adjudication" very
  differently from "rejected".
- `classification` (optional): lets the reviewer confirm or override the
  system-proposed `kind` from the queue item.
- `corrected_geometry` (optional, present only when `decision: "corrected"`):
  either `geometry_ref` (preferred — pointer to a geometry your service already
  persisted/versioned) or an inline `geometry` GeoJSON object for a small manual
  edit not yet persisted server-side. Send one or the other, not both.
- Response: the updated review-queue item (same shape as `GET`, with `status`,
  `reviewer_id`, `notes`, `resolved_at` filled in).

### `GET /api/v1/parcels/{ulpin}/record`
The final, sealed record — what the ULPIN Issuance stage renders once every
linked review item is resolved.
```json
{
  "ulpin": "UL3D-DEL-2026-000731-B",
  "legacy_ulpin": "ULP-DEL-114-116",
  "status": "issued",
  "version": 1,
  "display_name": "Rajpath Sector — Block B3, Mixed-use",
  "address": "14 Sansad Marg service lane, New Delhi",
  "class": "Mixed-use",
  "owner": { "id": "own-B3-021", "name": "Rajpath Block B Owners' Association" },
  "centroid": { "lat": 28.6147, "lon": 77.2071 },
  "crs": "EPSG:32643 — UTM zone 43N",
  "tileset_id": "tileset-001",
  "geometry_ref": "geom-sealed-1116-v4",
  "floors": 8,
  "floor_plate_sqm": 764.0,
  "rights": ["ownership", "lease", "commercial-use", "strata-subdivision"],
  "restrictions": ["utility-easement-sw-corner (EAS-DEL-2004-2291)", "height-cap-30m"],
  "review_history": [
    { "review_id": "rev-2026-0731-a", "kind": "ownership-conflict", "decision": "escalated", "reviewer_id": "off-4471", "resolved_at": "2026-09-04T06:02:00Z" },
    { "review_id": "rev-2026-0731-b", "kind": "legal-restriction", "decision": "corrected", "reviewer_id": "off-4471", "resolved_at": "2026-09-04T06:05:00Z" }
  ],
  "issued_at": "2026-09-04T11:20:00+05:30",
  "issued_by": "off-4471"
}
```
- `status`: `draft | pending_review | issued | superseded` — the UI only shows
  the Issuance stage once `status: "issued"`.
- `geometry_ref` here is the *sealed* solid (post-review), distinct from the
  `observed_geometry_ref` on any review item that touched it.
- Floor/unit detail (use, unit count, area per floor) comes from the existing
  `GET /api/v1/buildings/{building_id}/units` — no need to duplicate it here,
  just keep `building_id` resolvable from `ulpin` (see `parcels` table).

---

## Notes & Mocking tips
- The frontend always expects the same field names and types — keep the contract stable.
- For development use a static JSON server (json-server), `fastapi` stub, or `express` mock that returns the example payloads above.
- Provide a sample `tileset.json` and at least one `.b3dm` tile in the mock path so Cesium/ThreeJS can load real 3D geometry.