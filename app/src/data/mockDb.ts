/**
 * Hardcoded cadastral world for the prototype.
 *
 * `parcels` carries both the API-contract fields AND presentation-only
 * geometry (footprint, height, floors) that the 3D viewer needs. The API
 * client (src/api/client.ts) strips it back to the documented contract so
 * swapping in a real backend requires no viewer changes.
 */

import type { LocatorCode, Owner, Stratum, Unit, VerticalExtent } from '../types'
import { mintUlpin } from '../lib/ulpin.js'

/** mint a 3D ULPIN inside the sample city (DEL, zone 000) */
const U = (plot: number, stratum: Stratum = 'G', level = 0) =>
  mintUlpin({ city: 'DEL', zone: '000', plot, stratum, level })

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
  category:
    | 'residential'
    | 'commercial'
    | 'mixed'
    | 'civic'
    | 'green'
    | 'infra'
    | 'vacant'
    | 'subsurface'
    | 'airspace'
  building?: BuildingInfo
  /** which vertical slice this 3D ULPIN identifies (G unless stated in the raw entry) */
  stratum: Stratum
  /** vertical envelope in metres vs. local ground; for G parcels: 0 → roof of any building */
  vertical_extent: VerticalExtent
}

/** raw entries may omit the derived vertical fields */
type BaseParcel = Omit<MockParcel, 'stratum' | 'vertical_extent'> &
  Partial<Pick<MockParcel, 'stratum' | 'vertical_extent'>>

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
  subsurface: 'Subsurface volume',
  airspace: 'Air-rights volume',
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
  'own-509': {
    id: 'own-509',
    name: 'Delhi Jal Board',
    type: 'organization',
    contact: { address: 'Varunalaya, Karol Bagh, New Delhi', phone: '+91 11 2354 0000' },
  },
}

/** the sector street network — selectable in the viewer, but not a real-estate parcel */
export const ROAD_NETWORK_ULPIN = U(900, 'T')

/** the metro line — rendered with its own tunnel / viaduct geometry, not a flat slab */
export const METRO_ULPIN = U(6, 'T')

/** the volumetric parcels that sit above / below the surface parcels */
export const BASEMENT_ULPIN = U(1, 'B', 1)
export const UTILITY_ULPIN = U(901, 'U', 1)
export const AIRRIGHTS_ULPIN = U(4, 'A', 1)

const baseParcels: BaseParcel[] = [
  {
    ulpin: U(1),
    parent_ulpin: U(100),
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
    ulpin: U(2),
    parent_ulpin: U(100),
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
    ulpin: U(3),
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
    ulpin: U(4),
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
    ulpin: U(5),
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
    // one corridor parcel spanning both the buried tunnel and the elevated viaduct
    stratum: 'T',
    vertical_extent: { z_min: -8, z_max: 10, reference: 'surface' },
  },
  {
    ulpin: U(7),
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
    ulpin: U(8),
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
    ulpin: U(9),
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
    ulpin: U(10),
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
    stratum: 'T',
    vertical_extent: { z_min: 0, z_max: 6.2, reference: 'surface' }, // street level → flyover decks
  },

  /* ---------------------------------------------------------------- volumetric parcels */

  {
    ulpin: BASEMENT_ULPIN,
    parent_ulpin: U(1),
    locator_code: 'P',
    level: 4,
    owner: owners['own-501'],
    rights: ['ownership', 'parking-allocation', 'strata-subdivision'],
    restrictions: ['no-habitable-use', 'fire-egress-clearance', 'no-surface-build-over-ramp'],
    geometry_ref: 'geom-1011',
    display_name: 'Meridian Block A — Basement Parking (B1–B2)',
    address: '1 Rajpath Avenue, New Delhi — two basement levels',
    centroid: { lat: 28.6139, lon: 77.209 },
    tileset_id: 'tileset-001',
    footprint: { x: -32, z: -32, width: 24, depth: 26 },
    category: 'subsurface',
    stratum: 'B',
    vertical_extent: { z_min: -7, z_max: 0, reference: 'surface' },
  },
  {
    ulpin: UTILITY_ULPIN,
    parent_ulpin: null,
    locator_code: 'U',
    level: 3,
    owner: owners['own-509'],
    rights: ['operational-easement', 'maintenance-access'],
    restrictions: ['no-excavation-without-permit', 'no-foundation-loading', 'call-before-you-dig'],
    geometry_ref: 'geom-1012',
    display_name: 'Sector Utility Corridor — Water Main & Power Duct',
    address: 'Under the E–W avenue, 1.2–3.4 m below grade',
    centroid: { lat: 28.6141, lon: 77.2094 },
    tileset_id: 'tileset-001',
    footprint: { x: 0, z: -16, width: 98, depth: 3 },
    category: 'subsurface',
    stratum: 'U',
    vertical_extent: { z_min: -3.4, z_max: -1.2, reference: 'surface' },
  },
  {
    ulpin: AIRRIGHTS_ULPIN,
    parent_ulpin: U(4),
    locator_code: 'P',
    level: 4,
    owner: owners['own-504'],
    rights: ['air-rights', 'transferable-development-rights'],
    restrictions: ['no-load-on-heritage-structure', 'height-cap-36m', 'heritage-view-cone'],
    geometry_ref: 'geom-1013',
    display_name: '17 Sansad Marg — Air-Rights Volume (12–36 m)',
    address: 'Airspace above 17 Sansad Marg, New Delhi',
    centroid: { lat: 28.6152, lon: 77.2075 },
    tileset_id: 'tileset-001',
    footprint: { x: 0, z: -33, width: 16, depth: 14 },
    category: 'airspace',
    stratum: 'A',
    vertical_extent: { z_min: 12, z_max: 36, reference: 'surface' },
  },
]

const round1 = (n: number) => Math.round(n * 10) / 10

/** fill in the derived vertical fields: ground parcels span 0 → roof of any building on them */
export const parcels: MockParcel[] = baseParcels.map((p) => ({
  ...p,
  stratum: p.stratum ?? 'G',
  vertical_extent: p.vertical_extent ?? {
    z_min: 0,
    z_max: p.building ? round1(p.building.floors * p.building.floorHeight) : 0,
    reference: 'surface',
  },
}))

/**
 * Every volume in one plot's vertical column — the surface parcel plus whatever is
 * stacked above (air-rights) and below (basement, utilities) it. Ordered top → bottom.
 * Volumes are linked through parent_ulpin; standalone parcels form a column of one.
 */
export function columnOf(ulpin: string): { root: MockParcel; volumes: MockParcel[] } | null {
  const self = parcels.find((p) => p.ulpin === ulpin)
  if (!self) return null
  const root = parcels.find((p) => p.ulpin === self.parent_ulpin) ?? self
  const volumes = parcels
    .filter((p) => p.ulpin === root.ulpin || p.parent_ulpin === root.ulpin)
    .sort((a, b) => b.vertical_extent.z_max - a.vertical_extent.z_max)
  return { root, volumes }
}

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
