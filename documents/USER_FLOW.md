# USER_FLOW.md

Primary user flows.

## Flow A — Search + inspect a volume
1. User types a 3D ULPIN, address or owner into the search bar.
2. Frontend calls `GET /api/v1/parcels/search?query=...`.
3. User selects a result → the URL updates (`?ulpin=`) and the frontend calls
   `GET /api/v1/parcels/{ulpin}`.
4. The camera flies to frame the volume's whole vertical envelope (a basement is framed
   below ground, air-rights above the roofline).
5. The inspector opens: stratum, vertical extent, **vertical column**, ownership, rights &
   restrictions, 3D ULPIN anatomy, and floors & flats if it is a building.

## Flow B — Click-to-inspect
1. User clicks a rendered volume (building, basement, corridor, air-rights box, metro, roads).
2. Viewer reports the selected ULPIN; frontend loads the parcel as in Flow A.

## Flow C — Explore the vertical column
1. With any volume selected, the inspector's **Vertical column** section calls
   `GET /api/v1/parcels/{ulpin}/column`.
2. It shows an elevation strip of every volume stacked over/under the plot — air-rights, building,
   ground line, basement — with owner and extent for each.
3. Clicking a volume selects it; the camera and inspector follow.

## Flow D — See underground
1. User presses **Subsurface x-ray**; the ground and street layer go translucent (and inert to
   clicks) so buried volumes — basements, utility corridors, tunnels — can be seen and picked.
2. Selecting a buried volume from the column or search switches x-ray on automatically.

## Flow E — Floor / unit filter
1. With a building selected, frontend calls `GET /api/v1/buildings/{building_id}/units`.
2. Floor buttons isolate a floor or a range; a single flat can be isolated in 3D. The view is read-only.

## Flow F — Issue a 3D ULPIN (pipeline walkthrough, `/pipeline`)
1. **Ingest** the six data sources into one CRS + datum.
2. **AI extraction & vertical delineation** — review proposed footprints, then floors and vertical
   strata (each with confidence and reason). Advisory only.
3. **Deterministic geometry** — reconstruct closed solids per floor; re-run for identical digests.
4. **Topology validation & human review** — flagged checks link to review items. Resolve an
   *ownership conflict* (escalate to a Survey & Settlement officer) and a *legal restriction*
   (record the easement). Issuance is blocked until every flag clears.
5. **Issue** — 3D ULPINs are minted for the parcel, its floors and the other volumes in the
   column; inspect the record in the 3D viewer.
