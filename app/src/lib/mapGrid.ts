/**
 * The 2D map is a plain, uniform grid of equal-sized square tiles laid over the
 * sector — it deliberately shows nothing about the 3D model inside. Clicking any
 * tile opens the full 3D sector viewer.
 *
 * Tiles are generated in the 3D viewer's scene-metre space (so the grid lines up
 * with the model if we ever want to focus per-tile later) and projected to
 * lat/lon for Leaflet.
 */

export const SECTOR_ORIGIN = { lat: 28.6135, lon: 77.2098 }

const M_PER_DEG_LAT = 111_320
const M_PER_DEG_LON = M_PER_DEG_LAT * Math.cos((SECTOR_ORIGIN.lat * Math.PI) / 180)

export type LatLng = [number, number]

/** Scene metres → [lat, lon]. +x → east, +z → south. */
export function sceneToLatLng(x: number, z: number): LatLng {
  return [
    SECTOR_ORIGIN.lat - z / M_PER_DEG_LAT,
    SECTOR_ORIGIN.lon + x / M_PER_DEG_LON,
  ]
}

/** grid dimensions */
export const GRID_N = 8
export const CELL_M = 20
const HALF = (GRID_N * CELL_M) / 2

export interface GridTile {
  id: string
  /** [SW, NE] corners for a Leaflet Rectangle */
  bounds: [LatLng, LatLng]
}

const COLS = 'ABCDEFGHJKLMNP'

export const GRID_TILES: GridTile[] = (() => {
  const tiles: GridTile[] = []
  for (let row = 0; row < GRID_N; row++) {
    for (let col = 0; col < GRID_N; col++) {
      const x0 = -HALF + col * CELL_M
      const z0 = -HALF + row * CELL_M
      tiles.push({
        id: `${COLS[col]}${row + 1}`,
        bounds: [
          sceneToLatLng(x0, z0 + CELL_M), // SW (south = +z, west = min x)
          sceneToLatLng(x0 + CELL_M, z0), // NE
        ],
      })
    }
  }
  return tiles
})()

/** Outer extent of the grid, for centring the map. */
export const SECTOR_BOUNDS: [LatLng, LatLng] = [
  sceneToLatLng(-HALF, HALF),
  sceneToLatLng(HALF, -HALF),
]

export const SECTOR_CENTER: LatLng = [
  (SECTOR_BOUNDS[0][0] + SECTOR_BOUNDS[1][0]) / 2,
  (SECTOR_BOUNDS[0][1] + SECTOR_BOUNDS[1][1]) / 2,
]
