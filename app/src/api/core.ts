/**
 * Framework-free API core. One function per endpoint in documents/API_ROUTES.md.
 * Used by the in-browser mock client (src/api/client.ts) so mock responses match
 * the documented contract a real backend will serve.
 */

import { buildingUnits, columnOf, health as healthMeta, parcels } from '../data/mockDb.js'
import { parseUlpin } from '../lib/ulpin.js'
import { validateTopology } from './topology.js'
import type {
  BuildingUnits,
  Health,
  Parcel,
  ParcelColumn,
  ParcelSummary,
  TilesetMeta,
  TopologyReport,
  UlpinInfo,
} from '../types.js'

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

type Raw = (typeof parcels)[number]

const summary = (p: Raw): ParcelSummary => ({
  ulpin: p.ulpin,
  display_name: p.display_name,
  tileset_id: p.tileset_id,
  centroid: p.centroid,
  locator_code: p.locator_code,
  owner_name: p.owner.name,
  stratum: p.stratum,
})

const toParcel = (p: Raw): Parcel => ({
  ulpin: p.ulpin,
  parent_ulpin: p.parent_ulpin,
  locator_code: p.locator_code,
  level: p.level,
  owner: p.owner,
  rights: p.rights,
  restrictions: p.restrictions,
  geometry_ref: p.geometry_ref,
  stratum: p.stratum,
  vertical_extent: p.vertical_extent,
  building_id: p.building?.building_id ?? null,
  display_name: p.display_name,
  centroid: p.centroid,
  tileset_id: p.tileset_id,
})

export function getHealth(): Health {
  return { status: 'ok', version: healthMeta.version, time: new Date().toISOString() }
}

export function searchParcels(query: string): ParcelSummary[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  return parcels
    .filter(
      (p) =>
        p.ulpin.toLowerCase().includes(q) ||
        p.display_name.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q) ||
        p.owner.name.toLowerCase().includes(q),
    )
    .map(summary)
}

/** full catalogue for the browse view (not part of the documented contract) */
export const listParcels = (): ParcelSummary[] => parcels.map(summary)

export function getParcel(ulpin: string): Parcel {
  const found = parcels.find((p) => p.ulpin === ulpin)
  if (!found) throw new ApiError(404, `Parcel ${ulpin} not found`)
  return toParcel(found)
}

export function getParcelColumn(ulpin: string): ParcelColumn {
  const col = columnOf(ulpin)
  if (!col) throw new ApiError(404, `Parcel ${ulpin} not found`)
  return {
    root_ulpin: col.root.ulpin,
    volumes: col.volumes.map((p) => ({
      ulpin: p.ulpin,
      display_name: p.display_name,
      stratum: p.stratum,
      vertical_extent: p.vertical_extent,
      owner_name: p.owner.name,
      rights: p.rights,
    })),
  }
}

export function getBuildingUnits(buildingId: string): BuildingUnits {
  const units = buildingUnits[buildingId]
  if (!units) throw new ApiError(404, `Building ${buildingId} has no units`)
  return { building_id: buildingId, units }
}

export function getTileset(tilesetId: string, apiBase: string): TilesetMeta {
  return {
    tileset_id: tilesetId,
    status: 'ready',
    tileset_root_url: `${apiBase}/tiles/${tilesetId}/tileset.json`,
  }
}

export function getTopology(ulpin: string): TopologyReport {
  const report = validateTopology(ulpin)
  if (!report) throw new ApiError(404, `Parcel ${ulpin} not found`)
  return report
}

export function getUlpinInfo(value: string): UlpinInfo {
  const p = parseUlpin(value)
  const registered = parcels.some((x) => x.ulpin === value)
  return p ? { value, valid: true, ...p, registered } : { value, valid: false, registered }
}
