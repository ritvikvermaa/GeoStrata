import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Canvas, useFrame } from '@react-three/fiber'
import { Edges, OrbitControls } from '@react-three/drei'
import { ExtrudeGeometry, Shape, type Group } from 'three'
import { usePipeline } from '../pipelineStore'
import {
  FOCUS_FOOTPRINT,
  ISSUED_FLOORS,
  ISSUED_PARCEL,
  ISSUED_VOLUMES,
} from '../pipelineData'
import { mintUlpin } from '../../lib/ulpin'
import UlpinAnatomy from '../../components/UlpinAnatomy'
import {
  IconArrowRight,
  IconBuilding,
  IconCheck,
  IconShield,
  IconUser,
} from '../../lib/icons'

const CX = 17
const CZ = 13
const MINT_STEPS = [
  'Writing sealed geometry to the parcel store',
  'Allocating permanent 3D ULPINs (parcel, floors, basement, easement)',
  'Linking legacy record ULP-DEL-114-116',
  'Publishing to the 3D viewer',
]

function useFocusShape() {
  return useMemo(() => {
    const s = new Shape()
    FOCUS_FOOTPRINT.outline.forEach((p, i) =>
      i ? s.lineTo(p[0] - CX, p[1] - CZ) : s.moveTo(p[0] - CX, p[1] - CZ),
    )
    s.closePath()
    const hole = new Shape()
    FOCUS_FOOTPRINT.hole.forEach((p, i) =>
      i ? hole.lineTo(p[0] - CX, p[1] - CZ) : hole.moveTo(p[0] - CX, p[1] - CZ),
    )
    hole.closePath()
    s.holes.push(hole)
    return s
  }, [])
}

function Building({
  onPickBuilding,
  onPickFloor,
  activeFloor,
  buildingActive,
}: {
  onPickBuilding: () => void
  onPickFloor: (f: number) => void
  activeFloor: number | null
  buildingActive: boolean
}) {
  const shape = useFocusShape()
  const group = useRef<Group>(null)
  const floorGeom = useMemo(() => {
    const g = new ExtrudeGeometry(shape, {
      depth: FOCUS_FOOTPRINT.floorHeight * 0.86,
      bevelEnabled: false,
    })
    g.rotateX(-Math.PI / 2)
    return g
  }, [shape])

  useFrame((_, dt) => {
    if (group.current) group.current.rotation.y += dt * 0.12
  })

  return (
    <group ref={group}>
      {Array.from({ length: FOCUS_FOOTPRINT.floors }, (_, i) => {
        const f = i + 1
        const isActive = activeFloor === f || (buildingActive && activeFloor === null)
        return (
          <mesh
            key={i}
            geometry={floorGeom}
            position={[0, i * FOCUS_FOOTPRINT.floorHeight + 0.12, 0]}
            onClick={(e) => {
              e.stopPropagation()
              onPickFloor(f)
            }}
            onPointerOver={(e) => {
              e.stopPropagation()
              document.body.style.cursor = 'pointer'
            }}
            onPointerOut={() => {
              document.body.style.cursor = ''
            }}
          >
            <meshStandardMaterial
              color="#3b82f6"
              transparent
              opacity={isActive ? 0.66 : 0.42}
              emissive={isActive ? '#2563eb' : '#000000'}
              emissiveIntensity={isActive ? 0.3 : 0}
              depthWrite={false}
              roughness={0.15}
            />
            <Edges threshold={15}>
              <lineBasicMaterial color="#2563eb" transparent opacity={0.7} />
            </Edges>
          </mesh>
        )
      })}
      {/* footprint slab — click selects the whole parcel */}
      <mesh
        position={[0, 0.06, 0]}
        onClick={(e) => {
          e.stopPropagation()
          onPickBuilding()
        }}
      >
        <boxGeometry args={[40, 0.12, 32]} />
        <meshStandardMaterial color="#94a3b8" transparent opacity={0.35} />
      </mesh>
    </group>
  )
}

