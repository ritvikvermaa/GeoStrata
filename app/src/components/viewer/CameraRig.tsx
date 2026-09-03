import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector3 } from 'three'
import type { MockParcel } from '../../data/mockDb'

interface Props {
  parcel: MockParcel | null
  focusNonce: number
}

/** Smoothly flies the camera + OrbitControls target to the selected parcel. */
export default function CameraRig({ parcel, focusNonce }: Props) {
  const camera = useThree((s) => s.camera)
  const controls = useThree((s) => s.controls) as
    | { target: Vector3; update: () => void }
    | null

  const desiredTarget = useRef(new Vector3())
  const desiredCam = useRef(new Vector3())
  const active = useRef(false)

  useEffect(() => {
    // the street network ('T') has no footprint to frame — fall through to the overview
    if (parcel && parcel.locator_code !== 'T') {
      const { footprint: b, building } = parcel
      const height = building ? building.floors * building.floorHeight : 4
      desiredTarget.current.set(b.x, height * 0.45, b.z)
      const span = Math.min(Math.max(b.width, b.depth, height), 46) + 26
      desiredCam.current.set(b.x + span * 0.9, height * 0.6 + span * 0.7, b.z + span * 1.05)
    } else {
      // no selection — recentre on the whole site (matches the initial view)
      desiredTarget.current.set(0, 4, 0)
      desiredCam.current.set(70, 70, 90)
    }
    active.current = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusNonce])

  useFrame(() => {
    if (!active.current || !controls) return
    camera.position.lerp(desiredCam.current, 0.08)
    controls.target.lerp(desiredTarget.current, 0.08)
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
