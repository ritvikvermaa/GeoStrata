import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { MotionConfig, motion, useScroll, useTransform } from 'motion/react'
import Logo from '@/components/Logo'
import { FeaturesSection } from '@/components/ui/features-section'
import { EASE, Reveal, Stagger, Item } from '@/components/ui/motion'
import {
  IconArrowRight,
  IconGrid,
  IconMap,
  IconSearch,
  IconTarget,
  IconDownload,
} from '@/lib/icons'

const HEADLINE = ['See who owns what —', 'parcel by parcel,', 'floor by floor.']

const STATS = [
  ['10', 'parcels in the sample city'],
  ['Ground → roof', 'vertical units per building'],
  ['1 URL', 'captures every selection & filter'],
  ['PDF + CSV', 'one-click parcel reports'],
]

const STEPS = [
  {
    icon: IconGrid,
    title: 'Open the 3D city',
    body: 'A 3×3 block grid of parcels on a real street network — the road grid, a metro line and the flyovers are all selectable infrastructure in their own right.',
  },
  {
    icon: IconSearch,
    title: 'Find a parcel',
    body: 'Search by ULPIN or address, or just orbit and click. Two-finger swipe orbits, drag pans, pinch zooms — the camera never yanks you around.',
  },
  {
    icon: IconDownload,
    title: 'Inspect & export',
    body: 'Read the ownership and rights metadata, drill into floors and individual units, then generate a timestamped report.',
  },
]

