/**
 * Hardcoded cadastral world for the prototype.
 *
 * `parcels` carries both the API-contract fields AND presentation-only
 * geometry (footprint, height, floors) that the 3D viewer needs. The API
 * client (src/api/client.ts) strips it back to the documented contract so
 * swapping in a real backend requires no viewer changes.
 */

import type { LocatorCode, Owner, Unit } from '../types'

export interface Footprint {
  /** centre of the footprint on the ground plane, metres from scene origin */
  x: number
  z: number
  /** rectangular footprint size in metres */
  width: number
  depth: number
  /** Y-rotation in radians */
  rotation?: number
}

export interface BuildingInfo {
  building_id: string
  floors: number
  floorHeight: number
  /** ground floor index shown to users (usually 1; basements would be <1) */
  baseFloor: number
}

export interface MockParcel {
  ulpin: string
  parent_ulpin: string | null
  locator_code: LocatorCode
  level: number
  owner: Owner
  rights: string[]
  restrictions: string[]
  geometry_ref: string
  display_name: string
  address: string
  centroid: { lat: number; lon: number }
  tileset_id: string
  footprint: Footprint
  /** category drives the colour ramp in the viewer + legend */
  category: 'residential' | 'commercial' | 'mixed' | 'civic' | 'green' | 'infra' | 'vacant'
  building?: BuildingInfo
}

export const LOCATOR_LABELS: Record<LocatorCode, string> = {
  A: 'Administrative parcel',
  U: 'Utility / infrastructure',
  S: 'Public space / green',
  P: 'Private plot',
  T: 'Transport corridor',
  R: 'Restricted / reserved',
}

export const CATEGORY_LABELS: Record<MockParcel['category'], string> = {
  residential: 'Residential',
  commercial: 'Commercial',
  mixed: 'Mixed-use',
  civic: 'Civic / institutional',
  green: 'Green / open space',
  infra: 'Infrastructure',
  vacant: 'Vacant land',
}

export const owners: Record<string, Owner> = {
  'own-501': {
    id: 'own-501',
    name: 'Meridian Housing Society',
    type: 'organization',
    contact: { email: 'estate@meridian-housing.example', phone: '+91 11 4055 1200' },
  },
  'own-502': {
    id: 'own-502',
    name: 'Aarav & Priya Nair',
    type: 'person',
    contact: { email: 'nair.family@example.com' },
  },
  'own-503': {
    id: 'own-503',
    name: 'City Development Authority',
    type: 'organization',
    contact: { address: 'Block C, Civic Centre, New Delhi', phone: '+91 11 2337 0000' },
  },
  'own-504': {
    id: 'own-504',
    name: 'Sansad Marg Retail Holdings Pvt. Ltd.',
    type: 'organization',
    contact: { email: 'leasing@smretail.example' },
  },
  'own-505': {
    id: 'own-505',
    name: 'National Heritage Trust',
    type: 'organization',
    contact: { email: 'records@heritage-trust.example' },
  },
  'own-506': {
    id: 'own-506',
    name: 'Metro Rail Corporation',
    type: 'organization',
  },
  'own-507': {
    id: 'own-507',
    name: 'Riverside Estates LLP',
    type: 'organization',
    contact: { email: 'contact@riverside-estates.example' },
  },
  'own-508': {
    id: 'own-508',
    name: 'Southgate Housing Collective',
    type: 'organization',
    contact: { email: 'office@southgate-collective.example', phone: '+91 11 4172 8800' },
  },
}

/** the sector street network — selectable in the viewer, but not a real-estate parcel */
export const ROAD_NETWORK_ULPIN = 'ULP-DEL-SEC-ROADS'

/** the metro line — rendered with its own tunnel / viaduct geometry, not a flat slab */
export const METRO_ULPIN = 'ULP-DEL-000-006'

