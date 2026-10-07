import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { motion, AnimatePresence } from 'motion/react'
import * as THREE from 'three'
import { STAGES, type StageId } from '@/pipeline/pipelineData'
import { buildings } from '@/data/colony'

/*
 * The hand-off between the landing page and the dashboard: a cloud of survey
 * points drifts, is drawn into a vortex, then spirals down into a building one
 * floor at a time — while the five pipeline stages tick through alongside, so
 * the animation doubles as a walkthrough of how a 3D parcel record is made.
 */

/** Stage windows, in seconds from the start of the sequence. */
const TIMELINE: Record<StageId, [number, number]> = {
  ingest: [0, 1.5],
  extract: [1.5, 3.2],
  geometry: [3.2, 5.6],
  review: [5.6, 7.0],
  issue: [7.0, 8.4],
}
const END = 8.4
/** Fade into the dashboard's paper background before navigating. */
const OUTRO = 0.6

const CAPTIONS: Record<StageId, string> = {
  ingest: 'Fusing LiDAR, drone imagery and GIS layers into one point cloud',
  extract: 'Proposing footprints and segmenting the structure floor by floor',
  geometry: 'Reconstructing every floor as a closed, reproducible 3D solid',
  review: 'Checking overlaps, nesting and air-rights before anything is issued',
  issue: 'Minting the permanent 3D ULPIN for each volume',
}

// The building the points settle into, in scene units (about half a metre each).
const W = 10
const D = 11
const FLOORS = 12
const FLOOR_H = 1.55
const H = FLOORS * FLOOR_H

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1)
  return t * t * (3 - 2 * t)
}

/** Point targets tracing the tower, plus a random start for each in a loose cloud. */
function buildPoints() {
  const target: number[] = []
  const kind: number[] = [] // 0 structure lines, 1 glazing, 2 ground
  const add = (x: number, y: number, z: number, k: number) => {
    target.push(x, y, z)
    kind.push(k)
  }
  const line = (a: number[], b: number[], step: number, k: number) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const n = Math.max(2, Math.round(len / step))
    for (let i = 0; i <= n; i++) {
      const t = i / n
      add(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, k)
    }
  }
  const rect = (y: number, w: number, d: number, step: number, k: number) => {
    const c = [
      [-w / 2, y, -d / 2],
      [w / 2, y, -d / 2],
      [w / 2, y, d / 2],
      [-w / 2, y, d / 2],
    ]
    for (let i = 0; i < 4; i++) line(c[i], c[(i + 1) % 4], step, k)
  }

  // floor plates
  for (let f = 0; f <= FLOORS; f++) rect(f * FLOOR_H, W, D, 0.26, 0)
  // corner columns
  for (const [x, z] of [
    [-W / 2, -D / 2],
    [W / 2, -D / 2],
    [W / 2, D / 2],
    [-W / 2, D / 2],
  ])
    line([x, 0, z], [x, H, z], 0.14, 0)
  // mullions on every face
  const mullion = 1.25
  for (let x = -W / 2 + mullion; x < W / 2 - 0.3; x += mullion) {
    line([x, 0, -D / 2], [x, H, -D / 2], 0.32, 0)
    line([x, 0, D / 2], [x, H, D / 2], 0.32, 0)
  }
  for (let z = -D / 2 + mullion; z < D / 2 - 0.3; z += mullion) {
    line([-W / 2, 0, z], [-W / 2, H, z], 0.32, 0)
    line([W / 2, 0, z], [W / 2, H, z], 0.32, 0)
  }
  // rooftop plant room
  rect(H + 1.6, 3.4, 3.4, 0.2, 0)
  for (const [x, z] of [
    [-1.7, -1.7],
    [1.7, -1.7],
    [1.7, 1.7],
    [-1.7, 1.7],
  ])
    line([x, H, z], [x, H + 1.6, z], 0.2, 0)

  // glazing: a faint fill across each face
  let seed = 7
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  for (let i = 0; i < 1600; i++) {
    const face = Math.floor(rand() * 4)
    const u = rand() - 0.5
    const y = rand() * H
    if (face === 0) add(u * W, y, -D / 2, 1)
    else if (face === 1) add(u * W, y, D / 2, 1)
    else if (face === 2) add(-W / 2, y, u * D, 1)
    else add(W / 2, y, u * D, 1)
  }

  // the plot it stands on, and a survey ring around it
  rect(0, W + 6, D + 6, 0.3, 2)
  for (let i = 0; i < 260; i++) {
    const a = (i / 260) * Math.PI * 2
    add(Math.cos(a) * 12.5, 0, Math.sin(a) * 12.5, 2)
  }

  const n = kind.length
  const start = new Float32Array(n * 3)
  const seeds = new Float32Array(n)
  const delay = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    // a wide, flattened shell of points around the site
    const a = rand() * Math.PI * 2
    const r = 16 + rand() * 34
    start[i * 3] = Math.cos(a) * r
    start[i * 3 + 1] = -4 + rand() * 30
    start[i * 3 + 2] = Math.sin(a) * r
    seeds[i] = rand()
    // the ground settles first, then the tower rises floor by floor
    const y = target[i * 3 + 1]
    delay[i] = (kind[i] === 2 ? 0 : 0.05 + (y / (H + 1.6)) * 0.5) + seeds[i] * 0.06
  }
  return {
    target: new Float32Array(target),
    kind: new Float32Array(kind),
    start,
    seeds,
    delay,
  }
}

