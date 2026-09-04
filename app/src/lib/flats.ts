/**
 * Flat (unit) layout on a building floor.
 *
 * A floor is a grid of equal square cells — one per unit in the mock unit table
 * (4 units → a 2×2 grid). A "flat" is a rectangular block of cells. The user can
 * merge two flats whose union is a clean rectangle, or divide a merged flat back
 * into cells. The only thing persisted per floor is the list of rectangles;
 * flat numbers, labels and areas are always derived from the current layout, so
 * numbering follows the edits.
 */

import type { Unit } from '../types'

export interface FlatRect {
  /** inclusive cell ranges */
  r0: number
  c0: number
  r1: number
  c1: number
}

export type FloorRects = FlatRect[]

export const FLAT_OVERRIDES_KEY = 'geostrata:flatOverrides:v2'

/** buildingId → floor → rectangles */
export type FlatOverrides = Record<string, Record<number, FloorRects>>

export interface FloorGrid {
  rows: number
  cols: number
}

/** Cells are arranged as square-ish as possible: 4→2×2, 6→2×3, 2/3/5→one row. */
export function floorGrid(slotCount: number): FloorGrid {
  const n = Math.max(slotCount, 1)
  const rows = n >= 4 && n % 2 === 0 ? 2 : 1
  return { rows, cols: Math.ceil(n / rows) }
}

const area = (r: FlatRect) => (r.r1 - r.r0 + 1) * (r.c1 - r.c0 + 1)

/**
 * Local placement of a flat within a floor of interior size `w` × `d`
 * (metres, before rotation). Shared by the 3D massing and the camera framing so
 * they always agree.
 */
export function flatCell(grid: FloorGrid, rect: FlatRect, w: number, d: number) {
  const cellW = w / grid.cols
  const cellD = d / grid.rows
  const spanC = rect.c1 - rect.c0 + 1
  const spanR = rect.r1 - rect.r0 + 1
  return {
    cx: -w / 2 + rect.c0 * cellW + (spanC * cellW) / 2,
    cz: -d / 2 + rect.r0 * cellD + (spanR * cellD) / 2,
    fw: spanC * cellW,
    fd: spanR * cellD,
  }
}

function bbox(a: FlatRect, b: FlatRect): FlatRect {
  return {
    r0: Math.min(a.r0, b.r0),
    c0: Math.min(a.c0, b.c0),
    r1: Math.max(a.r1, b.r1),
    c1: Math.max(a.c1, b.c1),
  }
}

function overlaps(a: FlatRect, b: FlatRect): boolean {
  return a.r0 <= b.r1 && b.r0 <= a.r1 && a.c0 <= b.c1 && b.c0 <= a.c1
}

function sortRects(rects: FloorRects): FloorRects {
  return rects.slice().sort((a, b) => a.r0 - b.r0 || a.c0 - b.c0)
}

export function defaultRects(slotCount: number): FloorRects {
  const { cols } = floorGrid(slotCount)
  return Array.from({ length: Math.max(slotCount, 1) }, (_, k) => {
    const r = Math.floor(k / cols)
    const c = k % cols
    return { r0: r, c0: c, r1: r, c1: c }
  })
}

export function isDefaultRects(rects: FloorRects, slotCount: number): boolean {
  return (
    rects.length === slotCount && rects.every((r) => r.r0 === r.r1 && r.c0 === r.c1)
  )
}

/** True when `rects` tile the whole grid exactly once. */
function tilesGrid(rects: FloorRects, rows: number, cols: number): boolean {
  if (!Array.isArray(rects) || rects.length === 0) return false
  const seen = new Set<string>()
  let total = 0
  for (const r of rects) {
    if (
      ![r.r0, r.c0, r.r1, r.c1].every((v) => Number.isInteger(v)) ||
      r.r0 < 0 ||
      r.c0 < 0 ||
      r.r1 >= rows ||
      r.c1 >= cols ||
      r.r0 > r.r1 ||
      r.c0 > r.c1
    ) {
      return false
    }
    for (let rr = r.r0; rr <= r.r1; rr++) {
      for (let cc = r.c0; cc <= r.c1; cc++) {
        const key = `${rr},${cc}`
        if (seen.has(key)) return false
        seen.add(key)
        total++
      }
    }
  }
  return total === rows * cols
}

export function resolveRects(override: FloorRects | undefined, slotCount: number): FloorRects {
  const { rows, cols } = floorGrid(slotCount)
  return override && tilesGrid(override, rows, cols)
    ? sortRects(override)
    : defaultRects(slotCount)
}

