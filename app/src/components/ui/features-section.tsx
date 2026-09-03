import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'motion/react'
import { Reveal, Stagger, Item } from '@/components/ui/motion'
import {
  IconSearch,
  IconTarget,
  IconBuilding,
  IconLayers,
  IconMap,
  IconDownload,
} from '@/lib/icons'

const features = [
  {
    icon: IconSearch,
    title: 'Search by ULPIN or address',
    body: 'Type a ULPIN or a street address and jump straight to the parcel. Every search is deep-linked, so the result is shareable too.',
  },
  {
    icon: IconTarget,
    title: 'Click to inspect',
    body: 'Select any volume to open the inspector — owner, tenure, land use, rights and restrictions, plus the full unit breakdown.',
  },
  {
    icon: IconBuilding,
    title: 'Floor-by-floor units',
    body: 'Buildings render as glass massing. Filter by a single floor or a floor range to isolate exactly the units you care about.',
  },
  {
    icon: IconLayers,
    title: 'Layer & floor filters',
    body: 'Toggle land-use categories, narrow the floor range, and recentre the camera on the current selection in one click.',
  },
  {
    icon: IconMap,
    title: 'Shareable views',
    body: 'Selection and filter state live in the URL. Send a link and the recipient lands on the same parcel with the same filters.',
  },
  {
    icon: IconDownload,
    title: 'Parcel reports',
    body: 'Export a sectioned PDF (or CSV) for any parcel: details, a units table and a summary — timestamped and page-numbered.',
  },
]

export function FeaturesSection() {
  const wrap = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: wrap,
    offset: ['start end', 'end start'],
  })
  const imgY = useTransform(scrollYProgress, [0, 1], ['-6%', '10%'])
  const imgScale = useTransform(scrollYProgress, [0, 1], [1.12, 1])

  return (
    <section className="py-16 md:py-28">
      <div className="mx-auto max-w-5xl space-y-14 px-6">
        <div className="relative z-10 grid items-center gap-4 md:grid-cols-2 md:gap-12">
          <Reveal as="h2" className="text-3xl font-semibold tracking-tight sm:text-4xl">
            One viewer for the whole cadastre — ground to rooftop
          </Reveal>
          <Reveal as="p" className="max-w-sm text-muted sm:ml-auto" delay={0.08}>
            Search by ULPIN or address, inspect what you click, and filter a building
            floor by floor. The mock API mirrors the production contract, so nothing
            changes when the real backend arrives.
          </Reveal>
        </div>

        <Reveal
          className="relative rounded-3xl border border-border bg-surface p-3 shadow-panel md:-mx-8"
          y={40}
        >
          <div ref={wrap} className="aspect-[88/36] relative overflow-hidden rounded-2xl">
            <div className="bg-gradient-to-t from-bg absolute inset-0 z-10 to-transparent" />
            <motion.img
              src="https://images.unsplash.com/photo-1444723121867-7a241cacace9?auto=format&fit=crop&w=2800&q=80"
              className="absolute inset-0 h-full w-full object-cover"
              alt="Aerial view of a dense city grid"
              width={2797}
              height={1137}
              loading="lazy"
              style={{ y: imgY, scale: imgScale }}
            />
          </div>
        </Reveal>

        <Stagger className="relative mx-auto grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, body }) => (
            <Item key={title}>
              <motion.div
                className="group h-full rounded-2xl border border-border bg-surface p-5 shadow-panel"
                whileHover={{ y: -4 }}
                transition={{ type: 'spring', stiffness: 300, damping: 22 }}
              >
                <div className="flex size-9 items-center justify-center rounded-lg bg-surface-2 text-accent transition-colors group-hover:bg-accent group-hover:text-accent-fg">
                  <Icon />
                </div>
                <h3 className="mt-4 text-sm font-semibold">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{body}</p>
              </motion.div>
            </Item>
          ))}
        </Stagger>
      </div>
    </section>
  )
}
