/**
 * API client. Every function matches an endpoint in documents/API_ROUTES.md.
 *
 * - No `VITE_API_BASE` → mock mode: calls the shared core in-process (with simulated latency).
 * - `VITE_API_BASE` set → live mode: `fetch` against the backend at that base URL.
 *   Components are identical in both modes.
 */

import type {
  BuildingUnits,
  Health,
  Parcel,
  ParcelColumn,
  ParcelSummary,
  TilesetMeta,
  TopologyReport,
  UlpinInfo,
} from '../types'
import * as core from './core.js'

export const API_BASE: string = import.meta.env.VITE_API_BASE ?? '/api/v1'
export const USING_MOCK = !import.meta.env.VITE_API_BASE
export const ApiError = core.ApiError

/** simulate network latency so loading states are real (mock mode only) */
function mock<T>(fn: () => T, ms: number): Promise<T> {
  return new Promise((resolve, reject) =>
    setTimeout(() => {
      try {
        resolve(fn())
      } catch (e) {
        reject(e)
      }
    }, ms),
  )
}

async function live<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`)
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new core.ApiError(res.status, body?.error ?? `Request failed (${res.status})`)
  return body as T
}

const q = encodeURIComponent

/** GET /api/v1/health */
export const getHealth = (): Promise<Health> =>
  USING_MOCK ? mock(core.getHealth, 140) : live('/health')

/** GET /api/v1/parcels/search?query= */
export const searchParcels = (query: string): Promise<ParcelSummary[]> =>
  USING_MOCK
    ? mock(() => core.searchParcels(query), query.trim() ? 260 : 120)
    : query.trim()
      ? live(`/parcels/search?query=${q(query)}`)
      : Promise.resolve([])

/** Convenience: full catalogue for the browse view (not in the documented contract). */
export const listParcels = (): Promise<ParcelSummary[]> =>
  USING_MOCK ? mock(core.listParcels, 200) : live('/parcels')

/** GET /api/v1/parcels/{ulpin} */
export const getParcel = (ulpin: string): Promise<Parcel> =>
  USING_MOCK ? mock(() => core.getParcel(ulpin), 180) : live(`/parcels/${q(ulpin)}`)

/** GET /api/v1/parcels/{ulpin}/column — every volume stacked over / under one plot */
export const getParcelColumn = (ulpin: string): Promise<ParcelColumn> =>
  USING_MOCK
    ? mock(() => core.getParcelColumn(ulpin), 200)
    : live(`/parcels/${q(ulpin)}/column`)

/** GET /api/v1/parcels/{ulpin}/topology — validate the plot's column */
export const getTopology = (ulpin: string): Promise<TopologyReport> =>
  USING_MOCK
    ? mock(() => core.getTopology(ulpin), 220)
    : live(`/parcels/${q(ulpin)}/topology`)

/** GET /api/v1/ulpin/{value} — parse + validate a 3D ULPIN */
export const getUlpinInfo = (value: string): Promise<UlpinInfo> =>
  USING_MOCK ? mock(() => core.getUlpinInfo(value), 120) : live(`/ulpin/${q(value)}`)

/** GET /api/v1/buildings/{building_id}/units */
export const getBuildingUnits = (buildingId: string): Promise<BuildingUnits> =>
  USING_MOCK
    ? mock(() => core.getBuildingUnits(buildingId), 300)
    : live(`/buildings/${q(buildingId)}/units`)

/** GET /api/v1/tiles/{tileset_id}/tileset.json — shape only for the mock */
export const getTileset = (tilesetId: string): Promise<TilesetMeta> =>
  USING_MOCK
    ? mock(() => core.getTileset(tilesetId, API_BASE), 200)
    : live(`/tiles/${q(tilesetId)}/tileset.json`)
