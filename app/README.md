# GeoStrata — 3D ULPIN & Vertical Property Mapping (Prototype)

Frontend-only prototype of a 3D ULPIN generation and vertical property-mapping system. All data
is hardcoded in `src/data/mockDb.ts`; the mock API layer in `src/api/client.ts` returns the exact
shapes from `../documents/API_ROUTES.md`, so a real backend drops in by setting `VITE_API_BASE`
— no component changes. What the product is: `../documents/PRD.md`.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production build
```

## Stack

React + TypeScript + Vite · Tailwind CSS · react-router-dom ·
Three.js via @react-three/fiber + @react-three/drei · GSAP · motion · lucide-react

`@/*` is aliased to `src/*` (see `vite.config.ts` + `tsconfig.app.json`).

## Data layer

Frontend only — the backend is built separately. Components never touch the mock data directly;
they call `src/api/client.ts`, which has two modes:

| File | Role |
|---|---|
| `src/api/client.ts` | **mock mode** (default: in-process, simulated latency) or **live mode** (`fetch`) |
| `src/api/core.ts` | in-browser implementation of each endpoint in `documents/API_ROUTES.md`, used by mock mode |
| `src/api/topology.ts` | topology validator over volumes (box geometry), used by mock mode |

To point the app at a real backend, set `VITE_API_BASE` (e.g. `https://…/api/v1`) and rebuild;
responses must match the shapes in `documents/API_ROUTES.md` / `src/types.ts`.

## Structure

| Path | Purpose |
|---|---|
| `src/lib/ulpin.ts` | 3D ULPIN standard — `mintUlpin`, `parseUlpin`, strata metadata (spec: `../documents/ULPIN_SPEC.md`) |
| `src/data/mockDb.ts` | Mock world: parcels as volumes (`stratum`, `vertical_extent`), owners, units, `columnOf()` |
| `src/pages/Landing.tsx` | Full-screen landing — rotating 3D Earth, wordmark, warp transition into the dashboard |
| `src/components/landing/Earth.tsx` | Earth shader (NASA Blue Marble textures in `public/textures/`), still starfield, warp animation |
| `src/pages/Dashboard.tsx` | Viewer + filter sidebar + inspector drawer |
| `src/components/VerticalColumn.tsx` | Elevation strip of every volume over/under a plot |
| `src/components/UlpinAnatomy.tsx` | Decodes a 3D ULPIN, shows check-letter validity |
| `src/components/viewer/` | React-Three-Fiber scene — buildings, buried / floating volumes, metro, roads |
| `src/pipeline/PipelinePage.tsx` | `/pipeline` — 5-stage guided walkthrough (SCENE 4 demo) |
| `src/pipeline/pipelineData.ts` | Narrative mock world for the walkthrough — sources, AI proposals, strata, topology checks, discrepancies, issued ULPINs (separate from the API mock) |
| `src/pages/SearchResults.tsx` | Advanced search / browse grid |
| `src/pages/Settings.tsx` | Service status, dataset, API contract |
| `src/lib/dashboardStore.tsx` | Selection + filter state, deep-linked to the URL (`?ulpin=`, `?floors=`) |
| `src/api/client.ts` | Mock API — one function per documented endpoint |

## Volumetric model

Every parcel is a **volume**: it has a `stratum` (G ground · F floor/unit · B basement ·
U utility corridor · T transport corridor · A air-rights) and a `vertical_extent`
(`z_min`/`z_max`, metres vs. local ground). Sample city:

- 3×3 block grid of ground parcels with multi-storey buildings and per-floor flats;
- **Basement parking (B01)** under Meridian Tower 1 — `−7 → 0 m`;
- **Utility corridor (U01)** — water main + power duct under the E–W avenue, `−3.4 → −1.2 m`;
- **Air-rights (A01)** `+12 → +36 m` above the heritage house, owned by a different party;
- **Metro** — one transport-corridor parcel, `−8 → +10 m`, tunnel + cutting + viaduct;
- Street network + flyovers as a transport parcel.

## Prototype notes

- Light theme only.
- Buildings render as **glass massing** — translucent volumes with an emissive plate at every floor.
- Buried and floating volumes render as translucent boxes at their true vertical extent
  (`ParcelObject.tsx`). **Subsurface x-ray** (viewer button, auto-on for buried selections) makes
  the ground see-through and the street layer click-inert so they can be picked.
- The inspector shows stratum, vertical extent, the **vertical column**, and the 3D ULPIN anatomy.
- Deep links: search for `UL3D-DEL-000-001-B01-T`, or
  `/dashboard?ulpin=UL3D-DEL-000-001-G00-N&floors=3-3`.
- "Report" downloads a real PDF (includes stratum and extent); "Open in 2D map" opens OpenStreetMap.
- 3D volumes are generated boxes, not real 3D Tiles — the viewer component keeps a small public
  surface so a CesiumJS/3D-Tiles swap is isolated.

## Pipeline walkthrough (`/pipeline`)

A screen-recordable demo of the full pipeline, one stage at a time, with the scene-script
voiceover shown alongside each stage and a *live / concept* tag:

1. **Ingestion** — six spatial sources (LiDAR, drone ortho, GIS, floor plans, GNSS/CORS, DEM)
   register to one CRS on an animated canvas; a fusion readout reports datum + residual budget.
2. **AI Extraction & Vertical Delineation** — two views, both *advisory only*:
   *Building extraction* (AI-proposed footprints with confidence + reason) and
   *Floors & vertical strata* (floor segmentation plus proposed basement, utility-corridor and
   airspace volumes, each with confidence and reason).
3. **Deterministic Geometry Engine** — the accepted footprint is reconstructed floor-by-floor
   into watertight solids with per-floor digests; *Re-run engine* re-derives identical digests
   (`reconstructFocus()` is pure).
4. **Topology Validation & Human Review** — a validation panel (watertight, ring validity, floor
   stacking, nesting, cross-owner overlap, boundary double-claims, datum, airspace) whose flags
   link to the review queue; reconstructed vs. recorded boundary with the measured delta; a
   genuine **ownership conflict** is separated from a **legal restriction** (registered
   easement). Both must be resolved to advance.
5. **3D ULPIN Issuance & Viewer** — mint animation → permanent 3D ULPIN card with anatomy →
   the other volumes in the column (basement, easement corridor) → a mini viewer where the
   parcel and each floor plate are clickable, with a floor ULPIN per floor.

State lives in `src/pipeline/pipelineStore.tsx`; nothing here touches `src/api/client.ts` or
`mockDb.ts`.
