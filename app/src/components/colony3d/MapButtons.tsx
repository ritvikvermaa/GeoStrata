import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { MapsControls } from './MapsControls'

/** Above this tilt the view counts as 3D, and the toggle offers to flatten it. */
const TILTED = (12 * Math.PI) / 180
const TILT_3D = (55 * Math.PI) / 180
/** Hold-to-rotate speed, radians per second. */
const SPIN_SPEED = 1.1

/** Rotates the view for as long as the button is held, like Google's rotate arrows. */
function RotateButton({ controls, dir }: { controls: MapsControls; dir: 1 | -1 }) {
  const raf = useRef(0)
  const stop = () => cancelAnimationFrame(raf.current)
  useEffect(() => stop, [])

  const hold = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    let last = performance.now()
    const step = (now: number) => {
      controls.rotateBy(dir * SPIN_SPEED * Math.min((now - last) / 1000, 0.05))
      last = now
      raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }

  const label = dir > 0 ? 'Rotate clockwise' : 'Rotate anticlockwise'
  return (
    <button
      type="button"
      onPointerDown={hold}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      // keyboard activation (no pointer): one 15° step
      onClick={(e) => e.detail === 0 && controls.rotateBy((dir * Math.PI) / 12)}
      className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-muted shadow-panel transition-colors hover:bg-surface-2 hover:text-fg"
      aria-label={label}
      title={`${label} (hold)`}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
        {dir > 0 ? (
          <>
            <path d="M20 12a8 8 0 1 1-2.34-5.66" strokeLinecap="round" />
            <path d="M20 4v5h-5" strokeLinecap="round" strokeLinejoin="round" />
          </>
        ) : (
          <>
            <path d="M4 12a8 8 0 1 0 2.34-5.66" strokeLinecap="round" />
            <path d="M4 4v5h5" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
      </svg>
    </button>
  )
}

/**
 * Map buttons in the corner, as on Google Maps: a 2D / 3D tilt toggle, a
 * compass flanked by rotate arrows (drag the compass to turn the view, click it
 * to face north) and zoom.
 */
export function MapButtons({ controls }: { controls: MapsControls }) {
  const needle = useRef<HTMLSpanElement>(null)
  const [tilted, setTilted] = useState(() => controls.tilt > TILTED)

  // The needle follows the view directly, outside React, so it never lags a frame;
  // React only hears about it when the 2D / 3D label has to change.
  useEffect(() => {
    const sync = () => {
      if (needle.current) needle.current.style.transform = `rotate(${controls.heading}rad)`
      setTilted(controls.tilt > TILTED)
    }
    sync()
    controls.addEventListener('change', sync)
    return () => controls.removeEventListener('change', sync)
  }, [controls])

  // Dragging around the compass turns the view with the pointer; a plain click faces north.
  const drag = useRef<{ angle: number; moved: number } | null>(null)
  const angleAt = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2))
  }
  const onCompassDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { angle: angleAt(e), moved: 0 }
  }
  const onCompassMove = (e: React.PointerEvent) => {
    if (!drag.current) return
    const a = angleAt(e)
    let d = a - drag.current.angle
    d = Math.atan2(Math.sin(d), Math.cos(d))
    drag.current.angle = a
    drag.current.moved += Math.abs(d)
    // the needle (north) follows the pointer round the dial
    if (d !== 0) controls.rotateBy(d)
  }
  const onCompassUp = () => {
    const wasClick = drag.current !== null && drag.current.moved < 0.05
    drag.current = null
    if (wasClick) controls.resetNorth()
  }

  const btn =
    'flex h-10 w-10 items-center justify-center bg-surface text-fg transition-colors hover:bg-surface-2 focus-visible:z-10'

  return (
    <div className="absolute bottom-4 right-4 flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={() => controls.tiltTo(tilted ? 0 : TILT_3D)}
        className={`${btn} rounded-md border border-border font-display text-sm font-semibold shadow-panel`}
        title={tilted ? 'Look straight down' : 'Tilt to 3D'}
        aria-label={tilted ? 'Switch to 2D view' : 'Switch to 3D view'}
      >
        {tilted ? '2D' : '3D'}
      </button>

      <div className="flex items-center gap-1">
        <RotateButton controls={controls} dir={-1} />
        <button
          type="button"
          onPointerDown={onCompassDown}
          onPointerMove={onCompassMove}
          onPointerUp={onCompassUp}
          onPointerCancel={() => (drag.current = null)}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && controls.resetNorth()}
          className={`${btn} cursor-grab touch-none rounded-full border border-border shadow-panel active:cursor-grabbing`}
          title="Drag to rotate · click to face north"
          aria-label="Reset to north"
        >
          <span ref={needle} className="relative block h-6 w-2" aria-hidden>
            <span
              className="absolute inset-x-0 top-0 h-1/2 bg-danger"
              style={{ clipPath: 'polygon(50% 0, 100% 100%, 0 100%)' }}
            />
            <span
              className="absolute inset-x-0 bottom-0 h-1/2 bg-muted"
              style={{ clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }}
            />
          </span>
        </button>
        <RotateButton controls={controls} dir={1} />
      </div>

      <div className="flex flex-col overflow-hidden rounded-md border border-border shadow-panel">
        <button type="button" onClick={() => controls.zoomBy(0.6)} className={btn} aria-label="Zoom in" title="Zoom in">
          <span className="text-lg leading-none">+</span>
        </button>
        <div className="h-px bg-border" />
        <button type="button" onClick={() => controls.zoomBy(1 / 0.6)} className={btn} aria-label="Zoom out" title="Zoom out">
          <span className="text-lg leading-none">−</span>
        </button>
      </div>
    </div>
  )
}

/** A one-line reminder of the gestures; it goes away once the user moves the view. */
export function GestureHint({ controls }: { controls: MapsControls }) {
  const [show, setShow] = useState(true)
  useEffect(() => {
    const hide = () => setShow(false)
    controls.addEventListener('start', hide)
    const t = window.setTimeout(hide, 9000)
    return () => {
      controls.removeEventListener('start', hide)
      window.clearTimeout(t)
    }
  }, [controls])

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, delay: 0.6 }}
          className="pointer-events-none absolute bottom-4 left-1/2 hidden -translate-x-1/2 rounded-full bg-fg/80 px-4 py-1.5 text-xs text-surface backdrop-blur md:block"
        >
          Drag or two-finger swipe to move · Pinch or scroll to zoom · Shift + swipe, right-drag or the compass to rotate &amp; tilt
        </motion.div>
      )}
    </AnimatePresence>
  )
}
