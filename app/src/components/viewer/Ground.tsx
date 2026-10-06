import { useMemo } from 'react'
import { Shape, ShapeGeometry } from 'three'
import { METRO } from './cityLayout'

/**
 * The ground plane, with rectangular openings cut where the metro runs in an
 * open cutting so the tunnel below is visible.
 */
export default function Ground({
  color,
  onDeselect,
  xray = false,
}: {
  color: string
  onDeselect: () => void
  /** see-through ground so subsurface volumes are visible */
  xray?: boolean
}) {
  const geometry = useMemo(() => {
    const H = 300
    const outer = new Shape()
    outer.moveTo(-H, -H)
    outer.lineTo(H, -H)
    outer.lineTo(H, H)
    outer.lineTo(-H, H)
    outer.lineTo(-H, -H)

    for (const seg of METRO) {
      if (seg.mode !== 'underground') continue
      // shape-Y maps to world -Z after the mesh's -90° X rotation
      const x0 = seg.cx - seg.w / 2
      const x1 = seg.cx + seg.w / 2
      const y0 = -(seg.cz - seg.d / 2)
      const y1 = -(seg.cz + seg.d / 2)
      const lo = Math.min(y0, y1)
      const hi = Math.max(y0, y1)
      const hole = new Shape()
      hole.moveTo(x0, lo)
      hole.lineTo(x0, hi)
      hole.lineTo(x1, hi)
      hole.lineTo(x1, lo)
      hole.lineTo(x0, lo)
      outer.holes.push(hole)
    }
    return new ShapeGeometry(outer)
  }, [])

  return (
    <mesh
      geometry={geometry}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
      // in x-ray mode the ground must not swallow clicks meant for the volumes beneath it
      onClick={
        xray
          ? undefined
          : (e) => {
              e.stopPropagation()
              onDeselect()
            }
      }
    >
      <meshStandardMaterial
        color={color}
        roughness={1}
        transparent={xray}
        opacity={xray ? 0.2 : 1}
        depthWrite={!xray}
      />
    </mesh>
  )
}
