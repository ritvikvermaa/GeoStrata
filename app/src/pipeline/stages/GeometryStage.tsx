import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Edges, OrbitControls } from '@react-three/drei'
import { ExtrudeGeometry, Shape, type Mesh } from 'three'
import { FOCUS_FOOTPRINT, reconstructFocus } from '../pipelineData'
import { IconCheck, IconCpu, IconRefresh } from '../../lib/icons'

const CX = 17
const CZ = 13
const STEP_MS = 620

function useFocusShape() {
  return useMemo(() => {
    const s = new Shape()
    const o = FOCUS_FOOTPRINT.outline
    o.forEach((p, i) => (i ? s.lineTo(p[0] - CX, p[1] - CZ) : s.moveTo(p[0] - CX, p[1] - CZ)))
    s.closePath()
    const hole = new Shape()
    const hp = FOCUS_FOOTPRINT.hole
    hp.forEach((p, i) => (i ? hole.lineTo(p[0] - CX, p[1] - CZ) : hole.moveTo(p[0] - CX, p[1] - CZ)))
    hole.closePath()
    s.holes.push(hole)
    return s
  }, [])
}

function Floor({
  shape,
  index,
  built,
}: {
  shape: Shape
  index: number
  built: boolean
}) {
  const ref = useRef<Mesh>(null)
  const geom = useMemo(() => {
    const g = new ExtrudeGeometry(shape, {
      depth: FOCUS_FOOTPRINT.floorHeight * 0.86,
      bevelEnabled: false,
    })
    g.rotateX(-Math.PI / 2)
    return g
  }, [shape])

  useFrame(() => {
    const m = ref.current
    if (!m) return
    const target = built ? 1 : 0
    m.scale.y += (target - m.scale.y) * 0.18
    const mat = m.material as { opacity: number }
    mat.opacity += ((built ? 0.5 : 0) - mat.opacity) * 0.18
  })

  const y = index * FOCUS_FOOTPRINT.floorHeight + 0.06
  return (
    <mesh ref={ref} geometry={geom} position={[0, y, 0]} scale={[1, 0.001, 1]}>
      <meshStandardMaterial
        color="#3b82f6"
        transparent
        opacity={0}
        depthWrite={false}
        roughness={0.15}
      />
      <Edges threshold={15}>
        <lineBasicMaterial color="#2563eb" transparent opacity={built ? 0.9 : 0.001} />
      </Edges>
    </mesh>
  )
}

function Scene({ builtFloors }: { builtFloors: number }) {
  const shape = useFocusShape()
  const groupPad = FOCUS_FOOTPRINT.floors * FOCUS_FOOTPRINT.floorHeight
  const slabGeom = useMemo(() => {
    const g = new ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false })
    g.rotateX(-Math.PI / 2)
    return g
  }, [shape])

  return (
    <>
      <color attach="background" args={['#eef2f7']} />
      <hemisphereLight intensity={0.9} color="#ffffff" groundColor="#dbe2ea" />
      <directionalLight position={[40, 60, 30]} intensity={1.1} />

      {/* ground + footprint outline */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial color="#dbe2ea" roughness={1} />
      </mesh>
      <gridHelper args={[120, 40, '#c2cdd9', '#c2cdd9']} position={[0, 0.01, 0]} />
      <mesh geometry={slabGeom} position={[0, 0, 0]}>
        <meshStandardMaterial color="#94a3b8" transparent opacity={0.5} />
        <Edges threshold={15}>
          <lineBasicMaterial color="#2563eb" />
        </Edges>
      </mesh>

      {Array.from({ length: FOCUS_FOOTPRINT.floors }, (_, i) => (
        <Floor key={i} shape={shape} index={i} built={i < builtFloors} />
      ))}

      <OrbitControls
        makeDefault
        enableDamping
        autoRotate
        autoRotateSpeed={0.6}
        target={[0, groupPad * 0.4, 0]}
        minDistance={30}
        maxDistance={140}
        maxPolarAngle={Math.PI / 2.05}
      />
    </>
  )
}

