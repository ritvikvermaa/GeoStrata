# ROADMAP.md

## Phase 0 — Frontend prototype ✅
- React + TypeScript + Vite + Tailwind scaffold; react-three-fiber viewer.
- Mock API mirroring the documented contract.
- Search, inspector, floor filter, deep links, reports.

## Phase 1 — Volumetric model & 3D ULPIN ✅
- `stratum` + `vertical_extent` on every parcel.
- 3D ULPIN standard, generator and validator (`ULPIN_SPEC.md`).
- Basement, utility corridor and air-rights volumes; vertical column view; subsurface x-ray.
- Pipeline walkthrough extended with floor segmentation, vertical delineation and topology
  validation.

## Phase 1.5 — Lightweight API ✅
- Serverless TypeScript API (`app/api/`) serving the documented read endpoints, plus **topology
  validation** (box geometry) and **3D ULPIN lookup**. Stateless, reads the mock world.
- Client has mock and live modes (`VITE_API_BASE`).

## Phase 2 — Backend foundation (persistence)
- Implement the review-queue and record API (`API_ROUTES.md`) against a real database
  (`DATABASE_SCHEMA.md`); PostGIS for volumetric storage and queries.
- ULPIN allocation service (serial issuance, check letter, supersession).
- Swap the mock client for live `fetch` via `VITE_API_BASE` — no component changes.

## Phase 3 — Ingestion & reconstruction
- Ingestion services for LiDAR (LAS/LAZ), orthomosaic (GeoTIFF), GIS (GeoPackage), floor plans
  (georeferenced PDF), GNSS/CORS (RINEX), DEM/DSM.
- Registration to one CRS and vertical datum with residual reporting.
- Deterministic geometry engine → closed solids per stratum; content-addressed digests.
- Real topology validator (watertightness, containment, overlap-with-right, adjacency).

## Phase 4 — AI/ML
- Building extraction, floor segmentation, vertical parcel delineation models.
- Calibrated confidence + reason generation; reviewer decisions fed back as training data.

## Phase 5 — Production viewer & governance
- CesiumJS / 3D Tiles viewer; tile generation from sealed geometry.
- Role-based access; audit log; adjudication hand-off for `escalated` cases.
- Volumetric spatial queries; utility-network topology.
- Accessibility pass, automated tests (unit + E2E for the core flows), performance tuning.

## Ongoing
- Monitor tileset performance and memory.
- Keep `API_ROUTES.md`, `DATABASE_SCHEMA.md` and `ULPIN_SPEC.md` in lock-step with the code.
