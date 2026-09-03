import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { searchParcels } from '../api/client'
import type { ParcelSummary } from '../types'
import { useDebounced } from '../lib/hooks'
import { LOCATOR_LABELS } from '../data/mockDb'
import { IconSearch } from '../lib/icons'

interface Props {
  /** override selection behaviour (default: go to /dashboard?ulpin=) */
  onSelect?: (result: ParcelSummary) => void
  placeholder?: string
  autoFocus?: boolean
}

export default function SearchBar({ onSelect, placeholder, autoFocus }: Props) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<ParcelSummary[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [active, setActive] = useState(-1)
  const debounced = useDebounced(query, 300)
  const rootRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  useEffect(() => {
    let alive = true
    const q = debounced.trim()
    if (!q) {
      setResults([])
      setLoading(false)
      return
    }
    setLoading(true)
    searchParcels(q).then((r) => {
      if (!alive) return
      setResults(r)
      setLoading(false)
      setActive(r.length ? 0 : -1)
    })
    return () => {
      alive = false
    }
  }, [debounced])

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  const choose = (r: ParcelSummary) => {
    setOpen(false)
    setQuery('')
    setResults([])
    if (onSelect) onSelect(r)
    else navigate(`/dashboard?ulpin=${encodeURIComponent(r.ulpin)}`)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && active >= 0 && results[active]) {
      e.preventDefault()
      choose(results[active])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div ref={rootRef} className="relative w-full">
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
          <IconSearch />
        </span>
        <input
          type="search"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          autoFocus={autoFocus}
          className="field pl-10"
          placeholder={placeholder ?? 'Search ULPIN, address or owner…'}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
      </div>

      {open && (query.trim() || loading) && (
        <ul
          id={listId}
          role="listbox"
          className="panel absolute z-30 mt-1.5 max-h-80 w-full overflow-auto p-1"
        >
          {loading && <li className="px-3 py-2 text-sm text-muted">Searching…</li>}
          {!loading && results.length === 0 && (
            <li className="px-3 py-2 text-sm text-muted">
              No parcels match “{query.trim()}”.
            </li>
          )}
          {results.map((r, i) => (
            <li key={r.ulpin} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(r)}
                className={`flex w-full flex-col items-start gap-0.5 rounded-sm px-3 py-2 text-left transition-colors ${
                  i === active ? 'bg-surface-2' : ''
                }`}
              >
                <span className="text-sm font-medium">{r.display_name}</span>
                <span className="flex items-center gap-2 text-xs text-muted">
                  <span className="font-mono">{r.ulpin}</span>
                  <span className="chip py-0 text-[10px]">{LOCATOR_LABELS[r.locator_code]}</span>
                </span>
                <span className="text-xs text-muted">{r.owner_name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
