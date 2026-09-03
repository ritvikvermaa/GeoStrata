/**
 * API contract types — mirror documents/API_ROUTES.md exactly.
 * The mock client in src/api/client.ts returns these shapes so a real
 * backend can be dropped in by only changing VITE_API_BASE.
 */

export type LocatorCode = 'A' | 'U' | 'S' | 'P' | 'T' | 'R'

export interface Centroid {
  lat: number
  lon: number
}

export interface OwnerContact {
  email?: string
  phone?: string
  address?: string
}

export interface Owner {
  name: string
  id: string
  type?: 'person' | 'organization'
  contact?: OwnerContact
}

/** GET /api/v1/parcels/{ulpin} */
export interface Parcel {
  ulpin: string
  parent_ulpin: string | null
  locator_code: LocatorCode
  level: number
  owner: Owner
  rights: string[]
  restrictions: string[]
  geometry_ref: string
  /** present when this parcel is a building with vertical units */
  building_id?: string | null
  display_name: string
  centroid: Centroid
  tileset_id: string
}

/** GET /api/v1/parcels/search?query= */
export interface ParcelSummary {
  ulpin: string
  display_name: string
  tileset_id: string
  centroid: Centroid
  locator_code: LocatorCode
  owner_name: string
}

/** GET /api/v1/buildings/{building_id}/units */
export interface Unit {
  unit_id: string
  floor: number
  label: string
  type: 'residential' | 'commercial' | 'office' | 'amenity' | 'parking'
  owner_name?: string
  area_sqm?: number
  status?: 'occupied' | 'vacant'
}

export interface BuildingUnits {
  building_id: string
  units: Unit[]
}

/** GET /api/v1/health */
export interface Health {
  status: 'ok' | 'degraded' | 'down'
  version: string
  time: string
}

/** GET /api/v1/tiles/{tileset_id}/tileset.json (shape only — viewer uses mock geometry) */
export interface TilesetMeta {
  tileset_id: string
  status: 'ready' | 'processing' | 'missing'
  tileset_root_url: string
}
