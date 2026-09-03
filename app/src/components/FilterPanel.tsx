import { useMemo } from 'react'
import { ALL_CATEGORIES, useDashboard, type Category } from '../lib/dashboardStore'
import { CATEGORY_LABELS } from '../data/mockDb'
import { CATEGORY_COLOR } from '../lib/legend'
import { IconChevron } from '../lib/icons'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-border px-4 py-4 last:border-b-0">
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">{title}</h3>
      {children}
    </div>
  )
}

export default function FilterPanel({ onClose }: { onClose?: () => void }) {
  const {
    parcels,
    visibleCategories,
    toggleCategory,
    selectedParcel,
    floorRange,
    setFloorRange,
    filtersActive,
    resetFilters,
  } = useDashboard()

  const counts = useMemo(() => {
    const c: Record<string, number> = {}
    for (const p of parcels) c[p.category] = (c[p.category] ?? 0) + 1
    return c
  }, [parcels])

  const building = selectedParcel?.building
  const floors = building
    ? Array.from({ length: building.floors }, (_, i) => building.baseFloor + i)
    : []

  // click a floor to isolate it; click a second floor to span a range; click an
  // endpoint of the current range to clear it.
  const pickFloor = (f: number) => {
    if (!floorRange) return setFloorRange([f, f])
    const [a, b] = floorRange
    if (a === b) {
      if (f === a) return setFloorRange(null)
      return setFloorRange([Math.min(a, f), Math.max(a, f)])
    }
    if (f === a || f === b) return setFloorRange(null)
    return setFloorRange([f, f])
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold">Filters &amp; layers</h2>
        <div className="flex items-center gap-2">
          {filtersActive && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-accent hover:underline"
            >
              Reset
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-sm p-1 text-muted hover:bg-surface-2 lg:hidden"
              aria-label="Close filters"
            >
              <IconChevron className="rotate-180" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <Section title={`Land use (${(ALL_CATEGORIES as Category[]).length})`}>
          <ul className="space-y-1">
            {(ALL_CATEGORIES as Category[])
              .filter((c) => counts[c])
              .map((c) => {
                const on = visibleCategories.has(c)
                return (
                  <li key={c}>
                    <label className="flex cursor-pointer items-center gap-2.5 rounded-sm px-1.5 py-1.5 text-sm hover:bg-surface-2">
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => toggleCategory(c)}
                        className="h-4 w-4 rounded border-border text-accent focus-visible:ring-accent"
                      />
                      <span
                        className="h-3 w-3 shrink-0 rounded-sm"
                        style={{ background: CATEGORY_COLOR[c], opacity: on ? 1 : 0.35 }}
                      />
                      <span className={on ? '' : 'text-muted line-through'}>
                        {CATEGORY_LABELS[c]}
                      </span>
                      <span className="ml-auto text-xs text-muted">{counts[c]}</span>
                    </label>
                  </li>
                )
              })}
          </ul>
        </Section>

        <Section title="Floors">
          {!building ? (
            <p className="text-xs text-muted">
              Select a building to filter its vertical units by floor.
            </p>
          ) : (
            <div>
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium">{selectedParcel?.display_name}</span>
                <button
                  type="button"
                  onClick={() => setFloorRange(null)}
                  className={`font-medium ${
                    floorRange ? 'text-accent hover:underline' : 'text-muted'
                  }`}
                >
                  All floors
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {floors
                  .slice()
                  .reverse()
                  .map((f) => {
                    const on = floorRange ? f >= floorRange[0] && f <= floorRange[1] : false
                    const endpoint = floorRange ? f === floorRange[0] || f === floorRange[1] : false
                    return (
                      <button
                        key={f}
                        type="button"
                        onClick={() => pickFloor(f)}
                        aria-pressed={on}
                        className={`h-8 w-8 rounded-sm border text-xs font-medium transition-colors ${
                          on
                            ? endpoint
                              ? 'border-accent bg-accent text-accent-fg'
                              : 'border-accent bg-accent/20 text-accent'
                            : 'border-border bg-surface hover:bg-surface-2'
                        }`}
                      >
                        {f}
                      </button>
                    )
                  })}
              </div>
              <p className="mt-2 text-xs text-muted">
                {floorRange
                  ? `Showing ${
                      floorRange[0] === floorRange[1]
                        ? `floor ${floorRange[0]}`
                        : `floors ${floorRange[0]}–${floorRange[1]}`
                    }`
                  : 'Click a floor to isolate it; click a second to span a range.'}
              </p>
            </div>
          )}
        </Section>
      </div>
    </div>
  )
}
