import { useMemo } from 'react'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import { areas, powerLines, roads, toLocal, type ColonyArea } from '../../data/colony'
import { LAND_CLASS_COLOR } from '../../lib/landClass'

/** Every road as one flat ribbon mesh laid just above the ground. */
export function Roads() {
  const geom = useMemo(() => {
    const pos: number[] = []
    for (const r of roads) {
      const pts = r.line.map(toLocal)
      const hw = r.width / 2
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i]
        const [bx, bz] = pts[i + 1]
        const len = Math.hypot(bx - ax, bz - az) || 1
        // perpendicular, scaled to half the carriageway
        const nx = (-(bz - az) / len) * hw
        const nz = ((bx - ax) / len) * hw
        const y = 0.06
        pos.push(ax + nx, y, az + nz, bx + nx, y, bz + nz, bx - nx, y, bz - nz)
        pos.push(ax + nx, y, az + nz, bx - nx, y, bz - nz, ax - nx, y, az - nz)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    return g
  }, [])
  return (
    <mesh geometry={geom} renderOrder={1}>
      <meshBasicMaterial color={LAND_CLASS_COLOR.T} transparent opacity={0.4} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  )
}

function AreaPatch({ a }: { a: ColonyArea }) {
  const geom = useMemo(() => {
    const shape = new THREE.Shape()
    a.ring.map(toLocal).forEach(([x, z], i) => (i === 0 ? shape.moveTo(x, -z) : shape.lineTo(x, -z)))
    return new THREE.ShapeGeometry(shape)
  }, [a])
  return (
    <mesh geometry={geom} rotation-x={-Math.PI / 2} position-y={a.cls === 'S' ? 0.05 : 0.04} renderOrder={1}>
      <meshBasicMaterial
        color={LAND_CLASS_COLOR[a.cls]}
        transparent
        opacity={a.cls === 'S' ? 0.35 : 0.14}
        depthWrite={false}
      />
    </mesh>
  )
}

/** Parks and the school campus, as tinted patches on the ground. */
export function Areas({ visible }: { visible: Set<string> }) {
  return (
    <>
      {areas
        .filter((a) => visible.has(a.cls))
        .map((a) => (
          <AreaPatch key={a.osmId} a={a} />
        ))}
    </>
  )
}

const PYLON_H = 24
const PYLON_EVERY = 70
const ARM = [-4.2, 0, 4.2]

/** Overhead power line: lattice pylons at intervals along its route, with sagging conductors. */
export function PowerLine() {
  const { pylons, cables } = useMemo(() => {
    const pylons: { x: number; z: number; rot: number }[] = []
    const cables: THREE.Vector3[][] = []
    for (const l of powerLines) {
      const pts = l.line.map(toLocal)
      // walk the polyline, dropping a pylon every PYLON_EVERY metres and at both ends
      const stops: { x: number; z: number; rot: number }[] = []
      let carry = 0
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i]
        const [bx, bz] = pts[i + 1]
        const len = Math.hypot(bx - ax, bz - az)
        const rot = Math.atan2(bx - ax, bz - az)
        if (i === 0) stops.push({ x: ax, z: az, rot })
        let d = PYLON_EVERY - carry
        while (d < len) {
          stops.push({ x: ax + ((bx - ax) * d) / len, z: az + ((bz - az) * d) / len, rot })
          d += PYLON_EVERY
        }
        carry = len - (d - PYLON_EVERY)
        if (i === pts.length - 2 && carry > 15) stops.push({ x: bx, z: bz, rot })
      }
      pylons.push(...stops)
      for (const off of ARM) {
        for (let i = 0; i < stops.length - 1; i++) {
          const a = stops[i]
          const b = stops[i + 1]
          const seg: THREE.Vector3[] = []
          for (let k = 0; k <= 12; k++) {
            const t = k / 12
            const ox = Math.cos(a.rot) * off
            const oz = -Math.sin(a.rot) * off
            const sag = 4 * t * (1 - t) * 2.2
            seg.push(new THREE.Vector3(a.x + (b.x - a.x) * t + ox, PYLON_H - 1 - sag, a.z + (b.z - a.z) * t + oz))
          }
          cables.push(seg)
        }
      }
    }
    return { pylons, cables }
  }, [])

  const color = LAND_CLASS_COLOR.U
  return (
    <group>
      {pylons.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]} rotation-y={p.rot}>
          {/* tapering mast, cross-arm and footing */}
          <mesh position-y={PYLON_H / 2} castShadow>
            <cylinderGeometry args={[0.35, 1.4, PYLON_H, 4, 1, true]} />
            <meshStandardMaterial color={color} wireframe />
          </mesh>
          <mesh position-y={PYLON_H - 1}>
            <boxGeometry args={[9.4, 0.35, 0.35]} />
            <meshStandardMaterial color={color} />
          </mesh>
          <mesh position-y={0.2}>
            <boxGeometry args={[2.6, 0.4, 2.6]} />
            <meshStandardMaterial color="#9a8f84" />
          </mesh>
        </group>
      ))}
      {cables.map((c, i) => (
        <Line key={i} points={c} color={color} lineWidth={1.2} transparent opacity={0.85} />
      ))}
    </group>
  )
}
