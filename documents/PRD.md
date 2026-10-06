# PRD.md — Product Requirements Document

## Project title
**GeoStrata — 3D ULPIN Generation & Vertical Property Mapping**

## Problem
Cities are growing upward and downward, but land records are still 2D. A conventional
cadastre identifies a *surface parcel*; it cannot uniquely identify the rights attached to:

- a single apartment in a multi-storey building,
- basements, parking levels and other underground structures,
- elevated corridors (metro viaducts, flyovers, skywalks),
- air-rights (airspace above a parcel that is sold or transferred separately),
- subsurface utility networks (water, sewer, power, gas, telecom).

The result is ambiguous ownership, unresolved boundary conflicts, and poorly coordinated
infrastructure and utility planning.

## Product summary
A scalable, interoperable **3D cadastral framework** that:

1. **Ingests** drone imagery, LiDAR / 3D point clouds, GIS parcel layers, building floor
   plans, GNSS/CORS coordinates and DEM/DSM elevation models, registered into one CRS and
   one vertical datum.
2. Uses **AI/ML (advisory only)** for automated building extraction, floor segmentation,
   vertical parcel delineation and intelligent topology validation.
3. Reconstructs each volume with a **deterministic geometry engine** (reproducible, auditable —
   AI never decides a boundary).
4. Routes disagreements to a **human reviewer** and separates genuine ownership conflicts from
   legal restrictions such as easements.
5. Issues a standardised, checksummed **3D ULPIN** for every volume — see
   [`ULPIN_SPEC.md`](ULPIN_SPEC.md).
6. Serves the result through an API and a **3D web viewer** for property governance and
   infrastructure planning.

## Goals
- Generate standardised 3D ULPINs for surface parcels, multi-storey apartments and
  underground infrastructure.
- Map vertical and underground ownership rights; support a volumetric cadastre in which a
  parcel is a volume with a vertical extent, not a polygon.
- Reduce ownership conflicts and ambiguity by validating topology (no unexplained overlaps,
  no gaps, correct nesting) before anything is issued.
- Improve infrastructure planning and utility management by making buried and elevated assets
  first-class, queryable parcels.
- Stay interoperable: documented API contract, opaque geometry references, standard
  formats (LAS, GeoTIFF, GeoPackage, 3D Tiles).

## Users & personas
| Persona | Needs |
|---|---|
| Surveyor / Land Officer | Review flagged discrepancies, decide, issue ULPINs |
| Survey & Settlement Officer | Adjudicate ownership conflicts routed by the system |
| Urban Planner | Explore buildings, basements, airspace and height caps by column |
| Utility / Infrastructure Engineer | Locate and protect buried and elevated assets; see easements |
| Integration Lead | Provides tilesets and API contracts; swaps mock → real API |

## Scope
### In scope
- **Volumetric parcel model** — every parcel carries a `stratum` (G ground · F floor/unit ·
  B basement · U utility corridor · T transport corridor · A air-rights) and a
  `vertical_extent` (z_min, z_max vs. local ground).
- **3D ULPIN standard** — format, generator and check-letter validator.
- **Vertical column** — all volumes over/under one plot, ordered top → bottom, each with its
  own owner and rights.
- **Pipeline** — ingestion, AI extraction & vertical delineation, deterministic reconstruction,
  topology validation & human review, ULPIN issuance.
- **Viewer / dashboard** — 3D city with subsurface x-ray, inspector, floor filter, search,
  deep links, reports.
- **Review & issuance contract** — review queue, decision (`approved | corrected | rejected |
  escalated`), sealed parcel record.

### Out of scope (this phase)
- Production-scale ingestion compute (LiDAR/photogrammetry processing is illustrated, not run).
- Legal workflow beyond `escalated` (adjudication is another system's job).
- Payments, transfer of title, mutation of rights outside the review flow.

## Success metrics
- Every volume type in the problem statement (surface, apartment, basement, utility, elevated
  transport, air-rights) can be created, identified by a valid 3D ULPIN, and viewed.
- Topology validator blocks issuance while any overlap or boundary double-claim is unresolved.
- Deterministic reconstruction: re-running the engine yields identical digests.
- Search < 300 ms; click-to-inspect < 200 ms (mock targets).
- Swapping the mock API for the real API needs zero frontend code changes.

## Constraints & assumptions
- API contract in [`API_ROUTES.md`](API_ROUTES.md); schema in [`DATABASE_SCHEMA.md`](DATABASE_SCHEMA.md).
- All z-values are metres relative to the local ground surface, derived from the DEM; the
  vertical datum is EGM2008 (see ULPIN_SPEC).
- The prototype viewer draws generated boxes; the production viewer loads 3D Tiles. The viewer
  component keeps a small public surface so the swap is isolated.

## Status — what is real vs. illustrative
| Area | Status |
|---|---|
| Volumetric parcels, columns, 3D ULPIN generator/validator | Implemented (mock data) |
| Viewer incl. basement, utility corridor, air-rights, metro tunnel/viaduct, x-ray | Implemented |
| Pipeline walkthrough (5 stages) | Implemented on narrative data |
| Review-queue / record API | Specified, not wired to a live backend |
| Real ingestion, AI models, geometry engine, persistence | Not started |

## Deliverables
- Frontend prototype running on a mock API (this repository, `app/`).
- API contract, database schema and 3D ULPIN specification (`documents/`).
- Roadmap to a production backend.
