/**
 * Builds src/data/colony.json — the one neighbourhood the dashboard shows —
 * from OpenStreetMap. Both the fixed 2D map and the 3D viewer read this file,
 * so a building has the same footprint in each.
 *
 *   node scripts/build-colony.mjs              # fetch from Overpass
 *   node scripts/build-colony.mjs dump.json    # reuse a saved Overpass response
 *
 * Data © OpenStreetMap contributors, ODbL.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.join(here, '../src/data/colony.json')

/** Vasant Kunj, New Delhi: DDA housing pockets, a school campus, parks and the main road. */
const CROP = { south: 28.5278, west: 77.1528, north: 28.5318, east: 77.159 }
// Fetch a margin around the crop so roads and parks crossing its edge are complete.
const PAD = 0.0015
const FETCH = [CROP.south - PAD, CROP.west - PAD, CROP.north + PAD, CROP.east + PAD].join(',')

const QUERY = `[out:json][timeout:90];(
  way[building](${FETCH});
  way[highway](${FETCH});
  way[leisure](${FETCH});
  way[landuse](${FETCH});
  nwr[amenity](${FETCH});
  way[power](${FETCH});
);out geom;`

const MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
]

async function fetchOverpass() {
  for (let attempt = 0; attempt < 3; attempt++) {
    for (const url of MIRRORS) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'User-Agent': 'GeoStrata-prototype/0.1', 'Content-Type': 'application/x-www-form-urlencoded' },
          body: 'data=' + encodeURIComponent(QUERY),
        })
        const text = await res.text()
        if (res.ok && text.trimStart().startsWith('{')) return JSON.parse(text)
        console.warn(`${url}: ${res.status}, retrying elsewhere`)
      } catch (e) {
        console.warn(`${url}: ${e.message}`)
      }
      await new Promise((r) => setTimeout(r, 4000))
    }
  }
  throw new Error('every Overpass mirror failed')
}

/* ------------------------------------------------------------ geometry */

const round = (n) => Math.round(n * 1e7) / 1e7
const ringOf = (way) => {
  const pts = way.geometry.map((p) => [round(p.lat), round(p.lon)])
  const [a, b] = [pts[0], pts[pts.length - 1]]
  if (a[0] === b[0] && a[1] === b[1]) pts.pop()
  return pts
}
const centroid = (ring) => {
  let lat = 0
  let lon = 0
  for (const [y, x] of ring) {
    lat += y
    lon += x
  }
  return [lat / ring.length, lon / ring.length]
}
const inCrop = ([lat, lon]) => lat > CROP.south && lat < CROP.north && lon > CROP.west && lon < CROP.east

