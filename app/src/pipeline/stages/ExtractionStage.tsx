import { useEffect, useMemo, useState } from 'react'
import { usePipeline } from '../pipelineStore'
import { EXTRACTIONS, STRATA_PROPOSALS, confidenceBand, type Extraction } from '../pipelineData'
import { IconAlert, IconCheck, IconTarget } from '../../lib/icons'
import DelineationPanel from './DelineationPanel'

const VB = { w: 760, h: 460 }

function centroid(poly: [number, number][]): [number, number] {
  const n = poly.length
  return [
    poly.reduce((s, p) => s + p[0], 0) / n,
    poly.reduce((s, p) => s + p[1], 0) / n,
  ]
}

function toPath(poly: [number, number][], hole?: [number, number][]): string {
  const ring = (pts: [number, number][]) =>
    pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ') + ' Z'
  return hole ? `${ring(poly)} ${ring([...hole].reverse())}` : ring(poly)
}

export default function ExtractionStage() {
  const { acceptedExtractionId, acceptExtraction } = usePipeline()
  const [shown, setShown] = useState(0)
  const [view, setView] = useState<'footprints' | 'vertical'>('footprints')
  const [selected, setSelected] = useState<string>(
    EXTRACTIONS.find((e) => e.focus)?.id ?? EXTRACTIONS[0].id,
  )

  useEffect(() => {
    const timers = EXTRACTIONS.map((_, i) =>
      setTimeout(() => setShown((v) => Math.max(v, i + 1)), 350 + i * 420),
    )
    return () => timers.forEach(clearTimeout)
  }, [])

  const sel = useMemo(() => EXTRACTIONS.find((e) => e.id === selected)!, [selected])

  // faint cadastral backdrop rectangles
  const backdrop = useMemo(
    () => [
      [30, 30, 190, 150],
      [240, 24, 200, 140],
      [470, 30, 250, 220],
      [30, 210, 180, 220],
      [250, 200, 260, 220],
      [540, 270, 190, 160],
    ],
    [],
  )

  return (
    <div className="flex h-full flex-col p-4 lg:p-6">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="chip border-warning/50 bg-warning/10 py-1 text-[11px] font-semibold text-warning">
          <IconAlert className="h-3.5 w-3.5" />
          Advisory only — not written to the register
        </span>
        <div className="inline-flex rounded-md border border-border bg-surface p-0.5 text-xs font-medium">
          {(
            [
              ['footprints', 'Building extraction'],
              ['vertical', 'Floors & vertical strata'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              aria-pressed={view === id}
              className={`rounded px-2.5 py-1 ${
                view === id ? 'bg-accent text-accent-fg' : 'text-muted hover:text-fg'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="text-xs text-muted">
          {view === 'footprints'
            ? `${shown} of ${EXTRACTIONS.length} candidate footprints proposed`
            : `${STRATA_PROPOSALS.length} candidate volumes in the focus building's column`}
        </span>
      </div>

      {view === 'vertical' && <DelineationPanel />}

      <div className={`grid min-h-0 flex-1 gap-4 lg:grid-cols-[1fr_300px] ${view === 'vertical' ? 'hidden' : ''}`}>
        {/* proposal canvas */}
        <div className="relative overflow-hidden rounded-lg border border-border bg-surface">
          <svg
            viewBox={`0 0 ${VB.w} ${VB.h}`}
            className="h-full w-full"
            preserveAspectRatio="xMidYMid meet"
          >
            <defs>
              <pattern id="ext-grid" width="26" height="26" patternUnits="userSpaceOnUse">
                <path d="M26 0H0V26" fill="none" stroke="rgb(15 23 42 / 0.05)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width={VB.w} height={VB.h} fill="url(#ext-grid)" />

            {backdrop.map((r, i) => (
              <rect
                key={i}
                x={r[0]}
                y={r[1]}
                width={r[2]}
                height={r[3]}
                fill="none"
                stroke="rgb(20 184 166 / 0.35)"
                strokeWidth={1.2}
                strokeDasharray="2 3"
              />
            ))}

            {EXTRACTIONS.map((e, i) => {
              const visible = i < shown
              const band = confidenceBand(e.confidence)
              const isSel = e.id === selected
              const isAccepted = e.id === acceptedExtractionId
              return (
                <g
                  key={e.id}
                  className="cursor-pointer transition-opacity duration-500"
                  style={{ opacity: visible ? 1 : 0 }}
                  onClick={() => setSelected(e.id)}
                >
                  <path
                    d={toPath(e.polygon, e.hole)}
                    fill={band.color}
                    fillOpacity={isSel ? 0.22 : 0.12}
                    fillRule="evenodd"
                    stroke={band.color}
                    strokeWidth={isSel ? 2.5 : 1.6}
                  />
                  {isAccepted && (
                    <path
                      d={toPath(e.polygon, e.hole)}
                      fill="none"
                      stroke="#2563eb"
                      strokeWidth={2}
                      strokeDasharray="6 4"
                    />
                  )}
                  <ConfidencePin extraction={e} />
                </g>
              )
            })}
          </svg>
        </div>

        {/* reason panel */}
        <div className="flex flex-col gap-3 overflow-y-auto rounded-lg border border-border bg-surface p-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold">{sel.label}</span>
              <span className="chip py-0 text-[10px]">{sel.klass}</span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span
                className="text-3xl font-bold tabular-nums"
                style={{ color: confidenceBand(sel.confidence).color }}
              >
                {sel.confidence.toFixed(2)}
              </span>
              <span
                className="text-xs font-semibold"
                style={{ color: confidenceBand(sel.confidence).color }}
              >
                {confidenceBand(sel.confidence).label} confidence
              </span>
            </div>
          </div>

          <div className="rounded-md border border-border bg-surface-2 p-3">
            <p className="text-[10px] font-semibold text-muted">
              Why this score
            </p>
            <p className="mt-1 text-sm leading-relaxed">{sel.reason}</p>
          </div>

          <div className="mt-auto space-y-2">
            <p className="text-xs text-muted">
              The model does not decide anything. A human (or a rule) picks which
              proposal, if any, goes to the geometry engine.
            </p>
            {sel.id === acceptedExtractionId ? (
              <div className="flex items-center gap-1.5 rounded-md border border-accent/40 bg-accent/10 px-3 py-2 text-sm font-medium text-accent">
                <IconCheck className="h-4 w-4" />
                Carried into reconstruction
              </div>
            ) : (
              <button
                type="button"
                onClick={() => acceptExtraction(sel.id)}
                className="btn-primary w-full"
              >
                <IconTarget />
                Accept for reconstruction
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function ConfidencePin({ extraction }: { extraction: Extraction }) {
  const band = confidenceBand(extraction.confidence)
  const [cx, cy] = centroid(extraction.polygon)
  const w = 46
  const h = 20
  return (
    <g transform={`translate(${cx - w / 2}, ${cy - h / 2})`}>
      <rect width={w} height={h} rx={4} fill="white" stroke={band.color} strokeWidth={1.5} />
      <text
        x={w / 2}
        y={h / 2 + 4}
        textAnchor="middle"
        fontSize={12}
        fontWeight={700}
        fill={band.color}
        fontFamily="Fira Code, monospace"
      >
        {extraction.confidence.toFixed(2)}
      </text>
    </g>
  )
}
