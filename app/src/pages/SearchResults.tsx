import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Header from '../components/Header'
import { buildings, COLONY_PLACE, searchBuildings } from '../data/colony'
import { LAND_CLASSES, LAND_CLASS_COLOR, LAND_CLASS_LABEL, type LandClass } from '../lib/landClass'
import { IconSearch, IconArrowRight, IconMap } from '../lib/icons'

/** Browse every building in the colony, by search text and land class. */
export default function SearchResults() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const [query, setQuery] = useState(params.get('q') ?? '')
  const [cls, setCls] = useState<LandClass | null>((params.get('class') as LandClass) || null)

  useEffect(() => {
    const next = new URLSearchParams()
    if (query.trim()) next.set('q', query.trim())
    if (cls) next.set('class', cls)
    setParams(next, { replace: true })
  }, [query, cls, setParams])

  const rows = useMemo(() => {
    const base = query.trim() ? searchBuildings(query, LAND_CLASS_LABEL) : buildings
    return cls ? base.filter((b) => b.cls === cls) : base
  }, [query, cls])

  return (
    <div className="flex min-h-screen flex-col">
      <Header showSearch={false} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight">Browse buildings</h1>
        <p className="mt-1 text-sm text-muted">
          {rows.length} building{rows.length === 1 ? '' : 's'} in {COLONY_PLACE}.
        </p>

        <div className="relative mt-5">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <IconSearch />
          </span>
          <input
            autoFocus
            className="field pl-10"
            placeholder="Building name, ULPIN, land class or use…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCls(null)}
            aria-pressed={cls === null}
            className={`rounded-sm border px-2.5 py-1 text-xs font-medium ${
              cls === null ? 'border-accent bg-accent/10 text-accent' : 'border-border bg-surface text-muted hover:bg-surface-2'
            }`}
          >
            All classes
          </button>
          {LAND_CLASSES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCls((cur) => (cur === c ? null : c))}
              aria-pressed={cls === c}
              className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs font-medium ${
                cls === c ? 'border-accent bg-accent/10 text-accent' : 'border-border bg-surface text-muted hover:bg-surface-2'
              }`}
            >
              <span className="h-2 w-2 rounded-sm" style={{ background: LAND_CLASS_COLOR[c] }} />
              {LAND_CLASS_LABEL[c]}
            </button>
          ))}
        </div>

        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {rows.length === 0 && (
            <li className="panel col-span-full p-8 text-center text-sm text-muted">No buildings match your search.</li>
          )}

          {rows.map((b) => (
            <li key={b.ulpin} className="panel flex flex-col p-4 transition-shadow hover:shadow-lg">
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-xs text-muted">{b.ulpin}</span>
                <span className="inline-flex items-center gap-1 text-[11px] text-muted">
                  <span className="h-2 w-2 rounded-sm" style={{ background: LAND_CLASS_COLOR[b.cls] }} />
                  {LAND_CLASS_LABEL[b.cls]}
                </span>
              </div>
              <h2 className="mt-1 font-semibold">{b.name}</h2>
              <p className="text-sm text-muted">
                {b.floors} floors · {Math.round(b.area).toLocaleString('en-IN')} m² footprint
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                <IconMap className="h-3.5 w-3.5" />
                {b.centroid[0].toFixed(5)}, {b.centroid[1].toFixed(5)}
              </p>
              <div className="mt-3 flex gap-2 border-t border-border pt-3">
                <button
                  type="button"
                  onClick={() => navigate(`/dashboard?b=${encodeURIComponent(b.ulpin)}`)}
                  className="btn-primary flex-1 py-1.5 text-xs"
                >
                  Open in 3D
                  <IconArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>

        <p className="mt-8 text-xs text-muted">
          Looking for the map?{' '}
          <Link to="/dashboard" className="text-accent hover:underline">
            Open the viewer
          </Link>
          .
        </p>
      </main>
    </div>
  )
}
