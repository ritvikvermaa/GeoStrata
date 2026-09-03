import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Header from '../components/Header'
import { listParcels, searchParcels } from '../api/client'
import type { LocatorCode, ParcelSummary } from '../types'
import { LOCATOR_LABELS } from '../data/mockDb'
import { useDebounced } from '../lib/hooks'
import { IconSearch, IconArrowRight, IconMap } from '../lib/icons'

const LOCATORS: LocatorCode[] = ['A', 'U', 'S', 'P', 'T', 'R']

export default function SearchResults() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const [query, setQuery] = useState(params.get('q') ?? '')
  const [locator, setLocator] = useState<LocatorCode | null>(
    (params.get('locator') as LocatorCode) || null,
  )
  const [rows, setRows] = useState<ParcelSummary[]>([])
  const [loading, setLoading] = useState(true)
  const debounced = useDebounced(query, 300)

  useEffect(() => {
    let alive = true
    setLoading(true)
    const p = debounced.trim() ? searchParcels(debounced.trim()) : listParcels()
    p.then((r) => {
      if (!alive) return
      setRows(r)
      setLoading(false)
    })
    return () => {
      alive = false
    }
  }, [debounced])

  useEffect(() => {
    const next = new URLSearchParams()
    if (query.trim()) next.set('q', query.trim())
    if (locator) next.set('locator', locator)
    setParams(next, { replace: true })
  }, [query, locator, setParams])

  const filtered = useMemo(
    () => (locator ? rows.filter((r) => r.locator_code === locator) : rows),
    [rows, locator],
  )

  return (
    <div className="flex min-h-screen flex-col">
      <Header showSearch={false} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight">Search the cadastre</h1>
        <p className="mt-1 text-sm text-muted">
          {loading ? 'Loading…' : `${filtered.length} parcel${filtered.length === 1 ? '' : 's'}`}
          {' '}in the mock dataset.
        </p>

        <div className="relative mt-5">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <IconSearch />
          </span>
          <input
            autoFocus
            className="field pl-10"
            placeholder="ULPIN, address or owner name…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setLocator(null)}
            aria-pressed={locator === null}
            className={`rounded-sm border px-2.5 py-1 text-xs font-medium ${
              locator === null
                ? 'border-accent bg-accent/10 text-accent'
                : 'border-border bg-surface text-muted hover:bg-surface-2'
            }`}
          >
            All types
          </button>
          {LOCATORS.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLocator((cur) => (cur === l ? null : l))}
              aria-pressed={locator === l}
              title={LOCATOR_LABELS[l]}
              className={`rounded-sm border px-2.5 py-1 text-xs font-medium ${
                locator === l
                  ? 'border-accent bg-accent/10 text-accent'
                  : 'border-border bg-surface text-muted hover:bg-surface-2'
              }`}
            >
              {l} · {LOCATOR_LABELS[l]}
            </button>
          ))}
        </div>

        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {loading &&
            Array.from({ length: 4 }).map((_, i) => (
              <li key={i} className="panel h-32 animate-pulse" />
            ))}

          {!loading && filtered.length === 0 && (
            <li className="panel col-span-full p-8 text-center text-sm text-muted">
              No parcels match your search.
            </li>
          )}

          {!loading &&
            filtered.map((r) => (
              <li key={r.ulpin} className="panel flex flex-col p-4 transition-shadow hover:shadow-lg">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-xs text-muted">{r.ulpin}</span>
                  <span className="chip py-0 text-[10px]">{r.locator_code}</span>
                </div>
                <h2 className="mt-1 font-semibold">{r.display_name}</h2>
                <p className="text-sm text-muted">{r.owner_name}</p>
                <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                  <IconMap className="h-3.5 w-3.5" />
                  {r.centroid.lat.toFixed(4)}, {r.centroid.lon.toFixed(4)}
                </p>
                <div className="mt-3 flex gap-2 border-t border-border pt-3">
                  <button
                    type="button"
                    onClick={() => navigate(`/dashboard?ulpin=${encodeURIComponent(r.ulpin)}`)}
                    className="btn-primary flex-1 py-1.5 text-xs"
                  >
                    Inspect in 3D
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
