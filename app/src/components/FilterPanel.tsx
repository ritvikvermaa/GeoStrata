import { useColony } from '../lib/colonyStore'
import { LAND_CLASSES, LAND_CLASS_COLOR, LAND_CLASS_LABEL } from '../lib/landClass'
import { CLASS_COUNTS, COLONY_PLACE, COLONY_SOURCE } from '../data/colony'
import { IconChevron } from '../lib/icons'

/** Land-class filters; they apply to the 2D map and the 3D viewer alike. */
export default function FilterPanel({ onClose }: { onClose?: () => void }) {
  const { visible, toggleClass, filtersActive, resetFilters } = useColony()

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold">Filters</h2>
        <div className="flex items-center gap-2">
          {filtersActive && (
            <button type="button" onClick={resetFilters} className="text-xs font-medium text-accent hover:underline">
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

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <h3 className="mb-3 text-xs font-semibold text-muted">Land class</h3>
        <ul className="space-y-1">
          {LAND_CLASSES.map((c) => {
            const on = visible.has(c)
            return (
              <li key={c}>
                <label className="flex cursor-pointer items-center gap-2.5 rounded-sm px-1.5 py-1.5 text-sm hover:bg-surface-2">
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => toggleClass(c)}
                    className="h-4 w-4 rounded border-border text-accent focus-visible:ring-accent"
                  />
                  <span
                    className="h-3 w-3 shrink-0 rounded-sm"
                    style={{ background: LAND_CLASS_COLOR[c], opacity: on ? 1 : 0.35 }}
                  />
                  <span className={on ? '' : 'text-muted line-through'}>{LAND_CLASS_LABEL[c]}</span>
                  <span className="ml-auto text-xs text-muted">{CLASS_COUNTS[c]}</span>
                </label>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="border-t border-border px-4 py-3 text-[11px] leading-snug text-muted">
        {COLONY_PLACE}. Footprints from {COLONY_SOURCE}.
      </div>
    </div>
  )
}