function Viewer({
  onPickBuilding,
  onPickFloor,
  activeFloor,
  buildingActive,
}: {
  onPickBuilding: () => void
  onPickFloor: (f: number) => void
  activeFloor: number | null
  buildingActive: boolean
}) {
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [44, 38, 50], fov: 45 }}>
      <Suspense fallback={null}>
        <color attach="background" args={['#eef2f7']} />
        <hemisphereLight intensity={0.9} color="#ffffff" groundColor="#dbe2ea" />
        <directionalLight position={[40, 60, 30]} intensity={1.1} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[140, 140]} />
          <meshStandardMaterial color="#dbe2ea" roughness={1} />
        </mesh>
        <gridHelper args={[140, 46, '#c2cdd9', '#c2cdd9']} position={[0, 0.01, 0]} />
        <Building
          onPickBuilding={onPickBuilding}
          onPickFloor={onPickFloor}
          activeFloor={activeFloor}
          buildingActive={buildingActive}
        />
        <OrbitControls
          makeDefault
          enableDamping
          target={[0, FOCUS_FOOTPRINT.floors * FOCUS_FOOTPRINT.floorHeight * 0.4, 0]}
          minDistance={26}
          maxDistance={130}
          maxPolarAngle={Math.PI / 2.05}
        />
      </Suspense>
    </Canvas>
  )
}

