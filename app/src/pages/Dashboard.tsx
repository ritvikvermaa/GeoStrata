import { useState } from 'react'
import Header from '../components/Header'
import FilterPanel from '../components/FilterPanel'
import ViewerPanel from '../components/viewer/ViewerPanel'
import ErrorBoundary from '../components/ErrorBoundary'
import InspectorDrawer from '../components/InspectorDrawer'
import { useDashboard } from '../lib/dashboardStore'
import { IconLayers, IconChevron } from '../lib/icons'

export default function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(
    () => typeof window === 'undefined' || window.innerWidth >= 1024,
  )
  const { filtersActive } = useDashboard()

  return (
    <div className="flex h-screen flex-col">
      <Header />

      <div className="relative flex min-h-0 flex-1">
        {/* sidebar — desktop */}
        <div
          className={`hidden shrink-0 border-r border-border bg-surface transition-[width] duration-200 lg:block ${
            sidebarOpen ? 'w-[300px]' : 'w-0 overflow-hidden'
          }`}
        >
          <FilterPanel />
        </div>

        {/* collapse handle — desktop */}
        <button
          type="button"
          onClick={() => setSidebarOpen((v) => !v)}
          className="absolute left-0 top-3 z-10 hidden -translate-x-0 items-center rounded-r-md border border-l-0 border-border bg-surface px-1 py-2 text-muted shadow-panel hover:text-fg lg:flex"
          style={{ left: sidebarOpen ? 300 : 0 }}
          aria-label={sidebarOpen ? 'Collapse filters' : 'Expand filters'}
        >
          <IconChevron className={sidebarOpen ? 'rotate-180' : ''} />
        </button>

        {/* viewer */}
        <main className="relative min-w-0 flex-1">
          <ErrorBoundary label="The 3D viewer failed to render">
            <ViewerPanel />
          </ErrorBoundary>
          <InspectorDrawer />

          {/* filters trigger — mobile */}
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="btn-ghost absolute left-4 top-4 shadow-panel lg:hidden"
          >
            <IconLayers />
            Filters
            {filtersActive && <span className="h-2 w-2 rounded-full bg-accent" />}
          </button>
        </main>

        {/* sidebar — mobile overlay */}
        {sidebarOpen && (
          <div className="absolute inset-0 z-40 lg:hidden">
            <div
              className="absolute inset-0 bg-black/40"
              onClick={() => setSidebarOpen(false)}
            />
            <div className="absolute inset-y-0 left-0 w-[85%] max-w-[320px] bg-surface shadow-panel">
              <FilterPanel onClose={() => setSidebarOpen(false)} />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
