# DATABASE_SCHEMA.md

Suggested minimal database schema for the API backing the 3D cadastral dashboard.
This is intentionally small — the frontend never touches raw pipeline data, it reads API objects.

## Tables / Collections

### parcels
- `ulpin` (PK, string)
- `parent_ulpin` (string, nullable)
- `locator_code` (string) — one of [A, U, S, P, T, R]
- `level` (integer)
- `owner_id` (string)
- `rights` (json/array)
- `restrictions` (json/array)
- `geometry_ref` (string)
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

## Indexing & Geo considerations
- Index `ulpin` and `tileset_id` for fast lookups.
- Use spatial indexes on centroid or geometry references if the backend supports spatial queries.
- Keep geometry blobs out of the main API responses (frontend uses `geometry_ref` / tilesets).