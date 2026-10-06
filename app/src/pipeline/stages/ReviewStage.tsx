import { useState } from 'react'
import { usePipeline } from '../pipelineStore'
import { DISCREPANCIES, TOPOLOGY_CHECKS, type Discrepancy } from '../pipelineData'
import { IconAlert, IconCheck, IconShield, IconUser } from '../../lib/icons'

const KIND_META = {
  'ownership-conflict': {
    label: 'Ownership conflict',
    blurb: 'Two parties claim the same ground. Must be adjudicated — never auto-merged.',
    color: '#ef4444',
    Icon: IconUser,
  },
  'legal-restriction': {
    label: 'Legal restriction',
    blurb: 'A registered right burdens the parcel. Recorded as an encumbrance, not a dispute.',
    color: '#eab308',
    Icon: IconShield,
  },
} as const

function poly(pts: [number, number][]) {
  return pts.map((p) => p.join(',')).join(' ')
}

function DeltaView({ d }: { d: Discrepancy }) {
  return (
    <svg viewBox="-24 12 424 344" className="h-full w-full" preserveAspectRatio="xMidYMid meet">
      <defs>
        <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="#ef4444" strokeWidth="2" />
        </pattern>
        <pattern id="hatch-amber" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="#eab308" strokeWidth="2.5" />
        </pattern>
      </defs>

      {/* recorded */}
      <polygon
        points={poly(d.recorded)}
        fill="rgb(100 116 139 / 0.12)"
        stroke="#64748b"
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      {/* reconstructed */}
      <polygon
        points={poly(d.reconstructed)}
        fill="rgb(37 99 235 / 0.10)"
        stroke="#2563eb"
        strokeWidth={2.5}
      />

      {/* utility corridor */}
      {d.corridor && (
        <polygon
          points={poly(d.corridor)}
          fill="url(#hatch-amber)"
          stroke="#eab308"
          strokeWidth={2}
          strokeDasharray="7 4"
        />
      )}

      {/* delta region */}
      <polygon points={poly(d.deltaRegion)} fill="url(#hatch)" stroke="#ef4444" strokeWidth={1.5} />

      {/* measurement callout */}
      <g fontFamily="Fira Code, monospace" fontSize={11}>
        {d.kind === 'ownership-conflict' ? (
          <>
            <line x1={313} y1={40} x2={313} y2={300} stroke="#ef4444" strokeWidth={1} />
            <line x1={300} y1={170} x2={344} y2={170} stroke="#ef4444" strokeWidth={1} />
            <rect x={330} y={158} width={54} height={18} rx={3} fill="#ef4444" />
            <text x={357} y={171} textAnchor="middle" fill="white" fontWeight={700}>
              0.82 m
            </text>
          </>
        ) : (
          <>
            <rect x={40} y={306} width={132} height={18} rx={3} fill="#eab308" />
            <text x={106} y={319} textAnchor="middle" fill="#1c1917" fontWeight={700}>
              easement · 4.4 m²
            </text>
          </>
        )}
      </g>

      {/* legend */}
      <g fontFamily="Fira Sans, sans-serif" fontSize={11} transform="translate(-20, 28)">
        <rect x={0} y={-10} width={12} height={12} fill="rgb(100 116 139 / 0.2)" stroke="#64748b" strokeDasharray="4 3" />
        <text x={17} y={0} fill="#475569">recorded (2019)</text>
        <rect x={140} y={-10} width={12} height={12} fill="rgb(37 99 235 / 0.15)" stroke="#2563eb" />
        <text x={157} y={0} fill="#2563eb">reconstructed</text>
      </g>
    </svg>
  )
}