/** Indices flat `i` can merge with — union must be a clean, unobstructed rectangle. */
export function mergeCandidates(rects: FloorRects, i: number): number[] {
  const a = rects[i]
  if (!a) return []
  const out: number[] = []
  rects.forEach((b, j) => {
    if (j === i) return
    const bb = bbox(a, b)
    if (area(bb) !== area(a) + area(b)) return
    const obstructed = rects.some((o, k) => k !== i && k !== j && overlaps(o, bb))
    if (!obstructed) out.push(j)
  })
  return out
}

export function mergeRects(rects: FloorRects, i: number, j: number): FloorRects {
  if (i === j || !rects[i] || !rects[j]) return rects
  if (!mergeCandidates(rects, i).includes(j)) return rects
  const merged = bbox(rects[i], rects[j])
  return sortRects([...rects.filter((_, k) => k !== i && k !== j), merged])
}

export function divideRect(rects: FloorRects, i: number): FloorRects {
  const r = rects[i]
  if (!r || (r.r0 === r.r1 && r.c0 === r.c1)) return rects
  const cells: FloorRects = []
  for (let rr = r.r0; rr <= r.r1; rr++) {
    for (let cc = r.c0; cc <= r.c1; cc++) cells.push({ r0: rr, c0: cc, r1: rr, c1: cc })
  }
  return sortRects([...rects.filter((_, k) => k !== i), ...cells])
}

export interface FloorFlat {
  floor: number
  /** position in the sorted layout, 0-based */
  index: number
  /** flat number on this floor, 1-based — changes when flats merge / divide */
  number: number
  /** e.g. "302" */
  label: string
  rect: FlatRect
  /** base unit slots (row-major) this flat covers */
  slots: number[]
  span: number
  type: Unit['type']
  area_sqm: number
  status: 'occupied' | 'vacant'
  owner_name?: string
  baseUnitIds: string[]
  merged: boolean
  /** other flats this one can be merged with */
  mergeableWith: { index: number; label: string }[]
}

export interface FloorLayout {
  floor: number
  slotCount: number
  grid: FloorGrid
  rects: FloorRects
  flats: FloorFlat[]
  customised: boolean
}

export function computeFloorLayout(
  floor: number,
  /** base units for this floor, already in slot order */
  floorUnits: Unit[],
  override: FloorRects | undefined,
): FloorLayout {
  const slotCount = floorUnits.length
  const grid = floorGrid(slotCount)
  const rects = resolveRects(override, slotCount)

  const flats: FloorFlat[] = rects.map((rect, index) => {
    const slots: number[] = []
    for (let rr = rect.r0; rr <= rect.r1; rr++) {
      for (let cc = rect.c0; cc <= rect.c1; cc++) {
        const slot = rr * grid.cols + cc
        if (slot < slotCount) slots.push(slot)
      }
    }
    const group = slots.map((s) => floorUnits[s]).filter(Boolean)
    const number = index + 1
    return {
      floor,
      index,
      number,
      label: `${floor}${String(number).padStart(2, '0')}`,
      rect,
      slots,
      span: slots.length,
      type: group[0]?.type ?? 'residential',
      area_sqm: Math.round(group.reduce((a, u) => a + (u.area_sqm ?? 0), 0)),
      status: group.some((u) => u.status === 'vacant') ? 'vacant' : 'occupied',
      owner_name: group.length > 1 ? undefined : group[0]?.owner_name,
      baseUnitIds: group.map((u) => u.unit_id),
      merged: group.length > 1,
      mergeableWith: [],
    }
  })

  flats.forEach((flat, i) => {
    flat.mergeableWith = mergeCandidates(rects, i).map((j) => ({
      index: j,
      label: flats[j].label,
    }))
  })

  return {
    floor,
    slotCount,
    grid,
    rects,
    flats,
    customised: !isDefaultRects(rects, slotCount),
  }
}

/** Group a building's flat unit list by floor, preserving slot order. */
export function unitsByFloor(units: Unit[]): Map<number, Unit[]> {
  const m = new Map<number, Unit[]>()
  for (const u of units) {
    if (!m.has(u.floor)) m.set(u.floor, [])
    m.get(u.floor)!.push(u)
  }
  return m
}

export function loadFlatOverrides(): FlatOverrides {
  try {
    const raw = localStorage.getItem(FLAT_OVERRIDES_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    return parsed && typeof parsed === 'object' ? (parsed as FlatOverrides) : {}
  } catch {
    return {}
  }
}

export function saveFlatOverrides(overrides: FlatOverrides): void {
  try {
    localStorage.setItem(FLAT_OVERRIDES_KEY, JSON.stringify(overrides))
  } catch {
    /* storage unavailable — keep working in-memory */
  }
}
