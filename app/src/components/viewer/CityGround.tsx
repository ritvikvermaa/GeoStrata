import { ROADS, FLYOVERS, FLYOVER_DECK_Y, type Rect, type Flyover } from './cityLayout'

interface Props {
  road: string
  accent: string
  selected: boolean
  dimmed: boolean
  /** see-through mode — roads fade so the subsurface shows through */
  xray?: boolean
  onSelect: () => void
  onHover: (hovering: boolean) => void
}

const DECK = '#c7cdd4'
const PIER = '#aeb5bd'
const GRADE_Y = 0.3

function Pillars({ deck, top }: { deck: Rect; top: number }) {
  const horizontal = deck.w >= deck.d
  const span = (horizontal ? deck.w : deck.d) - 6
  const n = Math.max(1, Math.round(span / 12))
  return (
    <>
      {Array.from({ length: n + 1 }, (_, i) => {
        const t = -span / 2 + (span * i) / n
        return (
          <mesh
            key={i}
            position={[deck.cx + (horizontal ? t : 0), top / 2, deck.cz + (horizontal ? 0 : t)]}
            castShadow
          >
            <boxGeometry args={[1.6, top, 1.6]} />
            <meshStandardMaterial color={PIER} roughness={0.95} />
          </mesh>
        )
      })}
    </>
  )
}

function Ramp({
  hi,
  lo,
  width,
  color,
}: {
  hi: [number, number]
  lo: [number, number]
  width: number
  color: string
}) {
  const rise = FLYOVER_DECK_Y - GRADE_Y
  const alongX = Math.abs(hi[0] - lo[0]) >= Math.abs(hi[1] - lo[1])
  const run = alongX ? Math.abs(hi[0] - lo[0]) : Math.abs(hi[1] - lo[1])
  const len = Math.hypot(run, rise)
  const mid: [number, number, number] = [
    (hi[0] + lo[0]) / 2,
    (FLYOVER_DECK_Y + GRADE_Y) / 2,
    (hi[1] + lo[1]) / 2,
  ]
  const pitch = Math.atan2(rise, run)
  const rotation: [number, number, number] = alongX
    ? [0, 0, hi[0] > lo[0] ? pitch : -pitch]
    : [hi[1] > lo[1] ? -pitch : pitch, 0, 0]
  const args: [number, number, number] = alongX ? [len, 0.7, width] : [width, 0.7, len]
  return (
    <mesh position={mid} rotation={rotation} castShadow receiveShadow>
      <boxGeometry args={args} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  )
}

function FlyoverPart({ fo }: { fo: Flyover }) {
  return (
    <>
      <mesh position={[fo.deck.cx, FLYOVER_DECK_Y, fo.deck.cz]} castShadow receiveShadow>
        <boxGeometry args={[fo.deck.w, 0.7, fo.deck.d]} />
        <meshStandardMaterial color={DECK} roughness={0.85} />
      </mesh>
      <Pillars deck={fo.deck} top={FLYOVER_DECK_Y - 0.35} />
      {fo.ramps.map((r, i) => (
        <Ramp key={i} hi={r.hi} lo={r.lo} width={fo.deck.w >= fo.deck.d ? fo.deck.d : fo.deck.w} color={DECK} />
      ))}
    </>
  )
}

/**
 * Street network + flyovers, selectable as one layer (the Sector Street Network).
 * Clicking any road strip, deck or ramp selects the whole network.
 */
export default function CityGround({
  road,
  accent,
  selected,
  dimmed,
  xray = false,
  onSelect,
  onHover,
}: Props) {
  const color = selected ? accent : road
  const opacity = dimmed ? 0.28 : xray ? 0.3 : 1

  return (
    // in x-ray mode the street layer goes inert so clicks reach the volumes beneath it
    <group
      onClick={
        xray
          ? undefined
          : (e) => {
              e.stopPropagation()
              onSelect()
            }
      }
      onPointerOver={
        xray
          ? undefined
          : (e) => {
              e.stopPropagation()
              onHover(true)
            }
      }
      onPointerOut={
        xray
          ? undefined
          : (e) => {
              e.stopPropagation()
              onHover(false)
            }
      }
    >
      {ROADS.map((r: Rect, i) => (
        <mesh
          key={`road-${i}`}
          position={[r.cx, 0.15, r.cz]}
          rotation={[-Math.PI / 2, 0, r.rot ?? 0]}
          receiveShadow
        >
          <planeGeometry args={[r.w, r.d]} />
          <meshStandardMaterial
            color={color}
            roughness={0.98}
            metalness={0}
            transparent={dimmed || xray}
            opacity={opacity}
            depthWrite={!xray}
          />
        </mesh>
      ))}

      {FLYOVERS.map((fo, i) => (
        <FlyoverPart key={`flyover-${i}`} fo={fo} />
      ))}
    </group>
  )
}
