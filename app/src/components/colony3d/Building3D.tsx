import { memo, useMemo } from 'react'
import { Edges } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { FLOOR_HEIGHT, type ColonyBuilding } from '../../data/colony'
import { LAND_CLASS_COLOR } from '../../lib/landClass'

const ACCENT = '#0b6b6f'
/** Gap left between storeys of the selected building, so each floor reads as its own volume. */
const STOREY_GAP = 0.32

/** The footprint as a three.js Shape. Shape y is north, so after the -90° X turn it lands on -z. */
function footprintShape(b: ColonyBuilding): THREE.Shape {
  const shape = new THREE.Shape()
  b.local.forEach(([x, z], i) => (i === 0 ? shape.moveTo(x, -z) : shape.lineTo(x, -z)))
  shape.closePath()
  return shape
}

function extrude(shape: THREE.Shape, depth: number): THREE.ExtrudeGeometry {
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
}

/** Lighten a colour toward white, for the buildings around the one in focus. */
function tint(hex: string, k: number): string {
  return '#' + new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), k).getHexString()
}

interface Props {
  b: ColonyBuilding
  selected: boolean
  /** some other building is selected */
  receded: boolean
  hovered: boolean
  floor: number | null
  onSelect: (ulpin: string) => void
  onHover: (ulpin: string | null) => void
}

function Building3D({ b, selected, receded, hovered, floor, onSelect, onHover }: Props) {
  const shape = useMemo(() => footprintShape(b), [b])
  const color = LAND_CLASS_COLOR[b.cls]

  const handlers = {
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation()
      // a drag that ends over a building is a pan, not a pick
      if (e.delta > 5) return
      onSelect(b.ulpin)
    },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation()
      onHover(b.ulpin)
    },
    onPointerOut: () => onHover(null),
  }

  if (selected) return <SelectedBuilding b={b} shape={shape} color={color} floor={floor} handlers={handlers} />

  return <Massing shape={shape} height={b.height} color={color} receded={receded} hovered={hovered} handlers={handlers} />
}

type Handlers = {
  onClick: (e: ThreeEvent<MouseEvent>) => void
  onPointerOver: (e: ThreeEvent<PointerEvent>) => void
  onPointerOut: () => void
}

/** A plain block: one extrusion to the roof. */
function Massing({
  shape,
  height,
  color,
  receded,
  hovered,
  handlers,
}: {
  shape: THREE.Shape
  height: number
  color: string
  receded: boolean
  hovered: boolean
  handlers: Handlers
}) {
  const geom = useMemo(() => extrude(shape, height), [shape, height])
  const fill = receded ? tint(color, hovered ? 0.15 : 0.4) : tint(color, hovered ? 0 : 0.12)
  return (
    <mesh geometry={geom} rotation-x={-Math.PI / 2} castShadow receiveShadow {...handlers}>
      <meshStandardMaterial color={fill} roughness={0.85} emissive={hovered ? color : '#000000'} emissiveIntensity={0.18} />
      <Edges threshold={20} color={hovered ? ACCENT : tint('#18262f', receded ? 0.75 : 0.45)} />
    </mesh>
  )
}

/** The building in focus: split into its storeys, with a floor plate at every level. */
function SelectedBuilding({
  b,
  shape,
  color,
  floor,
  handlers,
}: {
  b: ColonyBuilding
  shape: THREE.Shape
  color: string
  floor: number | null
  handlers: Handlers
}) {
  const storey = useMemo(() => extrude(shape, FLOOR_HEIGHT - STOREY_GAP), [shape])
  const plate = useMemo(() => extrude(shape, 0.12), [shape])
  const levels = Array.from({ length: b.floors }, (_, i) => i)

  return (
    <group {...handlers}>
      {levels.map((i) => {
        const n = i + 1
        const isolated = floor === n
        const faded = floor !== null && !isolated
        return (
          <group key={i} position-y={i * FLOOR_HEIGHT}>
            <mesh geometry={plate} rotation-x={-Math.PI / 2} position-y={0}>
              <meshBasicMaterial color={ACCENT} transparent opacity={faded ? 0.15 : 0.9} />
            </mesh>
            <mesh geometry={storey} rotation-x={-Math.PI / 2} position-y={0.14} castShadow={!faded}>
              <meshStandardMaterial
                color={color}
                transparent
                opacity={faded ? 0.1 : isolated ? 0.85 : 0.55}
                depthWrite={!faded && isolated}
                roughness={0.25}
                emissive={isolated ? ACCENT : color}
                emissiveIntensity={isolated ? 0.35 : 0.08}
              />
              <Edges threshold={20} color={ACCENT} />
            </mesh>
          </group>
        )
      })}
      {/* roof slab */}
      <mesh geometry={plate} rotation-x={-Math.PI / 2} position-y={b.height}>
        <meshBasicMaterial color={ACCENT} transparent opacity={floor !== null ? 0.15 : 0.9} />
      </mesh>
    </group>
  )
}

export default memo(Building3D)
