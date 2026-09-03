# GeoStrata — 3D Cadastral Dashboard (Prototype)

Frontend-only prototype. All data is hardcoded in `src/data/mockDb.ts`; the
mock API layer in `src/api/client.ts` returns the exact shapes from
`../documents/API_ROUTES.md`, so a real backend drops in by setting
`VITE_API_BASE` — no component changes.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production build
```

## Stack

React + TypeScript + Vite · Tailwind CSS · react-router-dom ·
Three.js via @react-three/fiber + @react-three/drei · lucide-react

`@/*` is aliased to `src/*` (see `vite.config.ts` + `tsconfig.app.json`).

## Structure

| Path | Purpose |
|---|---|
| `src/pages/Landing.tsx` | Short intro page + "Start with the experience" + features section |
| `src/components/ui/` | Drop-in presentational blocks (e.g. `features-section.tsx`) |
| `src/pages/Dashboard.tsx` | Viewer + filter sidebar + inspector drawer |
| `src/pages/SearchResults.tsx` | Advanced search / browse grid |
| `src/pages/Settings.tsx` | Service status, dataset + API contract, theme |
| `src/components/viewer/` | React-Three-Fiber scene (parcels extruded from mock footprints) |
| `src/lib/dashboardStore.tsx` | Selection + filter state, deep-linked to the URL (`?ulpin=`, `?floors=`) |
| `src/api/client.ts` | Mock API — one function per documented endpoint |

## Prototype notes

- Light theme only (no dark mode / theme toggle).
- Buildings render as **glass massing** — translucent volumes with an emissive
  plate at every floor (`ParcelObject.tsx`).
- Deep links: `/dashboard?ulpin=ULP-DEL-000-001&floors=3-3`.
- "Report (CSV)" downloads a real file; "Open in 2D map" opens OpenStreetMap.
- 3D volumes are generated boxes, not real 3D Tiles — the viewer component
  keeps a small public surface so a CesiumJS/3D-Tiles swap is isolated.
