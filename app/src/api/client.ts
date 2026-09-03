/**
 * Mock API client. Every function matches an endpoint in
 * documents/API_ROUTES.md and returns the documented contract shape.
 *
 * To switch to a real backend: set VITE_API_BASE and replace the bodies
 * with `fetch(`${API_BASE}${path}`)` calls — no component code changes.
 */

import type {
  BuildingUnits,
  Health,
  Parcel,
  ParcelSummary,
  TilesetMeta,
} from '../types'
import { buildingUnits, health as healthMeta, parcels } from '../data/mockDb'

export const API_BASE = import.meta.env.VITE_API_BASE ?? '/api/v1'
export const USING_MOCK = !import.meta.env.VITE_API_BASE

/** simulate network latency so loading states are real */
function delay<T>(value: T, ms = 220): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms))
}

class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

function toParcel(p: (typeof parcels)[number]): Parcel {
  return {
    ulpin: p.ulpin,
    parent_ulpin: p.parent_ulpin,
    locator_code: p.locator_code,
    level: p.level,
    owner: p.owner,
    rights: p.rights,
    restrictions: p.restrictions,
    geometry_ref: p.geometry_ref,
    building_id: p.building?.building_id ?? null,
    display_name: p.display_name,
    centroid: p.centroid,
    tileset_id: p.tileset_id,
  }
}

/** GET /api/v1/health */
export async function getHealth(): Promise<Health> {
  return delay(
    {
      status: 'ok',
      version: healthMeta.version,
      time: new Date().toISOString(),
    },
    140,
  )
}

/** GET /api/v1/parcels/search?query= */
export async function searchParcels(query: string): Promise<ParcelSummary[]> {
  const q = query.trim().toLowerCase()
  if (!q) return delay([], 120)
  const results = parcels
    .filter(
      (p) =>
        p.ulpin.toLowerCase().includes(q) ||
        p.display_name.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q) ||
        p.owner.name.toLowerCase().includes(q),
    )
    .map<ParcelSummary>((p) => ({
      ulpin: p.ulpin,
      display_name: p.display_name,
      tileset_id: p.tileset_id,
      centroid: p.centroid,
      locator_code: p.locator_code,
      owner_name: p.owner.name,
    }))
  return delay(results, 260)
}

/** Convenience: full catalogue for the browse view (not in the documented contract). */
export async function listParcels(): Promise<ParcelSummary[]> {
  return delay(
    parcels.map<ParcelSummary>((p) => ({
      ulpin: p.ulpin,
      display_name: p.display_name,
      tileset_id: p.tileset_id,
      centroid: p.centroid,
      locator_code: p.locator_code,
      owner_name: p.owner.name,
    })),
    200,
  )
}

/** GET /api/v1/parcels/{ulpin} */
export async function getParcel(ulpin: string): Promise<Parcel> {
  const found = parcels.find((p) => p.ulpin === ulpin)
  if (!found) throw new ApiError(404, `Parcel ${ulpin} not found`)
  return delay(toParcel(found), 180)
}

/** GET /api/v1/buildings/{building_id}/units */
export async function getBuildingUnits(buildingId: string): Promise<BuildingUnits> {
  const units = buildingUnits[buildingId]
  if (!units) throw new ApiError(404, `Building ${buildingId} has no units`)
  return delay({ building_id: buildingId, units }, 300)
}

/** GET /api/v1/tiles/{tileset_id}/tileset.json — shape only for the mock */
export async function getTileset(tilesetId: string): Promise<TilesetMeta> {
  return delay(
    {
      tileset_id: tilesetId,
      status: 'ready',
      tileset_root_url: `${API_BASE}/tiles/${tilesetId}/tileset.json`,
    },
    200,
  )
}

export { ApiError }
