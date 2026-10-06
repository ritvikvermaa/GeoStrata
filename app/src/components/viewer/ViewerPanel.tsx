import { Suspense, useEffect, useMemo, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { Grid, OrbitControls } from '@react-three/drei'
import { MOUSE, Spherical, TOUCH, Vector3 } from 'three'
import { useDashboard } from '../../lib/dashboardStore'
import { CATEGORY_COLOR } from '../../lib/legend'
import {
  buildingUnits,
  CATEGORY_LABELS,
  METRO_ULPIN,
  ROAD_NETWORK_ULPIN,
} from '../../data/mockDb'
import { computeFloorLayout, flatCell, unitsByFloor, type FloorLayout } from '../../lib/flats'
import { readSceneColors, type SceneColors } from './sceneColors'
import ParcelObject from './ParcelObject'
import Ground from './Ground'
import CityGround from './CityGround'
import MetroLine from './MetroLine'
import CameraRig, { type FlatFocus } from './CameraRig'
import { IconTarget, IconLayers } from '../../lib/icons'

type OrbitLike = {
  target: Vector3
  update: () => void
  minPolarAngle: number
  maxPolarAngle: number
} | null

// Stable references — passing fresh array/object literals makes r3f re-apply
// them (and reset controls.target) on every render, which fights CameraRig.
const INITIAL_TARGET: [number, number, number] = [0, 4, 0]
const MOUSE_BUTTONS = { LEFT: MOUSE.PAN, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.ROTATE }
const TOUCHES = { ONE: TOUCH.PAN, TWO: TOUCH.DOLLY_ROTATE }

/**
 * Trackpad gesture mapping:
 *  - click + drag        → pan   (OrbitControls, LEFT mouse = PAN)
 *  - two-finger swipe     → orbit (wheel without ctrlKey, handled here)
 *  - pinch                → zoom  (wheel with ctrlKey, left to OrbitControls dolly)
 */
function TrackpadControls() {
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const controls = useThree((s) => s.controls) as OrbitLike

  useEffect(() => {
    if (!controls) return
    const el = gl.domElement
    const offset = new Vector3()
    const spherical = new Spherical()

    const onWheel = (e: WheelEvent) => {
      // pinch gesture → let OrbitControls handle the dolly (zoom)
      if (e.ctrlKey) return

      // plain two-finger swipe → orbit around the current target
      e.preventDefault()
      e.stopImmediatePropagation()

      offset.copy(camera.position).sub(controls.target)
      spherical.setFromVector3(offset)
      spherical.theta += e.deltaX * 0.0025
      spherical.phi += e.deltaY * 0.0025
      const EPS = 0.0001
      spherical.phi = Math.max(
        controls.minPolarAngle + EPS,
        Math.min(controls.maxPolarAngle - EPS, spherical.phi),
      )
      spherical.makeSafe()
      offset.setFromSpherical(spherical)
      camera.position.copy(controls.target).add(offset)
      camera.lookAt(controls.target)
      controls.update()
    }

    el.addEventListener('wheel', onWheel, { passive: false, capture: true })
    return () => el.removeEventListener('wheel', onWheel, { capture: true } as EventListenerOptions)
  }, [camera, gl, controls])

  return null
}

function Scene({ colors, xray }: { colors: SceneColors; xray: boolean }) {
  const {
    parcels,
    selectedUlpin,
    selectedParcel,
    hoveredUlpin,
    floorRange,
    focusNonce,
    focusSelected,
    selectedFlat,
    select,
    setHovered,
    isParcelVisible,
    selectFlat,
  } = useDashboard()

  const roadNetwork = parcels.find((p) => p.ulpin === ROAD_NETWORK_ULPIN) ?? null
  const metro = parcels.find((p) => p.ulpin === METRO_ULPIN) ?? null

  const selectedBuildingId = selectedParcel?.building?.building_id ?? null
  const flatLayouts = useMemo(() => {
    if (!selectedBuildingId) return null
    const units = buildingUnits[selectedBuildingId] ?? []
    if (!units.length) return null
    const layouts = new Map<number, FloorLayout>()
    for (const [floor, floorUnits] of unitsByFloor(units)) {
      layouts.set(floor, computeFloorLayout(floor, floorUnits))
    }
    return layouts
  }, [selectedBuildingId])

  const activeFlat =
    selectedFlat && selectedFlat.buildingId === selectedBuildingId ? selectedFlat : null

  const flatFocus = useMemo<FlatFocus | null>(() => {
    if (!activeFlat || !selectedParcel?.building || !flatLayouts) return null
    const layout = flatLayouts.get(activeFlat.floor)
    const flat = layout?.flats[activeFlat.index]
    if (!layout || !flat) return null
    const b = selectedParcel.footprint
    const bld = selectedParcel.building
    const w = b.width * 0.94
    const d = b.depth * 0.94
    const { cx, cz, fw, fd } = flatCell(layout.grid, flat.rect, w, d)
    const rot = b.rotation ?? 0
    const wx = b.x + cx * Math.cos(rot) - cz * Math.sin(rot)
    const wz = b.z + cx * Math.sin(rot) + cz * Math.cos(rot)
    const i = activeFlat.floor - bld.baseFloor
    const h = bld.floorHeight * 0.88
    return { x: wx, y: 0.12 + i * bld.floorHeight + h / 2, z: wz, size: Math.max(fw, fd) }
  }, [activeFlat, selectedParcel, flatLayouts])

  const handleSelectFlat = (f: typeof selectedFlat) => {
    selectFlat(f)
    focusSelected()
  }

  return (
    <>
      <color attach="background" args={[colors.bg]} />
      <hemisphereLight intensity={0.9} color="#ffffff" groundColor={colors.ground} />
      <directionalLight
        position={[60, 90, 40]}
        intensity={1.1}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-120}
        shadow-camera-right={120}
        shadow-camera-top={120}
        shadow-camera-bottom={-120}
      />

      {/* ground — click to deselect; cut open where the metro runs in a cutting */}
      <Ground color={colors.ground} onDeselect={() => select(null)} xray={xray} />
      <Grid
        position={[0, 0.01, 0]}
        args={[400, 400]}
        cellSize={4}
        cellThickness={0.6}
        cellColor={colors.grid}
        sectionSize={20}
        sectionThickness={1}
        sectionColor={colors.grid}
        fadeDistance={260}
        fadeStrength={1.5}
        infiniteGrid
      />
      {roadNetwork && isParcelVisible(roadNetwork) && (
        <CityGround
          road={colors.road}
          accent={colors.accent}
          selected={selectedUlpin === ROAD_NETWORK_ULPIN}
          xray={xray}
          dimmed={selectedUlpin !== null && selectedUlpin !== ROAD_NETWORK_ULPIN}
          onSelect={() => select(ROAD_NETWORK_ULPIN)}
          onHover={(h) => setHovered(h ? ROAD_NETWORK_ULPIN : null)}
        />
      )}

      {metro && isParcelVisible(metro) && (
        <MetroLine
          accent={colors.accent}
          selected={selectedUlpin === METRO_ULPIN}
          onSelect={() => select(METRO_ULPIN)}
          onHover={(h) => setHovered(h ? METRO_ULPIN : null)}
        />
      )}

      {parcels.map((p) => {
        if (p.ulpin === ROAD_NETWORK_ULPIN || p.ulpin === METRO_ULPIN) return null
        const visible = isParcelVisible(p)
        const isSelected = p.ulpin === selectedUlpin
        const dimmed = !visible || (selectedUlpin !== null && !isSelected)
        return (
          <ParcelObject
            key={p.ulpin}
            parcel={p}
            selected={isSelected}
            hovered={p.ulpin === hoveredUlpin}
            dimmed={dimmed}
            floorRange={isSelected ? floorRange : null}
            accent={colors.accent}
            onSelect={select}
            onHover={setHovered}
            flatLayouts={isSelected ? flatLayouts : null}
            selectedFlat={isSelected ? activeFlat : null}
            onSelectFlat={handleSelectFlat}
          />
        )
      })}

      <CameraRig parcel={selectedParcel} focusNonce={focusNonce} flatFocus={flatFocus} />
      <TrackpadControls />
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.12}
        enablePan
        screenSpacePanning={false}
        panSpeed={1.1}
        keyEvents
        keyPanSpeed={24}
        minDistance={12}
        maxDistance={260}
        maxPolarAngle={Math.PI / 2.05}
        target={INITIAL_TARGET}
        mouseButtons={MOUSE_BUTTONS}
        touches={TOUCHES}
      />
    </>
  )
}