function pointInRing([lat, lon], ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [yi, xi] = ring[i]
    const [yj, xj] = ring[j]
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

/** Sutherland–Hodgman clip of a polygon to the crop rectangle. */
function clipPolygon(ring) {
  const edges = [
    (p) => p[0] >= CROP.south,
    (p) => p[0] <= CROP.north,
    (p) => p[1] >= CROP.west,
    (p) => p[1] <= CROP.east,
  ]
  const cut = [
    (a, b) => lerpAt(a, b, 0, CROP.south),
    (a, b) => lerpAt(a, b, 0, CROP.north),
    (a, b) => lerpAt(a, b, 1, CROP.west),
    (a, b) => lerpAt(a, b, 1, CROP.east),
  ]
  let out = ring
  for (let e = 0; e < 4; e++) {
    const input = out
    out = []
    for (let i = 0; i < input.length; i++) {
      const cur = input[i]
      const prev = input[(i + input.length - 1) % input.length]
      if (edges[e](cur)) {
        if (!edges[e](prev)) out.push(cut[e](prev, cur))
        out.push(cur)
      } else if (edges[e](prev)) out.push(cut[e](prev, cur))
    }
    if (!out.length) return []
  }
  return out.map(([a, b]) => [round(a), round(b)])
}

/** Liang–Barsky clip of a polyline to the crop; may split it into several pieces. */
function clipLine(pts) {
  const pieces = []
  let cur = []
  for (let i = 0; i < pts.length - 1; i++) {
    const seg = clipSegment(pts[i], pts[i + 1])
    if (!seg) {
      if (cur.length > 1) pieces.push(cur)
      cur = []
      continue
    }
    const [a, b] = seg
    if (!cur.length) cur.push(a)
    cur.push(b)
    // the segment left the crop: close this piece
    if (b[0] !== pts[i + 1][0] || b[1] !== pts[i + 1][1]) {
      pieces.push(cur)
      cur = []
    }
  }
  if (cur.length > 1) pieces.push(cur)
  return pieces.map((p) => p.map(([a, b]) => [round(a), round(b)]))
}

function clipSegment(a, b) {
  let t0 = 0
  let t1 = 1
  const d = [b[0] - a[0], b[1] - a[1]]
  const checks = [
    [-d[0], a[0] - CROP.south],
    [d[0], CROP.north - a[0]],
    [-d[1], a[1] - CROP.west],
    [d[1], CROP.east - a[1]],
  ]
  for (const [p, q] of checks) {
    if (p === 0) {
      if (q < 0) return null
    } else {
      const r = q / p
      if (p < 0) t0 = Math.max(t0, r)
      else t1 = Math.min(t1, r)
      if (t0 > t1) return null
    }
  }
  return [
    [a[0] + d[0] * t0, a[1] + d[1] * t0],
    [a[0] + d[0] * t1, a[1] + d[1] * t1],
  ]
}

function lerpAt(a, b, axis, v) {
  const t = (v - a[axis]) / (b[axis] - a[axis])
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}

const M_PER_DEG = 111_320
function areaM2(ring) {
  const k = Math.cos((ring[0][0] * Math.PI) / 180)
  let s = 0
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    s += ring[j][1] * k * ring[i][0] - ring[i][1] * k * ring[j][0]
  }
  return Math.abs(s / 2) * M_PER_DEG * M_PER_DEG
}

/* ------------------------------------------------------------ classification */

// Land classes: A administrative, U utility, S shared public space, P private plot,
// T transport, R residential.
const AMENITY_CLASS = {
  school: 'A',
  university: 'A',
  college: 'A',
  kindergarten: 'A',
  place_of_worship: 'A',
  townhall: 'A',
  police: 'A',
  post_office: 'A',
  hospital: 'A',
  clinic: 'A',
  bank: 'P',
  atm: 'P',
  cafe: 'P',
  restaurant: 'P',
  fast_food: 'P',
  pharmacy: 'P',
  fuel: 'P',
  marketplace: 'P',
  parking: 'T',
  waste_transfer_station: 'U',
  waste_disposal: 'U',
}
const BUILDING_CLASS = {
  retail: 'P',
  commercial: 'P',
  office: 'P',
  industrial: 'P',
  apartments: 'R',
  house: 'R',
  residential: 'R',
  school: 'A',
  government: 'A',
  temple: 'A',
  transformer_tower: 'U',
  service: 'U',
}
const ROAD_WIDTH = {
  primary: 14,
  primary_link: 8,
  secondary: 11,
  tertiary: 9,
  tertiary_link: 6,
  residential: 6,
  unclassified: 6,
  service: 4,
  living_street: 5,
  footway: 2,
  path: 2,
}

/** Deterministic 0..1 from an OSM id, so heights are stable between runs. */
const hash01 = (n) => {
  let x = (n ^ 0x5bd1e995) >>> 0
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0
  x = Math.imul(x ^ (x >>> 12), 0x297a2d39) >>> 0
  return ((x ^ (x >>> 15)) >>> 0) / 4294967295
}

/* ------------------------------------------------------------ build */

const input = process.argv[2]
const raw = input ? JSON.parse(fs.readFileSync(input, 'utf8')) : await fetchOverpass()
const els = raw.elements

// Polygons that confer a class on the buildings standing inside them (a school campus, a market).
const zones = els
  .filter((e) => e.type === 'way' && e.geometry && !e.tags?.building)
  .map((e) => {
    const t = e.tags ?? {}
    const cls =
      AMENITY_CLASS[t.amenity] ??
      (t.landuse === 'education' ? 'A' : t.landuse === 'retail' || t.landuse === 'commercial' ? 'P' : null)
    return cls ? { cls, name: t.name ?? null, ring: ringOf(e) } : null
  })
  .filter(Boolean)

