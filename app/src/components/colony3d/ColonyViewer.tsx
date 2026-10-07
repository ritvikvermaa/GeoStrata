import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { GestureHint, MapButtons } from './MapButtons'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { buildings, buildingByUlpin, COLONY_SIZE, type ColonyBuilding } from '../../data/colony'
import { useColony } from '../../lib/colonyStore'
import { LAND_CLASS_COLOR, LAND_CLASS_LABEL } from '../../lib/landClass'
import { loadGroundTexture } from './groundTexture'
import Building3D from './Building3D'
import { Areas, PowerLine, Roads } from './GroundFeatures'
import { IconTarget } from '../../lib/icons'
import { MapsControls, MIN_TILT } from './MapsControls'

const FOV = 45
const BG = '#e6e9e3'

/** Height at which a straight-down camera frames the whole colony, as the 2D map does. */
function planHeight(aspect: number) {
  const k = 2 * Math.tan(((FOV / 2) * Math.PI) / 180)
  return Math.max(COLONY_SIZE.z / k, COLONY_SIZE.x / (k * aspect)) * 1.04
}

/** Oblique framing for one building: from the south-east, far enough to see its neighbours. */
function frameFor(b: ColonyBuilding) {
  const [x, z] = b.center
  const d = Math.max(b.span, b.height) * 2.2 + 55
  // high enough to look over the neighbouring blocks at the one in focus
  return {
    target: new THREE.Vector3(x, b.height * 0.45, z),
    camera: new THREE.Vector3(x + d * 0.42, b.height * 0.45 + d * 0.95, z + d * 0.55),
  }
}

function Ground() {
  const [tex, setTex] = useState<THREE.Texture | null>(null)
  useEffect(() => {
    let alive = true
    loadGroundTexture().then((t) => alive && setTex(t))
    return () => {
      alive = false
    }
  }, [])
  return (
    <>
      {/* the paper the colony sits on, running off to the horizon */}
      <mesh rotation-x={-Math.PI / 2} position-y={-0.05} receiveShadow>
        <planeGeometry args={[4000, 4000]} />
        <meshStandardMaterial color="#dfe3dc" roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[COLONY_SIZE.x, COLONY_SIZE.z]} />
        {/* keyed so the map arrives on a fresh material; adding a map to a compiled one won't show */}
        {tex ? (
          <meshStandardMaterial key="map" map={tex} roughness={1} />
        ) : (
          <meshStandardMaterial key="plain" color="#e8e6df" roughness={1} />
        )}
      </mesh>
    </>
  )
}

/**
 * Mounts the Google-Maps-style controls on the canvas and registers them as the
 * scene's default controls, which CameraRig steers during its flights.
 */
function Controls({
  pickRoot,
  onReady,
}: {
  pickRoot: React.RefObject<THREE.Group | null>
  onReady: (c: MapsControls | null) => void
}) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const gl = useThree((s) => s.gl)
  const set = useThree((s) => s.set)
  const [controls, setControls] = useState<MapsControls | null>(null)

  useEffect(() => {
    const c = new MapsControls(camera, gl.domElement, {
      minDistance: 12,
      maxDistance: 1300,
      bounds: { x: COLONY_SIZE.x / 2 + 120, z: COLONY_SIZE.z / 2 + 120 },
      pickables: () => (pickRoot.current ? [pickRoot.current] : []),
    })
    setControls(c)
    set({ controls: c as unknown as THREE.EventDispatcher })
    onReady(c)
    return () => {
      c.dispose()
      set({ controls: null })
      onReady(null)
    }
  }, [camera, gl, set, pickRoot, onReady])

  useFrame((_, dt) => controls?.tick(dt))
  return null
}

/**
 * Opens looking straight down at the colony, exactly as the 2D map framed it,
 * then glides to the selected building. Re-runs whenever the selection changes
 * or Recentre is pressed.
 */
