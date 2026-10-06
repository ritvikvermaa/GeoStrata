import { useState } from 'react'
import { STRATA_PROPOSALS, confidenceBand, type StratumProposal } from '../pipelineData'
import { STRATUM_META } from '../../lib/ulpin'
import type { Stratum } from '../../types'

const STRATUM_COLOR: Record<Stratum, string> = {
  G: '#3b82f6',
  F: '#0ea5e9',
  B: '#b45309',
  U: '#0d9488',
  T: '#64748b',
  A: '#db2777',
}

const Z_TOP = 31
const Z_BOTTOM = -4.5
const H = 400
const y = (z: number) => ((Z_TOP - z) / (Z_TOP - Z_BOTTOM)) * H

const fmt = (n: number) => `${n > 0 ? '+' : ''}${n.toFixed(1)} m`

/**
 * Advisory AI output for the focus building's *vertical* structure: floor
 * segmentation plus proposed basement / utility / airspace volumes. Nothing here is
 * written to the register — each proposal is only a candidate 3D-ULPIN stratum.
 */
export default function DelineationPanel() {
  const [selected, setSelected] = useState<string>('v-b1')
  const sel = STRATA_PROPOSALS.find((p) => p.id === selected)!
  const band = confidenceBand(sel.confidence)

  return (
    <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[1fr_300px]">
      <div className="relative overflow-hidden rounded-lg border border-border bg-surface p-3">
        <svg viewBox={`0 0 520 ${H + 20}`} className="h-full w-full" preserveAspectRatio="xMidYMid meet">
          {/* ground & height-cap datums */}
          <line x1={70} x2={500} y1={y(0) + 10} y2={y(0) + 10} stroke="#64748b" strokeDasharray="5 4" />
          <text x={64} y={y(0) + 14} textAnchor="end" fontSize={11} fill="#64748b">
            ground 0
          </text>
          <line x1={70} x2={500} y1={y(30) + 10} y2={y(30) + 10} stroke="#94a3b8" strokeDasharray="2 3" />
          <text x={64} y={y(30) + 14} textAnchor="end" fontSize={11} fill="#94a3b8">
            cap +30
          </text>
          <rect x={70} y={y(0) + 10} width={430} height={H - y(0)} fill="rgb(180 83 9 / 0.05)" />

          {STRATA_PROPOSALS.map((p) => {
            const top = y(p.zMax) + 10
            const h = Math.max(y(p.zMin) - y(p.zMax), 12)
            const color = STRATUM_COLOR[p.stratum]
            const isSel = p.id === selected
            const b = confidenceBand(p.confidence)

            // the ground parcel spans every floor, so draw it as a bracket beside the stack
            if (p.stratum === 'G') {
              return (
                <g key={p.id} className="cursor-pointer" onClick={() => setSelected(p.id)}>
                  <rect
                    x={70}
                    y={top}
                    width={8}
                    height={h}
                    rx={2}
                    fill={color}
                    fillOpacity={isSel ? 0.9 : 0.5}
                  />
                  <text x={66} y={top + h / 2} textAnchor="end" fontSize={11} fontWeight={600} fill={color}>
                    G00
                  </text>
                </g>
              )
            }

            // the utility corridor crosses the basement's depth range in plan elsewhere, so it
            // sits in the right-hand lane of the same elevation band
            const isU = p.stratum === 'U'
            const x0 = isU ? 304 : 84
            const width = isU ? 160 : 380
            const labelX = x0 + 8
            const pinX = isU ? 412 : p.stratum === 'B' ? 252 : 426
            return (
              <g key={p.id} className="cursor-pointer" onClick={() => setSelected(p.id)}>
                <rect
                  x={x0}
                  y={top + 1}
                  width={width}
                  height={h - 2}
                  rx={3}
                  fill={color}
                  fillOpacity={isSel ? 0.3 : 0.14}
                  stroke={color}
                  strokeWidth={isSel ? 2.5 : 1.3}
                  strokeDasharray={p.stratum === 'A' ? '6 4' : undefined}
                />
                <text x={labelX} y={top + h / 2 + 4} fontSize={11} fontWeight={600} fill="#0f172a">
                  <tspan fontFamily="Fira Code, monospace" fill={color}>
                    {p.code}
                  </tspan>
                  <tspan dx={8}>{isU ? '' : p.label}</tspan>
                </text>
                <g transform={`translate(${pinX}, ${top + h / 2 - 9})`}>
                  <rect width={44} height={18} rx={4} fill="white" stroke={b.color} strokeWidth={1.4} />
                  <text
                    x={22}
                    y={13}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={700}
                    fill={b.color}
                    fontFamily="Fira Code, monospace"
                  >
                    {p.confidence.toFixed(2)}
                  </text>
                </g>
              </g>
            )
          })}
        </svg>
      </div>

      <div className="flex flex-col gap-3 overflow-y-auto rounded-lg border border-border bg-surface p-4">
        <Detail p={sel} bandLabel={band.label} bandColor={band.color} />
      </div>
    </div>
  )
}

function Detail({
  p,
  bandLabel,
  bandColor,
}: {
  p: StratumProposal
  bandLabel: string
  bandColor: string
}) {
  return (
    <>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm font-semibold">{p.code}</span>
          <span className="chip py-0 text-[10px]">{STRATUM_META[p.stratum].label}</span>
        </div>
        <p className="mt-1 text-sm font-semibold">{p.label}</p>
        <p className="mt-0.5 font-mono text-xs text-muted">
          {fmt(p.zMin)} → {fmt(p.zMax)}
        </p>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-3xl font-bold tabular-nums" style={{ color: bandColor }}>
            {p.confidence.toFixed(2)}
          </span>
          <span className="text-xs font-semibold" style={{ color: bandColor }}>
            {bandLabel} confidence
          </span>
        </div>
      </div>

      <div className="rounded-md border border-border bg-surface-2 p-3">
        <p className="text-[10px] font-semibold text-muted">Model</p>
        <p className="mt-1 text-sm">{p.method}</p>
        <p className="mt-2 text-[10px] font-semibold text-muted">
          Why this score
        </p>
        <p className="mt-1 text-sm leading-relaxed">{p.reason}</p>
      </div>

      <p className="mt-auto text-xs text-muted">
        Each accepted stratum becomes its own 3D ULPIN in the same plot column. The geometry engine
        rebuilds it deterministically — the model only proposes where the boundaries are.
      </p>
    </>
  )
}
