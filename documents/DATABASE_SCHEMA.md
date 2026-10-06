# DATABASE_SCHEMA.md

Suggested minimal database schema for the API backing the 3D ULPIN / vertical property-mapping system.
This is intentionally small — the frontend never touches raw pipeline data, it reads API objects.

The central idea: a **parcel row is a volume**, not a polygon. Every row carries a `stratum` and a
vertical extent, and rows that share a plot key form a vertical *column*.

## Tables / Collections

### parcels
One row per volume.
- `ulpin` (PK, string) — 3D ULPIN, format in `ULPIN_SPEC.md`
- `plot_key` (string, indexed) — `CITY-ZONE-PLOT`, derived from the ULPIN; groups a vertical column
- `stratum` (char) — `G | F | B | U | T | A`
- `z_min` (float) — metres vs. local ground surface (negative = below)
- `z_max` (float)
- `parent_ulpin` (string, nullable) — the column's ground parcel for B/U/A volumes
- `locator_code` (string) — one of [A, U, S, P, T, R]
- `level` (integer)
- `owner_id` (string)
- `rights` (json/array)
- `restrictions` (json/array)
- `geometry_ref` (string) — the volume's solid (a closed 3D mesh / B-rep, never a 2D polygon)
- `tileset_id` (string) — which tileset contains the 3D volumes
- `centroid_lat` (float)
- `centroid_lon` (float)
- `display_name` (string)
- `metadata` (json) — flexible store for additional attributes

### owners
- `owner_id` (PK, string)
- `name` (string)
- `contact` (json)
- `type` (string) — `person` or `organization`

### tilesets
- `tileset_id` (PK, string)
- `tileset_root_url` (string) — path to `tileset.json`
- `bounds` (json) — spatial extent
- `status` (string) — `ready|processing|missing`

### buildings
- `building_id` (PK, string)
- `ulpin` (FK -> parcels.ulpin)
- `display_name` (string)
- `levels` (int)
- `metadata` (json)

### units
- `unit_id` (PK, string)
- `building_id` (FK)
- `unit_label` (string)
- `floor` (int)
- `type` (string)
- `owner_id` (FK)
- `rights` (json)

### discrepancies
Backs `GET /api/v1/review-queue` (see API_ROUTES.md). One row per detected
disagreement between reconstructed and recorded geometry.
- `discrepancy_id` (PK, string)
- `ulpin` (FK -> parcels.ulpin)
- `building_id` (FK, nullable)
- `unit_id` (FK, nullable) — set when the discrepancy is unit-scoped, not building-wide
- `related_ulpin` (string, nullable) — the other parcel in an ownership conflict
- `kind` (string) — `ownership-conflict | legal-restriction`, system-proposed
- `classification_confidence` (float, nullable)
- `title` (string)
- `location` (string) — human-readable
- `measurement_summary` (string), `overlap_area_sqm` (float), `measurement_unit` (string)
- `official_geometry_ref` (string) — the recorded/cadastral geometry
- `observed_geometry_ref` (string) — the deterministically reconstructed geometry
- `delta_geometry_ref` (string, nullable) — precomputed diff, small enough to inline as GeoJSON in the API response
- `explanation` (text)
- `evidence` (json) — array of `{label, value}`
- `created_at` (timestamp)

### reviews
One row per reviewer decision against a `discrepancies` row (append-only —
keep history rather than overwriting, `parcels.record` reads the latest one per
discrepancy).
- `review_id` (PK, string)
- `discrepancy_id` (FK -> discrepancies.discrepancy_id)
- `status` (string) — `pending | approved | corrected | rejected | escalated`
- `reviewer_id` (FK -> users/officers)
- `classification` (string, nullable) — reviewer's confirmed/overridden `kind`
- `notes` (text, nullable)
- `corrected_geometry_ref` (string, nullable) — set when `status = corrected`
- `resolved_at` (timestamp, nullable)

### parcel_records
The sealed, versioned record issued once every linked `reviews` row for a
parcel reaches a terminal status. Backs `GET /api/v1/parcels/{ulpin}/record`.
- `ulpin` (PK, string) — may be a new 3D ULPIN distinct from a `legacy_ulpin`
- `legacy_ulpin` (string, nullable) — the pre-existing 2D/legacy record it supersedes
- `version` (integer)
- `status` (string) — `draft | pending_review | issued | superseded`
- `geometry_ref` (string) — the sealed solid, post-review (distinct from any `observed_geometry_ref` above)
- `issued_at` (timestamp, nullable)
- `issued_by` (FK -> users/officers, nullable)

### topology_checks
Result of each validation run per parcel column (append-only). Backs `GET /api/v1/parcels/{ulpin}/topology`.
- `check_id` (PK, string)
- `plot_key` (string) — the column that was validated
- `rule` (string) — `watertight | ring-validity | floor-stacking | nesting | column-overlap | adjoining-boundary | vertical-datum | airspace-accounted`
- `status` (string) — `pass | flag | info`
- `detail` (text)
- `discrepancy_id` (FK -> discrepancies, nullable) — set when a `flag` spawned a review item
- `run_at` (timestamp)

### easements (registered rights that permit volume overlap)
- `easement_id` (PK, string) — e.g. `EAS-DEL-2004-2291`
- `burdened_ulpin` (FK -> parcels) — the volume that carries the encumbrance
- `benefiting_ulpin` (FK -> parcels, nullable) — e.g. the utility corridor volume
- `kind` (string) — `utility | access | support | view-cone | other`
- `instrument_ref` (string), `registered_at` (date)

The topology validator allows two volumes in one column to intersect **only** where an
`easements` row covers the intersection.

## Indexing & Geo considerations
- Index `ulpin`, `plot_key` and `tileset_id` for fast lookups; `(plot_key, z_max DESC)` serves the column endpoint.
- Store volumes in PostGIS 3D types (`POLYHEDRALSURFACE` / `TIN`, or `geometry(PolyhedralSurfaceZ)`) with a 3D GiST index (`&&&`) for volumetric intersection and containment queries.
- Enforce at the database level: `z_min < z_max`; the ULPIN check letter (`CHECK` calling an allocation-service function or a trigger); no unexplained intersections within one `plot_key`.
- Use spatial indexes on centroid or geometry references if the backend supports spatial queries.
- Keep geometry blobs out of the main API responses (frontend uses `geometry_ref` / tilesets).