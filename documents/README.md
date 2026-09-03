# README.md

## 3D Cadastral Dashboard — Frontend

This repository contains the React + TypeScript frontend for the 3D cadastral dashboard and a mock API for Day 1 development.

### Tech stack
- React + TypeScript
- CesiumJS or Three.js (viewer)
- Tailwind CSS
- Mock API: `json-server` or `FastAPI` stub

### Quick start (using `json-server` for the mock)
1. Clone repo
2. `npm install`
3. Start mock API:
   - Option A: `json-server --watch mock/db.json --routes mock/routes.json --port 4000`
   - Option B: `uvicorn mock.fastapi:app --reload --port 4000`
4. Start frontend:
   - `npm run dev` (Vite) or `npm start` (Create React App)
5. Open `http://localhost:5173` (or the dev port) — the viewer will point at the mock API by default.

### Using a sample tileset
- Put `tileset.json` and `.b3dm` files under `mock/tiles/<tileset_id>/tileset.json`.
- Ensure the mock `tileset.json` `content.uri` paths match the mock server route for static files.

### Swapping to the real API
- The frontend reads API base URL from `REACT_APP_API_BASE` (or `VITE_API_BASE`). Change that env var at deployment time — no code changes required if the API contract is honored.

### Developer notes
- Keep the viewer as a separate component with a small public API: `tilesetRootUrl`, `onFeatureClick`, `highlightFeature`.
- Persist search/filter state to the URL (query string) for shareability.