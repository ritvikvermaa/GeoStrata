import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import Header from '../components/Header'
import FilterPanel from '../components/FilterPanel'
import ColonyMap from '../components/map/ColonyMap'
import ColonyViewer from '../components/colony3d/ColonyViewer'
import BuildingPanel from '../components/BuildingPanel'
import ErrorBoundary from '../components/ErrorBoundary'
import { useColony } from '../lib/colonyStore'
import { IconChevron, IconLayers } from '../lib/icons'

const fade = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.4, ease: 'easeOut' },
} as const

/**
 * The 2D map of the colony; clicking a building swaps in the 3D viewer framed
 * on that building. The land-class filters drive both.
 */
export default function Dashboard() {
  const { selected, filtersActive } = useColony()
  const [sidebarOpen, setSidebarOpen] = useState(
    () => typeof window === 'undefined' || window.innerWidth >= 1024,
  )

  return (
    <motion.div className="flex h-screen flex-col" {...fade}>
      <Header />

      <div className="relative flex min-h-0 flex-1">
        <div
          className={`hidden shrink-0 border-r border-border bg-surface transition-[width] duration-200 lg:block ${
            sidebarOpen ? 'w-[300px]' : 'w-0 overflow-hidden'
          }`}
        >
          <FilterPanel />
        </div>

        <button
          type="button"
          onClick={() => setSidebarOpen((v) => !v)}
          className="absolute top-3 z-30 hidden items-center rounded-r-md border border-l-0 border-border bg-surface px-1 py-2 text-muted shadow-panel hover:text-fg lg:flex"
          style={{ left: sidebarOpen ? 300 : 0 }}
          aria-label={sidebarOpen ? 'Collapse filters' : 'Expand filters'}
        >
          <IconChevron className={sidebarOpen ? 'rotate-180' : ''} />
        </button>

        <main className="relative isolate min-w-0 flex-1">
          <AnimatePresence initial={false}>
            {selected ? (
              <motion.div key="3d" className="absolute inset-0" {...fade}>
                <div className="absolute inset-0 sm:right-[360px]">
                  <ErrorBoundary label="The 3D viewer failed to render">
                    <ColonyViewer />
                  </ErrorBoundary>
                </div>
                <BuildingPanel />
              </motion.div>
            ) : (
              <motion.div key="map" className="absolute inset-0" {...fade}>
                <ErrorBoundary label="The 2D map failed to render">
                  <ColonyMap />
                </ErrorBoundary>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="btn-ghost absolute bottom-8 left-4 z-[1001] shadow-panel lg:hidden"
          >
            <IconLayers />
            Filters
            {filtersActive && <span className="h-2 w-2 rounded-full bg-accent" />}
          </button>
        </main>

        {sidebarOpen && (
          <div className="absolute inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
            <div className="absolute inset-y-0 left-0 w-[85%] max-w-[320px] bg-surface shadow-panel">
              <FilterPanel onClose={() => setSidebarOpen(false)} />
            </div>
          </div>
        )}
      </div>
    </motion.div>
  )
}
