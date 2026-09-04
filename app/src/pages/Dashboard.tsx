import { useState } from 'react'
import Header from '../components/Header'
import FilterPanel from '../components/FilterPanel'
import SectorMap from '../components/map/SectorMap'
import ViewerPanel from '../components/viewer/ViewerPanel'
import ErrorBoundary from '../components/ErrorBoundary'
import InspectorDrawer from '../components/InspectorDrawer'
import { useDashboard } from '../lib/dashboardStore'
import { IconLayers, IconChevron, IconArrowRight } from '../lib/icons'

type View = 'map' | 'sector'

export default function Dashboard() {
  const { filtersActive, selectedUlpin, select } = useDashboard()
  const [view, setView] = useState<View>('map')
  const [sidebarOpen, setSidebarOpen] = useState(
    () => typeof window === 'undefined' || window.innerWidth >= 1024,
  )

  // A tile click flips `view`; arriving/searching with a ?ulpin= also opens the
  // 3D sector (so the search → inspect flow still lands in 3D).
  const showSector = view === 'sector' || Boolean(selectedUlpin)

  const backToMap = () => {
    select(null)
    setView('map')
  }

  return (
    <div className="flex h-screen flex-col">
      <Header />

      <div className="relative flex min-h-0 flex-1">
        {/* sidebar — desktop, only in the 3D sector view */}
        {showSector && (
          <>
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
              className="absolute left-0 top-3 z-10 hidden items-center rounded-r-md border border-l-0 border-border bg-surface px-1 py-2 text-muted shadow-panel hover:text-fg lg:flex"
              style={{ left: sidebarOpen ? 300 : 0 }}
              aria-label={sidebarOpen ? 'Collapse filters' : 'Expand filters'}
            >
              <IconChevron className={sidebarOpen ? 'rotate-180' : ''} />
            </button>
          </>
        )}

        {/* main stage */}
        <main className="relative min-w-0 flex-1">
          {showSector ? (
            <>
              <ErrorBoundary label="The 3D viewer failed to render">
                <ViewerPanel />
              </ErrorBoundary>
              <InspectorDrawer />

              <button
                type="button"
                onClick={backToMap}
                className={`btn-ghost absolute top-4 z-[30] shadow-panel ${
                  selectedUlpin ? 'right-4 lg:right-[436px]' : 'right-4'
                }`}
              >
                <IconArrowRight className="rotate-180" />
                Back to map
              </button>

              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="btn-ghost absolute left-4 top-4 z-[30] shadow-panel lg:hidden"
              >
                <IconLayers />
                Filters
                {filtersActive && <span className="h-2 w-2 rounded-full bg-accent" />}
              </button>
            </>
          ) : (
            <ErrorBoundary label="The 2D map failed to render">
              <SectorMap onOpen={() => setView('sector')} />
            </ErrorBoundary>
          )}
        </main>

        {/* sidebar — mobile overlay */}
        {showSector && sidebarOpen && (
          <div className="absolute inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
            <div className="absolute inset-y-0 left-0 w-[85%] max-w-[320px] bg-surface shadow-panel">
              <FilterPanel onClose={() => setSidebarOpen(false)} />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
