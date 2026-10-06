import { useEffect, useRef, useState } from 'react'
import {
  getBuildingUnits,
  getHealth,
  getParcel,
  getParcelColumn,
  getTopology,
} from '../api/client'
import type { BuildingUnits, Health, Parcel, ParcelColumn, TopologyReport } from '../types'

/** debounce any changing value */
export function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return v
}

export function useHealth(pollMs = 15000): Health | null {
  const [health, setHealth] = useState<Health | null>(null)
  useEffect(() => {
    let alive = true
    const tick = () => {
      getHealth()
        .then((h) => alive && setHealth(h))
        .catch(() => alive && setHealth({ status: 'down', version: '—', time: new Date().toISOString() }))
    }
    tick()
    const id = setInterval(tick, pollMs)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [pollMs])
  return health
}

interface AsyncState<T> {
  data: T | null
  loading: boolean
  error: string | null
}

export function useParcel(ulpin: string | null): AsyncState<Parcel> {
  const [state, setState] = useState<AsyncState<Parcel>>({
    data: null,
    loading: false,
    error: null,
  })
  useEffect(() => {
    if (!ulpin) {
      setState({ data: null, loading: false, error: null })
      return
    }
    let alive = true
    setState((s) => ({ data: s.data, loading: true, error: null }))
    getParcel(ulpin)
      .then((d) => alive && setState({ data: d, loading: false, error: null }))
      .catch(
        (e) =>
          alive &&
          setState({ data: null, loading: false, error: e?.message ?? 'Failed to load parcel' }),
      )
    return () => {
      alive = false
    }
  }, [ulpin])
  return state
}

export function useBuildingUnits(buildingId: string | null | undefined): AsyncState<BuildingUnits> {
  const [state, setState] = useState<AsyncState<BuildingUnits>>({
    data: null,
    loading: false,
    error: null,
  })
  const reqId = useRef(0)
  useEffect(() => {
    if (!buildingId) {
      setState({ data: null, loading: false, error: null })
      return
    }
    const id = ++reqId.current
    setState({ data: null, loading: true, error: null })
    getBuildingUnits(buildingId)
      .then((d) => id === reqId.current && setState({ data: d, loading: false, error: null }))
      .catch(
        (e) =>
          id === reqId.current &&
          setState({ data: null, loading: false, error: e?.message ?? 'Failed to load units' }),
      )
  }, [buildingId])
  return state
}

export function useParcelColumn(ulpin: string | null): AsyncState<ParcelColumn> {
  const [state, setState] = useState<AsyncState<ParcelColumn>>({
    data: null,
    loading: false,
    error: null,
  })
  useEffect(() => {
    if (!ulpin) {
      setState({ data: null, loading: false, error: null })
      return
    }
    let alive = true
    setState((s) => ({ data: s.data, loading: true, error: null }))
    getParcelColumn(ulpin)
      .then((d) => alive && setState({ data: d, loading: false, error: null }))
      .catch(
        (e) =>
          alive &&
          setState({ data: null, loading: false, error: e?.message ?? 'Failed to load column' }),
      )
    return () => {
      alive = false
    }
  }, [ulpin])
  return state
}

export function useTopology(ulpin: string | null): AsyncState<TopologyReport> {
  const [state, setState] = useState<AsyncState<TopologyReport>>({
    data: null,
    loading: false,
    error: null,
  })
  useEffect(() => {
    if (!ulpin) {
      setState({ data: null, loading: false, error: null })
      return
    }
    let alive = true
    setState((s) => ({ data: s.data, loading: true, error: null }))
    getTopology(ulpin)
      .then((d) => alive && setState({ data: d, loading: false, error: null }))
      .catch(
        (e) =>
          alive &&
          setState({ data: null, loading: false, error: e?.message ?? 'Failed to validate topology' }),
      )
    return () => {
      alive = false
    }
  }, [ulpin])
  return state
}