export default function IssuanceStage() {
  const { issue, issued } = usePipeline()
  const [step, setStep] = useState(0)
  const [minted, setMinted] = useState(issued)
  const [pick, setPick] = useState<{ kind: 'building' } | { kind: 'floor'; floor: number } | null>({
    kind: 'building',
  })

  useEffect(() => {
    if (minted) return
    const timers = MINT_STEPS.map((_, i) =>
      setTimeout(() => setStep(i + 1), 450 + i * 550),
    )
    const done = setTimeout(() => {
      setMinted(true)
      issue()
    }, 450 + MINT_STEPS.length * 550)
    return () => {
      timers.forEach(clearTimeout)
      clearTimeout(done)
    }
  }, [minted, issue])

  if (!minted) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <div className="w-full max-w-sm rounded-lg border border-border bg-surface p-6 shadow-panel">
          <h2 className="text-sm font-semibold">Issuing parcel…</h2>
          <ul className="mt-4 space-y-2.5">
            {MINT_STEPS.map((s, i) => (
              <li key={s} className="flex items-center gap-2.5 text-sm">
                <span
                  className={`flex size-5 items-center justify-center rounded-full border text-[10px] ${
                    i < step
                      ? 'border-success bg-success text-white'
                      : 'border-border text-muted'
                  }`}
                >
                  {i < step ? <IconCheck className="h-3 w-3" /> : i + 1}
                </span>
                <span className={i < step ? '' : 'text-muted'}>{s}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    )
  }

  const activeFloor = pick?.kind === 'floor' ? pick.floor : null
  const floorInfo = activeFloor ? ISSUED_FLOORS.find((f) => f.floor === activeFloor) : null

  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:flex-row lg:p-6">
      {/* viewer */}
      <div className="relative min-h-[280px] flex-1 overflow-hidden rounded-lg border border-border">
        <Viewer
          onPickBuilding={() => setPick({ kind: 'building' })}
          onPickFloor={(f) => setPick({ kind: 'floor', floor: f })}
          activeFloor={activeFloor}
          buildingActive={pick?.kind === 'building'}
        />
        <div className="pointer-events-none absolute left-3 top-3 rounded-md border border-border bg-surface/90 px-2.5 py-1 text-[11px] font-medium backdrop-blur">
          Click the parcel or a floor plate
        </div>
      </div>

      {/* record */}
      <div className="flex w-full shrink-0 flex-col gap-3 overflow-y-auto lg:w-[360px]">
        <div className="rounded-lg border border-accent/40 bg-accent/5 p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-accent">
            <IconCheck className="h-4 w-4" />
            Permanent 3D ULPIN issued
          </div>
          <p className="mt-1.5 font-mono text-lg font-bold tracking-tight">
            {ISSUED_PARCEL.ulpin}
          </p>
          <div className="mt-3">
            <UlpinAnatomy ulpin={ISSUED_PARCEL.ulpin} />
          </div>
          <dl className="mt-2 space-y-0.5 text-xs">
            <Kv k="Legacy record" v={ISSUED_PARCEL.legacyUlpin} />
            <Kv k="CRS" v={ISSUED_PARCEL.crs} />
            <Kv k="Issued" v={new Date(ISSUED_PARCEL.issuedAt).toLocaleString()} />
          </dl>
        </div>

        {pick?.kind === 'building' && (
          <div className="rounded-lg border border-border bg-surface p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <IconBuilding className="h-4 w-4 text-accent" />
              {ISSUED_PARCEL.display_name}
            </h3>
            <p className="mt-0.5 text-xs text-muted">{ISSUED_PARCEL.address}</p>
            <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
              <Kv k="Class" v={ISSUED_PARCEL.klass} />
              <Kv k="Floors" v={String(ISSUED_PARCEL.floors)} />
              <Kv k="Floor plate" v={`${ISSUED_PARCEL.volumeSqm} m²`} />
              <Kv k="Owner" v={ISSUED_PARCEL.owner} />
            </dl>

            <p className="mt-3 flex items-center gap-1.5 text-[10px] font-semibold text-muted">
              <IconUser className="h-3.5 w-3.5" /> Rights
            </p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {ISSUED_PARCEL.rights.map((r) => (
                <span key={r} className="chip border-success/40 py-0 text-[10px] text-success">
                  {r}
                </span>
              ))}
            </div>

            <p className="mt-2.5 flex items-center gap-1.5 text-[10px] font-semibold text-muted">
              <IconShield className="h-3.5 w-3.5" /> Restrictions
            </p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {ISSUED_PARCEL.restrictions.map((r) => (
                <span key={r} className="chip border-warning/50 py-0 text-[10px] text-warning">
                  {r}
                </span>
              ))}
            </div>

            <p className="mt-3 text-[10px] font-semibold text-muted">
              Other volumes in this column
            </p>
            <ul className="mt-1 space-y-1">
              {ISSUED_VOLUMES.map((v) => (
                <li key={v.ulpin} className="rounded-sm border border-border px-2 py-1 text-[11px]">
                  <span className="font-medium">{v.label}</span>
                  <span className="ml-1.5 text-muted">{v.extent}</span>
                  <span className="block font-mono text-[10px] text-muted">{v.ulpin}</span>
                </li>
              ))}
            </ul>

            <ul className="mt-3 space-y-1 border-t border-border pt-2 text-[11px] text-muted">
              {ISSUED_PARCEL.notes.map((n) => (
                <li key={n}>• {n}</li>
              ))}
            </ul>
          </div>
        )}

        {floorInfo && (
          <div className="rounded-lg border border-border bg-surface p-4">
            <h3 className="text-sm font-semibold">Floor {floorInfo.floor}</h3>
            <dl className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
              <Kv k="Use" v={floorInfo.use} />
              <Kv k="Units" v={String(floorInfo.units)} />
              <Kv k="Area" v={`${floorInfo.areaSqm} m²`} />
              <Kv
                k="3D ULPIN"
                v={mintUlpin({ city: 'DEL', zone: '114', plot: 116, stratum: 'F', level: floorInfo.floor })}
              />
            </dl>
            <button
              type="button"
              onClick={() => setPick({ kind: 'building' })}
              className="mt-2 text-xs font-medium text-accent hover:underline"
            >
              ← Back to parcel record
            </button>
          </div>
        )}

        <Link to="/dashboard" className="btn-ghost justify-between">
          Open the full 3D dashboard
          <IconArrowRight />
        </Link>
      </div>
    </div>
  )
}

function Kv({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-2">
      <dt className="text-muted">{k}</dt>
      <dd className="text-right font-medium">{v}</dd>
    </div>
  )
}
