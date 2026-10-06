/**
 * Mock world for the pipeline walkthrough (`/pipeline`).
 *
 * This is a self-contained narrative dataset — it does NOT go through the API
 * client. It exists purely to drive the SCENE 4 demo: ingestion sources, AI
 * footprint proposals, the deterministic reconstruction of one focus building,
 * two discrepancy cases, and the ULPIN that gets minted at the end.
 */

import type { Stratum } from '../types'
import { mintUlpin } from '../lib/ulpin'

export type StageId = 'ingest' | 'extract' | 'geometry' | 'review' | 'issue'

export interface StageMeta {
  id: StageId
  n: number
  label: string
  /** timecode from the scene script */
  time: string
  /** how much of this stage is a real interaction vs. a conceptual illustration */
  fidelity: 'live' | 'live + concept' | 'concept'
  /** the scene-script voiceover, verbatim */
  voiceover: string
}

export const STAGES: StageMeta[] = [
  {
    id: 'ingest',
    n: 1,
    label: 'Ingestion',
    time: '1:15',
    fidelity: 'live + concept',
    voiceover:
      'We start by feeding in real spatial data — LiDAR point clouds, drone imagery, GIS layers, floor plans, GNSS/CORS coordinates, elevation models — all fused into one coordinate system.',
  },
  {
    id: 'extract',
    n: 2,
    label: 'AI Extraction & Vertical Delineation',
    time: '1:28',
    fidelity: 'live',
    voiceover:
      "An AI model proposes building footprints and classifications — but it's advisory only. Every output carries a confidence score, and we explain exactly why that score is what it is — not just a number, a reason. The same models then segment each building floor by floor and propose the vertical strata — basements, utility corridors, airspace — that become separate 3D parcels.",
  },
  {
    id: 'geometry',
    n: 3,
    label: 'Deterministic Geometry Engine',
    time: '1:42',
    fidelity: 'live',
    voiceover:
      "The actual boundary math isn't done by AI. It's deterministic — reproducible, auditable geometry that reconstructs each floor as a precise, closed 3D solid.",
  },
  {
    id: 'review',
    n: 4,
    label: 'Topology Validation & Human Review',
    time: '2:00',
    fidelity: 'live',
    voiceover:
      "Here's the core of the system. When reconstructed geometry disagrees with an existing record, we don't silently overwrite it. We flag it, show exactly where and by how much, and route it to a human reviewer — and we distinguish a genuine ownership conflict from a legal restriction, like a utility line legally running under a foundation.",
  },
  {
    id: 'issue',
    n: 5,
    label: 'ULPIN Issuance & 3D Viewer',
    time: '2:30',
    fidelity: 'live',
    voiceover:
      'Once approved, the parcel gets its permanent 3D ULPIN and appears in our interactive 3D viewer — click any unit to inspect it, floor by floor.',
  },
]

/* ------------------------------------------------------------------ Ingestion */

export interface IngestSource {
  id: string
  label: string
  tag: string
  /** short metric shown once the layer has registered */
  detail: string
  /** hue for the layer's render pass */
  color: string
  kind: 'points' | 'raster' | 'vector' | 'plan' | 'control' | 'surface'
}

export const INGEST_SOURCES: IngestSource[] = [
  {
    id: 'lidar',
    label: 'LiDAR point cloud',
    tag: 'LAS 1.4',
    detail: '2.41 M points · 180 pts/m² · aerial + terrestrial merge',
    color: '#2563eb',
    kind: 'points',
  },
  {
    id: 'drone',
    label: 'Drone orthomosaic',
    tag: 'GeoTIFF',
    detail: '3.1 cm/px · 412 tiles · nadir + oblique',
    color: '#f59e0b',
    kind: 'raster',
  },
  {
    id: 'gis',
    label: 'GIS cadastral layer',
    tag: 'GeoPackage',
    detail: '1:1,000 · 38 parcels · last survey 2019',
    color: '#14b8a6',
    kind: 'vector',
  },
  {
    id: 'plans',
    label: 'Municipal floor plans',
    tag: 'PDF → raster',
    detail: '17 sanctioned sheets · georeferenced, 4 GCPs each',
    color: '#8b5cf6',
    kind: 'plan',
  },
  {
    id: 'gnss',
    label: 'GNSS / CORS control',
    tag: 'RINEX 3',
    detail: '6 control points · network-RTK · ±12 mm',
    color: '#ec4899',
    kind: 'control',
  },
  {
    id: 'dem',
    label: 'Elevation model (DEM)',
    tag: 'Cloud-optimised GeoTIFF',
    detail: '0.5 m grid · hydro-flattened',
    color: '#64748b',
    kind: 'surface',
  },
]

