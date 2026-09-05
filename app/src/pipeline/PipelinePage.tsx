import Header from '../components/Header'
import ErrorBoundary from '../components/ErrorBoundary'
import { PipelineProvider, usePipeline } from './pipelineStore'
import { STAGES } from './pipelineData'
import IngestionStage from './stages/IngestionStage'
import ExtractionStage from './stages/ExtractionStage'
import GeometryStage from './stages/GeometryStage'
import ReviewStage from './stages/ReviewStage'
import IssuanceStage from './stages/IssuanceStage'
import {
  IconArrowRight,
  IconCheck,
  IconLayers,
  IconTarget,
  IconGrid,
  IconShield,
  IconBuilding,
  IconRefresh,
} from '../lib/icons'

const STAGE_ICON = [IconLayers, IconTarget, IconGrid, IconShield, IconBuilding]

function Rail() {
  const { stageIndex, maxReached, goTo, resolved } = usePipeline()
  return (
    <nav className="border-b border-border bg-surface px-3 py-3 sm:px-5">
      <ol className="mx-auto flex max-w-5xl items-center gap-2">
        {STAGES.map((s, i) => {
          const Icon = STAGE_ICON[i]
          const done = i < stageIndex || (s.id === 'review' && resolved.size >= 2 && i <= stageIndex)
          const active = i === stageIndex
          const reachable = i <= maxReached
          return (
            <li key={s.id} className="flex flex-1 items-center gap-2">
              <button
                type="button"
                disabled={!reachable}
                onClick={() => goTo(i)}
                className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-md border px-2.5 py-2 text-left transition-colors ${
                  active
                    ? 'border-accent bg-accent/10'
                    : reachable
                      ? 'border-border bg-surface hover:bg-surface-2'
                      : 'border-border bg-surface opacity-45'
                }`}
              >
                <span
                  className={`flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                    active
                      ? 'border-accent bg-accent text-accent-fg'
                      : done
                        ? 'border-success bg-success text-white'
                        : 'border-border bg-surface text-muted'
                  }`}
                >
                  {done ? <IconCheck className="h-3.5 w-3.5" /> : s.n}
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 text-xs font-semibold">
                    <Icon className="h-3.5 w-3.5 shrink-0 text-muted" />
                    <span className="truncate">{s.label}</span>
                  </span>
                  <span className="block font-mono text-[10px] text-muted">{s.time}</span>
                </span>
              </button>
              {i < STAGES.length - 1 && (
                <span
                  className={`hidden h-px w-4 shrink-0 sm:block ${
                    i < stageIndex ? 'bg-success' : 'bg-border'
                  }`}
                />
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

function Narration() {
  const { stageIndex } = usePipeline()
  const s = STAGES[stageIndex]
  const fidelityColor =
    s.fidelity === 'live'
      ? 'border-success/50 text-success'
      : s.fidelity === 'concept'
        ? 'border-warning/50 text-warning'
        : 'border-accent/50 text-accent'
  return (
    <aside className="shrink-0 border-b border-border bg-surface px-5 py-4 lg:w-[340px] lg:border-b-0 lg:border-r lg:py-6">
      <div className="mx-auto max-w-5xl lg:max-w-none">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
            Stage {s.n} / {STAGES.length}
          </span>
          <span className={`chip border ${fidelityColor} py-0 text-[10px] uppercase`}>
            {s.fidelity === 'live + concept' ? 'live + concept' : s.fidelity}
          </span>
        </div>
        <h1 className="mt-2 text-xl font-bold tracking-tight">{s.label}</h1>
        <blockquote className="mt-3 border-l-2 border-accent/40 pl-3 text-sm leading-relaxed text-fg/90">
          {s.voiceover}
        </blockquote>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          {HINTS[s.id]}
        </p>
      </div>
    </aside>
  )
}

const HINTS: Record<string, string> = {
  ingest:
    'Click the model (or the button) to register each source in turn. The point cloud, orthomosaic and control network are illustrative; the fusion readout is the real target output — one CRS, CORS-fixed, with a residual budget.',
  extract:
    'Click a proposal to read its reason string. Nothing here is written to the register — pick one footprint to carry into reconstruction.',
  geometry:
    'Watch each floor close into a watertight solid. Re-run the engine — the digests never change. That is the point: the AI proposes, the geometry engine decides, and it is auditable.',
  review:
    'Two disagreements with the existing record. One is a real ownership conflict; one is a legal easement the owner already lives with. Resolve both to continue.',
  issue:
    'The parcel is minted only after review. Click the building or a floor plate in the viewer to inspect the record that was just written.',
}

function Controls() {
  const { stageIndex, next, prev, canAdvance, reviewComplete, reset, issued } = usePipeline()
  const last = stageIndex === STAGES.length - 1
  return (
    <div className="flex shrink-0 items-center gap-3 border-t border-border bg-surface px-4 py-3">
      <button
        type="button"
        onClick={prev}
        disabled={stageIndex === 0}
        className="btn-ghost"
      >
        <IconArrowRight className="rotate-180" />
        Back
      </button>

      <div className="mx-auto flex items-center gap-2 text-xs text-muted">
        {STAGES.map((s, i) => (
          <span
            key={s.id}
            className={`h-1.5 w-6 rounded-full ${i <= stageIndex ? 'bg-accent' : 'bg-border'}`}
          />
        ))}
      </div>

      {last ? (
        <button type="button" onClick={reset} className="btn-ghost">
          <IconRefresh />
          Restart walkthrough
        </button>
      ) : (
        <button
          type="button"
          onClick={next}
          disabled={!canAdvance}
          className="btn-primary"
          title={
            !canAdvance && !reviewComplete
              ? 'Resolve both review items to continue'
              : undefined
          }
        >
          {STAGES[stageIndex].id === 'review' && !reviewComplete
            ? 'Resolve both items'
            : `Next: ${STAGES[stageIndex + 1].label}`}
          <IconArrowRight />
        </button>
      )}
      {last && issued && <span className="sr-only">ULPIN issued</span>}
    </div>
  )
}

function Stage() {
  const { stageId } = usePipeline()
  switch (stageId) {
    case 'ingest':
      return <IngestionStage />
    case 'extract':
      return <ExtractionStage />
    case 'geometry':
      return <GeometryStage />
    case 'review':
      return <ReviewStage />
    case 'issue':
      return <IssuanceStage />
  }
}

function Body() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header showSearch={false} />
      <Rail />
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <Narration />
        <main className="relative min-h-[520px] flex-1 overflow-hidden bg-[var(--scene-bg)]">
          <ErrorBoundary label="This pipeline stage failed to render">
            <Stage />
          </ErrorBoundary>
        </main>
      </div>
      <Controls />
    </div>
  )
}

export default function PipelinePage() {
  return (
    <PipelineProvider>
      <Body />
    </PipelineProvider>
  )
}
