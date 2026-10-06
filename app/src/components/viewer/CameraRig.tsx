import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector3 } from 'three'
import type { MockParcel } from '../../data/mockDb'

export interface FlatFocus {
  x: number
  y: number
  z: number
  /** widest horizontal span of the flat, metres — used to pick the distance */
  size: number
}

interface Props {
  parcel: MockParcel | null
  focusNonce: number
  /** when set, the camera frames this flat instead of the whole parcel */
  flatFocus?: FlatFocus | null
}

const UP = new Vector3(0, 1, 0)
/** width of the inspector drawer, matches InspectorDrawer's max-w */
const DRAWER_PX = 420

/** Smoothly flies the camera + OrbitControls target to the current focus. */
export default function CameraRig({ parcel, focusNonce, flatFocus }: Props) {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const controls = useThree((s) => s.controls) as
    | { target: Vector3; update: () => void }
    | null

  const desiredTarget = useRef(new Vector3())
  const desiredCam = useRef(new Vector3())
  const active = useRef(false)

  useEffect(() => {
    // The inspector drawer covers the right edge whenever a parcel is open, so
    // shift the framing left by that fraction of the view to keep the subject
    // centred in what the user can actually see.
    const drawerW = Math.min(DRAWER_PX, size.width)
    const biasFrac = parcel && drawerW < size.width * 0.9 ? drawerW / size.width : 0

    const frame = (tx: number, ty: number, tz: number, cx: number, cy: number, cz: number) => {
      desiredTarget.current.set(tx, ty, tz)
      desiredCam.current.set(cx, cy, cz)
      if (biasFrac <= 0) return
      const dir = new Vector3().subVectors(desiredTarget.current, desiredCam.current)
      const dist = dir.length()
      if (dist < 1) return
      const right = new Vector3().crossVectors(dir.normalize(), UP).normalize()
      right.multiplyScalar(dist * 0.55 * biasFrac)
      desiredTarget.current.add(right)
      desiredCam.current.add(right)
    }

    if (flatFocus) {
      const span = Math.max(flatFocus.size, 5) + 9
      frame(
        flatFocus.x,
        flatFocus.y,
        flatFocus.z,
        flatFocus.x + span * 0.85,
        flatFocus.y + span * 0.6,
        flatFocus.z + span * 1.0,
      )
    } else if (parcel && parcel.locator_code !== 'T') {
      const { footprint: b, building, vertical_extent: ext } = parcel
      const height = building ? building.floors * building.floorHeight : 4
      // frame the whole vertical envelope, so buried and floating volumes centre correctly
      const top = Math.max(height, ext.z_max)
      const bottom = Math.min(0, ext.z_min)
      const midY = bottom < 0 || ext.z_min > 0 ? (top + bottom) / 2 : top * 0.45
      const span = Math.min(Math.max(b.width, b.depth, top - bottom), 46) + 26
      frame(
        b.x,
        midY,
        b.z,
        b.x + span * 0.9,
        Math.max(midY, 0) * 0.6 + span * 0.7,
        b.z + span * 1.05,
      )
    } else {
      // no selection — recentre on the whole site (matches the initial view)
      desiredTarget.current.set(0, 4, 0)
      desiredCam.current.set(70, 70, 90)
    }
    active.current = true
    // Re-frame on an explicit Recentre (focusNonce), on selecting a different
    // parcel, and on isolating / clearing a flat (flatFocus identity changes).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusNonce, parcel, flatFocus])

  useFrame(() => {
    if (!active.current || !controls) return
    camera.position.lerp(desiredCam.current, 0.09)
    controls.target.lerp(desiredTarget.current, 0.09)
    controls.update()
    if (
      camera.position.distanceTo(desiredCam.current) < 0.6 &&
      controls.target.distanceTo(desiredTarget.current) < 0.6
    ) {
      active.current = false
    }
  })

  return null
}