export const FUSION_READOUT = {
  crs: 'EPSG:32643 — UTM zone 43N',
  datum: 'WGS 84 (G2139), epoch 2020.0',
  vertical: 'EGM2008 geoid',
  tie: 'CORS-fixed · 6/6 control points held',
  rmse: 'residual RMSE 18 mm (H), 27 mm (V)',
}

/* ---------------------------------------------------------------- Extraction */

export type BuildingClass = 'Residential' | 'Commercial' | 'Mixed-use' | 'Civic'

export interface Extraction {
  id: string
  label: string
  klass: BuildingClass
  confidence: number
  reason: string
  /** simple polygon in the 760×460 stage viewBox */
  polygon: [number, number][]
  /** courtyard / atrium void, if any */
  hole?: [number, number][]
  /** the one we carry forward into reconstruction */
  focus?: boolean
}

export const EXTRACTIONS: Extraction[] = [
  {
    id: 'x-b1',
    label: 'Structure B1',
    klass: 'Residential',
    confidence: 0.94,
    reason: 'clean roof break, all 4 corners resolved from LiDAR + ortho',
    polygon: [
      [70, 70],
      [210, 70],
      [210, 190],
      [70, 190],
    ],
  },
  {
    id: 'x-b2',
    label: 'Structure B2',
    klass: 'Commercial',
    confidence: 0.88,
    reason: 'footprint matches cadastral polygon within 0.3 m',
    polygon: [
      [260, 55],
      [430, 55],
      [430, 150],
      [260, 150],
    ],
  },
  {
    id: 'x-b3',
    label: 'Structure B3',
    klass: 'Mixed-use',
    confidence: 0.61,
    reason: 'ambiguous atrium overlap — courtyard may be a separate parcel',
    focus: true,
    polygon: [
      [300, 215],
      [520, 215],
      [520, 395],
      [300, 395],
    ],
    hole: [
      [372, 278],
      [452, 278],
      [452, 348],
      [372, 348],
    ],
  },
  {
    id: 'x-b4',
    label: 'Structure B4',
    klass: 'Residential',
    confidence: 0.79,
    reason: 'partial occlusion from tree canopy on the north-west edge',
    polygon: [
      [560, 95],
      [690, 95],
      [690, 240],
      [560, 240],
    ],
  },
  {
    id: 'x-b5',
    label: 'Structure B5',
    klass: 'Residential',
    confidence: 0.42,
    reason: 'low point density; likely a temporary / non-permanent structure',
    polygon: [
      [95, 300],
      [185, 300],
      [185, 395],
      [95, 395],
    ],
  },
]

export function confidenceBand(c: number): { label: string; color: string } {
  if (c >= 0.85) return { label: 'high', color: '#10b981' }
  if (c >= 0.6) return { label: 'medium', color: '#eab308' }
  return { label: 'low', color: '#ef4444' }
}

/* ------------------------------------------------------- Deterministic engine */

/**
 * The focus building's true footprint, in metres, origin at the SW corner.
 * A rectangle with a rectangular internal courtyard (the "atrium" the AI was
 * unsure about) — so "closed, watertight solid with a hole" actually means
 * something in the reconstruction.
 */
