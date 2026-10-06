import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { EarthCanvas, Starfield, WARP_MS, type PlanetLayout } from '@/components/landing/Earth'
import PillNav from '@/components/ui/PillNav'

function useViewport() {
  const read = () => ({ w: window.innerWidth, h: window.innerHeight })
  const [vp, setVp] = useState(read)
  useEffect(() => {
    const onResize = () => setVp(read())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return vp
}

/*
 * The planet is centred horizontally. Its limb rises from the bottom-left
 * corner, peaks at mid-height and falls to the bottom-right corner, so only
 * the top of the globe shows. On narrow screens the globe stays wider than
 * the viewport and the limb leaves through the side edges instead.
 * Coordinates: px from the viewport centre, y up.
 */
function planetLayout(w: number, h: number): PlanetLayout {
  const top = -h * 0.06 // limb peak, a little below mid-height
  const halfChord = w * 0.52
  const sag = top + h / 2 // peak height above the bottom edge
  const r = Math.max((halfChord ** 2 + sag ** 2) / (2 * sag), w * 0.85)
  return { cx: 0, cy: top - r, r }
}

export default function Landing() {
  const { w, h } = useViewport()
  const layout = planetLayout(w, h)
  // Height of the limb at the horizontal centre, measured up from the viewport bottom.
  const horizon = h / 2 + layout.cy + layout.r
  const fontSize = Math.min(w * 0.18, h * 0.3)
  const wordmarkBottom = horizon + fontSize * 0.02

  // Clicking through plays a warp into the planet before handing over to the dashboard.
  const navigate = useNavigate()
  const [warpStart, setWarpStart] = useState<number | null>(null)
  const leaving = warpStart !== null
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const warpTo = (e: MouseEvent) => {
    const link = (e.target as HTMLElement).closest('a')
    if (!link) return
    // Stop the link's own navigation; we navigate when the animation lands.
    e.preventDefault()
    if (leaving) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      navigate('/dashboard')
      return
    }
    setWarpStart(performance.now())
    timer.current = window.setTimeout(() => navigate('/dashboard'), WARP_MS + 80)
  }

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  return (
    <div className="fixed inset-0 overflow-hidden bg-black text-white">
      {/* Stars rush outward during the warp */}
      <motion.div
        aria-hidden
        className="absolute inset-0"
        animate={leaving ? { scale: 2.2, opacity: 0 } : { scale: 1, opacity: 1 }}
        transition={{ duration: WARP_MS / 1000, ease: [0.55, 0, 0.9, 0.4] }}
      >
        <Starfield />
      </motion.div>

      {/* Button and wordmark, resting on the planet's limb */}
      <div
        className="absolute inset-x-0 flex flex-col items-center px-4"
        style={{ bottom: wordmarkBottom }}
      >
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={leaving ? { opacity: 0, y: -16, filter: 'blur(8px)' } : { opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={leaving ? { duration: 0.35, ease: 'easeIn' } : { duration: 0.9, delay: 0.8 }}
          className="relative z-20"
          onClickCapture={warpTo}
        >
          <PillNav
            items={[{ label: 'Open dashboard', href: '/dashboard' }]}
            mobileMenu={false}
            initialLoadAnimation={false}
            frameWidth="1px"
            wrapperClassName="relative"
            ease="power2.easeOut"
            // Black pill inside a white ring; on hover a white fill rises and the label turns black.
            baseColor="#ffffff"
            pillColor="#000000"
            hoveredPillTextColor="#000000"
            pillTextColor="#ffffff"
          />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={
            leaving
              ? { opacity: 0, y: -60, scale: 1.08, filter: 'blur(14px)' }
              : { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }
          }
          transition={leaving ? { duration: 0.6, ease: [0.4, 0, 1, 1] } : { duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
          className="mt-7 select-none whitespace-nowrap font-['Anton'] font-normal uppercase leading-[0.85] tracking-[0.005em]"
          style={{ fontSize }}
        >
          <span
            className="inline-block"
            style={{
              // Widen the letters without making them taller.
              transform: 'scaleX(1.15)',
              // The gradient only paints inside this box; pad it so the round letters' tops
              // (G, O, S rise slightly above the flat ones) aren't clipped, without moving the text.
              paddingTop: '0.1em',
              marginTop: '-0.1em',
              backgroundImage:
                'linear-gradient(to bottom, #ffffff 20%, rgba(255,255,255,0.6) 58%, rgba(255,255,255,0) 100%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}
          >
            GeoStrata
          </span>
        </motion.h1>
      </div>

      {/* The earth, in front of the wordmark */}
      <motion.div
        aria-hidden
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 2.2 }}
        className="pointer-events-none absolute inset-0 z-10"
      >
        <EarthCanvas layout={layout} warpStart={warpStart} />
      </motion.div>

      {/* Final fade into the dashboard's paper background as the dive completes */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-40 bg-bg"
        initial={{ opacity: 0 }}
        animate={{ opacity: leaving ? 1 : 0 }}
        transition={leaving ? { duration: 0.55, delay: WARP_MS / 1000 - 0.55, ease: 'easeIn' } : { duration: 0 }}
      />

    </div>
  )
}
