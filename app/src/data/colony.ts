/**
 * The neighbourhood the dashboard shows: a slice of Vasant Kunj, New Delhi,
 * taken from OpenStreetMap by scripts/build-colony.mjs. The 2D map draws these
 * footprints in lat/lon; the 3D viewer extrudes the very same rings in local
 * metres, so a building looks identical in both.
 */
import raw from './colony.json'
import { mintUlpin } from '../lib/ulpin'
import type { LandClass } from '../lib/landClass'

export type LatLng = [number, number]

export const COLONY_PLACE: string = raw.place
export const COLONY_SOURCE: string = raw.source
export const COLONY_BOUNDS = raw.bounds
/** Leaflet-style [[south, west], [north, east]] */
export const COLONY_LATLNG_BOUNDS: [LatLng, LatLng] = [
  [raw.bounds.south, raw.bounds.west],
  [raw.bounds.north, raw.bounds.east],
]

/* ------------------------------------------------------------ local frame */

const LAT0 = (raw.bounds.south + raw.bounds.north) / 2
const LON0 = (raw.bounds.west + raw.bounds.east) / 2
const M_PER_DEG = 111_320
const M_PER_DEG_LON = M_PER_DEG * Math.cos((LAT0 * Math.PI) / 180)

/**
 * Local metres around the colony's centre, as the 3D scene uses them:
 * +x east, +z south (so north is -z), y up.
 */
export function toLocal([lat, lon]: LatLng): [number, number] {
  return [(lon - LON0) * M_PER_DEG_LON, -(lat - LAT0) * M_PER_DEG]
}

/** Size of the colony in metres: x east–west, z north–south. */
export const COLONY_SIZE = {
  x: (raw.bounds.east - raw.bounds.west) * M_PER_DEG_LON,
  z: (raw.bounds.north - raw.bounds.south) * M_PER_DEG,
}

/* ------------------------------------------------------------ buildings */

export const FLOOR_HEIGHT = 3.2
const ZONE = '207'

export interface ColonyBuilding {
  ulpin: string
  osmId: number
  cls: LandClass
  name: string
  /** what OSM says the building is for, if anything (school, fast_food…) */
  use: string | null
  /** campus or compound the building stands in */
  campus: string | null
  floors: number
  height: number
  /** footprint ring in lat/lon, unclosed */
  ring: LatLng[]
  /** the same ring in local metres [x, z] */
  local: [number, number][]
  centroid: LatLng
  /** centre of the footprint in local metres */
  center: [number, number]
  /** footprint area, m² */
  area: number
  /** widest horizontal extent, m */
  span: number
}

function polygonArea(pts: [number, number][]): number {
  let s = 0
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    s += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]
  }
  return Math.abs(s / 2)
}

const USE_LABEL: Record<string, string> = {
  school: 'School building',
  fast_food: 'Restaurant',
  university: 'University building',
}

interface RawBuilding {
  osm: number
  cls: string
  name: string | null
  campus: string | null
  use: string | null
  floors: number
  ring: number[][]
}

export const buildings: ColonyBuilding[] = (raw.buildings as RawBuilding[]).map((b, i) => {
  const ring = b.ring as LatLng[]
  const local = ring.map(toLocal)
  const xs = local.map((p) => p[0])
  const zs = local.map((p) => p[1])
  const center: [number, number] = [
    (Math.min(...xs) + Math.max(...xs)) / 2,
    (Math.min(...zs) + Math.max(...zs)) / 2,
  ]
  const plot = i + 1
  const name =
    b.name ??
    (b.campus
      ? `${b.campus} — Block ${plot}`
      : b.use && USE_LABEL[b.use]
        ? `${USE_LABEL[b.use]} ${plot}`
        : b.cls === 'R'
          ? `Housing Block ${plot}`
          : `Building ${plot}`)
  return {
    ulpin: mintUlpin({ city: 'DEL', zone: ZONE, plot, stratum: 'G', level: 0 }),
    osmId: b.osm,
    cls: b.cls as LandClass,
    name,
    use: b.use,
    campus: b.campus,
    floors: b.floors,
    height: b.floors * FLOOR_HEIGHT,
    ring,
    local,
    centroid: [
      ring.reduce((s, p) => s + p[0], 0) / ring.length,
      ring.reduce((s, p) => s + p[1], 0) / ring.length,
    ],
    center,
    area: polygonArea(local),
    span: Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)),
  }
})

export const buildingByUlpin = new Map(buildings.map((b) => [b.ulpin, b]))

/* ------------------------------------------------------------ the rest of the ground */

export interface ColonyRoad {
  osmId: number
  kind: string
  name: string | null
  width: number
  line: LatLng[]
}
export const roads: ColonyRoad[] = raw.roads.map((r) => ({
  osmId: r.osm,
  kind: r.kind,
  name: r.name,
  width: r.width,
  line: r.line as LatLng[],
}))

export interface ColonyArea {
  osmId: number
  cls: LandClass
  name: string | null
  use: string
  ring: LatLng[]
}
export const areas: ColonyArea[] = raw.areas.map((a) => ({
  osmId: a.osm,
  cls: a.cls as LandClass,
  name: a.name,
  use: a.use,
  ring: a.ring as LatLng[],
}))

export interface ColonyLine {
  osmId: number
  cls: LandClass
  kind: string
  voltage: string | null
  line: LatLng[]
}
export const powerLines: ColonyLine[] = raw.lines.map((l) => ({
  osmId: l.osm,
  cls: l.cls as LandClass,
  kind: l.kind,
  voltage: l.voltage,
  line: l.line as LatLng[],
}))

/** How many features of each class the colony holds, for the filter counts. */
export const CLASS_COUNTS: Record<LandClass, number> = (() => {
  const c: Record<LandClass, number> = { A: 0, U: 0, S: 0, P: 0, T: 0, R: 0 }
  for (const b of buildings) c[b.cls]++
  for (const a of areas) c[a.cls]++
  c.U += new Set(powerLines.map((l) => l.osmId)).size
  c.T += new Set(roads.map((r) => r.osmId)).size
  return c
})()

/** Case-insensitive search over name, ULPIN, class and use. */
export function searchBuildings(q: string, labels: Record<LandClass, string>): ColonyBuilding[] {
  const s = q.trim().toLowerCase()
  if (!s) return []
  return buildings.filter(
    (b) =>
      b.name.toLowerCase().includes(s) ||
      b.ulpin.toLowerCase().includes(s) ||
      labels[b.cls].toLowerCase().includes(s) ||
      (b.use ?? '').toLowerCase().includes(s),
  )
}