export default function ViewerPanel() {
  const { parcels, hoveredUlpin, focusSelected, selectedParcel } = useDashboard()
  const [colors] = useState<SceneColors>(() => readSceneColors())
  const [legendOpen, setLegendOpen] = useState(true)
  const [xray, setXray] = useState(false)

  // picking a buried volume (basement / utility corridor) switches the ground see-through
  const selectedStratum = selectedParcel?.stratum
  useEffect(() => {
    if (selectedStratum === 'B' || selectedStratum === 'U') setXray(true)
  }, [selectedStratum, selectedParcel?.ulpin])

  const hovered = useMemo(
    () => parcels.find((p) => p.ulpin === hoveredUlpin) ?? null,
    [parcels, hoveredUlpin],
  )

  const usedCategories = useMemo(
    () => Array.from(new Set(parcels.map((p) => p.category))),
    [parcels],
  )

  return (
    <div className="relative h-full w-full overflow-hidden bg-[var(--scene-bg)]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [70, 70, 90], fov: 45, near: 0.1, far: 2000 }}
      >
        <Suspense fallback={null}>
          <Scene colors={colors} xray={xray} />
        </Suspense>
      </Canvas>

      {/* hover tooltip */}
      {hovered && (
        <div className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-md border border-border bg-surface/95 px-3 py-1.5 text-xs shadow-panel backdrop-blur">
          <span className="font-mono text-muted">{hovered.ulpin}</span>
          <span className="mx-2 text-border">·</span>
          <span className="font-medium">{hovered.display_name}</span>
        </div>
      )}

      {/* subsurface x-ray */}
      <button
        type="button"
        onClick={() => setXray((v) => !v)}
        aria-pressed={xray}
        className={`btn-ghost absolute bottom-4 right-[7.5rem] shadow-panel sm:right-36 ${
          xray ? 'border-accent text-accent' : ''
        }`}
        title="Make the ground see-through to show underground volumes (basements, utilities, tunnels)"
      >
        <IconLayers />
        <span className="hidden sm:inline">Subsurface x-ray</span>
      </button>

      {/* focus button */}
      <button
        type="button"
        onClick={focusSelected}
        className="btn-ghost absolute bottom-4 right-4 shadow-panel"
        title="Recentre the camera (on the selection, or the whole site)"
      >
        <IconTarget />
        <span className="hidden sm:inline">Recentre</span>
      </button>

      {/* legend */}
      <div className="absolute bottom-4 left-4 max-w-[240px] rounded-md border border-border bg-surface/95 text-xs shadow-panel backdrop-blur">
        <button
          type="button"
          onClick={() => setLegendOpen((v) => !v)}
          className="flex w-full items-center gap-2 px-3 py-2 font-medium"
          aria-expanded={legendOpen}
        >
          <IconLayers />
          Legend
          <span className="ml-auto text-muted">{legendOpen ? '–' : '+'}</span>
        </button>
        {legendOpen && (
          <ul className="border-t border-border px-3 py-2">
            {usedCategories.map((c) => (
              <li key={c} className="flex items-center gap-2 py-0.5">
                <span className="h-3 w-3 rounded-sm" style={{ background: CATEGORY_COLOR[c] }} />
                {CATEGORY_LABELS[c]}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