function CameraRig({ selected, nonce }: { selected: ColonyBuilding | null; nonce: number }) {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const controls = useThree((s) => s.controls) as unknown as MapsControls | null
  const goal = useRef<{ target: THREE.Vector3; camera: THREE.Vector3 } | null>(null)
  const first = useRef(true)

  // The moment the user grabs the view, a scripted flight gives way.
  useEffect(() => {
    if (!controls) return
    const yieldToUser = () => {
      goal.current = null
      first.current = false
    }
    controls.addEventListener('start', yieldToUser)
    return () => controls.removeEventListener('start', yieldToUser)
  }, [controls])

  // Start in the plan view, sized to this canvas, before the first frame is drawn.
  useLayoutEffect(() => {
    // as near straight down as the controls allow, so the heading is defined from the start
    const h = planHeight(size.width / Math.max(size.height, 1))
    camera.position.set(0, h, h * Math.tan(MIN_TILT))
    camera.lookAt(0, 0, 0)
    // only on mount: later resizes must not yank the camera back to the plan
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera])

  useEffect(() => {
    goal.current = selected
      ? frameFor(selected)
      : {
          target: new THREE.Vector3(0, 0, 0),
          camera: new THREE.Vector3(COLONY_SIZE.x * 0.38, COLONY_SIZE.z * 0.62, COLONY_SIZE.z * 0.72),
        }
  }, [selected, nonce])

  useFrame((_, dt) => {
    if (!goal.current || !controls) return
    // the first flight tilts out of the plan view, so give it longer
    const rate = first.current ? 1.5 : 3.2
    const k = 1 - Math.exp(-rate * Math.min(dt, 0.05))
    camera.position.lerp(goal.current.camera, k)
    controls.target.lerp(goal.current.target, k)
    controls.update()
    if (
      camera.position.distanceTo(goal.current.camera) < 0.3 &&
      controls.target.distanceTo(goal.current.target) < 0.3
    ) {
      goal.current = null
      first.current = false
    }
  })
  return null
}

function Scene({ nonce, onControls }: { nonce: number; onControls: (c: MapsControls | null) => void }) {
  const { selected, hovered, visible, floor, open, setHovered } = useColony()
  const pickRoot = useRef<THREE.Group>(null)

  return (
    <>
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 700, 1800]} />
      <hemisphereLight intensity={0.85} color="#ffffff" groundColor="#c9cfc5" />
      <directionalLight
        position={[-180, 260, 140]}
        intensity={1.5}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-380}
        shadow-camera-right={380}
        shadow-camera-top={380}
        shadow-camera-bottom={-380}
        shadow-camera-far={1000}
        shadow-bias={-0.0004}
      />

      <Ground />
      <Areas visible={visible} />
      {visible.has('T') && <Roads />}
      {visible.has('U') && <PowerLine />}

      <group ref={pickRoot}>
        {buildings.map((b) =>
          visible.has(b.cls) || b.ulpin === selected?.ulpin ? (
            <Building3D
              key={b.ulpin}
              b={b}
              selected={b.ulpin === selected?.ulpin}
              receded={selected !== null && b.ulpin !== selected.ulpin}
              hovered={b.ulpin === hovered}
              floor={b.ulpin === selected?.ulpin ? floor : null}
              onSelect={open}
              onHover={setHovered}
            />
          ) : null,
        )}
      </group>

      {selected && (
        <Html
          position={[selected.center[0], selected.height + 4, selected.center[1]]}
          center
          zIndexRange={[20, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="whitespace-nowrap rounded-md border border-accent/40 bg-surface/95 px-2 py-1 font-mono text-[10px] text-accent shadow-panel">
            {selected.ulpin}
          </div>
        </Html>
      )}

      <CameraRig selected={selected} nonce={nonce} />
      <Controls pickRoot={pickRoot} onReady={onControls} />
    </>
  )
}

/** The 3D viewer: the colony's real footprints, extruded, standing on the same map tiles. */
export default function ColonyViewer() {
  const { hovered } = useColony()
  const [nonce, setNonce] = useState(0)
  const [controls, setControls] = useState<MapsControls | null>(null)
  const hov = hovered ? buildingByUlpin.get(hovered) : null

  return (
    // the canvas sets its own cursor while dragging; otherwise it shows this one
    <div
      className="relative h-full w-full overflow-hidden"
      style={{ background: BG, cursor: hov ? 'pointer' : 'grab' }}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 600, 0.01], fov: FOV, near: 1, far: 5000 }}
      >
        <Suspense fallback={null}>
          <Scene nonce={nonce} onControls={setControls} />
        </Suspense>
      </Canvas>

      {hov && (
        <div className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-md border border-border bg-surface/95 px-3 py-1.5 text-xs shadow-panel backdrop-blur">
          <span className="mr-2 inline-block h-2 w-2 rounded-sm" style={{ background: LAND_CLASS_COLOR[hov.cls] }} />
          <span className="font-medium">{hov.name}</span>
          <span className="mx-2 text-border">·</span>
          <span className="text-muted">
            {LAND_CLASS_LABEL[hov.cls]} · {hov.floors} floors
          </span>
        </div>
      )}

      <button
        type="button"
        onClick={() => setNonce((n) => n + 1)}
        className="btn-ghost absolute bottom-4 left-4 shadow-panel"
        title="Fly back to the selected building"
      >
        <IconTarget />
        Recentre
      </button>

      {controls && <MapButtons controls={controls} />}
      {controls && <GestureHint controls={controls} />}
    </div>
  )
}
