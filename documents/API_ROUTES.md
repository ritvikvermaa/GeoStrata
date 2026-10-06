# API_ROUTES.md

This document defines the API contract behind the 3D ULPIN / vertical property-mapping system. The frontend prototype implements it against an in-memory mock (`app/src/api/client.ts`); a real backend drops in by setting `VITE_API_BASE`.

Identifiers are **3D ULPINs** (see [`ULPIN_SPEC.md`](ULPIN_SPEC.md)) — every volume (ground parcel, floor, basement, utility corridor, transport corridor, air-rights) has its own.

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
Volume metadata by 3D ULPIN.
- Purpose: click-to-inspect shows volume / ownership / rights data.
- Response fields:
  - `ulpin` (string) — 3D ULPIN, see `ULPIN_SPEC.md`
  - `parent_ulpin` (string|null) — ground parcel of the column for basement / air-rights volumes; an administrative parent for ground parcels
  - `locator_code` (string) — A/U/S/P/T/R (administrative land class)
  - `level` (int) — administrative level
  - `stratum` (string) — `G | F | B | U | T | A` (ground, floor/unit, basement, utility corridor, transport corridor, air-rights)
  - `vertical_extent` (object) — `{ z_min, z_max, reference: "surface" }`, metres vs. local ground; negative = below ground
  - `owner` (object) — `{ name, id, contact? }` — the owner **of this volume**, which may differ from the surface owner
  - `rights` (array of strings)
  - `restrictions` (array of strings)
  - `geometry_ref` (string) — pointer or id for the volume's solid (not raw geometry)
  - `building_id` (string|null) — present when the volume is a building with units
- Example (a basement owned with, but stratified apart from, the tower above it):
```json
{
  "ulpin": "UL3D-DEL-000-001-B01-T",
  "parent_ulpin": "UL3D-DEL-000-001-G00-N",
  "locator_code": "P",
  "level": 4,
  "stratum": "B",
  "vertical_extent": { "z_min": -7, "z_max": 0, "reference": "surface" },
  "owner": { "name": "Meridian Housing Society", "id": "own-501" },
  "rights": ["ownership", "parking-allocation", "strata-subdivision"],
  "restrictions": ["no-habitable-use", "fire-egress-clearance"],
  "geometry_ref": "geom-1011",
  "building_id": null
}
```

### `GET /api/v1/parcels/{ulpin}/column`
Every volume stacked over / under the plot that `ulpin` belongs to — the *vertical column*.
- Purpose: the inspector's elevation strip; "who owns what above and below this plot?".
- Response: volumes ordered top → bottom by `z_max`. Volumes in one column never overlap unless a registered right allows it.
```json
{
  "root_ulpin": "UL3D-DEL-000-004-G00-U",
  "volumes": [
    {
      "ulpin": "UL3D-DEL-000-004-A01-O",
      "display_name": "17 Sansad Marg — Air-Rights Volume (12–36 m)",
      "stratum": "A",
      "vertical_extent": { "z_min": 12, "z_max": 36, "reference": "surface" },
      "owner_name": "Sansad Marg Retail Holdings Pvt. Ltd.",
      "rights": ["air-rights", "transferable-development-rights"]
    },
    {
      "ulpin": "UL3D-DEL-000-004-G00-U",
      "display_name": "17 Sansad Marg — Heritage House",
      "stratum": "G",
      "vertical_extent": { "z_min": 0, "z_max": 11.4, "reference": "surface" },
      "owner_name": "National Heritage Trust",
      "rights": ["ownership", "custodianship"]
    }
  ]
}
```