export const parcels: MockParcel[] = [
  {
    ulpin: 'ULP-DEL-000-001',
    parent_ulpin: 'ULP-DEL-000-100',
    locator_code: 'A',
    level: 3,
    owner: owners['own-501'],
    rights: ['ownership', 'lease', 'mortgage'],
    restrictions: ['height-cap-45m'],
    geometry_ref: 'geom-1001',
    display_name: 'Meridian Block A — Tower 1',
    address: '1 Rajpath Avenue, New Delhi',
    centroid: { lat: 28.6139, lon: 77.209 },
    tileset_id: 'tileset-001',
    footprint: { x: -32, z: -32, width: 20, depth: 22 },
    category: 'residential',
    building: { building_id: 'bld-001', floors: 12, floorHeight: 3.2, baseFloor: 1 },
  },
  {
    ulpin: 'ULP-DEL-000-002',
    parent_ulpin: 'ULP-DEL-000-100',
    locator_code: 'A',
    level: 3,
    owner: owners['own-501'],
    rights: ['ownership', 'lease'],
    restrictions: [],
    geometry_ref: 'geom-1002',
    display_name: 'Meridian Block A — Tower 2',
    address: '3 Rajpath Avenue, New Delhi',
    centroid: { lat: 28.6141, lon: 77.2085 },
    tileset_id: 'tileset-001',
    footprint: { x: -32, z: 0, width: 18, depth: 20 },
    category: 'residential',
    building: { building_id: 'bld-002', floors: 8, floorHeight: 3.2, baseFloor: 1 },
  },
  {
    ulpin: 'ULP-DEL-000-003',
    parent_ulpin: null,
    locator_code: 'S',
    level: 2,
    owner: owners['own-503'],
    rights: ['public-access'],
    restrictions: ['no-construction', 'protected-landscape'],
    geometry_ref: 'geom-1003',
    display_name: 'Central Green — Public Park',
    address: 'Rajpath Central Lawns, New Delhi',
    centroid: { lat: 28.6135, lon: 77.2102 },
    tileset_id: 'tileset-001',
    footprint: { x: 0, z: 0, width: 20, depth: 20 },
    category: 'green',
  },
  {
    ulpin: 'ULP-DEL-000-004',
    parent_ulpin: null,
    locator_code: 'R',
    level: 3,
    owner: owners['own-505'],
    rights: ['ownership', 'custodianship'],
    restrictions: ['heritage-protected', 'no-facade-change', 'height-cap-12m'],
    geometry_ref: 'geom-1004',
    display_name: '17 Sansad Marg — Heritage House',
    address: '17 Sansad Marg, New Delhi',
    centroid: { lat: 28.6152, lon: 77.2075 },
    tileset_id: 'tileset-001',
    footprint: { x: 0, z: -33, width: 16, depth: 14 },
    category: 'civic',
    building: { building_id: 'bld-004', floors: 3, floorHeight: 3.8, baseFloor: 1 },
  },
  {
    ulpin: 'ULP-DEL-000-005',
    parent_ulpin: null,
    locator_code: 'P',
    level: 3,
    owner: owners['own-504'],
    rights: ['ownership', 'lease', 'commercial-use'],
    restrictions: ['trade-licence-required'],
    geometry_ref: 'geom-1005',
    display_name: 'Sansad Marg Commercial Plaza',
    address: '22 Sansad Marg, New Delhi',
    centroid: { lat: 28.6156, lon: 77.2069 },
    tileset_id: 'tileset-001',
    footprint: { x: 32, z: -32, width: 20, depth: 18 },
    category: 'commercial',
    building: { building_id: 'bld-005', floors: 6, floorHeight: 4.0, baseFloor: 1 },
  },
  {
    ulpin: METRO_ULPIN,
    parent_ulpin: null,
    locator_code: 'U',
    level: 2,
    owner: owners['own-506'],
    rights: ['operational-easement'],
    restrictions: ['no-surface-build-over-tunnel', 'access-controlled'],
    geometry_ref: 'geom-1006',
    display_name: 'Metro Line 3 — Sansad Marg Alignment',
    address: 'Sansad Marg alignment — cut-and-cover tunnel & elevated viaduct',
    centroid: { lat: 28.615, lon: 77.208 },
    tileset_id: 'tileset-001',
    footprint: { x: 0, z: 43, width: 92, depth: 4 },
    category: 'infra',
  },
  {
    ulpin: 'ULP-DEL-000-007',
    parent_ulpin: null,
    locator_code: 'P',
    level: 3,
    owner: owners['own-502'],
    rights: ['ownership'],
    restrictions: ['development-plan-pending'],
    geometry_ref: 'geom-1007',
    display_name: 'Plot 42 — Vacant Reserved Land',
    address: 'Plot 42, Riverside Sector, New Delhi',
    centroid: { lat: 28.6128, lon: 77.2119 },
    tileset_id: 'tileset-001',
    footprint: { x: 32, z: 0, width: 18, depth: 16 },
    category: 'vacant',
  },
  {
    ulpin: 'ULP-DEL-000-008',
    parent_ulpin: null,
    locator_code: 'P',
    level: 3,
    owner: owners['own-507'],
    rights: ['ownership', 'lease', 'commercial-use'],
    restrictions: ['flood-line-setback'],
    geometry_ref: 'geom-1008',
    display_name: 'Riverside Mixed-Use — Podium',
    address: '5 Riverside Drive, New Delhi',
    centroid: { lat: 28.6122, lon: 77.2125 },
    tileset_id: 'tileset-001',
    footprint: { x: -33, z: 31, width: 22, depth: 18 },
    category: 'mixed',
    building: { building_id: 'bld-008', floors: 5, floorHeight: 4.2, baseFloor: 1 },
  },
  {
    ulpin: 'ULP-DEL-000-009',
    parent_ulpin: null,
    locator_code: 'A',
    level: 3,
    owner: owners['own-503'],
    rights: ['ownership', 'public-access'],
    restrictions: ['institutional-use-only'],
    geometry_ref: 'geom-1009',
    display_name: 'Rajpath Sector Civic Centre & Library',
    address: '9 Sector Concourse, New Delhi',
    centroid: { lat: 28.6118, lon: 77.2098 },
    tileset_id: 'tileset-001',
    footprint: { x: 0, z: 32, width: 22, depth: 14 },
    category: 'civic',
    building: { building_id: 'bld-009', floors: 4, floorHeight: 4.2, baseFloor: 1 },
  },
  {
    ulpin: 'ULP-DEL-000-010',
    parent_ulpin: null,
    locator_code: 'P',
    level: 3,
    owner: owners['own-508'],
    rights: ['ownership', 'lease'],
    restrictions: ['height-cap-35m'],
    geometry_ref: 'geom-1010',
    display_name: 'Southgate Residences',
    address: '12 Southgate Loop, New Delhi',
    centroid: { lat: 28.6116, lon: 77.2131 },
    tileset_id: 'tileset-001',
    footprint: { x: 32, z: 32, width: 20, depth: 14 },
    category: 'residential',
    building: { building_id: 'bld-010', floors: 10, floorHeight: 3.1, baseFloor: 1 },
  },
  {
    ulpin: ROAD_NETWORK_ULPIN,
    parent_ulpin: null,
    locator_code: 'T',
    level: 2,
    owner: owners['own-503'],
    rights: ['public-right-of-way'],
    restrictions: ['no-private-construction', 'access-controlled-works'],
    geometry_ref: 'geom-roads',
    display_name: 'Sector Street Network',
    address: 'Sector grid — perimeter ring, avenues & access spurs',
    centroid: { lat: 28.6135, lon: 77.2095 },
    tileset_id: 'tileset-001',
    footprint: { x: 0, z: 0, width: 0, depth: 0 },
    category: 'infra',
  },
]

