/**
 * Flat (unit) layout on a building floor.
 *
 * A floor is a grid of equal square-ish cells — one per unit in the mock unit
 * table (4 units → a 2×2 grid). Flat numbers, labels and areas are derived from
 * that grid. The layout is read-only: the register is not edited from the viewer.
 */

import type { Unit } from '../types'

export interface FlatRect {
  /** inclusive cell ranges */
  r0: number
  c0: number
  r1: number
  c1: number
}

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

export interface FloorFlat {
  floor: number
  /** position in the layout, 0-based */
  index: number
  /** flat number on this floor, 1-based */
  number: number
  /** e.g. "302" */
  label: string
  rect: FlatRect
  type: Unit['type']
  area_sqm: number
  status: 'occupied' | 'vacant'
  owner_name?: string
  unitId: string
}

export interface FloorLayout {
  floor: number
  slotCount: number
  grid: FloorGrid
  flats: FloorFlat[]
}

export function computeFloorLayout(
  floor: number,
  /** base units for this floor, already in slot order */
  floorUnits: Unit[],
): FloorLayout {
  const slotCount = floorUnits.length
  const grid = floorGrid(slotCount)

  const flats: FloorFlat[] = floorUnits.map((u, index) => {
    const r = Math.floor(index / grid.cols)
    const c = index % grid.cols
    const number = index + 1
    return {
      floor,
      index,
      number,
      label: `${floor}${String(number).padStart(2, '0')}`,
      rect: { r0: r, c0: c, r1: r, c1: c },
      type: u.type,
      area_sqm: Math.round(u.area_sqm ?? 0),
      status: u.status ?? 'occupied',
      owner_name: u.owner_name,
      unitId: u.unit_id,
    }
  })

  return { floor, slotCount, grid, flats }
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
