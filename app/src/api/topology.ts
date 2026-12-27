/**
 * Topology validation over the volumetric parcel set — pure geometry, no I/O.
 *
 * Volumes are axis-aligned boxes: plan footprint (x/z, metres) × vertical extent (y,
 * metres vs. ground). Rotated footprints are not modelled yet; every current parcel has
 * rotation 0. These rules are the invariants a column must satisfy before issuance.
 */

import { columnOf, parcels, type MockParcel } from '../data/mockDb.js'
import { columnKey } from '../lib/ulpin.js'
import type { TopologyCheck, TopologyReport } from '../types.js'

const EPS = 1e-6

interface Box {
  x0: number
  x1: number
  z0: number
  z1: number
  y0: number
  y1: number
}

function boxOf(p: MockParcel): Box {
  const f = p.footprint
  return {
    x0: f.x - f.width / 2,
    x1: f.x + f.width / 2,
    z0: f.z - f.depth / 2,
    z1: f.z + f.depth / 2,
    y0: p.vertical_extent.z_min,
    y1: p.vertical_extent.z_max,
  }
}

const hasPlan = (b: Box) => b.x1 - b.x0 > EPS && b.z1 - b.z0 > EPS
const overlap1d = (a0: number, a1: number, b0: number, b1: number) =>
  Math.min(a1, b1) - Math.max(a0, b0)

const planOverlap = (a: Box, b: Box) =>
  overlap1d(a.x0, a.x1, b.x0, b.x1) > EPS && overlap1d(a.z0, a.z1, b.z0, b.z1) > EPS
const verticalOverlap = (a: Box, b: Box) => overlap1d(a.y0, a.y1, b.y0, b.y1) > EPS

const inside = (inner: Box, outer: Box) =>
  inner.x0 >= outer.x0 - EPS &&
  inner.x1 <= outer.x1 + EPS &&
  inner.z0 >= outer.z0 - EPS &&
  inner.z1 <= outer.z1 + EPS

/** a registered right that lets a volume legitimately share space with another */
const permitsOverlap = (p: MockParcel) =>
  p.rights.some((r) => r.includes('easement') || r === 'public-right-of-way')

const short = (p: MockParcel) => `${p.display_name} (${p.ulpin})`

