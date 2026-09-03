# PRD.md — Product Requirements Document

## Project Title
3D Cadastral Dashboard — Interactive parcel inspection and vertical unit exploration.

## Summary
A web-based React + TypeScript dashboard with a CesiumJS (or Three.js) viewer to render 3D cadastral tiles. Users can search parcels by ULPIN/address, click to inspect ownership and rights metadata, and filter vertical units by floor.

## Goals
- Enable quick parcel inspection in 3D.
- Provide accurate owner/rights metadata on click.
- Support building-level vertical unit exploration.

## Success metrics
- MVP: Successful load and render of provided tileset on modern browsers.
- Search latency < 300ms (mocked perf target).
- Click-to-inspect displays metadata within 200ms of selection.
- Integration lead can swap mock API to real API with zero frontend code changes.

## Users & Personas
- Integration Lead — provides tilesets and API contracts.
- Surveyor / Land Officer — uses UI to inspect property metadata.
- Urban Planner — explores building units and restrictions.

## Non-goals
- Backend pipeline processing (this project reads only from an API).
- Authoritative editing of cadastral records (no write-back in MVP).

## Constraints & Assumptions
- Tileset files will be hosted by the tile service and available via the `/tiles/{tileset_id}/tileset.json` path.
- The API contract defined in `API_ROUTES.md` will be followed.

## Deliverables
- Working React + TypeScript frontend that runs against the mock server.
- Sample tileset (.b3dm + tileset.json) included in the mock server path.
- Documentation and deployment notes.

## Timeline (high-level)
- Day 0: Setup repo scaffold (React + TypeScript + Tailwind).
- Day 1: Implement viewer, mock API, basic search, and inspector.
- Day 2–3: Filters, floor list, deep-linking, polish.
- Day 4: Integration testing with real API (Phase 3).