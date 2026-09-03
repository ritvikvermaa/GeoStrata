import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useSearchParams } from 'react-router-dom'
import { parcels, type MockParcel } from '../data/mockDb'
import type { LocatorCode } from '../types'

type Category = MockParcel['category']

const ALL_CATEGORIES: Category[] = [
  'residential',
  'commercial',
  'mixed',
  'civic',
  'green',
  'infra',
  'vacant',
]
const ALL_LOCATORS: LocatorCode[] = ['A', 'U', 'S', 'P', 'T', 'R']

interface DashboardState {
  parcels: MockParcel[]
  selectedUlpin: string | null
  selectedParcel: MockParcel | null
  hoveredUlpin: string | null
  visibleCategories: Set<Category>
  visibleLocators: Set<LocatorCode>
  floorRange: [number, number] | null
  focusNonce: number
  filtersActive: boolean

  select: (ulpin: string | null) => void
  setHovered: (ulpin: string | null) => void
  toggleCategory: (c: Category) => void
  toggleLocator: (l: LocatorCode) => void
  setFloorRange: (r: [number, number] | null) => void
  focusSelected: () => void
  resetFilters: () => void
  isParcelVisible: (p: MockParcel) => boolean
}

const Ctx = createContext<DashboardState | null>(null)

function parseFloors(v: string | null): [number, number] | null {
  if (!v) return null
  const m = v.match(/^(\d+)-(\d+)$/)
  if (!m) return null
  const a = Number(m[1])
  const b = Number(m[2])
  return a <= b ? [a, b] : [b, a]
}

export function DashboardProvider({ children }: { children: ReactNode }) {
  const [params, setParams] = useSearchParams()

  const selectedUlpin = params.get('ulpin')
  const floorRange = parseFloors(params.get('floors'))

  const [hoveredUlpin, setHoveredUlpin] = useState<string | null>(null)
  const [visibleCategories, setVisibleCategories] = useState<Set<Category>>(
    () => new Set(ALL_CATEGORIES),
  )
  const [visibleLocators, setVisibleLocators] = useState<Set<LocatorCode>>(
    () => new Set(ALL_LOCATORS),
  )
  const [focusNonce, setFocusNonce] = useState(0)

  const selectedParcel = useMemo(
    () => parcels.find((p) => p.ulpin === selectedUlpin) ?? null,
    [selectedUlpin],
  )

  // keep a ref so callbacks stay stable
  const paramsRef = useRef(params)
  paramsRef.current = params

  const patchParams = useCallback(
    (mut: (p: URLSearchParams) => void) => {
      const next = new URLSearchParams(paramsRef.current)
      mut(next)
      setParams(next, { replace: true })
    },
    [setParams],
  )

  const select = useCallback(
    (ulpin: string | null) => {
      // Selection no longer moves the camera — the user pans/orbits freely and
      // only the explicit "Recentre" button (focusSelected) flies the view.
      patchParams((p) => {
        if (ulpin) {
          p.set('ulpin', ulpin)
          p.delete('floors')
        } else {
          p.delete('ulpin')
          p.delete('floors')
        }
      })
    },
    [patchParams],
  )

  const setFloorRange = useCallback(
    (r: [number, number] | null) => {
      patchParams((p) => {
        if (r) p.set('floors', `${r[0]}-${r[1]}`)
        else p.delete('floors')
      })
    },
    [patchParams],
  )

  const toggleCategory = useCallback((c: Category) => {
    setVisibleCategories((prev) => {
      const next = new Set(prev)
      if (next.has(c)) next.delete(c)
      else next.add(c)
      return next
    })
  }, [])

  const toggleLocator = useCallback((l: LocatorCode) => {
    setVisibleLocators((prev) => {
      const next = new Set(prev)
      if (next.has(l)) next.delete(l)
      else next.add(l)
      return next
    })
  }, [])

  const resetFilters = useCallback(() => {
    setVisibleCategories(new Set(ALL_CATEGORIES))
    setVisibleLocators(new Set(ALL_LOCATORS))
    setFloorRange(null)
  }, [setFloorRange])

  const focusSelected = useCallback(() => setFocusNonce((n) => n + 1), [])

  const isParcelVisible = useCallback(
    (p: MockParcel) => visibleCategories.has(p.category) && visibleLocators.has(p.locator_code),
    [visibleCategories, visibleLocators],
  )

  const filtersActive =
    visibleCategories.size !== ALL_CATEGORIES.length ||
    visibleLocators.size !== ALL_LOCATORS.length ||
    floorRange !== null

  const value: DashboardState = {
    parcels,
    selectedUlpin,
    selectedParcel,
    hoveredUlpin,
    visibleCategories,
    visibleLocators,
    floorRange,
    focusNonce,
    filtersActive,
    select,
    setHovered: setHoveredUlpin,
    toggleCategory,
    toggleLocator,
    setFloorRange,
    focusSelected,
    resetFilters,
    isParcelVisible,
  }

  // Clear an invalid ?ulpin= from a shared link
  useEffect(() => {
    if (selectedUlpin && !selectedParcel) select(null)
  }, [selectedUlpin, selectedParcel, select])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useDashboard(): DashboardState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useDashboard must be used within DashboardProvider')
  return ctx
}

export { ALL_CATEGORIES, ALL_LOCATORS }
export type { Category }