/** Deterministic per-building unit tables (GET /buildings/{id}/units). */
function makeUnits(
  buildingId: string,
  floors: number,
  perFloor: number,
  mix: (floor: number, i: number) => Unit['type'],
): Unit[] {
  const units: Unit[] = []
  for (let f = 1; f <= floors; f++) {
    for (let i = 0; i < perFloor; i++) {
      const n = `${f}${String(i + 1).padStart(2, '0')}`
      const type = mix(f, i)
      units.push({
        unit_id: `${buildingId}-u-${n}`,
        floor: f,
        label: n,
        type,
        area_sqm: 55 + ((f * 7 + i * 13) % 60),
        status: (f * 3 + i) % 4 === 0 ? 'vacant' : 'occupied',
        owner_name:
          type === 'residential'
            ? ['Sharma', 'Iyer', 'Khan', 'Bose', 'Reddy'][(f + i) % 5] + ' family'
            : ['NovaTech', 'BlueLeaf Cafe', 'Arc Studio', 'Ledger & Co.'][(f + i) % 4],
      })
    }
  }
  return units
}

export const buildingUnits: Record<string, Unit[]> = {
  'bld-001': makeUnits('bld-001', 12, 4, (f) =>
    f === 1 ? 'commercial' : f === 12 ? 'amenity' : 'residential',
  ),
  'bld-002': makeUnits('bld-002', 8, 3, (f) => (f === 1 ? 'parking' : 'residential')),
  'bld-004': makeUnits('bld-004', 3, 2, () => 'office'),
  'bld-005': makeUnits('bld-005', 6, 4, (f) =>
    f <= 2 ? 'commercial' : f === 6 ? 'amenity' : 'office',
  ),
  'bld-008': makeUnits('bld-008', 5, 3, (f) =>
    f === 1 ? 'commercial' : f === 5 ? 'amenity' : 'residential',
  ),
  'bld-009': makeUnits('bld-009', 4, 3, (f) => (f <= 2 ? 'amenity' : 'office')),
  'bld-010': makeUnits('bld-010', 10, 4, (f) =>
    f === 1 ? 'parking' : f === 10 ? 'amenity' : 'residential',
  ),
}

export const health = {
  version: '0.1.0-mock',
}