const pois = els.filter((e) => e.type === 'node' && e.tags?.amenity && AMENITY_CLASS[e.tags.amenity])

const buildings = []
for (const e of els) {
  if (e.type !== 'way' || !e.tags?.building || !e.geometry) continue
  const ring = ringOf(e)
  if (ring.length < 3) continue
  const c = centroid(ring)
  if (!inCrop(c)) continue
  const t = e.tags
  const poi = pois.find((p) => pointInRing([p.lat, p.lon], ring))
  const zone = zones.find((z) => pointInRing(c, z.ring))
  const cls =
    (poi && AMENITY_CLASS[poi.tags.amenity]) ??
    AMENITY_CLASS[t.amenity] ??
    BUILDING_CLASS[t.building] ??
    zone?.cls ??
    (t.shop ? 'P' : 'R')
  const area = areaM2(ring)
  const h = hash01(e.id)
  const levels = Number(t['building:levels'])
  // OSM rarely records storeys here; DDA blocks in Vasant Kunj are mostly ground + 2 or 3.
  const floors =
    Number.isFinite(levels) && levels > 0
      ? levels
      : cls === 'R'
        ? area < 120
          ? 2 + Math.round(h)
          : 3 + Math.round(h)
        : cls === 'A'
          ? 2 + Math.round(h * 2)
          : 2 + Math.round(h * 2)
  buildings.push({
    osm: e.id,
    cls,
    name: t.name ?? poi?.tags.name ?? null,
    campus: zone?.name ?? null,
    use: poi?.tags.amenity ?? t.amenity ?? (t.building !== 'yes' ? t.building : null),
    floors,
    ring,
  })
}

const roads = []
for (const e of els) {
  const kind = e.tags?.highway
  if (e.type !== 'way' || !kind || !e.geometry || !(kind in ROAD_WIDTH)) continue
  for (const line of clipLine(ringOfLine(e))) {
    roads.push({ osm: e.id, kind, name: e.tags.name ?? null, width: ROAD_WIDTH[kind], line })
  }
}
function ringOfLine(way) {
  return way.geometry.map((p) => [round(p.lat), round(p.lon)])
}

const areas = []
for (const e of els) {
  const t = e.tags ?? {}
  if (e.type !== 'way' || !e.geometry || t.building) continue
  let cls = null
  if (['park', 'pitch', 'playground', 'garden', 'sports_centre'].includes(t.leisure)) cls = 'S'
  else if (t.amenity === 'parking') cls = 'T'
  else if (AMENITY_CLASS[t.amenity] === 'A' || t.landuse === 'education') cls = 'A'
  if (!cls) continue
  const ring = clipPolygon(ringOf(e))
  if (ring.length < 3 || areaM2(ring) < 30) continue
  areas.push({ osm: e.id, cls, name: t.name ?? null, use: t.leisure ?? t.amenity ?? t.landuse, ring })
}

const lines = []
for (const e of els) {
  const t = e.tags ?? {}
  if (e.type !== 'way' || !e.geometry || !(t.power === 'line' || t.power === 'minor_line')) continue
  for (const line of clipLine(ringOfLine(e))) {
    lines.push({ osm: e.id, cls: 'U', kind: t.power, voltage: t.voltage ?? null, name: t.name ?? null, line })
  }
}

// Number buildings in reading order (north-west first) so plot numbers feel surveyed.
buildings.sort((a, b) => {
  const [la, oa] = centroid(a.ring)
  const [lb, ob] = centroid(b.ring)
  const row = Math.round((lb - la) / 0.0004)
  return row !== 0 ? row : oa - ob
})

const out = {
  source: 'OpenStreetMap contributors (ODbL), via Overpass API',
  place: 'Vasant Kunj, New Delhi',
  bounds: CROP,
  buildings,
  roads,
  areas,
  lines,
}
fs.writeFileSync(OUT, JSON.stringify(out))
const counts = {}
for (const b of buildings) counts[b.cls] = (counts[b.cls] ?? 0) + 1
console.log(
  `wrote ${path.relative(process.cwd(), OUT)}: ${buildings.length} buildings ${JSON.stringify(counts)}, ` +
    `${roads.length} road pieces, ${areas.length} areas, ${lines.length} power-line pieces`,
)