### `GET /api/v1/parcels/search?query=`
3D ULPIN, address or owner search. Returns matching parcel summaries for the search/autocomplete.
- Query param: `query` (string)
- Response: array of parcel summary objects:
```json
[
  {
    "ulpin": "UL3D-DEL-000-001-G00-N",
    "display_name": "Meridian Block A — Tower 1",
    "tileset_id": "tileset-001",
    "centroid": { "lat": 28.6139, "lon": 77.209 },
    "stratum": "G",
    "locator_code": "A",
    "owner_name": "Meridian Housing Society"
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
      "ulpin": "UL3D-DEL-114-116-G00-C",
      "building_id": "bld-b3",
      "unit_id": null,
      "display_name": "Rajpath Sector — Block B3"
    },
    "related_parcel_ulpin": "UL3D-DEL-114-118-G00-Y",
    "title": "Eastern boundary offset",
    "location": "Eastern edge, full height — adjoining parcel UL3D-DEL-114-118-G00-Y",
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
  "ulpin": "UL3D-DEL-114-116-G00-C",
  "legacy_ulpin": "ULP-DEL-114-116",
  "stratum": "G",
  "vertical_extent": { "z_min": 0, "z_max": 27.2, "reference": "surface" },
  "column": [
    { "ulpin": "UL3D-DEL-114-116-B01-I", "stratum": "B", "vertical_extent": { "z_min": -3.4, "z_max": 0, "reference": "surface" } },
    { "ulpin": "UL3D-DEL-114-116-U01-C", "stratum": "U", "vertical_extent": { "z_min": -2.5, "z_max": -1.7, "reference": "surface" } }
  ],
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
- `column` lists the other volumes issued with this record (each has its own record). Floor ULPINs (`…-F03-G`) are derived from `building_id`'s units.
- `status`: `draft | pending_review | issued | superseded` — the UI only shows
  the Issuance stage once `status: "issued"`.
- `geometry_ref` here is the *sealed* solid (post-review), distinct from the
  `observed_geometry_ref` on any review item that touched it.
- Floor/unit detail (use, unit count, area per floor) comes from the existing
  `GET /api/v1/buildings/{building_id}/units` — no need to duplicate it here,
  just keep `building_id` resolvable from `ulpin` (see `parcels` table).

---

## Topology validation & ULPIN lookup — **implemented** (`app/src/api/`)

These two endpoints run for real in the in-browser mock (`app/src/api/core.ts`); the backend must return the same shapes.
Geometry is axis-aligned boxes (plan footprint × vertical extent); rotated footprints and real
solids come with the geometry engine. The pipeline walkthrough's own topology panel
(`TOPOLOGY_CHECKS` in `pipelineData.ts`) is still a scripted illustration.

### `GET /api/v1/parcels/{ulpin}/topology`
Validates the vertical column the volume belongs to, plus its interactions with the rest of the city.
```json
{
  "ulpin": "UL3D-DEL-000-001-B01-T",
  "plot_key": "DEL-000-001",
  "checks": [
    { "id": "column-overlap", "label": "Volumes in the column do not overlap", "status": "pass", "detail": "Every volume in this column occupies its own height band." }
  ],
  "issuable": true
}
```
- `status`: `pass | flag | info`. `issuable` is `true` only when no check is `flag`.
- Implemented check ids: `vertical-extent` (z_min ≤ z_max), `column-overlap` (no two volumes in a column share heights, unless a registered easement/right-of-way covers it), `nesting` (air-rights inside their plot footprint), `plan-double-claim` (no two ground parcels overlap in plan), `cross-plot-overlap` (no unexplained intersection with other plots' volumes), `airspace-accounted` (gaps between stacked volumes reported as `info`).
- Not yet implemented (need real solids): watertightness, ring validity, floor stacking tolerance, boundary agreement with the cadastre, vertical-datum residuals.

### `GET /api/v1/ulpin/{value}`
Parses and validates a 3D ULPIN (format + check letter) and says whether it is registered here.
```json
{ "value": "UL3D-DEL-000-001-B01-T", "valid": true, "city": "DEL", "zone": "000", "plot": "001", "stratum": "B", "level": 1, "check": "T", "registered": true }
```

---

## Notes & Mocking tips
- The frontend always expects the same field names and types — keep the contract stable.
- For development use a static JSON server (json-server), `fastapi` stub, or `express` mock that returns the example payloads above.
- Provide a sample `tileset.json` and at least one `.b3dm` tile in the mock path so Cesium/ThreeJS can load real 3D geometry.