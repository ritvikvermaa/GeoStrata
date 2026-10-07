import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import * as THREE from 'three'

/** Where the planet sits, in CSS pixels relative to the viewport centre (y up). */
export interface PlanetLayout {
  cx: number
  cy: number
  r: number
}

// Radians per second; one turn takes about ten minutes.
const SPIN = 0.0105
// Light from the left and slightly behind, so the terminator crosses the visible cap:
// day on the left, night on the right.
const SUN = new THREE.Vector3(-0.85, 0.2, 0.02).normalize()
const ATMOSPHERE_SCALE = 1.028

/** Length of the click-through "warp": spin up, rise to centre, then dive into the surface. */
export const WARP_MS = 2600
// Extra spin at the height of the warp, in radians per second.
const WARP_SPIN = 5.5
// How many times larger the planet is at the end of the dive than after the rise.
const WARP_ZOOM = 9

const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1)
const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2)
const easeInCubic = (x: number) => x * x * x

const surfaceVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vT;
  varying vec3 vB;
  void main() {
    vUv = uv;
    mat3 m = mat3(modelMatrix);
    vN = normalize(m * normal);
    // Analytic tangent frame for a UV sphere: +u runs east, +v runs north.
    vT = normalize(m * vec3(normal.z, 0.0, -normal.x));
    vB = cross(vN, vT);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const surfaceFragment = /* glsl */ `
  uniform sampler2D uDay;
  uniform sampler2D uSpec;
  uniform sampler2D uNormal;
  uniform vec3 uSun;
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vT;
  varying vec3 vB;

  vec3 aces(vec3 x) {
    return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
  }

  void main() {
    vec3 V = vec3(0.0, 0.0, 1.0); // orthographic camera looking down -z
    vec3 Ng = normalize(vN);
    vec3 nm = texture2D(uNormal, vUv).xyz * 2.0 - 1.0;
    vec3 N = normalize(normalize(vT) * nm.x * 0.7 + normalize(vB) * nm.y * 0.7 + Ng * nm.z);

    float NdL = dot(Ng, uSun);
    float lit = max(dot(N, uSun), 0.0);
    // Soft terminator: sunlight fades over a few degrees, as it does through the atmosphere.
    float sunlit = smoothstep(-0.08, 0.12, NdL);

    vec3 ground = texture2D(uDay, vUv).rgb;
    vec3 col = ground * lit * sunlit * 1.9;
    // Faint earthshine so the night side is a dark planet, not a hole.
    col += ground * vec3(0.55, 0.65, 1.0) * 0.012;

    // Sun glint off open water.
    float water = texture2D(uSpec, vUv).r;
    vec3 H = normalize(uSun + V);
    float nh = max(dot(Ng, H), 0.0);
    col += vec3(1.0, 0.88, 0.72) * water * (pow(nh, 220.0) * 1.1 + pow(nh, 14.0) * 0.05) * smoothstep(0.0, 0.15, NdL);



    // Thin warm band where sunlight grazes the surface.
    float dusk = exp(-pow((NdL - 0.02) * 12.0, 2.0));
    col += vec3(1.0, 0.5, 0.25) * dusk * ground * 0.25;

    // Atmosphere: blue haze thickening toward the limb, only where the sun reaches.
    float fres = pow(1.0 - max(dot(Ng, V), 0.0), 2.4);
    float atmLit = smoothstep(-0.3, 0.55, NdL);
    vec3 sky = vec3(0.28, 0.55, 1.0);
    col = mix(col, sky * 1.2 * atmLit, fres * 0.45 * atmLit);
    col += sky * 0.025 * lit;

    col = aces(col * 0.9);
    gl_FragColor = vec4(pow(col, vec3(1.0 / 2.2)), 1.0);
  }
`

const haloVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`

const haloFragment = /* glsl */ `
  uniform vec3 uCenter;
  uniform float uRadius;
  uniform float uScale;
  uniform vec3 uSun;
  varying vec3 vWorld;
  void main() {
    vec3 rel = vWorld - uCenter;
    // Distance from the planet's limb in screen space, 0 at the limb and 1 at the shell's edge.
    float t = (length(rel.xy) - uRadius) / (uRadius * (uScale - 1.0));
    float glow = pow(clamp(1.0 - t, 0.0, 1.0), 2.6);
    float sun = smoothstep(-0.35, 0.5, dot(normalize(rel), uSun));
    vec3 c = mix(vec3(0.35, 0.62, 1.0), vec3(0.62, 0.8, 1.0), glow * glow) * glow * sun * 1.15;
    gl_FragColor = vec4(pow(c, vec3(1.0 / 2.2)), 0.0);
  }
`

const TEXTURES = ['/textures/day.jpg', '/textures/specular.jpg', '/textures/normal.jpg']
// Start decoding as soon as this module loads, not when the canvas first mounts.
useLoader.preload(THREE.TextureLoader, TEXTURES)

function Planet({
  layout,
  warpStart,
  onReady,
}: {
  layout: PlanetLayout
  warpStart: number | null
  onReady?: () => void
}) {
  const root = useRef<THREE.Group>(null)
  const spin = useRef<THREE.Group>(null)
  const [day, spec, normal] = useLoader(THREE.TextureLoader, TEXTURES)

  const surface = useMemo(() => {
    day.colorSpace = THREE.SRGBColorSpace
    for (const t of [day, spec, normal]) t.anisotropy = 16
    return new THREE.ShaderMaterial({
      vertexShader: surfaceVertex,
      fragmentShader: surfaceFragment,
      uniforms: {
        uDay: { value: day },
        uSpec: { value: spec },
        uNormal: { value: normal },
        uSun: { value: SUN },
      },
    })
  }, [day, spec, normal])

  const halo = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: haloVertex,
        fragmentShader: haloFragment,
        uniforms: {
          uCenter: { value: new THREE.Vector3() },
          uRadius: { value: 1 },
          uScale: { value: ATMOSPHERE_SCALE },
          uSun: { value: SUN },
        },
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        // Pure additive colour that leaves alpha alone, so the glow lays over the page beneath.
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
      }),
    [],
  )
  const size = useThree((st) => st.size)

  // Report ready only after a couple of real frames, once the textures are on the GPU and
  // the shaders are compiled, so the reveal never starts on a hitching or empty canvas.
  const frames = useRef(0)
  const readyRef = useRef(onReady)
  readyRef.current = onReady

  useFrame((_, dt) => {
    if (frames.current < 2 && ++frames.current === 2) readyRef.current?.()

    const p = warpStart === null ? 0 : clamp01((performance.now() - warpStart) / WARP_MS)

    // Rise: the planet lifts to the centre of the screen while pulling back a little,
    // to a large globe that still slightly overflows the top and bottom edges.
    const rise = easeInOutCubic(clamp01(p / 0.45))
    const globeR = Math.min(Math.min(size.width, size.height) * 0.56, layout.r)
    const cy = layout.cy * (1 - rise)
    const riseR = layout.r + (globeR - layout.r) * rise
    // Dive: it then swells until the surface fills the view, accelerating to the end,
    // drifting right so the zoom lands on the daylit side rather than the night.
    const dive = easeInCubic(clamp01((p - 0.4) / 0.6))
    const r = riseR * (1 + (WARP_ZOOM - 1) * dive)
    const cx = layout.cx + 0.45 * r * dive
    // Spin: winds up fast so the surface is already racing as it rises.
    const whirl = easeInCubic(clamp01(p / 0.5))
    // Push the sphere back as it grows so its near face stays in front of the camera.
    const cz = -r

    if (root.current) {
      root.current.position.set(cx, cy, cz)
      root.current.scale.setScalar(r)
    }
    halo.uniforms.uCenter.value.set(cx, cy, cz)
    halo.uniforms.uRadius.value = r
    if (spin.current) spin.current.rotation.y += (SPIN + WARP_SPIN * whirl) * dt
  })

  return (
    <group ref={root} position={[layout.cx, layout.cy, -layout.r]} scale={layout.r}>
      {/* Axial tilt, with the north pole leaning away so mid-latitudes face the viewer. */}
      <group rotation={[-0.42, 0, 0.3]}>
        <group ref={spin} rotation={[0, 2.8, 0]}>
          <mesh material={surface}>
            <sphereGeometry args={[1, 160, 160]} />
          </mesh>
        </group>
      </group>
      <mesh material={halo} scale={ATMOSPHERE_SCALE}>
        <sphereGeometry args={[1, 96, 96]} />
      </mesh>
    </group>
  )
}

/** The planet. Renders transparent so whatever sits behind the canvas shows around it. */
export function EarthCanvas({
  layout,
  warpStart = null,
  onReady,
}: {
  layout: PlanetLayout
  warpStart?: number | null
  /** fired once the planet has drawn its first frames */
  onReady?: () => void
}) {
  return (
    <Canvas
      orthographic
      camera={{ position: [0, 0, 1000], zoom: 1, near: 1, far: 200000 }}
      dpr={[1, 2]}
      flat
      gl={{ antialias: true, alpha: true, premultipliedAlpha: true }}
      style={{ background: 'transparent' }}
    >
      <Suspense fallback={null}>
        <Planet layout={layout} warpStart={warpStart} onReady={onReady} />
      </Suspense>
    </Canvas>
  )
}

/** Still star field drawn once to a 2D canvas: no twinkle, no drift, just a fixed sky. */
export function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = window.innerWidth
      const h = window.innerHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)

      // Seeded so the sky is identical on every load and resize.
      let seed = 1337
      const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
      // Star temperatures from blue-white to warm.
      const tints = ['255,255,255', '235,242,255', '220,232,255', '255,244,232', '255,236,214']
      const count = Math.round((w * h) / 1900)

      for (let i = 0; i < count; i++) {
        const x = rand() * w
        const y = rand() * h
        // Most stars are faint; a handful are bright.
        const m = Math.pow(rand(), 5)
        const radius = 0.35 + m * 1.05
        const alpha = 0.18 + m * 0.75 + rand() * 0.12
        const tint = tints[Math.floor(rand() * tints.length)]
        if (m > 0.45) {
          const g = ctx.createRadialGradient(x, y, 0, x, y, radius * 4)
          g.addColorStop(0, `rgba(${tint},${alpha * 0.35})`)
          g.addColorStop(1, `rgba(${tint},0)`)
          ctx.fillStyle = g
          ctx.beginPath()
          ctx.arc(x, y, radius * 4, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.fillStyle = `rgba(${tint},${Math.min(alpha, 1)})`
        ctx.beginPath()
        ctx.arc(x, y, radius, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    draw()
    window.addEventListener('resize', draw)
    return () => window.removeEventListener('resize', draw)
  }, [])

  return <canvas ref={ref} className="h-full w-full" />
}