/** Validate the vertical column that `ulpin` belongs to, plus its interactions with the rest of the city. */
export function validateTopology(ulpin: string): TopologyReport | null {
  const col = columnOf(ulpin)
  if (!col) return null
  const members = col.volumes
  const memberIds = new Set(members.map((m) => m.ulpin))
  const checks: TopologyCheck[] = []

  // 1. vertical extents are well-formed
  const badExtent = members.filter(
    (m) =>
      !Number.isFinite(m.vertical_extent.z_min) ||
      !Number.isFinite(m.vertical_extent.z_max) ||
      m.vertical_extent.z_min > m.vertical_extent.z_max,
  )
  checks.push({
    id: 'vertical-extent',
    label: 'Vertical extents are well-formed',
    status: badExtent.length ? 'flag' : 'pass',
    detail: badExtent.length
      ? `z_min > z_max on ${badExtent.map(short).join(', ')}`
      : `${members.length} volume(s) have a valid z_min ≤ z_max.`,
  })

  // 2. no two volumes in one column may occupy the same heights
  const clashes: string[] = []
  for (let i = 0; i < members.length; i++) {
    for (let j = i + 1; j < members.length; j++) {
      const a = boxOf(members[i])
      const b = boxOf(members[j])
      if (verticalOverlap(a, b) && (hasPlan(a) && hasPlan(b) ? planOverlap(a, b) : true)) {
        if (permitsOverlap(members[i]) || permitsOverlap(members[j])) continue
        clashes.push(`${members[i].ulpin} ∩ ${members[j].ulpin}`)
      }
    }
  }
  checks.push({
    id: 'column-overlap',
    label: 'Volumes in the column do not overlap',
    status: clashes.length ? 'flag' : 'pass',
    detail: clashes.length
      ? `Overlapping heights: ${clashes.join('; ')}`
      : 'Every volume in this column occupies its own height band.',
  })

  // 3. nesting: airspace must sit inside its parent's plan footprint
  const nestingBreaks: string[] = []
  for (const m of members) {
    if (m.stratum !== 'A' || !m.parent_ulpin) continue
    const parent = parcels.find((p) => p.ulpin === m.parent_ulpin)
    if (parent && !inside(boxOf(m), boxOf(parent))) nestingBreaks.push(short(m))
  }
  checks.push({
    id: 'nesting',
    label: 'Air-rights sit inside their plot footprint',
    status: nestingBreaks.length ? 'flag' : 'pass',
    detail: nestingBreaks.length
      ? `Outside the parent footprint: ${nestingBreaks.join(', ')}`
      : 'All airspace volumes are contained by the plan footprint of their ground parcel.',
  })

  // 4. surface parcels must not double-claim the same ground
  const doubleClaims: string[] = []
  const ground = parcels.filter((p) => p.stratum === 'G' && hasPlan(boxOf(p)))
  for (const m of members.filter((x) => x.stratum === 'G')) {
    const mb = boxOf(m)
    if (!hasPlan(mb)) continue
    for (const g of ground) {
      if (g.ulpin !== m.ulpin && planOverlap(mb, boxOf(g))) doubleClaims.push(`${m.ulpin} ∩ ${g.ulpin}`)
    }
  }
  checks.push({
    id: 'plan-double-claim',
    label: 'No double claims on the surface',
    status: doubleClaims.length ? 'flag' : 'pass',
    detail: doubleClaims.length
      ? `Ground parcels overlap in plan: ${doubleClaims.join('; ')}`
      : 'No neighbouring ground parcel overlaps this column in plan.',
  })

  // 5. volumes elsewhere in the city may not intersect ours, unless a registered right permits it
  const crossings: string[] = []
  for (const m of members) {
    const mb = boxOf(m)
    if (!hasPlan(mb)) continue
    for (const other of parcels) {
      if (memberIds.has(other.ulpin)) continue
      const ob = boxOf(other)
      if (!hasPlan(ob) || !planOverlap(mb, ob) || !verticalOverlap(mb, ob)) continue
      if (permitsOverlap(m) || permitsOverlap(other)) continue
      crossings.push(`${m.ulpin} ∩ ${other.ulpin}`)
    }
  }
  checks.push({
    id: 'cross-plot-overlap',
    label: 'No unexplained overlap with other plots',
    status: crossings.length ? 'flag' : 'pass',
    detail: crossings.length
      ? `Intersecting without a registered right: ${crossings.join('; ')}`
      : 'No volume in this column intersects another plot’s volume without a registered easement.',
  })

  // 6. gaps between stacked volumes are reported, never silently ignored
  const stacked = members.filter((m) => hasPlan(boxOf(m)) || m.stratum === 'A')
  const gaps: string[] = []
  for (let i = 0; i < stacked.length - 1; i++) {
    const upper = stacked[i]
    const lower = stacked[i + 1]
    const gap = upper.vertical_extent.z_min - lower.vertical_extent.z_max
    if (gap > EPS) gaps.push(`${gap.toFixed(1)} m between ${lower.ulpin} and ${upper.ulpin}`)
  }
  checks.push({
    id: 'airspace-accounted',
    label: 'Gaps between stacked volumes are accounted for',
    status: gaps.length ? 'info' : 'pass',
    detail: gaps.length
      ? `Unassigned band: ${gaps.join('; ')}`
      : 'Stacked volumes meet without unassigned gaps.',
  })

  return {
    ulpin,
    plot_key: columnKey(col.root.ulpin),
    checks,
    issuable: checks.every((c) => c.status !== 'flag'),
  }
}
