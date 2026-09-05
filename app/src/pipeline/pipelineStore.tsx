import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { DISCREPANCIES, EXTRACTIONS, STAGES, type StageId } from './pipelineData'

interface PipelineState {
  stageIndex: number
  stageId: StageId
  maxReached: number

  acceptedExtractionId: string
  resolved: Set<string>
  issued: boolean

  /** review gate — every discrepancy has an outcome */
  reviewComplete: boolean
  /** the Next button is allowed to move forward */
  canAdvance: boolean

  goTo: (i: number) => void
  next: () => void
  prev: () => void
  acceptExtraction: (id: string) => void
  resolve: (id: string) => void
  issue: () => void
  reset: () => void
}

const Ctx = createContext<PipelineState | null>(null)

const FOCUS_ID = EXTRACTIONS.find((e) => e.focus)?.id ?? EXTRACTIONS[0].id

export function PipelineProvider({ children }: { children: ReactNode }) {
  const [stageIndex, setStageIndex] = useState(0)
  const [maxReached, setMaxReached] = useState(0)
  const [acceptedExtractionId, setAccepted] = useState(FOCUS_ID)
  const [resolved, setResolved] = useState<Set<string>>(() => new Set())
  const [issued, setIssued] = useState(false)

  const reviewComplete = resolved.size >= DISCREPANCIES.length

  const goTo = useCallback((i: number) => {
    const clamped = Math.max(0, Math.min(STAGES.length - 1, i))
    setStageIndex(clamped)
    setMaxReached((m) => Math.max(m, clamped))
  }, [])

  const stageId = STAGES[stageIndex].id
  const canAdvance = stageId === 'review' ? reviewComplete : stageIndex < STAGES.length - 1

  const next = useCallback(() => {
    setStageIndex((i) => {
      const cur = STAGES[i].id
      if (cur === 'review' && resolved.size < DISCREPANCIES.length) return i
      const nx = Math.min(STAGES.length - 1, i + 1)
      setMaxReached((m) => Math.max(m, nx))
      return nx
    })
  }, [resolved])

  const prev = useCallback(() => setStageIndex((i) => Math.max(0, i - 1)), [])

  const acceptExtraction = useCallback((id: string) => setAccepted(id), [])

  const resolve = useCallback((id: string) => {
    setResolved((prevSet) => {
      const nextSet = new Set(prevSet)
      nextSet.add(id)
      return nextSet
    })
  }, [])

  const issue = useCallback(() => setIssued(true), [])

  const reset = useCallback(() => {
    setStageIndex(0)
    setMaxReached(0)
    setAccepted(FOCUS_ID)
    setResolved(new Set())
    setIssued(false)
  }, [])

  const value = useMemo<PipelineState>(
    () => ({
      stageIndex,
      stageId,
      maxReached,
      acceptedExtractionId,
      resolved,
      issued,
      reviewComplete,
      canAdvance,
      goTo,
      next,
      prev,
      acceptExtraction,
      resolve,
      issue,
      reset,
    }),
    [
      stageIndex,
      stageId,
      maxReached,
      acceptedExtractionId,
      resolved,
      issued,
      reviewComplete,
      canAdvance,
      goTo,
      next,
      prev,
      acceptExtraction,
      resolve,
      issue,
      reset,
    ],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function usePipeline(): PipelineState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('usePipeline must be used within PipelineProvider')
  return ctx
}
