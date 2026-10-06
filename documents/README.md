# GeoStrata — documents

GeoStrata is a **3D ULPIN generation and vertical property-mapping system**: it gives every
volume of land — surface parcels, apartments, basements, utility corridors, transport corridors
and air-rights — a unique, standard identity, and lets people see and govern ownership in three
dimensions.

## Read in this order

| Document | What it answers |
|---|---|
| [`PRD.md`](PRD.md) | **What we are building and why** — problem, goals, scope, status. Start here. |
| [`ULPIN_SPEC.md`](ULPIN_SPEC.md) | The 3D ULPIN standard: format, strata, vertical extent, check letter, invariants. |
| [`FEATURES.md`](FEATURES.md) | Feature list, marked implemented (✅) vs. specified (🔲). |
| [`ROADMAP.md`](ROADMAP.md) | Phases from prototype to production. |
| [`USER_FLOW.md`](USER_FLOW.md) | Search, inspect, vertical column, x-ray, issuance flows. |
| [`API_ROUTES.md`](API_ROUTES.md) | API contract (viewer endpoints + review, issuance and topology). |
| [`DATABASE_SCHEMA.md`](DATABASE_SCHEMA.md) | Volumetric parcel schema, review, records, topology, easements. |
| [`UI_PAGES.md`](UI_PAGES.md) | Pages and components. |
| [`WIREFRAMES.md`](WIREFRAMES.md) | Layout notes, incl. the vertical column strip. |
| [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) | Tokens, volume colour coding, accessibility. |

## Code
The frontend prototype lives in [`../app`](../app) — see its README for how to run it.

## Source of truth
`PRD.md` and `ULPIN_SPEC.md` define the product. If code and documents disagree, fix the
document or the code in the same change — the API and schema documents are contracts.
