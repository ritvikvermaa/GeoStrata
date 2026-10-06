/**
 * API contract types — mirror documents/API_ROUTES.md exactly.
 * The mock client in src/api/client.ts returns these shapes so a real
 * backend can be dropped in by only changing VITE_API_BASE.
 */

export type LocatorCode = 'A' | 'U' | 'S' | 'P' | 'T' | 'R'

/**
 * Stratum — which vertical slice of the column a 3D ULPIN identifies.
 * G ground/surface parcel · F floor/unit · B basement / subsurface structure ·
 * U subsurface utility corridor · T transport corridor · A air-rights volume.
 */
export type Stratum = 'G' | 'F' | 'B' | 'U' | 'T' | 'A'

/** Vertical envelope of a parcel, in metres relative to the local ground surface (DEM). */
export interface VerticalExtent {
  z_min: number
  z_max: number
  reference: 'surface'
}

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
  /** which vertical stratum this 3D ULPIN identifies (parsed from the ULPIN) */
  stratum: Stratum
  vertical_extent: VerticalExtent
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
  stratum: Stratum
}

/** One volume in a vertical column (GET /api/v1/parcels/{ulpin}/column). */
export interface ColumnVolume {
  ulpin: string
  display_name: string
  stratum: Stratum
  vertical_extent: VerticalExtent
  owner_name: string
  rights: string[]
}

export interface ParcelColumn {
  /** the surface parcel whose plot key all volumes share */
  root_ulpin: string
  /** ordered top → bottom by z_max */
  volumes: ColumnVolume[]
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

/** GET /api/v1/parcels/{ulpin}/topology */
export type TopologyStatus = 'pass' | 'flag' | 'info'

export interface TopologyCheck {
  id:
    | 'vertical-extent'
    | 'column-overlap'
    | 'nesting'
    | 'plan-double-claim'
    | 'cross-plot-overlap'
    | 'airspace-accounted'
  label: string
  status: TopologyStatus
  detail: string
}

export interface TopologyReport {
  ulpin: string
  /** plot key of the column that was validated */
  plot_key: string | null
  checks: TopologyCheck[]
  /** true when no check is flagged */
  issuable: boolean
}

/** GET /api/v1/ulpin/{value} — parse + validate a 3D ULPIN */
export interface UlpinInfo {
  value: string
  valid: boolean
  city?: string
  zone?: string
  plot?: string
  stratum?: Stratum
  level?: number
  check?: string
  /** true when the ULPIN is registered in this instance */
  registered: boolean
}

/** GET /api/v1/tiles/{tileset_id}/tileset.json (shape only — viewer uses mock geometry) */
export interface TilesetMeta {
  tileset_id: string
  status: 'ready' | 'processing' | 'missing'
  tileset_root_url: string
}