export default function Landing() {
  const heroRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })
  const glowY = useTransform(scrollYProgress, [0, 1], ['0%', '40%'])
  const glowOpacity = useTransform(scrollYProgress, [0, 1], [0.9, 0])

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col overflow-x-clip bg-bg">
        <motion.header
          className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-transparent px-5 backdrop-blur-sm sm:px-8"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EASE }}
        >
          <Logo />
          <Link
            to="/dashboard"
            className="text-sm font-medium text-muted transition-colors hover:text-fg"
          >
            Open dashboard →
          </Link>
        </motion.header>

        <main className="flex-1">
          {/* ---------------------------------------------------------------- Hero */}
          <section ref={heroRef} className="relative">
            {/* animated ambient background */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <motion.div
                className="absolute left-1/2 top-[-10%] h-[520px] w-[820px] -translate-x-1/2 rounded-full blur-3xl"
                style={{
                  y: glowY,
                  opacity: glowOpacity,
                  background:
                    'radial-gradient(closest-side, rgb(37 99 235 / 0.16), transparent)',
                }}
                animate={{ scale: [1, 1.08, 1] }}
                transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
              />
              <div
                className="absolute inset-0 opacity-[0.4]"
                style={{
                  backgroundImage:
                    'linear-gradient(rgb(15 23 42 / 0.05) 1px, transparent 1px), linear-gradient(90deg, rgb(15 23 42 / 0.05) 1px, transparent 1px)',
                  backgroundSize: '56px 56px',
                  maskImage:
                    'radial-gradient(ellipse 70% 60% at 50% 0%, black, transparent 75%)',
                  WebkitMaskImage:
                    'radial-gradient(ellipse 70% 60% at 50% 0%, black, transparent 75%)',
                }}
              />
            </div>

            <div className="relative mx-auto w-full max-w-4xl px-5 pb-16 pt-20 sm:px-8 sm:pt-28">
              <Stagger gap={0.12}>
                <Item>
                  <span className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">
                    3D Cadastral Dashboard
                  </span>
                </Item>

                <h1 className="mt-5 text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
                  {HEADLINE.map((line) => (
                    <Item key={line} as="span" className="block">
                      {line}
                    </Item>
                  ))}
                </h1>

                <Item>
                  <p className="mt-7 max-w-2xl text-xl leading-relaxed text-muted sm:text-2xl">
                    GeoStrata renders an entire cadastre in the browser as a navigable
                    3D city. Search a parcel by ULPIN or address, click any volume to
                    read its ownership, rights and restrictions, and walk a building
                    one floor at a time.
                  </p>
                </Item>

                <Item>
                  <div className="mt-10 flex flex-wrap items-center gap-3">
                    <Link
                      to="/dashboard"
                      className="btn-primary group px-6 py-3 text-base sm:text-lg"
                    >
                      Open the dashboard
                      <span className="transition-transform duration-200 group-hover:translate-x-1">
                        <IconArrowRight />
                      </span>
                    </Link>
                    <Link
                      to="/settings"
                      className="btn-ghost px-6 py-3 text-base sm:text-lg"
                    >
                      About this prototype
                    </Link>
                  </div>
                </Item>
              </Stagger>
            </div>

            {/* parallax viewer preview */}
            <HeroPreview progress={scrollYProgress} />
          </section>

          {/* -------------------------------------------------------------- Stats */}
          <section className="border-y border-border bg-surface">
            <Stagger className="mx-auto grid max-w-5xl grid-cols-2 gap-px px-6 sm:grid-cols-4">
              {STATS.map(([big, small]) => (
                <Item
                  key={small}
                  className="flex flex-col gap-1 py-8 text-center sm:py-10"
                >
                  <span className="text-2xl font-bold tracking-tight text-fg sm:text-3xl">
                    {big}
                  </span>
                  <span className="text-xs leading-snug text-muted sm:text-sm">
                    {small}
                  </span>
                </Item>
              ))}
            </Stagger>
          </section>

          {/* ------------------------------------------------------------- Features */}
          <FeaturesSection />

          {/* ------------------------------------------------------------ How it works */}
          <section className="bg-surface py-16 md:py-28">
            <div className="mx-auto max-w-5xl px-6">
              <Reveal as="h2" className="text-3xl font-semibold tracking-tight sm:text-4xl">
                From a blank orbit to a filed report in three moves
              </Reveal>

              <Stagger className="relative mt-14 grid gap-10 md:grid-cols-3" gap={0.14}>
                {/* connecting line */}
                <motion.div
                  className="absolute left-0 right-0 top-5 hidden h-px origin-left bg-border md:block"
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.9, ease: EASE, delay: 0.2 }}
                />
                {STEPS.map(({ icon: Icon, title, body }, i) => (
                  <Item key={title} className="relative">
                    <div className="flex size-10 items-center justify-center rounded-full border border-border bg-bg text-accent">
                      <Icon />
                    </div>
                    <div className="mt-4 text-xs font-semibold uppercase tracking-widest text-muted">
                      Step {i + 1}
                    </div>
                    <h3 className="mt-1 text-lg font-semibold">{title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
                  </Item>
                ))}
              </Stagger>
            </div>
          </section>

          {/* ----------------------------------------------------------- Under the hood */}
          <section className="py-16 md:py-28">
            <div className="mx-auto grid max-w-5xl gap-6 px-6 md:grid-cols-2">
              <Reveal className="rounded-2xl border border-border bg-surface p-7 shadow-panel">
                <div className="flex size-9 items-center justify-center rounded-lg bg-surface-2 text-accent">
                  <IconMap />
                </div>
                <h3 className="mt-4 text-lg font-semibold">A city, not just a plot</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Parcels sit on a full street network — a perimeter ring, avenues and
                  access spurs. A metro line runs through it in an open-cut trench,
                  climbs onto an elevated viaduct with a station, and dives back
                  underground through portals; the ground plane is literally cut open
                  where the trench shows. Flyover decks and ramps round out the
                  infrastructure, and every piece is clickable.
                </p>
              </Reveal>

              <Reveal
                className="rounded-2xl border border-border bg-surface p-7 shadow-panel"
                delay={0.08}
              >
                <div className="flex size-9 items-center justify-center rounded-lg bg-surface-2 text-accent">
                  <IconTarget />
                </div>
                <h3 className="mt-4 text-lg font-semibold">Built to go live unchanged</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Today every parcel, owner and unit comes from an in-memory mock
                  database. But the API client mirrors the production contract
                  endpoint-for-endpoint, so pointing{' '}
                  <code className="kbd">VITE_API_BASE</code> at a real server swaps in
                  live data with zero frontend changes. Stack: Vite + React +
                  TypeScript + Tailwind, with the 3D scene on react-three-fiber and
                  drei.
                </p>
              </Reveal>
            </div>
          </section>

          {/* ---------------------------------------------------------------- CTA band */}
          <section className="px-6 pb-24">
            <Reveal className="mx-auto max-w-5xl overflow-hidden rounded-3xl border border-border bg-primary px-8 py-14 text-center text-primary-fg sm:py-20">
              <h2 className="mx-auto max-w-xl text-3xl font-bold tracking-tight sm:text-4xl">
                Best understood by flying through it.
              </h2>
              <p className="mx-auto mt-3 max-w-md text-sm text-primary-fg/70">
                No sign-in, no setup — the sample city loads straight away.
              </p>
              <motion.div
                className="mt-8"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 320, damping: 20 }}
              >
                <Link
                  to="/dashboard"
                  className="group inline-flex items-center gap-2 rounded-sm bg-accent px-7 py-3.5 text-base font-medium text-accent-fg hover:brightness-110"
                >
                  Start with the experience
                  <span className="transition-transform duration-200 group-hover:translate-x-1">
                    <IconArrowRight />
                  </span>
                </Link>
              </motion.div>
            </Reveal>
          </section>
        </main>

        <footer className="border-t border-border px-5 py-6 text-xs text-muted sm:px-8">
          Prototype · mock data · no backend. See{' '}
          <Link to="/settings" className="text-fg underline underline-offset-2">
            Settings &amp; about
          </Link>
          .
        </footer>
      </div>
    </MotionConfig>
  )
}

