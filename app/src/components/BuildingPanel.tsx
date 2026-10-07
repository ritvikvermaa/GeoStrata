import type { ReactNode } from 'react'
import { useColony } from '../lib/colonyStore'
import { LAND_CLASS_COLOR, LAND_CLASS_LABEL } from '../lib/landClass'
import { FLOOR_HEIGHT, COLONY_PLACE } from '../data/colony'
import { IconArrowRight, IconClose } from '../lib/icons'

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-right text-sm">{children}</dd>
    </div>
  )
}

const fmt = (n: number) => Math.round(n).toLocaleString('en-IN')

/** Details of the building open in the 3D viewer, with its floors as a picker. */
export default function BuildingPanel() {
  const { selected: b, open, floor, setFloor } = useColony()
  if (!b) return null
  const color = LAND_CLASS_COLOR[b.cls]

  return (
    <aside className="absolute inset-y-0 right-0 z-20 flex w-full max-w-[360px] flex-col border-l border-border bg-surface shadow-panel">
      <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div className="min-w-0">
          <div className="font-mono text-[11px] text-muted">{b.ulpin}</div>
          <h2 className="mt-1 text-lg font-semibold leading-tight">{b.name}</h2>
          <span
            className="mt-2 inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 text-xs font-medium"
            style={{ background: color + '22', color }}
          >
            <span className="h-2 w-2 rounded-sm" style={{ background: color }} />
            {LAND_CLASS_LABEL[b.cls]}
          </span>
        </div>
        <button
          type="button"
          onClick={() => open(null)}
          className="rounded-sm p-1 text-muted hover:bg-surface-2 hover:text-fg"
          aria-label="Close and return to the map"
        >
          <IconClose />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4">
        <dl className="divide-y divide-border">
          {b.campus && <Row label="Campus">{b.campus}</Row>}
          {b.use && <Row label="Use (OSM)">{b.use.replace(/_/g, ' ')}</Row>}
          <Row label="Floors">{b.floors}</Row>
          <Row label="Height">{(b.floors * FLOOR_HEIGHT).toFixed(1)} m</Row>
          <Row label="Footprint">{fmt(b.area)} m²</Row>
          <Row label="Built-up area">{fmt(b.area * b.floors)} m²</Row>
          <Row label="Centroid">
            <span className="font-mono text-xs">
              {b.centroid[0].toFixed(5)}, {b.centroid[1].toFixed(5)}
            </span>
          </Row>
          <Row label="Locality">{COLONY_PLACE}</Row>
          <Row label="Source">
            <a
              href={`https://www.openstreetmap.org/way/${b.osmId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-xs text-accent hover:underline"
            >
              OSM way {b.osmId}
            </a>
          </Row>
        </dl>

        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold text-muted">Floors</h3>
            {floor !== null && (
              <button type="button" onClick={() => setFloor(null)} className="text-xs font-medium text-accent hover:underline">
                Show all
              </button>
            )}
          </div>
          <div className="flex flex-col-reverse gap-1">
            {Array.from({ length: b.floors }, (_, i) => i + 1).map((n) => {
              const on = floor === n
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => setFloor(on ? null : n)}
                  aria-pressed={on}
                  className={`flex items-center justify-between rounded-sm border px-3 py-2 text-left text-sm transition-colors ${
                    on ? 'border-accent bg-accent/10 text-accent' : 'border-border hover:bg-surface-2'
                  }`}
                >
                  <span>{n === 1 ? 'Ground floor' : `Floor ${n}`}</span>
                  <span className="font-mono text-[11px] text-muted">
                    F{String(n).padStart(2, '0')} · +{((n - 1) * FLOOR_HEIGHT).toFixed(1)} m
                  </span>
                </button>
              )
            })}
          </div>
          <p className="mt-2 text-xs text-muted">Pick a floor to isolate it in the 3D view.</p>
        </div>
      </div>

      <div className="border-t border-border px-5 py-3">
        <button type="button" onClick={() => open(null)} className="btn-ghost w-full">
          <IconArrowRight className="rotate-180" />
          Back to map
        </button>
      </div>
    </aside>
  )
}