/** Deterministic topology validation of the reconstructed column; flags clear as review items resolve. */
function TopologyPanel({ resolved }: { resolved: Set<string> }) {
  const rows = TOPOLOGY_CHECKS.map((c) => {
    const cleared = c.status === 'flag' && c.linkedDiscrepancy ? resolved.has(c.linkedDiscrepancy) : false
    const state: 'pass' | 'cleared' | 'flag' | 'info' =
      c.status === 'flag' ? (cleared ? 'cleared' : 'flag') : c.status
    return { c, state }
  })
  const open = rows.filter((r) => r.state === 'flag').length
  const style = {
    pass: { color: '#10b981', label: 'pass' },
    cleared: { color: '#10b981', label: 'cleared by review' },
    flag: { color: '#ef4444', label: 'flagged' },
    info: { color: '#64748b', label: 'note' },
  } as const

  return (
    <div className="rounded-md border border-border bg-surface p-3">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <IconShield className="h-4 w-4 text-accent" />
        Topology validation
        <span
          className="chip py-0 text-[10px]"
          style={{ color: open ? '#ef4444' : '#10b981' }}
        >
          {open ? `${open} flagged` : 'all clear'}
        </span>
      </h3>
      <ul className="mt-2 space-y-2">
        {rows.map(({ c, state }) => (
          <li key={c.id} className="text-xs">
            <div className="flex items-start gap-1.5">
              <span
                className="mt-1 h-2 w-2 shrink-0 rounded-full"
                style={{ background: style[state].color }}
              />
              <span className="font-medium">{c.label}</span>
              <span
                className="ml-auto shrink-0 text-[10px] font-semibold"
                style={{ color: style[state].color }}
              >
                {style[state].label}
              </span>
            </div>
            <p className="ml-3.5 mt-0.5 text-muted">{state === 'cleared' ? c.rule : c.detail}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function ReviewStage() {
  const { resolved, resolve, reviewComplete } = usePipeline()
  const [openId, setOpenId] = useState<string>(DISCREPANCIES[0].id)
  const d = DISCREPANCIES.find((x) => x.id === openId)!
  const km = KIND_META[d.kind]
  const isResolved = resolved.has(d.id)

  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:flex-row lg:p-6">
      {/* queue */}
      <div className="w-full shrink-0 space-y-2 lg:w-[300px]">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <IconAlert className="h-4 w-4 text-warning" />
          Review queue
          <span className="chip py-0 text-[10px]">
            {resolved.size}/{DISCREPANCIES.length} cleared
          </span>
        </h2>
        {DISCREPANCIES.map((item) => {
          const m = KIND_META[item.kind]
          const done = resolved.has(item.id)
          const active = item.id === openId
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setOpenId(item.id)}
              className={`w-full rounded-md border p-3 text-left transition-colors ${
                active ? 'border-accent bg-accent/5' : 'border-border bg-surface hover:bg-surface-2'
              }`}
            >
              <div className="flex items-center gap-2">
                <m.Icon className="h-4 w-4 shrink-0" style={{ color: m.color }} />
                <span className="text-sm font-medium">{item.title}</span>
                {done && <IconCheck className="ml-auto h-4 w-4 shrink-0 text-success" />}
              </div>
              <p className="mt-1 text-xs text-muted">{item.location}</p>
              <span
                className="mt-1.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold"
                style={{ background: `${m.color}1a`, color: m.color }}
              >
                {done ? 'resolved' : m.label}
              </span>
            </button>
          )
        })}

        <TopologyPanel resolved={resolved} />

        {reviewComplete && (
          <div className="rounded-md border border-success/50 bg-success/5 p-3 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-success">
              <IconCheck className="h-4 w-4" />
              Both items cleared
            </div>
            <p className="mt-1 text-muted">The parcel can now be issued.</p>
          </div>
        )}
      </div>

      {/* detail */}
      <div className="flex min-h-0 flex-1 flex-col gap-4">
        <div className="relative h-[300px] shrink-0 overflow-hidden rounded-lg border border-border bg-surface p-3">
          <div className="mx-auto h-full max-w-[460px]">
            <DeltaView d={d} />
          </div>
          <div className="pointer-events-none absolute right-3 top-3 rounded-md border border-border bg-surface/90 px-2.5 py-1 text-[11px] font-medium backdrop-blur">
            {d.delta}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto rounded-lg border border-border bg-surface p-4">
          <div
            className="flex items-center gap-2 rounded-md px-3 py-2"
            style={{ background: `${km.color}12` }}
          >
            <km.Icon className="h-5 w-5 shrink-0" style={{ color: km.color }} />
            <div>
              <p className="text-sm font-semibold" style={{ color: km.color }}>
                Classified: {km.label}
              </p>
              <p className="text-xs text-muted">{km.blurb}</p>
            </div>
          </div>

          <p className="mt-3 text-sm leading-relaxed">{d.explanation}</p>

          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {d.evidence.map((e) => (
              <div key={e.label} className="rounded-md border border-border bg-surface-2 p-2">
                <p className="text-[10px] font-semibold text-muted">
                  {e.label}
                </p>
                <p className="mt-0.5 text-xs">{e.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-3 rounded-md border border-border p-3">
            <p className="text-[10px] font-semibold text-muted">
              Reviewer action
            </p>
            <p className="mt-1 text-sm">{d.ask}</p>

            {isResolved ? (
              <div className="mt-3 flex items-start gap-2 rounded-md border border-success/40 bg-success/10 px-3 py-2 text-sm text-success">
                <IconCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{d.resolvedNote}</span>
              </div>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => resolve(d.id)}
                  className="btn-primary"
                >
                  <IconCheck />
                  {d.resolveLabel}
                </button>
                <button
                  type="button"
                  onClick={() => resolve(d.id)}
                  className="btn-ghost"
                >
                  Correct geometry &amp; approve
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