/* ------------------------------------------------------------------ HeroPreview */

function HeroPreview({
  progress,
}: {
  progress: ReturnType<typeof useScroll>['scrollYProgress']
}) {
  const y = useTransform(progress, [0, 1], [0, -70])
  const rotate = useTransform(progress, [0, 1], [0, -1.5])

  return (
    <div className="relative mx-auto -mb-16 w-full max-w-5xl px-5 sm:px-8">
      <motion.div
        style={{ y, rotate }}
        initial={{ opacity: 0, y: 60, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.8, ease: EASE, delay: 0.5 }}
        className="relative rounded-2xl border border-border bg-surface p-2 shadow-panel"
      >
        <div className="relative aspect-[16/9] overflow-hidden rounded-xl">
          <img
            src="https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=2400&q=80"
            alt="City skyline seen from above"
            className="absolute inset-0 h-full w-full object-cover"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-surface/40 to-transparent" />

          {/* floating inspector chips */}
          <FloatChip className="left-[6%] top-[16%]" delay={0.9}>
            <IconSearch />
            <span className="font-mono">ULPIN 24-07-0416-00-042</span>
          </FloatChip>
          <FloatChip className="right-[7%] top-[38%]" delay={1.15} float={-10}>
            <IconTarget />
            <span>
              Owner · <span className="text-muted">Meridian Holdings</span>
            </span>
          </FloatChip>
          <FloatChip className="bottom-[14%] left-[12%]" delay={1.4} float={-7}>
            <IconGrid />
            <span>
              Floors <span className="text-muted">3–7 of 12</span>
            </span>
          </FloatChip>
        </div>
      </motion.div>
    </div>
  )
}

function FloatChip({
  children,
  className = '',
  delay = 0,
  float = -8,
}: {
  children: React.ReactNode
  className?: string
  delay?: number
  float?: number
}) {
  return (
    <motion.div
      className={`absolute flex items-center gap-1.5 rounded-full border border-border bg-surface/95 px-3 py-1.5 text-xs font-medium text-fg shadow-panel backdrop-blur ${className}`}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1, y: [0, float, 0] }}
      transition={{
        opacity: { duration: 0.4, delay },
        scale: { duration: 0.4, delay },
        y: { duration: 5, repeat: Infinity, ease: 'easeInOut', delay },
      }}
    >
      {children}
    </motion.div>
  )
}
