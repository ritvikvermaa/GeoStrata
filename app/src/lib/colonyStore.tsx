import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { buildingByUlpin, type ColonyBuilding } from '../data/colony'
import { LAND_CLASSES, type LandClass } from './landClass'

interface ColonyState {
  /** the building open in the 3D viewer; it lives in the URL (?b=) so links and Back work */
  selected: ColonyBuilding | null
  hovered: string | null
  visible: Set<LandClass>
  filtersActive: boolean
  /** a single floor isolated in the selected building, 1-based */
  floor: number | null

  open: (ulpin: string | null) => void
  setHovered: (ulpin: string | null) => void
  toggleClass: (c: LandClass) => void
  resetFilters: () => void
  setFloor: (f: number | null) => void
}

const Ctx = createContext<ColonyState | null>(null)

export function ColonyProvider({ children }: { children: ReactNode }) {
  const [params, setParams] = useSearchParams()
  const selected = buildingByUlpin.get(params.get('b') ?? '') ?? null
  const [hovered, setHovered] = useState<string | null>(null)
  const [visible, setVisible] = useState<Set<LandClass>>(() => new Set(LAND_CLASSES))
  const [floorState, setFloorState] = useState<{ ulpin: string; floor: number } | null>(null)
  const floor = floorState && floorState.ulpin === selected?.ulpin ? floorState.floor : null

  const open = useCallback(
    (ulpin: string | null) => {
      setFloorState(null)
      setParams(ulpin ? { b: ulpin } : {}, { replace: false })
    },
    [setParams],
  )

  const toggleClass = useCallback((c: LandClass) => {
    setVisible((prev) => {
      const next = new Set(prev)
      if (next.has(c)) next.delete(c)
      else next.add(c)
      return next
    })
  }, [])

  const resetFilters = useCallback(() => setVisible(new Set(LAND_CLASSES)), [])

  const setFloor = useCallback(
    (f: number | null) => setFloorState(f !== null && selected ? { ulpin: selected.ulpin, floor: f } : null),
    [selected],
  )

  const value = useMemo<ColonyState>(
    () => ({
      selected,
      hovered,
      visible,
      filtersActive: visible.size !== LAND_CLASSES.length,
      floor,
      open,
      setHovered,
      toggleClass,
      resetFilters,
      setFloor,
    }),
    [selected, hovered, visible, floor, open, toggleClass, resetFilters, setFloor],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useColony(): ColonyState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useColony must be used within ColonyProvider')
  return ctx
}
