# FEATURES.md

Feature list for the 3D ULPIN / vertical property-mapping system. **✅ = in the prototype,
🔲 = specified, not built.**

## A. Identity & data model
- ✅ Volumetric parcel model: `stratum` + `vertical_extent` on every parcel.
- ✅ Standard 3D ULPIN generator, parser and check-letter validator (`ULPIN_SPEC.md`).
- ✅ Vertical column: all volumes over/under a plot, each with its own owner and rights.
- ✅ Volume types: surface parcel, multi-storey apartments (floor/unit), basement, subsurface
  utility corridor, transport corridor (metro tunnel + viaduct, flyovers, roads), air-rights.
- 🔲 Split / merge with ULPIN supersession; versioned records.

## B. Data ingestion (pipeline stage 1)
- ✅ Walkthrough of the six sources — drone imagery, LiDAR / point cloud, GIS parcel layers,
  floor plans, GNSS/CORS control, DEM/DSM — registered to one CRS and vertical datum, with a
  residual budget.
- 🔲 Real ingestion services and format validators (LAS, GeoTIFF, GeoPackage, RINEX).

## C. AI / ML (advisory only; pipeline stage 2)
- ✅ **Automated building extraction** — proposed footprints with confidence + reason string.
- ✅ **Floor segmentation** — per-floor slab detection with confidence.
- ✅ **Vertical parcel delineation** — proposed basement, utility-corridor and airspace strata.
- ✅ **Intelligent topology validation** — see D.
- 🔲 Real models; confidence calibration; active-learning feedback from reviewer decisions.

## D. Deterministic geometry & topology (stages 3–4)
- ✅ Deterministic reconstruction into closed floor solids with reproducible digests.
- ✅ **Real topology validator** (in-browser API layer + inspector panel): column overlap, nesting, plan double-claims, cross-plot overlap, vertical-extent validity, airspace gaps — on box geometry.
- ✅ Topology validation panel (pipeline walkthrough, scripted): watertightness, ring validity, floor stacking, nesting,
  cross-owner volume overlap, boundary double-claims, vertical-datum consistency, airspace
  accounting. Flags clear only when the linked review item is resolved.
- ✅ Discrepancy review: ownership-conflict vs legal-restriction (easement) classification;
  decisions `approved | corrected | rejected | escalated`.
- 🔲 Live review-queue API and persistence.

## E. Issuance (stage 5)
- ✅ Issuance mints a 3D ULPIN for the parcel, each floor, and the basement / easement volumes.
- ✅ Interactive viewer for the issued record (click parcel or floor plate).
- 🔲 Sealed, versioned `parcel_records`.

## F. Viewer & dashboard
- ✅ 3D city: buildings as glass massing with floor plates; roads + flyovers; metro in
  tunnel / cutting / viaduct.
- ✅ Buried and floating volumes rendered at their true vertical extent.
- ✅ **Subsurface x-ray** toggle (auto-on when a buried volume is selected).
- ✅ Search by 3D ULPIN, address or owner; advanced browse with locator filter.
- ✅ Click-to-inspect: stratum, vertical extent, vertical column, ownership, rights &
  restrictions, ULPIN anatomy, flats & floors.
- ✅ Floor / range filter; isolate a flat in 3D (read-only — the register is not edited from the viewer).
- ✅ Deep links (`?ulpin=`, `?floors=`), PDF report, open-in-2D-map.
- 🔲 CSV export.
- ✅ Health / status page.
- 🔲 CesiumJS / 3D Tiles viewer swap; layer controls for real overlays.

## G. Nice-to-have
- 🔲 Volumetric queries ("what lies within 5 m of this excavation?", "who owns airspace above
  X?").
- 🔲 2D map synchronised with 3D viewer.
- 🔲 Role-based UI (reviewer / officer / planner / public read-only).
- 🔲 Utility-network topology (connectivity, flow direction) on top of corridor volumes.