export default function GeometryStage() {
  const { floors, rootDigest } = useMemo(() => reconstructFocus(), [])
  const [runId, setRunId] = useState(0)
  const [builtFloors, setBuiltFloors] = useState(0)

  useEffect(() => {
    setBuiltFloors(0)
    const timers = floors.map((_, i) =>
      setTimeout(() => setBuiltFloors(i + 1), (i + 1) * STEP_MS),
    )
    return () => timers.forEach(clearTimeout)
  }, [runId, floors])

  const done = builtFloors >= floors.length
  const current = floors[Math.min(builtFloors, floors.length) - 1] ?? null

  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:flex-row lg:p-6">
      <div className="relative min-h-[300px] flex-1 overflow-hidden rounded-lg border border-border">
        <Canvas dpr={[1, 2]} camera={{ position: [46, 40, 52], fov: 45 }}>
          <Suspense fallback={null}>
            <Scene builtFloors={builtFloors} />
          </Suspense>
        </Canvas>
        <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5 rounded-md border border-border bg-surface/90 px-2.5 py-1 text-[11px] font-medium text-fg backdrop-blur">
          <IconCpu className="h-3.5 w-3.5 text-accent" />
          Deterministic geometry engine — no model in this step
        </div>
      </div>

      {/* readout */}
      <div className="flex w-full shrink-0 flex-col gap-3 lg:w-[340px]">
        <div className="rounded-lg border border-border bg-surface p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Reconstruction log</h2>
            <button
              type="button"
              onClick={() => setRunId((n) => n + 1)}
              className="flex items-center gap-1 text-xs font-medium text-accent hover:underline"
            >
              <IconRefresh className="h-3.5 w-3.5" />
              Re-run engine
            </button>
          </div>

          <p className="mt-1 text-xs text-muted">
            Block B3 · rectangle with an internal courtyard · {FOCUS_FOOTPRINT.floors} floors
          </p>

          <div className="mt-3 max-h-[220px] space-y-1 overflow-y-auto font-mono text-[11px]">
            {floors.slice(0, builtFloors).map((f) => (
              <div
                key={f.floor}
                className="flex items-center gap-1.5 rounded-sm bg-surface-2 px-2 py-1"
              >
                <IconCheck className="h-3 w-3 shrink-0 text-success" />
                <span className="text-muted">floor {String(f.floor).padStart(2, '0')}/{FOCUS_FOOTPRINT.floors}</span>
                <span>· {f.areaSqm} m²</span>
                <span>· {f.vertices}v</span>
                <span className="ml-auto text-accent">{f.digest.slice(0, 8)}</span>
              </div>
            ))}
            {!builtFloors && <p className="text-muted">slicing floors…</p>}
          </div>
        </div>

        {current && (
          <div className="rounded-lg border border-border bg-surface p-4 text-sm">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
              Floor {current.floor} solid
            </p>
            <dl className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
              <Stat k="Plan area" v={`${current.areaSqm} m²`} />
              <Stat k="Perimeter" v={`${current.perimeterM} m`} />
              <Stat k="Vertices" v={`${current.vertices}`} />
              <Stat k="Ring" v="outer + 1 hole" />
              <Stat k="Closed" v={current.closed ? '✓' : '✗'} good={current.closed} />
              <Stat k="Watertight" v={current.watertight ? '✓' : '✗'} good={current.watertight} />
            </dl>
          </div>
        )}

        <div
          className={`rounded-lg border p-3 text-xs transition-colors ${
            done ? 'border-success/50 bg-success/5' : 'border-border bg-surface'
          }`}
        >
          <div className="flex items-center gap-1.5 font-semibold">
            {done && <IconCheck className="h-4 w-4 text-success" />}
            {done ? 'Solid reconstructed & sealed' : 'Reconstructing…'}
          </div>
          <p className="mt-1 font-mono text-[11px] text-muted">
            root digest {rootDigest}
          </p>
          <p className="mt-1 text-muted">
            Same inputs → same digests, every run. Reproducible and auditable.
          </p>
        </div>
      </div>
    </div>
  )
}

function Stat({ k, v, good }: { k: string; v: string; good?: boolean }) {
  return (
    <div className="flex justify-between gap-2">
      <dt className="text-muted">{k}</dt>
      <dd className={`font-mono ${good ? 'text-success' : ''}`}>{v}</dd>
    </div>
  )
}
