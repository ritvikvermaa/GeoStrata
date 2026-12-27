<div align="center">

<img src="app/public/favicon.svg" alt="GeoStrata logo" width="72" />

# GeoStrata

**3D ULPIN generation and vertical property mapping**

Give every volume of land its own identity: surface parcels, floors, basements, utility corridors, transport corridors and air-rights.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-r185-000000?logo=threedotjs&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)

</div>

---

## Overview

Cities grow up and down, but land records are still flat. A conventional cadastre, and India's ULPIN (Unique Land Parcel Identification Number), identifies a parcel on the surface. It cannot tell apart the flat on the third floor, the parking level below it, the water main crossing the plot, or the airspace above the roof, even when each has a different owner.

GeoStrata explores a **volumetric cadastre**, where a parcel is a volume with a vertical extent, and each volume has a structured, checksummed **3D ULPIN**.

This repository contains a browser-based prototype: an interactive map and 3D viewer built on real OpenStreetMap footprints, and a guided walkthrough of how a 3D parcel record would be produced.

## Features

- **2D map to 3D viewer.** Click a building on the map of a Vasant Kunj, New Delhi neighbourhood to open it in 3D. Both views use the same footprints.
- **Familiar camera controls.** Pan, tilt, rotate and zoom to the cursor by mouse, trackpad, touch or keyboard.
- **Building inspector.** See the 3D ULPIN, land class, height, footprint, built-up area and source OSM way, and isolate individual floors.
- **Land-class filters.** Administrative, utility, shared public space, private plot, transport and residential, applied to the map and the 3D scene.
- **Search and browse.** Find buildings by name, ULPIN, land class or use. Selections live in the URL, so views can be linked.
- **Issuance pipeline.** Five interactive stages, from data ingestion to a minted 3D ULPIN.

## The 3D ULPIN

```text
UL3D - DEL - 000 - 001 - B01 - T
 │      │     │     │     │    └─ check letter
 │      │     │     │     └────── stratum + two-digit level
 │      │     │     └──────────── plot serial
 │      │     └────────────────── zone
 │      └──────────────────────── city / jurisdiction
 └─────────────────────────────── scheme + version
```

| Code | Stratum | Identifies |
|:---:|---|---|
| `G` | Ground parcel | The surface parcel and the building standing on it |
| `F` | Floor / unit | One storey or apartment |
| `B` | Basement / subsurface | Basement, parking level or other structure below grade |
| `U` | Utility corridor | Water, sewer, power or gas network volume |
| `T` | Transport corridor | Metro tunnel, viaduct, flyover or street reserve |
| `A` | Air-rights volume | Separately ownable airspace above a parcel |

Volumes above and below the same plot share a `CITY-ZONE-PLOT` key and so form a **vertical column**. The check letter is a weighted mod-26 sum that helps catch typing errors. See [`ulpin.ts`](app/src/lib/ulpin.ts) for the generator and parser.

## How the pipeline works

```mermaid
flowchart LR
    A[Ingestion] --> B[AI extraction and<br/>vertical delineation]
    B --> C[Deterministic<br/>geometry engine]
    C --> D[Topology validation<br/>and human review]
    D --> E[3D ULPIN<br/>issuance]
```

1. **Ingestion:** LiDAR, drone imagery, GIS layers, floor plans, GNSS/CORS control and elevation models are registered to one coordinate system.
2. **AI extraction:** footprints, floors and vertical strata are proposed, each with a confidence score and a reason. Proposals are advisory only.
3. **Deterministic geometry:** the chosen footprint is rebuilt as closed floor solids. The same inputs always give the same digests.
4. **Validation and review:** disagreements with existing records go to a human reviewer, who separates ownership conflicts from legal restrictions such as easements.
5. **Issuance:** once every item is resolved, 3D ULPINs are minted and the record opens in a 3D viewer.

## Getting started

Requires [Node.js](https://nodejs.org/) 20.19+ or 22.12+.

```bash
git clone https://github.com/ritvikvermaa/GeoStrata.git
cd GeoStrata/app
npm install
npm run dev
```

Then open <http://localhost:5173>.

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and create a production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Lint with Oxlint |
| `node scripts/build-colony.mjs` | Regenerate the neighbourhood dataset from OpenStreetMap |

### Routes

| Path | Page |
|---|---|
| `/` | Animated landing page |
| `/dashboard` | 2D map and 3D viewer (`?b=<ULPIN>` opens a building) |
| `/pipeline` | Issuance pipeline walkthrough |
| `/search` | Browse and filter buildings (`?q=`, `?class=`) |

## Tech stack

| Area | Technology |
|---|---|
| Application | React 19, TypeScript, React Router |
| 3D | Three.js, React Three Fiber, drei |
| 2D map | Leaflet, React Leaflet |
| Styling and motion | Tailwind CSS, Motion, GSAP |
| Tooling | Vite, Oxlint |

## Project structure

```text
app/
├── public/              Static assets and Earth textures
├── scripts/             OpenStreetMap dataset builder
└── src/
    ├── api/             Typed API client, in-browser mock and topology validator
    ├── components/
    │   ├── colony3d/    3D neighbourhood viewer and camera controls
    │   ├── landing/     Earth and transition animations
    │   ├── map/         2D map
    │   └── ui/          Shared UI elements
    ├── data/            Neighbourhood dataset and mock cadastral records
    ├── lib/             ULPIN logic, land classes, state and hooks
    ├── pages/           Landing, dashboard and search
    └── pipeline/        Pipeline walkthrough
```

## Project status

GeoStrata is a frontend prototype. It has no backend, and its identifiers are not official land records.

| Area | Status |
|---|---|
| 3D ULPIN generator and validator | Implemented |
| 2D map, 3D viewer, search and filters | Implemented on OpenStreetMap data |
| Pipeline walkthrough | Interactive, using illustrative data; no real sensor processing or AI models run |
| API client and topology validator | Implemented against mock data; not yet connected to the UI |
| Backend, persistence, real ingestion and AI models | Planned |

The dataset covers 161 buildings. Footprints come from OpenStreetMap, but **floor counts are estimated wherever OSM does not record them**, and heights assume 3.2 m per floor.

The API client runs in the browser by default. Setting `VITE_API_BASE` at build time points it at an HTTP backend instead.

## Deployment

The app builds to static files. [`vercel.json`](app/vercel.json) includes the rewrite needed for client-side routing; on Vercel, set the project's root directory to `app`.

## Data attribution

Map data and tiles © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the Open Database License (ODbL).