const vertex = /* glsl */ `
  attribute vec3 aStart;
  attribute float aSeed;
  attribute float aDelay;
  attribute float aKind;
  uniform float uTime;
  uniform float uSpin;
  uniform float uSwirl;
  uniform float uForm;
  uniform float uScan;
  uniform float uScanOn;
  uniform float uIssue;
  uniform float uFade;
  uniform float uPR;
  varying vec3 vColor;
  varying float vAlpha;

  vec3 rotY(vec3 p, float a) {
    float c = cos(a), s = sin(a);
    return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
  }

  void main() {
    // 1. a loose cloud, each point bobbing on its own
    vec3 drift = vec3(
      sin(uTime * 0.55 + aSeed * 41.0),
      sin(uTime * 0.43 + aSeed * 17.0) * 0.8,
      cos(uTime * 0.5 + aSeed * 29.0)
    ) * (0.8 + aSeed);
    vec3 p = aStart + drift;

    // 2. a vortex: the cloud tightens around the site, inner points turning faster
    float r = length(p.xz);
    float rr = mix(r, 5.0 + r * 0.3, uSwirl);
    vec2 dir = r > 0.001 ? p.xz / r : vec2(1.0, 0.0);
    p.xz = dir * rr;
    p.y = mix(p.y, 9.0 + (p.y - 9.0) * 0.6, uSwirl);
    p = rotY(p, uSpin * (0.6 + 0.8 * aSeed) * (6.0 / (4.0 + rr * 0.5)));

    // 3. each point spirals down onto its place in the building
    float f = clamp((uForm - aDelay) / 0.4, 0.0, 1.0);
    float e = f * f * (3.0 - 2.0 * f);
    vec3 q = rotY(mix(p, position, e), (1.0 - e) * 2.4);

    vec4 mv = modelViewMatrix * vec4(q, 1.0);
    gl_Position = projectionMatrix * mv;

    float kindSize = aKind < 0.5 ? 1.0 : aKind < 1.5 ? 0.75 : 0.85;
    gl_PointSize = (1.6 + (1.0 - e) * 0.9 * aSeed) * kindSize * uPR * (78.0 / -mv.z);

    vec3 cloud = mix(vec3(0.55, 0.68, 1.0), vec3(0.85, 0.9, 1.0), aSeed);
    vec3 formed = aKind < 0.5 ? vec3(0.42, 0.98, 0.92) : aKind < 1.5 ? vec3(0.3, 0.62, 0.8) : vec3(0.36, 0.8, 0.66);
    vec3 col = mix(cloud, formed, e);

    // 4. a validation scan sweeps up the finished structure
    float band = exp(-pow((position.y - uScan) * 1.4, 2.0)) * e * uScanOn;
    col += vec3(0.75, 1.0, 0.85) * band * 1.4;

    // 5. issuance: the structure warms and brightens
    col = mix(col, vec3(1.0, 0.86, 0.55), uIssue * 0.4 * (aKind < 0.5 ? 1.0 : 0.5));

    float twinkle = 0.75 + 0.25 * sin(uTime * 3.0 + aSeed * 60.0);
    float aCloud = (0.4 + aSeed * 0.5) * twinkle;
    float aFormed = aKind < 0.5 ? 0.95 : aKind < 1.5 ? 0.32 : 0.55;
    vAlpha = mix(aCloud, aFormed, e) * (1.0 + band + uIssue * 0.3) * uFade;
    vColor = col;
  }
`

const fragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.05, d) * vAlpha;
    if (a < 0.003) discard;
    gl_FragColor = vec4(vColor * a, a);
  }
`

function Swarm({ t0 }: { t0: number }) {
  const data = useMemo(() => buildPoints(), [])
  const camera = useThree((s) => s.camera)
  const spin = useRef(0)

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: {
          uTime: { value: 0 },
          uSpin: { value: 0 },
          uSwirl: { value: 0 },
          uForm: { value: 0 },
          uScan: { value: -2 },
          uScanOn: { value: 0 },
          uIssue: { value: 0 },
          uFade: { value: 0 },
          uPR: { value: Math.min(window.devicePixelRatio || 1, 2) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  )

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(data.target, 3))
    g.setAttribute('aStart', new THREE.BufferAttribute(data.start, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(data.seeds, 1))
    g.setAttribute('aDelay', new THREE.BufferAttribute(data.delay, 1))
    g.setAttribute('aKind', new THREE.BufferAttribute(data.kind, 1))
    // points travel well outside their targets' box; never cull them
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 8, 0), 120)
    return g
  }, [data])

  useEffect(() => () => {
    geometry.dispose()
    material.dispose()
  }, [geometry, material])

  useFrame((_, dt) => {
    const s = (performance.now() - t0) / 1000
    const u = material.uniforms
    const [scanA, scanB] = TIMELINE.review

    // the vortex spins up through extraction, carries the points in, then settles
    const omega = 0.08 + 1.9 * smooth(1.2, 2.6, s) * (1 - smooth(4.4, 5.8, s))
    spin.current += omega * Math.min(dt, 0.05)

    u.uTime.value = s
    u.uSpin.value = spin.current
    u.uSwirl.value = smooth(1.3, 3.4, s)
    u.uForm.value = Math.min(Math.max((s - TIMELINE.geometry[0]) / 2.3, 0), 1)
    u.uScan.value = -1 + ((s - scanA) / (scanB - scanA - 0.2)) * (H + 4)
    u.uScanOn.value = smooth(scanA - 0.1, scanA + 0.2, s) * (1 - smooth(scanB - 0.2, scanB, s))
    u.uIssue.value = smooth(TIMELINE.issue[0], TIMELINE.issue[0] + 0.6, s)
    u.uFade.value = smooth(0, 0.8, s)

    // a slow orbit that eases in closer as the building takes shape
    const a = 0.75 + s * 0.11
    const radius = 54 - 9 * smooth(3, 7, s)
    camera.position.set(Math.sin(a) * radius, 14 + 4 * smooth(3, 7, s), Math.cos(a) * radius)
    camera.lookAt(0, 9.5, 0)
  })

  return <points geometry={geometry} material={material} frustumCulled={false} />
}

function currentStage(s: number): number {
  const i = STAGES.findIndex((st) => s < TIMELINE[st.id][1])
  return i === -1 ? STAGES.length - 1 : i
}

/** The particle sequence plus the pipeline read-out. Calls onDone once the outro has faded in. */
export default function Assembly({ onDone }: { onDone: () => void }) {
  const [t0] = useState(() => performance.now())
  const [stage, setStage] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const doneRef = useRef(onDone)
  useEffect(() => {
    doneRef.current = onDone
  }, [onDone])
  const issued0 = buildings[0]

  // Only the stage index lives in React state; the particles run off the clock directly.
  useEffect(() => {
    let raf = 0
    const tick = () => {
      const s = (performance.now() - t0) / 1000
      setStage((cur) => {
        const next = currentStage(s)
        return next === cur ? cur : next
      })
      if (s >= END) {
        setLeaving(true)
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [t0])

  useEffect(() => {
    if (!leaving) return
    const t = window.setTimeout(() => doneRef.current(), OUTRO * 1000)
    return () => window.clearTimeout(t)
  }, [leaving])

  const issued = STAGES[stage].id === 'issue'

  return (
    <motion.div
      className="fixed inset-0 z-50 overflow-hidden bg-[#04070a] text-white"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [30, 13, 34], fov: 42, near: 0.1, far: 500 }}
        gl={{ antialias: true }}
        style={{ position: 'absolute', inset: 0 }}
      >
        <color attach="background" args={['#04070a']} />
        <Swarm t0={t0} />
      </Canvas>

      {/* soft vignette so the read-out sits on a calm field */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(ellipse at 60% 45%, transparent 35%, rgba(0,0,0,0.65) 100%)' }}
      />

      {/* pipeline read-out */}
      <div className="absolute bottom-6 left-4 right-4 sm:bottom-auto sm:left-10 sm:right-auto sm:top-1/2 sm:w-[340px] sm:-translate-y-1/2">
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="mb-4 font-mono text-[10px] uppercase tracking-[0.28em] text-white/45">
            Building the 3D record
          </div>
          <ol className="space-y-1">
            {STAGES.map((st, i) => {
              const state = i < stage ? 'done' : i === stage ? 'active' : 'pending'
              const [a, b] = TIMELINE[st.id]
              return (
                <li key={st.id} className="relative">
                  <div
                    className={`flex items-baseline gap-3 transition-colors duration-500 ${
                      state === 'active' ? 'text-white' : state === 'done' ? 'text-white/55' : 'text-white/25'
                    }`}
                  >
                    <span
                      className={`font-mono text-[11px] transition-colors duration-500 ${
                        state === 'done' ? 'text-[#6ff7e6]' : ''
                      }`}
                    >
                      {state === 'done' ? '✓' : `0${st.n}`}
                    </span>
                    <span className="font-display text-[15px] font-medium sm:text-base">{st.label}</span>
                  </div>
                  <AnimatePresence initial={false}>
                    {state === 'active' && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.35, ease: 'easeOut' }}
                        className="overflow-hidden pl-7"
                      >
                        <p className="pb-1 pt-1 text-xs leading-snug text-white/60">{CAPTIONS[st.id]}</p>
                        <div className="mb-2 h-px w-full bg-white/10">
                          <div
                            className="h-px bg-[#6ff7e6]"
                            style={{ animation: `gs-fill ${b - a}s linear forwards` }}
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              )
            })}
          </ol>
        </motion.div>
      </div>

      {/* the minted identifier */}
      <div className="absolute left-1/2 top-[7%] -translate-x-1/2 text-center sm:left-auto sm:right-[6%] sm:top-1/2 sm:translate-x-0 sm:-translate-y-1/2 sm:text-left">
        <AnimatePresence>
          {issued && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/50">ULPIN issued</div>
              <div className="mt-2 whitespace-nowrap rounded-md border border-[#ffd98c]/40 bg-black/40 px-4 py-2 font-mono text-sm text-[#ffe2a6] shadow-[0_0_40px_-8px_rgba(255,200,110,0.6)] backdrop-blur sm:text-base">
                {issued0.ulpin}
              </div>
              <div className="mt-2 text-xs text-white/45">{issued0.name}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <button
        type="button"
        onClick={() => setLeaving(true)}
        className="absolute right-4 top-4 rounded-full border border-white/20 px-3 py-1 text-xs text-white/60 transition-colors hover:border-white/50 hover:text-white"
      >
        Skip
      </button>

      {/* outro: fade to the dashboard's paper */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-bg"
        initial={{ opacity: 0 }}
        animate={{ opacity: leaving ? 1 : 0 }}
        transition={{ duration: OUTRO, ease: 'easeIn' }}
      />
    </motion.div>
  )
}
