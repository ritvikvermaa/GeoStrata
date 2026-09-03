import { METRO, METRO_DECK_Y, METRO_PORTALS, type MetroSeg } from './cityLayout'

interface Props {
  accent: string
  selected: boolean
  onSelect: () => void
  onHover: (hovering: boolean) => void
}

const GUIDEWAY = '#8b93a0'
const PIER = '#aeb5bd'
const CONCRETE = '#9aa2ac'
const TUNNEL = '#586475'
const RAIL = '#b9c1cb'
const TRAIN = '#e6ebf0'
const TRENCH_DEPTH = 3.6

function Piers({ x0, x1, z, top }: { x0: number; x1: number; z: number; top: number }) {
  const span = x1 - x0 - 4
  const n = Math.max(1, Math.round(span / 11))
  return (
    <>
      {Array.from({ length: n + 1 }, (_, i) => (
        <mesh key={i} position={[x0 + 2 + (span * i) / n, top / 2, z]} castShadow>
          <boxGeometry args={[1.5, top, 1.8]} />
          <meshStandardMaterial color={PIER} roughness={0.95} />
        </mesh>
      ))}
    </>
  )
}

/** Open cutting: floor, side + end walls, rails and a train, all below grade. */
function Trench({ seg, guideway }: { seg: MetroSeg; guideway: string }) {
  const y0 = -TRENCH_DEPTH
  const toCentre = seg.cx < 0 ? 1 : -1
  const closedX = seg.cx - (toCentre * seg.w) / 2
  const openX = seg.cx + (toCentre * seg.w) / 2
  const halfD = seg.d / 2 - 0.15

  return (
    <group>
      <mesh position={[seg.cx, y0 + 0.1, seg.cz]} receiveShadow>
        <boxGeometry args={[seg.w, 0.2, seg.d]} />
        <meshStandardMaterial color="#3f4753" roughness={1} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[seg.cx, y0 / 2 + 0.2, seg.cz + s * halfD]} receiveShadow>
          <boxGeometry args={[seg.w, TRENCH_DEPTH + 0.6, 0.3]} />
          <meshStandardMaterial color={CONCRETE} roughness={0.95} />
        </mesh>
      ))}
      <mesh position={[closedX, y0 / 2 + 0.2, seg.cz]}>
        <boxGeometry args={[0.3, TRENCH_DEPTH + 0.6, seg.d]} />
        <meshStandardMaterial color={CONCRETE} roughness={0.95} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[seg.cx, y0 + 0.4, seg.cz + s * 0.9]}>
          <boxGeometry args={[seg.w * 0.98, 0.12, 0.14]} />
          <meshStandardMaterial color={guideway} metalness={0.35} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[openX - toCentre * 11, y0 + 1.7, seg.cz]} castShadow>
        <boxGeometry args={[17, 2.9, seg.d * 0.72]} />
        <meshStandardMaterial color={TRAIN} roughness={0.45} metalness={0.1} />
      </mesh>
    </group>
  )
}

function Segment({ seg, guideway }: { seg: MetroSeg; guideway: string }) {
  const x0 = seg.cx - seg.w / 2
  const x1 = seg.cx + seg.w / 2

  if (seg.mode === 'elevated') {
    const deckThick = 1.1
    return (
      <>
        <mesh position={[seg.cx, METRO_DECK_Y, seg.cz]} castShadow receiveShadow>
          <boxGeometry args={[seg.w, deckThick, seg.d]} />
          <meshStandardMaterial color={guideway} roughness={0.8} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[seg.cx, METRO_DECK_Y + 0.5, seg.cz + s * (seg.d / 2 - 0.2)]}>
            <boxGeometry args={[seg.w, 0.5, 0.25]} />
            <meshStandardMaterial color={RAIL} roughness={0.8} />
          </mesh>
        ))}
        <Piers x0={x0} x1={x1} z={seg.cz} top={METRO_DECK_Y - deckThick / 2} />
        {/* station box + canopy */}
        <mesh position={[seg.cx, METRO_DECK_Y + 1.6, seg.cz]} castShadow>
          <boxGeometry args={[16, 3, seg.d + 3]} />
          <meshStandardMaterial color="#dfe3e8" roughness={0.7} transparent opacity={0.55} />
        </mesh>
        <mesh position={[seg.cx, METRO_DECK_Y + 3.4, seg.cz]} castShadow>
          <boxGeometry args={[18, 0.4, seg.d + 5]} />
          <meshStandardMaterial color={RAIL} roughness={0.8} />
        </mesh>
      </>
    )
  }

  if (seg.mode === 'underground') {
    return <Trench seg={seg} guideway={guideway} />
  }

  return (
    <mesh position={[seg.cx, 0.22, seg.cz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[seg.w, seg.d]} />
      <meshStandardMaterial color={guideway} roughness={0.9} />
    </mesh>
  )
}

/** Sloped guideway linking a tunnel portal up to the elevated deck. */
function Transition({ x, z, toCentre }: { x: number; z: number; toCentre: number }) {
  const run = 8
  const rise = METRO_DECK_Y
  const len = Math.hypot(run, rise)
  const mid: [number, number, number] = [x + (toCentre * run) / 2, rise / 2 - 0.5, z]
  const pitch = Math.atan2(rise, run) * (toCentre > 0 ? 1 : -1)
  return (
    <mesh position={mid} rotation={[0, 0, pitch]} castShadow receiveShadow>
      <boxGeometry args={[len, 1, 4]} />
      <meshStandardMaterial color={GUIDEWAY} roughness={0.8} />
    </mesh>
  )
}

/**
 * The metro line: an open cutting with a train at the flanks, an elevated viaduct
 * and station across the middle, tunnel portals + ramps at the transitions.
 * Selectable as the Metro Line parcel.
 */
export default function MetroLine({ accent, selected, onSelect, onHover }: Props) {
  const guideway = selected ? accent : GUIDEWAY

  return (
    <group
      onClick={(e) => {
        e.stopPropagation()
        onSelect()
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        onHover(true)
      }}
      onPointerOut={(e) => {
        e.stopPropagation()
        onHover(false)
      }}
    >
      {METRO.map((seg, i) => (
        <Segment key={i} seg={seg} guideway={guideway} />
      ))}

      {METRO_PORTALS.map(([x, z], i) => (
        <group key={i}>
          <mesh position={[x, 1.6, z]} castShadow>
            <boxGeometry args={[2.5, 5, 8]} />
            <meshStandardMaterial color={TUNNEL} roughness={0.95} />
          </mesh>
          <Transition x={x} z={z} toCentre={x < 0 ? 1 : -1} />
        </group>
      ))}
    </group>
  )
}