export const FOCUS_FOOTPRINT = {
  outline: [
    [0, 0],
    [34, 0],
    [34, 26],
    [0, 26],
  ] as [number, number][],
  hole: [
    [12, 9],
    [24, 9],
    [24, 19],
    [12, 19],
  ] as [number, number][],
  floors: 8,
  floorHeight: 3.4,
}

export interface FloorSolid {
  floor: number
  areaSqm: number
  perimeterM: number
  vertices: number
  closed: boolean
  watertight: boolean
  /** deterministic digest — same inputs always produce this */
  digest: string
}

function polyArea(pts: [number, number][]): number {
  let a = 0
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i]
    const [x2, y2] = pts[(i + 1) % pts.length]
    a += x1 * y2 - x2 * y1
  }
  return Math.abs(a) / 2
}

function polyPerimeter(pts: [number, number][]): number {
  let p = 0
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i]
    const [x2, y2] = pts[(i + 1) % pts.length]
    p += Math.hypot(x2 - x1, y2 - y1)
  }
  return p
}

/** tiny stable string hash → 10 hex chars (stands in for a real SHA-256) */
function digest(seed: string): string {
  let h1 = 0x811c9dc5
  let h2 = 0x1000193
  for (let i = 0; i < seed.length; i++) {
    h1 = Math.imul(h1 ^ seed.charCodeAt(i), 0x01000193) >>> 0
    h2 = Math.imul(h2 + seed.charCodeAt(i) + 7, 0x85ebca6b) >>> 0
  }
  return (h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0')).slice(0, 12)
}

/** Reconstruct every floor of the focus building. Pure — no randomness. */
export function reconstructFocus(): { floors: FloorSolid[]; rootDigest: string } {
  const { outline, hole, floors } = FOCUS_FOOTPRINT
  const area = polyArea(outline) - polyArea(hole)
  const perim = polyPerimeter(outline) + polyPerimeter(hole)
  const verts = outline.length + hole.length
  const out: FloorSolid[] = []
  for (let f = 1; f <= floors; f++) {
    out.push({
      floor: f,
      areaSqm: Math.round(area * 10) / 10,
      perimeterM: Math.round(perim * 10) / 10,
      vertices: verts,
      closed: true,
      watertight: true,
      digest: digest(`focus|floor:${f}|a:${area}|p:${perim}|v:${verts}`),
    })
  }
  return { floors: out, rootDigest: digest(`focus|root|${area}|${perim}|${verts}|${floors}`) }
}

/* ------------------------------------------- Vertical delineation (AI, advisory) */

export interface StratumProposal {
  id: string
  /** stratum letter + level, as it will appear in the 3D ULPIN */
  code: string
  stratum: Stratum
  label: string
  /** metres vs. local ground surface */
  zMin: number
  zMax: number
  confidence: number
  /** which model produced it */
  method: string
  reason: string
}

const FLOOR_H = 3.4
const FLOOR_CONF = [0.95, 0.94, 0.93, 0.93, 0.9, 0.9, 0.88, 0.66]
const FLOOR_USE = [
  'retail arcade',
  'retail / F&B',
  'offices',
  'offices',
  'serviced apartments',
  'serviced apartments',
  'serviced apartments',
  'amenity deck',
]
const r1 = (n: number) => Math.round(n * 10) / 10

/**
 * What the vertical-delineation models propose for the focus building's column.
 * Floors come from LiDAR slab / facade-edge segmentation; everything below grade
 * is inferred (LiDAR cannot see through the ground), so its confidence is lower
 * and the reason says so.
 */
export const STRATA_PROPOSALS: StratumProposal[] = [
  {
    id: 'v-air',
    code: 'A01',
    stratum: 'A',
    label: 'Unassigned airspace under the height cap',
    zMin: 27.2,
    zMax: 30,
    confidence: 0.58,
    method: 'Vertical parcel delineation',
    reason:
      'Gap between the roof and the 30 m height cap. No air-rights instrument found in the registry, so it is only a candidate volume — a reviewer decides whether it is worth its own ULPIN.',
  },
  ...Array.from(
    { length: 8 },
    (_, i): StratumProposal => ({
      id: `v-f${i + 1}`,
      code: `F${String(i + 1).padStart(2, '0')}`,
      stratum: 'F',
      label: `Floor ${i + 1} — ${FLOOR_USE[i]}`,
      zMin: r1(i * FLOOR_H),
      zMax: r1((i + 1) * FLOOR_H),
      confidence: FLOOR_CONF[i],
      method: 'Floor segmentation',
      reason:
        i === 7
          ? 'Roof-terrace parapet and plant enclosures blur the top slab edge; slab found at +23.8 m but the amenity-deck boundary is ambiguous.'
          : `Slab edge detected at +${r1(i * FLOOR_H).toFixed(1)} m in the façade point cloud and matched to the sanctioned section drawing (± 40 mm).`,
    }),
  ),
  {
    id: 'v-g',
    code: 'G00',
    stratum: 'G',
    label: 'Ground parcel & building envelope',
    zMin: 0,
    zMax: 27.2,
    confidence: 0.61,
    method: 'Building extraction',
    reason:
      'Footprint carried forward from the extraction step — the atrium overlap keeps this below the high-confidence band.',
  },
  {
    id: 'v-u',
    code: 'U01',
    stratum: 'U',
    label: 'Water-main corridor (400 mm trunk)',
    zMin: -2.5,
    zMax: -1.7,
    confidence: 0.83,
    method: 'Vertical parcel delineation',
    reason:
      'GPR hyperbola at 2.1 m depth agrees with the utility as-built drawing; the corridor cuts under the south-west footing.',
  },
  {
    id: 'v-b1',
    code: 'B01',
    stratum: 'B',
    label: 'Basement −1 — parking',
    zMin: -3.4,
    zMax: 0,
    confidence: 0.71,
    method: 'Vertical parcel delineation',
    reason:
      'LiDAR cannot see below grade. Inferred from the basement ramp in the drone ortho plus the sanctioned basement plan (georeferenced, 4 GCPs).',
  },
]

/* ------------------------------------------------------- Topology validation */

export type TopologyStatus = 'pass' | 'flag' | 'info'

export interface TopologyCheck {
  id: string
  label: string
  rule: string
  /** static outcome — unless linked to a review-queue item, which clears it once resolved */
  status: TopologyStatus
  detail: string
  /** the discrepancy that must be resolved before this check is considered clear */
  linkedDiscrepancy?: string
}

export const TOPOLOGY_CHECKS: TopologyCheck[] = [
  {
    id: 't-watertight',
    label: 'Closed, watertight solids',
    rule: 'Every volume is a closed 2-manifold with no open edges.',
    status: 'pass',
    detail: '10/10 solids closed (8 floors, envelope, basement).',
  },
  {
    id: 't-rings',
    label: 'Valid rings, no self-intersection',
    rule: 'Footprint rings are simple and correctly wound; the atrium hole lies inside the outline.',
    status: 'pass',
    detail: 'Outline + atrium void valid on all floors.',
  },
  {
    id: 't-stack',
    label: 'Floors stack without gaps or overlaps',
    rule: 'Each slab’s top face coincides with the next floor’s bottom face (5 mm tolerance).',
    status: 'pass',
    detail: 'Max vertical seam 2 mm across 7 floor joints.',
  },
  {
    id: 't-contain',
    label: 'Correct nesting: unit ⊂ floor ⊂ building ⊂ column',
    rule: 'No child volume escapes its parent’s footprint or vertical extent.',
    status: 'pass',
    detail: 'All units contained; basement footprint inside the plot boundary.',
  },
  {
    id: 't-column',
    label: 'No overlap between separately-owned volumes',
    rule: 'Two parcels may only share space where a registered right (easement, servitude) says so.',
    status: 'flag',
    detail:
      'Water-main corridor U01 intersects the south-west footing by 4.4 m² — needs an easement record.',
    linkedDiscrepancy: 'd-utility',
  },
  {
    id: 't-adjoin',
    label: 'No double claims along shared boundaries',
    rule: 'Reconstructed faces must agree with the recorded boundary of every neighbouring parcel.',
    status: 'flag',
    detail: 'Eastern face sits 0.82 m over the 2019 line — also claimed by the neighbouring parcel.',
    linkedDiscrepancy: 'd-east-edge',
  },
  {
    id: 't-datum',
    label: 'One vertical datum across every stratum',
    rule: 'All z-values reference EGM2008 via the DEM, so basement and roof share one datum.',
    status: 'pass',
    detail: 'Residual 27 mm (V) — within budget.',
  },
  {
    id: 't-air',
    label: 'Airspace accounted for',
    rule: 'Space between the roof and the height cap is either its own volume or explicitly unassigned.',
    status: 'info',
    detail: '2.8 m band (27.2–30 m) left unassigned — no air-rights instrument on record.',
  },
]

/* --------------------------------------------------------- Discrepancy cases */

export type DiscrepancyKind = 'ownership-conflict' | 'legal-restriction'
export type ReviewOutcome = 'pending' | 'approved' | 'corrected'

export interface Discrepancy {
  id: string
  title: string
  kind: DiscrepancyKind
  /** where, in plain words */
  location: string
  /** measured disagreement */
  delta: string
  overlapSqm: number
  /** the recorded polygon and the reconstructed polygon, in a 0..400 local box */
  recorded: [number, number][]
  reconstructed: [number, number][]
  /** the red delta region between them */
  deltaRegion: [number, number][]
  /** for the utility case: the corridor that legally crosses the plot */
  corridor?: [number, number][]
  explanation: string
  evidence: { label: string; value: string }[]
  /** what the reviewer is being asked to do */
  ask: string
  /** button label that resolves it the "right" way for the demo */
  resolveLabel: string
  resolvedNote: string
}

const REC_OUTLINE: [number, number][] = [
  [40, 40],
  [300, 40],
  [300, 300],
  [40, 300],
]

export const DISCREPANCIES: Discrepancy[] = [
  {
    id: 'd-east-edge',
    title: 'Eastern boundary offset',
    kind: 'ownership-conflict',
    location: 'Eastern edge, full height — adjoining parcel UL3D-DEL-114-118-G00-Y',
    delta: '0.82 m outward vs. the 2019 cadastral record',
    overlapSqm: 21.3,
    recorded: REC_OUTLINE,
    reconstructed: [
      [40, 40],
      [326, 40],
      [326, 300],
      [40, 300],
    ],
    deltaRegion: [
      [300, 40],
      [326, 40],
      [326, 300],
      [300, 300],
    ],
    explanation:
      'The reconstructed wall sits 0.82 m east of the recorded line for the full façade. That strip is also claimed by the neighbouring parcel — two owners, one piece of ground. This is a genuine ownership conflict: it must not be auto-merged.',
    evidence: [
      { label: 'Reconstructed geometry', value: 'RMSE 18 mm · watertight · 8/8 floors agree' },
      { label: 'Cadastral record', value: 'Survey 2019 · plane-table · declared ±0.30 m' },
      { label: 'Neighbour title', value: 'UL3D-DEL-114-118-G00-Y · deed boundary coincident with 2019 line' },
      { label: 'Aerial check', value: '2024 ortho supports the reconstructed wall position' },
    ],
    ask: 'Confirm the conflict and route to the Survey & Settlement officer for adjudication. No boundary is written until it is resolved.',
    resolveLabel: 'Confirm conflict · route to officer',
    resolvedNote: 'Flagged as ownership conflict. Boundary frozen; case SS-2026-0731 opened with the neighbouring parcel joined.',
  },
  {
    id: 'd-utility',
    title: 'Water main under the south-west corner',
    kind: 'legal-restriction',
    location: 'South-west corner foundation — 400 mm ductile-iron trunk main, 2.1 m depth',
    delta: 'Corridor clips 4.4 m² of the foundation footprint',
    overlapSqm: 4.4,
    recorded: REC_OUTLINE,
    reconstructed: REC_OUTLINE,
    deltaRegion: [
      [40, 232],
      [128, 232],
      [128, 300],
      [40, 300],
    ],
    corridor: [
      [16, 210],
      [150, 300],
      [110, 340],
      [-8, 250],
    ],
    explanation:
      'The reconstruction detects a subsurface utility corridor crossing under the foundation. But this is a registered easement — the water authority has a legal right of way here. It is a restriction on the parcel, not a competing claim. It gets recorded as an encumbrance, not raised as a dispute.',
    evidence: [
      { label: 'Easement instrument', value: 'EAS-DEL-2004-2291 · Delhi Jal Board · perpetual, registered' },
      { label: 'Utility survey', value: 'GPR + as-built · main confirmed at 2.1 m, offset 0.0 m' },
      { label: 'Building sanction', value: 'Sanctioned plan already notes the servitude on the SW footing' },
      { label: 'Ownership', value: 'Single owner · no competing claim on the surface parcel' },
    ],
    ask: 'Record the easement as a restriction on the parcel and attach the instrument reference. Do not open a dispute.',
    resolveLabel: 'Record as restriction · attach easement',
    resolvedNote: 'Recorded as encumbrance "utility-easement-sw-corner (EAS-DEL-2004-2291)". No dispute raised.',
  },
]

/* ---------------------------------------------------------------- Issuance */

export const ISSUED_PARCEL = {
  ulpin: mintUlpin({ city: 'DEL', zone: '114', plot: 116, stratum: 'G', level: 0 }),
  legacyUlpin: 'ULP-DEL-114-116',
  display_name: 'Rajpath Sector — Block B3, Mixed-use',
  address: '14 Sansad Marg service lane, New Delhi',
  klass: 'Mixed-use' as BuildingClass,
  owner: 'Rajpath Block B Owners’ Association',
  owner_id: 'own-B3-021',
  centroid: { lat: 28.6147, lon: 77.2071 },
  crs: FUSION_READOUT.crs,
  floors: FOCUS_FOOTPRINT.floors,
  volumeSqm: 764.0,
  rights: ['ownership', 'lease', 'commercial-use', 'strata-subdivision'],
  restrictions: [
    'utility-easement-sw-corner (EAS-DEL-2004-2291)',
    'height-cap-30m',
  ],
  notes: [
    'Eastern boundary held pending case SS-2026-0731.',
    'Class "Mixed-use" proposed by model at 0.61 — confirmed by reviewer against sanctioned use.',
  ],
  issuedAt: '2026-09-04T11:20:00+05:30',
}

/** the other volumes issued in the same column, each with its own 3D ULPIN */
export const ISSUED_VOLUMES: { stratum: Stratum; label: string; extent: string; ulpin: string }[] = [
  {
    stratum: 'B',
    label: 'Basement level −1 — parking',
    extent: '−3.4 → 0 m',
    ulpin: mintUlpin({ city: 'DEL', zone: '114', plot: 116, stratum: 'B', level: 1 }),
  },
  {
    stratum: 'U',
    label: 'Water-main easement corridor',
    extent: '−2.5 → −1.7 m',
    ulpin: mintUlpin({ city: 'DEL', zone: '114', plot: 116, stratum: 'U', level: 1 }),
  },
]

export const ISSUED_FLOORS = [
  { floor: 1, use: 'Retail arcade', units: 6, areaSqm: 764 },
  { floor: 2, use: 'Retail / F&B', units: 5, areaSqm: 764 },
  { floor: 3, use: 'Offices', units: 4, areaSqm: 764 },
  { floor: 4, use: 'Offices', units: 4, areaSqm: 764 },
  { floor: 5, use: 'Serviced apartments', units: 8, areaSqm: 764 },
  { floor: 6, use: 'Serviced apartments', units: 8, areaSqm: 764 },
  { floor: 7, use: 'Serviced apartments', units: 8, areaSqm: 764 },
  { floor: 8, use: 'Amenity deck', units: 2, areaSqm: 764 },
]
