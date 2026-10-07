import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { searchBuildings, type ColonyBuilding } from '../data/colony'
import { LAND_CLASS_COLOR, LAND_CLASS_LABEL } from '../lib/landClass'
import { IconSearch } from '../lib/icons'

const MAX_RESULTS = 12

/** Search the colony's buildings by name, ULPIN, land class or use; picking one opens it in 3D. */
export default function SearchBar({ placeholder, autoFocus }: { placeholder?: string; autoFocus?: boolean }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  const results = useMemo(() => searchBuildings(query, LAND_CLASS_LABEL).slice(0, MAX_RESULTS), [query])

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  const choose = (b: ColonyBuilding) => {
    setOpen(false)
    setQuery('')
    navigate(`/dashboard?b=${encodeURIComponent(b.ulpin)}`)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && results[active]) {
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
          placeholder={placeholder ?? 'Search building, ULPIN or land class…'}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
      </div>

      {open && query.trim() && (
        <ul id={listId} role="listbox" className="panel absolute z-[1100] mt-1.5 max-h-80 w-full overflow-auto p-1">
          {results.length === 0 && (
            <li className="px-3 py-2 text-sm text-muted">No buildings match “{query.trim()}”.</li>
          )}
          {results.map((b, i) => (
            <li key={b.ulpin} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(b)}
                className={`flex w-full flex-col items-start gap-0.5 rounded-sm px-3 py-2 text-left transition-colors ${
                  i === active ? 'bg-surface-2' : ''
                }`}
              >
                <span className="text-sm font-medium">{b.name}</span>
                <span className="flex items-center gap-2 text-xs text-muted">
                  <span className="font-mono">{b.ulpin}</span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-sm" style={{ background: LAND_CLASS_COLOR[b.cls] }} />
                    {LAND_CLASS_LABEL[b.cls]}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
