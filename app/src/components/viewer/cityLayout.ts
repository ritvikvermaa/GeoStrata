/**
 * Street + footpath network for the sector, in scene metres.
 *
 * Everything is a flat rectangle laid on the ground plane. Roads form a grid
 * of avenues + a perimeter ring, with short spurs reaching each building;
 * paths are the sidewalks that flank the avenues plus routes through the park.
 * Kept as plain data so the geometry stays trivial to eyeball against the
 * parcel footprints in mockDb.ts.
 */

export interface Rect {
  cx: number
  cz: number
  w: number
  d: number
  /** in-plane rotation, radians (for diagonal paths) */
  rot?: number
}

export const ROADS: Rect[] = [
  // perimeter ring
  { cx: -49, cz: 0, w: 6, d: 104 },
  { cx: 49, cz: 0, w: 6, d: 104 },
  { cx: 0, cz: -49, w: 104, d: 6 },
  { cx: 0, cz: 49, w: 104, d: 6 },

  // N–S avenues
  { cx: -16, cz: 0, w: 5, d: 98 },
  { cx: 16, cz: 0, w: 5, d: 98 },
  // E–W avenues
  { cx: 0, cz: -16, w: 98, d: 5 },
  { cx: 0, cz: 16, w: 98, d: 5 },

  // building access spurs
  { cx: -32, cz: -18.5, w: 5, d: 8 }, // Meridian Tower 1
  { cx: -19, cz: 0, w: 9, d: 5 }, // Meridian Tower 2
  { cx: 0, cz: -21, w: 5, d: 12 }, // Heritage House
  { cx: 32, cz: -19, w: 5, d: 9 }, // Commercial Plaza
  { cx: -18, cz: 31, w: 9, d: 5 }, // Riverside Podium
  { cx: 0, cz: 22, w: 5, d: 9 }, // Civic Centre
  { cx: 20, cz: 33, w: 8, d: 5 }, // Southgate Residences
]

// sidewalk offset from an avenue centreline (road half-width 2.5 + verge)
const SW = 3.6

export const PATHS: Rect[] = [
  // sidewalks flanking the N–S avenues
  { cx: -16 - SW, cz: 0, w: 1.5, d: 94 },
  { cx: -16 + SW, cz: 0, w: 1.5, d: 94 },
  { cx: 16 - SW, cz: 0, w: 1.5, d: 94 },
  { cx: 16 + SW, cz: 0, w: 1.5, d: 94 },
  // sidewalks flanking the E–W avenues
  { cx: 0, cz: -16 - SW, w: 94, d: 1.5 },
  { cx: 0, cz: -16 + SW, w: 94, d: 1.5 },
  { cx: 0, cz: 16 - SW, w: 94, d: 1.5 },
  { cx: 0, cz: 16 + SW, w: 94, d: 1.5 },

  // park loop + diagonals
  { cx: 0, cz: -8, w: 17, d: 1.4 },
  { cx: 0, cz: 8, w: 17, d: 1.4 },
  { cx: -8, cz: 0, w: 1.4, d: 17 },
  { cx: 8, cz: 0, w: 1.4, d: 17 },
  { cx: 0, cz: 0, w: 1.3, d: 25, rot: Math.PI / 4 },
  { cx: 0, cz: 0, w: 1.3, d: 25, rot: -Math.PI / 4 },

  // building entry walks
  { cx: -28, cz: -18, w: 1.4, d: 8 }, // Meridian Tower 1
  { cx: -19, cz: 5, w: 8, d: 1.4 }, // Meridian Tower 2
  { cx: 32, cz: -20, w: 1.4, d: 8 }, // Commercial Plaza
  { cx: -21, cz: 34, w: 6, d: 1.4 }, // Riverside Podium
  { cx: 32, cz: 10, w: 1.4, d: 8 }, // Plot 42
  { cx: -4, cz: 22, w: 1.4, d: 9 }, // Civic Centre
  { cx: 20, cz: 33, w: 8, d: 1.4 }, // Southgate Residences
]

/* ---------- elevated infrastructure ---------- */

export const FLYOVER_DECK_Y = 5.5

export interface Flyover {
  /** the elevated flat span */
  deck: Rect
  /** ramp approaches: `hi` end meets the deck, `lo` end meets grade — [x, z] */
  ramps: { hi: [number, number]; lo: [number, number] }[]
}

export const FLYOVERS: Flyover[] = [
  {
    // E–W avenue (z = -16) flies over the eastern junction
    deck: { cx: 16, cz: -16, w: 40, d: 5 },
    ramps: [
      { hi: [-4, -16], lo: [-20, -16] },
      { hi: [36, -16], lo: [52, -16] },
    ],
  },
  {
    // N–S avenue (x = -16) flies over the southern junction
    deck: { cx: -16, cz: 12, w: 5, d: 40 },
    ramps: [
      { hi: [-16, -8], lo: [-16, -22] },
      { hi: [-16, 32], lo: [-16, 46] },
    ],
  },
]

export const METRO_DECK_Y = 7

export type MetroMode = 'underground' | 'elevated' | 'surface'
export interface MetroSeg extends Rect {
  mode: MetroMode
}

/** Metro line runs E–W near z = 43: buried at the flanks, up on a viaduct across the middle. */
export const METRO: MetroSeg[] = [
  { cx: -33, cz: 43, w: 26, d: 4, mode: 'underground' },
  { cx: 0, cz: 43, w: 40, d: 4, mode: 'elevated' },
  { cx: 33, cz: 43, w: 26, d: 4, mode: 'underground' },
]

/** tunnel-mouth structures where the line dives underground — [x, z] */
export const METRO_PORTALS: [number, number][] = [
  [-20, 43],
  [20, 43],
]
