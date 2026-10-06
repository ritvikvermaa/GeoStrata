import { useMemo, useRef } from 'react'
import { Edges } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import type { MockParcel } from '../../data/mockDb'
import type { FlatSelection } from '../../lib/dashboardStore'
import { flatCell, type FloorLayout } from '../../lib/flats'
import { CATEGORY_COLOR } from '../../lib/legend'

interface Props {
  parcel: MockParcel
  selected: boolean
  hovered: boolean
  dimmed: boolean
  floorRange: [number, number] | null
  accent: string
  onSelect: (ulpin: string) => void
  onHover: (ulpin: string | null) => void
  /** per-floor flat layout — only supplied for the selected building */
  flatLayouts?: Map<number, FloorLayout> | null
  selectedFlat?: FlatSelection | null
  onSelectFlat?: (f: FlatSelection | null) => void
}

/** Glass massing: translucent floor volumes with an emissive plate at every level. */
export default function ParcelObject({
  parcel,
  selected,
  hovered,
  dimmed,
  floorRange,
  accent,
  onSelect,
  onHover,
  flatLayouts,
  selectedFlat,
  onSelectFlat,
}: Props) {
  const { footprint: f, building, category } = parcel
  const color = CATEGORY_COLOR[category]
  const group = useRef<Group>(null)

  const floors = useMemo(
    () => (building ? Array.from({ length: building.floors }, (_, i) => i) : []),
    [building],
  )

  useFrame(() => {
    const g = group.current
    if (!g) return
    const target = hovered && !selected ? 0.6 : 0
    g.position.y += (target - g.position.y) * 0.15
  })

  // volumetric parcels (basement / utility corridor / air-rights) are floating or buried
  // boxes spanning their vertical_extent — not a slab-plus-floors building
  const ext = parcel.vertical_extent
  const isVolume = !building && (parcel.stratum === 'B' || parcel.stratum === 'U' || parcel.stratum === 'A')

  const baseOpacity = dimmed ? 0.16 : 1
  const slabColor = category === 'green' ? '#2f9e58' : category === 'infra' ? '#475569' : color
  const slabOpacity = baseOpacity * (building ? 0.42 : 0.85)
  const anyFlat = selected && selectedFlat != null

  const groupProps = {
    position: [f.x, 0, f.z] as [number, number, number],
    rotation: [0, f.rotation ?? 0, 0] as [number, number, number],
    onClick: (e: { stopPropagation: () => void }) => {
      e.stopPropagation()
      onSelect(parcel.ulpin)
    },
    onPointerOver: (e: { stopPropagation: () => void }) => {
      e.stopPropagation()
      onHover(parcel.ulpin)
    },
    onPointerOut: (e: { stopPropagation: () => void }) => {
      e.stopPropagation()
      onHover(null)
    },
  }

  if (isVolume) {
    const h = ext.z_max - ext.z_min
    const mid = (ext.z_min + ext.z_max) / 2
    const opacity = dimmed ? 0.08 : selected ? 0.66 : hovered ? 0.55 : 0.42
    return (
      <group ref={group} {...groupProps}>
        <mesh position={[0, mid, 0]} renderOrder={5}>
          <boxGeometry args={[f.width, h, f.depth]} />
          <meshStandardMaterial
            color={color}
            transparent
            depthWrite={false}
            opacity={opacity}
            emissive={selected ? accent : color}
            emissiveIntensity={selected ? 0.35 : 0.12}
            roughness={0.2}
          />
          <Edges threshold={15}>
            <lineBasicMaterial
              color={selected ? accent : color}
              transparent
              opacity={dimmed ? 0.12 : 0.9}
            />
          </Edges>
        </mesh>
        {/* datum trace — where this volume meets the ground plane */}
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={4}>
          <planeGeometry args={[f.width, f.depth]} />
          <meshBasicMaterial color={color} transparent opacity={dimmed ? 0.03 : 0.12} depthWrite={false} />
        </mesh>
      </group>
    )
  }

  return (
    <group ref={group} {...groupProps}>
      {/* footprint slab */}
      <mesh position={[0, 0.06, 0]} receiveShadow renderOrder={0}>
        <boxGeometry args={[f.width, 0.12, f.depth]} />
        <meshStandardMaterial
          color={slabColor}
          transparent
          opacity={slabOpacity}
          roughness={0.9}
          metalness={0}
        />
        {(selected || hovered) && (
          <Edges scale={1.001} threshold={15} color={selected ? accent : '#94a3b8'} />
        )}
      </mesh>

      {/* building floors — glass volumes + plate bands */}
      {building &&
        floors.map((i) => {
          const floorNum = building.baseFloor + i
          const inRange = !floorRange || (floorNum >= floorRange[0] && floorNum <= floorRange[1])
          const muted = dimmed || (floorRange !== null && !inRange)
          const active = selected && floorRange !== null && inRange
          const h = building.floorHeight * 0.88
          const y = 0.12 + i * building.floorHeight + h / 2
          const w = f.width * 0.94
          const d = f.depth * 0.94

          const layout = selected && flatLayouts ? flatLayouts.get(floorNum) : null

          if (layout && layout.slotCount > 0) {
            const floorHasFlat = selectedFlat?.floor === floorNum
            const bandMuted = muted || (anyFlat && !floorHasFlat)

            return (
              <group key={i} position={[0, y, 0]}>
                {layout.flats.map((flat) => {
                  const isThis = floorHasFlat && selectedFlat?.index === flat.index
                  const flatMuted = muted || (anyFlat && !isThis)
                  const { cx, cz, fw: cellFw, fd: cellFd } = flatCell(layout.grid, flat.rect, w, d)
                  const gapX = Math.min((w / layout.grid.cols) * 0.14, 0.7)
                  const gapZ = Math.min((d / layout.grid.rows) * 0.14, 0.7)
                  const fw = Math.max(cellFw - gapX, 0.4)
                  const fd = Math.max(cellFd - gapZ, 0.4)

                  return (
                    <mesh
                      key={flat.index}
                      position={[cx, 0, cz]}
                      castShadow={!flatMuted}
                      renderOrder={1 + i}
                      onClick={(e) => {
                        e.stopPropagation()
                        onSelectFlat?.(
                          isThis
                            ? null
                            : { buildingId: building.building_id, floor: floorNum, index: flat.index },
                        )
                      }}
                    >
                      <boxGeometry args={[fw, h, fd]} />
                      <meshStandardMaterial
                        color={color}
                        transparent
                        depthWrite={false}
                        opacity={flatMuted ? 0.09 : isThis ? 0.62 : 0.5}
                        emissive={isThis ? accent : '#000000'}
                        emissiveIntensity={isThis ? 0.32 : 0}
                        roughness={0.15}
                      />
                      <Edges threshold={15}>
                        <lineBasicMaterial
                          color={accent}
                          transparent
                          opacity={flatMuted ? 0.1 : isThis ? 0.9 : 0.5}
                        />
                      </Edges>
                    </mesh>
                  )
                })}

                {/* emissive floor-plate band */}
                <mesh position={[0, -h / 2, 0]} renderOrder={1 + i}>
                  <boxGeometry args={[w * 1.015, 0.05, d * 1.015]} />
                  <meshBasicMaterial
                    color={accent}
                    transparent
                    opacity={bandMuted ? 0.12 : floorHasFlat ? 0.85 : 0.55}
                  />
                </mesh>
              </group>
            )
          }

          const volMuted = muted || anyFlat

          return (
            <group key={i} position={[0, y, 0]}>
              <mesh castShadow={!volMuted} renderOrder={1 + i}>
                <boxGeometry args={[w, h, d]} />
                <meshStandardMaterial
                  color={color}
                  transparent
                  depthWrite={false}
                  opacity={volMuted ? 0.12 : active ? 0.6 : 0.5}
                  emissive={active ? accent : '#000000'}
                  emissiveIntensity={active ? 0.28 : 0}
                  roughness={0.15}
                />
                <Edges threshold={15}>
                  <lineBasicMaterial color={accent} transparent opacity={volMuted ? 0.12 : 0.5} />
                </Edges>
              </mesh>
              {/* emissive floor-plate band */}
              <mesh position={[0, -h / 2, 0]} renderOrder={1 + i}>
                <boxGeometry args={[w * 1.015, 0.05, d * 1.015]} />
                <meshBasicMaterial
                  color={accent}
                  transparent
                  opacity={volMuted ? 0.15 : active ? 1 : 0.55}
                />
              </mesh>
            </group>
          )
        })}

      {/* selection ground ring */}
      {selected && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry
            args={[Math.max(f.width, f.depth) * 0.72, Math.max(f.width, f.depth) * 0.8, 48]}
          />
          <meshBasicMaterial color={accent} transparent opacity={0.9} />
        </mesh>
      )}
    </group>
  )
}
